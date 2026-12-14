# OpenClip Share Server

Servicio **opcional y auto-hospedable** para compartir clips de OpenClip por link. La extensión sube el archivo solo tras una acción explícita del usuario; no hay cuentas obligatorias.

- API: **Hono** (TypeScript)
- Storage: interfaz `ObjectStorage` con **disco local** y adaptador **S3/R2/MinIO**
- Límites de tamaño y TTL configurables
- Rate limiting básico en memoria
- Página pública de reproducción en `/c/:id`

## Requisitos

- Node.js 20+
- (Opcional) Docker / Docker Compose

## Arranque local

```bash
cd server
cp .env.example .env
npm install
npm run dev
# → http://127.0.0.1:3847/health
```

Scripts:

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Servidor con reload (`tsx watch`) |
| `npm run build` | Compila a `dist/` |
| `npm start` | Ejecuta `dist/index.js` |
| `npm test` | Vitest |

## Docker (self-host)

```bash
cd server
docker compose up -d --build
```

Datos en el volumen `openclip-data`. Para MinIO local:

```bash
STORAGE_BACKEND=s3 \
S3_ENDPOINT=http://minio:9000 \
S3_BUCKET=openclip \
S3_ACCESS_KEY_ID=minioadmin \
S3_SECRET_ACCESS_KEY=minioadmin \
S3_FORCE_PATH_STYLE=true \
PUBLIC_BASE_URL=http://127.0.0.1:3847 \
docker compose --profile s3 up -d --build
```

## Variables de entorno

| Variable | Default | Descripción |
| --- | --- | --- |
| `PORT` | `3847` | Puerto HTTP |
| `HOST` | `0.0.0.0` | Bind address |
| `PUBLIC_BASE_URL` | `http://127.0.0.1:3847` | Base de URLs públicas en respuestas |
| `STORAGE_BACKEND` | `local` | `local` o `s3` |
| `LOCAL_STORAGE_PATH` | `./data/clips` | Directorio de objetos (local) |
| `METADATA_PATH` | `./data/metadata` | Metadatos JSON en disco |
| `MAX_UPLOAD_BYTES` | `52428800` (50 MiB) | Tamaño máximo por clip |
| `CLIP_TTL_SECONDS` | `604800` (7 días) | Caducidad desde la subida |
| `RATE_LIMIT_WINDOW_MS` | `60000` | Ventana del rate limit |
| `RATE_LIMIT_MAX` | `20` | Máx. uploads/deletes por IP y ventana |
| `ALLOWED_MIME_TYPES` | `video/webm,video/mp4,video/quicktime` | MIME permitidos |
| `S3_ENDPOINT` | — | Endpoint (MinIO/R2 custom) |
| `S3_REGION` | `auto` | Región |
| `S3_BUCKET` | — | Bucket (requerido si `s3`) |
| `S3_ACCESS_KEY_ID` | — | Access key |
| `S3_SECRET_ACCESS_KEY` | — | Secret key |
| `S3_FORCE_PATH_STYLE` | `true` | Path-style (MinIO) |

## Contrato de la API

Base URL: el valor de `PUBLIC_BASE_URL` del servidor que configures en la extensión.

### `GET /health`

Comprobación de vida.

```json
{
  "ok": true,
  "service": "openclip-share",
  "storage": "local",
  "maxUploadBytes": 52428800,
  "clipTtlSeconds": 604800
}
```

### `GET /api/config`

Config pública para que la extensión valide límites antes de subir.

```json
{
  "maxUploadBytes": 52428800,
  "clipTtlSeconds": 604800,
  "allowedMimeTypes": ["video/webm", "video/mp4", "video/quicktime"],
  "publicBaseUrl": "http://127.0.0.1:3847"
}
```

### `POST /api/clips`

Sube un clip (**solo con gesto explícito** en el cliente). `multipart/form-data`:

| Campo | Tipo | Requerido | Notas |
| --- | --- | --- | --- |
| `file` | file | sí | Vídeo (`video/webm`, `video/mp4`, …) |
| `title` | string | no | Máx. ~200 caracteres |

Respuesta `201`:

```json
{
  "id": "aB3dE9xY",
  "title": "Momento épico",
  "url": "http://127.0.0.1:3847/c/aB3dE9xY",
  "mediaUrl": "http://127.0.0.1:3847/api/clips/aB3dE9xY/media",
  "contentType": "video/webm",
  "sizeBytes": 123456,
  "createdAt": "2026-05-01T12:00:00.000Z",
  "expiresAt": "2026-05-08T12:00:00.000Z",
  "deleteToken": "…"
}
```

- `url`: página pública para compartir.
- `deleteToken`: **solo en la respuesta de subida**; guárdalo si quieres borrar después. No hay cuentas.

Errores frecuentes: `400` (sin `file`), `413` (`file_too_large`), `415` (`unsupported_media_type`), `429` (`rate_limited`), `403` si `Sec-Fetch-Site` es cross-site en métodos de escritura.

Ejemplo (extensión / curl):

```bash
curl -X POST "$BASE/api/clips" \
  -F "file=@clip.webm;type=video/webm" \
  -F "title=Mi clip"
```

### `GET /api/clips/:id`

Metadatos públicos (sin `deleteToken`).

### `GET /api/clips/:id/media`

Stream del archivo de vídeo (`Content-Type` del upload).

### `DELETE /api/clips/:id`

Borrado opcional. Cabecera `X-Delete-Token: <token>` (o query `?deleteToken=`).

### `GET /c/:id`

Página HTML de reproducción con `<video>` apuntando a `/api/clips/:id/media`.

- `404` si no existe
- `410` si expiró (TTL)

## Privacidad y diseño

- Nada se sube sin que el cliente llame a `POST /api/clips` (gesto explícito).
- Sin login / OAuth.
- TTL + purge periódico; tras expirar el objeto y metadatos se eliminan.
- Rate limit por IP (memoria del proceso; un solo nodo).
- Escrituras cross-site con `Sec-Fetch-Site` distinto de `same-origin` / `none` se rechazan.

## Integración con la extensión

1. Options: campo “Share server URL” → `PUBLIC_BASE_URL`.
2. Tras exportar el clip, botón **Copiar link** / **Compartir**:
   - `GET /api/config` (opcional, validar tamaño).
   - `POST /api/clips` con el blob.
   - Copiar `url` al portapapeles; guardar `deleteToken` en IndexedDB si se ofrece “Revocar link”.

## Licencia

MIT (mismo espíritu que el monorepo OpenClip).
