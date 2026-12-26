<!-- fuente: agent/README.md 2cde4bdde420 -->
# Prime Cut Pro for agents: skill, MCP and console

*[Español](README.md) · English*

Ask your agent for a video ("make a 15 s reel with my logo and three notifications"), or give it a reference video
("recreate C:\Videos\ad.mp4 with my brand"), and it leaves the project ready to touch up and export in Prime Cut Pro.

Command and field names are Spanish (`primecut_capas`, `tema`, `que`…): they are the API and do not change with the
language. With `PRIMECUT_IDIOMA=en` the MCP server describes everything in English (see «In English» below).

**Connecting it without consoles:** [primecutpro.app/en/connect](https://primecutpro.app/en/connect) (the script is
[`web/public/conectar.ps1`](../web/public/conectar.ps1); the extension for the Claude chat, [`extension-claude/`](extension-claude)).

## Recreating a reference video

The agent follows the same path a person would:

| Step | Tool |
|---|---|
| Look at the original: sizes, cuts, sound hits and frame sheets (with the exact number of each frame) | `primecut_analizar_video`, `primecut_cuadros_video`, `primecut_color` |
| Its rhythm: which frames bring a new image (many 60-frame videos are animated at 12, 16 or 24) | `primecut_cadencia` |
| Measure with numbers what the eye only gets roughly: gradients (and how they move), circles and spheres, grid lines, edges with their blur | `primecut_ajustar` |
| Extract its audio | `primecut_audio_del_video` |
| Build it in layers: shapes, texts, photos, pieces, keys, properties and adjustments | `primecut_nuevo`, `primecut_capas` |
| See how it looks and compare it with the original, frame by frame: original, yours and the difference | `primecut_ver_cuadros`, `primecut_comparar`, `primecut_fidelidad` |
| Fix and deliver | `primecut_capas` (`editar`), `primecut_abrir` |
| Subtitles, voice, silences, stabilize, reverse, object tracking, vertical… | `primecut_acciones` |
| Export the video (when you ask) | `primecut_exportar` |
| Continue a project of yours | `primecut_proyectos` |
| Sort the videos by client, with folders, state, date and comments | `primecut_espacios` |
| Repeat the same changes on several clips | `primecut_acciones` (`macros`, `macro`, `grabarMacro`, `terminarMacro`) |
| Write the video in code, or one per row of a table | `primecut_codigo`, `primecut_variantes` |
| Take it to another computer or another editor | `primecut_paquete`, `primecut_intercambio` |
| Every command, with its fields | `primecut_guia` with `tema: "herramientas"` |
| Cameras for 3D layers: type, lens, moves, depth of field, on and off | `primecut_catalogo` with `que: "camaras"`, then `primecut_capas` (an `ajuste` layer with `camara`, `lente`, `movimiento`, `campo`, `activa`) |

The full method and the layer format are in `primecut_guia` (the skill). The quality numbers (timing, entrances,
composition, review) are in `agent/skills/primecut/estandares.md` (`primecut_guia` with `tema: "estandares"`), and the
best way to match our templates is to open one with `primecut_desde_plantilla` and read its layers with `primecut_ver`.
**Before starting a video, read `primecut_guia` with `tema: "lecciones"`** (and `piezas`, `formato`, `problemas` as
needed; they ship with the installed app. With the code, also `desarrollo` and `ampliar`): a master prompt and the
mistakes already made (where text goes relative to the person, measuring colors and fonts, exporting without running
out of disk, git merges…). To create effects, pieces or materials that do not exist (with access to the code):
`agent/skills/primecut/ampliar.md` and [`docs/PROGRAMAR.en.md`](../docs/PROGRAMAR.en.md). For good results:

- **The model has to see images.** Without that it can build videos, but not recreate them.
- **It does not hear:** you check that the sound is on time.
- **Text animated like in After Effects:** `entrada`, `salida` and `bucle` work on texts, shapes and pieces, and
  `animadores` spreads any change (move, rotate, stretch, space, tint fill and outline…) across letters, words, lines
  or the whole block, with a selector, tied to the entrance or the exit, or non-stop, and each number with keyframes.
  To change number by number what the layer already has: `"animadores":[{"deEntrada":true}]`. See `primecut_catalogo`
  with `que: "animadores"`.
- **People without a green screen:** `primecut_quitar_fondo` (console: `fondo`) analyzes a video or photo once and
  leaves the person cut out with soft transparency; with `"detras": true` in `primecut_capas`, a text, shape or piece
  goes behind them. No internet or GPU; a 40 s video takes minutes. It is explained in `primecut_guia` («Personas:
  quitar el fondo»); `primecut_diagnostico` says whether the model is there and `primecut_revisar` warns about what is
  left to analyze.
- **Logos with a background:** `primecut_logo_sin_fondo` (console: `logo-sin-fondo <file>`) turns a JPG logo or one on
  a flat background into a cropped transparent PNG: it removes the background from the edges (white letters inside a
  shape stay; `huecos: true` also removes the hole of an «O»), smooths the edge without a halo and reports its colors
  and which background it reads on. It leaves a photo background alone and says so. The harness offers it by itself
  when the person provides images.
- **Logo intros:** `primecut_intro_logo` (console: `intro-logo <project> --estilo confeti`) builds a whole intro with
  one of the 14 pieces in the «Intros de logo» group (`li-…`, modern flat 2D like Envato's "2D logo intro", made here
  without copying templates): your logo next to the name, the tagline, the finish (logo colors, white or the accent),
  the colors and its sound. Without `estilo` it picks one that is not among the last used (remembered in
  `.intros-de-logo.json` in the projects folder). What is missing to be at After Effects level is in
  `docs/ESTUDIO-MOTION.md`.
- What the app cannot do (cut out objects that are not people, 3D objects with volume, effects it does not have) the
  agent will not do either. 3D layers and cameras (like in After Effects) are there: `primecut_catalogo` with
  `que: "camaras"`. An agent with access to the code can add the rest.
- **Every project comes with its black background by default** (`primecut_nuevo` no longer writes any
  `Base 16x9.png`): it is a gap in the main track with `canvas` (`"media": -1` in the file), shows up as
  `"fondo": true` in the `principal` list of `primecut_ver`, grows with the layers and with `primecut_duracion`, and the
  first video in the main track replaces it. Old projects with `Base …png` open the same and are saved without that
  file.

## You need

- [Node.js 24](https://nodejs.org) or later. No packages to install.
- This repository cloned, or the app installed (see «With the installed app»).
- To see frames, compare, open, use the app's actions and export: Prime Cut Pro built from this code (`run.cmd`) or
  installed from an installer generated from now on.
- FFmpeg, to analyze reference videos and know how long your videos and sounds are.

## The open app

With **Configuración → Agentes → «Permitir que una IA use esta aplicación»** (Settings → Agents → "Allow an AI to use
this app") turned on (it is on by default), the agent works on what you have on screen. The **«Agentes»** button at
the top opens the same connection in a window: the permission, Node and the programs, the MCP setup to copy and paste,
and the guides and skills to paste to the agent. Its dot is green with the permission on and gray with it off:

- `"proyecto": "abierto"` in any tool: changes show at once and can be undone.
- `primecut_en_vivo` (console: `vivo`): see the window, buttons, click, drag, wheel, keyboard, play, projects. `estado`
  reports the `vistaCamara` (active camera, front, left…) and the `fondoVisor` («negro» or «cuadricula»); it is changed
  with `pulsar` {nombre: «Fondo negro»} or {nombre: «Transparencia (cuadrícula)»} (view only: it does not change the
  project or the export).

It goes through a named pipe that only your Windows user can open; there are no network ports. It cannot touch that
permission or the Windows file-picker windows. It is tested end to end with `node agent/live.e2e.ts`.

## With the installed app

`publicar.cmd` puts the console and the server in a single file (`primecut.mjs`) in `app\agent`, with the guides and
without the code. Node is **not in the installer**: the app opens and edits without it.
The first time it is needed (the agent, connecting an AI program or a video with code) the official one downloads by
itself (92 MB) and is checked against the SHA-256 published by nodejs.org. If the computer already has Node 24 or later,
that one is used; an older one is left as it is. The AI editor starts it in the background, without a window, when needed.

In **Configuración → Agentes**, when the permission is turned on the app offers to connect at once the programs it
sees on the computer (Claude Code, Codex, Gemini, Cursor, VS Code, OpenCode, Windsurf, Antigravity, Claude desktop),
and «Conectar» (Connect) does it one by one; it keeps a copy of the previous file. Node can also be set up
beforehand with the «Descargar» (Download) button (on Mac and Linux, the official package for that system). FFmpeg is only needed to analyze sample videos. The person
presses the buttons: the AI cannot.

## Using it inside this repository

Open the repository folder in your editor. The setup is already there:

| Editor or agent | File it reads | Instructions |
|---|---|---|
| Claude Code | `.mcp.json` | `.claude/skills/primecut` (English: `.claude/skills/primecut-en`) |
| Gemini CLI | `.gemini/settings.json` | `GEMINI.md` |
| Codex (CLI and IDE) | `.codex/config.toml` (the project must be trusted) | `AGENTS.md`, `.agents/skills/primecut` |
| OpenCode | `opencode.json` | `AGENTS.md`, `.agents/skills/primecut` |
| Cursor | `.cursor/mcp.json` | `AGENTS.md` |
| VS Code (Copilot) | `.vscode/mcp.json` | `AGENTS.md` |
| Any other | — | `AGENTS.md` and the console |

The first time, the editor usually asks whether you allow the `primecut` server.

**GLM (ChatGLM) and other models:** they are models, not editors. Use them inside Claude Code, OpenCode or Cline and
the same setup applies.

**ChatGPT on the web or the desktop app:** we have not confirmed that it lets you add a local server like this one;
what is documented is for servers published on the internet and partner plugins. With OpenAI models, use Codex.

## With any other AI

An AI can use Prime Cut Pro in three ways, from most to least convenient:

1. **MCP server** (most editors and agents): the command is `node agent/cli.ts mcp` (with the installed app,
   `node "%LOCALAPPDATA%\Programs\Prime Cut Pro\agent\primecut.mjs" mcp`). In JSON it is
   `{"mcpServers": {"primecut": {"command": "node", "args": ["path/to/agent/mcp.ts"]}}}`; `config <editor>` writes it
   for you.
2. **Console:** any agent that runs commands can use `node agent/cli.ts <command>`; `ayuda` lists them and each one
   returns JSON.
3. **Files only:** an agent that only reads and writes files can create a `.primecut` (JSON) following `primecut_guia`,
   but without seeing frames or exporting.

**In English:** with the `PRIMECUT_IDIOMA=en` variable or the `--idioma=en` argument, the MCP server gives its
instructions and the description of the `tools/list` commands and of each field in English, and `primecut_guia` returns
the translated guides available (`guia`, `recrear` and `acciones`, in `agent/skills/primecut-en`); the rest come in Spanish.
Command and field names do not change: they are the API. The English skill is `primecut-en`. The console stays in
Spanish.

The first thing to do is `diagnostico` (what works and what is missing), then `guia` (the method) and, if something
fails, `guia --tema problemas`. The reference for every command comes from `guia --tema herramientas` and cannot fall
behind: it is written from the commands themselves.

So that a model makes as few mistakes as possible, the commands accept whatever can be understood without doubt
(capitals, accents, numbers as text, a value where a list goes) and reject the rest with a message that says what was
expected and what to do. A test (`agent/robustez.test.ts`) sends junk data to every command and fails if any breaks
inside.

## Using it from any folder

Shows what to add to an editor's global setup:

```powershell
node agent/cli.ts config gemini
```

With `--escribir` it adds it for you and keeps a copy of the previous file. Editors: `claude-code`, `claude-desktop`,
`gemini`, `codex`, `opencode`, `cursor`, `vscode`, `windsurf` and `antigravity`.

With `--datos` it returns it as JSON (`{nombre, archivo, formato, bloque, orden, nota}`) without writing anything; that
is what the «Agentes» window uses. With `otro` it gives the generic block for any MCP client:

```powershell
node agent/cli.ts config codex --datos
node agent/cli.ts config otro --datos
```

Guides and skills are also read by name, without free paths (`instrucciones`, `primecut`, `estandares`, `lecciones`,
`promo-primecut`):

```powershell
node agent/cli.ts config --guia instrucciones
```

For the agent to also have the instructions, copy `agent/skills/primecut` (or `agent/skills/primecut-en`) to its skills
folder (for example `~/.claude/skills/`).

## The console

```powershell
node agent/cli.ts ayuda
```

```powershell
node agent/cli.ts plantilla promo C:\Videos\my-promo.primecut
```

```powershell
node agent/cli.ts logo C:\Videos\my-promo.primecut C:\Videos\logo.svg
```

```powershell
node agent/cli.ts abrir C:\Videos\my-promo.primecut
```

## Variables

| Variable | What for |
|---|---|
| `PRIMECUT_IDIOMA` | `en` for the MCP server in English |
| `PRIMECUT_APP` | Path to the app if it is not built here or installed |
| `PRIMECUT_SOUNDS` | Another sounds folder |
| `PRIMECUT_REMOTE_SOUNDS` | Another path for the on-demand sounds catalog (`sonidos-remotos.json`) |
| `FFMPEG`, `FFPROBE` | Paths to `ffmpeg.exe` and `ffprobe.exe` |
| `PRIMECUT_PROJECTS`, `PRIMECUT_BRANDS`, `PRIMECUT_RESOURCES` | Another folder for projects, brands or downloaded resources |
| `PRIMECUT_PIPE` | Another name for the open window's channel (tests) |

## Template sound

It is looked up first in your library (`Documents\Prime Cut Pro\Sonidos`) and, for the original audio, in the
repository's `audios-plantillas`. With a `sonidos-remotos.json` catalog, sounds are listed without having them and
downloaded on request (`primecut_biblioteca` with `listarSonidos` and `descargarSonidos`; the full guide is
`node agent/cli.ts guia --tema sonidos`).

## How it is made

`core.ts` uses the same model as the app (`ui/src/model`), so it writes normal projects. `layers.ts` translates the
layer description, `video.ts` analyzes references with FFmpeg and `render.ts` asks the app for frames (`--cuadros`
mode: it opens the project off screen, saves images and closes, without exporting). `tools.ts` defines each command
once; `mcp.ts` offers them over MCP (stdio) and `cli.ts` as commands. The tests:

```powershell
node --test agent/agent.test.ts agent/robustez.test.ts agent/remoteSounds.test.ts
```

There is also a skill to **make promos** in the style of Prime Cut's own: `agent/skills/promo-primecut`.

The skill is edited in `agent/skills/primecut/SKILL.md`; its copies in `.claude/skills` and `.agents/skills` must be
identical (the test checks it). The English edition lives in `agent/skills/primecut-en`.
