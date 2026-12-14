export type StorageBackend = "local" | "s3";

export interface Config {
  port: number;
  host: string;
  publicBaseUrl: string;
  maxUploadBytes: number;
  clipTtlSeconds: number;
  rateLimitWindowMs: number;
  rateLimitMax: number;
  allowedMimeTypes: string[];
  storageBackend: StorageBackend;
  localStoragePath: string;
  s3: {
    endpoint?: string;
    region: string;
    bucket: string;
    accessKeyId: string;
    secretAccessKey: string;
    forcePathStyle: boolean;
    publicBaseUrl?: string;
  };
  metadataPath: string;
}

function envInt(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw === "") return fallback;
  const n = Number.parseInt(raw, 10);
  if (!Number.isFinite(n) || n <= 0) {
    throw new Error(`Invalid integer for ${name}: ${raw}`);
  }
  return n;
}

function envBool(name: string, fallback: boolean): boolean {
  const raw = process.env[name];
  if (raw === undefined || raw === "") return fallback;
  return ["1", "true", "yes", "on"].includes(raw.toLowerCase());
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const storageBackend = (env.STORAGE_BACKEND ?? "local").toLowerCase() as StorageBackend;
  if (storageBackend !== "local" && storageBackend !== "s3") {
    throw new Error(`STORAGE_BACKEND must be "local" or "s3", got: ${storageBackend}`);
  }

  const allowedMime = (env.ALLOWED_MIME_TYPES ?? "video/webm,video/mp4,video/quicktime")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const config: Config = {
    port: envInt("PORT", 3847),
    host: env.HOST ?? "0.0.0.0",
    publicBaseUrl: (env.PUBLIC_BASE_URL ?? "http://127.0.0.1:3847").replace(/\/$/, ""),
    maxUploadBytes: envInt("MAX_UPLOAD_BYTES", 50 * 1024 * 1024),
    clipTtlSeconds: envInt("CLIP_TTL_SECONDS", 7 * 24 * 60 * 60),
    rateLimitWindowMs: envInt("RATE_LIMIT_WINDOW_MS", 60_000),
    rateLimitMax: envInt("RATE_LIMIT_MAX", 20),
    allowedMimeTypes: allowedMime,
    storageBackend,
    localStoragePath: env.LOCAL_STORAGE_PATH ?? "./data/clips",
    metadataPath: env.METADATA_PATH ?? "./data/metadata",
    s3: {
      endpoint: env.S3_ENDPOINT || undefined,
      region: env.S3_REGION ?? "auto",
      bucket: env.S3_BUCKET ?? "",
      accessKeyId: env.S3_ACCESS_KEY_ID ?? "",
      secretAccessKey: env.S3_SECRET_ACCESS_KEY ?? "",
      forcePathStyle: envBool("S3_FORCE_PATH_STYLE", true),
      publicBaseUrl: env.S3_PUBLIC_BASE_URL || undefined,
    },
  };

  if (storageBackend === "s3") {
    if (!config.s3.bucket || !config.s3.accessKeyId || !config.s3.secretAccessKey) {
      throw new Error(
        "S3 backend requires S3_BUCKET, S3_ACCESS_KEY_ID, and S3_SECRET_ACCESS_KEY",
      );
    }
  }

  return config;
}
