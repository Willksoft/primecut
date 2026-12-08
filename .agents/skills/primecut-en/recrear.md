# Recreating a motion graphics video (short route)

Read **only this guide** to start. The others (`lecciones`, `estandares`, `tecnicas`, `piezas`, `formato`) are for reference when needed: do not dump them into the context. Tool and parameter names are Spanish: they are the API.

## Start with the draft

1. `primecut_borrador {video, proyecto}` (1–4 min): builds backgrounds, shapes with their motion, orbs, icons, dot fields, texts with their second, and the audio. **It is the base: do not redo it or use `reemplazar`**, and do not measure again what already came out right.
2. `primecut_cadencia {video}`: which frames bring a new image, the cuts and the rhythm of each stretch. If it runs at 12, 16 or 24 images per second, measure each image once (its first frame) and put the keys there, held until the next one (`curva: "mantener"`, half a frame earlier; `constante` is linear); in transitions and gestures, every frame.
3. Look with `primecut_comparar {cuadros:[…]}` (exact frames; `zona` zooms into a detail and its «mover» says how far to shift it; with `tinta: true` on a text, its `letra`, weight and spacing) and fix with `primecut_cambiar`, `primecut_quitar` and `primecut_capas`: first `porHacer`, then misread texts, fonts and whatever is missing. Several layers at once: `primecut_ver {capas:[…]}`.
4. `primecut_revisar {proyecto, referencia}` and fix until it **passes**, four rounds at most. Finish with `primecut_fidelidad`.
5. With `pantallaGrabada` (a filmed screen) the set is already built: work scene by scene on each `Pantalla N` (`recrear-detalle`).

Stop chasing the number when the average rises less than **0.005 SSIM**; give it no more than **a quarter** of the time. First order, timing, texts and colors. To split scenes between agents: `primecut_estudiar`, `primecut_escenas` and `primecut_unir`.

## Forbidden

- **No crops, screenshots or frames of the reference video** as images, logos, interfaces or textures. Everything is rebuilt with texts, shapes, pieces, materials and catalog photos so it stays editable.
- If a piece is missing, **create it** with `primecut_crear_pieza` (guide `crear`). If something cannot be rebuilt even then, **say so** and note it in the project's `LEEME` as `FALTA: …`.

## By hand (if the draft does not help, or to redo a scene)

1. **Analyze** (`primecut_analizar_video`) and write one line per scene (start, end, what is seen, what moves). If the content sits in a frame, always use the same `recorte`.
2. **Measure** with `primecut_medir` (center, size, colors, corners, type) and `primecut_cuadros_video` sheets with the cadence `cuadros`.
3. **Fit with numbers** with `primecut_ajustar` (through `primecut_mas` if you do not see it): `degradado` gives stops and bands; `circulo`, center and radius at subpixel, soft edge and fill; `lineas`, a grid with its opacity; `bordes`, cards with their blur.
4. **Pick pieces by sight** with `primecut_muestrario`, not by name. Search before drawing (app logo: `nv-appicon` with `fondoDeLaPieza: false`; line icon: shape `icon-…`; iOS widgets: `wg-…`, guide `interfaces`).
5. **Create the project** with the video's format (`primecut_nuevo`) and its audio (`primecut_audio_del_video` + a `sonido` layer).
6. **Build one scene at a time** with `primecut_capas`: background first, a `nombre` on every layer, no overlapping scenes. Loose shapes and texts for whatever can be drawn; pieces only for what cannot.
7. **What moves**, with `primecut_seguir` (initial box): it returns ready `claves` and warns if it loses the target.
8. **Compare the scene** with `primecut_comparar` on its frames and fix with `editar`; at the end, `primecut_revisar` on the whole project.

## Units

- `en`, `hasta`: seconds of the video. So is the `en` of each key in `claves` and `animar`: they are not counted from the layer.
- `x`, `y`: **center**, 0 to 1 of the width and the height.
- `ancho`, `alto` of a shape and `letra` of a text: **fraction of the HEIGHT**. The full width is 0.5625 in 9:16, 0.8 in 4:5, 1 in 1:1 and 1.778 in 16:9.
- From pixels of a `W×H` frame: `x = px/W`, `y = py/H`, `ancho = widthPx/H`, `alto = heightPx/H`. `propiedades.desenfoque`: sigma in heights.

## Known traps

- Do not measure at 4 frames per second: every cadence image, and frame by frame in each gesture.
- Almost nothing is linear: entrances decelerate (`[0.16,1,0.3,1]`), exits accelerate; stagger entrances 0.05–0.15 s.
- `x` and `y` stay between 0 and 1: to move something out of frame use the offset in `claves`.
- Texts must not overlap: check widths and line breaks.
- No hard cuts where the original has a transition, and no transition where it cuts hard.
- Measure colors and fonts; do not guess them. Fonts are matched with `comparar-fuentes.py`.
- Respect the take's audio; you cannot hear it: do not claim it sounds good.
- If you export (only when asked), look at frames of the exported file and mind the disk.
- At most 64 tracks in a project and inside each compound clip: split big groups into several compounds.
- A hard camera or key cut: two keys one millisecond apart (seconds are rounded to milliseconds).
