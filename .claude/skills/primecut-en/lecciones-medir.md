# Lessons: measuring the reference

The route that works: **cadence** (which frames bring a new image) → **sheets** of those frames → **measure and fit** each image once → build → **compare** those same frames. Mistakes already made:

| Mistake | What happened | What to do |
|---|---|---|
| Measuring every so many seconds | In a 60 fps video animated at 16, repeated frames were measured and images were missed | `primecut_cadencia` first: measure the first frame of each image; in transitions and gestures, all of them |
| Smooth keyframes on something that moves in steps | It looked fluid where the original moves in jumps of 4 frames | One keyframe per image, half a frame earlier, with `curva: "mantener"` and `desenfoqueDeClaves: false` |
| Believing `constante` stays still | It is linear: it spread the change between images and the background slid | `mantener` (like the “hold” keyframe in After Effects); `ajustar` already sets it |
| Asking FFmpeg for a frame by its second | The next frame came out (times arrive rounded) | Use `cuadros` in the tools; with FFmpeg by hand, `-ss` half a frame earlier |
| Measuring by eye on the sheet | Circles, gradients and lines came out 2 to 5 px off and in another tone | `primecut_ajustar`: `circulo`, `degradado`, `lineas` or `bordes`, at subpixel and in layer units |
| Redoing a background that rises and shrinks | The texture was measured in every image | `ajustar` `degradado` with several frames: bands with their keyframes (scale and position); lengthen the band the warning names |
| Thin lines over the gradient | The background came out with steps | `ajustar` already removes them; a jump that remains is the background's (it changes color when crossing the line) |
| The opacity of a thin line | The peak was read and it came out lighter or darker | Count the summed contrast: `opacidad` of `lineas` (assumes 1 px of the video) |
| A soft edge set by eye | Spheres and cards came out too sharp or too blurry | `difuminadoPx` (width 10-90%) → `desenfoque`, the sigma in heights: `propiedades.desenfoque` |
| Sphere that leaves the frame | With half an outline, the radius can wobble | Check `cubierto` and `error`; use the channel that separates most (`rojo` on a violet sphere) |
| Comparing loose seconds | The original's frame was not the project's | `primecut_comparar {cuadros}` and `zona` for a detail |
| Fixing by eye something off by 1–3 px | The grid line stuck to a word dragged the measurement and the y got worse | `primecut_comparar` with a `zona` tight around that thing: “mover” says what to add to its x and y; repeat until under 1 px |
| Trusting a loose 1 px “mover” | In zones with an odd corner the original was cropped to the even number below (fixed) | Believe what repeats across several frames. On silhouettes, the threshold shifts the edge more the bigger it is: a “mover” that grows with size is that |
| Matching a text by eye (size, place, weight) | The font came out up to 40% small or a few px off even though it “looked fine” | `comparar {cuadros, zona, tinta: true}`, the zone with the whole text and background around it: `letra` × “letra” and add “mover” at the same time; then “grosor” (weight) and “anchoPx” (spacing). A colored glass behind does not count |
| Measuring on the `ver_cuadros` sheet | It is painted at 960 px wide at most: 1 px of it is not 1 px of the frame | Measure with `comparar` (`zona`, `tinta`): it paints the whole frame |
| Low SSIM on a frame that looks the same | It was the last one before a cut: compare mixed in the next one (fixed) | If the sheet and `dif` say equal and the SSIM does not, suspect the measurement before the layers |
| Slow fidelity | Almost 3 minutes for one second | Ask for the stretch (`desde`, `hasta`): it spreads two pairs per second over it |
| Searching for the fonts again | Every recreation tried fonts again | `fuentes` catalog: the “De los proyectos” group (from the projects) brings those already used, with their weights |
| Setting a text's `y` from its baseline | It ended up 3-4 px high: `y` is not the middle between ascender and descender | `y` is the center of the em box: the baseline sits (asc − desc) / (2·(asc + desc)) ems below (Inter 0.30; Kalam 0.17). Or paint, measure the baseline and fix with “mover” |
| Extracting a strip of frames with `-ss … -frames:v N` | It repeated the first: each frame came out labeled one late | `-fps_mode passthrough` (the tools already do it) |
| A layer that enters from outside the frame | It is painted at its starting place and the keyframes move that drawing: what was outside was missing (black strip) | Layer position inside the frame, size at its smaller scale and keyframes that only enlarge |
| A curve set by eye on a measured gesture | The text arrived earlier or braked differently even though it started and ended right | `python agent/utilidades/ajustar-curva.py "cuadro:valor …"` gives `desde`, `hasta`, `inicio`, `fin` and the `bezier`; if the error exceeds 2 px, split the stretch in two |
| Text that runs fast and comes out sharp | The keyframes' motion blur smeared it | `desenfoqueDeClaves: false`; 60 fps recreations open with each layer's blur as is |

Before accepting a measurement, paint it and compare it in that frame: the number that matters is the difference from the original, not the measurement.
