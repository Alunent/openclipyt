/**
 * Typed client for the optional OpenClip share server.
 *
 * Contract: `server/README.md` on branch `feat/share-server`
 * (GET /api/config, POST /api/clips multipart).
 *
 * Uploads must only run after an **explicit** user action. Callers should
 * gate on {@link StoredSettings.shareOptIn} and a configured base URL.
 */

import type { StoredSettings } from "./types";

/** Default local share server (see server README). */
export const DEFAULT_SHARE_BASE_URL = "http://127.0.0.1:3847";

export type ShareServerConfig = {
  maxUploadBytes: number;
  clipTtlSeconds: number;
  allowedMimeTypes: string[];
  publicBaseUrl: string;
};

export type ShareUploadResult = {
  id: string;
  title?: string;
  url: string;
  mediaUrl: string;
  contentType?: string;
  sizeBytes?: number;
  createdAt?: string;
  expiresAt: string;
  deleteToken: string;
};

export type ShareApiErrorCode =
  | "not_configured"
  | "opt_in_required"
  | "file_too_large"
  | "unsupported_media_type"
  | "rate_limited"
  | "http_error"
  | "network_error"
  | "invalid_response";

export class ShareApiError extends Error {
  readonly code: ShareApiErrorCode;
  readonly status?: number;
  readonly body?: unknown;

  constructor(
    code: ShareApiErrorCode,
    message: string,
    options?: { status?: number; body?: unknown },
  ) {
    super(message);
    this.name = "ShareApiError";
    this.code = code;
    this.status = options?.status;
    this.body = options?.body;
  }
}

export type UploadClipInput = {
  /** Share server base URL (PUBLIC_BASE_URL), e.g. http://127.0.0.1:3847 */
  baseUrl: string;
  file: Blob;
  title?: string;
  filename?: string;
  signal?: AbortSignal;
  /** Skip GET /api/config size/MIME checks when already validated. */
  skipConfigCheck?: boolean;
};

/** Normalize user-entered base URL (trim, strip trailing slash). */
export function normalizeShareBaseUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      throw new Error("Share server URL must be http(s)");
    }
    return url.origin + (url.pathname === "/" ? "" : url.pathname.replace(/\/+$/, ""));
  } catch (err) {
    throw new ShareApiError(
      "invalid_response",
      err instanceof Error ? err.message : "Invalid share server URL",
    );
  }
}

export function isShareReady(settings: Pick<
  StoredSettings,
  "shareOptIn" | "shareServerUrl"
>): boolean {
  return Boolean(settings.shareOptIn && settings.shareServerUrl.trim());
}

export async function fetchShareConfig(
  baseUrl: string,
  signal?: AbortSignal,
): Promise<ShareServerConfig> {
  const root = normalizeShareBaseUrl(baseUrl);
  if (!root) {
    throw new ShareApiError("not_configured", "Share server URL is empty");
  }

  let response: Response;
  try {
    response = await fetch(`${root}/api/config`, {
      method: "GET",
      signal,
      headers: { Accept: "application/json" },
    });
  } catch (err) {
    throw new ShareApiError(
      "network_error",
      err instanceof Error ? err.message : "Network error talking to share server",
    );
  }

  if (!response.ok) {
    throw new ShareApiError("http_error", `GET /api/config failed (${response.status})`, {
      status: response.status,
    });
  }

  const data = (await response.json()) as Partial<ShareServerConfig>;
  if (
    typeof data.maxUploadBytes !== "number" ||
    typeof data.clipTtlSeconds !== "number" ||
    !Array.isArray(data.allowedMimeTypes)
  ) {
    throw new ShareApiError("invalid_response", "Unexpected /api/config payload", {
      body: data,
    });
  }

  return {
    maxUploadBytes: data.maxUploadBytes,
    clipTtlSeconds: data.clipTtlSeconds,
    allowedMimeTypes: data.allowedMimeTypes.map(String),
    publicBaseUrl: String(data.publicBaseUrl ?? root),
  };
}

/**
 * Upload a clip via POST /api/clips (multipart: `file`, optional `title`).
 * Only call after an explicit user gesture and when share is opted in.
 */
export async function uploadClip(input: UploadClipInput): Promise<ShareUploadResult> {
  const root = normalizeShareBaseUrl(input.baseUrl);
  if (!root) {
    throw new ShareApiError("not_configured", "Share server URL is empty");
  }
  if (!input.file || input.file.size === 0) {
    throw new ShareApiError("invalid_response", "Clip file is empty");
  }

  if (!input.skipConfigCheck) {
    const config = await fetchShareConfig(root, input.signal);
    if (input.file.size > config.maxUploadBytes) {
      throw new ShareApiError(
        "file_too_large",
        `Clip is ${input.file.size} bytes; server max is ${config.maxUploadBytes}`,
        { body: config },
      );
    }
    const mime = input.file.type || "application/octet-stream";
    const allowed = config.allowedMimeTypes.some(
      (t) => mime === t || mime.startsWith(`${t};`),
    );
    if (config.allowedMimeTypes.length > 0 && !allowed) {
      throw new ShareApiError(
        "unsupported_media_type",
        `MIME ${mime} is not in ${config.allowedMimeTypes.join(", ")}`,
        { body: config },
      );
    }
  }

  const form = new FormData();
  const filename =
    input.filename ||
    guessFilename(input.file.type) ||
    "openclip.webm";
  form.append("file", input.file, filename);
  if (input.title?.trim()) {
    form.append("title", input.title.trim().slice(0, 200));
  }

  let response: Response;
  try {
    response = await fetch(`${root}/api/clips`, {
      method: "POST",
      body: form,
      signal: input.signal,
    });
  } catch (err) {
    throw new ShareApiError(
      "network_error",
      err instanceof Error ? err.message : "Network error uploading clip",
    );
  }

  const body = await safeJson(response);

  if (response.status === 413) {
    throw new ShareApiError("file_too_large", "Share server rejected: file too large", {
      status: 413,
      body,
    });
  }
  if (response.status === 415) {
    throw new ShareApiError(
      "unsupported_media_type",
      "Share server rejected: unsupported media type",
      { status: 415, body },
    );
  }
  if (response.status === 429) {
    throw new ShareApiError("rate_limited", "Share server rate limited the upload", {
      status: 429,
      body,
    });
  }
  if (!response.ok) {
    throw new ShareApiError(
      "http_error",
      `POST /api/clips failed (${response.status})`,
      { status: response.status, body },
    );
  }

  const data = body as Partial<ShareUploadResult>;
  if (
    typeof data.id !== "string" ||
    typeof data.url !== "string" ||
    typeof data.mediaUrl !== "string" ||
    typeof data.deleteToken !== "string" ||
    typeof data.expiresAt !== "string"
  ) {
    throw new ShareApiError("invalid_response", "Unexpected POST /api/clips payload", {
      status: response.status,
      body,
    });
  }

  return {
    id: data.id,
    title: data.title,
    url: data.url,
    mediaUrl: data.mediaUrl,
    contentType: data.contentType,
    sizeBytes: data.sizeBytes,
    createdAt: data.createdAt,
    expiresAt: data.expiresAt,
    deleteToken: data.deleteToken,
  };
}

/**
 * Convenience: upload only when settings have opt-in + URL.
 * Throws {@link ShareApiError} with `opt_in_required` / `not_configured` otherwise.
 */
export async function uploadClipWithSettings(
  settings: Pick<StoredSettings, "shareOptIn" | "shareServerUrl">,
  file: Blob,
  options?: { title?: string; filename?: string; signal?: AbortSignal },
): Promise<ShareUploadResult> {
  if (!settings.shareOptIn) {
    throw new ShareApiError(
      "opt_in_required",
      "Enable “Upload to share server” in OpenClip options before sharing",
    );
  }
  const baseUrl = settings.shareServerUrl.trim() || DEFAULT_SHARE_BASE_URL;
  if (!settings.shareServerUrl.trim()) {
    throw new ShareApiError(
      "not_configured",
      "Set a share server URL in OpenClip options",
    );
  }
  return uploadClip({
    baseUrl,
    file,
    title: options?.title,
    filename: options?.filename,
    signal: options?.signal,
  });
}

function guessFilename(mime: string): string | null {
  if (mime.includes("mp4")) return "openclip.mp4";
  if (mime.includes("quicktime")) return "openclip.mov";
  if (mime.includes("webm")) return "openclip.webm";
  return null;
}

async function safeJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}
