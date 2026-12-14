import QRCode from "qrcode";
import { DONATIONS, type DonationKey } from "./donations";
import "./style.css";

const app = document.querySelector<HTMLDivElement>("#app");
if (!app) throw new Error("#app missing");

app.innerHTML = `
  <div class="grain" aria-hidden="true"></div>
  <header class="top">
    <a class="brand-mark" href="#top">OpenClip</a>
    <nav>
      <a href="#como">Cómo funciona</a>
      <a href="#privacidad">Privacidad</a>
      <a href="#cafe">Invítame un café</a>
      <a class="nav-cta" href="#cafe">Donar</a>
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
          <a class="btn primary" href="#como">Ver el gesto</a>
          <a class="btn ghost" href="#cafe">Invítame un café</a>
        </div>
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
        Las direcciones de abajo son <strong>placeholders</strong> — no envíes fondos
        hasta que los mantenedores las sustituyan por direcciones reales.
      </p>
      <p class="badge-warn" role="status">
        PLACEHOLDER · no son direcciones de pago activas
      </p>
      <div class="donate-grid" id="donate-grid"></div>
      <p class="fine">
        Sin paywall: ninguna función depende de donar. Más adelante puede haber Ko-fi / Buy Me a Coffee.
      </p>
    </section>
  </main>

  <footer class="footer">
    <span>OpenClip · MIT</span>
    <span>Código en el repositorio del proyecto · PRs bienvenidas</span>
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
    <code class="addr" title="Placeholder">${item.address}</code>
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
