# Creating your own piece with code

Use this **only** when the catalog (`primecut_catalogo`) and the sampler (`primecut_muestrario`) do not have what is needed. If it is a shape, a text, a card or an interface, it can almost always be built with normal layers (better: they get reused). A custom piece is for what needs its own drawing: particles with depth, a flowing gradient, a card with an animation that does not exist.

The person who uses the piece **does not know how to program**. Declare the important values with `ajuste…`: the inspector shows them sliders, colors, switches and fields, and they never need to open the code.

```text
primecut_crear_pieza { proyecto, nombre, codigo, texto, segundoTexto, colores, valor, fotos, en, hasta, x, y, tamano, ajustes }
primecut_crear_pieza { proyecto, editar: capa, codigo }
primecut_crear_pieza { proyecto, editar: capa, ajustes: { "Tamaño": 180, "Color": "#ff7a18" } }
```

Before saving, it runs on a simulated canvas and returns `error` with line and column, `pasos` (steps), the `ajustes` it declares (name, type, value, range or options) and warnings (it drew nothing, it goes out of the frame, it declares no settings). If the script declares none, the person can only touch the top-level literals that are offered automatically (with less control), so declare the ones that matter. With `ver: [0.5, 2]` it adds the app's frame sheet; with `guardarComo` it saves the piece to your own library (it shows up in `primecut_catalogo`, `que: "biblioteca"`, and in the sampler with `piezas: [{ elemento: "mi-…" }]`).

## What the script sees

It is the body of a function that draws **one frame**. It runs on every frame:

- `t`: seconds since the layer starts (already with speed applied). `dur`: how long it lasts.
- `W`, `H`: the frame. `H = 1000` and `W = 1000 × aspect ratio` (1778 in 16:9, 562 in 9:16).
- `g`: the canvas. Origin at the top left. `x = y = 0.5` on the layer does not shift it; `tamano` scales.
- `texto`, `segundo`, `lineas` (the lines of `texto`), `valor`, `colores` (list) and `color` (the first one).
- Helpers: `limitar`, `mezclar`, `fase`, `suave`, `entra`, `sale`, `rebote`, `azar(n)` (repeatable), `ruido(x)`, `rgba(color, alfa)`, `mezclarColor(a, b, k)`, `enTiempo(lista, t, columna, siNoHay, curva)` (below), `fuente(tamaño, peso, familia)`, `escribir(texto, x, y, tamaño, color, peso)`, `medirTexto`, `partir(texto, ancho, tamaño)`, `circulo(x, y, r, relleno, trazo, grosor)`, `caja(x, y, w, h, radio, relleno)`, `linea(x1, y1, x2, y2, color, grosor)`, `brillo(x, y, r, color, alfa)`, `sombra(color, desenfoque, dx, dy)`, `desenfoque(px)`, `modelo(0, x, y, alto, {giro, inclinacion…})` (a 3D model, with `modelo3d` in the layer: see `capas-3d`), `foto(i, x, y, w, h, radio)` (the layer's photos: paths or from the catalog, “muestra:nombre”).
- `Math` (without `random`), the normal list and text methods (`sort` too), `toFixed` on numbers, `String(x)` and `Number(x)`. To change a variable, declare it with `let`.
- **Holes:** with `g.globalCompositeOperation = 'destination-out'` what you draw erases what the piece already painted; the piece paints on its own canvas, so what is behind shows through the hole (a hollow star in a logotype).
- **Motion blur:** the app applies it by averaging several instants (do not draw trails by hand). Compute positions from `t` only, storing nothing between frames. It is tuned with `estela` (3 in custom pieces; 0 to 6) in `primecut_crear_pieza`: raise it for particles, and set it to 1 or 0 if there is text that must stay readable while it moves.

Units: multiply what `primecut_medir` measured: `x * W`, `y * H`, `ancho * H`.

## Settings: controls without code

These helpers return the current value and **declare a control** in the inspector. The person changes it there; the script is not rewritten and the value is saved in the project (also when duplicating and when saving the piece to the library).

- `ajuste(nombre, valorDeFabrica, mínimo, máximo, paso?)` → slider with its number.
- `ajusteColor(nombre, '#rrggbb')` → color picker.
- `ajusteTexto(nombre, 'texto')` → text field (several lines if the value has them).
- `ajusteSiNo(nombre, true)` → yes/no switch.
- `ajusteOpcion(nombre, 'a', ['a', 'b'])` → dropdown list; the default value must be in the list.
- `ajustePunto(nombre, x, y)` → `{x, y}` from 0 to 1; besides two fields, it is dragged with a handle on the viewer.

**An animation the person can change:** `const r = enTiempo(ajusteTexto('Radio en el tiempo', '0:0.07 1.2:0.12'), t) * H`. The list is “second:value” separated by spaces (or a list `[[s, v], …]`); with more columns (“s:v1:v2”) it picks with `columna` (1, the first). Before the first keyframe the value is the first one; with no keyframes, `siNoHay` (0). `curva`: `'lineal'` (default), `'mantener'` (still until the next one, for things animated at a few frames per second) or `'suave'`. A text setting stores 500 characters: keep only the keyframes that the straight line between their neighbors does not explain.

Rules: at most 40 settings per piece; a setting declared twice (or inside a loop) counts once; names go in Spanish and are read in the inspector. If a saved value is not valid, it goes back to the default. From `primecut_capas` the same values go in `controles`: a piece reused in several layers (copies, echoes, versions) with different settings in each. Do **not** use `ajuste…` for things that already arrive through `texto`, `segundo`, `color`, `colores` or `valor` unless needed: you would duplicate the control.

If the script declares none, the top-level `const`/`let` with a literal (number, color, text or yes/no) that is never reassigned are offered automatically. Changing them rewrites that literal in the code; it is the last resort, not what is expected of a new piece.

## Limits and rules

- Script of 20,000 characters; ~400,000 steps, 20,000 drawings, 64 call depth, lists of 20,000 and texts of 10,000.
- Whitelist: `let`/`const`, `if`, `for`, `for of`, `while`, `break`, `continue`, `return`, functions and arrows, lists, objects, destructuring and `spread`. There is **no** `this`, `new`, `class`, `async`, `await`, regex, `try`, `throw`, `import` or `eval`; nor `Number.isFinite` or `Number('0x…')`: a finite number satisfies `v - v === 0`.
- The canvas only allows its permitted methods and properties. For the font use `fuente(...)` or `escribir(...)`; to blur, `desenfoque(px)`. No system randomness: `azar(n)`.
- If the script fails, the layer shows a warning and the project goes on. Fix it with `editar`.


Full examples are in “crear-ejemplos”.
