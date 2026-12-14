import { DEFAULT_SETTINGS, type StoredSettings } from "./types";

export async function loadSettings(): Promise<StoredSettings> {
  const result = await chrome.storage.sync.get(DEFAULT_SETTINGS);
  return { ...DEFAULT_SETTINGS, ...(result as Partial<StoredSettings>) };
}

export async function saveSettings(
  patch: Partial<StoredSettings>,
): Promise<StoredSettings> {
  const next = { ...(await loadSettings()), ...patch };
  await chrome.storage.sync.set(next);
  return next;
}
