<!-- fuente: ui/public/agentes.md c14f67a1a27b -->
# Prime Cut Pro in the browser: guide for AI agents

> English: Prime Cut Pro is a video editor. An AI agent that drives a browser controls it through `window.primecut`
> (same orders as the Windows app's AI channel; orders and messages are in Spanish). Two ways: the **full app** served
> to the browser on this PC (`node agent/cli.ts servidor`, real projects, FFmpeg export) or the limited **web demo**.

An AI that drives a browser (Claude in Chrome, Playwright, an agent's browser…) uses the editor in two ways,
and it is best to mix them:

1. **Like a person**: look at the screen and click. Every button has a name (`aria-label` or text).
2. **With commands**: `await window.primecut.orden({ orden: '…', ... })`, the same ones the Windows app receives over its
   AI channel. They return JSON or throw an `Error` with the reason in Spanish.

```js
await window.primecut.orden({ orden: 'estado' })   // what is open, the cursor and the whole project in «datos»
window.primecut.ordenes()                           // the orders that work here
window.primecut.aplicacion                          // true: the real program; undefined: the web demo
```

## The whole program, served to your browser

With the app installed (or this repository built), in a console on the same machine:

```
node agent/cli.ts servidor              # says the address: http://127.0.0.1:PUERTO/?clave=…
node agent/cli.ts servidor --parar      # or close its small window
```

Without a console: in the app, **Settings → Agents → “Serve”** starts it and lets you copy or open the address
(and “Stop” closes it). With MCP, the `primecut_servidor` tool (`accion`: arrancar, estado or parar).

Open the full address (the key is stored in a cookie for that tab; without it, it answers 403) and you will have the
real app: “Your projects”, autosave, FFmpeg, automatic subtitles, voice, background removal,
sounds and export. It only listens on 127.0.0.1 and serves **one tab at a time**: the last one opened replaces the
previous one. It can be used with the normal app open at the same time: they share “Your projects”, so do not touch the
same project in both.

In addition to the commands in the table below:

| Order | What it does | Example |
|---|---|---|
| `proyectos` / `abrir` / `nuevo` | Lists “Your projects”, opens one by `id` or creates one | `{ orden: 'nuevo', nombre: 'Promo' }` |
| `importar` | Adds videos, photos or audios from the machine to the project, by path | `{ orden: 'importar', rutas: ['C:\\videos\\toma.mp4'] }` |
| `abrirArchivo` | Opens a `.primecut` from any folder | `{ orden: 'abrirArchivo', ruta: 'C:\\…\\video.primecut' }` |
| `guardar` | Saves now (it saves itself anyway) | `{ orden: 'guardar' }` |
| `biblioteca` | The personal library: read, add, replace | `{ orden: 'biblioteca', accion: 'leer' }` |
| `acciones` + `exportar` | Exports with FFmpeg to a folder, no windows | `{ orden: 'acciones', acciones: [{ accion: 'exportar', nombre: 'promo', carpeta: 'C:\\salida' }] }` |

`acciones` also transcribes, adds subtitles, narrates with the Windows voices, removes silences, stabilizes, removes the
background, covers and tracks a face (`taparZona`), pastes an image onto a moving screen (`seguirSuperficie`), cleans
noise (`limpiarVideo`), rotates a 360 video (`video360`) or handles several timelines (`lineaDeTiempo`): a misspelled action answers with all that exist. Windows dialogs (choosing files, “Save
as”) open on the desktop, which an AI cannot reach: use `importar` and `exportar` with `carpeta`. What is dropped
or chosen in the tab is uploaded and ends up in `Documentos/Prime Cut Pro/Subidos desde el navegador`. To create videos
from scratch in layers or recreate a reference video, the `primecut` MCP server is better (`node agent/cli.ts mcp`).

## The web demo

<https://primecutpro.vercel.app/demo>: the same interface, without the app behind it. Wait about 10 seconds when it opens
(the brand intro plays). No saving projects (it is lost when the tab closes), saved projects, automatic subtitles,
voice, background removal, library sounds, the agent or FFmpeg: “Export” records the video while it
plays (MP4 or WebM, at the viewer's size) and takes as long as the video lasts. The commands that depend on the app
answer that they only work in it.

## The commands (in both)

| Order | What it does | Example |
|---|---|---|
| `estado` | Screen, cursor, duration, what is selected, warnings and, with a project, `version` and `datos` (the project as JSON) | `{ orden: 'estado' }` |
| `controles` | The visible buttons and fields, with their name and their center in pixels | `{ orden: 'controles' }` |
| `donde` | The center of a control by its name (`n` if there are several alike) | `{ orden: 'donde', nombre: 'Plantillas' }` |
| `ir` | Moves the cursor to a second | `{ orden: 'ir', en: 3.5 }` |
| `reproducir` / `pausar` | Plays or stops | `{ orden: 'reproducir' }` |
| `seleccionar` | Chooses layers (numbers as in `estado`) or nothing | `{ orden: 'seleccionar', capas: [1, 2] }` |
| `poner` | Replaces the whole project with the one you pass. With `base` (the `version` you read), it fails if the person changed something meanwhile | `{ orden: 'poner', proyecto: datos, base: version }` |
| `acciones` | What the buttons do, as a list: cut, delete, duplicate, trim, freeze, reverse, split screen, tracks, group… | `{ orden: 'acciones', acciones: [{ accion: 'cortar', en: 2 }] }` |
| `deshacer` / `rehacer` | Like Ctrl+Z and Ctrl+Y | `{ orden: 'deshacer' }` |
| `distribucion` | Where each window panel goes (view only) | `{ orden: 'distribucion', id: 'reels' }` |
| `cargar` | Opens a `.primecut` project you already have as JSON | `{ orden: 'cargar', proyecto: {...}, id: 'mio' }` |

Screenshots, clicks and keyboard you do with your browser tools; `donde` and `controles` say where
each thing is.

## How a video is made

- **With a template**: click “Templates” at the top and a card. Then change texts, colors and photos in the panel on the
  right, or read the project with `estado`, change `datos` and send it back with `poner`.
- **With the modules**: Text, Graphics (940 animated pieces), Shapes, Transitions, Effects, Materials,
  Animations… They are added by clicking their card, just like a person.

The project format, the pieces and the motion techniques are in the repository's skill (public):
<https://github.com/Willksoft/primecut/tree/main/agent/skills/primecut>. The Windows app is free:
<https://primecutpro.vercel.app/descargar>.
