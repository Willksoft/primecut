<!-- fuente: README.md 6a01c979d001 -->
# Prime Cut Pro

*[Español](README.md) · English*

**Bring your ideas to life.** Motion graphics and video editor for Windows (and Mac and Linux, in beta): ads, intros, animated text, 3D and cameras, transitions, plugins, effects and LUTs,
animated videos from ready-made pieces and projects, and a full timeline to assemble and export them. Everything on your computer, no account or cloud.

- 940 animated pieces and 59 ready-made templates to customize with your own text, colors, photos and logo.
- Magnetic timeline with 64 video tracks and 64 audio tracks, and export without re-encoding when the material allows it.
- Automatic subtitles, narrator, multicam, chroma key, masks, keyframes and more.
- Agents (Claude, Gemini, Codex, OpenCode…) and a console to create projects by typing what you want.

**[Website](https://primecutpro.app)** · **[Download](https://github.com/Willksoft/primecut/releases/latest)** ·
**[Documentation](https://primecutpro.app/en/docs)** · **[Packs and plugins](docs/BIBLIOTECA.en.md)** · **[What's new](https://primecutpro.app/en/changelog)** · **[Support](https://primecutpro.app/en/support)** ·
**[Guide for AI](GUIA-PARA-IA.en.md)** · **[Build with code](docs/PROGRAMAR.en.md)** · **[Changelog](CHANGELOG.en.md)** · **[Contribute](CONTRIBUTING.en.md)** · Open source, [MIT](LICENSE)

## In action

| Cover a face and have the cover follow it | Pin a video to a moving sign |
|---|---|
| ![Cover a face and have the cover follow it](web/public/media/gif/tapar-zona.gif) | ![Pin a video to a moving sign](web/public/media/gif/superficie.gif) |
| **Remove noise from a dark video** | **Several timelines in one project** |
| ![Remove noise from a dark video](web/public/media/gif/limpiar-video.gif) | ![Several timelines in one project](web/public/media/gif/lineas-de-tiempo.gif) |
| **3D models over your video** (1.9) | **Outline and shadow of the silhouette** (1.9) |
| ![3D models over your video](web/public/media/gif/modelo-3d.gif) | ![Outline and shadow of the silhouette](web/public/media/gif/contorno.gif) |
| **Choose the best take of each sentence** (1.9) | **Cut by crossing out words** |
| ![Choose the best take of each sentence](web/public/media/gif/tomas.gif) | ![Cut by crossing out words](web/public/media/gif/cortar-texto.gif) |
| **Bend a picture with points** | **A text made of particles** |
| ![Bend a picture with points](web/public/media/gif/marioneta.gif) | ![A text made of particles](web/public/media/gif/particulas.gif) |

All the videos, on the [website](https://primecutpro.app/en#en-accion), and the whole list in [Every feature](https://primecutpro.app/en/features#todas).

## Download

Free, no account, for Windows 10 and 11:

- **[Download free](https://get.microsoft.com/installer/download/9MX0FSRC4MQQ)**
- **[Microsoft Store](https://apps.microsoft.com/detail/9MX0FSRC4MQQ)**
- [Full installer](https://github.com/Willksoft/primecut/releases/latest/download/PrimeCutPro-Setup.exe), for computers without internet

**Try without installing:** [primecutpro.app/demo](https://primecutpro.app/demo) is the same editor in the
browser (best on a computer, with Chrome or Edge). You edit videos from your own computer, which are not uploaded anywhere,
and you use the templates and the pieces. Export records the video while it plays, as MP4 or WebM and at the size of the viewer.
What only the application does: save projects, export at 1080p or 4K fast, automatic subtitles, voice, sounds and
the AI agent.

**Update:** it updates itself, and your projects, sounds and settings are kept. In **Settings → General**
(**«Configuración → General»**) there are «Update by itself» («Actualizar sola»), «Check now» («Buscar ahora») and
«Save report» («Guardar informe»), to send from Support.

## Requirements

| | Minimum | Recommended |
|---|---|---|
| System | **64-bit** Windows 10 or 11 | Windows 11 |
| Graphics | With WebGL 2 (any Intel, AMD or NVIDIA with up-to-date drivers) | Dedicated graphics card for 4K and many layers |
| Memory | 8 GB of RAM | 16 GB for 4K, multicam or many layers |
| Disk | About 500 MB installed, FFmpeg included, and up to 2 GB of preview cache | SSD |
| Components | WebView2 (comes with Windows 11 and with Edge on Windows 10). FFmpeg, included in the installer | — |
| Internet | Not needed to edit or export. Only for the catalog fonts and the maps the first time, to download the subtitle model and to notify of new versions | — |
| AI (optional) | Node.js 24: the app sets it up by itself the first time it is needed (92 MB). An AI program (Claude Code, Codex, Gemini CLI, Cursor, VS Code, OpenCode…) or a provider key for the «Agent» («Agente») screen | — |

**Mac and Linux (in beta):** the same application in its own window. Mac for Apple Silicon and Intel, with FFmpeg
included; the first time, macOS asks for permission in System Settings → Privacy & Security. Linux as `.AppImage` and
`.deb` (x64 and ARM64), with the system's FFmpeg and zenity. They are built on GitHub (Actions → «Versión para Mac» /
«Versión para Linux»); how they are made and what they still lack, in [mac/README.en.md](mac/README.en.md). In the browser there is also a
[demo](https://primecutpro.app/demo) with the editor.

## Contents

| Getting started | Create | Sound and output | For development |
|---|---|---|---|
| [Download](#descargar) · [Requirements](#requisitos) | | | [Skill and MCP](#usarlo-con-una-ia-skill-mcp-y-consola) |
| [Open](#abrir) | [Text and subtitles](#texto-y-subtítulos) | [Audio](#audio) | [Agents and console](#agentes-y-consola) |
| [Home and projects](#inicio-y-proyectos) | [Templates](#plantillas) | [Graphics and sounds](#gráficos-y-sonidos) | [How it is built](#cómo-está-hecho) |
| [Saving](#guardado) | [Build from scratch](#construir-desde-cero) | [Export](#exportar) | [Tests](#pruebas) |
| [Settings and help](#ajustes-y-ayuda) | [Animate without keyframes](#animar-sin-keyframes) | [Limits](#límites) | [Rights](#derechos-y-privacidad) |

The what and the why of the product are in the [PRD](PRD.en.md).

## Open

**To build from the code:** what is under [Requirements](#requisitos), [FFmpeg](https://ffmpeg.org) installed, the
.NET 10 SDK and Node.js 24. For VST plugins, also the Visual Studio C++ build tools (without them everything else works
the same).

**From the code** (builds what has changed and opens the application):

```powershell
.\run.cmd
```

**Double-click executable:** `app\Prime Cut Pro.exe`. To generate it:

```powershell
.\publicar.cmd
```

**Installed:** see [Download](#descargar). Each installer brings the help, the agents, AI control and the
sounds for the templates. Node downloads by itself the first time an AI or a video with code needs it.

### Installer

```powershell
.\instalador.cmd
```

It needs [Inno Setup](https://jrsoftware.org/isdl.php) 6.7 or later (`winget install JRSoftware.InnoSetup`) and FFmpeg on
the computer. It creates `dist\PrimeCutPro-Setup.exe`, which includes FFmpeg for computers with nothing installed; there is
a single installer. FFmpeg is GPL: for your own use there is nothing to do; if you distribute the installer, you have to
comply with its license.

It is a wizard in Spanish or English, following Windows: welcome, folder, progress and finish. It installs for the current
user (no administrator permissions), creates the Start menu shortcut and, if left ticked, the desktop one, and is removed
from Windows *Apps*. To update, you run the new installer over the old one; if something fails halfway, the version you had
stays. With another folder, the usual one (`%LOCALAPPDATA%\Programs\Prime Cut Pro`) becomes a link to it, so AIs already
connected keep finding it. With no questions: `PrimeCutPro-Setup.exe /VERYSILENT /DIR="folder"`.

It is defined in `instalador/instalador.iss` and `instalador/codigo.iss`, and `tests/instalador.ps1` tests it without
touching the copy you have installed.

**Publishing a version:** bump the version in `src/PrimeCut.App/PrimeCut.App.csproj` and `ui/package.json`, add the
dated entry in `web/lib/novedades.ts`, rebuild the web demo (`npm --prefix ui run build:demo`, which
leaves it in `web/public/demo`) and create the release with the installer. The website serves `/version.json` from that
entry and the installed application notifies on opening.

## Home and projects

When you open it, the home screen appears: **New video** («Video nuevo», with a name), your last video to continue, the templates
and the list with thumbnails, sorted by date or name. The three dots on each card open, rename, duplicate,
delete (it goes to the trash; the files you used are not touched) or add it to a project in your spaces. Each video is a
`.primecut` file in `Documentos\Prime Cut Pro`. At the top:
**Open file** («Abrir archivo», a `.primecut` from anywhere) and **Settings** («Ajustes»).

The name of the open video is shown above the viewer.

**Video settings** («Configuración del video»; the gear, next to Home («Inicio»)): name, format, **resolution** (720p to 4K),
**frames per second** (24 to 60), **your logo on all branded pieces**, gather into a folder and save a
copy. Resolution and frames are saved with the project and applied when exporting with re-encoding.

Previews and waveforms are saved in `%LOCALAPPDATA%\Prime Cut Pro\Cache`, so when you reopen a project
they are not prepared again. It takes up at most about 2 GB (only the oldest is deleted) and can be deleted without losing anything.

### Spaces, projects and clients

**Spaces** («Espacios»), on the home screen and at the top left of the editor, organizes your videos:

- **Space:** who sees it. **My space** («Mi espacio») is private and works without an account; team spaces are shared.
- **Project:** a client, a campaign or whatever you prefer.
- **Folder:** splits the project’s videos: reels, ads…
- **Video:** opens in the editor with one click and holds its state, client, contact, owner, date and notes.

You see the videos as thumbnails or in columns by state, and you change the states as you like. **Changes** («Cambios») says
who did what.

To work with other people you sign in with Google, in your usual browser:

- **Team space:** invite once and everyone sees its projects and videos. Each person can edit or only look.
- **Shared project:** it is saved in the Google Drive of whoever shares it. One person edits at a time, changes upload by
  themselves and, if two clash, both versions are kept.
- **For your client:** the video is sent as a link; they watch it, comment on it and approve it in their browser.

The app only sees the Drive files it creates or that you choose, and there is no server in between.

## Saving

It is chosen in **Settings → Saving** (**«Configuración → Guardado»**):

| Mode | What happens |
|---|---|
| **Automatic** («Solo», the default) | Every change is saved while you edit. `Ctrl+S` makes a `.primecut` copy |
| **Ask me** («Preguntarme») | When closing, going home, opening another one or creating a new one, it asks **Save / Don't save / Cancel** («Guardar / No guardar / Cancelar»). `Ctrl+S` saves and a dot next to the name shows there are changes |

When asking, if the application closes abruptly, on reopening the project you are offered to **recover the changes**. A
new project you do not want to save goes to the trash.

### Your mascot

The agent has a face, and you choose it: click **Agent → Customize agent**. There are 98 ready-made mascots (kitty, flame,
unicorn, little angel, DJ…) and you can mix your own from 48 shapes, 14 colors and 69 outfits. Ears, wings and hats float
freely: run the mouse over them or click. On export it jumps into the island and, if the video takes a while, it goes for a
walk around the window. Give it a name and, when you come back to a video, it comes out to say hello. If you prefer no mascot, turn off **Show mascot** right there or in *Settings → Appearance*.

### The header island

In the exact centre of the header a plain black pill appears, only while something is going on: exporting, background
removal, smooth slow motion, running the sound through a plugin or opening a project. It is always as tall as the
toolbar icons and only its width changes, with a smooth, bounce-free motion: each task is an icon with its progress ring
(the first one with its name and figure). When it appears it **swallows the toolbar icons** (the file buttons and the
modules head for the centre, shrinking, the nearest first) and, when it withdraws, **releases them with a bounce**. It
widens for a moment when each task starts; one tap shows all of them, with their progress and time left, and **Cancel**
stops an export, all in a single row. When it finishes it says the result (or «Done»).
While you record a voiceover, a red dot. **Every notice appears in it too** (results, errors and those with a button,
such as «Show in folder»), with its full text: there are no notices anywhere else. With nothing going on, the modules sit in two equal halves on either side (if their names do not fit, they keep
just the icon). On the home screen, on the agent screen, with a
dialog open or in a narrow window, the island floats at the top. With «reduce motion» on in the
system, no animation.

## Settings and help

The gear next to Home, or **Settings** («Configuración») on the home screen:

| Section | What it has |
|---|---|
| General | Language (the system’s, Spanish or English), open on the home screen or on the last project, open the project and sound folders, reset |
| Appearance («Apariencia») | Dark, light or system theme; interface size (75, 85 or 100 %) |
| Saving («Guardado») | Automatic or asking |
| Editing («Edición») | Magnet, snapping to cuts, pieces with sound, pieces with in and out, duration of new photos and texts |
| Export («Exportación») | Usual preset and folder |
| Shortcuts («Atajos») | Each key is changed by pressing it |
| Help («Ayuda») | Step-by-step guides by category, with tips and search |

## How to use it

1. **Import** (`Ctrl+O` or drag). Videos and photos go onto the main track, in order.
2. **Cut:** `S` splits, `Q` and `W` trim up to the cursor, `Delete` deletes and closes the gap.
3. **Put on a track:** choose a video in the library and press `C`, use the **Track** button («Pista») or drag it to a track above the main one.
   The image covers the main one; the voice of the main one keeps playing.
4. **Music and effects:** in **Audio**, *Add music or sound* («Añadir música o sonido»), or drag an audio file to the tracks below.
5. **Tracks:** drag a clip up or down to move it to another track; dragging it to the free track creates a new one.
6. **Track magnet** («Imán de pista», `P`): on, deleting closes the gap; off, empty space remains (black and
   silent) and you can place the clips wherever you want. When you turn it on the gaps are closed. `Delete` on a gap
   closes it.
7. **Snap** («Ajuste», `N`) sticks what you drag to the cuts. **Blade** («Cuchilla», `B`), selection (`A`), separate audio (`D`),
   capture frame (`G`).
8. **Remove silences:** `X`.
   **Choose the best take** («Elegir la mejor toma», *Audio → Actions*): put several takes in a row; it finds the repeated
   sentences, proposes the best of each and, if you paste your script, orders them. **Cut by the text** (same menu): cross out words and they disappear.
   **Short clips** («Clips», *Media → Clips*): takes the best moments of a long video, vertical and with captions, each in
   its own tab. **Video to the beat** («Ritmo», *Media → Rhythm*): your videos and photos change shot on the beats of a song.
9. **Export:** `Ctrl+E`.

### Image

- **Project format:** the drop-down in the corner of the viewer: original, 16:9, 9:16, 1:1 or 4:5. The viewer and the
  export use that shape.
- **Framing** («Encuadre», right panel): fit or fill, zoom, position, rotation, crop and buttons to make it small
  in a corner. With a clip selected you can also **drag it on the viewer** and zoom in with the wheel.
- **Picture in picture:** put a video, photo or logo on a track above and make it small. PNGs keep their
  transparency.
- **Photos:** they come in at 5 s and are lengthened by dragging their edge.
- **Speed:** from 0.25× to 4×. **Freeze** («Congelar») inserts 2 s with the frame at the cursor; **Reverse** («Invertir») creates a video played backwards
  (it takes a little while). What is created this way is saved in `Documentos\Prime Cut Pro\Generados`.
- **Light copies (proxies):** videos over 1080p are copied at a small size in the background for smooth editing; the bolt button turns it on or off per file, and *Settings → Editing* sets the rule (over 1080p, always or never). Export uses the original.
- **Smooth slow motion:** with speed below 1×, **Smooth** («Suavizar») creates the missing frames following the motion (slow) and **Blend** («Fundir») mixes each frame with the next (fast). **Remove smoothing** («Quitar fluidez») goes back to the original.
- **Shadow and outline** (*More → Shadow and outline*): shadow, glow and outline on videos and photos, following their silhouette: the
  person without a background, a PNG or what the mask shows.
- **3D models** (*Media → 3D* or by dragging them): `.glb`, `.gltf`, `.obj` and `.stl`, with their turn, light, reflections and finish. They are
  saved inside the project; animations inside the model are not played.
- **Puppet** («Marioneta»): **Add points** («Poner puntos») pins points on an image or layer; moving one bends it and the others hold.

If a video in the project is no longer where it was and you do not point to it when opening, its clips are kept in red; press
**Locate** («Localizar») in the library.

### Text and subtitles

- **Text** (`Ctrl+T`): title, label or subtitle; you type it and adjust it in the panel, and drag it on the viewer.
- **Subtitles:** import and save `.srt`, or **have them written automatically** from the voice. The latter requires downloading the voice model
  once (148 MB, it stays in `%LOCALAPPDATA%\Prime Cut Pro\Models`); after that it works without internet.
  On a modest computer it takes about as long as the video lasts. Always check the result, especially with noise or background
  music. **Translate to** turns them into another language with the AI you have in *Agents*, keeping the style and the timing.

### Editing

- **Macros** (the button at the top left): record what you do on a clip (`Ctrl+Shift+M`) and repeat it on others with one
  touch; `Alt+1` to `Alt+9` use yours. Eight come ready: soft entrances, camera moving in, cinema look, slow
  motion… Each one is undone with a single `Ctrl+Z`.
- **Undo in one clip** (`Ctrl+Alt+Z` or right-click): takes back the last thing that changed in it without touching the rest.
- **Preview before adding:** the brackets button in the library; `I` and `O` mark the part that gets added.
- **Replace** (`R`): puts the chosen file from the library where the selected clip was.
- **Slip tool** (`T`): drag a cut to move it, or the center of a clip to change which part is shown.
- **Markers** (`Ctrl+M`; double-click to rename) and **groups** (`Ctrl+G`, `Ctrl+Shift+G`).
- **Multicam:** choose a clip and, in the library, the other camera or the recorder; press **Sync** («Sincronizar»). They are aligned
  by sound. With two or more cameras, the `1`, `2`… keys choose which one is shown from the cursor.

### Color

In the right panel: exposure, contrast, saturation, temperature, tint, hue, four wheels and **curves** (overall, red, green and blue). Under the viewer: RGB parade, histogram or vectorscope. **HDR** videos are seen and edited in normal color; with **Keep HDR** («Conservar HDR») the file comes out in HDR (see Export).

### Audio

- **Fades:** choose a clip and adjust *Fade in* and *Fade out* («Fundido de entrada», «de salida») in the right panel.
- **Lower the music under the voice:** an audio-only piece longer than 15 s has it turned on. While someone speaks it drops to
  25 % (adjustable) and then comes back. The white line over the track shows the volume that will play. It detects the voice by
  volume: a loud noise on another track also lowers it.
- **Volume points:** `Alt`+click on the waveform; they are dragged and removed with a double-click.
- **Voice, equalizer and compressor:** change the voice (deep, high, squirrel, monster, robot, telephone, radio, echo,
  room), adjust bass, mids and treble, and compress. You press **Apply** («Aplicar») and a copy is created.
- **VST3 plugins** (Windows): under *Sound → VST* you chain up to eight installed effects, using their sliders or the
  plugin's own window. Each one runs in a separate program (if it fails, the editor keeps going) and the original is kept.
  64-bit VST3 effects only: no instruments and no VST2.
- **Clean up a voice** in *Voice & EQ*: *De-ess* (lowers the “s” sounds), *Noise gate* (silences the hiss between
  sentences), *Cut rumble* (wind, table knocks) and *More volume without clipping* (up to 12 dB with a limiter). They are
  applied together with the equalizer and compressor, in the same copy.
- **Mixer** (button on the timeline bar): one row per track with a level meter, mute, **solo** (only the tracks marked
  “S” play), the volume of the whole track (0 to 200 %), **balance** from left to right and **bass and treble** (±12 dB).
  At the bottom, the **Master**: the volume of the whole project (above 100 % a limiter holds back the peaks), and
  “Reset” puts everything back. Each clip also has its own *Balance* in *Sound*. What you set in the mixer adds to the
  clip’s and comes out the same in the export.
- **Animated balance** (*Sound → Balance point*): add two or more points and the sound moves from one side to the other.
- **Loudness on export** (*Export → Loudness*): brings all the sound to -14 LUFS (YouTube, Instagram, TikTok), -16
  (podcast, Apple) or -23 (television), with a limiter that prevents clipping. Not available in “Instant” export.
- **5.1 sound** (*Export → Channels*): in the mixer each track plays in front, in the center, behind, all around or through the subwoofer.
- **Paste attributes** (right click → *Paste look* / *Paste volume and sound*): copy a clip and pass its color, effects,
  blending and motion (or its volume, fades and balance) to the ones you choose. **Sound crossfade**: with two sounds on
  connected tracks that overlap, the one that ends fades out and the one that starts fades in over the whole overlap.
- **Video scene changes** (*Audio → Mark rhythm* menu): puts a “Escena N” marker on every cut of a video, to trim or
  align to them. In *Voice & EQ*, **Remove the voice** and **Boost the voice** (approximate): they work on the stereo
  center, so they also remove whatever else sits in the center and do nothing on a mono sound; they are not an
  AI separation of voice and music.
- **Sync by sound** clips already on the timeline (a video with its recorder, several cameras, or one camera with
  several recorders): choose one and, with `Ctrl`, the others; the one on the main track stays put and the ones on the
  upper tracks move until they play at once (button in the right panel or right click). An audio replaces the camera’s
  sound; one that does not match is not moved.
- **Match volume** of the selected clips, **reduce noise** (creates a clean copy) and **voiceover** with the
  **Voice** button («Voz»). The meter is next to the viewer.

### Copy and tracks

- `Ctrl+C`, `Ctrl+X`, `Ctrl+V` and `Ctrl+D` work on any track. What comes from the main track is pasted at the nearest cut;
  the tracks above and the music, at the cursor, on a free track.
- Next to each track's name: **mute** (sound only; the image is still shown) and **lock** (what it holds cannot be
  changed or moved). The state is saved with the project.

The borders between library, viewer, inspector and timeline are dragged to resize them (double-click: original).

All shortcuts are shown and changed in **Settings → Shortcuts** (**«Configuración → Atajos»**).

`Ctrl+N` new project · `Ctrl+Shift+H` home · `Ctrl+S` save (or a copy, if it already saves itself) ·
`Ctrl+Shift+O` opens a `.primecut` file.

## Add: the top bar

Next to *Save* («Guardar») are **Media, Audio, Text, Transitions, Effects** and **LUTs** («Medios, Audio, Texto, Transiciones, Efectos» and «LUTs»); each one changes the panel on the
left. The thumbnails show how each thing looks.

- **Transitions** («Transiciones»; zoom, whip, spins, flashes, shapes, the classics and the «More» («Más») ones): they go on the selected cut or the one nearest the cursor, without changing the duration of the video.
  The duration is adjusted from 0.2 to 3 s, they can be put on all cuts, and they show on the timeline. If the video has no
  spare material on one side of the cut, that frame freezes. The sound still cuts in place: to
  smooth it there are the audio fades.
- **Effects** («Efectos»): 61 **moving** ones, looping (shake, beat zoom, glitch, VHS, flash, lights, disco, waves,
  snow, rain, confetti, old film…), and 18 static ones. They can be combined and each has its own intensity. There is only one
  way to apply them: dropped **on an element** it affects only that one; dropped in a **free gap** above it creates an
  **adjustment layer** that affects everything below it for as long as it lasts. With a click it goes to the selection; with nothing selected, as a
  layer.
- **Animated buttons** (*Graphics*, «Gráficos»): 15 designs (halo, aurora, neon, rainbow, nebula, bar that opens, with click,
  download, switch, round…) with text, colors, icon or none, its side and its motion.
- **Light gradients:** 17, as a material and as a background, still or moving.
- **Orbs:** five spheres (silver, veined, matte, light and fan) as a material.
- **Materials that follow the shape:** gradients and orbs wrap each letter and each figure, as if inflated.
- **Dragging materials:** onto a text or a shape in the viewer or on the timeline; in a gap they create the layer.
- **From templates:** the backgrounds, interface parts, texts, finishes and motions of each template, separately.
- **Particle emitter** (*Motion*): sparks, fountain, snow, bubbles or orbits, with adjustable amount and colors.
- **Letter swarm** (*Text effects*, «Efectos de texto»): particles that form a text, undo it or spin around.
- **Light and glass** (*Graphics*): labels, buttons, search bars, cards, player and liquid glass controls, with
  their backgrounds. The glass ones can also be set to *Blurred* («Desenfocados»), with no border or highlights.
- **Materials** for texts and shapes (*Style* tab, «Estilo»): **metal** (chrome, silver, gold, rose gold, copper, graphite, with
  brushing and grain), **gradients**, **glass**, **liquid glass**, which bends what is underneath, **iridescent**, **blurred**,
  **light border** and **color blobs**. With relief, reflections, light direction and motion, all animatable. When exporting over a video, liquid glass is left as a blur only.
- **Glow** and **Brightness** («Brillo»; *Fixed light*, «Luz fija»): static and adjustable, on videos, photos, texts, shapes and pieces. The glow of a
  video has intensity, size and color.
- **Effect settings** (right panel, *Applied effects*, «Efectos puestos»): intensity and, on the animated ones, **speed**, how much
  each thing it does weighs (zoom, cuts, waves, grain, vignette…) and the color of the light ones. The arrow resets it to how it came.
  As in After Effects, you press **Add effect** right there (with search and groups), turn each one off with its eye
  without losing its settings, and reorder them with the arrows. The **Pro · …** effects (48: blurs, distortions,
  glitch, color, light, particles, transitions with a “Completion” and perspective) come with their own named controls —length and direction, segments, center,
  speed…— and are drawn the same in the preview and on export.
- **LUTs** (164): cinema, travel, nature, portrait, city and night, analog, fashion, tones and black and white, with
  intensity.
- **Text:** 794 styles and, in *Animations* («Animaciones»), **1,620** in, out and path: 91 effects (fade, blur, slide,
  bounce, scale, spin, flip, tilt, peek, drop, path, decode, chaos), each by letter, word, line or whole and
  in several orders. Plus 11 looping ones. In the right panel everything is customized (line spacing, letter spacing,
  outline, glow, box) and it can be **saved as your own style**. In *Font* («Letra») are the application's fonts and all
  those installed in Windows, with search; a project opened on another computer without that font uses Segoe UI.

Texts, transitions, effects and LUTs are **dragged to the timeline** from their panel (or applied with a click). An
animation dropped on a text is applied to that one.

**Blend** («Fusión»; right panel, for texts, photos and videos): 25 modes (multiply, screen, overlay, soft light,
difference…) and opacity. What is underneath shows, so it makes sense on the tracks above the main one.

What you see is what gets exported, but with transitions, effects or text it has to re-encode.

## Video effects

Everything in the right panel, **Settings** tab («Ajustes»); what you see is what gets exported.

- **Keyframes** (*Animate* tab, «Animar»): mark position, scale, rotation and opacity at an instant, move and change
  whatever you want. The yellow diamonds on the timeline are the keys. Between two keys you can draw the **curve**
  with two handles.
- **Any property with its curve** (*Animate* tab → *Properties*, «Animar → Propiedades»): offset, scale, stretch in width
  and height, rotation, opacity, anchor point and skew; width, height, corners, border and rotation of shapes;
  size, spacing and line spacing of texts. Each one with its keys and its curve.
- **Curved paths** between keys, with handles on the viewer, turning toward where it is going and **motion
  blur**. The paths made, the templates and what the AI moves already have it set.
- **True 3D:** each layer has **depth (Z axis)**, tilt and rotation in 3D (*Animate → Properties → 3D*,
  with keys and curves). It works the same in the viewer and when exporting.
- **Cameras** (own module in the top bar, with cards that are dragged to the timeline or added with a click, as
  in After Effects): **one node** (you place it and tell it where it looks) and **two nodes** (always looks at a point of
  interest); **lenses** from 24 to 135 mm that really change the perspective; **ready-made moves** with editable keyframes
  (dolly, tracking, orbit, crane, vertigo, handheld, rack focus, pan); and **depth of field**
  (portrait, soft background, macro, all sharp). Each camera is turned on and off (the eye on the timeline or «Active
  camera» («Cámara activa») in the inspector); at each moment, the active one on the highest track rules, marked in green. The agents
  have the same (`primecut_catalogo` with `que: "camaras"`).
- **Camera views** (playback bar): look at the scene through the active camera or from the front, back, sides, top, bottom or rotating with the mouse, with a diagram of the 3D layers and of the camera. It only changes how you see it.
- **3D and volume** (*Effects*): rotate, tilt, swing and flip the frame with perspective, **cylinder**,
  **sphere**, radial ripple, bend and waving flag; on an adjustment layer, they move the whole scene.
- **My effects** («Mis efectos»): with several effects applied and adjusted, *Save as my effect* («Guardar como efecto mío») combines them into one (with their zones,
  weights, colors and speed) that is applied at once on any layer; it appears in the *Effects* panel.
- **More for the agents** (MCP and console): `revisar` (project problems with their fix), `fidelidad` (SSIM and PSNR against
  a reference video), `versiones` (copy before each change; list, compare and restore), `traer` (download a photo,
  logo, video, sound or font from its address), `marca` (colors, font and logo saved once), `estimar` (how long
  exporting will take) and `lote` (export several projects in a row).
- **Versions from a table** (agents and console, `variantes`): one video per row of a `.csv`, changing the
  texts and colors of the layers by their name.
- **Camera** («Cámara»; *Effects*): fisheye, sunken, bulging, swirl, zoom, spin and motion blurs, chromatic aberration,
  action camera and impact zoom.
- **Zone blurs:** linear, radial or strip, invertible, with center, angle, softness and fade
  (blurred edges or center, miniature, fading vignettes…). They combine with any other effect.
- **Let an AI use the application** (*Settings → Agents*, «Configuración → Agentes», on by default): Claude Code, Codex, Gemini and others work
  on the open project, see the window, click and drag. The buttons in that section set up Node
  (verified download) and connect each program. See [`agent/README.md`](agent/README.en.md).
- **Materials module** («Materiales»): all in one place; one click dresses the selected text or shape, or creates one.
- **Animations module** («Animaciones»): paths for any layer, clip and text animations, letter by letter and of shapes.
- **Text animators** (as in After Effects): any change (move, rotate, stretch, space, tint the fill or the outline, blur…) distributed by letters, words, lines or the whole block, with a selector, tied to the in or the out, or non-stop; all its numbers with keyframes. The in, the out and the loop of a text are chosen in «Animate» («Animar») and can be turned into numbers to edit them. Shapes and pieces also come in, go out and repeat, as a whole.
- **Pen** (shapes): points and handles on the viewer, and figures that transform into others. Deformers for
  shake, teeth, twist, bulge and round.
- **Animated mask** on texts, shapes and pieces, and **animated strength** on the effects that move.
- **True glass** on shapes and text boxes: they blur what is behind them.
- **Trim paths and repeater** (shapes): the stroke draws itself or spins; copies in a row, fan or spiral.
- **Link layers** (*More* tab, «Más»): **Follow** another layer («Seguir a»; it moves, grows and rotates with it) and **Clip with** («Recortar con») a
  shape or a text, inside or outside.
- **Remove background** (right-click the clip → *Remove background…*), with **Put behind** to choose the photo or video
  shown as the background. **Person:** separates a person from the background **without a green screen, without internet and without a GPU**, with
  hair, hands and thin fabrics with soft transparency that is stable from one frame to the next (MODNet model,
  Apache-2.0, on the CPU with onnxruntime; see `docs/QUITAR-FONDO.md`). It is analyzed once (in the background; a few
  minutes on a 40 s video) and the background can be removed and put back instantly, the edge adjusted (shrink or
  expand, soften, feather, remove color halo) and exported just as it looks. And the showiest part: a layer of
  text, shape, piece, photo or video can go **«Behind» the person** (*More → Information*, «Más → Información»): the text passes behind
  them, also with several layers and with the motion and keys of the video. The agents do it with
  `primecut_quitar_fondo` and `"detras": true` in `primecut_capas`.
- **Chroma key** (in the same card): removes the green or blue background; the color is detected by itself and you adjust tolerance, edge and spill.
- **Mask:** circle, rectangle, half, strip, star, heart, **text** (the image inside the letters) or
  **freehand** (points drawn on the viewer), with rotation, feathering and invert. Up to eight at a time, which add, subtract
  or keep what they share.
- **Corners:** drag the four points on the viewer to stick an image onto a screen or a sign.
- **Stabilize and shutter:** makes a copy of the video; you can go back to the original. It takes as long as the duration.
- **Tracking** («Seguimiento»; *Animate* tab of a text, sticker or image): put the box on something in the video and it follows it.
  It works best if the chosen thing has its own detail and is not covered.
- **Covering a face or an area** (*More → Cover face or area*): blurs or pixelates what you mark with the box, and **Follow**
  takes it along with whatever moves. A **mask** on a video can follow what is inside it the same way. It recognizes no one.
- **Pinning to a surface** (*More → Corners → Follow the surface*): a picture or video on a track above stays stuck to a moving
  screen or sign, with its turn and perspective.
- **Noise, flicker and lens:** cleans the grain, removes light flicker and straightens the curve of a GoPro or a drone, in a
  copy of the video. **360 video:** choose where to look, or “Tiny planet”.
- **Several timelines** in one project, with tabs (the open one is exported), and **pre-render** for a section that stutters
  (the bolt on the timeline bar).
- **Auto reframe:** converts to 9:16 moving the framing toward where there is motion, skin and detail. It does not recognize
  faces: it is worth checking the result and touching up the keys.
- **Compound clip:** choose several clips and, with a right-click, **Create compound clip** («Crear clip compuesto»). It moves, scales, rotates,
  crops and animates as one. With a **double-click** (or *Edit inside*, «Editar dentro») what is inside opens as a normal timeline and
  with **Back** («Volver») you return with the changes applied. **See with the outside** («Ver con lo de fuera») shows how it looks in the video, and exporting
  from inside outputs the entire project. It does not support speed change, chroma key, mask or the animations on the
  list.
- **Templates** («Plantillas»): in the module of the same name, the first three (vertical launch, your app with buttons and product with offer)
  come in layers, ready to put in your own texts, photos and colors.

## Animate without keyframes

The **Animate** tab («Animar») of the right panel adds motion to a video, photo, logo or text: **In** («Entrada»),
**Out** («Salida») or **While it lasts** («Mientras dura»). There are 37 ins and outs (zoom, slide, spin, shape, strip, effect) and 26 for while it lasts
(Ken Burns, sway, rhythm, spin). Then you adjust the **intensity** and the **duration** with sliders, choose the
**behavior** (linear, smooth, accelerate, brake, bounce, smooth in and out, ease, elastic, overshoot, stepped) and with
**Position** («Posición») you scrub through to see how it looks. **Effect layers** can also be animated: with *Strip* («Franja») everything below
opens from a line (or, on the way out, closes).

To make an in or an out go **with the sound**: play and press `Ctrl+M` on each beat, choose the clip or the
layer and press **Hits on the markers** («Golpes en las marcas»). It advances one step at each. If you then move the layer, you have to press it again.

## Templates

In the top bar, **Templates** («Plantillas»; and on the home screen): cards that you see in motion when you hover over them.
When you open one, **all its pieces end up on the timeline** so you can change texts, colors and duration. If what you have
open already has something in it, a new project is created; nothing is overwritten.

- **Make it feel premium (in layers)** (16:9, 13 s, [card](docs/recetas/premium.md)): the ad for a code
  editor with agents: a cube that bursts, a window that writes code, a modes menu and a brand close. It recreates only the
  screen of the video, with a generic brand.
- **Focus (in layers)** (16:9, 12 s, [card](docs/recetas/focus.md)): the ad for an app for
  concentrating, with a chart in perspective, counting meters, a padlock and a button; it uses guides (layers that follow
  another) and curves per segment. It recreates only the screen of the video, not the room.
- **Your sound (in layers)** (4:5, 12 s, [card](docs/recetas/music.md)): the ad for a music app, 62
  layers of shapes, texts and sample photos, with its original audio. The portrait does not come out of its frame as in the
  reference: in this recipe the person is not cut out from the background (the application can now do it with «Remove background» («Quitar fondo»)).
- **Premium sounds (in layers)** (vertical, 11 s): a sound effects ad made only with shapes and texts, 31
  named layers with keyframes, and a separate sound on each effect. Its card, layer by layer, is in
  [docs/recetas/sfx.md](docs/recetas/sfx.md). It uses the sounds from «Premium naranja» if you have them.
- **Green sounds** (13 s, [card](docs/recetas/sfx-verde.md)) and **Sound library** (10 s,
  [card](docs/recetas/sfx-noche.md)), also in layers: a title that types itself, blurred halos and cards that
  run. They use «Premium verde» and «SFX nocturno».
- **Listening together** (12 s, 8 pieces) and **Showcase** (19 s, 7): two more reference videos, widescreen and with generic
  brands. The first one comes from a recording of a monitor, so it goes without the room.
- **Promo: bring your ideas to life** (2:44): the script in thirteen moments, on white, with scenes from the other projects, the real interface, the animated logo and the
  closing «For Windows and Mac» (the Mac version is in beta: change that text if you would rather name only Windows). It uses the
  song with a repeated section and comes with effects in separate layers, which you can delete.
- **One single desktop** (18 s, 9 pieces), **No running in circles** (10 s, 8), **Endless questions** (16 s, 12) and **Good
  morning** (12 s, 8): four recreated reference videos, widescreen and with generic brands. «One single desktop» comes
  from a 4:5 original with blurred margins: here the widescreen frame is used.
- **Prime Cut Pro promo (full song)** (118 s): the scenes from the 84 s promo plus animate, color, formats and
  sound, and two-second bursts where the song speeds up. It uses the whole song, without cuts.
- **Postcards from Switzerland** (14 s, 3 pieces): columns, three bar hits, a title that decodes and a strip that opens
  over cuts on the beat, with sample photos or your own. The cut-out silhouette from the original is not there.
- **Prime Cut Pro promo** (widescreen, 84 s, 11 scenes): the application's ad, assembled to the rhythm of a
  120-beats-per-minute track (each scene starts on a bar). The music is whatever is in
  `Audio original\Promo Prime Cut Pro.mp3` (its first 78 s and its last bar and a half are used); it does not come with the
  program. The interface you see is photos of the real application (`ui/public/promo/app`) and what moves
  inside is drawn with the editor's pieces, transitions, effects and LUTs. Texts and figures are changed in the
  right panel. When the interface changes, `bash tools/capturas-promo.sh` redoes the photos.
- **Create your app** (36 s, 11 pieces), **Pro Flow** (12 s, 7), **From idea to app** (30 s, 13) and **Smart
  tray** (44 s, 16): four recreated reference videos, widescreen and with generic brands.
- **Agent architect** (widescreen, 67 s, 22 pieces), **Voice engine** (vertical, 54 s, 14 pieces) and **Voice agents**
  (vertical, 1 min, 26 pieces): three recreated reference videos.
- **Assistant** (vertical, 35 s), **App ad** (horizontal, 23 s) and **Words on the beat** (vertical).
- **Postcards with my photos**: 13 and a half seconds with an opening shot, columns that come in one at a time, bars
  that close, a title that decodes and cuts on the beat, with the videos and photos from your library.
- **My way** («A mi manera») and **Save this edit** («Guardar este montaje»; your own base projects).

The sample brands, texts and stamps are generic («Tu Marca») and the people's names are made up: put in your own.

**Sample photos:** a piece without its own photos shows the ones in `ui/public/muestras` (made with AI, from
`biblioteca-mocks`): products, places, people and faces for the avatars. With your photos, yours take priority.

**Template audio:** the ones that recreate a video play with their audio, which is in `audios-plantillas`. When
building from the code, the application copies the missing ones to `Documentos\Prime Cut Pro\Sonidos\Audio original`.
Most of it belongs to whoever made each video. Since 12/1/2026 it comes in the installer, together with `audios/` (your effects) and `sonidos-plantillas/` (the 54 sounds and music tracks the templates use): on first launch the missing ones are copied to `Sonidos`. Distributing them is up to whoever holds the rights.
«Asistente», «Anuncio de app» and «Palabras al ritmo» use music generated with ElevenLabs, which is not in the
repository: without it they sound with only the fallback effects.

## Build from scratch

- **Shapes** with a solid fill, angled gradient, radial, **sphere**, moving **marble** or **glass**; soft
  shadow, corners, border, stripes and glow.
- **Free line** and **Free shape** («Línea libre» and «Figura libre»): points are placed and dragged on the right, straight or curved; with the
  *Draws itself* («Se dibuja») motion the line advances along its path.
- Texts, icons, photos, backgrounds and **keyframes** (position, scale, rotation, opacity) that go from one to the next:
  smooth, constant, brake, slow start, overshoot, spring or bounce.
- **Save as element** (top right, with the layers selected): it ends up in *Graphics → My elements* («Gráficos → Mis elementos») and can
  be saved to a file to move it to another computer.
- **Animated HTML** (*Elements*): HTML, CSS and JavaScript inside the video, frame by frame and with
  the catalog fonts: `@keyframes`, transitions, GSAP, anime.js or canvases. Scripts run isolated and on the video's
  clock, so it looks and exports the same on any computer.
- **Video written in code**, with Prime Cut Pro's own system (no Remotion). A `.mjs` file sets the format, length and
  layers, and `node agent/cli.ts codigo intro.mjs` turns it into an editable project. With `--tabla` you get one video
  per row. With `--vigilar` it is rebuilt and shown in the window every time you save. You can also write it inside
  the app, in the **Code** module: “View” (Ctrl+Enter) builds it and shows it in the viewer. Guide:
  [codigo](agent/skills/primecut-en/codigo.md).

### Parts of a ready-made piece

With a piece selected, **Piece parts → See the parts** («Partes de la pieza → Ver las partes»; on the right) lists what it is made of, with thumbnails:

- each part can be **hidden** or **changed in color**; the texts the piece carries inside are **rewritten**;
- **Pull out to its own layer** («Sacar a su capa») puts it aside, and **Separate all into layers** («Separar todas en capas») puts one per track: each one is moved, resized,
  delayed, given keyframes or deleted without touching the others. The animation is still the
  piece's.

A part is what is painted from the same place: if a list has eight rows, all eight go together. The shape of a part
or the path of its animation cannot be changed (for that, hide it and draw your own). With a very separated piece,
exporting takes longer; and if you change its texts a lot, check the hidden parts.

From scratch you also cannot assemble by hand the transformations from one shape to another, particles or 3D things like the
globe.

## Editing with several clips

When you select two or more videos or photos, the *Video* tab offers:

- **Split screen** in columns, rows or grid, coming in at once or one at a time.
- **Cuts on the beat:** all last the same (for example 0.13 s).

## The right panel

At the top, the name of what is selected, how long it lasts and a three-dot menu (save as element or preset, duplicate,
delete). Below, the tabs that apply to it:

| Selected | Tabs |
|---|---|
| Piece or text | **Content** («Contenido»; texts, photos, logo) · **Style** («Estilo»; colors, font, size, position) · **Animate** («Animar»; in, out, sound, keys) · **More** («Más») |
| Shape | **Style** («Estilo») · **Animate** («Animar») · **More** («Más») |
| Video or photo | **Basic** («Básico»; position, remove background, speed, volume) · **Color** · **Audio** · **Animate** («Animar») · **More** («Más»; mask, stabilize, crop, curve) |

In **More → Information** («Más → Información») you can **name a layer**: that is the name the timeline shows.

**Added properties:** *Add property* («Añadir propiedad») is above **Style** («Estilo»; texts, shapes and pieces) and **Color**
(videos, photos and effect layers). Texts, shapes and pieces support **Glow, Shadow, Blur, Brightness,
Contrast, Saturation** and **Hue** («Resplandor, Sombra, Desenfoque, Brillo, Contraste, Saturación» and «Tono»); videos and photos, the last five (not glow or shadow).

**Animating them:** each property has *Animation* («Animación»; goes up or down at the start or at the end, or pulses) and, by hand, a **diamond**
next to each number that puts a key at the cursor. Keys show on the timeline as light blue diamonds, you jump
between them from the panel, and you choose how it goes from one to the next.

**Animating colors:** the color of the text or the shape, the second color, the accent color of a piece, the light color and the
shadow color. Each one with its diamond; between keys the color blends.

## Graphics and sounds

**Graphics** («Gráficos») (top bar): animated gradient **backgrounds** (blobs, rotating gradient, halo, aurora, light dots, grid, bubbles) with 12 palettes and their own colors and speed, and **elements** (typing box, glowing button, clicking cursor, card with list, name and title, counter, progress bar, bars, donut, highlighted text, pointer). A background goes underneath everything; with no video, a black base is created.

In **Audio** («Audio») every sound appears as a **green block**, sorted by **category** and with a **search box**. Each one can be **heard with ▶ before you add it**; add it with +, a double click, or by dragging it to the timeline.

- Your library: the MP3 files in `Documentos\Prime Cut Pro\Sonidos`, one folder per category. Whatever you leave there shows up.
- **SND** (snd.dev, Dentsu): 82 recorded interface sounds; free for commercial use too, but not to be redistributed as they are, so they live in your folder and are not inside the installer. Templates prefer them for the interface.
- **Add to my library…** («Añadir a mi biblioteca…») copies your audio files (for example, ones you download from Pixabay) to My sounds («Mis sonidos»).
- **Orange Premium** («Premium naranja»), **Green Premium** («Premium verde») and **Night SFX** («SFX nocturno»): effects split out of sound-effects videos without music. The names in Night SFX («SFX nocturno») are generic (the video did not include them). They belong to whoever made each video: check their rights before using them in anything commercial. They live in your folder and are not part of the program.

**Your logo:** branded pieces have a **Logo** («Logo») section on the right: import an SVG, PNG, WebP, AVIF or JPG, paint it one color if you need to, and put it **across the whole project**.

**Photos:** JPG, PNG, WebP, AVIF, HEIC, TIFF, BMP and SVG are recognized by their content, even if they have a different name. An animated WebP comes in as a photo (its first frame).

**Pieces with sound:** when you add a click, a curtain, a notification, a message, a product or a text, its effect also comes in as an audio track attached to the piece: it follows the piece if you move it and is deleted with it. On the right, in **Sound** («Sonido»), you can listen to it, swap it for another one from your library, or remove it. The **Pieces with sound** («Piezas con sonido») checkbox in *Graphics* («Gráficos») turns it off for the ones you add afterward.
- The ElevenLabs ones are generated outside the application with `node tools/generar-sonidos.mjs` (it reads the key from `.env`).

Motion projects use the ones in your library and their music if you have them; if any is missing, they use the one from the application.

**Each thing only once:** the lists show what is drawn differently. What only changes a color, a background, a finish, a font or a text is an **adjustment** to what is already placed, on the right.

**Graphics** («Gráficos») also has more than 2,100 icons (searched in Spanish) and about 1,000 emojis, each with 6 styles and 6 movements, backgrounds, elements and interface **scenes** («escenas») (form, orb, chat, calendar, clock, code…).

**Graphics → New** («Gráficos → Nuevos») (the first thing that appears): the pieces from the latest reference video — a planet that lights up, code window, nodes, a brand that assembles itself, steps, flow tree, fanned-out channels, glass phone, A/B test, stamps, lock in the cloud, globe, circles and brand closing. Each new video goes in its own pair of files (`model/kit-*.ts` and `media/*.ts`), with the group first.

### Second batch of designs

100 designs that are not color variations:

- **14 curtains** (honeycomb, bubbles, flipping tiles, brush strokes, zipper, fan, blocks, comb, lightning, echo, page turn, ribbons, triangles, pinwheel).
- **10 charts** (speedometer, liquid, rectangle map, bubbles, polar, pyramid, waterfall, heat map, roadmap, before and after).
- **14 backgrounds** (mountain ranges, city, eighties shapes, ribbons, galaxy, embers, lava, cubes, pool, speed, curtain, clouds, circuit, layered paper).
- **12 shape families** (cloud, drop, moon, leaf, lightning bolt, shield, ribbon, crown, sun, ring in parts, dots, rainbow).
- **14 LUTs** (category *Creative* («Creativos»)), **12 text animations**, **12 effects** and **12 transitions** (group *What's new* («Novedades»)).

### Second round: 114 effects and 106 transitions

114 more animated effects and 106 more transitions, each with its own choreography: they are not families that only change a quantity, a period, a direction or a color.

- **Effects** (spread across the categories): Camera («Cámara»), Impacts («Impactos»), Zoom («Zoom»), Spins («Giros»), Glitch («Glitch»), Retro («Retro»), Light («Luz»), Waves («Ondas»), Mirrors («Espejos»), Drawing («Dibujo») and Ambience («Ambiente»). In total the application has
  **339 animated effects**. They use the shader operations introduced earlier (kaleidoscope, mirrors, blocks, poster, halftone, outline, tunnel, tilt, dithering, vertical and polar strips), which work the same in the viewer and in the export.
- **Transitions** (spread across the categories): Collisions («Choques»), Zoom («Zoom»), Spins («Giros»), Masks («Máscaras»), Lights («Luces»), Textures («Texturas»), Fluids («Fluidos»), Cinema («Cine») and Special («Especiales»). In total there are **1,394 built-in transitions** (1,442 with the FFmpeg ones), all
  starting and ending with the two images at rest.

### Carousels, products, glass, calls and motion

In **Graphics** («Gráficos») there are eight groups of animated pieces (214) and 18 more backgrounds (27 in total):

- **Carousels** (50) and **Products** (15): they take the photos from your library. On the right you can add more, reorder them, remove them and frame each one (zoom and move). You can change texts, prices, pacing, corners and spacing.
- **Glass** (48): liquid-glass buttons, search boxes, bars, menus, alerts, cards, player, calendar, ticket and controls. They blur whatever is underneath; the blur and the glass color can be adjusted.
- **Social** (18): posts, vertical video, polls, countdown, live chat, end screen…
- **Titles** (17): name and title, news ticker, scoreboard, location, breaking news…
- **Data** (16): bar race, columns, lines, donut, radar, tables, ranking, dot map… with your numbers.
- **Calls** (11): incoming, ongoing, video, group, island, voice note, contacts and chat.
- **Motion** (39): words that slam in, bounces, word-by-word subtitle, counters, rings, roadmap, prices, reviews, windows, collage and more.
- **Backgrounds:** with the first color swatch, each background uses its own colors; or pick a palette.

On glass, the **finish** is chosen on the right (21, including *Liquid glass* and the dark ones); at the top, **All / Light / Dark** («Todos / Claro / Oscuro»). On carousels, the photo **frame** (9).

**Nothing stays still:** after coming in, each piece keeps floating and a shine crosses it. In «While active» («Mientras está») you can change this (floats, pulses, sways, bounces, shine only) or leave it **still when it finishes**; still ones export faster. The **classic effects** (blur, mirror, kaleidoscope…) are set in motion; the switch in the list returns them to still. Six interface scenes (cards with selection, chat, world that turns into a card, notification list, two pieces and code ribbon) last about two seconds and disappear.

On all of them you choose what they **appear** with (bounce, elastic, spring, spin, blur…) and what they do while they are on screen. Glass loses its blur if the layer also gets an animation from the *Animate* («Animar») tab or a blend mode: use its «Appears with» («Aparece con»).

## Shapes

In the top bar, next to Effects («Efectos»): **Shapes** («Formas») (19: rectangles, circle, ring, frame, line, arrows, star, heart, speech bubble…). One click puts it at the cursor or you drag it to the timeline. On the video you **drag** it to move it and `Alt` + wheel enlarges it (texts too). In the panel: color, fill, border, shadow, glow, measurements and rotation; and like any layer it is animated, faded and exported.

- **Color:** four wheels (master, shadows, midtones and highlights) with brightness and saturation, plus exposure, contrast, saturation, temperature, tint and hue. RGB parade, histogram or vectorscope under the viewer to measure.
- **Speed curve** («Curva de velocidad») (*Speed* («Velocidad») tab): nine presets (Montage, Hero, Bullet, Jump…) and editing of the points: drag, double click to add or remove. You can save your own. The voice goes in chunks at a fixed speed, so on a very abrupt curve you may notice a jump in the sound.

## Motion graphics without being technical

**Templates → My way** («Plantillas → A mi manera») (or the button at the top in *Graphics* («Gráficos»)): you pick a starting point (app ad, text only, present a product, explain how to use it, or from scratch), change the texts of each scene, reorder them and press **Create video** («Crear video»). It builds backgrounds, scenes, curtains, sounds and music in layers that you can then touch up. You choose format, colors, pacing and how to go from one scene to the next.

In **Graphics** («Gráficos»):

- **Screens** («Pantallas») (26): drag the product and request, type and generate, pick from a grid, generating, photos on stairs and in orbit, list that types itself, social, your screen zooming away, closing, notifications, stats panel, store, profile, music, map, booking, messages, payment, video, search, welcome, install, plans, reviews and tasks.
- **Texts** («Textos») (28): one comes in and another goes out, pushes, bounces, zoom through, camera that chases the words, type and delete, decipher, sweep, fast-slow and slow-fast, among others. Each line typed is one step.
- **Clicks** («Clics») (21 and 168 combinations): cursors and hands that travel in a curve, click, drag, select and scroll. The click point is the layer's point: you drag it over the video.
- **Transform** («Transforman») (15): shapes that change size and form (dot → button → card, stroke → logo, bars → donut).
- **Curtains** («Cortinas») (26): they cover a cut and reveal the next scene; with one click they center on the nearest cut.
- Three new backgrounds: light liquid blobs, glow over night and dot matrix.

In **Animate** («Animar») there are curved paths (arc, S, spiral, figure eight…) and the pacings «enters fast and brakes» and «starts slow and shoots out». The built-in transitions also have **Pacing** («Ritmo»), and there are eight new ones in *From the ad* («Del anuncio»), as well as six effects.

The panels have **All** («Todo»), **★ Favorites** («★ Favoritos») (the star on each card), **Recent** («Recientes») and the categories.

### Entrance, exit and natural movement

At the top of a piece's panel, **Entrance** («Entrada») and **Exit** («Salida») show 13 ways in motion (zoom punch, zoom from close, whip pans, drops and bounces, elastic, spinning, focusing…) and how long they take. Newly placed pieces already come in with a zoom punch and leave by moving away (except backgrounds, curtains, clicks and subtitles). **Motion blur** is on by default and only acts where something moves fast; you turn it off in the same panel. In «While active» («Mientras está») there are also a camera that moves closer, handheld camera and zoom punches. On videos and photos, the animations in the *Animate* («Animar») tab already come with their blur.

### Shapes filled with a photo

Any shape can be filled: in *Style* («Estilo»), **Fill with a photo** («Rellenar con una foto»). In *Content* («Contenido») you change it, zoom in and move it; if other layers carry the same photo, you can change them all at once.

### The photos of a piece

On the right you see the numbered ones the piece shows, including the sample ones: one click on a photo swaps it for a file, one from the library or a sample. Pieces with an icon, and notifications with an app, are chosen the same way, by looking at the drawing. **Choose and frame photos…** («Elegir y encuadrar fotos…») opens
the editor: you add them with one click (or by importing and dropping files), swap one, frame it by dragging it, and see the piece in motion. When you place it, it is filled with the photos from the library; the first one you choose starts your own list. Whatever is imported from the editor comes in in name order.

### Transitions, camera and blur

In **Transitions** («Transiciones»), the **More** («Más») categories have 102 movements (push, enter on top, zoom toward five points, spin, push with zoom, push spinning, stretch). With one placed, **Finish** («Acabado») chooses among 11 (clean, hard hit, very blurry, split colors, flash, through black, glitch, waves, blocks, warm light, film-like) and **Pacing** («Ritmo») sets how the time is distributed. The built-in transitions are blurred according to how fast they go.

The **Grid** («Cuadrícula», like Premiere's «MultiGrid» transitions) breaks the scene into tiles that grow one after another: four sizes (2×2, 3×3, 4×4 and 5×3) and ten orders (row, column, snake, two diagonals, random, spiral, checkerboard, from the center out and from the edges in). It appears in **Transitions** (one card per size), in the entrances and exits of *Animate*, and in the **Grid** plugin, which also sets the spacing between tiles and the roundness of the corners. It looks the same in the viewer and in the export. Left out of this plugin: the flash, the per-tile sound and the original tool's video grid.

The **Camera** («Cámara») category goes from one clip to another as if the camera were moving: spin to all four sides, blurry zoom and spin, fisheye, swirl, bulge, focus from the edges and soft sweeps. In *Animate* («Animar») there are six entrances and exits in the same style. The three templates change scenes this way.

Screens can carry a camera (moves closer, pulls back, pan, orbit, toward a point, handheld, punches) in «While active» («Mientras está»), with motion blur, and **Blurred background** («Fondo desenfocado») on the right: your photo, lights or a color.

### Fonts, shapes and LUTs

- **Text → Fonts** («Texto → Letras») (and *Font* («Letra») in the panel on the right): the ones from the application, the ones installed in Windows and about 2,100 from the free Fontsource catalog (the Google Fonts ones and more), each with its sample, by category, with a search box and favorites. **The ones from the catalog need internet the first time**: they are downloaded from `api.fontsource.org` and `cdn.jsdelivr.net` when you view or use them and stay saved on the computer.
- **Shapes:** the figures of each family (polygons, stars, flowers, gears, blobs, rosettes, waves, spirals, arcs, arrows, speech bubbles, frames) in fill, outline, double, striped, gradient or glow, still or with 12 movements. Points, thickness, rounding and the rest are adjusted on the right.
- **LUTs:** 164. With one applied, **Finish** («Remate») adds warm, matte, golden highlights, night… (24).

What you place or lengthen on top of the video **is not trimmed**: if it goes past the end, the main track grows with a black piece that removes itself when you put it back. Music that is longer than the video is cut at the end.

### Default background and viewer background

- **Every project comes with its background.** A new project (also one from a template, an empty one or an imported one) starts with a **5 s black background** on the main track: with no videos or photos you can already add texts, shapes, graphics, effects, adjustment layers, cameras and sounds, and play. It is not a file (there is nothing to lose or to locate): it grows with what you put on top and does not go below its minimum; you can select it, lengthen it by dragging its edge or delete it like any clip (if nothing is left, it comes back). The first video or photo you add takes its place.
  On disk it is a gap in the main track with `canvas` (`"media": -1`); old projects with
  `Base 16x9.png` open the same way and are saved without that file.
- **Two buttons under the viewer** (next to the zoom): **Black background** («Fondo negro») (as it is seen and exported) and **Transparency (grid)** («Transparencia (cuadrícula)»), which does not paint the background and lets you see the gray and white squares of any image without a background. It only changes how you see it: neither the project nor the export nor the quick previews change. It is remembered and works in full screen.

### Maps

**Graphics → Maps** («Gráficos → Mapas»): 17 animated maps. On the right: places, the three colors, 8 ready-made combinations and the drawing style (flat, digital, holographic, dots, hexagons, stripes, grid, circuit or outlines).

- **Geographic:** country highlighted from the world, spinning globe, silhouette that draws itself, dots, pins, routes, flights, painted countries, figures by country, bubbles, two countries and stop-by-stop trip. A place is a country, a city from the application's list or `Nombre|18.47, -69.9`. The outlines (Natural Earth) **need internet the first time** (`cdn.jsdelivr.net`).
- **Streets:** route to your shop, nearby places, delivery, radar and «We're here» («Estamos aquí»). They are **made-up** maps, not your real neighborhood; the *Map* («Plano») number changes the drawing. They do not need internet.

### Notifications and dark glass

**Graphics → Notifications** («Gráficos → Notificaciones»): 20 animated alerts (drop down, stacked, lock screen, island, reply, call, group, pill, counter, like, follower, live, reminder, upload, rain, desktop, typing, voice note, with photo, ringing) and 9 lists that transform. 28 applications (WhatsApp, Instagram, TikTok, YouTube, Facebook, Telegram, X, Spotify, Gmail…), in light, dark, **liquid glass** (light or dark), glass or the app's color; the app and the style are changed on the right. On the ones with several alerts, each line is `app|quién|mensaje`. The icons are simplified drawings and the brands belong to their owners. There are no branded banks or payments (the «Bank» («Banco») alert is generic).

### Text effects, cards, messages and calendar

- **Text effects:** 36 (soft bounce, moving gradients, grow, blink, reveal with bounce), with 7 paints on the right. On any piece from the catalog you can choose **any font**.
- **Glowing cards** (12), **Messages** (9) and **Calendar** (9), with their texts, photos and colors.
- Two new entrances for any piece: *Appears blinking* («Aparece parpadeando») and *Reveals and bounces* («Se revela y rebota»).

### Perspective

**Perspective** («Perspectiva») (on the right, in graphics, texts and shapes): *Vertical* («Vertical»), *Horizontal* («Horizontal»), *Tilt* («Inclinar») and the **four corners to drag**, measured against the size of the piece. It only deforms the plane.

**Piece background** («Fondo de la pieza») (on the right) removes the card, or the sea and streets of a map, and leaves it over the video.

**Timeline:** dragging in a gap between tracks or below them draws a **box** that selects everything it touches (with Ctrl or Shift, in addition to what is already selected). When moving, dropping or stretching, pieces snap **flush** against their neighbors without overlapping them.

## Voice, text and rhythm

- **Word-by-word subtitles** (*Text → Subtitles* («Texto → Subtítulos»)): highlighted word, one big one at a time, or they appear gradually.
- **Cut by the text**: it listens to the video, words, filler words or pauses are crossed out and removed from the timeline.
- **Narrate a text** (*Audio* («Audio»)): a voice installed in Windows reads it, with no internet.
- **Mark peaks or rhythm** (the wave button in the timeline bar, next to the flag; or in *Audio* («Audio»)): puts markers on the ruler at the **high points** of the audio or on the beats of the music. It uses the chosen audio; whatever you move snaps to them.
- **Match color with** another clip (*Color* («Color») tab).
- **My templates** (*Templates → Save this montage* («Plantillas → Guardar este montaje»)): use them again, with your videos and photos if you want.
- **Gather project in a folder** («Reunir proyecto en una carpeta») (*Media* («Medios») panel): copies the project and its files so you can take it to another computer.

## Right click and tracks

**Right click** on a clip: cut here, **Replace with…** («Reemplazar con…»), duplicate, copy, paste, delete, mute, split the audio, freeze, reverse, hide, animate, color, speed, position and marker. On an empty spot: paste, marker, text or import.

Each video track has its **eye**: what is hidden is not seen or exported (its sound continues). And all of them, audio ones too, have their **speaker** to mute them. The yellow bar on a clip
shows how long its entrance and exit animations last.

## View

- **Timeline:** horizontal bar below to scroll it (or the wheel); zoom slider, magnifiers or `Ctrl` + wheel; you can zoom in to frame by frame. The scale **does not change by itself**
  when cutting, moving or lengthening clips; the ↔ button fits everything to the window. Dragging a clip to one side scrolls the timeline.
- **Viewer:** the wheel zooms the image just for looking (and dragging moves you); the percentage takes you back to the whole image. `Alt` + wheel enlarges the clip inside the frame: that does change the video.
- **Appearance** («Apariencia») (Settings («Ajustes»)): theme and interface size (it comes at 85%).

## Export

| Method | What it does |
|---|---|
| Without re-encoding («Sin recodificar») | Copies the video and only re-encodes the edges of each cut. The fastest. Only H.264 with the same size |
| Instant («Instantáneo») | Does not re-encode anything; each cut is extended to the keyframe. Does not support connected tracks or fades |
| Re-encode («Recodificar») | Any format and mix of videos |

**Video:** MP4 (H.264, HEVC, AV1), MOV (H.264, HEVC, ProRes, DNxHR), MKV, WebM (VP9, AV1), AVI, MXF, GIF.
**Audio:** MP3, M4A, WAV, FLAC, Opus.
**Presets:** YouTube 1080p, Reels/TikTok, square, audio only.

A file is never overwritten: if the name exists, a number is added.

**HDR:** with HDR videos in the edit, **Keep HDR** («Conservar HDR») exports 10-bit HEVC. Texts, pieces and layers go on top without losing it; sections with filters, effects, motion, blending or glass over the video come out in normal color, and the viewer always shows normal color.

**Other editors:** *Video settings → Other editors* («Otros editores») saves an **XML** (Premiere, DaVinci, Final Cut 7) or an **EDL**, and brings them in too (**Import edit**, «Traer montaje», on the home screen). Cuts, tracks, speed, volume and markers travel; text, pieces, effects and color do not.

With `I`/`O` marks you can export **only the selected range**, and **Add to queue** («Añadir a la cola») lets you export several in a row; the queue is still there even if you close the application. **Markers** are saved as chapters (MP4, MOV, MKV, WebM and M4A) and the list can be copied for the YouTube description.

**Fast frame-by-frame export.** With no videos on the timeline (only graphics, texts, photos, shapes and layers), and also with videos 
when there are **three or more graphics layers** on top, the full export is composed by the interface itself, frame by frame, 
the same as the viewer (person cutout, glass, blends, motion blur), and the engine only encodes and mixes the 
audio. With videos, it steps through them, waiting for each one to deliver its exact frame. On this computer, the Assistant project 
(35 s, 720×1280) goes from about 7 minutes to 1, and the real estate agent's (41 s, 11 video shots and about 
150 animated layers) from more than 25 minutes without finishing to 1 min 49 s. A marked range also uses it. The engine, layer by 
layer, remains for another frame shape, GIF, color tables (.cube), the queue, and as a fallback if the viewer cannot 
produce the frames (it warns you). Each frame travels as a JPEG of quality 0.97. To measure a slow export by the engine, 
the environment variable `PRIMECUT_TRACE` (a path) records every call to ffmpeg with its duration.

## Limits

- Up to 64 video tracks and 64 audio tracks. The ones on **top cover** the ones below; the main one goes in the middle and audio tracks do not change the image. An **effects layer** acts on everything **below** it, not on what is above.
- With gaps in the main track you have to export with re-encoding.
- Texts, color, transitions, effects, LUTs, layers, speed curves and blending force you to export
  with re-encoding. Moving effects and layers are computed frame by frame on the processor: they make
  the export quite a bit longer.
- Chroma key, masks and corners make the export longer. With keyframes or animations at the same time, whatever part of
  a corner pulled outward sticks out of the clip may come out cropped.
- Many subtitles and, above all,
  long looping animations make the export quite a bit longer (each frame of the text is drawn separately).
- Grain and shake do not land exactly the same in the preview as in the export; *Dissolve* («Disolver») does not either, point by point.
- Photos, framing, a format different from the video's and speed changes force you to export with re-encoding.
- Several video layers at once demand more from the computer and the preview may drop frames.
- On a computer with little headroom (CapCut or many browsers open) the preview drops frames.
- `J` goes backward showing individual frames and without sound.
- A video whose start is trimmed by an "edit list" may be rejected when exporting without re-encoding.

## Agents and console

### Using it with an AI: skill, MCP and console

**To start in a minute:** [primecutpro.app/en/connect](https://primecutpro.app/en/connect). Copy a text, paste it into
Codex, Claude, OpenCode or the one you use, and it installs the program, connects and copies the skills.

**Where does an AI start?** [GUIA-PARA-IA.md](GUIA-PARA-IA.en.md) says which path to use (MCP, console, the open window, the browser, the demo or the application's agent) depending on what the AI can do and what the person wants.

Claude Code, Gemini CLI, Codex, OpenCode, Cursor, VS Code, Windsurf, Antigravity and Claude Desktop can create and
edit projects. Everything is in this repository, with no keys and no cost:

| What | Where | What for |
|---|---|---|
| **MCP server** `primecut` | [`agent/mcp.ts`](agent/mcp.ts) · already configured in [`.mcp.json`](.mcp.json) | The tools (`primecut_capas`, `primecut_catalogo`, `primecut_web`…) for any editor with MCP |
| **Skill** | [`agent/skills/primecut/SKILL.md`](agent/skills/primecut/SKILL.md) and its guides (copies in `.claude/skills` and `.agents/skills`) | How to create, recreate and review videos; [lessons](agent/skills/primecut/lecciones.md) with the mistakes already made |
| **Console** | `node agent/cli.ts ayuda` | The same through commands, for any agent that runs commands |
| **In a browser** | `node agent/cli.ts servidor` · or Settings → Agents → «Servir» (Serve) · or MCP `primecut_servidor` | The whole application served at `127.0.0.1` (with a key): an AI that drives a browser uses it with `window.primecut`, with projects and exporting with FFmpeg. Guide: [`ui/public/agentes.md`](ui/public/agentes.md) |
| **Instructions** | [`AGENTS.md`](AGENTS.md), [`GEMINI.md`](GEMINI.md) | What each agent reads when it opens the repository |

With the application installed you do not need the repository: **Settings → Agents** («Configuración → Agentes») connects in one go the programs
it finds on the computer and sets up Node if it is missing. By hand, the MCP configuration is:

```json
{ "mcpServers": { "primecut": { "command": "node", "args": ["ruta/a/agent/mcp.ts"] } } }
```

`node agent/cli.ts config <editor>` writes it for you. All the detail is in [agent/README.md](agent/README.en.md).

An agent that can see images can also **recreate a video**: you give it the file, it analyzes it, builds it in
editable layers, checks how it looks by comparing it with the original and opens it for you to touch up.

It can also use **what the buttons do** on any project, yours included: listen to what is said,
subtitles, narrated voice, remove silences and filler words, stabilize, reverse, freeze, track an object, convert to
vertical and export. The application does it off screen and leaves the previous version next to it.

```powershell
node agent/cli.ts ayuda
```

## How it is built

| Folder | What is there |
|---|---|
| `ui/` | Interface (React + TypeScript). `src/model` is the pure model; `src/media` draws pieces and plays back |
| `src/PrimeCut.App/` | The window (WPF + WebView2): files, projects, sounds, voice |
| `src/PrimeCut.Engine/` | Analysis and export with FFmpeg |
| `src/PrimeCut.Cli/` | Engine verification console |
| `agent/` | Console and MCP server for agents |
| `audios-plantillas/` | Template audio |
| `audios/`, `sonidos-plantillas/` | Your sound effects and the sounds the templates use |
| `instalador/`, `tools/`, `tests/`, `docs/` | Installer, utilities, tests and notes from the first phases |

The interface and the application talk to each other with JSON messages. A `.primecut` project is a JSON with the list of files,
the clips and the layers.

## Rights and privacy

- Everything is processed on your computer, with no account needed and no telemetry. The internet is only used for the catalog fonts and
  the maps (the first time), to download the subtitle model, to check whether there is a new version and, if you sign in with
  Google, to share through your Drive.
- **Open source under the [MIT license](LICENSE)**: you can use it, change it and distribute it, including for commercial purposes.
  Third-party material (`audios/`, `audios-plantillas/`, `sonidos-plantillas/`, part of `ejemplo/`…,
  see [AVISOS-DE-TERCEROS.md](AVISOS-DE-TERCEROS.en.md)) and the brand are excluded: a modified copy carries another name and another logo.
- To contribute code, plugins or free replacements for the sounds: [CONTRIBUTING.md](CONTRIBUTING.en.md).
- FFmpeg is GPL; H.264 and HEVC have patents.
- Never upload `.env`: that is where the ElevenLabs key goes.

## Tests

The scripts in `tests/` compare the exported output frame by frame with the originals and drive the application on their own.

```bash
bash tests/make-media.sh <carpeta>
```

```bash
cd ui && npm test && npm run build && cd .. && node --test agent/agent.test.ts && dotnet build -c Release
```

```bash
bash tests/edit.sh <carpeta>       # edición con teclado
bash tests/tracks-app.sh <carpeta> # pistas y música
bash tests/tools.sh <carpeta>      # imán, huecos, separar audio, fotograma
bash tests/home.sh <carpeta>       # pantalla de inicio y proyectos
bash tests/extras.sh <carpeta>     # fundidos, música que baja, copiar y pistas
bash tests/cache.sh <carpeta>      # las vistas previas se reutilizan
bash tests/frame.sh <carpeta>      # formato, velocidad, encuadre, fotos y archivos movidos
bash tests/text.sh <carpeta>       # títulos y subtítulos
bash tests/montage.sh <carpeta>    # marcas, ajustes, marcadores, grupos y multicámara
bash tests/sound.sh <carpeta>      # igualar, puntos de volumen, voz en off y ruido
bash tests/finish.sh <carpeta>     # color, HDR, tramo y cola
bash tests/speech.sh <carpeta>     # subtítulos automáticos (con el modelo descargado)
bash tests/more.sh <carpeta>       # tema, atajos, letras, tono, capítulos y cola guardada
bash tests/fx.sh <carpeta>         # paneles, zoom y que efectos, transiciones y texto se exporten como se ven
bash tests/perf.sh <carpeta>       # rendimiento con un video de 10 minutos
bash tests/preview.sh <carpeta>    # vista previa
bash tests/verify.sh <carpeta>     # exportar sin recodificar
bash tests/formats.sh <carpeta>    # todos los formatos
```

The product is described in [PRD.md](PRD.en.md) and what is new in each version in [CHANGELOG.md](CHANGELOG.en.md);
how each thing is programmed, with examples, in [docs/PROGRAMAR.md](docs/PROGRAMAR.en.md); the results of the first
phases, in [docs](docs).
