# What a `.primecut` file looks like

A project is a **JSON file**. Normally you should **not write it by hand**: `primecut_nuevo`, `primecut_capas` and the other commands create and change it with all the checks (names, limits, curves, fonts). This guide is for **reading** one, understanding what is inside and, if you really can only read and write files, creating a simple one. It describes the essentials, not the whole file: when in doubt, create the layer with a command and see how it saves it.

## The top level

```json
{
  "version": 1,
  "name": "Ejemplo",
  "format": "9:16",
  "fps": 30,
  "duration": 4,
  "media": ["C:/videos/toma.mp4", "generados/toma - fondo 3a20.mp4"],
  "clips": [ { "media": -1, "from": 0, "to": 4, "volume": 1, "muted": true, "canvas": 4 } ],
  "items": [ ],
  "tracks": { },
  "markers": [ { "at": 1.5, "name": "Golpe" } ]
}
```

- `media`: the paths of the files the project uses (videos, photos, audio, cutouts). Layers refer to them **by position** in this list (0, 1, 2…). A path can be **relative to the project folder**.
- `format`: `auto`, `16:9`, `9:16`, `1:1` or `4:5`. `fps` and `resolution` (short side) are optional (automatic without them). `duration` is the project's duration: the commands and the app write it; no need to touch it.
- `clips`: the **main track**, in order, one after another.
- `items`: the layers on top (**connected tracks**): texts, shapes, pieces, photos, videos, sounds and adjustment layers.
- `tracks`: muted, locked or hidden tracks, and their own `name` and `color` (otherwise “Primary”, “Track 1”, “Audio 1”…). `markers`: named marks (in the app they come out as chapters when exporting). `marks`: in and out points marked per file.

## The default background

Every project comes with a black background that **is not a file**: a main-track clip with `"media": -1` and `canvas` (the seconds it lasts). It grows with whatever you put on top. The first video placed on the main track **replaces** it. Old projects with a `Base 16x9.png` image open the same way and are saved without it.

## What `media` means in a clip or layer

| `media` | What it is |
|---|---|
| `0`, `1`, … | The file at that position in the `media` list (video, photo, audio) |
| `-1` | A gap or the default background (with `canvas`) |
| `-2` | A **drawn** layer: text, shape or piece; whichever it is goes in `title` |
| `-3` | An **effects layer** (acts on everything below it); with `cam: true`, a camera |
| `-4` | A **compound** clip: it holds its own list inside (`inner`) |

## A clip or a layer

Usual fields (all optional except the first ones):

- `media`, `from`, `to`: which file and which stretch, in **seconds of the original**. On a drawn layer, `from: 0` and `to` = how long it lasts.
- Only in `items`: `at` = the **timeline second** where it starts; `lane` = the track (1 is the first one on top; higher means higher up and covers more).
- `volume`, `muted`, `speed`, `fadeIn`, `fadeOut`, `opacity`, `blend` (blend mode), `name` and `tag` (color of the timeline card: `rojo`, `naranja`, `amarillo`, `verde`, `turquesa`, `azul`, `morado` or `rosa`; it does not change the video).
- `keys`: keyframes `{ "at": seconds since the layer starts, "x", "y", "zoom", "rotate", "opacity" }` (x and y are offsets, not positions). `keyEase`: the curve.
- `motionBlur`: motion blur. `filter`, `effects`, `color`, `chroma` (chroma key), `mask`, `corners`: what is applied to it.
- Person cutout: `cutout` (which cutout it uses and how its edge is adjusted) and `behind` (a layer that passes **behind** the cut-out person).
- Links between layers: `link`, `follow` (follow another layer), `matte` (crop with another layer).

## `title`: what a `-2` layer draws

A **text**: `text`, `x`, `y` (the center, 0 to 1 of the frame), `size` (fraction of the **height**), `color`, `bold`, `italic`, `uppercase`, `align`, `font`, `outline`, `gradient`, `animIn`, `animOut`, `animLoop`, `animTime`, `animTune` (simple settings of `in`, `out`, `loop` and `emphasis`: `intensity`, `distance`, `delay`, `stagger`, `curve`, `blur`, `repeat`), `animEmphasis` with `emphasisAt` and `emphasisTime`, `anchor` (`top-left`, `top`, … `center`), `align` also `justify`, `weight` (100 to 900), `textCase` (`lower` or `capitalize`), `underline`, `strike`, `wordSpacing`, `figures` (fixed-width digits, as a fraction of the font height), `blockWidth`, `gradientAngle`, `animators`…

- `font`: one from the catalog (`primecut_catalogo` with `que: "fuentes"`), from Google Fonts like `web:<familia>:latin:<pesos>:<Nombre>`, or from Windows like `sys:<nombre>` (it only exists on that computer).

A **shape**: the same, plus `shape`: `{ "kind": "rect", "width", "height", "corner", "color2", … }` (`width` and `height` as a fraction of the **height**; `photo` to fill with a photo, `muestra:<nombre>` for the app's sample ones).

A catalog **piece**: `graphic`: `{ "kind": "tx-swarm", "colors": [...], "size", "font", … }` (`font` is that of all its texts).

## A small real example

```json
{"version":1,"media":[],"clips":[{"media":-1,"from":0,"to":4,"volume":1,"muted":true,"canvas":4}],
 "items":[
  {"media":-2,"title":{"text":"Hola","x":0.5,"y":0.4,"size":0.08,"color":"#ffffff","box":false,"bold":false,"align":"center","font":"web:poppins:latin:400-700:Poppins","animIn":"fade"},
   "name":"Titulo","from":0,"to":2.5,"volume":1,"muted":true,"at":0.5,"lane":1},
  {"media":-2,"title":{"text":"","x":0.5,"y":0.5,"size":0.06,"color":"#ff4d66","box":false,"bold":false,"align":"center","shape":{"kind":"rect","width":0.3,"height":0.1,"corner":0}},
   "name":"Caja","from":0,"to":4,"volume":1,"muted":true,"at":0,"lane":2}
 ],
 "format":"9:16","name":"Ejemplo","duration":4}
```

(Made with `primecut_nuevo` and two layers from `primecut_capas`. To see how anything else is saved, create it with the command and open the file.)

## Things that surprise

- The **units of the commands** (`en`, `hasta`, `x`, `y`, `letra`, `ancho`, `alto`) are not those of the file (`at`, `from`/`to`, `size`, `shape.width`…): the commands translate. If you read the file, `size` and `shape` are in fractions of the height; `x` and `y` of a title, in fractions of the frame.
- A background layer, a text and a shape are **the same thing** in the file (`media: -2` with `title`); what changes is what `title` holds (`shape`, `graphic` or neither).
- Relative paths are resolved **from the project folder**. If a file does not show up when exporting, check `media`.
- A misspelled field can be **silently ignored** (there is no schema to warn you): that is why it is better to use the commands, which do reject what does not exist.
