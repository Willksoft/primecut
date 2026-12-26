<!-- fuente: docs/PROGRAMAR.md af458785939e -->
# How everything is built with code

*[Español](PROGRAMAR.md) · English*

This guide shows, with examples you can copy, how each part of Prime Cut Pro is programmed: a whole video, animated
text, effects, transitions, entrances and exits, pieces with their own drawing, materials, cameras and plugins.

The project's field and command names are Spanish (`capas`, `texto`, `claves`…): they are the real names the app,
the console and the MCP server understand, so they stay as they are in the examples.

There are two paths:

- **Without touching the app** (any person or AI): `.primecut` projects in JSON, the console, the MCP server, custom
  pieces with a canvas script, effects with formulas and `.pcp` plugins. What you make this way is saved in your own
  library and shared as a single file.
- **Inside the code** (this repository): what ships **built in** with the app for everyone.

Units are always the same: times in **seconds of the video**; `x`, `y` is the **center**, from 0 to 1 of the width and
height; sizes and font size as a **fraction of the frame height** (the full width is 1.778 in 16:9 and 0.5625 in 9:16).

---

## 1. A whole video with layers (without touching the app)

A project is built by sending a list of layers. With the MCP server it is `primecut_capas`; from the console,
`node agent/cli.ts capas <project> capas.json` (`--probar` validates it without saving). The first layer in the list
ends up at the bottom.

```json
{
  "proyecto": "My ad",
  "capas": [
    { "tipo": "forma", "nombre": "Fondo", "pista": "principal", "en": 0, "hasta": 4,
      "forma": "rect", "ancho": 1.778, "alto": 1, "relleno": "degradado", "color": "#0b0b12", "color2": "#24243a", "angulo": 90 },

    { "tipo": "texto", "nombre": "Título", "en": 0.3, "hasta": 4,
      "texto": "Bring your ideas to life", "letra": 0.09, "peso": 700, "color": "#ffffff", "x": 0.5, "y": 0.45,
      "claves": [
        { "en": 0.3, "y": 0.52, "opacidad": 0, "bezier": [0.16, 1, 0.3, 1] },
        { "en": 0.9, "y": 0.45, "opacidad": 1 }
      ] },

    { "tipo": "pieza", "nombre": "Botón", "pieza": "subscribe", "en": 1.2, "hasta": 4, "x": 0.5, "y": 0.66,
      "texto": "Subscribe", "segundoTexto": "Subscribed", "colores": ["#ff3b30"] },

    { "tipo": "sonido", "archivo": "sonidos/whoosh.mp3", "en": 0.25, "volumen": 0.8 }
  ]
}
```

- **`claves`**: keyframes. Whatever a key does not set stays as in the previous one. `bezier` is the curve up to the
  next key: `[0.16,1,0.3,1]` eases in on arrival, `[0.87,0,0.13,1]` is a hard snap, `[0.34,1.56,0.64,1]` overshoots
  and settles.
- **`animar`**: any property with its own curve, like the After Effects graph editor:

```json
{ "animar": { "recorteFin": [[0, 0], [1.2, 1, [0.16, 1, 0.3, 1]]], "escalaX": [[0, 0.2], [0.5, 1]] } }
```

- **`expresiones`**: one formula per property, computed every frame: `{ "expresiones": { "giro": "wiggle(2, 0.05)" } }`.
- **`entrada`**, **`salida`** and **`bucle`**: catalog movements by name (for example `"entrada": "Warp desde abajo"`).
- **`efectos`**: catalog effects, or with a zone: `{"efecto":"Orillas borrosas","fuerza":0.8,"zona":{"forma":"radial","x":0.5,"y":0.4,"desde":0.3,"suavidad":0.4}}`.

Every field, with its limits: the [capas](../agent/skills/primecut/capas.md) and
[capas avanzado](../agent/skills/primecut/capas-avanzado.md) guides. To see the result without exporting:
`primecut_ver_cuadros` or `node agent/cli.ts mirar <project> --segundos "0.5|1|2"`.

### With a Node script

For long videos it pays to generate the layers with a program. That is how the recreations in `tools/instagram/` are
made (for example `tools/instagram/DeZoePdMpYc.mjs`): each scene is a function that returns layers, with helpers to
repeat what looks alike.

```js
// escena.mjs — a phrase that comes in word by word
export function frase(R, texto, en) {
  return texto.split(' ').map((palabra, i) =>
    R.capa({
      tipo: 'texto', nombre: `Frase: ${palabra}`, texto: palabra,
      en: en + i * 0.08, hasta: en + 3, letra: 0.07, x: 0.3 + i * 0.12, y: 0.5,
      claves: [
        { en: en + i * 0.08, y: 0.56, opacidad: 0, bezier: [0.16, 1, 0.3, 1] },
        { en: en + i * 0.08 + 0.45, y: 0.5, opacidad: 1 },
      ],
    }))
}
```

---

## 2. Animated text

**No code**: a text takes catalog `entrada`, `salida` and `bucle`, and each letter, word or line can come in on its
own with **animators** (guide [capas-animadores](../agent/skills/primecut/capas-animadores.md)). A text style (font,
colors, box, outline, animation) is saved with `primecut_biblioteca guardarEstiloDeTexto` and then applied with
`"estilo": "My style"`.

**Built in**: text packs live in `ui/src/model/textpacks.ts`. A pack is one to three layers with their entrance. The
entrance is written `'movement|by what|direction'`: the movement (`fade`, `up`, `wipe`…), whether it goes `all`
at once, by `word` or by letter, and which way.

```ts
pack('cartel-lanzamiento', 'Lanzamiento', 'Cartel',
  [text('YA\nDISPONIBLE', 0.5, 0.42, 0.08, WHITE, { leading: 0.95, ...onBox(BLUE) }), { in: 'wipe|all|forward' }],
  [small('Descárgalo gratis', 0.6), { in: 'fade|word|forward' }]),
```

Add it to its group's list and it shows up by itself in the Text module. Texts are measured in 16:9 and, with `fit`,
they reposition in other formats.

---

## 3. Animated effects

**No code**: a new effect made of formulas over the numbers the engine already draws. Each number comes from an
expression in `t` (seconds) and `a` (strength from 0 to 1):

```json
{ "accion": "guardarEfectoNuevo", "nombre": "My heartbeat",
  "parametros": { "zoom": "1 + 0.3 * a * beat(t, 0.7, 5)", "flash": "0.1 * a" } }
```

You can use `t`, `a`, `pi`, `tau`, `+ - * / % ^`, comparisons and `sin`, `cos`, `abs`, `min`, `max`, `clamp`, `mix`,
`hash`, `beat`, `tri`, `saw`, `si`. The list of numbers (`zoom`, `dx`, `dy`, `angle`, `flash`, `blur`…) is in the
catalog with `que: "numerosDeEfecto"`.

**Built in**: in `ui/src/model/animfx.ts`, one line per effect with `fx(group, id, name, (t, a) => numbers)`:

```ts
fx('Movimiento', 'latido-doble', 'Latido doble', (t, a) => ({
  zoom: 1 + 0.22 * a * (beat(t, 1, 12) + beat(t + 0.75, 1, 12) * 0.6),
})),
fx('Movimiento', 'temblor', 'Temblor', (t, a) => ({
  zoom: 1 + 0.08 * a,
  dx: (hash(Math.floor(t * 24)) - 0.5) * 0.06 * a,   // never Math.random(): preview and export must match
  dy: (hash(Math.floor(t * 24) + 7) - 0.5) * 0.06 * a,
})),
```

If the effect needs a new per-pixel number (the existing ones are not enough), add it at the end of `PARAMS` in
`animfx.ts`, in the shader `ui/src/media/gl.ts` **and** in `src/PrimeCut.Engine/Animate.cs`, with the same index:
otherwise the export will not look like the preview.

---

## 4. Clip entrances, exits and animations

They live in `ui/src/model/motion.ts` (`ENTRANCES`, `COMBOS`) and, the cutout VFX, in `ui/src/model/motion-vfx.ts`.
To come in or go out, `k` goes from 1 (outside) to 0 (in place); at `k = 0` the layer must be exactly as it was. `a`
is the strength.

```ts
kind('Cámara', 'cam-zoom', 'Zoom de cámara', (k, a) => ({
  zoom: 1 + 0.6 * a * k,  // arrives large…
  zblur: 0.4 * a * k,     // …with zoom blur
  alpha: show(k),         // and is fully visible right away
})),
```

A richer VFX (simplified from `motion-vfx.ts`): it arrives stretched along the gesture, with a trail and burned to
white.

```ts
const warp = (dx: number, dy: number, bright: number) => (k: number, a: number) => ({
  dx: dx * (0.35 + 0.65 * a) * k,
  dy: dy * (0.35 + 0.65 * a) * k,
  sx: 1 + 1.6 * a * k,       // stretched
  dblur: 0.45 * a * k,        // directional blur
  flash: bright * Math.min(1, 1.6 * k),
  edge: 1,
})
vfx('warp-izquierda', 'Warp desde la izquierda', warp(-0.9, 0, 0.6))
```

If the exit is not the entrance reversed, also give `leave`. Without code, a movement made with keys is saved with
`primecut_biblioteca guardarMovimiento`.

---

## 5. Transitions

**No code**: select the layers at the end of one scene and the start of the next, right-click → «Guardar como mi
transición» (or `primecut_biblioteca guardarTransicion`).

**Built in**: in `ui/src/model/ktrans.ts`, `own(group, id, name, p => ({ a, b }))`. `p` goes from 0 to 1; `a` is
what leaves and `b` what comes in. At `p = 0` what leaves is still, and at `p = 1` what comes in is at rest.

```ts
own('Zoom', 'zoomin', 'Zoom adentro', (p) => ({
  a: { zoom: 1 + 1.6 * ease(p) },
  b: { zoom: 0.5 + 0.5 * ease(p), alpha: cross(p) },
})),
```

---

## 6. Pieces with their own drawing

### Without touching the app: a custom piece

A custom piece is a script that draws **one frame** on a canvas; it runs every frame with `t` (seconds since the layer
started), `W`, `H` (`H = 1000`) and the canvas `g`. With `ajuste…` it declares controls the person changes in the
inspector without seeing the code. Helper names are Spanish, as the app defines them.

```js
const fondo  = ajusteColor('Fondo', '#0b0b12')
const color  = ajusteColor('Puntos', '#7cc4ff')
const cuantos = ajuste('Cuántos puntos', 400, 50, 1500, 10)
const radio  = ajuste('Radio', 0.32, 0.1, 0.6, 0.01) * H
const giro   = ajuste('Giro por segundo', 0.25, -2, 2, 0.01)
const centro = ajustePunto('Centro', 0.5, 0.5)

g.fillStyle = fondo
g.fillRect(0, 0, W, H)
for (let i = 0; i < cuantos; i++) {
  // Fibonacci sphere: every dot spread evenly
  const y = 1 - (i / (cuantos - 1)) * 2
  const r = Math.sqrt(1 - y * y)
  const angulo = i * 2.39996 + t * giro * Math.PI * 2
  const x = Math.cos(angulo) * r
  const z = Math.sin(angulo) * r
  const delante = (z + 1) / 2
  circulo(centro.x * W + x * radio, centro.y * H + y * radio, 1.5 + 2.5 * delante, rgba(color, 0.25 + 0.75 * delante))
}
```

Create it with `primecut_crear_pieza { proyecto, nombre, codigo, en, hasta }` (or with `"pieza": "propia"` and
`codigo` in `primecut_capas`); it first runs on a test canvas and returns the error with its line if there is one.
With `guardarComo` it stays in the library for any project. The helpers (`circulo`, `caja`, `linea`, `escribir`,
`brillo`, `foto`, `enTiempo`, `azar`, `ruido`…) and the limits are in the [crear](../agent/skills/primecut/crear.md)
guide, and there are complete pieces in [crear-ejemplos](../agent/skills/primecut/crear-ejemplos.md).

**An animation the person can change**: `const r = enTiempo(ajusteTexto('Radio en el tiempo', '0:0.07 1.2:0.12'), t) * H`.

### Without touching the app: HTML layer and video in code

An **HTML layer** is HTML and CSS with `@keyframes`. Its graphic is `kind: 'html'`, with the HTML in `code`.
`ui/src/media/htmllayer.ts` draws it:

1. It opens the HTML once in a frame with no scripts.
2. It tags each animated element with its delay, and embeds fonts and images.
3. For each frame, it puts that XHTML inside an SVG, freezes the animations at their second (`estiloEnInstante` in
   `ui/src/model/htmllayer.ts`) and turns it into an image.

The image arrives a little later. The viewer repaints when it arrives (`alCuadroHtml`), and export waits for it
(`faltanHtml`, `completo`).

If the HTML has a `<script>`, it takes another path (`ui/src/model/htmlguion.ts` and `ui/src/media/htmlguion.ts`). The
document, with its libraries (`<script src>` from jsDelivr, unpkg or cdnjs, downloaded with `stored`) and images
inside, opens in a `sandbox="allow-scripts"` frame with a CSP that allows no network. Before anything else,
`instalarReloj` replaces `performance.now`, `Date`, the timers, `requestAnimationFrame` and `Math.random` with the
video's. For each frame, the app asks it to “go” to t:

1. The clock advances in 1/60 s steps (going back reopens the frame).
2. `motorHtml` sets every Web Animation and transition to its instant and writes their values into a copy of the
   document. It freezes `@keyframes` with a negative delay and swaps each `<canvas>` for its image.
3. The XHTML comes back and is painted like any other.

The selftest is `htmlguion`.

```js
// intro.video.mjs → node agent/cli.ts codigo intro.video.mjs [--vigilar] [--tabla rows.csv]
export default ({ datos }) => ({
  formato: '9:16',
  segundos: 5,
  capas: [
    { texto: datos.titular ?? 'Hello', y: 0.4, en: 0, hasta: 5 },
    { html: '<h1>Code</h1>', css: 'h1{font:800 110px Inter;animation:a .8s both}@keyframes a{from{opacity:0}}', en: 0.5, hasta: 5 },
  ],
})
```

The **video in code** lives in `agent/codigo.ts`, behind the `primecut_codigo` command:

- It loads the module and checks the composition.
- It assembles the layers with `applyLayers` in a separate project, and only then saves it.
- It records each project's fingerprint, so it never overwrites one that was changed afterwards.

The interface's **Code** module (`ui/src/components/CodePanel.tsx`) uses that same command. The app
(`MainWindow.Codigo.cs`) saves the text to a `.mjs` and runs `codigo … --proyecto <scratch> --sobrescribir` with Node.
The interface then puts the result, with `replaceProject` (one undo step), into the project it created for the code.

The guide for agents: [codigo](../agent/skills/primecut-en/codigo.md).

### Built in: a catalog piece

1. Its card, in a `ui/src/model/kit-*.ts` (`KitKind`): `kind`, name, group, text and options (`seconds`, `photos`,
   `glass`, `settle`…). Add it to `KIT` in `ui/src/model/kit.ts`.
2. Its drawing, in `ui/src/media/`: `DRAW['type'] = (b) => …`. `b` carries the canvas `g`, the unit `u`, the colors
   (`accent`, `panel`, `ink`), the texts (`title.text`, `second`), `value`, the time `t` and the frame `frame`.
   Import it in `ui/src/media/graphics.ts`.

```ts
DRAW['mi-boton'] = (b) =>
  unit(() => {
    enter(b)                                   // the built-in arrival
    const hecho = b.t > 1.3
    const ancho = measure(b, b.title.text, 44) + 150
    button(b, hecho ? b.second : b.title.text, ancho, hecho ? b.panel : b.accent, hecho ? b.ink : over(b.accent))
    click(b, 40, 10, 1.3)                      // the cursor that clicks at 1.3 s
  })
```

Nothing truly random (use `hash`), and whatever is drawn with several strokes goes inside `unit()` so it can be split
into parts.

---

## 7. Materials, gradients and backgrounds

**No code**: `primecut_biblioteca guardarMaterial` / `guardarAcabado` (and `primecut_referencia` suggests a palette and
gradient from an image). Color variations of something that already exists always go in as a setting, not as a new
card.

**Built in**: gradients in `ui/src/model/gradients.ts` (the order is the drawing's number: new ones go at the end),
materials in `ui/src/model/material-presets.ts` and, if they need a new drawing, their shader in
`ui/src/media/material.ts`.

```ts
g('aurora-fria', 'Aurora fría', '#36e2c4', '#3a6bff', '#050816', 3),  // colors: main, second, base; drawing 3
```

Glass blurs what is beneath it: check it over a photo, not over black.

---

## 8. 3D cameras

One more recipe in `CAMERA_PRESETS` in `ui/src/model/camera-presets.ts` (lens, move or depth of field), with its test
in `ui/src/model/cameras.test.ts`. The Cameras module and the agent catalog (`que: "camaras"`) pick it up by
themselves. Guide: [capas-3d](../agent/skills/primecut/capas-3d.md).

---

## 9. Plugins (.pcp)

A plugin bundles settings with a preview and an «Aplicar» (Apply) button that builds pieces, animations and
transitions that already exist. Your own needs no code: `primecut_plugins crear`; a built-in one is a `PluginDef` in
`ui/src/model/plugins.ts`. The full format is in the [plugins](../agent/skills/primecut/plugins.md) guide.

---

## 10. Ready-made projects (templates)

A `MotionPlan` like those in `ui/src/model/templates.ts` and its card **at the start** of `PROJECTS` in
`ui/src/model/ready.ts`. Layers are named «Group: part», and that way each group enters the library by itself.
Generated recreations (like `ui/src/model/instagram/DeZoePdMpYc.ts`) are registered at the start of
`ui/src/model/instagram/index.ts`.

---

## 11. The native VST plugin component

`src/PrimeCut.Vst/host.cpp` is a separate console program that opens `.vst3` files; the app talks to it through a job
file and it answers with one `@@OK {…}` line. It is built with `compilar.ps1` (called by `run.cmd` and `publicar.cmd`),
which downloads Steinberg's SDK at fixed revisions. The plugin in `prueba/` lets you check it sample by sample:

```powershell
.\src\PrimeCut.Vst\compilar.ps1 -Prueba
```

For the `vst` self-test, `PRIMECUT_VST_DIR` points at `src\PrimeCut.Vst\bin\prueba` and `PRIMECUT_VST_CERRAR=800` closes
the window by itself. Only plugins from this computer's plugin folders are loaded: someone else's project cannot make
another file run.

---

## 12. Spaces, team and Google Drive

A **space** holds **projects**, a project holds **folders**, and **videos** go in them. In the code, the project is a `tablero`
and each of its videos a `tarjeta`, which points to the `.primecut` that opens with it (`ui/src/videos.ts`).

Sharing has no server of its own: each shared space, `tablero` or `.primecut` is a JSON document in the Drive of whoever creates it.
`ui/src/model/nube.ts` merges it field by field (the last write wins), so two people can change different videos at the same
time; `tablero.ts` and `espacio.ts` are its rules, and `ui/src/compartido.ts` handles the turns of a project. In C#,
`GoogleAccount.cs` signs in through the person's browser, `DriveFiles.cs` uploads and downloads, and `MainWindow.Cloud.cs`
joins them.

Google access is not in the public code. To build your own copy, create a “Desktop app” OAuth client in Google Cloud, with the
Drive and Picker APIs and only the `drive.file` scope, and save `{"id": "…", "clave": "…"}` in
`%USERPROFILE%\.primecut\google-cliente.json` (or give the path in `PRIMECUT_GOOGLE`): it is embedded when building. Without it everything works except sharing. It is
never uploaded to the repository. On GitHub it comes from the encrypted secret `GOOGLE_CLIENTE` (that same JSON); without
it, the packages built there have no connection to Google.

The `nube` self-test goes through signing in, sharing, turns, space and client against a simulated Google on the same
computer:

```powershell
.\tests\autoprueba.ps1 -App "<folder>\Prime Cut Pro.exe" -Prueba nube
```

---

## 13. Agent mascots

- **A shape:** `FORMAS` in `ui/src/model/mascotas.ts`. `silueta` is the body, a single-color SVG inside a 100 × 100 circle; the
  gradient gives it its color. Ears, wings or a tail go in `partes`, each with its pivot and its movement: the gap with the
  body is made for you.
- **An outfit:** `CABEZA`, `CARA` or `ESPALDA` in `ui/src/model/mascotas-cosas.ts`. Head items carry `suelo` (how far down the
  drawing goes), so they float at the same distance as the rest.
- **A ready-made mascot:** one line in `MASCOTAS`, with its shape, color and outfits.
- The pieces hang from springs (`ui/src/model/muelles.ts`): you don't have to animate how they react.
- **What it says when you come back to a video:** `PREGUNTAS` in `ui/src/model/saludos.ts`, each with its answers and gesture.
- Add the names to `ui/src/i18n/en.json` and run `node web/scripts/personaje.mjs`, which takes the mascot to the website.

## After programming something

1. Make it reachable for AI too: `agent/` and the skill (`agent/skills/primecut`, with identical copies in
   `.claude/skills` and `.agents/skills`).
2. The help (`ui/src/model/help.ts`), `README.md`, the [changelog](../CHANGELOG.en.md) (it comes from
   `web/lib/novedades.ts` and `web/lib/en/novedades.ts`, with `npm run cambios`) and, if the scope changes, the
   [PRD](../PRD.en.md).
3. Check from the root: `npm run check`, `npm --prefix ui run build` and `dotnet build -c Release`. If you touch the
   installer or the updates, also `tests/instalador.ps1` and `tests/actualizacion.ps1` (a real update, with a test installer
   and a test website; it needs the published app and no Prime Cut Pro open).
   The full test suites also run on GitHub, spread over several machines: when pushing to `main`, to a `prueba/…` branch
   (it publishes nothing) or by hand, in *Actions → Comprobaciones*.
4. Really look at it, also mid-gesture: `node agent/cli.ts mirar <project> --segundos "0.2|1|2.5"`.
5. The website documentation (`/documentacion`, `/en/docs`) builds itself from these same files.

More detail by topic: [ampliar](../agent/skills/primecut/ampliar.md) (table of where each thing goes),
[library](BIBLIOTECA.en.md) (packs and sharing) and [CONTRIBUTING](../CONTRIBUTING.en.md).
