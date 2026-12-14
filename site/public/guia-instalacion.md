# Guía de instalación — OpenClip

**Para quien recibe OpenClip.** La extensión aún **no** está en la Chrome Web Store. Se instala en 1–2 minutos en **Chrome** o **Brave** como extensión local (*unpacked*).

## Qué necesitas

1. El archivo **`openclip-extension.zip`** desde
   [GitHub Releases](https://github.com/Alunent/openclipyt/releases/latest)
   (o el enlace “Descargar” de la landing).
2. Chrome o Brave actualizado.
3. Un live de YouTube para probar.

## Pasos

### 1. Descomprime el zip

- Abre `openclip-extension.zip`.
- Extrae la carpeta completa a un sitio fácil de encontrar (Escritorio o Descargas).
- Dentro debe verse un archivo llamado **`manifest.json`**.  
  Si solo ves otra carpeta zip anidada, entra hasta encontrar `manifest.json`.

### 2. Abre la página de extensiones

En la barra de direcciones escribe exactamente una de estas:

- Chrome: `chrome://extensions`
- Brave: `brave://extensions`

### 3. Activa el modo de desarrollador

Arriba a la derecha, activa **Developer mode** / **Modo de desarrollador**.  
Al hacerlo aparecen botones como **Load unpacked** / **Cargar descomprimida**.

### 4. Carga la carpeta

1. Pulsa **Load unpacked** / **Cargar descomprimida**.
2. Elige la carpeta descomprimida (la que contiene `manifest.json`, no el zip).
3. Confirma. Debe aparecer **OpenClip 0.1.0** activada.

Si Chrome avisa que la extensión “puede ser insegura” o “no se puede verificar el origen”: es normal en extensiones locales; no viene de la tienda.

### 5. Prueba en YouTube Live

1. Abre un **directo** en YouTube.
2. Espera unos segundos a que el buffer caliente.
3. Usa el botón **Clip** en los controles del player, o el atajo **Alt+X**.
4. Recorta el segmento, previsualiza y descarga el `.webm` (o copia el link).

Al **copiar el link**, el portapapeles incluye el **canal de YouTube** y la URL del momento.  
Al **descargar**, el video lleva un **watermark** con el nombre del canal / fuente, para que quede claro que el contenido es del creador (no de quien clippea).

## Ajustes (opcional)

En `chrome://extensions` → OpenClip → **Details** → **Extension options** puedes cambiar duración por defecto, buffer y datos de “Invítame un café”.

## Actualizaciones

Desde la v0.2.0, OpenClip **busca nuevas versiones** en GitHub Releases. Si hay update: badge **UPD**, popup, banner en YouTube, Opciones y una notificación del navegador, con link al zip. Sigue siendo instalación unpacked: descarga → descomprime → **recargar** la extensión.

Más detalle: [`docs/UPDATES.md`](UPDATES.md).

## Problemas frecuentes

| Problema | Qué hacer |
| --- | --- |
| No aparece “Load unpacked” | Activa **Developer mode**. |
| Error al cargar | Seleccionaste el `.zip` o una carpeta sin `manifest.json`. Descomprime y elige la carpeta correcta. |
| No veo el botón Clip | Estás en un video que no es live, el player aún no cargó, o la página necesita recarga tras instalar. Recarga YouTube. |
| Tras actualizar el zip | En `chrome://extensions`, pulsa el icono de recarga de OpenClip (o quita y vuelve a cargar la carpeta). |

## Privacidad (resumen)

- Local-first: el buffer y los clips viven en tu navegador.
- Nada se sube a un servidor sin que tú lo indiques.
- Respeta los derechos del creador del stream al compartir clips.

Más detalle: `docs/PRIVACY.md` y `docs/FAIR-USE.md` en el repositorio.

## Licencia

OpenClip es **MIT**, open source, sin paywall.
