# When something does not work

First call `primecut_diagnostico` (console: `diagnostico`): it checks Node, FFmpeg, curl, the app, the connection to the window and the folders, and says how to fix what fails. Then look here for the message the command gave you.

## Errors when calling a command

| Message | What happened | What to do |
|---|---|---|
| `No existe la orden «x». ¿Quisiste decir «y»?` | Misspelled name | Use the name from the list (`primecut_guia` with topic `herramientas`). It is accepted without “primecut_” and with other capitalization. |
| `«orden» no tiene el dato «x». ¿Quisiste decir «y»?` | A field that command does not know | Look at its fields with topic `herramientas`. Names ignore case and accents: `Tamaño` works for `tamano`. |
| `Falta «proyecto» en «orden»` | A required field is empty or missing | Pass it. An empty string or one with only spaces counts as missing. |
| `«x» tiene que ser un número (llegó …)` | Text where a number goes | Numbers written as text (“5”, “2,5”) are fixed automatically; this shows up if they are not numbers. |
| `«x» tiene que ser una de estas: …` | A value outside the list | Choose one from the list; case and accents do not matter. |
| `«x» tiene que ser un objeto {…}` / `… es una lista, pero el JSON no es válido` | Malformed JSON | Check commas and quotes; pass the list as a list, not as text. |
| `Capa N de la lista («nombre»): …` | A layer of `primecut_capas` badly described | The message says which fields that layer type accepts; fix only that layer. Nothing from the list was saved. |
| `«orden» falló por dentro: …` | A code failure, not your data | Retry once; if it repeats, tell the person with the full message. |

Data failures do not change the file: you can fix and repeat without fear.

## The project

| Message | What to do |
|---|---|
| `No existe el proyecto …` | The path is wrong. `primecut_proyectos` lists the person's projects; `primecut_nuevo` creates one. |
| `El archivo de proyecto tiene que terminar en .primecut` | Only `.primecut` files are written. |
| `Ya existe …` | A project is never overwritten. Ask for another name or use `sobrescribir` only if the person asked for it. |
| A file `faltan: [...]` in `primecut_ver` or `primecut_revisar` | The media are not at that path: put the file in place or swap it for another with `primecut_capas`. |
| Something got worse after a change | `primecut_versiones` (list, compare, restore). Every change saves a copy first. |
| You changed a layer and the numbering changed | Layers are numbered as in `primecut_ver` and shift when you add or remove: read again, or use layer names. |

## The app

| Symptom | What to do |
|---|---|
| `No encuentro la aplicación` / `La aplicación compilada es antigua` | Install it or build it with `run.cmd`; or set `PRIMECUT_APP` to the .exe path. |
| `No se pudieron sacar los cuadros: …` | Look at the reason. If it says it does not respond, check that no other copy of Prime Cut Pro is working and retry with fewer seconds. If a .dll is missing, build it again in that folder (preferably outside Temp: Windows cleanup empties it). |
| `La persona tiene apagado el control por IA` / no connection | Settings → Agents → “Allow an AI to use this app” (on by default). Meanwhile, work on files. |
| `La persona cambió algo mientras trabajabas` | The person touched the open project: read it again with `primecut_ver` and repeat. |
| A click does nothing in `primecut_en_vivo` | Take a `captura` before and after every action; use `controles` for the exact button name; the wheel scrolls what does not fit. |
| Windows file-picker dialogs | They cannot be used: add files with `importar` or `primecut_agregar_medio`. |

## Seeing and comparing

- **The sheet comes out black or empty:** the project has nothing in those seconds; look at `primecut_ver` for each layer's times.
- **`primecut_fidelidad` gives a low score but it looks similar by eye:** if the original has photos or videos you do not have, those seconds always score lower. Look at them with `primecut_comparar` before “fixing” them.
- **The motion is not visible:** a sheet is still frames. Ask for consecutive frames (`desde`, `hasta` and `cadaCuadros: 1`) or those from `primecut_cadencia`, one per image.
- **A by-eye measurement does not add up (a gradient, a circle, a line, an edge):** `primecut_ajustar` gets it with subpixel numbers and in the layers' units.

## Downloads, brand and export

- `primecut_traer` rejects programs, web pages and addresses of the machine itself: look for the direct address of the photo, video or sound (ending in .png, .jpg, .mp4…).
- `primecut_marca` does not find a brand: `listar` says which exist. Colors are `#rrggbb` and the font one from the catalog (`primecut_catalogo`, “fuentes”).
- Exporting takes time: `primecut_estimar` gives the order of magnitude. Blurs are the expensive part; for a test, a short stretch or 720.
- If the window crashes while exporting (“This page is having a problem”, almost always out of memory), it comes back by itself with the project: close other programs or export at a smaller size (1080p instead of 4K).
- Export only when the person asks.

## If none of this helps

Tell the person which command you used, with what data and the exact message. If you have access to the code, `agent/skills/primecut/ampliar.md` explains how to extend the app.
