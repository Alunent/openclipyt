import { useEffect, useState } from "react";
import { loadSettings, saveSettings } from "../lib/settings";
import { DEFAULT_SETTINGS, type StoredSettings } from "../lib/types";
import type { UpdateInfo } from "../lib/updates";
import { getStoredUpdate, latestReleasePageUrl } from "../lib/updates";
import { UPDATE_REPO } from "../lib/update-config";

export function Options() {
  const [settings, setSettings] = useState<StoredSettings>(DEFAULT_SETTINGS);
  const [saved, setSaved] = useState(false);
  const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    void loadSettings().then(setSettings);
    void getStoredUpdate().then(setUpdateInfo);
    void chrome.runtime
      .sendMessage({ type: "OPENCLIP_CHECK_UPDATE" })
      .then((info: UpdateInfo) => setUpdateInfo(info))
      .catch(() => undefined);
  }, []);

  const checkUpdate = async () => {
    setChecking(true);
    try {
      const info = (await chrome.runtime.sendMessage({
        type: "OPENCLIP_CHECK_UPDATE",
      })) as UpdateInfo;
      setUpdateInfo(info);
    } finally {
      setChecking(false);
    }
  };

  const update = <K extends keyof StoredSettings>(key: K, value: StoredSettings[K]) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
  };

  const onSave = async () => {
    const next = await saveSettings(settings);
    setSettings(next);
    setSaved(true);
  };

  const downloadUrl = updateInfo?.zipUrl || latestReleasePageUrl();

  return (
    <div className="page">
      <header className="hero">
        <h1>OpenClip</h1>
        <p>
          Extensión open source para clips de YouTube Live inspirados en Twitch.
          Ajusta el buffer, el clip por defecto y tus opciones de donación.
        </p>
      </header>

      <section className={`panel${updateInfo?.available ? " panel-alert" : ""}`}>
        <h2>Actualizaciones</h2>
        <p className="muted">
          Versión instalada: <strong>v{chrome.runtime.getManifest().version}</strong>
          {" · "}
          Feed:{" "}
          <code>
            github.com/{UPDATE_REPO.owner}/{UPDATE_REPO.repo}/releases
          </code>
        </p>
        {updateInfo?.available ? (
          <div className="update-box" role="alert">
            <p>
              <strong>Nueva versión v{updateInfo.latestVersion}</strong> — tienes
              v{updateInfo.currentVersion}. Descarga el zip, descomprímelo y en{" "}
              <code>chrome://extensions</code> pulsa <em>Recargar</em> en OpenClip.
            </p>
            <p>
              <a className="button-link" href={downloadUrl} target="_blank" rel="noreferrer">
                Descargar e instalar update
              </a>
            </p>
          </div>
        ) : (
          <p className="muted">
            {updateInfo?.error
              ? updateInfo.error
              : updateInfo?.latestVersion
                ? `Estás al día (última en GitHub: v${updateInfo.latestVersion}).`
                : "Aún no hay releases publicadas, o no se pudo consultar GitHub."}
          </p>
        )}
        <button type="button" onClick={() => void checkUpdate()} disabled={checking}>
          {checking ? "Comprobando…" : "Buscar actualización"}
        </button>
      </section>

      <section className="panel">
        <h2>Clip</h2>
        <div className="field">
          <label htmlFor="defaultClipSec">Duración por defecto (segundos)</label>
          <input
            id="defaultClipSec"
            type="number"
            min={5}
            max={60}
            value={settings.defaultClipSec}
            onChange={(e) => update("defaultClipSec", Number(e.target.value))}
          />
        </div>
        <div className="field">
          <label htmlFor="bufferSec">Ventana de buffer (segundos)</label>
          <input
            id="bufferSec"
            type="number"
            min={30}
            max={120}
            value={settings.bufferSec}
            onChange={(e) => update("bufferSec", Number(e.target.value))}
          />
        </div>
        <label className="row">
          <span>Silenciar el live al abrir el editor</span>
          <input
            type="checkbox"
            checked={settings.muteLiveWhileEditing}
            onChange={(e) => update("muteLiveWhileEditing", e.target.checked)}
          />
        </label>
      </section>

      <section className="panel">
        <h2>Invítame un café</h2>
        <p className="muted">
          OpenClip es gratis y open source. Si te sirve, puedes apoyar con cripto
          o un link de café. BTC/SOL listados aquí son tokens BEP-20 en BSC (no
          Bitcoin/Solana nativos). Ethereum / USDC van por la red Ethereum.
        </p>
        <div className="field">
          <label htmlFor="btc">BTC token en BSC (BEP-20)</label>
          <input
            id="btc"
            type="text"
            placeholder="0x…"
            value={settings.cryptoBtc}
            onChange={(e) => update("cryptoBtc", e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="eth">Ethereum / USDC</label>
          <input
            id="eth"
            type="text"
            placeholder="0x…"
            value={settings.cryptoEth}
            onChange={(e) => update("cryptoEth", e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="sol">SOL token en BSC (BEP-20)</label>
          <input
            id="sol"
            type="text"
            placeholder="0x…"
            value={settings.cryptoSol}
            onChange={(e) => update("cryptoSol", e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="usdt">USDT en BSC (BEP-20)</label>
          <input
            id="usdt"
            type="text"
            placeholder="0x…"
            value={settings.cryptoUsdt}
            onChange={(e) => update("cryptoUsdt", e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="bmc">Buy Me a Coffee / Ko-fi (URL)</label>
          <input
            id="bmc"
            type="url"
            placeholder="https://…"
            value={settings.buyMeCoffeeUrl}
            onChange={(e) => update("buyMeCoffeeUrl", e.target.value)}
          />
        </div>
      </section>

      <button type="button" onClick={() => void onSave()}>
        Guardar
      </button>
      {saved ? <p className="status">Guardado</p> : null}

      <p className="muted">
        Atajo: Alt+X · Respeta los derechos de los creadores al compartir clips.
        Licencia MIT.
      </p>
    </div>
  );
}
