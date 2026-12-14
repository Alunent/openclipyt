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
  /** Last version we already fired a Chrome notification for. */
  notifiedVersion?: string | null;
};

const STORAGE_KEY = "openclipUpdate";

type GhRelease = {
  tag_name?: string;
  html_url?: string;
  assets?: Array<{ name?: string; browser_download_url?: string }>;
};

export function releaseZipUrl(version: string): string {
  return `https://github.com/${UPDATE_REPO.owner}/${UPDATE_REPO.repo}/releases/download/v${version}/openclip-extension.zip`;
}

export function latestReleasePageUrl(): string {
  return `https://github.com/${UPDATE_REPO.owner}/${UPDATE_REPO.repo}/releases/latest`;
}

export async function getStoredUpdate(): Promise<UpdateInfo | null> {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  return (result[STORAGE_KEY] as UpdateInfo | undefined) ?? null;
}

export async function checkForUpdates(): Promise<UpdateInfo> {
  const currentVersion = chrome.runtime.getManifest().version;
  const previous = await getStoredUpdate();
  const base: UpdateInfo = {
    available: false,
    currentVersion,
    latestVersion: null,
    zipUrl: null,
    releaseUrl: null,
    checkedAt: Date.now(),
    notifiedVersion: previous?.notifiedVersion ?? null,
  };

  try {
    const url = `https://api.github.com/repos/${UPDATE_REPO.owner}/${UPDATE_REPO.repo}/releases/latest`;
    const res = await fetch(url, {
      headers: {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      cache: "no-store",
    });

    if (res.status === 404) {
      const info = {
        ...base,
        error:
          "Aún no hay un Release en GitHub. Publica un tag vX.Y.Z para activar updates.",
      };
      await chrome.storage.local.set({ [STORAGE_KEY]: info });
      await clearUpdateBadge();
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
      (latestVersion ? releaseZipUrl(latestVersion) : null);
    const available = Boolean(
      latestVersion && isNewerVersion(latestVersion, currentVersion),
    );

    const info: UpdateInfo = {
      ...base,
      latestVersion: latestVersion || null,
      zipUrl,
      releaseUrl: release.html_url || latestReleasePageUrl(),
      available,
    };

    if (available && latestVersion) {
      await setUpdateBadge(latestVersion);
      if (info.notifiedVersion !== latestVersion) {
        await notifyUpdate(latestVersion);
        info.notifiedVersion = latestVersion;
      }
    } else {
      await clearUpdateBadge();
    }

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

async function setUpdateBadge(version: string): Promise<void> {
  try {
    await chrome.action.setBadgeBackgroundColor({ color: "#dc2626" });
    await chrome.action.setBadgeText({ text: "UPD" });
    await chrome.action.setTitle({
      title: `OpenClip — nueva versión v${version} disponible`,
    });
  } catch {
    // Older/missing action API — ignore.
  }
}

async function clearUpdateBadge(): Promise<void> {
  try {
    await chrome.action.setBadgeText({ text: "" });
    await chrome.action.setTitle({ title: "OpenClip" });
  } catch {
    // ignore
  }
}

async function notifyUpdate(version: string): Promise<void> {
  try {
    await chrome.notifications.create(`openclip-update-${version}`, {
      type: "basic",
      iconUrl: "icons/icon-128.png",
      title: "OpenClip: actualización disponible",
      message: `La v${version} ya salió. Abre el icono de OpenClip para descargar e instalar.`,
      priority: 2,
      requireInteraction: true,
    });
  } catch {
    // notifications permission may be missing in some builds
  }
}
