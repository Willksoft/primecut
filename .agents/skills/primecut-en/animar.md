# Animate: arrange layers, transitions and motion blur

The three things most repeated when animating an interface: placing several layers at once,
turning one state into another and tuning motion blur. Everything comes out as normal,
editable keyframes, and is undone in one step.

## Arrange: align, distribute and stagger

With **two or more layers selected** (texts, shapes, pieces, photos or overlay videos):

- Right click → **Arrange layers…**, or the inspector bar when several are selected.
- **Align** left, center, right, top, middle or bottom. By default they are aligned
  to each other; with **Alt** (or `con: "cuadro"` in the agent), to the frame.
- **Distribute** horizontally or vertically: equal gaps between the edges.
- **Stagger**: spacing in milliseconds and order (top to bottom, left to right,
  reverse, from the center or the chosen order). If a layer had no entrance, a soft
  fade is added; change it afterwards wherever you want.

The size of each layer is the real one when it can be drawn (text, shape, piece) and the
file's size for videos and photos.

## “Animate this”

With layers selected, **Animate this…** asks for an intent:

- **Appear**: spring cascade, quick fade or soft rise.
- **Highlight**: heartbeat, bounce hit or float.
- **Leave**: drops down, shrinks or fades away.

**Three proposals** are offered, built with the animations and curves that already exist
(`animIn`, `animOut`, `animLoop`, `animEmphasis` or `motion.in/out/combo` and their
`animTune`). One click applies it. The stagger uses `delay` on the entrance: 40–60 ms
between layers usually works well.

## Transition between states (like Smart Animate)

Two states are prepared and the app matches layers **by name**; otherwise by
type and similarity (position, size, text). It generates position, size, rotation, opacity,
color and corners; text that changes cross-fades. Leftover layers
leave and new ones enter.

How the states are chosen:

1. **Two groups**: group the layers of each screen and pick one layer from each group.
   Group A is matched with B and the cut is the start of B.
2. **Two seconds**: without two groups, the layers visible at second A and at
   second B are used. It works when each state is a different stretch of the timeline.

You pick a duration (0.5 s is usually enough for an interface), a curve (smooth, constant,
brakes, accelerates, **spring**, bounce or elastic) and an optional stagger.

## Motion blur: a single control

- **Per layer**: “Motion blur → Motion trail”, from 0 to 600 %. 100 % is as it
  came; 0 removes it. It works for what its keyframes move, its animations and a piece's
  drawing (before these were three different controls).
- **Per project**: Settings → Project → “Motion blur”, from 0 to
  200 %. It multiplies the trail of all layers; 100 % is as always.

Old projects look the same as long as a layer's trail is not touched: each
mechanism keeps its previous value. The preview and the export use the same
number of instants.

## From the agent

- `primecut_organizar {proyecto, capas?, accion: alinear|repartir|ordenar|escalonar|animar,
  alinear?, con?, repartir?, forma?, hueco?, separacion?, orden?, intencion?, propuesta?}`.
  `ordenar` arranges them in `forma: fila|columna|cuadricula`; `con: cuadro` aligns,
  distributes or arranges relative to the video. A group moves as a whole. In the window it is on
  the “Align and distribute” card, which appears when you select several layers (Shift or Ctrl +
  click in the viewer or the timeline, or dragging a box).
- `primecut_estados {proyecto, capas?, desde?, hasta?, duracion?, curva?,
  escalonado?, grupos?, estadoB?, intencion?}`. `estadoB` is
  `{ "nombre o número de capa": { x, y, escala, giro, opacidad, color, radio, texto } }`
  (layer name or number as key); it also accepts `intencion` to apply “Animate this”.
- `primecut_cambiar {proyecto, capa, estela}`: a layer's trail (0 to 6).
- `primecut_ajustes {proyecto, desenfoque}`: the project multiplier (0 to 2).

Look at the result with `primecut_ver_cuadros` or `primecut_comparar`; do not export unless
asked.

## Motion rules for interfaces

- Entrances of 200–500 ms; screen changes, 300–600 ms.
- 40–60 ms between list elements; only one protagonist at a time.
- A spring only when something responds to a touch; for navigation, smooth or braking.
- When in doubt, less motion and more clarity.
