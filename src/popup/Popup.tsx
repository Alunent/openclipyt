export function Popup() {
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

      <p className="hint">Open source · sin paywall · donaciones opcionales</p>
    </div>
  );
}
