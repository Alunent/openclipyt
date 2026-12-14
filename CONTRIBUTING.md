# Contribuir a OpenClip

Gracias por interesarte. El proyecto es MIT, local-first y prioriza un gesto de clip simple y fiable en YouTube Live.

Al participar aceptas el [Código de conducta](CODE_OF_CONDUCT.md).

## Desarrollo

Requisitos: **Node.js 22+** y npm.

```bash
npm install
npm run dev        # hot reload (CRX)
npm run build      # salida en dist/
npm run typecheck
npm run lint
npm test
```

Carga `dist/` como extensión descomprimida en Chrome o Brave.

### Landing (`site/`)

```bash
cd site
npm install
npm run dev
```

### Servidor share (`server/`, si existe)

```bash
cd server
npm install
npm test   # u otros scripts que defina ese paquete
```

## Alcance

- Prioridad: YouTube Live, buffer retrospectivo, editor, descarga/share
- Evitar scope creep (auto-clip AI, multi-plataforma) hasta que el gesto base esté sólido
- Ver [`docs/PLAN.md`](docs/PLAN.md)

## Issues y PRs

1. Abre un issue con las plantillas de `.github/ISSUE_TEMPLATE/` antes de cambios grandes.
2. Una PR = un cambio enfocado; usa `.github/PULL_REQUEST_TEMPLATE.md`.
3. Describe cómo lo probaste en un live real (navegador y pasos).
4. Mantén TypeScript estricto (`npm run typecheck`).
5. No subas secretos ni direcciones reales de donación: usa placeholders claros.
6. No debilites el opt-in de subida ni los avisos de [`docs/PRIVACY.md`](docs/PRIVACY.md) y [`docs/FAIR-USE.md`](docs/FAIR-USE.md).

## Licencia

Al contribuir, aceptas que tu trabajo se publique bajo la [licencia MIT](LICENSE) del proyecto.
