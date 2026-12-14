import { afterEach, describe, expect, it } from "vitest";
import { createTestApp, tinyWebm } from "./helpers.js";

const cleanups: Array<() => Promise<void>> = [];

afterEach(async () => {
  while (cleanups.length) {
    const fn = cleanups.pop();
    if (fn) await fn();
  }
});

describe("OpenClip share API", () => {
  it("health and public config", async () => {
    const ctx = await createTestApp();
    cleanups.push(ctx.cleanup);

    const health = await ctx.app.request("/health");
    expect(health.status).toBe(200);
    const h = await health.json();
    expect(h.ok).toBe(true);
    expect(h.storage).toBe("local");

    const conf = await ctx.app.request("/api/config");
    expect(conf.status).toBe(200);
    const body = await conf.json();
    expect(body.maxUploadBytes).toBe(ctx.config.maxUploadBytes);
    expect(body.allowedMimeTypes).toContain("video/webm");
  });

  it("uploads a clip and returns short id + urls", async () => {
    const ctx = await createTestApp();
    cleanups.push(ctx.cleanup);

    const form = new FormData();
    form.set("file", tinyWebm());
    form.set("title", "Momento épico");

    const res = await ctx.app.request("/api/clips", { method: "POST", body: form });
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.id).toMatch(/^[0-9A-Za-z]{8}$/);
    expect(body.title).toBe("Momento épico");
    expect(body.url).toBe(`http://127.0.0.1:3847/c/${body.id}`);
    expect(body.mediaUrl).toContain(`/api/clips/${body.id}/media`);
    expect(body.deleteToken).toBeTruthy();
    expect(body.expiresAt).toBeTruthy();
  });

  it("serves metadata, media and watch page", async () => {
    const ctx = await createTestApp();
    cleanups.push(ctx.cleanup);

    const form = new FormData();
    form.set("file", tinyWebm());
    form.set("title", "Watch me");
    const created = await (await ctx.app.request("/api/clips", { method: "POST", body: form })).json();

    const meta = await ctx.app.request(`/api/clips/${created.id}`);
    expect(meta.status).toBe(200);
    const m = await meta.json();
    expect(m.title).toBe("Watch me");
    expect(m.deleteToken).toBeUndefined();

    const media = await ctx.app.request(`/api/clips/${created.id}/media`);
    expect(media.status).toBe(200);
    expect(media.headers.get("content-type")).toBe("video/webm");
    const buf = Buffer.from(await media.arrayBuffer());
    expect(buf.byteLength).toBeGreaterThan(0);

    const page = await ctx.app.request(`/c/${created.id}`);
    expect(page.status).toBe(200);
    expect(page.headers.get("content-type")).toMatch(/text\/html/);
    const html = await page.text();
    expect(html).toContain("Watch me");
    expect(html).toContain(`/api/clips/${created.id}/media`);
    expect(html).toContain("OpenClip");
  });

  it("rejects oversized and unsupported types", async () => {
    const ctx = await createTestApp({ maxUploadBytes: 16 });
    cleanups.push(ctx.cleanup);

    const big = new File([new Uint8Array(32)], "big.webm", { type: "video/webm" });
    const formBig = new FormData();
    formBig.set("file", big);
    const oversized = await ctx.app.request("/api/clips", { method: "POST", body: formBig });
    expect(oversized.status).toBe(413);

    const bad = new File([new Uint8Array(8)], "x.gif", { type: "image/gif" });
    const formBad = new FormData();
    formBad.set("file", bad);
    const unsupported = await ctx.app.request("/api/clips", { method: "POST", body: formBad });
    expect(unsupported.status).toBe(415);
  });

  it("deletes with token and refuses cross-site writes", async () => {
    const ctx = await createTestApp();
    cleanups.push(ctx.cleanup);

    const form = new FormData();
    form.set("file", tinyWebm());
    const created = await (await ctx.app.request("/api/clips", { method: "POST", body: form })).json();

    const cross = await ctx.app.request(`/api/clips/${created.id}`, {
      method: "DELETE",
      headers: {
        "x-delete-token": created.deleteToken,
        "sec-fetch-site": "cross-site",
      },
    });
    expect(cross.status).toBe(403);

    const del = await ctx.app.request(`/api/clips/${created.id}`, {
      method: "DELETE",
      headers: { "x-delete-token": created.deleteToken, "sec-fetch-site": "none" },
    });
    expect(del.status).toBe(200);

    const gone = await ctx.app.request(`/api/clips/${created.id}`);
    expect(gone.status).toBe(404);
  });

  it("rate limits uploads", async () => {
    const ctx = await createTestApp({ rateLimitMax: 2, rateLimitWindowMs: 60_000 });
    cleanups.push(ctx.cleanup);

    for (let i = 0; i < 2; i++) {
      const form = new FormData();
      form.set("file", tinyWebm());
      const res = await ctx.app.request("/api/clips", {
        method: "POST",
        body: form,
        headers: { "x-forwarded-for": "203.0.113.9" },
      });
      expect(res.status).toBe(201);
    }

    const form = new FormData();
    form.set("file", tinyWebm());
    const blocked = await ctx.app.request("/api/clips", {
      method: "POST",
      body: form,
      headers: { "x-forwarded-for": "203.0.113.9" },
    });
    expect(blocked.status).toBe(429);
  });

  it("expires clips via TTL", async () => {
    const ctx = await createTestApp({ clipTtlSeconds: 1 });
    cleanups.push(ctx.cleanup);

    const form = new FormData();
    form.set("file", tinyWebm());
    const created = await (await ctx.app.request("/api/clips", { method: "POST", body: form })).json();

    // Force expiry by rewriting metadata timestamp through service purge path
    await new Promise((r) => setTimeout(r, 1100));
    const page = await ctx.app.request(`/c/${created.id}`);
    expect(page.status).toBe(410);
  });
});
