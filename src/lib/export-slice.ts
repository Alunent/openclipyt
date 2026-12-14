import {
  blobTypeFromMime,
  clampExportRange,
  pickRecorderMimeType,
} from "./export-math";

/**
 * Re-encode a time range from a recorded blob by playing it into a canvas /
 * MediaRecorder. Real-time (~duration of the slice), no ffmpeg required.
 */
export async function exportSlice(
  sourceUrl: string,
  startSec: number,
  endSec: number,
): Promise<Blob> {
  const video = document.createElement("video");
  video.src = sourceUrl;
  video.muted = true;
  video.playsInline = true;
  await waitForEvent(video, "loadedmetadata");

  const range = clampExportRange(startSec, endSec, video.duration);
  const canvas = document.createElement("canvas");
  const w = video.videoWidth || 1280;
  const h = video.videoHeight || 720;
  canvas.width = Math.min(1280, w);
  canvas.height = Math.round((canvas.width / w) * h) || 720;
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("Could not create canvas 2D context");

  let canvasStream: MediaStream;
  try {
    const canvasWithCapture = canvas as HTMLCanvasElement & {
      captureStream: (fps?: number) => MediaStream;
    };
    canvasStream = canvasWithCapture.captureStream(30);
  } catch (err) {
    throw new Error(
      err instanceof Error
        ? `exportSlice captureStream failed: ${err.message}`
        : "exportSlice captureStream failed",
    );
  }

  let stream: MediaStream = canvasStream;

  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    const audioCtx = new AudioCtx();
    const source = audioCtx.createMediaElementSource(video);
    const dest = audioCtx.createMediaStreamDestination();
    source.connect(dest);
    stream = new MediaStream([
      ...canvasStream.getVideoTracks(),
      ...dest.stream.getAudioTracks(),
    ]);
  } catch {
    // Keep video-only if audio graph fails.
  }

  const mime = pickRecorderMimeType();
  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(stream, {
      mimeType: mime,
      videoBitsPerSecond: 2_500_000,
    });
  } catch (err) {
    stream.getTracks().forEach((t) => t.stop());
    throw new Error(
      err instanceof Error
        ? `MediaRecorder unavailable for export: ${err.message}`
        : "MediaRecorder unavailable for export",
    );
  }

  const chunks: Blob[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data.size > 0) chunks.push(ev.data);
  };

  const stopped = new Promise<void>((resolve) => {
    recorder.onstop = () => resolve();
  });

  video.currentTime = range.startSec;
  await waitForEvent(video, "seeked");

  recorder.start(200);
  await video.play();

  const draw = () => {
    if (video.paused || video.ended) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    requestAnimationFrame(draw);
  };
  draw();

  await new Promise<void>((resolve) => {
    const tick = () => {
      if (video.currentTime >= range.startSec + range.durationSec || video.ended) {
        video.pause();
        resolve();
        return;
      }
      requestAnimationFrame(tick);
    };
    tick();
    window.setTimeout(resolve, (range.durationSec + 0.4) * 1000);
  });

  if (recorder.state !== "inactive") recorder.stop();
  await stopped;
  stream.getTracks().forEach((t) => t.stop());

  if (chunks.length === 0) {
    throw new Error("Could not export the trimmed clip (empty recorder output)");
  }
  return new Blob(chunks, { type: blobTypeFromMime(mime) });
}

function waitForEvent(target: EventTarget, event: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const onOk = () => {
      cleanup();
      resolve();
    };
    const onErr = () => {
      cleanup();
      reject(new Error(`Event ${event} failed`));
    };
    const cleanup = () => {
      target.removeEventListener(event, onOk);
      target.removeEventListener("error", onErr);
    };
    target.addEventListener(event, onOk, { once: true });
    target.addEventListener("error", onErr, { once: true });
  });
}

export { clampExportRange, pickRecorderMimeType } from "./export-math";
