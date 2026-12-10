# Animating interfaces (components, theme and gestures)

For building an app screen in minutes and keeping it editable. Everything is **normal layers** named `Componente: parte` (shapes, texts and icons), grouped. They are not closed drawings: they can be changed, moved, animated or removed separately.

## What is there

- **Components** (`primecut_interfaz` with `componente`): `boton`, `tarjeta`, `campo`, `buscador`, `burbuja-mia`, `burbuja-ajena`, `barra-superior`, `barra-lateral`, `menu`, `interruptor`, `aviso`, `modal`, `fila`, `pestanas`, `progreso`, `navegador`, `telefono`. They are placed at `en`, with `x`, `y`, `tamano`, `texto` and `segundoTexto`.
- **Project theme**: `tema` = `claro`, `oscuro`, `vidrio`, `arena`, `noche` or `menta`. It changes all components at once; hand-painted things are not touched. With `marca` (from `primecut_marca`) the brand's palette and font pass to the theme: theme and brand are the same thing.
- **Gestures** (`gesto` + `capa`, number or name): `clic`, `toque`, `escribir`, `desplazar`, `acercar`, `abrir`, `cerrar`, `mensaje`, `interruptor`, `notificacion`. If the layer belongs to a group, the gesture goes to the whole group.
- **iOS widgets** (catalog pieces, not components): `wg-weather` (design `mediano`, `grande`, `pequeno` or `crece`, which goes from medium to large after `cada` seconds), `wg-upnext`, `wg-music`, `wg-batteries` and `wg-stack`, the stack that passes from one to the next upwards (`cada` = how long each one stays; in `segundoTexto`, one widget per block separated by `---`). What they show goes in `texto`, `valor` and `segundoTexto` (`primecut_pieza` says how). They have no entrance of their own: the layer provides it. At `tamano` 1 the medium one takes almost half the width of a square frame. Do not build them with loose rectangles and texts.

In the app: the theme and the components are in **Materials** and **Graphics** (“Theme and interface”) and in **Settings → Project**. Gestures: **right-click on a layer → “Interface gesture…”**.

## Motion rules

- A gesture lasts **200 to 500 ms** (zooming in and back and the notice, a bit longer). No long bounces or choreography.
- **One protagonist at a time**: if there is a cursor, there is not also a strong zoom; if a notice comes in, the screen stays still.
- Springs only when opening, closing and pressing (`back`); everything else, smooth or easing out on arrival.
- The cursor goes **in a straight line** to the element and clicks; it does not wander. The button gives 98.5% and returns.
- What scrolls carries **motion blur** (the template adds it). Screen changes, transition.
- No confetti, decorative shapes or hard shadows. Clean background, one accent color and plenty of air.
- Respect the hierarchy: title > text > detail; do not put two main actions on the same screen.

## If you are given an image and it has to be animated

1. **Look and measure**: `primecut_referencia` for the palette and `primecut_medir` or `primecut_analizar_video` if it is a video. Note background, surfaces, accent, radii, font and what each piece is.
2. **Choose the closest theme** and adjust it with `tema` (or with a brand). Do not invent colors per layer.
3. **Build the static part** with components and `texto`/`segundoTexto`. Each important thing, a component; what does not exist, loose shapes and texts.
4. **One gesture per intent**: click where it is pressed, type where it is filled in, message where a chat arrives, notice for what appears on its own. Do not animate everything.
5. **Look at the frames**: `primecut_ver_cuadros` at the seconds of the gesture; fix size, air and timing. Then, `primecut_revisar`.
6. Adjust texts and colors on the layers, do not rebuild the component.

## Examples

In **Templates**: “Chat en el móvil” and “Panel web” (a chat on the phone and a web panel), 10 s each, with the light theme. Open them and change texts or the theme to see how everything responds at once.

## What not to do

- Do not duplicate catalog pieces that already solve something (notices, animated buttons, chats): reuse them.
- Do not paint the theme by hand layer by layer: use `tema`.
- Do not change the `Componente: parte` name: it is what lets the theme find them.
- Do not use “abierto” (the open app) or the window: this work is done in a `.primecut` file.
