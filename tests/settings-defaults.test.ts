import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "../src/lib/types";

describe("DEFAULT_SETTINGS", () => {
  it("uses Twitch-like clip and buffer defaults", () => {
    expect(DEFAULT_SETTINGS.defaultClipSec).toBe(30);
    expect(DEFAULT_SETTINGS.bufferSec).toBe(90);
    expect(DEFAULT_SETTINGS.muteLiveWhileEditing).toBe(true);
  });

  it("ships the project donation address for BTC/ETH/SOL/USDT fields", () => {
    const addr = "0x826d1973683330555b4d0300b78f4fab656f120e";
    expect(DEFAULT_SETTINGS.cryptoBtc).toBe(addr);
    expect(DEFAULT_SETTINGS.cryptoEth).toBe(addr);
    expect(DEFAULT_SETTINGS.cryptoSol).toBe(addr);
    expect(DEFAULT_SETTINGS.cryptoUsdt).toBe(addr);
    expect(DEFAULT_SETTINGS.buyMeCoffeeUrl).toBe("");
  });
});
