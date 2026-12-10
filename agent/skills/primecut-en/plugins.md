# Plugins

A plugin is an automated tool: some settings (with a preview in the app) and some actions applied in one go, like the panels of After Effects packages. They appear in the app's “Plugins” module. The built-in ones cannot be deleted. Custom ones travel in your own library, which is exported and imported along with everything else. Anyone can create their own: in the app with “Create” (no code; “JSON” tab for the rest) and an AI with create.

## Using them

- `primecut_plugins {accion:"listar"}`: the built-in and the custom ones (custom first).
- `{accion:"ver", plugin}`: its settings with the possible values, and what it does with the starting ones.
- `{accion:"probar", plugin, ajustes}`: what it turns into with those settings, without touching any project.
- In capas.json, a layer with `"plugin":"id"` and `"ajustesDelPlugin":{…}`:
  - If the plugin **changes a layer** (pixel wipe, text animation), it goes with the new layer or with `editar`: `{"tipo":"forma","forma":"rect","en":0,"hasta":4,"plugin":"barrido-de-pixeles","ajustesDelPlugin":{"direccion":"upright","cuando":"inout"}}`.
  - If it **creates its own layer** (counter, carousel, cursor, title), the layer is that one; whatever you set (`en`, `hasta`, `x`, `y`, `pista`…) wins: `{"plugin":"contador","ajustesDelPlugin":{"hasta":472,"simbolo":"%","lado":"despues"},"en":0,"hasta":4}`. It does not go with `editar` or `principal`.
  - If it places a **transition** (pixel wipe with `cuando:"corte"`), it goes with `"principal": n` (the clip on the main track where it cuts).

## Built-in

`barrido-de-pixeles`, `cuadricula` (tiles that appear one after another in the chosen order: row, column, snake, diagonals, random, spiral, checkerboard, from the center or from the edges; grid 2×2, 3×3, 4×4 or 5×3; `cuando` `corte` makes it a transition between clips, and `in`, `out` or `inout` an entrance and exit with spacing and corners), `animacion-de-texto` (rise, drop, mix letters, stretch, fade, sideways, grow, shrink, blur…; by letter, word, line or whole), `contador` (a number that rolls, with a symbol before or after), `carrusel`, `cursor-y-clic` and `titulo-animado`. Their exact settings, with `ver`.

## Creating one: `{accion:"crear", definicion}`

```json
{
  "id": "entrada-rapida", "nombre": "Entrada rápida", "grupo": "Mis plugins", "descripcion": "Aparece con un fundido corto", "autor": "Ana", "version": "1.0",
  "ajustes": [
    {"id": "cuando", "tipo": "opciones", "nombre": "Cuándo", "valor": "in", "opciones": [["in", "Entrada"], ["out", "Salida"]]},
    {"id": "segundos", "tipo": "deslizador", "nombre": "Duración", "valor": 0.4, "min": 0.1, "max": 2, "paso": 0.05, "unidad": "s"}
  ],
  "acciones": [
    {"si": {"cuando": ["in"]}, "capa": {"animacion": {"entrada": {"animacion": "fade", "segundos": "{segundos}"}}}},
    {"si": {"cuando": ["out"]}, "capa": {"animacion": {"salida": {"animacion": "fade", "segundos": "{segundos}"}}}}
  ]
}
```

- **Settings** (`tipo`): `direccion` (arrows; without `opciones` it brings the 6 of the wipe), `opciones` (buttons), `fichas` (grid with a preview of each option), `deslizador` (slider: `min`, `max`, `paso`, `unidad`; with `"%"` the value goes from 0 to 1 and is shown times a hundred), `numero`, `color` (`#rrggbb`), `interruptor` (true/false) and `texto`. `opciones` accepts `"valor"`, `["valor","Nombre"]` or `{valor, nombre, icono}`. With `"si": {"otroAjuste": ["valor", …]}` a setting is only visible when another one has that value; while it is not visible, its starting value counts.
- **Actions** (each with its optional `si`):
  - `capa`: it is merged into the chosen layers. It carries `animacion` (`entrada`, `salida`, `durante`, each with `animacion`, `segundos`, `cantidad`, `color`, `curva` and, in pixel wipes, `bordes`, `suavidad` and `tinte` from 0 to 1), the text animations `entrada`, `salida` and `bucle` (`"efecto|unidad|orden"` or just the effect) and `tiempoAnim`.
  - `nuevaCapa`: a new layer at the playhead. It is a `pieza` (with `texto`, `segundoTexto`, `valor`, `colores`, `diseno`, `cada`, `tamano`, `velocidad`, `segundos`) or a `texto`, and it also accepts `animacion`, `entrada`, `salida`, `bucle` and `tiempoAnim`.
  - `corte`: `{"transicion":"k-…","segundos":0.6}` at the cut of the chosen clip.
- **“{id}”** puts in the value of that setting. If it is the only thing in the text, it keeps its type (number or yes/no). Inside other text (`"k-pw-{direccion}"`), it is inserted as text.
- Before saving, every option is checked: the animations, pieces and transitions it asks for must exist (look them up with `primecut_catalogo`: `animacionesDeClip`, `animaciones`, `piezas`, `transiciones`), and every “{id}” must be a setting. A built-in id cannot be used; the same id as a custom one replaces it.
- `{accion:"quitar", plugin}` deletes a custom one.

## Installing and sharing

A plugin is shared as a **`.pcp`** file (Prime Cut Plugin), the native format: a zip with `plugin.json` = `{"formato":"primecut-plugin","version":1,"plugins":[…]}`. Double-clicking a `.pcp` opens Prime Cut Pro (or the already open window) and asks “Install this plugin?”. A plugin runs no code: it only combines animations, pieces and transitions, and before entering it is checked the same way as when it is created. Loose `.json` files (one plugin, a list or `{"plugins":[…]}`) are still valid.

- Each plugin can carry `autor` and `version` (“1.0”, “1.2”, “2.0.1”). When installing one with the same id as one you already have, it warns that it is an update (“from 1.0 to 1.1”).
- **In the app**, “Plugins” → “Install”: choose the `.pcp`, drag it onto the module or paste its text. It is also installed by copying it into the `Documentos\Prime Cut Pro\Plugins` folder: it installs itself when the module is opened, and to update it just copy the new one over it. On each plugin's card, “Export” saves its `.pcp`, “Copy” leaves its JSON on the clipboard and “Edit” (or “Copy and edit” if it is built-in) opens it in the creator, with Author and Version.
- **An AI**: `{accion:"instalar", archivo}` installs a `.pcp` or `.json` (it says which were updates); `{accion:"exportar", plugin, archivo}` saves a `.pcp` (or a `.json` if the path ends in `.json`). The ones in the `Plugins` folder already show up in `listar` and are used in capas.json; they are removed by deleting their file.
