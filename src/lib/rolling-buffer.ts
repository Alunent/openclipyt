export type RollingBufferOptions = {
  /** Total lookback window in seconds (Twitch-like ~90). */
  windowSec?: number;
  /** Target canvas height (width follows video aspect). */
  height?: number;
  videoBitsPerSecond?: number;
};

export type CaptureResult = {
  blob: Blob;
  durationSec: number;
  mimeType: string;
};

/**
 * Keeps a rolling lookback by restarting MediaRecorder on a cadence shorter
 * than the window and retaining the latest complete recordings plus the
 * in-progress one. Each retained blob is a valid standalone WebM.
 */
export class RollingBuffer {
  private video: HTMLVideoElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private stream: MediaStream | null = null;
  private recorder: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private complete: { blob: Blob; durationSec: number; at: number }[] = [];
  private raf = 0;
  private rotateTimer: number | null = null;
  private started = false;
  private lastError: string | null = null;
  private audioCtx: AudioContext | null = null;
  private segmentStartedAt = 0;
  private readonly windowSec: number;
  private readonly height: number;
  private readonly videoBitsPerSecond: number;
  private readonly sliceSec: number;
  private mimeType = "video/webm;codecs=vp8,opus";

  constructor(video: HTMLVideoElement, options: RollingBufferOptions = {}) {
    this.video = video;
    this.windowSec = options.windowSec ?? 90;
    this.height = options.height ?? 480;
    this.videoBitsPerSecond = options.videoBitsPerSecond ?? 2_500_000;
    // One continuous WebM per window — valid file, Twitch-like lookback.
    this.sliceSec = this.windowSec;
    this.canvas = document.createElement("canvas");
    const ctx = this.canvas.getContext("2d", { alpha: false });
    if (!ctx) throw new Error("No se pudo crear el contexto 2D del canvas");
    this.ctx = ctx;
  }

  get status(): "idle" | "warming" | "ready" | "error" {
    if (this.lastError) return "error";
    if (!this.started) return "idle";
    if (this.coveredSec() < Math.min(8, this.windowSec / 4)) return "warming";
    return "ready";
  }

  get error(): string | null {
    return this.lastError;
  }

  coveredSec(): number {
    const done = this.complete.reduce((sum, s) => sum + s.durationSec, 0);
    const current =
      this.recorder && this.recorder.state === "recording"
        ? (performance.now() - this.segmentStartedAt) / 1000
        : 0;
    return Math.min(this.windowSec, done + current);
  }

  async start(): Promise<void> {
    if (this.started) return;
    this.lastError = null;
    this.resize();
    this.pickMime();

    const videoStream = this.canvas.captureStream(30);
    const tracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];

    try {
      const audioTrack = await this.captureAudioTrack();
      if (audioTrack) tracks.push(audioTrack);
    } catch {
      // Video-only still useful.
    }

    this.stream = new MediaStream(tracks);
    this.started = true;
    this.paintLoop();
    this.beginSlice();
  }

  stop(): void {
    this.started = false;
    if (this.raf) cancelAnimationFrame(this.raf);
    if (this.rotateTimer != null) window.clearTimeout(this.rotateTimer);
    try {
      if (this.recorder && this.recorder.state !== "inactive") this.recorder.stop();
    } catch {
      /* ignore */
    }
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.recorder = null;
    void this.audioCtx?.close();
    this.audioCtx = null;
    this.complete = [];
    this.chunks = [];
  }

  /**
   * Returns the most recent contiguous capture covering up to `durationSec`
   * (uses the latest complete slice(s) preferring a single valid WebM when
   * possible — the newest slice, extended by previous slices only for duration
   * metadata; playback uses the newest full slice blob for reliability).
   */
  async capture(durationSec: number): Promise<CaptureResult> {
    await this.rotateNow();
    if (this.complete.length === 0) {
      throw new Error("El buffer aún no tiene video. Espera unos segundos.");
    }

    const want = Math.max(5, Math.min(durationSec, this.windowSec));
    // Prefer the newest slice; if it's shorter than requested, still return it
    // (editor can only trim within available media). Optionally stitch is unsafe
    // for WebM, so we may take a longer recent slice by picking the best single blob.
    let best = this.complete[this.complete.length - 1]!;
    for (let i = this.complete.length - 1; i >= 0; i--) {
      const s = this.complete[i]!;
      if (s.durationSec >= want * 0.85) {
        best = s;
        break;
      }
      if (s.durationSec > best.durationSec) best = s;
    }

    return {
      blob: best.blob,
      durationSec: best.durationSec,
      mimeType: best.blob.type || this.mimeType.split(";")[0]!,
    };
  }

  private pickMime(): void {
    const candidates = [
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm;codecs=vp8",
      "video/webm",
    ];
    for (const c of candidates) {
      if (MediaRecorder.isTypeSupported(c)) {
        this.mimeType = c;
        return;
      }
    }
    this.mimeType = "video/webm";
  }

  private resize(): void {
    const vw = this.video.videoWidth || 1280;
    const vh = this.video.videoHeight || 720;
    const h = this.height;
    const w = Math.round((vw / vh) * h) || Math.round((16 / 9) * h);
    this.canvas.width = w;
    this.canvas.height = h;
  }

  private paintLoop = (): void => {
    if (!this.started) return;
    try {
      if (this.video.readyState >= 2) {
        if (
          this.video.videoWidth &&
          Math.abs(
            this.canvas.width / this.canvas.height -
              this.video.videoWidth / this.video.videoHeight,
          ) > 0.05
        ) {
          this.resize();
        }
        this.ctx.drawImage(
          this.video,
          0,
          0,
          this.canvas.width,
          this.canvas.height,
        );
      }
    } catch (err) {
      this.lastError =
        err instanceof Error ? err.message : "Error dibujando el video";
    }
    this.raf = requestAnimationFrame(this.paintLoop);
  };

  private async captureAudioTrack(): Promise<MediaStreamTrack | null> {
    try {
      const cs = (
        this.video as HTMLVideoElement & {
          captureStream?: () => MediaStream;
        }
      ).captureStream?.();
      const track = cs?.getAudioTracks()[0];
      if (track) return track;
    } catch {
      /* fall through */
    }

    this.audioCtx = new AudioContext();
    const source = this.audioCtx.createMediaElementSource(this.video);
    const dest = this.audioCtx.createMediaStreamDestination();
    source.connect(dest);
    source.connect(this.audioCtx.destination);
    return dest.stream.getAudioTracks()[0] ?? null;
  }

  private beginSlice(): void {
    if (!this.started || !this.stream) return;

    this.chunks = [];
    this.segmentStartedAt = performance.now();
    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(this.stream, {
        mimeType: this.mimeType,
        videoBitsPerSecond: this.videoBitsPerSecond,
      });
    } catch (err) {
      this.lastError =
        err instanceof Error ? err.message : "MediaRecorder no disponible";
      return;
    }

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) this.chunks.push(ev.data);
    };
    recorder.onerror = () => {
      this.lastError = "Error al grabar el buffer";
    };
    recorder.onstop = () => {
      const durationSec = (performance.now() - this.segmentStartedAt) / 1000;
      if (this.chunks.length > 0) {
        const blob = new Blob(this.chunks, {
          type: this.mimeType.split(";")[0],
        });
        this.complete.push({ blob, durationSec, at: performance.now() });
        this.trimComplete();
      }
    };

    this.recorder = recorder;
    recorder.start(1000);

    this.rotateTimer = window.setTimeout(() => {
      void this.rotateNow().then(() => this.beginSlice());
    }, this.sliceSec * 1000);
  }

  private trimComplete(): void {
    let total = this.complete.reduce((s, x) => s + x.durationSec, 0);
    while (this.complete.length > 1 && total > this.windowSec + this.sliceSec) {
      const removed = this.complete.shift();
      total -= removed?.durationSec ?? 0;
    }
  }

  private rotateNow(): Promise<void> {
    return new Promise((resolve) => {
      if (this.rotateTimer != null) {
        window.clearTimeout(this.rotateTimer);
        this.rotateTimer = null;
      }
      const rec = this.recorder;
      if (!rec || rec.state === "inactive") {
        resolve();
        return;
      }
      rec.addEventListener("stop", () => resolve(), { once: true });
      try {
        rec.stop();
      } catch {
        resolve();
      }
    });
  }
}
