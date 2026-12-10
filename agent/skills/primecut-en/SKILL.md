---
name: primecut-en
description: Create and edit Prime Cut Pro video projects (.primecut) and recreate reference videos as editable layers (shapes, text, photos, animated pieces, keyframes and sound) through the `primecut` MCP server or the `node agent/cli.ts` console. Use it when someone shares a video to recreate, or asks for a video, ad, promo, intro, reel, carousel, animated notifications or changes to a Prime Cut Pro project. English edition of the `primecut` skill.
---

# Prime Cut Pro for agents (English)

A video editor for Windows. You build the project (`.primecut`), look at the result, fix it and, only when asked, export it; the person polishes it in the app. You work on a **file** or on the **open app**.

**About names.** Tools, parameters and layer properties keep their Spanish names (`primecut_capas`, `proyecto`, `en`, `hasta`, `ancho`, `letra`…): they are the API and stay the same in every language. Start the MCP server with `PRIMECUT_IDIOMA=en` (or the `--idioma=en` argument) and the server instructions, the tool descriptions and the parameter descriptions come in English, and `primecut_guia` returns the English guides when they exist (`guia`, `recrear` and `acciones`; the others are in Spanish).

## Start here

- **MCP**: use the `primecut_*` tools. `tools/list` brings the **compact profile** (the essentials plus `primecut_mas`, the gate that lists, explains or runs any other tool). Calling a tool by name works even if it is not in the list. With `--todas` (or `PRIMECUT_MCP_TODAS=1`) you get the full list.
- **Console**: `node agent/cli.ts ayuda` (in the installed app, `node "%LOCALAPPDATA%\Programs\Prime Cut Pro\agent\primecut.mjs"`). Lists with `|`; `\n` is a line break. The console speaks Spanish.
- **Starting a video**: read ONLY `primecut_guia` with `tema: "recrear"`. For detail, `recrear-detalle`; for fewer steps, `rapido`.
- **If something does not respond**: `primecut_diagnostico` and `tema: "problemas"`.
- **Detail of any tool** (fields and types, always current): `primecut_guia` with `tema: "herramientas"` and, for one tool, `herramienta: "primecut_capas"`.

## Recreating a video: draft → fix → review

1. **Draft** with `primecut_borrador {video, proyecto}` (1 to 4 minutes): it builds what can be measured automatically (backgrounds, shapes and their motion, orbs, icons, dot fields, texts with their second, and audio) and lists what is missing in `porHacer`.
2. **Fix** while looking with `primecut_comparar`: the `porHacer` items, misread texts, fonts and missing pieces (`primecut_catalogo`, `primecut_crear_pieza`). Before animating, `primecut_cadencia` tells which frames bring a new image (many 60 fps videos are animated at 12, 16 or 24) and where the cuts are: measure and compare those exact frames (`cuadros`).
3. **Review** with `primecut_revisar {proyecto, referencia}` until it passes, four rounds at most; finish with `primecut_fidelidad`.

With other agents: `primecut_estudiar` (the whole video in one call), `primecut_escenas` (one project and one brief per scene) and `primecut_unir`. The manual route (analyze → measure → sampler → layers → track → compare) is in `recrear`.

## Tools (all of them stay available)

- **Guide and status:** `primecut_guia`, `primecut_diagnostico`, `primecut_mas`.
- **Reference:** `primecut_borrador`, `primecut_analizar_video`, `primecut_estudiar`, `primecut_cuadros_video`, `primecut_cadencia`, `primecut_ajustar`, `primecut_medir`, `primecut_seguir`, `primecut_color`, `primecut_audio_del_video`.
- **Project and editing:** `primecut_nuevo`, `primecut_plantillas`, `primecut_desde_plantilla`, `primecut_proyectos`, `primecut_abrir`, `primecut_ajustes`, `primecut_duracion`, `primecut_ver`, `primecut_capas`, `primecut_crear_pieza`, `primecut_agregar_pieza`, `primecut_agregar_texto`, `primecut_agregar_medio`, `primecut_cambiar`, `primecut_quitar`, `primecut_logo`, `primecut_logo_sin_fondo`, `primecut_intro_logo`, `primecut_en_vivo`.
- **Catalog and library:** `primecut_catalogo`, `primecut_muestrario`, `primecut_pieza`, `primecut_referencia`, `primecut_biblioteca`, `primecut_marca`.
- **Internet:** `primecut_web` (search, read pages, free fonts), `primecut_traer`.
- **What the app does:** `primecut_acciones`, `primecut_quitar_fondo`, `primecut_exportar`, `primecut_lote`, `primecut_estimar`, `primecut_variantes`, `primecut_paquete`, `primecut_versiones`, `primecut_intercambio` (XML/EDL), `primecut_servidor` (the app in a browser).
- **Interfaces, SVG and Lottie:** `primecut_interfaz`, `primecut_svg`, `primecut_lottie`.
- **Organize and animate:** `primecut_organizar`, `primecut_estados`.
- **Look and review:** `primecut_ver_cuadros`, `primecut_comparar`, `primecut_revisar`, `primecut_fidelidad`.
- **Scenes in parallel:** `primecut_escenas`, `primecut_unir`.

## Guide topics

`primecut_guia` with `tema:` returns the short topic. Topic names are Spanish; in English mode `guia`, `recrear` and `acciones` come in English and the rest in Spanish.

- `recrear` — short route and what is forbidden. **Start here.**
- `recrear-detalle` — faithful to the reference, step by step and what to look at.
- `rapido` — fewer steps and less context.
- `lecciones` — master prompt and measuring the reference; `lecciones-tipografia`, `lecciones-texto`, `lecciones-exportar`.
- `acciones` — everything the app does with `primecut_acciones`: subtitles, cutting, covering and tracking a face, pinning to a moving screen, cleaning, 360, timelines, sound, export.
- `estandares` — timings, entrances and composition with numbers.
- `tecnicas` — recipe book (curves, stagger, kinetic titles, transitions, labels, logos).
- `formato` — what a `.primecut` file looks like.
- `problemas` — each error and its fix.
- `piezas` — motion graphics catalog by family (generated).
- `sonidos` — sounds and music in the library.
- `capas` — layer types, properties, keyframes and animation; `capas-3d`, `capas-animadores`, `capas-avanzado` (materials, masks, transitions, cut-out VFX).
- `personas`, `biblioteca`, `plugins`, `grupos`, `montar`, `en-vivo`, `fallos`, `revisar`, `saber`, `limites`, `crear`, `crear-ejemplos`, `interfaces`, `svg`, `lottie`, `internet`, `catalogo`, `animar`, `exportar-y-letras`.
- `ampliar` and `desarrollo` — only with the repository code.

## Units

- `en`, `hasta`: seconds of the video. So is the `en` of each key in `claves` and `animar`: they are not counted from the layer.
- `x`, `y`: **center** of the layer, 0 to 1 of the width and the height (0.5, 0.5 is the middle).
- `ancho`, `alto` of a shape and `letra` of a text: **fraction of the frame HEIGHT**. The full width is 0.5625 in 9:16, 0.8 in 4:5, 1 in 1:1 and 1.778 in 16:9.
- From pixels of a `W×H` frame: `x = px/W`, `y = py/H`, `ancho = widthPx/H`, `alto = heightPx/H`, `letra ≈ capitals × 1.35 / H`.

## Rules that are never skipped

- **No crops or frames of the reference video** as images, logos or textures: everything is rebuilt with editable layers and pieces. If a piece is missing, `primecut_crear_pieza`; `FALTA: …` only for the impossible.
- **Measure, do not guess**: at least 10 frames per second, colors with `primecut_color`/`primecut_medir`, fonts with `agent/utilidades/comparar-fuentes.py`.
- **Really look**: `primecut_ver_cuadros` and `primecut_comparar` in the middle of every gesture and scene change.
- **Export only when asked.** It never overwrites.
- **Do not delete projects or change the person's settings** without permission. In the open app, a new job is created with `primecut_en_vivo` order `nuevo` and you work on `"proyecto": "abierto"`.
