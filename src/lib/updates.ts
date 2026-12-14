import { UPDATE_REPO } from "./update-config";
import { isNewerVersion } from "./version";

export type UpdateInfo = {
  available: boolean;
  currentVersion: string;
  latestVersion: string | null;
  zipUrl: string | null;
  releaseUrl: string | null;
  checkedAt: number;
  error?: string;
};

const STORAGE_KEY = "openclipUpdate";

type GhRelease = {
  tag_name?: string;
  html_url?: string;
  assets?: Array<{ name?: string; browser_download_url?: string }>;
};

export async function getStoredUpdate(): Promise<UpdateInfo | null> {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  return (result[STORAGE_KEY] as UpdateInfo | undefined) ?? null;
}

export async function checkForUpdates(): Promise<UpdateInfo> {
  const currentVersion = chrome.runtime.getManifest().version;
  const base: UpdateInfo = {
    available: false,
    currentVersion,
    latestVersion: null,
    zipUrl: null,
    releaseUrl: null,
    checkedAt: Date.now(),
  };

  try {
    const url = `https://api.github.com/repos/${UPDATE_REPO.owner}/${UPDATE_REPO.repo}/releases/latest`;
    const res = await fetch(url, {
      headers: {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
    });

    if (res.status === 404) {
      const info = {
        ...base,
        error: "Aún no hay releases en GitHub (crea el repo y publica un tag).",
      };
      await chrome.storage.local.set({ [STORAGE_KEY]: info });
      return info;
    }

    if (!res.ok) {
      throw new Error(`GitHub API ${res.status}`);
    }

    const release = (await res.json()) as GhRelease;
    const latestVersion = (release.tag_name || "").replace(/^v/i, "");
    const zipAsset = release.assets?.find((a) =>
      (a.name || "").toLowerCase().endsWith(".zip"),
    );
    const zipUrl =
      zipAsset?.browser_download_url ||
      (latestVersion
        ? `https://github.com/${UPDATE_REPO.owner}/${UPDATE_REPO.repo}/releases/download/v${latestVersion}/openclip-extension.zip`
        : null);

    const info: UpdateInfo = {
      ...base,
      latestVersion: latestVersion || null,
      zipUrl,
      releaseUrl: release.html_url || null,
      available: Boolean(latestVersion && isNewerVersion(latestVersion, currentVersion)),
    };
    await chrome.storage.local.set({ [STORAGE_KEY]: info });
    return info;
  } catch (err) {
    const info = {
      ...base,
      error: err instanceof Error ? err.message : "No se pudo comprobar updates",
    };
    await chrome.storage.local.set({ [STORAGE_KEY]: info });
    return info;
  }
}
