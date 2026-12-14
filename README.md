# OpenClip

Extensión open source para **Chrome, Brave y otros Chromium** que lleva el gesto de clips de Twitch a **YouTube Live**: un clic captura un segmento retrospectivo, lo recortas y lo compartes.

> Nombre de trabajo. Se puede renombrar antes del release.

## Qué problema resuelve

En Twitch, al pulsar **Clip** (o `Alt+X`) ya tienes ~90 segundos alrededor del momento; recortas 5–60 s y obtienes un link. En YouTube Live el clipping nativo depende del DVR y a menudo no se siente igual de inmediato. OpenClip apunta a esa misma comodidad.

## Estado del proyecto

Hoy este repo contiene el **plan de producto e implementación**. El código de la extensión se construye a partir de las fases en [`docs/PLAN.md`](docs/PLAN.md).

Plan interactivo: abre el canvas del agente o lee `docs/PLAN.md`.

## Visión del MVP

1. Botón **Clip** en el player de YouTube Live + atajo de teclado.
2. Buffer rodante (~90 s) para no perder el momento que ya pasó.
3. Editor overlay: recorta una porción (5–60 s), título, preview.
4. Guardar / descargar el clip y obtener un **link para compartir**.
5. Open source + opción de donación (“invítame un café”, cripto primero).

## Stack previsto

| Pieza | Elección |
| --- | --- |
| Extensión | Manifest V3, TypeScript, Vite + CRX |
| UI del editor | React ligero + tokens CSS propios |
| Share (fase posterior) | Servicio self-hostable + object storage |
| Licencia | MIT o Apache-2.0 |

## Cómo se usará (cuando exista el build)

```bash
# (próximamente)
npm install
npm run build
# Chrome/Brave → chrome://extensions → Modo desarrollador → Cargar descomprimida → dist/
```

## Donaciones

Sin paywall. Cuando el producto se pruebe, la página de opciones incluirá:

- Direcciones cripto (BTC / ETH o USDC / SOL) + QR
- Más adelante: Ko-fi / Buy Me a Coffee u otras

## Licencia

Se definirá al scaffold del código (preferencia: MIT).

## Aviso

No afiliado a YouTube ni a Twitch. Respeta los derechos de los creadores y los términos de la plataforma al crear y compartir clips.
