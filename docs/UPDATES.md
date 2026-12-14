# Actualizaciones de OpenClip

## Cómo funciona

Chrome **no** auto-actualiza extensiones instaladas como *unpacked* (zip local).

OpenClip comprueba periódicamente el **último GitHub Release** del repo configurado en `src/lib/update-config.ts` (`Alunent/openclipyt` por defecto). Si hay una versión mayor que la instalada:

1. El **popup** muestra un aviso “Nueva versión…”.
2. En **Opciones → Actualizaciones** puedes pulsar “Buscar actualización” y abrir el zip.
3. Tú (o el usuario) descarga el zip, descomprime y pulsa **recargar** en `chrome://extensions`.

Cuando publiquemos en la **Chrome Web Store**, Chrome actualizará solo; este chequeo sigue siendo útil como aviso y como canal de beta.

## Publicar un update (GitHub)

1. Crea el repo vacío **https://github.com/Alunent/openclipyt** (público recomendado, para que la API de releases no pida login).
2. Empuja el código (Origin ya tiene el historial):

```bash
git remote add github https://github.com/Alunent/openclipyt.git
git push -u github main
git push github feat/oss-infra   # o merge a main primero
```

3. Sube un tag de versión (debe coincidir con `manifest.config.ts` / `package.json`):

```bash
# con la versión ya bumped en el código, en main:
git tag v0.2.0
git push github v0.2.0
```

4. El workflow `.github/workflows/release.yml` construye `openclip-extension.zip` y lo adjunta al Release.
5. Las instalaciones con el chequeo de updates verán el aviso y el link de descarga.

## Chrome Web Store (después)

- Sube el mismo zip al [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole).
- Cada versión nueva en la Store se propaga sola a quienes la instalaron desde ahí.
- GitHub Releases puede seguir siendo el canal “manual / early access”.
