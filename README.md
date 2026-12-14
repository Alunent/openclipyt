# OpenClip

Extensión **open source** para Chrome, Brave y otros Chromium: clips de **YouTube Live** al estilo Twitch.

1. Abres un live en YouTube  
2. El buffer retrospectivo se calienta (~90 s)  
3. Pulsas **Clip** (o `Alt+X`)  
4. Recortas el segmento en el editor overlay  
5. Descargas el `.webm` o copias un link (timestamp de YouTube cuando aplica)

## Instalar (desarrollo)

```bash
npm install
npm run build
```

1. Abre `chrome://extensions` (o `brave://extensions`)
2. Activa **Modo de desarrollador**
3. **Cargar descomprimida** → carpeta `dist/`

Para hot reload durante el desarrollo:

```bash
npm run dev
```

Carga la extensión desde la carpeta que imprime Vite / `dist` según la versión del plugin CRX.

## Uso

- Entra a un live (o un video) en `youtube.com`
- Espera a que el botón **Clip** deje de estar en estado “calentando”
- `Alt+X` o el botón en los controles del player
- En el editor: ajusta inicio/fin, **Preview**, **Descargar**, **Copiar link**

## Opciones y donaciones

En la página de opciones puedes configurar duración por defecto, tamaño del buffer y datos de “invítame un café” (BTC / ETH / SOL y URL de Ko-fi o Buy Me a Coffee). Sin paywall.

## Stack

- Manifest V3 + TypeScript + React + Vite + `@crxjs/vite-plugin`
- Buffer rodante con canvas + `MediaRecorder`
- Recorte por re-encode en el navegador (sin ffmpeg)

## Plan

Ver [`docs/PLAN.md`](docs/PLAN.md) para arquitectura, fases y riesgos.

## Licencia

MIT — ver [`LICENSE`](LICENSE).

## Aviso

No afiliado a YouTube ni a Twitch. Respeta los derechos de los creadores y los términos de la plataforma al crear y compartir clips.
