# Importing SVG (Figma) and icons

An SVG comes in as **editable layers**, not as a picture: rectangles and circles with their radius, paths with all their commands (arcs included), texts with their font, size and color, groups with their transformations, fill, stroke and stroke width, opacity, linear and radial gradients, simple shadows, rounded rectangular clips and images embedded in base64. Names (`id`, `data-name`, `<title>`) are kept as “Group: part” and so is the stacking order. Everything is scaled to fit the frame keeping the proportion (the long side takes 90%).

## In the app

- **Media → SVG**: choose the file and answer “As editable layers” or “As an image”.
- **Dragging** an `.svg` onto the window does the same.
- **Ctrl+V** with an SVG copied from Figma (“Copy as SVG”) pastes it as layers.
- It all comes in as **a single undo step**.

## With the agent

```
primecut_svg {"proyecto":"…", "archivo":"C:/…/pantalla.svg", "en":0, "segundos":5}
primecut_svg {"proyecto":"…", "texto":"<svg …>…</svg>", "en":2, "segundos":4, "x":0.5, "y":0.5, "tamano":1, "grupo":false}
```

- `archivo` or `texto` (one of the two).
- `en` (0) and `segundos` (5): when it enters and how long it lasts.
- `x`, `y` (0.5) and `tamano` (1): center and scale of the whole SVG.
- `grupo` (false): joins the layers in an editable compound. If there are more layers than free tracks, they are grouped into compounds automatically; they are never lost.
- It returns `capas`, `nombres`, `compuestos` and `avisos`.

Afterwards they are touched up with `primecut_capas` or `primecut_cambiar` like any layer: color, stroke width, texts, position, keyframes.

## Interface icons

The Lucide icons (ISC) are also available as **shapes**: in Shapes → Icons, or with the agent:

```
primecut_catalogo {"que":"formas", "buscar":"campana"}
primecut_capas {"proyecto":"…", "capas":[{"tipo":"forma","forma":"icon-bell","color":"#ffd60a","grosor":0.04,"ancho":0.2,"alto":0.2,"en":1,"hasta":3}]}
```

They are searched in Spanish and English (settings, user, send, microphone, bell, heart, house, search…). They are editable vectors: color, stroke width and size like any shape.

## What cannot be converted

Unusual filters, complex masks, patterns, `foreignObject` and rotated texts are skipped **with a warning**; never silently. Images are only accepted embedded in the SVG itself (`data:image/...;base64`), never from external addresses. The SVG comes from outside: no scripts or XML entities are run, and there are limits on size, nodes and depth.

If an SVG brings a rounded rectangular clip, it is applied as a mask to the layers that fit inside it. Gradients with more than three colors take the first, the middle and the last one.
