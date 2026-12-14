export type ClipSelection = {
  startSec: number;
  endSec: number;
};

/** Twitch-like clip bounds. */
export const MIN_CLIP_SEC = 5;
export const MAX_CLIP_SEC = 60;
export const DEFAULT_CLIP_SEC = 30;

/** Keyboard nudge amounts for timeline handles. */
export const NUDGE_FINE_SEC = 0.1;
export const NUDGE_COARSE_SEC = 1;

export function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function selectionDuration(selection: ClipSelection): number {
  return Math.max(0, selection.endSec - selection.startSec);
}

/**
 * Default selection: last `defaultClipSec` of the buffer (capped to min/max),
 * matching Twitch's "last ~30s of the capture window" default.
 */
export function createDefaultSelection(
  bufferDurationSec: number,
  defaultClipSec: number = DEFAULT_CLIP_SEC,
): ClipSelection {
  const buffer = Math.max(0, bufferDurationSec);
  if (buffer <= 0) {
    return { startSec: 0, endSec: 0 };
  }

  const target = clamp(defaultClipSec, MIN_CLIP_SEC, MAX_CLIP_SEC);
  const length = Math.min(target, buffer);
  const endSec = buffer;
  const startSec = Math.max(0, endSec - length);
  return clampSelection({ startSec, endSec }, buffer);
}

/**
 * Keep selection inside the buffer and within [MIN_CLIP_SEC, MAX_CLIP_SEC].
 * When shrinking an oversized range, prefer keeping the end (trailing window).
 */
export function clampSelection(
  selection: ClipSelection,
  bufferDurationSec: number,
): ClipSelection {
  const buffer = Math.max(0, bufferDurationSec);
  if (buffer <= 0) {
    return { startSec: 0, endSec: 0 };
  }

  let start = clamp(selection.startSec, 0, buffer);
  let end = clamp(selection.endSec, 0, buffer);

  if (end < start) {
    const swap = start;
    start = end;
    end = swap;
  }

  const maxAllowed = Math.min(MAX_CLIP_SEC, buffer);
  const minAllowed = Math.min(MIN_CLIP_SEC, buffer);

  let duration = end - start;

  if (duration > maxAllowed) {
    start = end - maxAllowed;
    if (start < 0) {
      start = 0;
      end = Math.min(buffer, maxAllowed);
    }
    duration = end - start;
  }

  if (duration < minAllowed) {
    end = start + minAllowed;
    if (end > buffer) {
      end = buffer;
      start = Math.max(0, end - minAllowed);
    }
  }

  return {
    startSec: roundTime(start),
    endSec: roundTime(end),
  };
}

/** Move the start handle; end stays fixed unless min/max forces a shift. */
export function moveStart(
  selection: ClipSelection,
  nextStartSec: number,
  bufferDurationSec: number,
): ClipSelection {
  const buffer = Math.max(0, bufferDurationSec);
  const maxStart = Math.max(0, selection.endSec - Math.min(MIN_CLIP_SEC, buffer));
  const minStart = Math.max(0, selection.endSec - Math.min(MAX_CLIP_SEC, buffer));
  const startSec = clamp(nextStartSec, minStart, Math.min(maxStart, buffer));
  return clampSelection({ startSec, endSec: selection.endSec }, buffer);
}

/** Move the end handle; start stays fixed unless min/max forces a shift. */
export function moveEnd(
  selection: ClipSelection,
  nextEndSec: number,
  bufferDurationSec: number,
): ClipSelection {
  const buffer = Math.max(0, bufferDurationSec);
  const minEnd = Math.min(buffer, selection.startSec + Math.min(MIN_CLIP_SEC, buffer));
  const maxEnd = Math.min(buffer, selection.startSec + Math.min(MAX_CLIP_SEC, buffer));
  const endSec = clamp(nextEndSec, minEnd, maxEnd);
  return clampSelection({ startSec: selection.startSec, endSec }, buffer);
}

/** Slide the whole window by `deltaSec` without changing its length. */
export function moveWindow(
  selection: ClipSelection,
  deltaSec: number,
  bufferDurationSec: number,
): ClipSelection {
  const buffer = Math.max(0, bufferDurationSec);
  const duration = selectionDuration(selection);
  if (duration <= 0 || buffer <= 0) {
    return clampSelection(selection, buffer);
  }

  let startSec = selection.startSec + deltaSec;
  let endSec = selection.endSec + deltaSec;

  if (startSec < 0) {
    startSec = 0;
    endSec = duration;
  }
  if (endSec > buffer) {
    endSec = buffer;
    startSec = Math.max(0, endSec - duration);
  }

  return clampSelection({ startSec, endSec }, buffer);
}

export function formatTimecode(seconds: number): string {
  const safe = Math.max(0, seconds);
  const whole = Math.floor(safe);
  const tenths = Math.floor((safe - whole) * 10);
  const mins = Math.floor(whole / 60);
  const secs = whole % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}.${tenths}`;
}

function roundTime(value: number): number {
  return Math.round(value * 1000) / 1000;
}
