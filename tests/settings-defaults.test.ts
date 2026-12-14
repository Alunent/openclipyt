import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "../src/lib/types";

describe("DEFAULT_SETTINGS", () => {
  it("uses Twitch-like clip and buffer defaults", () => {
    expect(DEFAULT_SETTINGS.defaultClipSec).toBe(30);
    expect(DEFAULT_SETTINGS.bufferSec).toBe(90);
    expect(DEFAULT_SETTINGS.muteLiveWhileEditing).toBe(true);
  });

  it("starts with empty donation placeholders", () => {
    expect(DEFAULT_SETTINGS.cryptoBtc).toBe("");
    expect(DEFAULT_SETTINGS.cryptoEth).toBe("");
    expect(DEFAULT_SETTINGS.cryptoSol).toBe("");
    expect(DEFAULT_SETTINGS.buyMeCoffeeUrl).toBe("");
  });
});
