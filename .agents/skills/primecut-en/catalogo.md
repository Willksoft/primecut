# Catalog: families, search and variants

The catalog deletes nothing: what changes is how it is offered. Each design appears once and its
variants (direction, finish, number, color) are chosen in the settings. All the identifiers
that always existed remain valid in projects, libraries, templates and commands.

## Transitions

- There are 1,394 custom ones (`k-…`) and 48 classic ones (fades, wipes, motion, shapes). The
  list offers **94 base cards**; the rest are variants of one of them.
- A custom transition with a family is requested with its usual identifier:
  `k-<movimiento>` (for example `k-zoomin`, `k-whipleft`, `k-camleft`).
- The “Thousand” ones combine a movement with a finish: `k-m-<movimiento>-<acabado>`.
  Finishes: `limpio`, `seco`, `borroso`, `colores`, `destello`, `negro`, `glitch`, `ondas`,
  `pixel`, `calido`, `cine`. Example: `k-m-pushr-seco`.
- Rhythm is added with `~`: `k-zoomblur~expoout` (see `primecut_catalogo` with
  `que: "curvasDeVelocidad"` for the names).
- To change variant, find the base card and request the specific variant:
  the “Design” dropdown picks the design within the group (Zoom, Spins, Camera…), the
  “Variant” or “Direction or size” one the direction, and the “Finish” one the finish.

## Shapes

- There are 781 shapes; **78 base** ones are offered. Family ones are named `p-<familia>-<números>`
  (`p-poly-6-0`, `p-star-5-40-0`, `p-onda-3-2-0`…). The numbers are the settings:
  `SHAPE_PARAMS` says what each one is (`Lados`, `Puntas`, `Grosor`, `Redondeo`, `Ciclos`…; sides, points, thickness, rounding, cycles).
- To request a specific variant, use the identifier as is in `forma`. To change
  a number of a shape already placed, `primecut_capas` with `editar` and a new `forma`, or from
  the app with the controls of the chosen shape.

## Pieces

- There are 960 pieces. Those of the “New” group were distributed by use: **Promo**, **Agents**,
  **Apps**, **Showcase**, and in the usual groups (Motion, Social, Messages,
  Signs, Elements).
- “New” is still a mark and a filter that comes first, but each piece lives in a
  single group. Repeated names were clarified (for example “Glass switch”).
- The latest come first: `tx-caen` (letters that fall with a trail), `tx-teclea` (typing with a colored cursor, the accent),
  `cl-cursor` (cursor that travels across the screen; `diseno` mac, windows, moderna or mano) and `car-curva` (curved carousel).
- The identifiers do not change: `primecut_catalogo` with `que: "piezas"` returns `tipo`,
  `nombre` and `grupo` (the usage one).

## “Pro · …” effects (with controls, as in After Effects)

- Each one brings its named settings: “Directional blur” (Length, Direction), “Adjustable kaleidoscope”
  (Segments, Zoom, Rotation, Center), “3D plane”, “Particles” (Type, Amount, Speed)… They come first in the
  Effects panel and in the inspector's “Add effect”. `primecut_catalogo` with `que: "filtros"` and `buscar` lists them with their
  range and what they bring.
- They are requested with `valores`, by the panel name or its id and in the panel's units:
  `{"efecto":"Desenfoque direccional","valores":{"Longitud":60,"Dirección":45}}` (a list type, by its name:
  `"Tipo":"Lluvia"`). `fuerza` is the mix with the original and `"apagado":true` is the eye: it stays in the list, but is not
  shown or exported.
- “Pro · Transition” (linear, iris, tile, pixel and grid wipes) carries “Completion” (0 everything visible,
  100 everything out) and, with “Sweep duration”, advances on its own:
  positive, the image leaves; negative, it appears. E.g.: `{"efecto":"Barrido de iris","valores":{"Finalización":0,"Duración del barrido":1.5}}`.

## Paths

- **58 useful paths** with names that say what they do (`r-in-swirl`,
  `r-breathe`, `r-figure8`…). Those taken from projects are kept apart, in the group
  **From templates**, and are not mixed with the useful ones.

## Search

The same search works for the app and for the agent: accent- and case-insensitive,
tolerates plurals and one typo, and understands everyday words.

- “esfera” → orbe; “burbuja de chat” → mensaje; “botón que se pulsa” → clic;
  “desenfoque” → blur; “barrido” → latigazo/wipe; “coche” → car.
- It sorts by match: first what matches everything; if nothing matches everything, it returns
  the closest and says so in `nota`.
- In the agent: `primecut_catalogo` with `buscar` and `que` (`piezas`, `formas`,
  `transiciones`, `recorridos`, `filtros`). In the app: the search box of each panel.

## What is not touched

- No identifier, group or control is removed.
- Saved projects open and look the same.
- The module bar at the top does not change.
