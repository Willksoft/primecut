# Prime Cut Pro para Mac y Linux

*Español · [English](README.en.md)*

Las versiones para Mac y Linux son la misma aplicación que la de Windows. No se han probado en un Mac ni en un Linux de
verdad: se compilan y se prueban en Windows (modo servidor), y los paquetes los arma GitHub en un Mac y en un Linux.

## Cómo está hecha

- **El programa** (`src/PrimeCut.Mac`) compila los mismos archivos de `src/PrimeCut.App`. Lo que solo existe en Windows
  se sustituye por lo mínimo en `src/PrimeCut.Mac/Shims`:
  - la ventana de WPF y su hilo;
  - los diálogos de abrir, guardar y elegir carpeta: en Mac los de macOS (`osascript`), en Linux `zenity` o `kdialog`;
  - el portapapeles (`pbcopy`; en Linux `wl-copy`, `xclip` o `xsel`), abrir archivos y carpetas (`open` / `xdg-open`);
  - la voz: `say` en Mac y `espeak-ng` en Linux;
  - las claves de IA, cifradas con AES-GCM y una clave local en vez de DPAPI.
- **Lo que cambia por dentro**, con `#if PRIMECUT_MAC`:
  - las fotos se preparan con FFmpeg en vez de con el decodificador de Windows;
  - las letras del sistema se leen de `/System/Library/Fonts`, `/Library/Fonts` y `~/Library/Fonts`
    (`SystemFonts.Mac.cs`); en Linux, las de `/usr/share/fonts` y `~/.local/share/fonts`.
- **La ventana** (`mac/`, Electron) arranca el programa en modo servidor (`--servidor aviso.json 0`), espera la
  dirección y la abre en su Chromium. Es la misma interfaz que pinta la WebView2 en Windows: los filtros de canvas y
  WebCodecs van igual. Safari no vale porque WebKit no tiene esos filtros.
- **Descargas bajo demanda:** el modelo de los subtítulos y los sonidos del catálogo bajan igual que en Windows; Node para
  la IA baja el paquete oficial de Mac o Linux (con su huella) si el equipo no tiene Node 24.
- **FFmpeg:** el que venga junto al programa, el de Homebrew (`brew install ffmpeg`) o el del sistema en Linux
  (`sudo apt install ffmpeg`). Si falta, la ventana lo avisa.

## Armar el paquete

En GitHub: **Actions → «Versión para Mac» → Run workflow**. Salen un `.dmg` y un `.zip` para Apple Silicon (`arm64`) y
otros para Intel (`x64`). Se descargan desde los artefactos del trabajo.

No van firmados ni notarizados (hace falta una cuenta de Apple Developer). La primera vez se abren con **clic derecho →
Abrir**. Si macOS dice que está «dañado», ejecuta esto una vez:

```sh
xattr -cr "/Applications/Prime Cut Pro.app"
```

## Linux

En GitHub: **Actions → «Versión para Linux» → Run workflow**. Salen un `.AppImage` (casi cualquier distribución) y un
`.deb` (Ubuntu, Debian, Mint, Pop!_OS), para `x64` y `arm64`. El trabajo arranca el programa en modo servidor para
comprobar que abre.

- `.deb`: `sudo apt install ./prime-cut-pro_*.deb` instala también FFmpeg, zenity y lo demás.
- `.AppImage`: `chmod +x Prime*.AppImage` y abrirlo; hacen falta `ffmpeg` y `zenity` (o `kdialog`) instalados.
- Para la voz, `espeak-ng`.
- Los subtítulos automáticos funcionan con cualquier FFmpeg: si el del equipo no trae whisper (llega con FFmpeg 8, y el de
  Ubuntu y Debian no lo lleva), se usa el `whisper-cli` que viaja con el programa (`tools/whisper-linux.sh`).

Se puede publicar como descarga en GitHub Releases o en la web; más adelante, en Flathub o la Snap Store.

## Probar sin Mac ni Linux

```powershell
dotnet build src/PrimeCut.Mac -o $env:LOCALAPPDATA\PrimeCutPruebas\mac-build
dotnet $env:LOCALAPPDATA\PrimeCutPruebas\mac-build\PrimeCutPro.dll --servidor $env:TEMP\aviso.json 0
```

La dirección queda en el aviso; ábrela en Chrome o Edge. Para probar la ventana:

```powershell
cd mac; npm install; $env:PRIMECUT_HOST = "<carpeta>\PrimeCutPro.exe"; npm start
```

## Lo que en Mac y Linux todavía no hay

Todo lo que necesita una WebView2 propia escondida no está en Mac ni en Linux. Si se pide, avisa de que es solo de Windows:

- sacar cuadros (`primecut_ver_cuadros`), el pintor y las tareas en segundo plano de la consola `agent/`;
- el control de la ventana por IA (clics y capturas);
- abrir los `.pcp` con doble clic.

Desde el navegador, una IA sí puede manejar la aplicación entera (`window.primecut`, guía «navegador»). Exportar,
importar, proyectos, plantillas, sonidos y el agente de la aplicación funcionan igual.
