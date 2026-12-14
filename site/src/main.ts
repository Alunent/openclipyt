import QRCode from "qrcode";
import { DONATIONS, type DonationKey } from "./donations";
import "./style.css";

const RELEASE_LATEST =
  "https://github.com/Alunent/openclipyt/releases/latest";
const RELEASE_ZIP =
  "https://github.com/Alunent/openclipyt/releases/latest/download/openclip-extension.zip";

const app = document.querySelector<HTMLDivElement>("#app");
if (!app) throw new Error("#app missing");

app.innerHTML = `
  <div class="grain" aria-hidden="true"></div>
  <header class="top">
    <a class="brand-mark" href="#top">OpenClip</a>
    <nav>
      <a href="#instalar">Instalar</a>
      <a href="#como">Cómo funciona</a>
      <a href="#privacidad">Privacidad</a>
      <a href="#cafe">Invítame un café</a>
      <a class="nav-cta" href="${RELEASE_ZIP}">Descargar</a>
    </nav>
  </header>

  <main id="top">
    <section class="hero">
      <div class="hero-copy">
        <p class="eyebrow">Open source · Chromium · YouTube Live</p>
        <h1 class="brand-hero">OpenClip</h1>
        <p class="lede">
          El gesto de clip de Twitch, en YouTube Live: un clic, buffer retrospectivo,
          trim y descarga. Sin paywall.
        </p>
        <div class="cta-row">
          <a class="btn primary" href="${RELEASE_ZIP}">
            Descargar extensión
          </a>
          <a class="btn ghost" href="#instalar">Cómo instalar</a>
        </div>
        <p class="fine hero-note">
          Aún no está en la Chrome Web Store. Instálala unpacked en Chrome o Brave
          (pasos abajo). El zip sale de
          <a href="${RELEASE_LATEST}">GitHub Releases</a>.
        </p>
      </div>
      <div class="hero-visual" aria-hidden="true">
        <div class="stage">
          <div class="stage-bar">
            <span class="live-dot"></span>
            LIVE
          </div>
          <div class="timeline">
            <div class="buffer"></div>
            <div class="selection"></div>
            <div class="playhead"></div>
          </div>
          <p class="stage-caption">~90 s de buffer · clip 5–60 s</p>
        </div>
      </div>
    </section>

    <section id="instalar" class="section">
      <h2>Instalar en Chrome o Brave</h2>
      <p class="section-lede">
        Aún no está en la Chrome Web Store. Se carga como extensión local en ~1 minuto.
        Guía escrita para compartir:
        <a href="/guia-instalacion.md" download>GUIA-INSTALACION.md</a>.
      </p>
      <div class="install-cta">
        <a class="btn primary" href="${RELEASE_ZIP}">1 · Descargar zip</a>
        <span class="install-cta-note">Descomprímelo hasta ver <code>manifest.json</code></span>
      </div>
      <div class="guide-grid">
        <figure class="guide-card">
          <img
            src="/guide/01-extensions-developer.png"
            alt="chrome://extensions con Modo de desarrollador activado"
            loading="lazy"
          />
          <figcaption>
            <span class="step-num">2</span>
            Abre <code>chrome://extensions</code> o <code>brave://extensions</code>
            y activa <strong>Developer mode</strong> / Modo de desarrollador.
          </figcaption>
        </figure>
        <figure class="guide-card">
          <img
            src="/guide/02-load-unpacked.png"
            alt="Botón Load unpacked resaltado en la página de extensiones"
            loading="lazy"
          />
          <figcaption>
            <span class="step-num">3</span>
            Pulsa <strong>Load unpacked</strong> / <strong>Cargar descomprimida</strong>
            y elige la carpeta descomprimida (no el .zip).
          </figcaption>
        </figure>
        <figure class="guide-card">
          <img
            src="/guide/03-extension-loaded.png"
            alt="OpenClip instalada y activada en extensiones"
            loading="lazy"
          />
          <figcaption>
            <span class="step-num">4</span>
            Debe aparecer <strong>OpenClip</strong> activada. El aviso de
            “origen no verificado” es normal fuera de la tienda.
          </figcaption>
        </figure>
        <figure class="guide-card">
          <img
            src="/guide/04-youtube-clip.jpg"
            alt="Ilustración del botón Clip en un player de live"
            loading="lazy"
          />
          <figcaption>
            <span class="step-num">5</span>
            En un <strong>YouTube Live</strong>, espera unos segundos y usa
            <strong>Clip</strong> o <kbd>Alt+X</kbd>.
          </figcaption>
        </figure>
      </div>
      <p class="section-lede" style="margin-top:1.5rem">
        Cuando salga una versión nueva, OpenClip te avisa en el popup, en YouTube
        y con una notificación del navegador. Descarga el zip nuevo y pulsa
        <strong>Recargar</strong> en <code>chrome://extensions</code>.
      </p>
    </section>

    <section id="como" class="section">
      <h2>Un clic. El momento ya estaba grabado.</h2>
      <p class="section-lede">
        No grabas hacia adelante: el buffer ya rodaba. Recortas, previsualizas y te llevas el archivo.
      </p>
      <ol class="steps">
        <li><strong>Calienta</strong> el buffer al abrir el live.</li>
        <li><strong>Clip</strong> con el botón o <kbd>Alt+X</kbd>.</li>
        <li><strong>Recorta</strong> 5–60 s en el overlay.</li>
        <li><strong>Descarga</strong> o copia un link de timestamp.</li>
      </ol>
    </section>

    <section id="privacidad" class="section muted-section">
      <h2>Local-first. Subida solo si tú quieres.</h2>
      <p class="section-lede">
        El buffer y los clips viven en tu navegador. Nada se sube a un servidor de share
        sin un clic explícito. Respeta los derechos de los creadores al redistribuir.
      </p>
      <p class="fine">
        Detalle en <code>docs/PRIVACY.md</code> y <code>docs/FAIR-USE.md</code>
        del repositorio. No afiliado a YouTube ni a Twitch.
      </p>
    </section>

    <section id="cafe" class="section cafe">
      <h2>Invítame un café</h2>
      <p class="section-lede">
        OpenClip es gratis y open source. Si te sirve, puedes apoyar con cripto.
        Usa la red indicada en cada tarjeta (BEP-20 en BSC o Ethereum / USDC)
        para no perder fondos. Incluye USDT BEP-20.
      </p>
      <p class="badge-warn" role="status">
        Misma dirección 0x · elige bien la red (BSC o Ethereum)
      </p>
      <div class="donate-grid" id="donate-grid"></div>
      <p class="fine">
        Sin paywall: ninguna función depende de donar. Más adelante puede haber Ko-fi / Buy Me a Coffee.
      </p>
    </section>
  </main>

  <footer class="footer">
    <span>OpenClip · MIT</span>
    <span>
      Código en
      <a href="https://github.com/Alunent/openclipyt">github.com/Alunent/openclipyt</a>
      · PRs bienvenidas
    </span>
  </footer>
`;

const grid = document.querySelector<HTMLDivElement>("#donate-grid");
if (!grid) throw new Error("#donate-grid missing");

const keys = Object.keys(DONATIONS) as DonationKey[];

for (const key of keys) {
  const item = DONATIONS[key];
  const card = document.createElement("article");
  card.className = "donate-item";
  card.innerHTML = `
    <h3>${item.label}</h3>
    <p class="net">${item.network}</p>
    <canvas class="qr" width="160" height="160" aria-label="QR de ${item.label}"></canvas>
    <code class="addr" title="${item.network}">${item.address}</code>
    <button type="button" class="btn ghost copy-btn" data-addr="${item.address}">
      Copiar dirección
    </button>
  `;
  grid.appendChild(card);

  const canvas = card.querySelector("canvas");
  if (canvas) {
    void QRCode.toCanvas(canvas, item.address, {
      width: 160,
      margin: 1,
      color: { dark: "#140f0c", light: "#f3ebe3" },
    });
  }
}

grid.addEventListener("click", async (event) => {
  const target = event.target;
  if (!(target instanceof HTMLButtonElement)) return;
  const addr = target.dataset.addr;
  if (!addr) return;
  try {
    await navigator.clipboard.writeText(addr);
    target.textContent = "Copiado";
    window.setTimeout(() => {
      target.textContent = "Copiar dirección";
    }, 1600);
  } catch {
    target.textContent = "No se pudo copiar";
  }
});
