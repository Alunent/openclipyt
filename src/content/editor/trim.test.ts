import { describe, expect, it } from "vitest";
import {
  DEFAULT_CLIP_SEC,
  MAX_CLIP_SEC,
  MIN_CLIP_SEC,
  clamp,
  clampSelection,
  createDefaultSelection,
  formatTimecode,
  moveEnd,
  moveStart,
  moveWindow,
  selectionDuration,
} from "./trim";

describe("clamp", () => {
  it("limits values to the inclusive range", () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-1, 0, 10)).toBe(0);
    expect(clamp(99, 0, 10)).toBe(10);
  });

  it("treats NaN as the minimum", () => {
    expect(clamp(Number.NaN, 2, 8)).toBe(2);
  });
});

describe("createDefaultSelection", () => {
  it("selects the trailing DEFAULT_CLIP_SEC window on a long buffer", () => {
    const selection = createDefaultSelection(90);
    expect(selection.endSec).toBe(90);
    expect(selection.startSec).toBe(90 - DEFAULT_CLIP_SEC);
    expect(selectionDuration(selection)).toBe(DEFAULT_CLIP_SEC);
  });

  it("honors a custom default length", () => {
    const selection = createDefaultSelection(90, 20);
    expect(selection).toEqual({ startSec: 70, endSec: 90 });
  });

  it("uses the full buffer when shorter than the default but >= min", () => {
    expect(createDefaultSelection(12)).toEqual({ startSec: 0, endSec: 12 });
  });

  it("returns empty selection for zero/negative buffers", () => {
    expect(createDefaultSelection(0)).toEqual({ startSec: 0, endSec: 0 });
    expect(createDefaultSelection(-4)).toEqual({ startSec: 0, endSec: 0 });
  });

  it("never exceeds MAX_CLIP_SEC", () => {
    const selection = createDefaultSelection(120, 90);
    expect(selectionDuration(selection)).toBeLessThanOrEqual(MAX_CLIP_SEC);
  });
});

describe("clampSelection", () => {
  it("keeps selection inside the buffer and prefers the trailing window", () => {
    expect(clampSelection({ startSec: -5, endSec: 100 }, 90)).toEqual({
      startSec: 30,
      endSec: 90,
    });
  });

  it("enforces maximum clip length", () => {
    const selection = clampSelection({ startSec: 0, endSec: 80 }, 90);
    expect(selectionDuration(selection)).toBe(MAX_CLIP_SEC);
    expect(selection).toEqual({ startSec: 20, endSec: 80 });
  });

  it("enforces minimum clip length when buffer allows", () => {
    const selection = clampSelection({ startSec: 10, endSec: 12 }, 90);
    expect(selectionDuration(selection)).toBe(MIN_CLIP_SEC);
  });

  it("allows shorter than min when the whole buffer is shorter", () => {
    expect(clampSelection({ startSec: 0, endSec: 3 }, 3)).toEqual({
      startSec: 0,
      endSec: 3,
    });
  });

  it("swaps inverted ranges", () => {
    const selection = clampSelection({ startSec: 40, endSec: 20 }, 90);
    expect(selection.startSec).toBeLessThan(selection.endSec);
  });
});

describe("moveStart / moveEnd", () => {
  const buffer = 90;
  const base = { startSec: 50, endSec: 80 };

  it("moves start within min/max relative to end", () => {
    expect(moveStart(base, 55, buffer)).toEqual({ startSec: 55, endSec: 80 });
    expect(moveStart(base, 78, buffer).startSec).toBe(80 - MIN_CLIP_SEC);
    expect(moveStart(base, 0, buffer).startSec).toBe(80 - MAX_CLIP_SEC);
  });

  it("moves end within min/max relative to start", () => {
    expect(moveEnd(base, 70, buffer)).toEqual({ startSec: 50, endSec: 70 });
    expect(moveEnd(base, 52, buffer).endSec).toBe(50 + MIN_CLIP_SEC);
    // Capped by buffer when start + MAX would exceed it.
    expect(moveEnd(base, 200, buffer).endSec).toBe(buffer);
    expect(moveEnd({ startSec: 10, endSec: 40 }, 200, buffer).endSec).toBe(
      10 + MAX_CLIP_SEC,
    );
  });
});

describe("moveWindow", () => {
  it("slides the window without changing duration", () => {
    const moved = moveWindow({ startSec: 40, endSec: 70 }, 10, 90);
    expect(moved).toEqual({ startSec: 50, endSec: 80 });
    expect(selectionDuration(moved)).toBe(30);
  });

  it("clamps against buffer edges", () => {
    expect(moveWindow({ startSec: 5, endSec: 35 }, -20, 90)).toEqual({
      startSec: 0,
      endSec: 30,
    });
    expect(moveWindow({ startSec: 60, endSec: 90 }, 20, 90)).toEqual({
      startSec: 60,
      endSec: 90,
    });
  });
});

describe("formatTimecode", () => {
  it("formats minutes, seconds, and tenths", () => {
    expect(formatTimecode(0)).toBe("0:00.0");
    expect(formatTimecode(65.4)).toBe("1:05.4");
    expect(formatTimecode(9.99)).toBe("0:09.9");
  });
});
