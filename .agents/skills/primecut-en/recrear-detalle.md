# Recreating a video: detail and method

## Recreating a reference video

**At the start, read ONLY `primecut_guia` with `tema: "recrear"`** (`agent/skills/primecut/recrear.md`): the short route, the units, the traps and what is forbidden. Consult the other guides when needed.

**No crops, screenshots or frames of the reference video** as images, logos, interfaces or textures: everything is rebuilt with texts, shapes, pieces, materials and library photos so that it stays editable. If the catalog has no piece, **create it** with `primecut_crear_pieza` (guide `crear`): a short script that is saved in the project, edited and exported like any other. `FALTA: …` ("missing") is left only for what cannot be done even so (warping the video underneath, generating sound…). Before building a texture, look for the piece with `primecut_muestrario`.

You need to be able to see images. Work in a folder of the person's, not in a temporary one.

1. **Analyze:** `primecut_analizar_video`. Look at the whole sheet. If what matters sits inside a frame (a phone, a mockup), repeat with `recorte` and always use that same crop.
2. **Write down the script:** one line per scene with its start and end second, what is seen and what moves. The `cortes` help; the `golpesDeSonido` (sound hits) usually coincide with the entrances.
3. **Measure scene by scene:** `primecut_cuadros_video` with `cada: 0.1` and a large `ancho`. Colors with `primecut_color`.
4. **Create the project** with the video's format (`primecut_nuevo`) and add its audio: `primecut_audio_del_video` and a `sonido` layer. It comes with a **black background by default** (it is not a file and none needs to be added): in `primecut_ver` it shows as `"fondo": true` in `principal`, it grows with the layers you put on top and with `primecut_duracion`, and the first video on the main track (`primecut_agregar_medio` with `donde: principal`) replaces it. If you need a background of another color, put a `bg-…` piece underneath.
5. **Build one scene at a time** with `primecut_capas`: background first, everything else on top. Give each layer a `nombre`. Each scene must end exactly where the next begins (32 layers fit at once).
6. **Compare** that scene with `primecut_comparar` (`desde`, `hasta`). Fix positions, sizes, colors and timings with `editar`, and compare again. At least one correction round per scene.
7. **Review the whole thing:** `primecut_comparar` with seconds spread across the video, `primecut_ver` (nothing in `faltan`) and offer `primecut_abrir`.
8. **Tell the truth:** say what came out different. Do not say you saw something you did not look at, or that it sounds in time: you cannot hear it.

### Mistakes already made

**Consult them when something looks off:** `primecut_guia` with `tema: "lecciones"` (console: `guia --tema lecciones`). Other topics: `piezas` (the motion graphics catalog by groups, with their default font), `formato` (what a `.primecut` file looks like) and `problemas`. It brings a **master prompt** to paste at the start and the list of real failures with their fix: where the text goes relative to the person (large behind, at the top of the head and shoulders; small in front, under the chin, never over the face), how to measure colors, gradients and typefaces instead of guessing them, audio and on-camera text, units that make texts overlap, background removal, exporting without running out of disk or waiting an hour, project paths, git merges and app tests.

### Quality: the standards

Whether a video comes out like our templates depends on specific timings, entrances and composition. They are given with numbers in `agent/skills/primecut/estandares.md` (via MCP: `primecut_guia` with `tema: "estandares"`): **consult them while building** and, better still, **open a template** with `primecut_desde_plantilla` and look at its layers with `primecut_ver` and `capa`: it describes them in the same words you use.

### Faithful to the reference

- **Texts and font: those of the video**, same language and same words, unless the person asks otherwise. Use the closest font (`fuente`; for San Francisco, Inter or Poppins; from Google Fonts, `web:…`). **Always replicate the typography:** measure it with `agent/utilidades/comparar-fuentes.py` (stroke weight, slant, family) and follow the “Typefaces” section of `lecciones.md`; say which are exact and which approximate.
- **Other people's brands, logos and names:** those of the video only if it is for the person's own use, they ask for it and give you the logo files; otherwise generic ones. In anything that goes inside the app (templates, library, examples others receive), always generic. Say what you changed.
- People and covers: their own photos or sample ones. The video's audio belongs to whoever made it: own use.

### The method, step by step, to get it right

1. **Everything asked for.** Recreate the whole video and every quantity requested. What cannot be done, say so at the start, not at the end.
2. **Measure before building:** sheets of at least 10 frames per second (4 falls short and details are lost) and, at every text entrance, shot change, transition or camera move, every single frame (24 or 30 per second, `cada` equal to one frame); note for each element when it enters, when it settles, when it leaves, where, how big, what color and with what curve. Times from the video, not “more or less”.
3. **Every move with its curve.** Almost nothing is linear: it enters decelerating (`[0.16,1,0.3,1]`), leaves accelerating, and what bounces overshoots (`[0.34,1.56,0.64,1]`). Stagger entrances 0.05 to 0.15 s.
4. **Texts must not overlap.** `x` stays between 0 and 1: to take something out of the frame, use the offset in `claves`. Check every line break and that what leaves is gone before the next thing enters.
5. **Fluidity:** motion blur on whatever moves and a transition on screen changes (below). If the reference cuts hard, cut hard.
6. **Really look:** `primecut_comparar` at the same instants, plus frames **in the middle** of every move and every scene change. Look for overlapping or cut-off texts, covered things, jumps and gaps. Fix and look again after the last change.
7. **Leave reusable pieces:** layers named “Group: part”. What the app lacks, with access to the code, is added as an effect, piece or material (`agent/skills/primecut/ampliar.md`); without access, say so.
8. **On delivery:** if you exported (only if asked), pull frames **from that file** (with FFmpeg) and look at them before sending it. Say what came out different and what you did not check.

## Screen recording (a filmed laptop or phone)

If `primecut_analizar_video` or the draft brings `pantallaGrabada`, everything happens inside its `zona` and the cuts that count are `cortesDentro`. The draft already builds the still set (`Fondo 1` and the `Decorado N`) and one `Pantalla N` per scene: **do not redo it**. Work scene by scene INSIDE the zone, on top of its `Pantalla N`: catalog photos, pieces or your own pieces (`foto`, `linea`), with their animated entrance as in the video. Look closely with `recorte` in `primecut_cuadros_video` and `primecut_comparar`.
