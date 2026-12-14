# Plan de implementación — OpenClip

Plan para una extensión Chromium (Chrome, Brave, Edge, Opera, etc.) que replica el flujo de clips de Twitch en **YouTube Live**: captura retrospectiva, trim de un segmento y link compartible. Open source, UX intuitiva, donaciones opcionales.

## 1. Resumen ejecutivo

| Aspecto | Decisión |
| --- | --- |
| Producto | Extensión MV3 para YouTube Live |
| Gesto clave | Un clic → buffer ~90 s → trim 5–60 s → share |
| Diferenciador | Misma sensación que Twitch Clip Creator, no auto-AI |
| Datos | Local-first; upload solo con acción explícita |
| Monetización | Donaciones voluntarias (cripto primero), sin paywall |
| Licencia | MIT o Apache-2.0 |

## 2. Investigación: cómo funciona Twitch

Referencias: [Twitch Help — Create, Edit, Share Clips](https://help.twitch.tv/articles/en_US/Knowledge/how-to-use-clips), [Twitch Developers — Creating Clips](https://dev.twitch.tv/docs/api/clips/).

1. El usuario pulsa el icono Clip o `Alt+X` en un live (o VOD).
2. Twitch abre el **Clip Creator** (overlay movible) sin salir del canal.
3. La API / backend captura hasta **~90 s** alrededor del clic (~85 s antes + ~5 s después).
4. Por defecto publica ~**30 s** finales de esa ventana; el editor permite **5–60 s**.
5. Título + Publish → URL pública (`clips.twitch.tv/...`) lista para compartir.
6. El audio del live se silencia al editar para concentrarse en el preview del clip.

**Insight de producto:** el valor no es “grabar hacia adelante”, sino **haber estado grabando ya**. El usuario clippea *después* del momento.

## 3. Por qué YouTube necesita esto

Según la ayuda de YouTube, los Clips nativos (5–60 s) en lives dependen del **DVR** y a menudo solo se comportan bien cuando el stream termina / está dentro de la ventana DVR. Eso no compite con la inmediatez de Twitch.

Competidores actuales (BolCaps, Lurker, grabadores de pestaña) suelen enfocarse en **auto-clip / Shorts verticales** o en grabación genérica. El hueco: **gesto manual Twitch-like**, pulido y open source.

## 4. Experiencia de usuario objetivo

### 4.1 En el live

- Botón **Clip** visible en controles del player (y acción desde el icono de la extensión).
- Atajo configurable (propuesta: `Alt+X`).
- Toast inmediato: “Capturando segmento…” → abre editor.
- Compatible con Chrome y Brave sin “pasos mágicos” cuando sea posible; si hace falta permiso de captura de pestaña, explicarlo en una sola frase.

### 4.2 Editor overlay (Clip Creator)

- Panel flotante arrastrable sobre YouTube.
- Timeline del buffer (~90 s) con handles de inicio/fin.
- Selección mínima 5 s, máxima 60 s; default ~30 s (últimos del buffer).
- Preview con play/pause/scrub.
- Campos: título.
- Acciones: **Copiar link**, **Descargar**, **Guardar** en biblioteca local.
- Cancelar sin perder el live.

### 4.3 Estados a cubrir

- Vacío: aún no hay buffer (primeros segundos tras abrir el live).
- Loading: armando el segmento / exportando.
- Error: captura bloqueada, memoria llena, live terminó.
- Éxito: link copiado / archivo descargado.

## 5. Arquitectura técnica

```
┌─────────────────────────────────────────────────────────┐
│  YouTube Live tab                                       │
│  content script → botón Clip + overlay editor (React)   │
└─────────────┬───────────────────────────────────────────┘
              │ mensajes
┌─────────────▼───────────────────────────────────────────┐
│  service worker (MV3)                                   │
│  atajos, permisos, orquestación                         │
└─────────────┬───────────────────────────────────────────┘
              │
┌─────────────▼───────────────────────────────────────────┐
│  offscreen document                                     │
│  canvas + Web Audio / MediaRecorder (buffer rodante)    │
│  fallback: tabCapture                                   │
└─────────────┬───────────────────────────────────────────┘
              │
┌─────────────▼───────────────────────────────────────────┐
│  IndexedDB (clips locales) + opcional Share API         │
└─────────────────────────────────────────────────────────┘
```

### 5.1 Captura

YouTube Live usa MSE; `HTMLMediaElement.captureStream()` a menudo no basta. Plan de capas:

1. **Preferido:** dibujar frames del `<video>` a canvas + mezclar audio con `AudioContext`, grabar con `MediaRecorder`.
2. **Resiliencia:** recorders **escalonados** (dual staggered) para que al cortar el buffer el WebM tenga header válido.
3. **Fallback:** `chrome.tabCapture` / compartir pestaña con audio, con UI clara.

### 5.2 Links compartibles (estrategia en capas)

| Capa | Qué | Cuándo |
| --- | --- | --- |
| A | Descarga local siempre | MVP |
| B | Link a timestamp YouTube si ya hay VOD/DVR usable | MVP si es fiable |
| C | Servicio share open-source self-hostable (ID corto → archivo en R2/S3/MinIO, TTL) | Tras validar el gesto |
| D | Instancia demo hosted (límites de tamaño/TTL) | Para probar con usuarios |

Nada se sube sin clic explícito del usuario. Disclaimer de derechos del creador.

### 5.3 Stack

- TypeScript + Vite + plugin CRX (Manifest V3)
- React para overlay/popup/options
- Hono o Fastify para el servicio share (módulo separado, opcional)
- Tests: unit del buffer/trim; e2e manual/automatizado contra un live de prueba

## 6. Fases

### Fase 0 — Scaffold

- Repo: `extension/`, `docs/`, LICENSE, README.
- Manifest V3, content script en `youtube.com`.
- Inyectar botón placeholder + atajo.
- Página Options vacía con branding.

**Done when:** la extensión se carga unpacked y el botón aparece en un live.

### Fase 1 — Buffer + editor (corazón del producto)

- Buffer rodante ~90 s.
- Clip abre editor con default 30 s.
- Trim 5–60 s + preview.
- Export WebM/MP4 local.

**Done when:** en un live real, un usuario captura un momento pasado, recorta y descarga un archivo reproducible en &lt; ~2 s de latencia percibida al abrir el editor.

### Fase 2 — Biblioteca y share ligero

- Biblioteca local (IndexedDB).
- Copiar link (timestamp YouTube y/o blob URL efímero documentado).
- Atajos y opciones (calidad, duración default, mute live al editar).

### Fase 3 — Share open-source

- App mínima `share/` self-hostable.
- Upload opt-in → URL corta.
- Expiración, límites, PRIVACY.md.

### Fase 4 — Donaciones y release

- About / Options: “Invítame un café”.
- Cripto (BTC, ETH/USDC, SOL) + QR; placeholders listos para Ko-fi/BMC.
- Listing Chrome Web Store + guía Brave.
- Landing corta del proyecto (opcional).

## 7. Criterios de calidad

- Clip usable en menos de 2 s tras el clic (abrir editor con media lista).
- Editor usable sin tutorial.
- Chrome + Brave validados.
- Sin telemetría oculta; política de privacidad clara.
- Código legible, issues/PR templates, CONTRIBUTING.md.
- UI: jerarquía clara, pocos controles, feedback inmediato (no dashboard sobrecargado).

## 8. Fuera de alcance (primer slice)

- Auto-clip por volumen/chat
- Crop vertical con IA / facecam tracking
- Twitch/Kick en el mismo MVP
- App móvil nativa
- Cuentas de usuario obligatorias

## 9. Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Player YouTube cambia / bloquea captura | Capas de captura + tests; fallback tab |
| MediaRecorder cortes corruptos | Segmentos escalonados con init segment |
| ToS / copyright | Disclaimer, opt-in upload, TTL, docs legales básicas |
| Coste de storage | Local-first; self-host; límites en demo |
| Memoria del buffer | Cap de duración/bitrate; avisar si el tab está throttled |

## 10. Donaciones

- Producto completo gratis y open source.
- Fase temprana: solo cripto + copy “invítame un café”.
- Tras validar uso: Ko-fi / Buy Me a Coffee / otras (sin bloquear features).

## 11. Siguiente paso concreto

**Hecho (v0.1.0):** Fase 0 + base de Fase 1 en el repo — extensión MV3 buildable (`npm run build` → `dist/`), botón Clip, buffer canvas/`MediaRecorder`, editor overlay con trim/export, opciones + placeholders de donación.

**Siguiente:** probar en un live real (Chrome/Brave unpacked), endurecer captura de audio en MSE, share hosting (Fase 3) y pulir UX según feedback.

## 12. Nombre

**OpenClip** es nombre de trabajo. Alternativas a evaluar antes del store: ClipBuffer, LiveSlice, YClip, MomentClip.
