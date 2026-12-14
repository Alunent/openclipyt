import {
  UPDATE_CHECK_ALARM,
  UPDATE_CHECK_PERIOD_MINUTES,
} from "../lib/update-config";
import {
  checkForUpdates,
  getStoredUpdate,
  latestReleasePageUrl,
} from "../lib/updates";

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== "create-clip") return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !tab.url?.includes("youtube.com")) return;
  await chrome.tabs.sendMessage(tab.id, { type: "OPENCLIP_TRIGGER" });
});

async function scheduleUpdateChecks() {
  await chrome.alarms.clear(UPDATE_CHECK_ALARM);
  // First check soon, then periodically.
  chrome.alarms.create(UPDATE_CHECK_ALARM, {
    delayInMinutes: 0.5,
    periodInMinutes: UPDATE_CHECK_PERIOD_MINUTES,
  });
}

chrome.runtime.onInstalled.addListener(() => {
  console.info("OpenClip installed");
  void scheduleUpdateChecks();
  void checkForUpdates();
});

chrome.runtime.onStartup.addListener(() => {
  void scheduleUpdateChecks();
  void checkForUpdates();
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name !== UPDATE_CHECK_ALARM) return;
  void checkForUpdates();
});

chrome.notifications.onClicked.addListener((notificationId) => {
  if (!notificationId.startsWith("openclip-update-")) return;
  void chrome.tabs.create({ url: latestReleasePageUrl() });
  void chrome.notifications.clear(notificationId);
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "OPENCLIP_CHECK_UPDATE") {
    void checkForUpdates().then(sendResponse);
    return true;
  }
  if (message?.type === "OPENCLIP_GET_UPDATE") {
    void getStoredUpdate().then((info) => sendResponse(info));
    return true;
  }
  return false;
});

// Keep badge in sync if another context clears/updates storage.
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local" || !changes.openclipUpdate) return;
  const info = changes.openclipUpdate.newValue as
    | { available?: boolean; latestVersion?: string }
    | undefined;
  if (info?.available && info.latestVersion) {
    void chrome.action.setBadgeText({ text: "UPD" });
    void chrome.action.setBadgeBackgroundColor({ color: "#dc2626" });
  } else {
    void chrome.action.setBadgeText({ text: "" });
  }
});
