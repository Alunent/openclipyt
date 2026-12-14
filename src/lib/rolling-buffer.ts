import {
  coveredSeconds,
  selectBestCompleteSlice,
  trimCompleteSegments,
  type CompleteSlice,
} from "./buffer-math";
import { pickRecorderMimeType } from "./export-math";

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

export type CaptureFallback = "none" | "video-only" | "tab-capture-hint";

/**
 * Keeps a rolling lookback by restarting MediaRecorder on a cadence shorter
 * than the window and retaining the latest complete recordings plus the
 * in-progress one. Each retained blob is a valid standalone WebM.
 *
 * Preferred path: canvas frames from the `<video>` + optional audio via
 * `captureStream` / AudioContext. If canvas capture is blocked, surfaces a
 * clear error and a tab-capture hint for a future offscreen fallback.
 */
export class RollingBuffer {
  private video: HTMLVideoElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private stream: MediaStream | null = null;
  private recorder: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private complete: CompleteSlice[] = [];
  private raf = 0;
  private rotateTimer: number | null = null;
  private started = false;
  private lastError: string | null = null;
  private audioCtx: AudioContext | null = null;
  private segmentStartedAt = 0;
  private fallback: CaptureFallback = "none";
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
    if (!ctx) throw new Error("Could not create canvas 2D context");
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

  get captureFallback(): CaptureFallback {
    return this.fallback;
  }

  coveredSec(): number {
    const recordingElapsedSec =
      this.recorder && this.recorder.state === "recording"
        ? (performance.now() - this.segmentStartedAt) / 1000
        : 0;
    return coveredSeconds({
      complete: this.complete,
      recordingElapsedSec,
      windowSec: this.windowSec,
    });
  }

  async start(): Promise<void> {
    if (this.started) return;
    this.lastError = null;
    this.fallback = "none";
    this.resize();
    this.mimeType = pickRecorderMimeType();

    let videoStream: MediaStream;
    try {
      videoStream = this.openCanvasStream();
    } catch (err) {
      this.lastError = formatCaptureStreamError(err);
      this.fallback = "tab-capture-hint";
      throw new Error(this.lastError);
    }

    const tracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];
    if (tracks.length === 0) {
      this.lastError =
        "Canvas capture produced no video track. Tab capture fallback is required.";
      this.fallback = "tab-capture-hint";
      throw new Error(this.lastError);
    }

    try {
      const audioTrack = await this.captureAudioTrack();
      if (audioTrack) {
        tracks.push(audioTrack);
      } else {
        this.fallback = "video-only";
      }
    } catch {
      // Video-only still useful.
      this.fallback = "video-only";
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
   * (uses the latest complete slice(s) preferring a single valid WebM).
   */
  async capture(durationSec: number): Promise<CaptureResult> {
    await this.rotateNow();
    if (this.complete.length === 0) {
      throw new Error("Buffer is still empty. Wait a few seconds and try again.");
    }

    const best = selectBestCompleteSlice(
      this.complete,
      durationSec,
      this.windowSec,
    );
    if (!best) {
      throw new Error("Buffer is still empty. Wait a few seconds and try again.");
    }

    return {
      blob: best.blob,
      durationSec: best.durationSec,
      mimeType: best.blob.type || this.mimeType.split(";")[0]!,
    };
  }

  private openCanvasStream(): MediaStream {
    const canvas = this.canvas as HTMLCanvasElement & {
      captureStream?: (fps?: number) => MediaStream;
    };
    if (typeof canvas.captureStream !== "function") {
      throw new Error("canvas.captureStream is not supported in this browser");
    }
    try {
      return canvas.captureStream(30);
    } catch (err) {
      // SecurityError when the video frame is tainted / capture blocked.
      throw err;
    }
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
        err instanceof Error
          ? `Drawing video frames failed: ${err.message}`
          : "Drawing video frames failed (capture may be blocked)";
      this.fallback = "tab-capture-hint";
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
      /* fall through — common on MSE / cross-origin audio */
    }

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.audioCtx = new AudioCtx();
      const source = this.audioCtx.createMediaElementSource(this.video);
      const dest = this.audioCtx.createMediaStreamDestination();
      source.connect(dest);
      source.connect(this.audioCtx.destination);
      return dest.stream.getAudioTracks()[0] ?? null;
    } catch {
      return null;
    }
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
        err instanceof Error ? err.message : "MediaRecorder is unavailable";
      return;
    }

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) this.chunks.push(ev.data);
    };
    recorder.onerror = () => {
      this.lastError = "MediaRecorder error while filling the rolling buffer";
    };
    recorder.onstop = () => {
      const durationSec = (performance.now() - this.segmentStartedAt) / 1000;
      if (this.chunks.length > 0) {
        const blob = new Blob(this.chunks, {
          type: this.mimeType.split(";")[0],
        });
        this.complete.push({ blob, durationSec, at: performance.now() });
        this.complete = trimCompleteSegments(
          this.complete,
          this.windowSec,
          this.sliceSec,
        );
      }
    };

    this.recorder = recorder;
    try {
      recorder.start(1000);
    } catch (err) {
      this.lastError =
        err instanceof Error
          ? `Could not start MediaRecorder: ${err.message}`
          : "Could not start MediaRecorder";
      return;
    }

    this.rotateTimer = window.setTimeout(() => {
      void this.rotateNow().then(() => this.beginSlice());
    }, this.sliceSec * 1000);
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

function formatCaptureStreamError(err: unknown): string {
  const message = err instanceof Error ? err.message : String(err);
  if (/SecurityError|taint|cross-origin|not allowed/i.test(message)) {
    return (
      "Video capture is blocked in this tab (canvas/captureStream). " +
      "Reload the live page or use a tab-capture fallback when available."
    );
  }
  if (/captureStream is not supported/i.test(message)) {
    return message;
  }
  return `Could not start canvas capture: ${message}`;
}
