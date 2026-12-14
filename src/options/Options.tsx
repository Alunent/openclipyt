import { useEffect, useState } from "react";
import { DEFAULT_SHARE_BASE_URL } from "../lib/share";
import { loadSettings, saveSettings } from "../lib/settings";
import { DEFAULT_SETTINGS, type StoredSettings } from "../lib/types";

export function Options() {
  const [settings, setSettings] = useState<StoredSettings>(DEFAULT_SETTINGS);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    void loadSettings().then(setSettings);
  }, []);

  const update = <K extends keyof StoredSettings>(
    key: K,
    value: StoredSettings[K],
  ) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
  };

  const onSave = async () => {
    const next = await saveSettings(settings);
    setSettings(next);
    setSaved(true);
  };

  return (
    <div className="page">
      <header className="hero">
        <h1>OpenClip</h1>
        <p>
          Extensión open source para clips de YouTube Live inspirados en Twitch.
          Ajusta el buffer, el clip por defecto y tus opciones de donación.
        </p>
      </header>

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
        <h2>Share server (opcional)</h2>
        <p className="muted">
          Sube clips a un servidor OpenClip self-hosted solo con un gesto
          explícito en el editor. Nada se envía hasta que actives el opt-in y
          pulses compartir. API: GET /api/config · POST /api/clips (puerto
          local por defecto {DEFAULT_SHARE_BASE_URL.replace(/^https?:\/\//, "")}
          ).
        </p>
        <label className="row">
          <span>Permitir subidas al share server (opt-in)</span>
          <input
            type="checkbox"
            checked={settings.shareOptIn}
            onChange={(e) => update("shareOptIn", e.target.checked)}
          />
        </label>
        <div className="field">
          <label htmlFor="shareServerUrl">Share server URL</label>
          <input
            id="shareServerUrl"
            type="url"
            placeholder={DEFAULT_SHARE_BASE_URL}
            value={settings.shareServerUrl}
            disabled={!settings.shareOptIn}
            onChange={(e) => update("shareServerUrl", e.target.value)}
          />
        </div>
      </section>

      <section className="panel">
        <h2>Invítame un café</h2>
        <p className="muted">
          OpenClip es gratis y open source. Si te sirve, puedes apoyar con cripto
          o un link de café. Dejamos más métodos para cuando el producto esté
          probado.
        </p>
        <div className="field">
          <label htmlFor="btc">Bitcoin (BTC)</label>
          <input
            id="btc"
            type="text"
            placeholder="bc1…"
            value={settings.cryptoBtc}
            onChange={(e) => update("cryptoBtc", e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="eth">Ethereum / USDC (ETH)</label>
          <input
            id="eth"
            type="text"
            placeholder="0x…"
            value={settings.cryptoEth}
            onChange={(e) => update("cryptoEth", e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="sol">Solana (SOL)</label>
          <input
            id="sol"
            type="text"
            placeholder="…"
            value={settings.cryptoSol}
            onChange={(e) => update("cryptoSol", e.target.value)}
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
