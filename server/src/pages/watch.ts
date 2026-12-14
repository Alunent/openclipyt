import type { ClipMeta } from "../metadata.js";

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function renderWatchPage(meta: ClipMeta, mediaUrl: string): string {
  const title = escapeHtml(meta.title);
  const expires = escapeHtml(new Date(meta.expiresAt).toISOString());
  const safeMedia = escapeHtml(mediaUrl);

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex,nofollow" />
  <title>${title} · OpenClip</title>
  <style>
    :root {
      --bg0: #0c1017;
      --bg1: #141b26;
      --ink: #e8eef7;
      --muted: #8b9bb0;
      --accent: #ff4d4d;
      --line: rgba(232, 238, 247, 0.12);
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      font-family: "Segoe UI", "Helvetica Neue", sans-serif;
      color: var(--ink);
      background:
        radial-gradient(1200px 600px at 10% -10%, rgba(255, 77, 77, 0.18), transparent 55%),
        radial-gradient(900px 500px at 100% 0%, rgba(64, 140, 255, 0.12), transparent 50%),
        linear-gradient(160deg, var(--bg0), var(--bg1));
    }
    main {
      max-width: 920px;
      margin: 0 auto;
      padding: 2.5rem 1.25rem 3rem;
    }
    .brand {
      font-size: 0.85rem;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--accent);
      margin: 0 0 0.75rem;
      font-weight: 700;
    }
    h1 {
      margin: 0 0 0.5rem;
      font-size: clamp(1.4rem, 3vw, 2rem);
      font-weight: 650;
      line-height: 1.2;
    }
    .meta {
      margin: 0 0 1.5rem;
      color: var(--muted);
      font-size: 0.95rem;
    }
    .stage {
      position: relative;
      background: #000;
      border: 1px solid var(--line);
      overflow: hidden;
      aspect-ratio: 16 / 9;
    }
    video {
      width: 100%;
      height: 100%;
      display: block;
      background: #000;
    }
    footer {
      margin-top: 1.25rem;
      color: var(--muted);
      font-size: 0.85rem;
      line-height: 1.5;
    }
    a { color: var(--ink); }
  </style>
</head>
<body>
  <main>
    <p class="brand">OpenClip</p>
    <h1>${title}</h1>
    <p class="meta">Expira: <time datetime="${expires}">${expires}</time></p>
    <div class="stage">
      <video controls playsinline preload="metadata" src="${safeMedia}">
        Tu navegador no puede reproducir este clip.
      </video>
    </div>
    <footer>
      Clip compartido con OpenClip. Subido solo por acción explícita del usuario.
      No afiliado a YouTube ni Twitch. Respeta los derechos del creador original.
    </footer>
  </main>
</body>
</html>`;
}

export function renderGonePage(message: string): string {
  const safe = escapeHtml(message);
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Clip no disponible · OpenClip</title>
  <style>
    body {
      margin: 0; min-height: 100vh; display: grid; place-items: center;
      font-family: "Segoe UI", "Helvetica Neue", sans-serif;
      background: #0c1017; color: #e8eef7;
    }
    main { text-align: center; padding: 2rem; max-width: 28rem; }
    .brand { color: #ff4d4d; letter-spacing: 0.14em; text-transform: uppercase; font-weight: 700; font-size: 0.85rem; }
    h1 { font-size: 1.5rem; margin: 0.75rem 0; }
    p { color: #8b9bb0; }
  </style>
</head>
<body>
  <main>
    <p class="brand">OpenClip</p>
    <h1>Clip no disponible</h1>
    <p>${safe}</p>
  </main>
</body>
</html>`;
}
