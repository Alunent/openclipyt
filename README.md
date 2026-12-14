# OpenClip

Extensión **open source** (MIT) para Chrome, Brave y otros Chromium: clips de **YouTube Live** al estilo Twitch.

1. Abres un live en YouTube
2. El buffer retrospectivo se calienta (~90 s)
3. Pulsas **Clip** (o `Alt+X`)
4. Recortas el segmento en el editor overlay
5. Descargas el `.webm` o copias un link (timestamp de YouTube cuando aplica)

Local-first, sin paywall. Nombre de trabajo (puede renombrarse antes del store).

## Instalar (usuarios)

Guía paso a paso (para compartir): [`docs/GUIA-INSTALACION.md`](docs/GUIA-INSTALACION.md).  
Zip de release: [GitHub Releases](https://github.com/Alunent/openclipyt/releases/latest) (`openclip-extension.zip`).

Cuando hay una versión nueva, la extensión te avisa (badge, popup, banner en YouTube y notificación). Cómo publicar updates: [`docs/UPDATES.md`](docs/UPDATES.md).

## Instalar (desarrollo)

Requisitos: **Node.js 22+** y npm.

```bash
npm install
npm run build
```

1. Abre `chrome://extensions` (o `brave://extensions`)
2. Activa **Modo de desarrollador**
3. **Cargar descomprimida** → carpeta `dist/`

Hot reload:

```bash
npm run dev
```

## Uso

- Entra a un live (o un video) en `youtube.com`
- Espera a que el botón **Clip** deje de estar en “calentando”
- `Alt+X` o el botón en los controles del player
- En el editor: ajusta inicio/fin, **Preview**, **Descargar**, **Copiar link**

## Scripts

```bash
npm run dev        # Vite + CRX
npm run build      # typecheck + build → dist/
npm run typecheck  # TypeScript
npm run lint       # ESLint
npm test           # Vitest
```

Landing pública (opcional):

```bash
cd site && npm install && npm run dev
```

Si existe `server/` (share self-hostable), ver su propio `package.json`.

## Opciones y donaciones

En la página de opciones puedes configurar duración por defecto, tamaño del buffer y datos de “invítame un café” (BTC BEP-20, Ethereum/USDC, SOL BEP-20 y URL de Ko-fi o Buy Me a Coffee). Sin paywall. La landing en `site/` muestra las direcciones de donación del proyecto + QR.

## Privacidad y derechos

- **Local-first:** el buffer y los clips viven en tu navegador.
- **Subida solo con opt-in:** nada se envía a un servidor de share sin un clic explícito.
- **Uso justo / derechos de creadores:** tú eres responsable de respetar copyright y los ToS de YouTube al redistribuir clips.

Detalles: [`docs/PRIVACY.md`](docs/PRIVACY.md) · [`docs/FAIR-USE.md`](docs/FAIR-USE.md).

## Contribuir

Lee [`CONTRIBUTING.md`](CONTRIBUTING.md) y el [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md). Usa las plantillas de issues/PR en `.github/`.

## Stack

- Manifest V3 + TypeScript + React + Vite + `@crxjs/vite-plugin`
- Buffer rodante con canvas + `MediaRecorder`
- Recorte por re-encode en el navegador (sin ffmpeg)

Plan de producto: [`docs/PLAN.md`](docs/PLAN.md).

## Licencia

[MIT](LICENSE) · [`NOTICE`](NOTICE).

No afiliado a YouTube ni a Twitch.
