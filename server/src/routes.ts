import { Hono } from "hono";
import { stream } from "hono/streaming";
import type { Config } from "./config.js";
import {
  ClipExpiredError,
  ClipNotFoundError,
  type ClipService,
} from "./clips.js";
import { rateLimitMiddleware, refuseCrossSiteWrites } from "./middleware.js";
import { renderGonePage, renderWatchPage } from "./pages/watch.js";
import type { MemoryRateLimiter } from "./rate-limit.js";

export interface AppDeps {
  config: Config;
  clips: ClipService;
  uploadLimiter: MemoryRateLimiter;
}

export function createApp(deps: AppDeps) {
  const app = new Hono();
  const { config, clips, uploadLimiter } = deps;

  app.use("*", refuseCrossSiteWrites);

  app.get("/health", (c) =>
    c.json({
      ok: true,
      service: "openclip-share",
      storage: config.storageBackend,
      maxUploadBytes: config.maxUploadBytes,
      clipTtlSeconds: config.clipTtlSeconds,
    }),
  );

  app.get("/api/config", (c) =>
    c.json({
      maxUploadBytes: config.maxUploadBytes,
      clipTtlSeconds: config.clipTtlSeconds,
      allowedMimeTypes: config.allowedMimeTypes,
      publicBaseUrl: config.publicBaseUrl,
    }),
  );

  /**
   * Explicit upload endpoint. Multipart field `file` (required), `title` (optional).
   * No accounts — deleteToken is returned once for later deletion.
   */
  app.post("/api/clips", rateLimitMiddleware(uploadLimiter, "upload"), async (c) => {
    let form: FormData;
    try {
      form = await c.req.formData();
    } catch {
      return c.json({ error: "invalid_multipart" }, 400);
    }

    const file = form.get("file");
    if (!(file instanceof File)) {
      return c.json({ error: "file_required", message: "multipart field `file` is required" }, 400);
    }

    if (file.size <= 0) {
      return c.json({ error: "empty_file" }, 400);
    }
    if (file.size > config.maxUploadBytes) {
      return c.json(
        {
          error: "file_too_large",
          maxUploadBytes: config.maxUploadBytes,
          sizeBytes: file.size,
        },
        413,
      );
    }

    const contentType = (file.type || "application/octet-stream").split(";")[0]!.trim();
    if (!config.allowedMimeTypes.includes(contentType)) {
      return c.json(
        {
          error: "unsupported_media_type",
          contentType,
          allowedMimeTypes: config.allowedMimeTypes,
        },
        415,
      );
    }

    const titleField = form.get("title");
    const title =
      typeof titleField === "string" && titleField.trim()
        ? titleField.trim()
        : file.name?.replace(/\.[^.]+$/, "") || "Untitled clip";

    const body = Buffer.from(await file.arrayBuffer());

    try {
      const meta = await clips.create({ title, contentType, body });
      return c.json(
        {
          id: meta.id,
          title: meta.title,
          url: clips.shareUrl(meta.id),
          mediaUrl: clips.mediaUrl(meta.id),
          contentType: meta.contentType,
          sizeBytes: meta.sizeBytes,
          createdAt: meta.createdAt,
          expiresAt: meta.expiresAt,
          deleteToken: meta.deleteToken,
        },
        201,
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : "upload_failed";
      return c.json({ error: "upload_failed", message }, 500);
    }
  });

  app.get("/api/clips/:id", async (c) => {
    const id = c.req.param("id");
    try {
      const meta = await clips.get(id);
      return c.json({
        id: meta.id,
        title: meta.title,
        url: clips.shareUrl(meta.id),
        mediaUrl: clips.mediaUrl(meta.id),
        contentType: meta.contentType,
        sizeBytes: meta.sizeBytes,
        createdAt: meta.createdAt,
        expiresAt: meta.expiresAt,
      });
    } catch (err) {
      if (err instanceof ClipNotFoundError || err instanceof ClipExpiredError) {
        return c.json({ error: "not_found" }, 404);
      }
      throw err;
    }
  });

  app.get("/api/clips/:id/media", async (c) => {
    const id = c.req.param("id");
    try {
      const { meta, object } = await clips.getMedia(id);
      c.header("Content-Type", meta.contentType);
      c.header("Cache-Control", "public, max-age=3600");
      c.header("Content-Disposition", `inline; filename="${meta.id}"`);
      if (object.contentLength !== undefined) {
        c.header("Content-Length", String(object.contentLength));
      }

      if (Buffer.isBuffer(object.body)) {
        return c.body(new Uint8Array(object.body));
      }

      return stream(c, async (s) => {
        if (object.body instanceof ReadableStream) {
          const reader = object.body.getReader();
          for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            if (value) await s.write(value);
          }
          return;
        }
        for await (const chunk of object.body) {
          const bytes = typeof chunk === "number" ? Uint8Array.of(chunk) : new Uint8Array(chunk);
          await s.write(bytes);
        }
      });
    } catch (err) {
      if (err instanceof ClipNotFoundError || err instanceof ClipExpiredError) {
        return c.json({ error: "not_found" }, 404);
      }
      throw err;
    }
  });

  app.delete("/api/clips/:id", rateLimitMiddleware(uploadLimiter, "delete"), async (c) => {
    const id = c.req.param("id");
    if (!id) {
      return c.json({ error: "not_found" }, 404);
    }
    const headerToken = c.req.header("x-delete-token");
    const queryToken = c.req.query("deleteToken");
    const token = (headerToken ?? queryToken ?? "").toString();
    if (!token) {
      return c.json({ error: "delete_token_required" }, 401);
    }
    try {
      await clips.delete(id, token);
      return c.json({ ok: true, id });
    } catch (err) {
      if (err instanceof ClipNotFoundError) {
        return c.json({ error: "not_found" }, 404);
      }
      if (err instanceof Error && err.message === "Invalid delete token") {
        return c.json({ error: "invalid_delete_token" }, 403);
      }
      throw err;
    }
  });

  app.get("/c/:id", async (c) => {
    const id = c.req.param("id");
    try {
      const meta = await clips.get(id);
      const html = renderWatchPage(meta, clips.mediaUrl(meta.id));
      return c.html(html);
    } catch (err) {
      if (err instanceof ClipExpiredError) {
        return c.html(renderGonePage("Este clip expiró y ya no está disponible."), 410);
      }
      if (err instanceof ClipNotFoundError) {
        return c.html(renderGonePage("No encontramos este clip."), 404);
      }
      throw err;
    }
  });

  app.notFound((c) => {
    if (c.req.path.startsWith("/api/")) {
      return c.json({ error: "not_found" }, 404);
    }
    return c.html(renderGonePage("Página no encontrada."), 404);
  });

  return app;
}
