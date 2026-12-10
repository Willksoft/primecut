# Exporting, script-built projects and motion graphics

## 6. Exporting

- **Exporting with the engine is slow with many animated layers**: each layer is processed separately at about **4 frames per second**. A 41 s video with ≈ 150 layers took more than 25 minutes without finishing. `primecut_estimar` **falls far short** in those cases (it said 95 to 252 s).
- **Fast route**: with **three or more graphics layers** (videos underneath too) the interface composes each frame with the viewer's code and the engine only encodes: that video, **1 min 49 s**; a marked range too. It runs by itself; if it fails it warns and falls back to the engine. With `.cube` color tables, GIF, another frame shape or a queue, the engine is used.
- To measure a slow export: the `PRIMECUT_TRACE=<ruta>` variable logs each ffmpeg call with its duration at that path.
- **Disk**: the lossless intermediates of the video shots (gbrap) take **several GB**: with 2.5 GB free it failed (`No space left on device`) after 12 minutes. Check the space **before** (`df -h`) and export at 720×1280 if the original is 720.
- **Do not interrupt an export halfway**: it leaves a `.primecut-<id>` of **gigabytes** in the output folder (2.7 GB the first time). Delete it if unneeded.
- A relative `--carpeta` is resolved **from the project's folder**, not from where you run (once the output ended up in a same-named folder). Always use absolute paths.
- Pass a generous `--minutos` (the default runs out). If it says “It was not exported. Missing <file>”, a media path points to something gone: check `media` in the `.primecut`.
- Look at frames **of the exported file** (FFmpeg contact sheet) and measure its audio before accepting.
- **If you run out of disk**, delete only your own things (intermediates and caches that regenerate), never the person's data; note: deleting files linked with others does not free space.

## 7. Script-generated projects

- For a video with many layers, a **script** that builds the layer list and applies it with `primecut_capas` is better than editing by hand: it is redone with a single change. Create the project with `nuevo` + `ajustes` (`fps`), apply layers with `capas`.
- `capas --reemplazar` **does not clean the `media` list**: it accumulates old entries (paths of deleted working copies). For a clean project, delete it and create it again.
- The cutout analysis leaves a backup `.primecut.antes` next to the project: there is no need to keep it.
- **The person's video can have cuts of its own**: look for them before choosing `desde`, or the previous take slips in.
- Example photos `muestra:` / `cara:` (`fotos` catalog) where the original has photos of people; say which ones you replace. Other people's brands and names, generic.

## Motion graphics (pieces, animated text, interfaces; with or without video)

Everything above also applies **without a person or take**: a pure animation video follows the same rules (measure at 10 frames per second or more, compare real frames, say what ended up different). Specific to motion graphics:

- **Fonts are replicated too.** In a loose text, `fuente` on the `texto` layer. In a **piece** (`tx-*`, buttons, cards, notifications…) the font of all its texts is set with `fuente` on the `pieza` layer (`web:…`, from the catalog or `sys:`; empty = the piece's own). Each catalog piece comes with its own factory font: if the original uses another, change it; if you do not know which, identify it with `comparar-fuentes.py` (“Fonts” section). `primecut_ver` with `capa` tells you the `fuente` it has.
- **Measure each gesture frame by frame**: position, size, rotation and opacity in each frame of the entrance. With those numbers extract the curve: turn the position into progress from 0 to 1 and compare it with the catalog's (`primecut_catalogo` with `que: "curvas"`; the usual ones: enters braking `[0.16,1,0.3,1]`, exits accelerating, what bounces overshoots `[0.34,1.56,0.64,1]`). Almost nothing is linear. Stagger entrances by 0.05 to 0.15 s.
- **Prefer animators to chopping by hand**: “each letter, word or line” is done with `animadores` (unit, order, tied entrance or exit, loops), not with one layer per letter.
- **Loose layers named “Group: part”** (“Grupo: parte”; shapes and texts, not packaged pieces when possible): this way each group enters the library by itself, which is what is asked of every project. Pieces only for what is not drawn with shapes (specks, icons, particles, animated buttons).
- **Glass**: for glass panels use `material` (`cristal` or `desenfocado`); `relleno: 'cristal'` on a shape barely paints with little alpha.
- **Liquid glass**: it also blurs what is behind it (1.8% of the height by default; in projects saved with the earlier value, 0.4%, it is raised by itself). If you want less, lower “Blur of what is below” in the material; at 0 it is a transparent plastic and does not look like glass.
- **Fluidity**: motion blur on whatever moves and a transition (adjustment layer) at each screen change; if the original cuts hard, cut hard.
- **Each scene ends where the next begins** (64 layers fit at once) and child layers (`sigue`) start with the parent.
- **What cannot be copied**: photos and 3D renders not in the catalog (replaced with `muestra:`/`cara:` or shapes), hand-made or house dot mosaics, readable QR codes, drawn italics. Say so at the start. Measured fidelity of recreated videos was 0.4 to 0.8 (SSIM): highest for text on a plain background.
- **You recreate the video, not the logo or the name**: other people's brands and names, generic, except for the person's own use with the files they provide.

## 8. How to work with the person

- Do it **in full** and right the first time: every part and quantity asked for. What cannot be done, at the start.
- Listen to what they **point out**: “the colored texts have a filter” was a clue, and it was measured before answering. If you do not find what they see, say so and offer to test.
- If they asked **not to use subagents**, do it yourself. If you use them, **check yourself** what they deliver (a tool schema and absolute paths slipped past them).
- **Do not export** unless they ask, and do not publish or share anything unless they ask.
- Answer in Spanish, short: what was done, what was not verified and **one** question if needed.

## Recreating Instagram reels without people (tools/instagram)

- Each reel has its generator `tools/instagram/<código>.mjs` (uses `lib.mjs`): text styles with font, color, gradient, blend and entrance; `txt(...)` events with times measured at 10+ frames per second; and `transicion(...)` for shot changes (adjustment layer “Transición X: efecto” plus an optional veil).
- It is saved as a ready-made project in `ui/src/model/instagram/<código>.json|.ts` and registered in `index.ts` (newest first). The library takes from there, by itself, the texts (with their blend mode), transitions, backgrounds and animations.
- Layers named “Guía: …” (guide) do not go to the library; those named “Transición …” go to the Transitions category.
- Sizes: `tf: 1.5` and adjust each text by comparing widths with the original. Windows OCR fails on styled letters: transcribe by hand from the sheets.
- People are omitted and the backgrounds are color gradients, not the recording.
- What comes out of a reel (texts with blend, transitions, elements) can also be saved as your own library (`primecut_biblioteca`: `guardarTransicion`, `guardarElemento`, `guardarEstiloDeTexto`…), with no code registration, and passed along with `exportar` / `importar`. If the reel has a camera or light effect that does not exist, it can be defined as a **new effect with formulas** (`guardarEfectoNuevo`) over the engine's numbers (`numerosDeEfecto`) instead of asking for code; the template's photos travel as `mi-img:…` and the videos and sounds, in the `.zip` package (`exportar` to a `.zip` file).
