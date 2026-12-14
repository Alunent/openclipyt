/**
 * Resilient YouTube Live DOM helpers. Selectors are ordered from specific →
 * broad so UI churn (class renames) still finds the player when possible.
 */

const VIDEO_SELECTORS = [
  "ytd-watch-flexy[video-id] video.html5-main-video",
  "#movie_player video.html5-main-video",
  "ytd-player video.html5-main-video",
  "video.html5-main-video",
  "#movie_player video",
  "ytd-player video",
  ".html5-video-player video",
  "video",
] as const;

const LIVE_BADGE_SELECTORS = [
  ".ytp-live-badge",
  ".ytp-live-badge-is-live",
  "button.ytp-live-badge",
  ".ytp-live",
  ".badge-style-type-live-now",
  ".badge-style-type-live-now-alternate",
  "ytd-badge-supported-renderer .badge-style-type-live-now",
  '[aria-label*="LIVE" i]',
  '[aria-label*="En vivo" i]',
] as const;

const CONTROLS_SELECTORS = [
  ".ytp-right-controls",
  ".ytp-chrome-bottom .ytp-right-controls",
  ".html5-video-player .ytp-right-controls",
  ".ytp-chrome-controls .ytp-right-controls",
  ".ytp-chrome-controls",
  ".ytp-chrome-bottom",
] as const;

const TITLE_SELECTORS = [
  "h1.ytd-watch-metadata yt-formatted-string",
  "ytd-watch-metadata h1 yt-formatted-string",
  "#title h1 yt-formatted-string",
  "h1 yt-formatted-string",
  "#title h1",
  "yt-formatted-string.style-scope.ytd-watch-metadata",
] as const;

export function findPlayerVideo(
  root: ParentNode = document,
): HTMLVideoElement | null {
  for (const sel of VIDEO_SELECTORS) {
    const el = root.querySelector<HTMLVideoElement>(sel);
    if (el && isUsableVideo(el)) return el;
  }
  const fallback = root.querySelector<HTMLVideoElement>("video");
  return fallback && isUsableVideo(fallback) ? fallback : fallback;
}

function isUsableVideo(el: HTMLVideoElement): boolean {
  // readyState >= HAVE_METADATA (1) is enough to start warming the buffer.
  return el.readyState >= 1 || el.videoWidth > 0 || Boolean(el.src) || el.srcObject != null;
}

export type LiveDetection = {
  live: boolean;
  reasons: string[];
};

/** Multi-signal live detection for watch /live URLs and player chrome. */
export function detectLivePage(
  doc: Document = document,
  href: string = location.href,
): LiveDetection {
  const reasons: string[] = [];

  try {
    const url = new URL(href);
    if (url.pathname.startsWith("/live/") || url.pathname === "/live") {
      reasons.push("path:/live");
    }
    if (url.searchParams.get("live") === "1") {
      reasons.push("query:live=1");
    }
  } catch {
    /* ignore bad href */
  }

  for (const sel of LIVE_BADGE_SELECTORS) {
    if (doc.querySelector(sel)) {
      reasons.push(`badge:${sel}`);
      break;
    }
  }

  // Theater / watch flexy often exposes a live attribute.
  const flexy = doc.querySelector("ytd-watch-flexy");
  if (flexy?.hasAttribute("is-live-video") || flexy?.getAttribute("live") != null) {
    reasons.push("ytd-watch-flexy:live");
  }

  if (doc.querySelector("#chatframe, ytd-live-chat-frame, #chat")) {
    // Chat alone is not proof (VODs with chat replay), but together with a
    // live badge /live path it strengthens the signal — only count with others.
    if (reasons.length > 0) reasons.push("live-chat");
  }

  return { live: reasons.length > 0, reasons };
}

export function isLikelyLivePage(
  doc: Document = document,
  href: string = location.href,
): boolean {
  return detectLivePage(doc, href).live;
}

/**
 * True when OpenClip should offer clipping: live page, or a playable player
 * video is present (warmup / non-live watch still gets a soft path).
 */
export function canAttemptCapture(
  doc: Document = document,
  href: string = location.href,
): boolean {
  if (isLikelyLivePage(doc, href)) return true;
  return findPlayerVideo(doc) != null;
}

export function describeCaptureBlocker(
  doc: Document = document,
  href: string = location.href,
): string | null {
  if (findPlayerVideo(doc)) return null;
  if (!isLikelyLivePage(doc, href)) {
    return "This tab does not look like a YouTube Live. Open a live stream to clip.";
  }
  return "Could not find the YouTube player video yet. Wait for the stream to load.";
}

export function getVideoId(href: string = location.href): string | null {
  try {
    const url = new URL(href);
    if (url.pathname.startsWith("/live/")) {
      return url.pathname.split("/").filter(Boolean)[1] || null;
    }
    if (url.pathname.startsWith("/shorts/")) {
      return url.pathname.split("/").filter(Boolean)[1] || null;
    }
    if (url.pathname === "/watch" || url.pathname.startsWith("/watch")) {
      return url.searchParams.get("v");
    }
    return url.searchParams.get("v");
  } catch {
    return null;
  }
}

export function getVideoTitle(doc: Document = document): string {
  for (const sel of TITLE_SELECTORS) {
    const text = doc.querySelector(sel)?.textContent?.trim();
    if (text) return text;
  }
  const fromDoc = doc.title.replace(/\s*-\s*YouTube\s*$/i, "").trim();
  return fromDoc || "OpenClip";
}

export function buildWatchTimestampUrl(
  videoId: string | null,
  offsetSec: number,
): string | null {
  if (!videoId) return null;
  const t = Math.max(0, Math.floor(offsetSec));
  return `https://www.youtube.com/watch?v=${videoId}&t=${t}s`;
}

export function findControlsRow(
  root: ParentNode = document,
): HTMLElement | null {
  for (const sel of CONTROLS_SELECTORS) {
    const el = root.querySelector<HTMLElement>(sel);
    if (el) return el;
  }
  return null;
}
