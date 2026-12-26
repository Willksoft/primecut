# Prime Cut Pro para Mac y Linux

*Español · [English](README.en.md)*

Las versiones para Mac y Linux, en beta, son la misma aplicación que la de Windows. Los paquetes los arma GitHub en un
Mac y en un Linux, y ahí mismo se instalan, se abren y se usan de principio a fin: importar, montar, subtítulos, Espacios,
«Código», guardar y exportar en siete formatos (`mac/comprobar.sh`, `mac/comprobar-linux.sh`, `mac/comprobar-funciones.mjs`).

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
  WebCodecs van igual. Safari no vale porque WebKit no tiene esos filtros. Con `PRIMECUT_VENTANA=1` el programa sabe que
  tiene ventana propia y no una pestaña del navegador: por eso lleva Espacios, «Código» y las actualizaciones. Usa siempre
  el mismo puerto (`usualPort` en `main.js`), porque Chromium guarda los ajustes por dirección.
- **Actualizarse sola** (Mac, `UpdateInstall.Mac.cs`): baja el `.zip` del mismo release que anuncia la web, comprueba que
  es Prime Cut Pro, su versión y su firma, y cambia la aplicación al cerrarla. Tiene que estar en Aplicaciones; si no se
  puede escribir ahí, ofrece la descarga. En Linux se descarga a mano.
- **Descargas bajo demanda:** el modelo de los subtítulos y los sonidos del catálogo bajan igual que en Windows; Node para
  la IA baja el paquete oficial de Mac o Linux (con su huella) si el equipo no tiene Node 24.
- **FFmpeg:** en Mac va dentro (`tools/ffmpeg-mac.sh`, comprobado por su huella); en Linux se usa el del sistema
  (`sudo apt install ffmpeg`). Si falta, la ventana lo avisa.
- **Subtítulos automáticos:** `whisper-cli` va dentro en los dos (`tools/whisper-cli.sh`), para los FFmpeg sin whisper.

## Armar el paquete

En GitHub: **Actions → «Versión para Mac» → Run workflow**. Salen un `.dmg` y un `.zip` para Apple Silicon (`arm64`) y
otros para Intel (`x64`). Se descargan desde los artefactos del trabajo, junto a las capturas de la prueba. Si la
aplicación no se abre, el trabajo falla y no se sube nada al release.

Van con firma local (*ad hoc*) y sin notarizar (hace falta una cuenta de Apple Developer), así que macOS pide permiso la
primera vez: abre la aplicación, cierra el aviso, entra en **Ajustes del Sistema → Privacidad y seguridad**, baja hasta
el nombre de la aplicación y permítela. Desde macOS 15 ya no vale el clic derecho → Abrir.

La 1.10.0 salió primero con la firma rota y macOS decía que estaba «dañada»: `electron-builder` cambia los archivos de
Electron y, con `"identity": null`, no vuelve a firmar. Por eso lleva `"identity": "-"`, y `hardenedRuntime` apagado:
con él y firma *ad hoc*, macOS no deja cargar las bibliotecas propias. El `.dmg` va en APFS (`"dmg": { "filesystem":
"APFS" }`): en HFS+, el de fábrica, los nombres con acentos se guardan de otra forma y la firma también se rompe.

## Linux

En GitHub: **Actions → «Versión para Linux» → Run workflow**. Salen un `.AppImage` (casi cualquier distribución) y un
`.deb` (Ubuntu, Debian, Mint, Pop!_OS), para `x64` y `arm64`. El trabajo instala el `.deb`, lo abre en una pantalla
virtual y lo usa.

- `.deb`: `sudo apt install ./prime-cut-pro_*.deb` instala también FFmpeg, zenity y lo demás.
- `.AppImage`: `chmod +x Prime*.AppImage` y abrirlo; hacen falta `ffmpeg` y `zenity` (o `kdialog`) instalados.
- Para la voz, `espeak-ng`.
- Los subtítulos automáticos funcionan con cualquier FFmpeg: si el del equipo no trae whisper (llega con FFmpeg 8, y el de
  Ubuntu y Debian no lo lleva), se usa el `whisper-cli` que viaja con el programa (`tools/whisper-cli.sh`).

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
