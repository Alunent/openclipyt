/**
 * Service worker: keyboard command → content script, soft errors when the
 * active tab is not YouTube (or the content script is not injected).
 */

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== "create-clip") return;

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) {
    console.info("OpenClip: no active tab for create-clip");
    return;
  }

  if (!isYouTubeUrl(tab.url)) {
    console.info("OpenClip: active tab is not youtube.com — ignoring Alt+X");
    return;
  }

  try {
    await chrome.tabs.sendMessage(tab.id, { type: "OPENCLIP_TRIGGER" });
  } catch (err) {
    // Content script missing (non-watch page, not loaded yet, or crashed).
    console.warn(
      "OpenClip: could not reach content script. Open a YouTube Live watch page and retry.",
      err,
    );
  }
});

chrome.runtime.onInstalled.addListener(() => {
  console.info("OpenClip installed");
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (
    message &&
    typeof message === "object" &&
    "type" in message &&
    (message as { type: string }).type === "OPENCLIP_PING"
  ) {
    sendResponse({ ok: true, service: "openclip-background" });
    return true;
  }
  return false;
});

function isYouTubeUrl(url: string | undefined): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return (
      parsed.hostname === "www.youtube.com" ||
      parsed.hostname === "youtube.com" ||
      parsed.hostname === "m.youtube.com"
    );
  } catch {
    return false;
  }
}
