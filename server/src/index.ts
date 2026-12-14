import { serve } from "@hono/node-server";
import { mkdir } from "node:fs/promises";
import { loadConfig } from "./config.js";
import { ClipService } from "./clips.js";
import { FileMetadataStore } from "./metadata.js";
import { MemoryRateLimiter } from "./rate-limit.js";
import { createApp } from "./routes.js";
import { createStorage } from "./storage/index.js";

async function main() {
  const config = loadConfig();

  if (config.storageBackend === "local") {
    await mkdir(config.localStoragePath, { recursive: true });
  }
  await mkdir(config.metadataPath, { recursive: true });

  const storage = createStorage(config);
  const meta = new FileMetadataStore(config.metadataPath);
  const clips = new ClipService(config, storage, meta);
  const uploadLimiter = new MemoryRateLimiter(config.rateLimitWindowMs, config.rateLimitMax);

  const app = createApp({ config, clips, uploadLimiter });

  // Periodic TTL purge (every 15 minutes)
  const purgeMs = 15 * 60 * 1000;
  const purge = async () => {
    try {
      const n = await clips.purgeExpired();
      if (n > 0) console.log(`[openclip] purged ${n} expired clip(s)`);
    } catch (err) {
      console.error("[openclip] purge failed", err);
    }
  };
  void purge();
  setInterval(purge, purgeMs);

  console.log(
    `[openclip] listening on http://${config.host}:${config.port} (storage=${config.storageBackend})`,
  );
  serve({ fetch: app.fetch, hostname: config.host, port: config.port });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
