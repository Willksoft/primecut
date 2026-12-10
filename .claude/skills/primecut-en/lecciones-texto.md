# Text, audio and units

## 2. Where each text goes relative to the person

This is what failed most. As in the example:

- **Big words: behind the person** (`detras: true`, layer “Detrás: …”), with their **base at the top of the head and the shoulders**; she partly covers them (“Luxury”, “different”, “Effort”, “Clients”).
- **Small words: in front**, one by one, **under the chin** (neck and chest; “comes”, “to me”, “same”). **Never over the face.** White over a white shirt is only readable with a soft shadow: do not go too small.
- **Panels and cards: above the head**, almost touching it, not over the face or body. An Instagram card only appears if what the person says calls for it.
- **Compute heights per shot**, not by eye: with the person measured (head top, chin, shoulders) and each shot's transform (`poner` = where the take's face lands). For the agent's take: wide shot (face at 0.33): big 0.28 · small behind 0.315 · in front 0.435; medium shot (face at 0.42): big 0.355 · small behind 0.385 · in front 0.555.
- **Whatever is half covered must still be readable.** If the head swallows the whole key word, move it to the shoulder (right or left) or raise it a little; do not leave it on the forehead. Pale pink over a pale blue sky is not visible: raise the tone (the example has dark backgrounds).
- **A text that crosses a shot change** moves with keyframes **hidden under the cut effect** (the head changes height from one shot to another).
- **A very tight shot** (zoom ≥ 2) leaves the person huge: the “behind” texts end up almost covered. Use wide or medium shots (1.0 to 1.7) for big texts.

Mistakes that happened: words in the sky, far from the head (they did not give the behind effect); panels over the face in tight shots; texts in the center of the image over the white chest, illegible.

## 3. Audio and text: where they come from

- “Use **the original video's own audio** and **what she says**” = the audio of **the take** and its transcript, with the example's effects. `primecut_acciones` with `{"accion":"transcribir","idioma":"auto"}` gives each word with its second; group filler words (“I see a”) and separate the ones that matter. The take sets the duration (not the example).
- If you recreate the example with its audio, the lips will not match another take: tell the person.
- Each shot of the take with `volumen: 1` and `desde` = `en`: this keeps the audio continuous across cuts. Check the result by measuring: cross-correlation with the original audio (0.97 with 0 ms offset is expected) and equal mean volume. **The sound cannot be heard**: do not say it sounds good.

## 4. Units and overlaps

- `x`, `y`: center, from 0 to 1 **of the width and of the height**. `ancho`, `alto`: fraction of the **height**; `letra`, nearly (below). In 9:16 the frame is 0.5625 wide: a text of width `a` (in height units) takes `a / 0,5625` of the width.
- That mixture of units made **two texts in a capsule overlap** (centers were computed as if in height units). Compute each text's width, count halves and leave margin between centers.
- A layer's `x` and `y` stay between 0 and 1: to take it out of the frame use the offset in `claves`.
- Remove the spaces at the start and end of each line of a text (non-breaking ones `\u00a0` are kept).
- A layer with `sigue` measures its motion against the parent's **at the instant it starts**: it starts together with the parent and enters or exits only with opacity.
- **64 simultaneous layers** fit (the skill said 32). Make each scene end right where the next begins.
- **The font size in pixels is `letra × mín(alto, 1,2 × ancho)`**: in 16:9 and 1:1, `letra × alto`; in 9:16 (1080×1920), `letra × 1296`. A 87 px size from the original is `letra: 87/1296`; with `/1920` it came out 1.48 times too small. Each character measures ≈ 0.62 of those pixels (≈ 0.7 in bold). Calibrate it with one frame.
- In 9:16, 4:5 and 1:1 check the widest text: if it splits into two lines it overlaps what is below. Shrink the `letra` (the “brillo-…” styles already adjust themselves to the format).
- A text with an entrance is seen **half-way while it enters** (or exits): `primecut_ver_cuadros` and `primecut_comparar` report it in “aMedias”. It is not a cut: do not remove its entrance; if the original already shows it whole at that instant, shorten `tiempoAnim`.
- **To raise an already placed layer** (a text covered by a card), edit it with `{"editar": "Texto", "encima": "Tarjeta"}`: a gap is opened even if the tracks are full; there is no need to delete it and create it again.

## 5. Background removal (cutting out the person)

- `primecut_quitar_fondo` analyzes **once** per video (≈ 0.4 s per frame on a 4-core laptop; 8 min for 40 s at 30 frames) and the other clips of the same video reuse the cutout. With the machine busy it takes more than double: do not launch anything else heavy at the same time.
- `analizar` leaves the whole image (for “behind the person”); `quitar` leaves it cropped out. For texts behind use `analizar` and `detras: true` on the layer.
- **Reapplying layers with `--reemplazar` deletes the cutout**: analyze again. Script-generated projects carry a `--fondo` step for that.
- The analysis **stores full paths** in the project: make them relative to the project folder (the cutout stays in `generados/`). If you analyze in a folder that is later deleted, the project points to a place that no longer exists.
- It is a portrait model: it has not been tested on objects, animals or groups. There is a thin glow from the sky on the head outline and some noise on trousers and feet (“halo” setting).

