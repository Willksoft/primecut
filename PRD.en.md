# PRD — Prime Cut Pro

*[Español](PRD.md) · English*

**Bring your ideas to life.** A motion graphics and video editor for Windows (and Mac and Linux, in beta) to make ads, intros, and animated videos without knowing motion graphics, and assemble them on a full timeline. Cutting is the basics and not what sets it apart.

| | |
|---|---|
| Document version | 1.2 (pro editing and English interface) |
| Date | December 26, 2026 |
| Released version | 1.10.0 (2026-12-26), with installers for Windows, Mac and Linux on GitHub Releases. Every version is in [CHANGELOG.en.md](CHANGELOG.en.md) |
| Platform | Windows 10/11 x64. Mac (Apple Silicon and Intel) and Linux (x64 and ARM64) in beta; they open on a GitHub Mac and a GitHub Linux, more real machines are still needed |
| Technology | C# (.NET 10) + WPF + WebView2 · React + TypeScript · FFmpeg · Electron on Mac and Linux |

How to use each feature is in the [README](README.en.md). This document says what the product is, who it is for, what it includes, what it does not and what is missing.

The app interface is in Spanish; names in «quotes» are the Spanish labels you see in it.

## 1. Problem

- Final Cut Pro only exists on Mac.
- Simple editors force an account and the cloud; professional ones demand a lot of knowledge.
- Making an animated ad (interfaces, notifications, text on the beat) takes After Effects and hours of work.
- Exporting usually re-encodes the whole video even if only a few seconds were removed.

## 2. Product

A local motion graphics app that brings together two things:

1. **Ready-made motion graphics**: a catalog of animated pieces and complete projects you customize by changing text, colors, photos and logo.
2. **A timeline to put them together**: layers, keyboard and export without re-encoding when the footage allows it.

### Users

| Who | What they want |
|---|---|
| Creator (reels, YouTube, courses) | Clean up and publish the same day |
| Business or seller with no technical knowledge | An ad with their brand, starting from a ready-made project |
| Someone working with agents (Claude, Gemini, Codex, OpenCode) | Ask for the video in writing and touch it up afterwards |

### Principles

1. Easy for someone who knows nothing about editing: the common things, one click away and in Spanish.
2. Non-destructive: the originals are never modified.
3. Local: no account, no cloud, no telemetry.
4. What you see is what you export.
5. Each design appears once; color, background and finish are settings, not copies in the catalog.
6. You can build from scratch and customize, and what you cannot do is said.

## 3. Current scope

### 3.1 Editing

| Area | Includes |
|---|---|
| Import | Video, audio and photos (JPG, PNG, WebP, AVIF, HEIC, TIFF, BMP, SVG), recognized by their content |
| Timeline | Magnetic main track, 64 video tracks and 64 audio tracks, lock, mute and hide track |
| Cutting | Split, trim, replace, trim tool, remove silences, cut by the text |
| Assembly | Markers, groups, multicam synced by sound, compound clips, split screen |
| Picture | 16:9, 9:16, 1:1 and 4:5 formats; framing; speed and curves; smooth slow motion; freeze and reverse |
| Color | Exposure, contrast, saturation, temperature, tint, hue, four wheels, per-channel curves; RGB parade, histogram and vectorscope |
| Audio mixing | Mixer with meters, mute, solo, volume (0 to 200 %), balance, bass and treble per track and a master volume, loudness on export (LUFS), balance per clip, syncing clips by sound, paste attributes, crossfade, markers on scene changes, de-ess and noise gate, and remove or boost the voice (approximate) in “Voice & EQ” |
| Track and cover | Blurred or pixelated areas and masks that follow what is inside them; a picture pinned to a flat surface with its perspective. No face recognition |
| Layer style | Shadow, glow and outline on videos and photos, following their silhouette |
| 3D models | GLB, glTF, OBJ and STL inside the project, with turn, light, reflections and finish. Without the model’s own animations or Draco compression |
| Short clips | From a long talking video, proposes the best moments (how they start, whether they close the idea, how much energy they carry) and creates a clip for each, vertical and with captions, in a separate video |
| Video to the beat | Edits videos and photos with the changes on the beats of a song, faster where it rises; uses its best part when a shorter length is asked for |
| Choose the best take | Finds sentences repeated across takes, proposes the best one (complete, no fillers) and orders them with a script. It does not judge tone or picture |
| Animated balance | Balance points on each clip: the sound moves from one side to the other |
| Clean video | Remove noise and flicker, straighten the lens curve and choose the view of a 360 video, in a copy |
| Timelines and pre-render | Several timelines per project, with tabs; pre-render a heavy section (only while the app is open) |
| 5.1 sound | On export, with the speaker of each track in the mixer; the preview plays in stereo |
| VST3 plugins | Installed audio effects in a chain, with their settings or their window; each in a separate process. Windows only, 64-bit VST3 |
| Header island | A plain black pill in the exact centre of the header, only while something is going on (exporting, background removal, slow motion, plugins, opening), always as tall as the icons and changing only its width with a smooth motion: one icon with a ring per task, progress, time left, cancelling an export and «Done»; it swallows the toolbar icons when it appears and releases them with a bounce when it withdraws |
| Agent mascot | The agent has a face you can customize: 98 ready-made mascots, or your own by mixing 48 shapes, 14 colors and 69 outfits. Ears, wings, tails and hats float freely and react to movement, the mouse and clicks. On export it jumps into the island and, if it takes a while, wanders around the window. You can name it; it says hello when you come back to a video and you can answer. With “reduce motion”, it stays still. It can be turned off |
| Grid plugin | Breaks the scene into tiles that grow one after another: 2×2, 3×3, 4×4 and 5×3 with ten orders; a transition between clips, entrance and exit with spacing and corners; identical in the viewer and in the export. No flash, no per-tile sound and no video grid |
| Proxies | Light copies for smooth editing: automatic over 1080p, always or never, and per file; export uses the original |
| Other editors | Export and import Final Cut 7 XML (Premiere, DaVinci) and EDL: cuts, tracks, speed, volume and markers |
| Effects | Transitions, still and moving effects, LUTs, color, blending, chroma key, masks, perspective, stabilize. On an element it is only its own; in a gap, an adjustment layer. Still, adjustable glow and brightness. In the inspector, “Applied effects” (add with search, eye, order) and 48 “Pro · …” effects with 185 named controls (blurs, distortions, glitch, color, light, particles, transitions with a “Completion” and perspective), as in After Effects |
| Animation | Entrances, exits, while it lasts, keyframes, tracking, auto reframe. Layers that follow another, matte with another layer and per-segment curves. Any property with its keys and curve, anchor, stretch, skew, trim paths and repeater. Curved paths, orientation, motion blur on keys and glass on shapes and boxes. Pen with shape morphing, deformers, animated mask on text and shapes and animated effect strength. Letter animators with a selector and the Materials and Animations modules. Luma matte with another layer, union and exclude (combined shapes), per-property expressions (`wiggle`, `loopOut`, `time`…) and animated mask on videos and photos. Puppet (points that bend a layer) and catalog pieces turned into editable layers |
| Materials | Metal, glass, liquid glass, iridescent, blurred, light edge and color blobs on text and shapes, animatable |
| Light and glass | Twelve interface elements with shine and liquid glass, and six backgrounds |
| Text | 58 styles, animations, thousands of fonts, `.srt` subtitles and automatic ones from speech, translated with the connected AI |
| Audio | Own library, fades, music that ducks under the voice, voice-over, narrator, noise, equalizer |

### 3.2 Motion graphics

| Area | Includes |
|---|---|
| Catalog | 940 pieces: backgrounds, glass, notifications, messages, calls, carousels, products, data, maps, curtains, clicks, text and more |
| Shapes | Shapes, free line and figure, icons and emojis. They can be filled with a photo |
| Customize | Text, colors, framed photos, own logo, font, piece parts as layers. Photos (sample ones too) and icons are changed from the panel |
| Ready-made projects | 26, with their layers on the timeline and their audio |
| Projects in loose layers | Three sound ads and one for a music app: named shapes, text and photos with keyframes, each with its card in `docs/recetas` |
| Per-layer properties | Glow, shadow, blur, brightness, contrast, saturation and hue on text, shapes and pieces; the last five also on videos and photos. All animatable, like colors |
| Create without technique | «A mi manera» (My way): scenes, text and rhythm; save base projects and own elements |
| Cutout VFX | 24 reel entrances and exits: warps, glows, pixel grids and jolts |
| Create with code | Custom pieces with a canvas script, effects with formulas, plugins and everything built in: [docs/PROGRAMAR.en.md](docs/PROGRAMAR.en.md) |
| Video with code | Its own system (no Remotion, MIT): a `.mjs` composition becomes a project (`primecut_codigo`, `cli codigo`), one video per table row, `--vigilar` to see it in the window on save and the “Code” module to write it in the app and see it in the viewer; “Animated HTML” layer with `@keyframes` and JavaScript (GSAP, anime.js, canvases) on the video's clock, isolated and painted frame by frame |

### 3.3 Project, settings and help

| Feature | Detail |
|---|---|
| Home | New video, continue the last one, thumbnails and, in the three dots of each one, open, rename, duplicate, delete to the recycle bin or add to a project in the spaces |
| Saving | Automatic, or asking on close and on project change; recovery after a crash |
| Video settings | Name, format, resolution, frames per second, logo, gather into a folder, copy |
| Spaces and team | A space holds projects, a project holds folders, and videos go in them, as thumbnails or in columns by state, with client, owner, date and change history. “My space” without an account; team spaces (owner, editor, viewer), projects in turns and videos for the client, with “Sign in with Google” and each person’s Drive, with no server of our own |
| Macros | Record what you do on a clip and repeat it on others in one go (`Ctrl+Shift+M`, `Alt+1` to `Alt+9`); eight ready-made |
| Settings | General, appearance, saving, editing, export, shortcuts and help |
| Help | Short topics with search, inside Settings |

### 3.4 Agents and console

Console, MCP server and skill to create and edit projects without opening the interface, with setup for Claude Code, Gemini CLI, Codex, OpenCode, Cursor and VS Code. The MCP and the skill are also in English (`PRIMECUT_IDIOMA=en`, skill `primecut-en`); command names stay in Spanish.

On the website, “Connect your AI” (primecutpro.app/en/connect) gives a text to paste into Codex, Claude, OpenCode and others: it installs the app if missing, adds the MCP and copies the skills. The automatic command is Windows-only.

An agent that can see images can **recreate a reference video**: it analyzes the original (cuts, hits, frames, colors, audio), builds layers with all their properties and keyframes, looks at frames painted by the app itself and compares them with the original. It does not hear the audio and does not do what the app does not have. The installers include it; Node downloads by itself the first time it is needed, and whoever already had it keeps it.

The agent also uses the app's features on a project (transcribe, subtitles, narrator, silences, stabilize, reverse, freeze, tracking, reframe, compounds and export) without opening the window, and finds the projects in «Tus videos». Left out: recording with the microphone, creating sounds with ElevenLabs, downloading the voice model and the preferences.

### 3.5 Out of scope

| What | Status |
|---|---|
| Screen or camera recording | Discarded |
| Mac version | Done, in beta: it is installed and opened on a GitHub Mac every time it is built (see §10 and `mac/README.en.md`) |
| Linux version | Done, in beta: AppImage and .deb; it is installed and used on a GitHub Linux every time it is built (see §10) |
| Open source so others can create elements | Done: MIT since 12/8/2026 (see `CONTRIBUTING.en.md`) |
| Mobile, own cloud | No |
| Several people editing the same project at once | No: it is edited in turns |
| Cinema RAW (BRAW, R3D) | No: they require each brand's closed software. ProRes RAW opens with the bundled FFmpeg |
| 3D camera tracking | Not for now |

## 4. User experience

**Cutting flow:** open → drag videos → cut with the keyboard → `Ctrl+E`.

**Ad flow:** ready-made project → change text, colors and logo → export.

```
┌──────────────────────────────────────────────────────────────────┐
│ Home · Project · Import · Save · Add…          Settings   Export │
├──────────────┬──────────────────────────────┬────────────────────┤
│   Library    │            Viewer            │   Settings panel   │
│  (by what    │                              │   for the selected │
│  you add)    │       00:01:24:12  ▶         │   item             │
├──────────────┴──────────────────────────────┴────────────────────┤
│  Tools · Timeline: ruler, tracks, thumbnails and waveforms       │
└──────────────────────────────────────────────────────────────────┘
```

**Visual language:** dark by default (light and system too), a single accent color, Inter, tabular figures, Lucide icons, interface sizes of 75, 85 and 100 %.

**Language:** Spanish and English: it follows the system and can be chosen in Settings. Text inside videos is not translated.

**Timeline**: horizontal bar to scroll it.

**Right panel**: tabs by intent. Pieces and text: Content, Style, Animate and More. Video: Basic, Color, Audio, Animate and More.

**Pending:** keep simplifying the user experience with what the user points out.

## 5. Architecture

```
┌──────────── Prime Cut Pro (C# / .NET 10, WPF) ────────────┐
│  WebView2                                                 │
│  ┌──────────── React + TypeScript ───────────────┐        │
│  │ Interface · timeline · viewer (WebCodecs)     │        │
│  │ Piece drawing · project model                 │◄───────┼── agent/ (console and MCP)
│  └───────────────▲───────────────────────────────┘        │      uses the same model
│                  │ JSON messages                          │
│  PrimeCut.App: files, projects, sounds, voice             │
│  PrimeCut.Engine: analysis, plan and export               │
└──────────────────┼────────────────────────────────────────┘
                   ▼
          FFmpeg / FFprobe (separate processes)
```

| Layer | Choice | Reason |
|---|---|---|
| Window | WPF + WebView2 | Light; WebView2 ships with Windows 11 |
| Interface | React, TypeScript, Vite, Zustand | Simple, fast state |
| Preview | WebCodecs, canvas, Web Audio | Frame accuracy |
| Pieces | Canvas 2D | The same function draws the thumbnail, the viewer and the export |
| Engine | External FFmpeg | Almost any format; if it fails it does not bring the app down |
| Project | `.primecut` JSON, times in seconds | Readable and easy to generate |

**Mac and Linux:** the same program (`src/PrimeCut.Mac` compiles the `PrimeCut.App` files with stand-ins for what only exists on Windows) runs in server mode and an Electron window (`mac/`) opens the interface in its Chromium. Dialogs, clipboard and voice use the system's own (`osascript`/`say` on Mac; `zenity`/`kdialog`, `wl-copy`/`xclip` and `espeak-ng` on Linux).

**User data:** projects, sounds and generated files in `Documents\Prime Cut Pro`; cache and voice model in `%LOCALAPPDATA%\Prime Cut Pro`.

**Internet:** only for catalog fonts, map outlines (the first time), checking for new versions and the on-demand downloads the person asks for: the subtitle model, Node for the AI (the official one, verified by its checksum, also on Mac and Linux) and the sounds of a remote catalog if one is set up. Everything else works offline.

## 6. Export

| Mode | What it does | Accuracy | When |
|---|---|---|---|
| Instant | Copies without re-encoding | The cut jumps to the nearest keyframe | Drafts and large trims |
| Smart (no re-encode) | Re-encodes only the edges of each cut | Frame-accurate | An H.264 with the same size |
| Re-encode | Everything, on the GPU if it responds | Frame-accurate | Text, pieces, effects, mixed sources |

- **Video:** MP4 (H.264, HEVC, AV1), MOV (H.264, HEVC, ProRes, DNxHR), MKV, WebM (VP9, AV1), AVI, MXF and GIF.
- **Audio:** MP3, M4A, WAV, FLAC and Opus.
- HDR: kept as 10-bit HEVC, with texts, pieces and layers on top; sections with filters, effects, motion, blending or glass over the video come out in normal color, and the viewer shows normal color.
- Presets, queue, export only a range, chapters from markers. A file is never overwritten.
- GPU encoders (NVENC, Quick Sync, AMF) checked at startup; if they fail, CPU.

## 7. Performance

Measured on November 27, 2026 on an i5-7300U (2 cores), Intel HD 620 and 16 GB, with synthetic 1080p30 video.

| Operation | Speed | 10 min of video |
|---|---|---|
| Copy without re-encoding | 12.6x or more | under 1 min |
| H.264 Quick Sync | 3.0x | 3 min 20 s |
| H.264 CPU | 1.2x | 8 min |
| AV1 CPU | 0.7x | 15 min |
| ProRes CPU | 0.1x | 1 h 15 min |

### Targets, measured on December 8, 2026

Same laptop, development version (1.5.x), `perf` self-test with a 10-minute synthetic 1080p30 video (twenty cuts that
leave 6 min 40 s) and memory measured from outside (`tests/autoprueba.ps1` launches the same test).

| Metric | Target | Measured | |
|---|---|---|---|
| Open the app | < 2 s | Window at 2.6 s; the interface, 1.6 s later | Not met |
| Import and be able to cut | < 2 s | 1.9 s (full analysis: 10 s) | Yes |
| Response to a cut | < 50 ms | 3 ms the slowest | Yes |
| 1080p preview | 30 fps without stutter | 163 frames in 6 s, 0 dropped, 0 stalls | Almost (27 fps on average when playback starts) |
| Memory | < 800 MB with 1 hour | 1,413 MB peak with 10 min, counting WebView2 and the export's FFmpeg | Not met |

| Export the 6 min 40 s | Time | Speed |
|---|---|---|
| Instant (copy) | 62 s | 6.4x |
| Smart (edges) | 72 s | 5.6x |
| Re-encode H.264 high | 155 s | 2.6x |

What is left to improve: startup (the window waits for WebView2) and the interface's memory with long projects.

## 8. Quality

| What | How |
|---|---|
| Model (cuts, project, pieces, preferences) | `npm test` in `ui/` |
| Console and MCP | `node --test agent/agent.test.ts` |
| Whole app | Self-tests inside the window (`--selftest`) and scripts in `tests/`; `tests/autoprueba.ps1` launches them and fails if a check does not pass |
| On every push (GitHub Actions) | Types, linter, all tests, build and the whole app opened with the `home` self-test |
| Mac and Linux (by hand, Actions) | «Versión para Mac» and «Versión para Linux» build the packages and try them: the `.dmg` or the `.deb` is installed, the window is opened and the app is used from start to finish (importing, editing, subtitles, exporting in seven formats); on Mac it also updates itself. Screenshots are kept |

## 9. Distribution and rights

- Per-user installer, without administrator rights, made with Inno Setup (welcome, folder, progress and finish); a single installer, with FFmpeg inside (GPL: if it is distributed, its license must be honored). The app downloads new versions by itself and installs them on close (from 1.9.2 on; it can be turned off): it resumes a download that was cut off, spends no data on metered connections and, if the installer fails, the previous version stays.
- Public repository on GitHub (Willksoft/primecut), open source under the MIT license since 12/8/2026; third-party material and the brand are left out (`AVISOS-DE-TERCEROS.md`).
- **Before selling:** the audio in `audios`, `audios-plantillas`, `sonidos-plantillas`, part of `ejemplo/` and several sound packs come from third parties. They are in the repository and in the installers, listed in `AVISOS-DE-TERCEROS.md`; it cannot be sold without the rights.
- Mac: `.dmg` and `.zip` with FFmpeg inside and a local (ad hoc) signature, not notarized (that needs an Apple Developer account): the first time it has to be allowed in Privacy & Security. Linux: `.AppImage` and `.deb` (the `.deb` installs FFmpeg and zenity); they can be published on GitHub Releases and, later, on Flathub or the Snap Store. None is published without being asked.
- Generic sample brands; app icons are simplified drawings of other companies' brands.
- H.264 and HEVC have patents: review this if it is sold.

## 10. Pending

| Priority | What |
|---|---|
| 1 | Simplify the user experience: still to decide what is superfluous or hard (screens, buttons, flows) |
| 2 | Sign the installer: the script exists (`instalador/firmar.ps1`); a code-signing certificate still has to be bought |
| 3 | Microsoft Store: live since 2026-12-23; 1.10.0 goes in the second submission; every new version needs its MSIX package and another submission |
| 4 | Try the VST3 plugins with commercial effects (only tested with our own test plugin); instruments and VST2 are out of scope |
| 5 | Repeat the recreation test with DeepSeek (it spends credits from its API) |
| 6 | Real HDR in the viewer, and HDR export in sections with filters or effects over the video |
| 7 | Performance: startup under 2 s and less memory with long projects (see §7) |
| 8 | Try the Mac and Linux packages on more real machines |
| 9 | 3D models: play the animations they bring and read compressed ones (Draco) |
| 10 | On-demand sounds: the system works but there is no published catalog; still to decide where to host the sounds |
| 11 | Video with code: export it without the app installed (today it uses its windowless export, which shows nothing on screen) |
| Later | Notarize the Mac version (Apple Developer account), so that it opens without asking for permission, and change the «Para Windows y Mac» ending of the promo once it is published |

Closed on 12/8/2026: Mac and Linux versions (in testing), MCP and skill in English, 24 cutout VFX, changelog (`CHANGELOG.md` and `CHANGELOG.en.md`), programming guide (`docs/PROGRAMAR.md`), repository documents in Spanish and English, MIT license, updates that install themselves, full download (with FFmpeg) by default on the website, a demo usable on mobile, the «Servir» (Serve) button for AIs with a browser (and `primecut_servidor`), luma matte, union/exclude, expressions, animated mask on videos and photos, performance measurement and the whole app tested on every push. Rotoscoping is covered by «Quitar fondo» (Remove background) and the animated mask.

## 11. Risks

| Risk | Impact | Response |
|---|---|---|
| Rights to third-party material | High | It is listed; replace it with our own audio before selling |
| Modest computers: choppy preview and slow export with pieces | Medium | Measure again; export without videos is already composed by the interface |
| Too many options for beginners | Medium | Simplify the experience and lean on ready-made projects |
| Phone videos with variable fps | Medium | The real time of each frame is used; test with more footage |
| Depending on WebView2 and installed FFmpeg | Low | The installer already includes FFmpeg |

## 12. How we will know it works

- Cleaning up a 10-minute video and exporting it takes under 5 minutes in total.
- A new person makes an ad with their logo from a ready-made project without help.
- Zero lost work after an unexpected shutdown.
