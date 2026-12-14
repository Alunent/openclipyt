import type { ClipDraft } from "../../lib/types";

export type ClipEditorViewStatus = "ready" | "empty" | "loading" | "error";

/** Payload passed to `onShare` / handy for host-side upload or copy-link. */
export type ClipSharePayload = {
  blob: Blob;
  objectUrl: string;
  startSec: number;
  endSec: number;
  durationSec: number;
  title: string;
  watchUrl: string | null;
  draft: ClipDraft;
};

export type ClipExportPayload = ClipSharePayload;
