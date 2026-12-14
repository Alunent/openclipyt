import { useEffect, useState } from "react";
import type { UpdateInfo } from "../lib/updates";
import { getStoredUpdate } from "../lib/updates";

export function Popup() {
  const [update, setUpdate] = useState<UpdateInfo | null>(null);

  useEffect(() => {
    void getStoredUpdate().then(setUpdate);
    void chrome.runtime
      .sendMessage({ type: "OPENCLIP_CHECK_UPDATE" })
      .then((info: UpdateInfo) => setUpdate(info))
      .catch(() => undefined);
  }, []);

  const openOptions = () => {
    void chrome.runtime.openOptionsPage();
  };

  const clipActiveTab = async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id || !tab.url?.includes("youtube.com")) {
      alert("Abre un live o video de YouTube primero.");
      return;
    }
    await chrome.tabs.sendMessage(tab.id, { type: "OPENCLIP_TRIGGER" });
    window.close();
  };

  return (
    <div className="wrap">
      <div className="brand">
        <img src="/icons/icon-48.png" alt="" />
        <div>
          <h1>OpenClip</h1>
          <p>Clips de YouTube Live al estilo Twitch</p>
        </div>
      </div>

      {update?.available ? (
        <div className="update">
          <strong>Nueva versión {update.latestVersion}</strong>
          <p>
            Tienes {update.currentVersion}. Descarga el zip, descomprímelo y
            pulsa recargar en chrome://extensions.
          </p>
          {update.zipUrl ? (
            <a href={update.zipUrl} target="_blank" rel="noreferrer">
              Descargar update
            </a>
          ) : null}
        </div>
      ) : null}

      <div className="card">
        Abre un live en YouTube, espera a que el buffer se caliente y pulsa{" "}
        <strong>Clip</strong> en el player (o <strong>Alt+X</strong>).
      </div>

      <div className="actions">
        <button type="button" className="primary" onClick={() => void clipActiveTab()}>
          Clip ahora
        </button>
        <button type="button" onClick={openOptions}>
          Opciones
        </button>
      </div>

      <p className="hint">
        v{chrome.runtime.getManifest().version} · open source · sin paywall
      </p>
    </div>
  );
}
