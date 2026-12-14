import { describe, expect, it } from "vitest";
import { buildWatchTimestampUrl } from "../src/lib/youtube";

describe("buildWatchTimestampUrl", () => {
  it("builds a watch URL with floored non-negative timestamp", () => {
    expect(buildWatchTimestampUrl("abc123", 12.9)).toBe(
      "https://www.youtube.com/watch?v=abc123&t=12s",
    );
  });

  it("clamps negative offsets to zero", () => {
    expect(buildWatchTimestampUrl("abc123", -5)).toBe(
      "https://www.youtube.com/watch?v=abc123&t=0s",
    );
  });

  it("returns null without a video id", () => {
    expect(buildWatchTimestampUrl(null, 10)).toBeNull();
  });
});
