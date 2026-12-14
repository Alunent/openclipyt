import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { LocalObjectStorage } from "../src/storage/local.js";
import { MemoryRateLimiter } from "../src/rate-limit.js";
import { loadConfig } from "../src/config.js";

const dirs: string[] = [];

afterEach(async () => {
  while (dirs.length) {
    const d = dirs.pop();
    if (d) await rm(d, { recursive: true, force: true });
  }
});

describe("LocalObjectStorage", () => {
  it("puts, gets, exists and deletes", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "oc-storage-"));
    dirs.push(root);
    const storage = new LocalObjectStorage(root);
    const key = "clips/abc.webm";
    const payload = Buffer.from("hello-clip");

    await storage.put({ key, body: payload, contentType: "video/webm" });
    expect(await storage.exists(key)).toBe(true);

    const got = await storage.get(key);
    expect(got).not.toBeNull();
    expect(got!.contentLength).toBe(payload.byteLength);

    if (got!.body instanceof ReadableStream) {
      const reader = got!.body.getReader();
      const chunks: Uint8Array[] = [];
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) chunks.push(value);
      }
      expect(Buffer.concat(chunks.map((c) => Buffer.from(c))).toString()).toBe("hello-clip");
    }

    await storage.delete(key);
    expect(await storage.exists(key)).toBe(false);
    expect(await storage.get(key)).toBeNull();
  });
});

describe("config + rate limiter", () => {
  it("loads defaults and validates s3", () => {
    const cfg = loadConfig({});
    expect(cfg.storageBackend).toBe("local");
    expect(cfg.port).toBe(3847);

    expect(() =>
      loadConfig({
        STORAGE_BACKEND: "s3",
        S3_BUCKET: "",
        S3_ACCESS_KEY_ID: "x",
        S3_SECRET_ACCESS_KEY: "y",
      }),
    ).toThrow(/S3_BUCKET/);
  });

  it("rate limiter window", () => {
    const lim = new MemoryRateLimiter(10_000, 2);
    expect(lim.check("a").allowed).toBe(true);
    expect(lim.check("a").allowed).toBe(true);
    expect(lim.check("a").allowed).toBe(false);
    expect(lim.check("b").allowed).toBe(true);
  });
});
