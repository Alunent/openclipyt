/**
 * Pure helpers for {@link exportSlice} — testable without MediaRecorder.
 */

export function clampExportRange(
  startSec: number,
  endSec: number,
  mediaDurationSec?: number,
): { startSec: number; endSec: number; durationSec: number } {
  let start = Math.max(0, startSec);
  let end = Math.max(start + 0.5, endSec);
  if (mediaDurationSec != null && Number.isFinite(mediaDurationSec)) {
    const max = Math.max(0, mediaDurationSec);
    start = Math.min(start, max);
    end = Math.min(Math.max(start + 0.5, end), max || end);
  }
  const durationSec = Math.max(0.5, end - start);
  return { startSec: start, endSec: start + durationSec, durationSec };
}

export const RECORDER_MIME_CANDIDATES = [
  "video/webm;codecs=vp9,opus",
  "video/webm;codecs=vp8,opus",
  "video/webm;codecs=vp8",
  "video/webm",
] as const;

export function pickRecorderMimeType(
  isSupported: (mime: string) => boolean = (m) =>
    typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(m),
): string {
  for (const candidate of RECORDER_MIME_CANDIDATES) {
    if (isSupported(candidate)) return candidate;
  }
  return "video/webm";
}

export function blobTypeFromMime(mime: string): string {
  return mime.split(";")[0] || "video/webm";
}
