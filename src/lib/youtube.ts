export function findPlayerVideo(): HTMLVideoElement | null {
  const selectors = [
    "video.html5-main-video",
    "#movie_player video",
    "ytd-player video",
    "video",
  ];
  for (const sel of selectors) {
    const el = document.querySelector<HTMLVideoElement>(sel);
    if (el && el.readyState >= 1) return el;
  }
  return document.querySelector<HTMLVideoElement>("video");
}

export function isLikelyLivePage(): boolean {
  const href = location.href;
  if (href.includes("/live")) return true;
  if (document.querySelector(".ytp-live-badge")) return true;
  if (document.querySelector(".ytp-live")) return true;
  const liveBadge = document.querySelector(
    "ytd-badge-supported-renderer, .badge-style-type-live-now-alternate, .ytp-live-badge-is-live",
  );
  return Boolean(liveBadge);
}

export function getVideoId(): string | null {
  try {
    const url = new URL(location.href);
    if (url.pathname.startsWith("/live/")) {
      return url.pathname.split("/")[2] || null;
    }
    return url.searchParams.get("v");
  } catch {
    return null;
  }
}

export function getVideoTitle(): string {
  const title =
    document
      .querySelector(
        "h1.ytd-watch-metadata yt-formatted-string, h1 yt-formatted-string, #title h1",
      )
      ?.textContent?.trim() ||
    document.title.replace(/ - YouTube$/, "").trim();
  return title || "OpenClip";
}

export function buildWatchTimestampUrl(
  videoId: string | null,
  offsetSec: number,
): string | null {
  if (!videoId) return null;
  const t = Math.max(0, Math.floor(offsetSec));
  return `https://www.youtube.com/watch?v=${videoId}&t=${t}s`;
}

export function findControlsRow(): HTMLElement | null {
  return (
    document.querySelector<HTMLElement>(".ytp-right-controls") ||
    document.querySelector<HTMLElement>(".ytp-chrome-controls") ||
    null
  );
}
