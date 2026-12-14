import {
  UPDATE_CHECK_ALARM,
  UPDATE_CHECK_PERIOD_MINUTES,
} from "../lib/update-config";
import { checkForUpdates } from "../lib/updates";

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== "create-clip") return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !tab.url?.includes("youtube.com")) return;
  await chrome.tabs.sendMessage(tab.id, { type: "OPENCLIP_TRIGGER" });
});

async function scheduleUpdateChecks() {
  await chrome.alarms.clear(UPDATE_CHECK_ALARM);
  chrome.alarms.create(UPDATE_CHECK_ALARM, {
    delayInMinutes: 1,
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

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "OPENCLIP_CHECK_UPDATE") {
    void checkForUpdates().then(sendResponse);
    return true;
  }
  return false;
});
