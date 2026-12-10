<!-- fuente: mac/LEEME.md 90440ea16d92 -->
# Prime Cut Pro for Mac and Linux

*[Español](LEEME.md) · English*

The Mac and Linux versions are the same app as the Windows one. They have not been tried on a real Mac or a real
Linux machine: they are built and tested on Windows (server mode), and GitHub builds the packages on a Mac and on
Linux.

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
  WebCodecs behave the same. Safari does not work because WebKit lacks those filters.
- **On-demand downloads:** the subtitle model and catalog sounds download just like on Windows; Node for the AI
  downloads the official Mac or Linux package (checked against its checksum) if the computer does not have Node 24.
- **FFmpeg:** the one shipped next to the program, the Homebrew one (`brew install ffmpeg`) or the system one on Linux
  (`sudo apt install ffmpeg`). If it is missing, the window says so.

## Building the package

On GitHub: **Actions → «Versión para Mac» → Run workflow**. You get a `.dmg` and a `.zip` for Apple Silicon (`arm64`)
and others for Intel (`x64`). Download them from the job's artifacts.

They are not signed or notarized (that needs an Apple Developer account). The first time, open it with **right-click →
Open**. If macOS says it is «damaged», run this once:

```sh
xattr -cr "/Applications/Prime Cut Pro.app"
```

## Linux

On GitHub: **Actions → «Versión para Linux» → Run workflow**. You get an `.AppImage` (almost any distribution) and a
`.deb` (Ubuntu, Debian, Mint, Pop!_OS), for `x64` and `arm64`. The job starts the program in server mode to check that
it opens.

- `.deb`: `sudo apt install ./prime-cut-pro_*.deb` also installs FFmpeg, zenity and the rest.
- `.AppImage`: `chmod +x Prime*.AppImage` and open it; `ffmpeg` and `zenity` (or `kdialog`) must be installed.
- For the voice, `espeak-ng`.
- Automatic subtitles work with any FFmpeg: if the one on the computer has no whisper (it arrives with FFmpeg 8, and the
  one in Ubuntu and Debian does not include it), the `whisper-cli` shipped with the program is used (`tools/whisper-linux.sh`).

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
