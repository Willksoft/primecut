# Video with code: compositions and HTML layers

Prime Cut Pro has its own system for making video with code. It doesn't use Remotion or HyperFrames, and it's MIT licensed. It has two parts, and you can use them together:

1. **Code composition**: a `.mjs` module describes the video, and it becomes an editable `.primecut` project.
2. **HTML layer**: HTML, CSS and JavaScript (`@keyframes`, transitions, GSAP, anime.js, canvases…), painted frame by frame inside the video on the video's clock.

The result is always a normal project: you open it, adjust it in the app and export it like any other.

## The composition (`.mjs`)

```js
// intro.video.mjs
export default {
  nombre: 'Intro',
  formato: '9:16',      // 16:9, 9:16, 1:1 or 4:5
  segundos: 6,
  fps: 30,              // optional, as in primecut_ajustes
  capas: [
    { tipo: 'forma', forma: 'rect', ancho: 0.5625, alto: 1, color: '#ffffff', en: 0, hasta: 6 },
    { texto: 'Bring your ideas to life', letra: 0.07, y: 0.4, en: 0.3, hasta: 6 },
    { html: '<div class="chip">New</div>', css: '.chip{…}', en: 0, hasta: 6 },
  ],
}
```

- `capas` uses **the same vocabulary as `primecut_capas`**: text, shapes, pieces, photos, videos, sound, keyframes and animation (topic `capas`).
- Paths to photos, videos and sounds are read **from the module's folder**.
- The module can also export a **function** that receives `{ datos, indice, total }` and returns the composition. That's how you make variants: one video per table row.
- Since it's JavaScript, you can compute anything: repeat layers with `Array.from`, stagger timings, read colors from a brand object, and so on.

### Converting it

- MCP: `primecut_codigo { archivo: "C:/videos/intro.video.mjs" }` returns `proyecto`, `capas`, `segundos` and `siguiente`.
- Console: `node agent/cli.ts codigo intro.video.mjs`.
- The project is saved next to the module, under the module's name: `intro.video.mjs` → `intro.primecut`. Pass `proyecto` to choose another path.
- With `exportar: true` you also get the video. Only do this if the person asks for it.

### In the app: the “Code” module

The person can also write it inside Prime Cut Pro: the “Code” module in the top bar, with a ready example. “View” (Ctrl+Enter) builds it with this same command and shows it in the viewer. The first time it creates a new project and after that it rebuilds that same one (Ctrl+Z goes back), without touching any other open project. “Open” and “Save” work with `.mjs` files; with one open, “View” saves it first and its paths are read from its folder. It needs Node (Settings → Agents). An AI driving the window cannot use this module: it uses `primecut_codigo`.

### One video per row

```bash
node agent/cli.ts codigo promo.mjs --tabla clients.csv
```

With a function, `datos` is the row: the first CSV line holds the column names. A `.json` file or `filas: [...]` also works. The projects go into a folder named after the module, and the `archivo` column names each one.

### Live view while you write

```bash
node agent/cli.ts codigo intro.video.mjs --vigilar
```

It rebuilds the project every time you save the module. If Prime Cut Pro is open with Agents on, it opens the project the first time and then pushes each new version right away. It does this only while that same project stays open and nobody has changed it in the window. You can't watch from MCP, because watching is a command that keeps running and waiting for changes.

### The code is the source, but it never overwrites changes

Every project made from code is recorded with its fingerprint. If someone changes the project afterwards, in the app or by hand, rebuilding fails with «no lo piso» ("won't overwrite"). To rebuild anyway, pass `sobrescribir: true`. Otherwise, move the change into the `.mjs` or use another `proyecto`. If a layer fails, the existing project stays as it was.

## The HTML layer

```json
{ "html": "<h1>Hello</h1>", "css": "h1{font:800 120px Inter;animation:in .8s both}@keyframes in{from{opacity:0;transform:translateY(40px)}}", "en": 0, "hasta": 4 }
```

- In `primecut_capas`, `html` (and optionally `css`) creates an HTML layer; with `editar`, it changes one. In the app it is "Animated HTML" (Elements), and its code box is in the content tab.
- **Write it for 1080 high.** In 16:9 the canvas is 1920×1080 CSS pixels; in 9:16 it is 608×1080. The layer covers the whole frame: `x` and `y` move it, and its size scales it from the center.
- **Animations**: `@keyframes` with `animation`. You can use delays, easing curves and several animations at once, also on `::before` and `::after`. Each frame freezes the animations at its own second, so **it looks and exports the same**, whatever the computer's speed. Second 0 is the start of the layer.
- **Fonts**: free catalog fonts (Inter, DM Sans, Space Grotesk…) are embedded automatically from their name in `font-family`. Fonts installed on the computer also show.
- **Images**: each `<img src="…">` is embedded when the layer is prepared. Put large photos in photo layers instead.
- **JavaScript on the video's clock**: `<script>` tags run in an isolated frame where `performance.now`, `Date`, `setTimeout`, `setInterval`, `requestAnimationFrame` and `Math.random` (seeded) follow the layer's second. Script frames land every 1/60 s; GSAP, Web Animations (`el.animate`) and CSS transitions come out at the exact instant. Going back reopens the frame and runs it again from 0, so **the same second always comes out the same**. A `<canvas>` drawn by the script comes out as an image.
- **Libraries**: `<script src>` only over https from `cdn.jsdelivr.net`, `unpkg.com` or `cdnjs.cloudflare.com`. The app downloads them once, keeps them and puts them inside; any other source is removed with a warning. A `<script type="module">` cannot import from the internet: use the UMD build (`gsap.min.js`).
- **Isolated**: the script cannot see the app, files or the internet (no `fetch`). Iframes, `<link>` and `javascript:` are removed; `@import` and internet `url()` in the CSS load nothing.
- **GSAP**: animate with a normal timeline, without pausing it; second 0 is the start of the layer.
- **Looping canvases**: if the drawing calls itself with `requestAnimationFrame(f)`, do not reuse `f` inside it (a point, a curve): you hide it and the drawing stays on the first frame or fails. Look at two moments of the layer, not one. To compute motion use `performance.now()`, not a counter.

```html
<div class="box"></div>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js"></script>
<script>
  gsap.timeline()
    .from('.box', { scale: 0, rotation: -90, duration: 0.8, ease: 'back.out(1.7)' })
    .to('.box', { x: 600, duration: 1.2, ease: 'power3.inOut' })
</script>
```
- Up to 200,000 characters.

## When to use each

- **Normal layers** (text, shapes, pieces) are what you can edit by hand in the app. Start with them.
- **HTML layer**: layouts that are easy in HTML, such as cards, lists, tables, CSS charts, and titles with several lines and styles. Also for animations already written in `@keyframes`, GSAP or anime.js.
- **Own piece** (`primecut_crear_pieza`, topic `crear`): frame-by-frame drawing on a canvas with code, for particles, curves and anything that depends on `t`.
- **Code composition**: when the video comes from data, when it repeats with variants, or when you want to version it in git.
