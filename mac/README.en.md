<!-- fuente: mac/LEEME.md 5a7ae0848f29 -->
# Prime Cut Pro for Mac and Linux

*[Español](LEEME.md) · English*

The Mac and Linux versions, in beta, are the same app as the Windows one. GitHub builds the packages on a Mac and on
Linux, and right there they are installed, opened and used from start to finish: importing, editing, subtitles, Spaces,
«Código», saving and exporting in seven formats (`mac/comprobar.sh`, `mac/comprobar-linux.sh`, `mac/comprobar-funciones.mjs`).

## How it is made

- **The program** (`src/PrimeCut.Mac`) compiles the same files as `src/PrimeCut.App`. What only exists on Windows is
  replaced by the bare minimum in `src/PrimeCut.Mac/Shims`:
  - the WPF window and its thread;
  - the open, save and choose-folder dialogs: on Mac the macOS ones (`osascript`), on Linux `zenity` or `kdialog`;
  - the clipboard (`pbcopy`; on Linux `wl-copy`, `xclip` or `xsel`), opening files and folders (`open` / `xdg-open`);
  - the voice: `say` on Mac and `espeak-ng` on Linux;
  - AI keys, encrypted with AES-GCM and a local key instead of DPAPI.
- **What changes inside**, with `#if PRIMECUT_MAC`:
  - photos are prepared with FFmpeg instead of the Windows decoder;
  - system fonts are read from `/System/Library/Fonts`, `/Library/Fonts` and `~/Library/Fonts`
    (`SystemFonts.Mac.cs`); on Linux, from `/usr/share/fonts` and `~/.local/share/fonts`.
- **The window** (`mac/`, Electron) starts the program in server mode (`--servidor aviso.json 0`), waits for the
  address and opens it in its Chromium. It is the same interface WebView2 paints on Windows: canvas filters and
  WebCodecs behave the same. Safari does not work because WebKit lacks those filters. With `PRIMECUT_VENTANA=1` the
  program knows it has its own window and not a browser tab: that is why it includes Spaces, «Código» and updates. It
  always uses the same port (`usualPort` in `main.js`), because Chromium stores settings per address.
- **Updating itself** (Mac, `UpdateInstall.Mac.cs`): it downloads the `.zip` from the same release the website announces,
  checks that it is Prime Cut Pro, its version and its signature, and swaps the app when it closes. It has to be in
  Applications; if it cannot write there, it offers the download. On Linux you download it yourself.
- **On-demand downloads:** the subtitle model and catalog sounds download just like on Windows; Node for the AI
  downloads the official Mac or Linux package (checked against its checksum) if the computer does not have Node 24.
- **FFmpeg:** on Mac it ships inside (`tools/ffmpeg-mac.sh`, verified by its checksum); on Linux the system one is used
  (`sudo apt install ffmpeg`). If it is missing, the window says so.
- **Automatic subtitles:** `whisper-cli` ships inside on both (`tools/whisper-cli.sh`), for FFmpeg builds without whisper.

## Building the package

On GitHub: **Actions → «Versión para Mac» → Run workflow**. You get a `.dmg` and a `.zip` for Apple Silicon (`arm64`)
and others for Intel (`x64`). Download them from the job's artifacts, next to the screenshots of the test. If the app
does not open, the job fails and nothing is uploaded to the release.

They carry a local (*ad hoc*) signature and are not notarized (that needs an Apple Developer account), so macOS asks for
permission the first time: open the app, close the notice, go to **System Settings → Privacy & Security**, scroll down to
the name of the app and allow it. Since macOS 15, right-click → Open no longer works.

1.10.0 first came out with a broken signature and macOS said it was «damaged»: `electron-builder` changes Electron's
files and, with `"identity": null`, does not sign them again. That is why it has `"identity": "-"`, and `hardenedRuntime`
off: with it and an *ad hoc* signature, macOS refuses to load the app's own libraries. The `.dmg` is APFS (`"dmg": {
"filesystem": "APFS" }`): on HFS+, the default, accented names are stored differently and the signature breaks too.

## Linux

On GitHub: **Actions → «Versión para Linux» → Run workflow**. You get an `.AppImage` (almost any distribution) and a
`.deb` (Ubuntu, Debian, Mint, Pop!_OS), for `x64` and `arm64`. The job installs the `.deb`, opens it on a virtual screen
and uses it.

- `.deb`: `sudo apt install ./prime-cut-pro_*.deb` also installs FFmpeg, zenity and the rest.
- `.AppImage`: `chmod +x Prime*.AppImage` and open it; `ffmpeg` and `zenity` (or `kdialog`) must be installed.
- For the voice, `espeak-ng`.
- Automatic subtitles work with any FFmpeg: if the one on the computer has no whisper (it arrives with FFmpeg 8, and the
  one in Ubuntu and Debian does not include it), the `whisper-cli` shipped with the program is used (`tools/whisper-cli.sh`).

It can be published as a download on GitHub Releases or on the website; later, on Flathub or the Snap Store.

## Testing without a Mac or Linux

```powershell
dotnet build src/PrimeCut.Mac -o $env:LOCALAPPDATA\PrimeCutPruebas\mac-build
dotnet $env:LOCALAPPDATA\PrimeCutPruebas\mac-build\PrimeCutPro.dll --servidor $env:TEMP\aviso.json 0
```

The address is written to the notice file; open it in Chrome or Edge. To test the window:

```powershell
cd mac; npm install; $env:PRIMECUT_HOST = "<folder>\PrimeCutPro.exe"; npm start
```

## What Mac and Linux do not have yet

Everything that needs its own hidden WebView2 is not available on Mac or Linux. If it is requested, the app says it is
Windows-only:

- extracting frames (`primecut_ver_cuadros`), the painter and the background jobs of the `agent/` console;
- AI control of the window (clicks and screenshots);
- opening `.pcp` files with a double-click.

From the browser, an AI can still drive the whole app (`window.primecut`, «navegador» guide). Export, import,
projects, templates, sounds and the app's agent work the same.
