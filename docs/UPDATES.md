# Actualizaciones de OpenClip

## Cómo funciona

Chrome **no** auto-actualiza extensiones instaladas como *unpacked* (zip local).

OpenClip comprueba periódicamente el **último GitHub Release** del repo configurado en `src/lib/update-config.ts` (`Alunent/openclipyt` por defecto). Al instalar, al arrancar el navegador y cada ~6 h:

1. Consulta `https://api.github.com/repos/Alunent/openclipyt/releases/latest`.
2. Compara el tag (`vX.Y.Z`) con la versión del `manifest`.
3. Si hay una versión **mayor**, pide actualizar:

   - Badge rojo **UPD** en el icono de la extensión
   - Aviso urgente en el **popup** con botón de descarga
   - Banner en **YouTube** (content script)
   - Bloque destacado en **Opciones → Actualizaciones**
   - Notificación del sistema (una vez por versión); al hacer clic abre el Release

4. El usuario descarga el zip, descomprime y pulsa **Recargar** en `chrome://extensions`.

Cuando publiquemos en la **Chrome Web Store**, Chrome actualizará solo; este chequeo sigue siendo útil como aviso y como canal de beta.

## Publicar un update (GitHub)

1. Empuja el código a **https://github.com/Alunent/openclipyt** (público recomendado).

```bash
git remote add github https://github.com/Alunent/openclipyt.git   # si aún no existe
git push -u github main
```

2. Sube un tag de versión (debe coincidir con `manifest.config.ts` / `package.json`):

```bash
# con la versión ya bumped en el código, en main:
git tag v0.2.1
git push github v0.2.1
```

3. El workflow `.github/workflows/release.yml` construye `openclip-extension.zip` y lo adjunta al Release.
4. Quienes tengan una versión anterior verán el aviso y el link de descarga.
5. La landing apunta a `…/releases/latest/download/openclip-extension.zip`.

## Chrome Web Store (después)

- Sube el mismo zip al [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole).
- Cada versión nueva en la Store se propaga sola a quienes la instalaron desde ahí.
- GitHub Releases puede seguir siendo el canal “manual / early access”.
