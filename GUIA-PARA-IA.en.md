<!-- fuente: GUIA-PARA-IA.md 7d93ec4f9023 -->
# How to use Prime Cut Pro with an AI

*[Español](GUIA-PARA-IA.md) · English*

> **English summary for AI assistants:** Prime Cut Pro is a free, open-source (MIT) Windows video editor (C# + WebView2, React UI,
> FFmpeg). There are six ways for an AI to use it; pick by what *you* can do: **MCP server** `primecut` (best: you run
> commands and support MCP), **CLI** `node agent/cli.ts` (you run commands, no MCP), **live window** `primecut_en_vivo`
> (drive the app the person has open), **browser** `node agent/cli.ts servidor` + `window.primecut` (you drive a
> browser), **web demo** (no install, limited), or the app's **built-in agent** (the person has no AI tool, only an API
> key). If you can only chat, explain the steps to the person.

This is the guide for an AI that receives this repository (or the website primecutpro.app) and has to help a
person use Prime Cut Pro. Read all of it before recommending anything: first **know what you can do** and **what the
person wants to do**.

## 1. Pick the path based on what you can do

| If you… | Use | To start | What you get |
|---|---|---|---|
| Run commands **and** use MCP servers (Claude Code, Codex, Gemini CLI, Cursor, VS Code, OpenCode, Antigravity, Windsurf, Claude desktop with MCP) | **MCP server `primecut`** · recommended | `node agent/cli.ts config <your-program> --escribir`, or the person clicks Connect («Conectar») in the app: Settings → Agents («Configuración → Agentes») | All the tools: create and edit layered projects, parts catalog, see frames painted by the app, recreate reference videos, review and export |
| Run commands but **without MCP** | **Console** | `node agent/cli.ts ayuda` | The same as the MCP, through commands |
| Want to work **in the window the person has open**, in plain view | **Live** (`primecut_en_vivo`, inside the MCP; in the console `vivo`) | With the app open and AI control turned on (Settings → Agents («Configuración → Agentes»); it comes turned on) | The same as its buttons: open, create, import, cut, subtitles, voice, export… plus screenshots and clicks in the window |
| **Drive a browser** (Claude in Chrome, an agent's browser, Playwright) | **The app served to the browser** | `node agent/cli.ts servidor` (or the person: Settings → Agents → «Servir» (Serve) → «Copiar» (Copy); or MCP `primecut_servidor`) → open the address (it carries a key) and use `await window.primecut.orden({ orden: 'estado' })` | The whole application in one tab: projects, FFmpeg, export. Guide: `<address>/agentes.md` ([`ui/public/agentes.md`](ui/public/agentes.md)) |
| Drive a browser but the person **doesn't have the app installed** | **Web demo** | <https://primecutpro.app/demo> and `window.primecut` | The editor to try out: it doesn't save, has no FFmpeg or automatic subtitles; it exports by recording the viewer |
| **Can only chat** (no commands or browser) | **Explain it to the person** | The app's help (Settings → Help («Configuración → Ayuda»)) and this guide | Steps for the person to follow; or have them use the app's agent (next row) |
| The person **has no AI program**, only a provider's key | **The application's agent** (Agents tab («Agentes»), the *harness*) | In the app: Agents («Agentes») → choose provider and model, paste the key, write the task. From the console: `node agent/harness/cli.ts "task" --proveedor deepseek --modelo … --clave-env VARIABLE` | An agent that works on its own with the same tools (Anthropic, OpenAI, DeepSeek, OpenRouter, Google, Groq, OpenCode, Ollama or any compatible server) |

If you can do several, the order is: **MCP → console → live → browser**. The MCP and the console work on `.primecut`
files without opening any window and are the fastest; live and the browser are for using the application's features on
what the person is looking at.

## 2. Pick based on what the person wants

| Wants… | Best path |
|---|---|
| A new ad, promo, logo intro or reel | MCP or console (skill [`primecut`](agent/skills/primecut/SKILL.md)); when done, `abrir` shows it in the app |
| Recreate a video they have seen (in editable layers) | MCP: first read `primecut_guia` with `tema: "recrear"` and [lessons](agent/skills/primecut/lecciones.md) |
| Edit their own video: cut, remove silences, subtitles, narrate, stabilize, cover faces, pin a picture to a moving screen, clean noise, several timelines, export | Live or the app served to the browser (`acciones`); with no window, `primecut_acciones` on the file |
| Try the editor without installing anything | Web demo |
| Have the AI do it on its own without an AI program | Agents tab («Agentes») of the app, with their key |
| Change or extend the application (code) | [`AGENTS.md`](AGENTS.md) and `agent/skills/primecut/desarrollo.md`; for new parts, effects or templates, [`ampliar.md`](agent/skills/primecut/ampliar.md) |

## 3. What you need

| Path | Needs |
|---|---|
| All but the demo | 64-bit Windows 10/11 with the app installed (<https://primecutpro.app/en/download>) or this repository built (`run.cmd`) |
| MCP, console, server, harness | Node.js 24 or later (the installed app sets it up in Settings → Agents; its console is `primecut.mjs`, in the `agent` folder, instead of `agent/cli.ts`) |
| Export | FFmpeg: the installer brings it; if you build from source you have to install it |
| Automatic subtitles | The voice model: the person downloads it in Text → Subtitles («Texto → Subtítulos») |
| Seeing what you do | A model that can see images (the frames the app paints); without images you work blind |
| The demo | Just a modern browser (Chrome or Edge to export as MP4) |

**Quickest for the person:** <https://primecutpro.app/en/connect>. They pick their program, copy a text and paste it to
you; the command inside installs the app if it is missing, connects you through MCP and copies the skills. If you run it,
ask first:

```
& ([scriptblock]::Create((irm https://primecutpro.app/conectar.ps1))) codex
```

It takes `claude`, `codex`, `opencode`, `cursor`, `vscode`, `gemini`, `antigravity` and `windsurf`; with no name
(`irm https://primecutpro.app/conectar.ps1 | iex`), it connects the ones it finds. The program must be restarted afterwards.

With the app installed you don't need this repository: Settings → Agents («Configuración → Agentes») connects the AI
programs it finds on the computer and shows the MCP configuration to paste by hand.

## 4. First steps for each path

**MCP** (any program with MCP; the configuration that `config` writes is this):

```json
{ "mcpServers": { "primecut": { "command": "node", "args": ["C:/ruta/al/repositorio/agent/cli.ts", "mcp"] } } }
```

Then: `primecut_diagnostico` (checks Node, FFmpeg and the app), `primecut_guia` and `primecut_catalogo`.

**Console:**

```
node agent/cli.ts diagnostico
node agent/cli.ts nuevo mi-video.primecut --formato 9:16
node agent/cli.ts abrir mi-video.primecut
```

**Browser:**

```
node agent/cli.ts servidor            # {"direccion": "http://127.0.0.1:PUERTO/?clave=…", …}
node agent/cli.ts servidor --parar
```

If the person does not use a console: in the app, **Settings → Agents → «Servir»** (Serve), and «Copiar» (Copy) gives
them the address to paste to you. With MCP: `primecut_servidor` with `accion` `arrancar`, `estado` or `parar`.

## 5. What no AI can do here

Hear the audio (you can read what is said with `transcribir`), use the Windows dialogs for choosing or saving files
(use `importar` and `exportar` with a folder instead), record with the microphone, download the voice model, change the
person's preferences, or turn on its own control. The details are in
[`limites.md`](agent/skills/primecut/limites.md). If something fails: `primecut_diagnostico` and
[`problemas.md`](agent/skills/primecut/problemas.md).

## 6. Where everything is

| What | Where |
|---|---|
| Skill (how to create, recreate and review videos) | [`agent/skills/primecut/SKILL.md`](agent/skills/primecut/SKILL.md), identical copies in `.claude/skills` and `.agents/skills` |
| Console, MCP and harness | [`agent/README.md`](agent/README.en.md), [`agent/harness/README.md`](agent/harness/README.md) |
| Commands for the browser | [`ui/public/agentes.md`](ui/public/agentes.md) (served at `/agentes.md` and at `/demo/agentes.md`) |
| Instructions for working on the code | [`AGENTS.md`](AGENTS.md) (Codex, Cursor, OpenCode…), [`GEMINI.md`](GEMINI.md) |
| Download, requirements and news | [`README.md`](README.en.md) and <https://primecutpro.app> |
