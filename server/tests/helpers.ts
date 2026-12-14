import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import type { Config } from "../src/config.js";
import { ClipService } from "../src/clips.js";
import { FileMetadataStore } from "../src/metadata.js";
import { MemoryRateLimiter } from "../src/rate-limit.js";
import { createApp } from "../src/routes.js";
import { LocalObjectStorage } from "../src/storage/local.js";

export function testConfig(overrides: Partial<Config> = {}): Config {
  return {
    port: 3847,
    host: "127.0.0.1",
    publicBaseUrl: "http://127.0.0.1:3847",
    maxUploadBytes: 1024 * 1024,
    clipTtlSeconds: 3600,
    rateLimitWindowMs: 60_000,
    rateLimitMax: 100,
    allowedMimeTypes: ["video/webm", "video/mp4"],
    storageBackend: "local",
    localStoragePath: "./data/clips",
    metadataPath: "./data/metadata",
    s3: {
      region: "auto",
      bucket: "",
      accessKeyId: "",
      secretAccessKey: "",
      forcePathStyle: true,
    },
    ...overrides,
  };
}

export async function createTestApp(overrides: Partial<Config> = {}) {
  const root = await mkdtemp(path.join(tmpdir(), "openclip-"));
  const config = testConfig({
    localStoragePath: path.join(root, "clips"),
    metadataPath: path.join(root, "meta"),
    ...overrides,
  });
  const storage = new LocalObjectStorage(config.localStoragePath);
  const meta = new FileMetadataStore(config.metadataPath);
  const clips = new ClipService(config, storage, meta);
  const uploadLimiter = new MemoryRateLimiter(config.rateLimitWindowMs, config.rateLimitMax);
  const app = createApp({ config, clips, uploadLimiter });

  return {
    app,
    clips,
    config,
    uploadLimiter,
    root,
    async cleanup() {
      await rm(root, { recursive: true, force: true });
    },
  };
}

export function tinyWebm(): File {
  // Minimal bytes labeled as webm for API tests (not a real playable file)
  const bytes = new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 0x00, 0x00, 0x00, 0x01]);
  return new File([bytes], "clip.webm", { type: "video/webm" });
}
