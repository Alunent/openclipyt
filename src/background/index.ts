chrome.commands.onCommand.addListener(async (command) => {
  if (command !== "create-clip") return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !tab.url?.includes("youtube.com")) return;
  await chrome.tabs.sendMessage(tab.id, { type: "OPENCLIP_TRIGGER" });
});

chrome.runtime.onInstalled.addListener(() => {
  console.info("OpenClip installed");
});
