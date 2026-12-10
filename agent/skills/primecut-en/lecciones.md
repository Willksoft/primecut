# Lessons: master prompt and measuring the reference

# Lessons: mistakes already made and how to avoid them

Real failures from building, recreating and exporting videos with Prime Cut Pro, each with its cause and what works. Read it **before starting** a reference video; revisit the relevant section when something looks off. The numbers are real measurements (4-core laptop, no GPU).

## Master prompt (paste it when starting a job)

> You are going to recreate or build a video with Prime Cut Pro (`primecut_*` or the `primecut.mjs` console). Before anything read **only** `primecut_guia` with `tema: "recrear"` (route, units, traps, what is forbidden). `estandares`, `lecciones` (this list), `piezas` and `formato` are consulted when needed, not at the start. Rules:
>
> 1. **Measure, do not assume.** Frames at 10 per second at least and, at every text entrance, shot change or transition, every consecutive frame (24 or 30 per second). Colors from real pixels, not by eye; fonts by comparing measurements (stroke thickness / height) and shapes, not by reputation.
> 2. **Recreate what the person asked for, in full**: their texts, their audio (the take's if another take is used; the example's if recreating it), with the example's effects, transitions and pieces. If something cannot be done, say so at the start.
> 3. **Look at where the person is before placing text.** Measure it with the cutout (`primecut_quitar_fondo`) and compute heights per shot. Big words **behind** (`detras: true`) with their base at the top of the head and the shoulders; small words **in front**, under the chin, **never over the face**; panels and cards stuck above the head.
> 3 bis. **When recreating a video, start with `primecut_borrador`** and work on what it leaves: fix, do not rebuild or replace it (redoing by hand is much worse). Do not call the work done until `primecut_revisar` (with `referencia`) passes or you have done four rounds.
> 4. **Check every change with real frames** (`primecut_ver_cuadros` / `comparar`) at a readable width (≥ 300 px) at the right moments and mid-gesture. Look for: anything over the face, overlapping or cut-off texts, misalignment.
> 5. **Export only if asked**, with absolute paths, with plenty of free disk (≥ 3 times the size of an intermediate) and without interrupting it halfway. Look at frames **of the exported file**, not just of the project.
> 6. **Tell the truth**: what ended up different, what you could not check (the sound cannot be heard; whether it is in time is only checked by measuring). Do not say “verified” of what you did not look at.
> 7. **Always replicate the video's fonts**: every text carries a font chosen by measurement (not the default). Use `comparar-fuentes.py` and the “Typography” section of `lecciones`; match type size, weight and spacing with `primecut_comparar` and `tinta`; say which are exact and which approximate.
> 8. **Forbidden: using crops, screenshots or frames of the reference video** as images: no logos, no interfaces, no textures. Everything is rebuilt with texts, shapes, pieces, materials and catalog photos, so it stays editable. Before making a texture, look for the piece with `primecut_muestrario`. Say what is impossible; if a piece is missing, create it with `primecut_crear_pieza` (guide “crear”); if a tool is missing, or something cannot be done even so, note it in the `LEEME` as `FALTA: …`.
> 9. Speak the person's language (the application is in Spanish). If they asked you not to use subagents, do not use them.

## 1. Measuring the reference video

| Mistake | What happened | What to do |
|---|---|---|
| Measuring at 4 frames per second | Entrances, changes and gestures lasting 2 or 3 frames were lost | 10 per second across the whole video and frame by frame in each gesture (`primecut_cuadros_video` with `cada` = one frame). |
| Assuming the pink color “has a blend mode” | The background was changed and the pink did not change: it was an opaque gradient | To tell blend from opaque, measure the letters' color over very different backgrounds (bright sky, dark tree) **in the same frame**. If it does not change, it is opaque. Also measure the top and bottom of the letter: the real gradient went from dusty pink at the top (#ddb5bb) to almost white at the bottom (#f3e0e6); the agent had put it **upside down** and more saturated. |
| Choosing the font by eye | “Cursive” was a **slanted upright** didone, not a drawn cursive | Crop the word at real size, compare with rendered candidates and measure stroke thickness against the “I” height (Playfair Display 700 = 0.225, same as the example). Look at the flat feet on “n”, “p”, “i” and at the “f” not dropping below the line: it is a sign of slanted upright. Say so if the exact font is uncertain. |
| Trusting `primecut_fidelidad` (SSIM) | With another person and place it gives 0.3: it says nothing about the edit | Use it for positions and timing; measure in RGB (luminance gave 0.88, RGB 0.63). Looking and comparing rules. |

Measuring where the person is in a take (with the cutout already done; `generados/…fondo….mp4`):

```python
import subprocess, numpy as np, glob
m = glob.glob('generados/*fondo*.mp4')[0]; w, h = 72, 128
raw = subprocess.run(["ffmpeg","-v","error","-i",m,"-vf",f"scale={w}:{h},format=gray","-f","rawvideo","-"],capture_output=True).stdout
a = np.frombuffer(raw, dtype=np.uint8).reshape(-1, h, w)
for i in range(0, len(a), 12):
    ys, xs = np.where(a[i] > 128)
    print(i/24, ys.min()/h, ys.max()/h, xs.min()/w, xs.max()/w)   # top, bottom, left, right
```

(On Windows with Git Bash, Python does not see `/tmp`: use Windows paths or `cygpath -w`.)
- Run `primecut_revisar` with `referencia` and fix what it says about the texts: scenes were declared done without their text, and with blurry letters. Also look at each scene halfway through (backgrounds not filling the frame).
- Fixing is not enough: **run `primecut_revisar` again**. A `LEEME` declared equal things the review kept flagging.
- Building by hand what can be measured took 15 minutes for 0.837 similarity; `primecut_borrador` gives 0.88 in one minute. It misses: word rings, curved text, alphabets Windows OCR cannot read and short counters.
- A high SSIM does not see missing texts: `primecut_revisar` rules.
- A piece comes with its entrance and exit built in: if its moment is already measured, set `entrada` and `salida` to `ninguna`.
- App logos and dot-field backgrounds already exist (`nv-appicon` with `fondoDeLaPieza: false`, `nv-dotfield`): an AI hand-drew them, deformed.
- Search before drawing an icon: there are 2,000 as shape `icon-…` (an AI put a solid phone where `icon-phone-call` belonged). The ring of names around a globe goes in the `segundoTexto` of `nv-globe`.
- A background of moving color blobs is the `nv-mesh` piece (the draft places it, with the measured colors): do not imitate it with rounded rectangles.
- iOS widgets (weather, events, music, batteries and their stack): `wg-…` pieces, guide `interfaces`.
- Catalog font: request the id with `400-700`; with `100-900` only the thinnest and the blackest were fetched.
- `mascaraDeCapa` moves and scales with the cropped layer: a rounded panel with a gradient, with a custom piece.
- In custom pieces the font goes through `fuente()`, there is no `Number('0x…')` and there are 400,000 steps per frame.
- A reel that films a laptop: in the whole frame there were 2 cuts and inside the screen there were 14. An AI covered everything with a card and animated nothing (SSIM 0.43). Use `pantallaGrabada`: scene by scene inside the area, and animate each entrance.


The rest, by topic: “lecciones-medir” (rhythm, exact frames and numeric fitting), “lecciones-tipografia” (fonts), “lecciones-texto” (where text goes, audio and units), “lecciones-exportar” (exporting, script-built projects, motion graphics, the person and reels).
