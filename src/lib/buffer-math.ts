/**
 * Pure helpers for the rolling MediaRecorder buffer — unit-tested without DOM.
 */

export type CompleteSlice = {
  blob: Blob;
  durationSec: number;
  at: number;
};

/** Sum of completed slices plus the in-progress segment, capped to the window. */
export function coveredSeconds(args: {
  complete: ReadonlyArray<Pick<CompleteSlice, "durationSec">>;
  recordingElapsedSec: number;
  windowSec: number;
}): number {
  const done = args.complete.reduce((sum, s) => sum + s.durationSec, 0);
  return Math.min(args.windowSec, done + Math.max(0, args.recordingElapsedSec));
}

/**
 * Drop oldest complete slices while total exceeds window + one extra slice
 * (keeps overlap for a continuous lookback).
 */
export function trimCompleteSegments<T extends Pick<CompleteSlice, "durationSec">>(
  complete: T[],
  windowSec: number,
  sliceSec: number,
): T[] {
  const next = [...complete];
  let total = next.reduce((s, x) => s + x.durationSec, 0);
  while (next.length > 1 && total > windowSec + sliceSec) {
    const removed = next.shift();
    total -= removed?.durationSec ?? 0;
  }
  return next;
}

/**
 * Prefer a single valid WebM whose duration covers ~85% of the request;
 * otherwise the longest recent slice.
 */
export function selectBestCompleteSlice<T extends Pick<CompleteSlice, "durationSec">>(
  complete: readonly T[],
  durationSec: number,
  windowSec: number,
): T | null {
  if (complete.length === 0) return null;
  const want = Math.max(5, Math.min(durationSec, windowSec));
  let best = complete[complete.length - 1]!;
  for (let i = complete.length - 1; i >= 0; i--) {
    const s = complete[i]!;
    if (s.durationSec >= want * 0.85) {
      best = s;
      break;
    }
    if (s.durationSec > best.durationSec) best = s;
  }
  return best;
}

export function clampClipDurationSec(
  durationSec: number,
  availableSec: number,
  windowSec: number,
  minSec = 5,
): number {
  return Math.max(minSec, Math.min(durationSec, availableSec, windowSec));
}
