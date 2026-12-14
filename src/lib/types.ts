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
};

export type StoredSettings = {
  defaultClipSec: number;
  bufferSec: number;
  muteLiveWhileEditing: boolean;
  cryptoBtc: string;
  cryptoEth: string;
  cryptoSol: string;
  buyMeCoffeeUrl: string;
};

export const DEFAULT_SETTINGS: StoredSettings = {
  defaultClipSec: 30,
  bufferSec: 90,
  muteLiveWhileEditing: true,
  cryptoBtc: "",
  cryptoEth: "",
  cryptoSol: "",
  buyMeCoffeeUrl: "",
};

export type ClipMessage =
  | { type: "OPENCLIP_TRIGGER" }
  | { type: "OPENCLIP_PING" };
