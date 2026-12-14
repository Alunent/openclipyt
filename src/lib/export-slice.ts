export type ExportWatermark = {
  channelName: string;
  sourceUrl?: string | null;
};

/**
 * Re-encode a time range from a recorded blob by playing it into a canvas /
 * MediaRecorder. Real-time (~duration of the slice), no ffmpeg required.
 * Optional watermark burns channel / source attribution into every frame.
 */
export async function exportSlice(
  sourceUrl: string,
  startSec: number,
  endSec: number,
  watermark?: ExportWatermark | null,
): Promise<Blob> {
  const duration = Math.max(0.5, endSec - startSec);
  const video = document.createElement("video");
  video.src = sourceUrl;
  video.muted = true;
  video.playsInline = true;
  await waitForEvent(video, "loadedmetadata");

  const canvas = document.createElement("canvas");
  const w = video.videoWidth || 1280;
  const h = video.videoHeight || 720;
  canvas.width = Math.min(1280, w);
  canvas.height = Math.round((canvas.width / w) * h);
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("No hay contexto 2D");

  const canvasStream = canvas.captureStream(30);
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

  const mime = pickMime();
  const recorder = new MediaRecorder(stream, {
    mimeType: mime,
    videoBitsPerSecond: 2_500_000,
  });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data.size > 0) chunks.push(ev.data);
  };

  const stopped = new Promise<void>((resolve) => {
    recorder.onstop = () => resolve();
  });

  video.currentTime = Math.max(0, startSec);
  await waitForEvent(video, "seeked");

  recorder.start(200);
  await video.play();

  const draw = () => {
    if (video.paused || video.ended) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    if (watermark?.channelName) {
      drawAttributionWatermark(ctx, canvas.width, canvas.height, watermark);
    }
    requestAnimationFrame(draw);
  };
  draw();
  await new Promise<void>((resolve) => {
    const tick = () => {
      if (video.currentTime >= startSec + duration || video.ended) {
        video.pause();
        resolve();
        return;
      }
      requestAnimationFrame(tick);
    };
    tick();
    window.setTimeout(resolve, (duration + 0.4) * 1000);
  });

  if (recorder.state !== "inactive") recorder.stop();
  await stopped;
  stream.getTracks().forEach((t) => t.stop());

  if (chunks.length === 0) {
    throw new Error("No se pudo exportar el recorte");
  }
  return new Blob(chunks, { type: mime.split(";")[0] });
}

function drawAttributionWatermark(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  watermark: ExportWatermark,
): void {
  const pad = Math.max(10, Math.round(height * 0.025));
  const titleSize = Math.max(14, Math.round(height * 0.032));
  const subSize = Math.max(11, Math.round(titleSize * 0.72));
  const barH = titleSize + subSize + pad * 2.2;
  const y0 = height - barH;

  ctx.save();
  ctx.fillStyle = "rgba(0, 0, 0, 0.58)";
  ctx.fillRect(0, y0, width, barH);

  ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
  ctx.font = `600 ${titleSize}px system-ui, -apple-system, Segoe UI, sans-serif`;
  ctx.textBaseline = "top";
  const line1 = `Fuente: ${watermark.channelName}`;
  ctx.fillText(truncateToWidth(ctx, line1, width - pad * 2), pad, y0 + pad * 0.7);

  const raw =
    watermark.sourceUrl?.replace(/^https?:\/\//, "") ||
    "youtube.com · clip con atribución";
  ctx.fillStyle = "rgba(255, 255, 255, 0.82)";
  ctx.font = `400 ${subSize}px system-ui, -apple-system, Segoe UI, sans-serif`;
  ctx.fillText(
    truncateToWidth(ctx, raw, width - pad * 2),
    pad,
    y0 + pad * 0.7 + titleSize + pad * 0.25,
  );
  ctx.restore();
}

function truncateToWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  const ellipsis = "…";
  let out = text;
  while (out.length > 4 && ctx.measureText(out + ellipsis).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return out + ellipsis;
}

function pickMime(): string {
  for (const c of [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
  ]) {
    if (MediaRecorder.isTypeSupported(c)) return c;
  }
  return "video/webm";
}

function waitForEvent(target: EventTarget, event: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const onOk = () => {
      cleanup();
      resolve();
    };
    const onErr = () => {
      cleanup();
      reject(new Error(`Evento ${event} falló`));
    };
    const cleanup = () => {
      target.removeEventListener(event, onOk);
      target.removeEventListener("error", onErr);
    };
    target.addEventListener(event, onOk, { once: true });
    target.addEventListener("error", onErr, { once: true });
  });
}
