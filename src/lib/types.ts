export type BufferStatus = "idle" | "warming" | "ready" | "error";

export type ClipDraft = {
  id: string;
  blob: Blob;
  objectUrl: string;
  durationSec: number;
  createdAt: number;
  videoId: string | null;
  titleHint: string;
  watchUrl: string | null;
  channelName: string;
  channelUrl: string | null;
};

export type StoredSettings = {
  defaultClipSec: number;
  bufferSec: number;
  muteLiveWhileEditing: boolean;
  cryptoBtc: string;
  cryptoEth: string;
  cryptoSol: string;
  cryptoUsdt: string;
  buyMeCoffeeUrl: string;
};

export const DEFAULT_SETTINGS: StoredSettings = {
  defaultClipSec: 30,
  bufferSec: 90,
  muteLiveWhileEditing: true,
  // Misma 0x: BTC/SOL/USDT BEP-20 (BSC); USDC/ETH en Ethereum.
  cryptoBtc: "0x826d1973683330555b4d0300b78f4fab656f120e",
  cryptoEth: "0x826d1973683330555b4d0300b78f4fab656f120e",
  cryptoSol: "0x826d1973683330555b4d0300b78f4fab656f120e",
  cryptoUsdt: "0x826d1973683330555b4d0300b78f4fab656f120e",
  buyMeCoffeeUrl: "",
};

export type ClipMessage =
  | { type: "OPENCLIP_TRIGGER" }
  | { type: "OPENCLIP_PING" };
