import { useEffect, useState } from "react";
import type { UpdateInfo } from "../lib/updates";
import { getStoredUpdate, latestReleasePageUrl } from "../lib/updates";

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

  const downloadUrl = update?.zipUrl || latestReleasePageUrl();

  return (
    <div className="wrap">
      {update?.available ? (
        <div className="update update-urgent" role="alert">
          <strong>Actualización requerida · v{update.latestVersion}</strong>
          <p>
            Tienes v{update.currentVersion}. Descarga el zip nuevo, descomprímelo
            y en <code>chrome://extensions</code> pulsa <em>Recargar</em> en
            OpenClip.
          </p>
          <div className="update-actions">
            <a className="button primary" href={downloadUrl} target="_blank" rel="noreferrer">
              Descargar e instalar
            </a>
          </div>
        </div>
      ) : null}

      <div className="brand">
        <img src="/icons/icon-48.png" alt="" />
        <div>
          <h1>OpenClip</h1>
          <p>Clips de YouTube Live al estilo Twitch</p>
        </div>
      </div>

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
