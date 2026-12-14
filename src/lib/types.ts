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
  /** Explicit opt-in before any upload to a share server. */
  shareOptIn: boolean;
  /** Share server PUBLIC_BASE_URL (default local: http://127.0.0.1:3847). */
  shareServerUrl: string;
  cryptoBtc: string;
  cryptoEth: string;
  cryptoSol: string;
  buyMeCoffeeUrl: string;
};

export const DEFAULT_SETTINGS: StoredSettings = {
  defaultClipSec: 30,
  bufferSec: 90,
  muteLiveWhileEditing: true,
  shareOptIn: false,
  shareServerUrl: "http://127.0.0.1:3847",
  cryptoBtc: "",
  cryptoEth: "",
  cryptoSol: "",
  buyMeCoffeeUrl: "",
};

export type ClipMessage =
  | { type: "OPENCLIP_TRIGGER" }
  | { type: "OPENCLIP_PING" }
  | { type: "OPENCLIP_STATUS_REQUEST" };
