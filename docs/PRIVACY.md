# Privacidad — OpenClip

OpenClip está diseñado **local-first**. Este documento describe qué datos maneja el proyecto y qué no.

## Resumen

| Dato | Dónde | Cuándo sale del dispositivo |
| --- | --- | --- |
| Buffer de vídeo/audio del live | Memoria / almacenamiento local del navegador | Nunca, salvo subida explícita |
| Clips guardados | IndexedDB / descarga local | Solo si eliges subir o compartir fuera |
| Preferencias (atajos, calidad) | `chrome.storage` local | No |
| Telemetría de producto | — | **No** enviamos telemetría oculta |

## Captura y almacenamiento local

- El buffer rodante y los clips se procesan en tu navegador.
- Guardar o descargar un clip no implica enviar el archivo a servidores de OpenClip.
- Borrar la extensión o los datos del sitio elimina el almacenamiento local asociado.

## Subida opt-in (share)

Cuando exista un servicio de links compartibles (`server/` u otra instancia self-hosted):

1. **Nada se sube sin una acción explícita** (por ejemplo, un clic en “Subir” / “Crear link”).
2. Antes de subir se muestra qué se enviará, a qué destino (URL del servicio) y, si aplica, TTL o límites de tamaño.
3. Puedes seguir usando descarga local y biblioteca local sin crear cuenta ni subir nada.
4. Una instancia demo hosted, si existe, tendrá límites de tamaño y expiración; no sustituye el control local.

## Donaciones

Las donaciones (“Invítame un café”) son **voluntarias** y van a las direcciones o plataformas que indiques en la UI. OpenClip no procesa pagos ni impone paywall. Las direcciones cripto en el repositorio pueden ser placeholders hasta que los mantenedores las sustituyan.

## Terceros

- YouTube / el live que estás viendo siguen las políticas de Google/YouTube; OpenClip no es afiliado.
- Si self-hosteas el servicio share, tú controlas retención, logs y jurisdicción.

## Cambios

Si el comportamiento de privacidad cambia de forma material, actualizaremos este documento y el aviso en la extensión.
