# Lottie: import and export

Lottie is the animation JSON used by websites and apps. **It is not a video**: it carries no video, audio or animated pixels. Prime Cut Pro reads and writes it without installing anything.

## In the app

- **Import**: in Media, the “Lottie” button (or drag a `.json` or `.lottie` onto the window). If you choose a JSON that is not Lottie, you are warned and nothing is touched.
- **Export**: in “Export”, “Save as Lottie…”, or right-click on the chosen layers → “Save as Lottie…”.
- Before saving, **the list of what does not travel** appears. If you accept, it is saved anyway; nothing is lost silently.
- The import lands at the playhead and takes **a single Undo step**. If there are more layers than tracks, they are grouped into an editable compound.

## What travels

- Shapes: rectangle with radius, ellipse, polygons, stars and custom paths, with fill, linear or radial gradient, stroke, caps and trim.
- Texts as text layers: font, size, color, alignment and several lines.
- Images embedded in base64.
- Position, scale, rotation, opacity and anchor, with their keyframes and curves.
- Precompositions and simple masks (rectangle, ellipse and free).
- The project's compounds come out as precompositions.

Smooth, constant, ease-out and ease-in curves are written as bezier; “hold” as still keyframes (`h: 1`). **Springs, bounces and overshoots** do not fit in a bezier: they are sampled at the Lottie's frames per second (the test measures the error and keeps it below 0.02 of the frame width).

## What does not travel (you are told before saving)

Video and audio, effects and filters, color correction, chroma key, background removal, motion blur, glass and materials, pieces drawn by code, letter animations, transitions, repeaters, shadows, special fills, animated or compound masks, photos inside a shape and parenting (it is flattened into each layer's keyframes).

## With the agent

```json
{"orden": "importar", "proyecto": "C:/video.primecut", "archivo": "C:/animacion.json", "en": 0}
{"orden": "exportar", "proyecto": "C:/video.primecut", "archivo": "C:/salida.json", "fps": 30}
{"orden": "exportar", "proyecto": "C:/video.primecut", "capas": ["Título", "Tarjeta"]}
```

Export returns `archivo`, `capas`, `formas`, `textos`, `imagenes`, `compuestos`, `segundos`, `fps` and, if something does not travel, `noViaja` with the list. Import returns `capas`, `segundos`, `fps`, `imagenes` and `avisos`.

## Limits and security

- A `.json` of up to 32 MB; a `.lottie` (zip) of up to 64 MB. Up to 2,000 layers and 120 images (4 MB per image).
- A file from outside **runs nothing**: expressions, effects and external addresses are ignored. External images are not loaded; embedded ones are.
- On import, names, stacking order, colors, timing and curves are kept. What cannot be converted comes out in `avisos`.
