# Prime Cut Pro motion graphics standards

What makes a video come out like our templates and not like “layers dropped in”. These are rules with numbers, taken from `tpl-lanzamiento`, `tpl-botones`, `tpl-producto` and from the recreations. If in doubt, **open a template and look at it** before building (below).

## Learn from what is already done (always do this first)

1. `primecut_plantillas` and `primecut_desde_plantilla` with the one closest to what you are asked for (`tpl-lanzamiento` vertical, `tpl-botones` 4:5, `tpl-producto` landscape; there are more).
2. `primecut_ver` with `capa: N` tells you each layer **in the same words you use** (keyframes, curves, material, sizes). Copy its way of doing things, do not invent yours.
3. `primecut_catalogo` with `que: "biblioteca"`: elements, text styles, finishes and motions already made that you can place as they are (`{"elemento": "…"}`).
4. `primecut_ver_cuadros` of the template at several seconds, and compare with your result.

## Rhythm and timing

- **Scene:** 2.5 to 4 s (the templates, 3 to 3.4 s). Each scene ends **still** for a moment before the next.
- **Reading:** count 0.25 s per word and never less than 1.2 s with the whole text in view.
- **Entrance:** 0.5 to 0.7 s, braking (`bezier [0.16,1,0.3,1]`). **Exit:** shorter, 0.3 to 0.4 s.
- **Stagger:** each element 0.1 to 0.2 s after the previous (headline 0.1, subhead 0.35, three cards 0.5 / 0.65 / 0.8). Nothing enters all at once.
- **At most 3 things moving at once.** The rest, still.
- One strong gesture per scene; the rest accompanies.

## How each thing enters (the 4 from the templates)

| Entrance | Keyframes | For |
|---|---|---|
| Rises | from `y` +0.07 with `opacidad` 0 and a braking curve, 0.6 s | headlines, subheads |
| Grows | `escala` 0.4 → 1 with `bezier [0.34,1.45,0.64,1]` (overshoots and returns), 0.6 s | cards, samples, icons |
| From the side | `x` −0.12, `opacidad` 0 | rows and lists |
| Appears | `opacidad` only | addresses, fine texts |

Overshooting curves (`[0.34,1.56,0.64,1]`) only for what is **fun**; for what is serious, brake without overshooting.

## Fluidity (mandatory)

- Everything that moves carries **motion blur** (it comes set if you use `claves`, `trayecto` or `sigue`).
- **Screen changes never as a hard cut:** on the main track, a transition from the “Camera” category; between scenes made with layers, a 0.5 s `ajuste` layer centered on the cut (`a-dolly`, or `a-moved` for a sideways sweep) with the strength rising and falling (guide, “Fluidez”).
- Sound of the cut: the sweep, 0.1 s **before** the cut; the hit, right **on** the cut.

## Composition

- **Margins:** text within 0.08 to 0.92 of the width and 0.1 to 0.9 of the height. In vertical (9:16) leave the top 12% and the bottom 15% free: social apps cover them.
- **Font sizes** (fraction of the height): headline 0.05 to 0.075 in vertical and 0.045 to 0.07 in landscape; subhead 0.03 to 0.035; labels 0.022 to 0.03. **Two sizes per scene, no more.**
- **Font:** one family (Inter or DM Sans), headlines in bold, the rest regular. Light text on a dark background or the reverse: high contrast.
- **Centered and aligned:** what goes in a row, at the same `y`; what goes in a column, at the same `x`. Equal spacing (in the templates, 0.13 of the height between rows).
- **Backgrounds:** slow `bg-g-*` gradients (`velocidad` 0.6), or clean white paper. Pure black only if the interface is.
- **Depth:** soft shadows (`propiedades.sombra` with `suavidad` 0.02), glass **over a photo or background** (never over black: it would not show), and material on what matters (a gradient or a metal), not on everything.
- **Real content:** no empty card or interface. Readable texts, photos from `muestra:` or `cara:` or the user's. No filler shapes, confetti or rays.

## Golden rules

- **Each design once:** if only the color or background changes, it is a setting (`colores`, `diseno`), not another piece.
- **One palette per video:** 1 accent color, 1 light neutral, 1 dark.
- **Name the layers** (“Tarjeta 1: fondo”, i.e. Card 1: background): this way they can be touched up and enter the library.
- When recreating a video: texts and font **as in the original**, and whatever you change (brands, names) you say so.

## Review (before accepting anything)

1. Frames **in the middle** of each gesture and each scene change, not only at the end of each.
2. Look for: overlapping or cut-off texts, anything outside the margin, covered things, jumps, empty gaps, glass over black.
3. Fix and **look again after the last change**.
4. Say what ended up different and what you could not check (you cannot hear the sound).
