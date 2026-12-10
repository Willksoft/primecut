# Motion graphics techniques (cookbook)

What repeats most in Envato Elements, Motion Array and Shutterstock templates (kinetic titles, transitions, lower thirds, logos, promos) and how to build it with Prime Cut layers. Use it to **recognize** a technique in a reference and build it with existing names. Numbers are starting points: in a recreation, measurements win (`primecut_cadencia`, `primecut_seguir`, `primecut_ajustar`).

## Principles → fields

| Technique | How it looks | In Prime Cut |
|---|---|---|
| Curve (graph editor) | Nothing is linear: leaves fast, settles | `"bezier":[0.16,1,0.3,1]` on the keyframe (rules until the next one) or `curva: "frena"`; on exit, `"arranca"` |
| Hard hit | Almost still, jumps and brakes | `[0.87,0,0.13,1]` |
| Overshoot and return | Arrives, overshoots 5–10 %, returns | `[0.34,1.56,0.64,1]`, `curva: "vuelve"`, `trayecto: "r-in-bounce"`; in text, effect `back-up` |
| Anticipation | Pulls back before shooting off | A keyframe 0.05–0.12 s earlier with 5–10 % of the travel in reverse |
| Stagger | Identical elements enter one after another | 0.05–0.15 s between layers (interface lists: 40–60 ms): `primecut_organizar {accion: "escalonar", separacion: 80}`; in a text, by word or letter (`up-word`, `ajustes.entrada.escalonado`) |
| Follow-through | What is attached arrives later and oscillates | `sigue: "Nombre"` plus its keyframes 2–4 frames late, or `curva: "muelle"` |
| Squash and stretch | On impact it squashes for 2–3 frames | `animar` `escalaX`/`escalaY` 1.15/0.85 and back to 1 |
| Arcs | Thrown things do not go straight | On the keyframe `"recorrido":"curva"`; `orientar: true` if it faces where it goes |
| Motion blur | Trail on fast things | Comes with `claves`, `trayecto` and `sigue`; on pieces, `estela` 0–6 |
| Stepped | 12, 15 or 24 images per second in a 60 video | One keyframe per image half a frame earlier, `curva: "mantener"`, `desenfoqueDeClaves: false` |

## Kinetic typography

- **Word by word with the voice:** a word that moves on its own is its own text layer with `claves`; if they only appear, one text with `entrada: "pop-word"` or `{"efecto":"blur-up","por":"palabra"}`.
- **Hit and settle:** appears at once at 1.1–1.3 scale and reaches 1 braking in 0.2–0.4 s.
- **Peeks from a line:** effect `rise` (`"por":"linea"` or `"palabra"`) or a rectangular `mascara` with `animar.mascaraAncho`.
- **Spacing that closes** (cinema titles): `"animar":{"espaciado":[[t,0.4],[t+1.5,0.05,[0.16,1,0.3,1]]]}` while the `opacidad` goes from 0 to 1.
- **Typewriter:** `"step|char|forward"` or `type`; the cursor, a thin `rect` shape with `bucle: "blink"`.
- **Decipher** `scramble`, **neon** `flicker`, **stamp** `stamp`, **interference** `glitch` (3–6 frames).
- **One word at a time or highlighted:** `palabra:inmobiliaria` (as in real estate), `sub-one`, `sub-karaoke`, `sub-build`, `sub-viral` and 60 more (`plantillasDeSubtitulos`), an animated text (`texto:<id>`) or a Text animation (`anim:<efecto>`). Phrase: `estilo:subcine`…
- **Emphasis without leaving:** `enfasis: "heartbeat"` (or `pulse`, `shake`) with `enfasisEn`.
- Readable text stays about 0.3 s per word plus 0.5 s, never under 1 s.

## Template transitions

| Look | Between clips of the main track | Between layer scenes |
|---|---|---|
| Whip | `k-whipleft`, `k-whipright`, `k-whipup`… | 0.5 s `ajuste` layer with `a-moved` (force that rises and falls) and the new scene entering via `x` with a trail |
| Zoom punch | `k-zoompunch`, `k-camflashzoom` | `ajuste` with `a-dolly` or the “Impact zoom” effect |
| Glitch | `k-glitch`, `k-datamosh`, `k-vhsjump` | 3–8 frame `ajuste` with “Glitch” or “Split colors” |
| Color wipe | `k-cortinaLado`, `k-persiana`, `k-shutter` | 2–3 colored `rect` shapes crossing with `claves` on `x`, staggered 0.05 s, covering the cut |
| Flash | `k-lightsweepl`, `k-lightgold` | “Flash” or “Light hit” effect for 2–4 frames at the cut |
| Morph | — | `primecut_estados`: matches layers by name and leaves the keyframes |

The *whoosh* starts 0.1 s before the cut; the hit lands on it. No hard cuts unless the original has them.

## Lower thirds, logos and calls to action

- **Lower third:** `low-bar`, `low-box`, `low-line`, `low-glass`, `low-tag`. By hand: the bar grows with `animar.escalaX` from 0 to 1 from its edge (`"valores":{"anclaX":…}`, in fractions of frame width from the layer's center: left edge is −width·0.889 in 9:16 and −width·0.281 in 16:9); the text enters 0.1 s later (`up-word`) and exits in reverse, faster (0.25–0.35 s).
- **Logo intro:** `primecut_intro_logo` builds a whole one (group “Logo intros”, `li-…`, modern flat-color 2D: circles, confetti, liquid, brush stroke, ring, frame, pills, bounce, long shadow, dots, stroke, minimal, stripes and glitch) with your logo next to the name, the tagline, the finish (`diseno`: original, white or color) and its sound; with a logo and no `colores` it takes the logo's colors (to change them all later: `primecut_logo` with `coloresDelLogo`). Without `estilo` it picks one different from the latest: do not always repeat the same and, if unsure which they want, offer two or three.
- **Logo:** `pn-logo`, `mf-logo` (a stroke that becomes your logo), `mo-logoburst`, `logo`, `ct-logo`; `primecut_logo` puts the brand on all the pieces. With a name, `pn-logo` and the Prime Cut promo pieces (`pc-open`, `pc-end`, `pn-reveal`, `pn-end`) put the brand as on the website: the isotype **next to** the name (never above), and a trailing “Pro” comes out as the holographic tag; with your logo, the name is written as is. By hand: the stroke is drawn (`vacia` and `animar.recorteFin` from 0 to 1), the fill enters, it settles with a slight overshoot and closes with `enfasis: "pulse"`; the sound hit, on the settle. **A logo as a JPG or with a background** goes first through `primecut_logo_sin_fondo` (transparent cropped PNG, its colors, and the background it reads on): never with its box; if the background is a photo, inside a shape or card.
- **Calls and figures:** `cta`, `counter`, `mo-odometer`, `progress`, `wf-progress`; in text counters, `cifras: true` so they do not wobble.
- **Underlines:** `underline`, `mo-marker`, `sub-subrayado`, or a line with `animar.recorteFin`.

## Backgrounds and depth

- **Moving gradient:** piece `bg-g-…` (`velocidad`; 0 leaves it still) or `material` `degradado`; to copy one, `primecut_ajustar {que: "degradado"}`.
- **Parallax:** in one pan, what is behind travels less (0.3–0.7 of the travel) than what is in front: depth without 3D.
- **Depth of field:** `propiedades.desenfoque` on what is behind, or “Blurry center” and “Blurry edges”.
- **Particles:** `fx-emitter`, `dots`, `nv-dotfield`, `bubbles`, `bg-dotgrid` (raise their `estela`).
- **Glass:** `relleno: "cristal"` or `material` `cristal`, always with something behind.
- **Shake on impact:** “Tremble” or “Zoom with tremble” for 0.2–0.3 s on an `ajuste` layer; on a single layer, `trayecto: "r-shake"`.
- **Curtain that opens** (scene change through a growing shape): the new scene goes below; the old one, above, with `"mascaraDeCapa":{"capa":"Figura","invertir":true}`. Several layers can share one mask (the old one's background and texts).
- **Echoes and tunnels:** one custom piece on several layers, each with its own `controles`: the rear ones larger, blurrier, fainter, lighting up later.

## Recognizing it in the reference

- Look at the gesture's frame sheet (the cadence `cuadros`): position jumping without a trail means stepped; with a trail, motion blur.
- If something overshoots and returns in 4–10 frames, it is “overshoot and return”: measure the peak with `primecut_seguir`, adjust the `bezier`.
- Identical elements that enter with the same gap: stagger; count the frames between one and the next.
- A background that stretches or shifts as a whole: `primecut_ajustar` `degradado` with several frames gives the keyframes.
