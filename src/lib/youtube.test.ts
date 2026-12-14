import { afterEach, describe, expect, it } from "vitest";
import {
  buildWatchTimestampUrl,
  canAttemptCapture,
  describeCaptureBlocker,
  detectLivePage,
  findControlsRow,
  findPlayerVideo,
  getVideoId,
  getVideoTitle,
  isLikelyLivePage,
} from "./youtube";

afterEach(() => {
  document.body.innerHTML = "";
  document.title = "";
});

describe("findPlayerVideo", () => {
  it("prefers html5-main-video when ready", () => {
    document.body.innerHTML = `
      <div id="movie_player">
        <video class="html5-main-video"></video>
      </div>
      <video id="other"></video>
    `;
    const main = document.querySelector<HTMLVideoElement>("video.html5-main-video")!;
    Object.defineProperty(main, "readyState", { configurable: true, get: () => 2 });
    expect(findPlayerVideo()).toBe(main);
  });

  it("falls back to any video element", () => {
    document.body.innerHTML = `<video id="only"></video>`;
    expect(findPlayerVideo()?.id).toBe("only");
  });
});

describe("live detection", () => {
  it("detects /live/ path", () => {
    const result = detectLivePage(document, "https://www.youtube.com/live/abc123");
    expect(result.live).toBe(true);
    expect(result.reasons.some((r) => r.startsWith("path:"))).toBe(true);
  });

  it("detects live badge in the player chrome", () => {
    document.body.innerHTML = `<div class="ytp-live-badge">LIVE</div>`;
    expect(isLikelyLivePage(document, "https://www.youtube.com/watch?v=x")).toBe(
      true,
    );
  });

  it("returns false for a plain watch page without live signals", () => {
    document.body.innerHTML = `<video class="html5-main-video"></video>`;
    expect(
      isLikelyLivePage(document, "https://www.youtube.com/watch?v=notlive"),
    ).toBe(false);
  });

  it("canAttemptCapture is true when a video exists even if not live", () => {
    document.body.innerHTML = `<video class="html5-main-video"></video>`;
    const video = document.querySelector("video")!;
    Object.defineProperty(video, "readyState", { configurable: true, get: () => 2 });
    expect(
      canAttemptCapture(document, "https://www.youtube.com/watch?v=vod"),
    ).toBe(true);
  });

  it("describeCaptureBlocker explains a non-live empty tab", () => {
    const msg = describeCaptureBlocker(
      document,
      "https://www.youtube.com/feed/subscriptions",
    );
    expect(msg).toMatch(/does not look like a YouTube Live/i);
  });
});

describe("getVideoId", () => {
  it("parses watch URLs", () => {
    expect(getVideoId("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe(
      "dQw4w9WgXcQ",
    );
  });

  it("parses /live/ URLs", () => {
    expect(getVideoId("https://www.youtube.com/live/liveId99?si=1")).toBe(
      "liveId99",
    );
  });
});

describe("getVideoTitle / controls / timestamp", () => {
  it("reads the watch metadata title", () => {
    document.body.innerHTML = `
      <h1 class="ytd-watch-metadata"><yt-formatted-string>Epic Live</yt-formatted-string></h1>
    `;
    expect(getVideoTitle()).toBe("Epic Live");
  });

  it("finds right-controls when present", () => {
    document.body.innerHTML = `<div class="ytp-right-controls"></div>`;
    expect(findControlsRow()?.className).toContain("ytp-right-controls");
  });

  it("builds a timestamp watch URL", () => {
    expect(buildWatchTimestampUrl("abc", 65.9)).toBe(
      "https://www.youtube.com/watch?v=abc&t=65s",
    );
    expect(buildWatchTimestampUrl(null, 10)).toBeNull();
  });
});
