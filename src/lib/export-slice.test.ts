import { describe, expect, it } from "vitest";
import {
  blobTypeFromMime,
  clampExportRange,
  pickRecorderMimeType,
} from "./export-math";

describe("clampExportRange", () => {
  it("enforces a minimum 0.5s duration", () => {
    const range = clampExportRange(10, 10.1);
    expect(range.durationSec).toBe(0.5);
    expect(range.endSec).toBe(range.startSec + 0.5);
  });

  it("clamps negative starts to 0", () => {
    const range = clampExportRange(-4, 6);
    expect(range.startSec).toBe(0);
    expect(range.durationSec).toBe(6);
  });

  it("respects media duration when provided", () => {
    const range = clampExportRange(8, 20, 12);
    expect(range.startSec).toBe(8);
    expect(range.endSec).toBe(12);
    expect(range.durationSec).toBe(4);
  });

  it("handles start past media end", () => {
    const range = clampExportRange(50, 60, 40);
    expect(range.startSec).toBe(40);
    expect(range.durationSec).toBeGreaterThanOrEqual(0.5);
  });
});

describe("pickRecorderMimeType", () => {
  it("returns the first supported candidate", () => {
    expect(
      pickRecorderMimeType((m) => m === "video/webm;codecs=vp8,opus"),
    ).toBe("video/webm;codecs=vp8,opus");
  });

  it("falls back to video/webm when nothing matches", () => {
    expect(pickRecorderMimeType(() => false)).toBe("video/webm");
  });
});

describe("blobTypeFromMime", () => {
  it("strips codec parameters", () => {
    expect(blobTypeFromMime("video/webm;codecs=vp8,opus")).toBe("video/webm");
  });
});
