import { describe, expect, it } from "vitest";
import { isNewerVersion } from "../src/lib/version";

describe("isNewerVersion", () => {
  it("detects newer patch/minor/major", () => {
    expect(isNewerVersion("0.2.0", "0.1.0")).toBe(true);
    expect(isNewerVersion("0.1.1", "0.1.0")).toBe(true);
    expect(isNewerVersion("1.0.0", "0.9.9")).toBe(true);
  });

  it("rejects equal or older", () => {
    expect(isNewerVersion("0.1.0", "0.1.0")).toBe(false);
    expect(isNewerVersion("0.1.0", "0.2.0")).toBe(false);
  });

  it("accepts v-prefix", () => {
    expect(isNewerVersion("v0.3.0", "0.2.9")).toBe(true);
  });
});
