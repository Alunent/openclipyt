import { describe, expect, it } from "vitest";
import {
  clampClipDurationSec,
  coveredSeconds,
  selectBestCompleteSlice,
  trimCompleteSegments,
} from "./buffer-math";

function slice(durationSec: number, at = durationSec * 1000) {
  return { blob: new Blob(["x"]), durationSec, at };
}

describe("coveredSeconds", () => {
  it("sums complete slices and in-progress elapsed, capped to the window", () => {
    expect(
      coveredSeconds({
        complete: [slice(40), slice(30)],
        recordingElapsedSec: 25,
        windowSec: 90,
      }),
    ).toBe(90);

    expect(
      coveredSeconds({
        complete: [slice(10)],
        recordingElapsedSec: 5,
        windowSec: 90,
      }),
    ).toBe(15);
  });

  it("ignores negative elapsed", () => {
    expect(
      coveredSeconds({
        complete: [],
        recordingElapsedSec: -3,
        windowSec: 90,
      }),
    ).toBe(0);
  });
});

describe("trimCompleteSegments", () => {
  it("keeps at least one slice and trims overflow past window + slice", () => {
    // 4×60 = 240 > window(90)+slice(90)=180 → drop oldest until under budget
    const input = [slice(60), slice(60), slice(60), slice(60)];
    const trimmed = trimCompleteSegments(input, 90, 90);
    expect(trimmed.length).toBeLessThan(input.length);
    expect(trimmed.length).toBeGreaterThanOrEqual(1);
    const total = trimmed.reduce((s, x) => s + x.durationSec, 0);
    expect(total).toBeLessThanOrEqual(90 + 90);
  });

  it("does not drop the sole slice even if it exceeds the window", () => {
    const only = [slice(120)];
    expect(trimCompleteSegments(only, 90, 90)).toEqual(only);
  });
});

describe("selectBestCompleteSlice", () => {
  it("returns null for an empty buffer", () => {
    expect(selectBestCompleteSlice([], 30, 90)).toBeNull();
  });

  it("prefers a slice that covers ~85% of the requested duration", () => {
    const short = slice(10);
    const good = slice(28);
    const best = selectBestCompleteSlice([short, good], 30, 90);
    expect(best).toBe(good);
  });

  it("falls back to the longest slice when none meet the threshold", () => {
    const a = slice(8);
    const b = slice(12);
    const c = slice(9);
    expect(selectBestCompleteSlice([a, b, c], 30, 90)).toBe(b);
  });
});

describe("clampClipDurationSec", () => {
  it("clamps to min, available, and window", () => {
    expect(clampClipDurationSec(30, 20, 90)).toBe(20);
    expect(clampClipDurationSec(3, 50, 90)).toBe(5);
    expect(clampClipDurationSec(120, 100, 90)).toBe(90);
  });
});
