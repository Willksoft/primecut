<!-- fuente: AVISOS-DE-TERCEROS.md 23fa93ddc3b3 -->
# Third-party notices

*[Español](AVISOS-DE-TERCEROS.md) · English*

Prime Cut Pro's license (see [`LICENSE`](LICENSE)) covers the project's code and its own material. It **does not
cover** what is listed here: each item stays under its authors' license. If you are going to distribute, sell or reuse
anything on this list, check its rights first; if in doubt, don't use it and replace it with your own material.

## No rights to distribute (not under the project license)

They are in the repository and in the installers because the ready-made projects and the templates use them, so that
they sound the same on any computer. They will be replaced over time with our own material or material under a free
license.

| Folder | What it is | Why not |
|---|---|---|
| `audios/` | Sound effects (buttons, hits, transitions…) | Clipped from other people's videos (the code in each file's name is the video's code) |
| `audios-plantillas/` | The original audio of each ready-made project | It comes from other people's reference videos (see its `LEEME.md`) |
| `sonidos-plantillas/SND Industrial`, `SND Piano`, `SND Sine` | Interface sounds from [SND](https://snd.dev) | Their license allows using them, commercially too, but **not** redistributing or selling them as they are (see `LICENCIA.txt` in each folder) |
| The rest of `sonidos-plantillas/` | Music, ambient sounds and effects from the templates | Origin not documented: treat them as third-party until it is clarified |
| `RealtorVideo/video de ejemplo.mp4` | Reference video that is recreated | Someone else's |
| `RealtorVideo/Person_walking…mp4` and `RealtorVideo/generados/` | The shot used in the recreation and its trimmed version | Origin not documented |
| `ejemplo/` | Example videos and media | Part of it comes from third parties; origin not documented file by file |
| `ui/public/muestras/` | Example faces and photos for the cards | Origin not documented |

## Under a free license (can be distributed in compliance with that license)

| What | Where | License |
|---|---|---|
| MODNet (model for Remove background («Quitar fondo»)) | `assets/modelos/` | Apache-2.0 ([`NOTICE.md`](assets/modelos/NOTICE.md)) |
| Inter | `web/fuentes/`, the interface | SIL Open Font License 1.1 ([`tools/licencias`](tools/licencias/Inter-OFL-LICENSE.txt)) |
| DM Sans and Google Sans Flex | The interface and the website | SIL Open Font License 1.1 |
| Lucide (starting icons) | The interface | ISC ([`tools/licencias`](tools/licencias/Lucide-ISC-LICENSE.txt)) |
| Steinberg's VST 3 SDK (the `vst\primecut-vst.exe` component) | Downloaded when building (`src/PrimeCut.Vst`); its notice ships next to the program | MIT |
| Node.js (downloaded when needed, from nodejs.org) | Not shipped with the app | MIT and others ([`tools/licencias`](tools/licencias/Node-LICENSE.txt)) |
| FFmpeg (only in the Windows and Mac installers, not in this repository) | Installers | GPL: whoever distributes that installer has to comply with it (offer its source code) |
| whisper.cpp (`whisper-cli`, for automatic subtitles on Mac and Linux) | It is built when packaging | MIT |
| npm and NuGet packages | Each part's `package.json`, `*.csproj` | Each package's own (MIT, Apache-2.0, BSD…) |
| The fonts that are downloaded when used | Not in the repository | Those of Google Fonts (OFL or Apache-2.0) |

`biblioteca-mocks/` are original scenes generated with AI for this project (see its `LEEME.md`) and go under the
project's license.

## Trademarks

"Prime Cut Pro", its logo and its isotype are the project's trademark: the code license does not give permission to use
them in another product or in a modified copy (give it another name and another logo). The icons of other companies'
applications that appear in the parts (WhatsApp, Instagram, Spotify…) are simplified drawings of other people's
trademarks, belonging to their owners; they are included only to illustrate notifications and screens. H.264 and HEVC
are patented: check this if you sell a product based on this.

VST is a registered trademark of Steinberg Media Technologies GmbH.
