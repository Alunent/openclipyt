import type { Context, Next } from "hono";
import type { MemoryRateLimiter } from "./rate-limit.js";

/**
 * Block cross-site state-changing requests when Sec-Fetch-Site is present
 * and not same-origin/none. Missing header is allowed (extension / curl).
 */
export async function refuseCrossSiteWrites(c: Context, next: Next) {
  const method = c.req.method.toUpperCase();
  if (method !== "GET" && method !== "HEAD" && method !== "OPTIONS") {
    const site = c.req.header("sec-fetch-site");
    if (site && site !== "same-origin" && site !== "none") {
      return c.json({ error: "cross_site_write_refused" }, 403);
    }
  }
  await next();
}

export function rateLimitMiddleware(limiter: MemoryRateLimiter, prefix = "ip") {
  return async (c: Context, next: Next) => {
    const forwarded = c.req.header("x-forwarded-for");
    const ip =
      (forwarded ? forwarded.split(",")[0]?.trim() : undefined) ||
      c.req.header("x-real-ip") ||
      "unknown";
    const result = limiter.check(`${prefix}:${ip}`);
    c.header("X-RateLimit-Remaining", String(result.remaining));
    if (!result.allowed) {
      const retrySec = Math.ceil(result.retryAfterMs / 1000);
      c.header("Retry-After", String(retrySec));
      return c.json({ error: "rate_limited", retryAfterSeconds: retrySec }, 429);
    }
    await next();
  };
}
