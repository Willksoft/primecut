# Cómo se crea todo con código

*Español · [English](PROGRAMAR.en.md)*

Esta guía enseña, con ejemplos que se pueden copiar, cómo se programa cada cosa de Prime Cut Pro: un video entero,
textos animados, efectos, transiciones, entradas y salidas, piezas con dibujo propio, materiales, cámaras y plugins.

Hay dos caminos:

- **Sin tocar la aplicación** (cualquier persona o IA): proyectos `.primecut` en JSON, la consola, el servidor MCP,
  piezas propias con un guion de lienzo, efectos con fórmulas y plugins `.pcp`. Lo que se hace así se guarda en la
  biblioteca propia y se comparte en un archivo.
- **Dentro del código** (este repositorio): lo que viene **de fábrica** en la aplicación para todo el mundo.

Las unidades son siempre las mismas: los tiempos en **segundos del video**; `x`, `y` es el **centro**, de 0 a 1 del
ancho y del alto; tamaños y letra en **fracción del alto** del cuadro (el ancho entero es 1,778 en 16:9 y 0,5625 en
9:16).

---

## 1. Un video entero con capas (sin tocar la aplicación)

Un proyecto se monta enviando una lista de capas. Con el servidor MCP es `primecut_capas`; desde la consola,
`node agent/cli.ts capas <proyecto> capas.json` (con `--probar` lo valida sin guardar). La primera capa de la lista queda debajo.

```json
{
  "proyecto": "Mi anuncio",
  "capas": [
    { "tipo": "forma", "nombre": "Fondo", "pista": "principal", "en": 0, "hasta": 4,
      "forma": "rect", "ancho": 1.778, "alto": 1, "relleno": "degradado", "color": "#0b0b12", "color2": "#24243a", "angulo": 90 },

    { "tipo": "texto", "nombre": "Título", "en": 0.3, "hasta": 4,
      "texto": "Dale vida a tus ideas", "letra": 0.09, "peso": 700, "color": "#ffffff", "x": 0.5, "y": 0.45,
      "claves": [
        { "en": 0.3, "y": 0.52, "opacidad": 0, "bezier": [0.16, 1, 0.3, 1] },
        { "en": 0.9, "y": 0.45, "opacidad": 1 }
      ] },

    { "tipo": "pieza", "nombre": "Botón", "pieza": "subscribe", "en": 1.2, "hasta": 4, "x": 0.5, "y": 0.66,
      "texto": "Suscribirse", "segundoTexto": "Suscrito", "colores": ["#ff3b30"] },

    { "tipo": "sonido", "archivo": "sonidos/whoosh.mp3", "en": 0.25, "volumen": 0.8 }
  ]
}
```

- **`claves`**: fotogramas clave. Lo que una clave no dice sigue como en la anterior. `bezier` es la curva hasta la
  clave siguiente: `[0.16,1,0.3,1]` frena al llegar, `[0.87,0,0.13,1]` golpe seco, `[0.34,1.56,0.64,1]` se pasa y vuelve.
- **`animar`**: cualquier propiedad con su propia curva, como en el editor de gráficos de After Effects:

```json
{ "animar": { "recorteFin": [[0, 0], [1.2, 1, [0.16, 1, 0.3, 1]]], "escalaX": [[0, 0.2], [0.5, 1]] } }
```

- **`expresiones`**: una fórmula por propiedad que se calcula en cada cuadro: `{ "expresiones": { "giro": "wiggle(2, 0.05)" } }`.
- **`entrada`**, **`salida`** y **`bucle`**: los movimientos del catálogo por su nombre (por ejemplo `"entrada": "Warp desde abajo"`).
- **`efectos`**: los efectos del catálogo, o con zona: `{"efecto":"Orillas borrosas","fuerza":0.8,"zona":{"forma":"radial","x":0.5,"y":0.4,"desde":0.3,"suavidad":0.4}}`.

Todos los campos, con sus límites: guía [capas](../agent/skills/primecut/capas.md) y
[capas avanzado](../agent/skills/primecut/capas-avanzado.md). Para ver el resultado sin exportar:
`primecut_ver_cuadros` o `node agent/cli.ts mirar <proyecto> --segundos "0.5|1|2"`.

### Con un guion de Node

Para videos largos conviene generar las capas con un programa. Así están hechas las recreaciones de
`tools/instagram/` (por ejemplo `tools/instagram/DeZoePdMpYc.mjs`): cada escena es una función que devuelve capas, con
ayudas para repetir lo que se parece.

```js
// escena.mjs — una frase que entra palabra a palabra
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

## 2. Textos animados

**Sin código**: un texto lleva `entrada`, `salida` y `bucle` del catálogo, y cada letra, palabra o línea puede entrar
por separado con los **animadores** (guía [capas-animadores](../agent/skills/primecut/capas-animadores.md)). Un estilo
de texto (letra, colores, caja, contorno, animación) se guarda con `primecut_biblioteca guardarEstiloDeTexto` y luego
se pone con `"estilo": "Mi estilo"`.

**De fábrica**: los packs de texto están en `ui/src/model/textpacks.ts`. Un pack son una a tres capas con su entrada.
La entrada se escribe `'movimiento|por qué|dirección'`: el movimiento (`fade`, `up`, `wipe`…), si va `all`, por
`word` o por letra, y hacia dónde.

```ts
pack('cartel-lanzamiento', 'Lanzamiento', 'Cartel',
  [text('YA\nDISPONIBLE', 0.5, 0.42, 0.08, WHITE, { leading: 0.95, ...onBox(BLUE) }), { in: 'wipe|all|forward' }],
  [small('Descárgalo gratis', 0.6), { in: 'fade|word|forward' }]),
```

Añádelo a la lista de su grupo y saldrá solo en el módulo Texto. Los textos se miden en 16:9 y con `fit` se
recolocan en otros formatos.

---

## 3. Efectos animados

**Sin código**: un efecto nuevo con fórmulas sobre los números que ya pinta el motor. Cada número sale de una cuenta
con `t` (segundos) y `a` (intensidad de 0 a 1):

```json
{ "accion": "guardarEfectoNuevo", "nombre": "Latido mío",
  "parametros": { "zoom": "1 + 0.3 * a * beat(t, 0.7, 5)", "flash": "0.1 * a" } }
```

Valen `t`, `a`, `pi`, `tau`, `+ - * / % ^`, comparaciones y `sin`, `cos`, `abs`, `min`, `max`, `clamp`, `mix`,
`hash`, `beat`, `tri`, `saw`, `si`. La lista de números (`zoom`, `dx`, `dy`, `angle`, `flash`, `blur`…) sale en el
catálogo con `que: "numerosDeEfecto"`.

**De fábrica**: en `ui/src/model/animfx.ts`, una línea por efecto con
`fx(grupo, id, nombre, (t, a) => números)`:

```ts
fx('Movimiento', 'latido-doble', 'Latido doble', (t, a) => ({
  zoom: 1 + 0.22 * a * (beat(t, 1, 12) + beat(t + 0.75, 1, 12) * 0.6),
})),
fx('Movimiento', 'temblor', 'Temblor', (t, a) => ({
  zoom: 1 + 0.08 * a,
  dx: (hash(Math.floor(t * 24)) - 0.5) * 0.06 * a,   // nunca Math.random(): visor y exportación deben coincidir
  dy: (hash(Math.floor(t * 24) + 7) - 0.5) * 0.06 * a,
})),
```

Si el efecto necesita un número nuevo por punto de imagen (no basta con los que hay), se añade al final de `PARAMS`
en `animfx.ts`, en el sombreador `ui/src/media/gl.ts` **y** en `src/PrimeCut.Engine/Animate.cs`, con el mismo índice:
si no, lo exportado no se parece al visor.

---

## 4. Entradas, salidas y animaciones de clip

Están en `ui/src/model/motion.ts` (`ENTRANCES`, `COMBOS`) y, los VFX de recorte, en `ui/src/model/motion-vfx.ts`.
Para entrar o salir, `k` va de 1 (fuera) a 0 (en su sitio); en `k = 0` la capa tiene que quedar exactamente como
estaba. `a` es la fuerza.

```ts
kind('Cámara', 'cam-zoom', 'Zoom de cámara', (k, a) => ({
  zoom: 1 + 0.6 * a * k,  // llega grande…
  zblur: 0.4 * a * k,     // …con desenfoque de zoom
  alpha: show(k),         // y se ve entera enseguida
})),
```

Un VFX más elaborado (simplificado de `motion-vfx.ts`): llega estirado en la dirección del gesto, con estela y quemado a blanco.

```ts
const warp = (dx: number, dy: number, bright: number) => (k: number, a: number) => ({
  dx: dx * (0.35 + 0.65 * a) * k,
  dy: dy * (0.35 + 0.65 * a) * k,
  sx: 1 + 1.6 * a * k,       // estirado
  dblur: 0.45 * a * k,        // desenfoque direccional
  flash: bright * Math.min(1, 1.6 * k),
  edge: 1,
})
vfx('warp-izquierda', 'Warp desde la izquierda', warp(-0.9, 0, 0.6))
```

Si la salida no es la entrada al revés, se da también `leave`. Sin código, un movimiento hecho con claves se guarda
con `primecut_biblioteca guardarMovimiento`.

---

## 5. Transiciones

**Sin código**: se seleccionan las capas del final de una escena y del principio de la siguiente, clic derecho →
«Guardar como mi transición» (o `primecut_biblioteca guardarTransicion`).

**De fábrica**: en `ui/src/model/ktrans.ts`, `own(grupo, id, nombre, p => ({ a, b }))`. `p` va de 0 a 1; `a` es lo que
sale y `b` lo que entra. En `p = 0` lo que sale está quieto y en `p = 1` lo que entra está en reposo.

```ts
own('Zoom', 'zoomin', 'Zoom adentro', (p) => ({
  a: { zoom: 1 + 1.6 * ease(p) },
  b: { zoom: 0.5 + 0.5 * ease(p), alpha: cross(p) },
})),
```

---

## 6. Piezas con dibujo propio

### Sin tocar la aplicación: pieza propia

Una pieza propia es un guion que dibuja **un cuadro** en un lienzo; se ejecuta en cada cuadro con `t` (segundos desde
que empieza la capa), `W`, `H` (`H = 1000`) y el lienzo `g`. Con `ajuste…` declara controles que la persona cambia en el
inspector sin ver el código.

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
  // esfera de Fibonacci: cada punto repartido por igual
  const y = 1 - (i / (cuantos - 1)) * 2
  const r = Math.sqrt(1 - y * y)
  const angulo = i * 2.39996 + t * giro * Math.PI * 2
  const x = Math.cos(angulo) * r
  const z = Math.sin(angulo) * r
  const delante = (z + 1) / 2
  circulo(centro.x * W + x * radio, centro.y * H + y * radio, 1.5 + 2.5 * delante, rgba(color, 0.25 + 0.75 * delante))
}
```

Se crea con `primecut_crear_pieza { proyecto, nombre, codigo, en, hasta }` (o con `"pieza": "propia"` y `codigo` en
`primecut_capas`); se ejecuta antes con un lienzo de prueba y devuelve el error con su línea si lo hay. Con
`guardarComo` queda en la biblioteca para cualquier proyecto. Las ayudas (`circulo`, `caja`, `linea`, `escribir`,
`brillo`, `foto`, `enTiempo`, `azar`, `ruido`…) y los límites están en la guía
[crear](../agent/skills/primecut/crear.md), y hay piezas completas en
[crear-ejemplos](../agent/skills/primecut/crear-ejemplos.md).

**Animación que la persona puede cambiar**: `const r = enTiempo(ajusteTexto('Radio en el tiempo', '0:0.07 1.2:0.12'), t) * H`.

### Sin tocar la aplicación: capa HTML y video en código

Una **capa HTML** es HTML y CSS con `@keyframes` (graphic `kind: 'html'`, el HTML en `code`). La dibuja
`ui/src/media/htmllayer.ts`: abre el HTML una vez en un marco sin guiones, marca cada elemento animado con su retraso e
incrusta letras e imágenes; cada cuadro es ese XHTML dentro de un SVG con las animaciones congeladas en su segundo
(`estiloEnInstante` de `ui/src/model/htmllayer.ts`), convertido en imagen. La imagen llega un poco después: el visor
vuelve a pintar al llegar (`alCuadroHtml`) y la exportación espera (`faltanHtml`, `completo`).

Si el HTML trae `<script>`, va por otro camino (`ui/src/model/htmlguion.ts` y `ui/src/media/htmlguion.ts`): el
documento, con sus bibliotecas (`<script src>` de jsDelivr, unpkg o cdnjs, bajadas con `stored`) e imágenes dentro, se
abre en un marco `sandbox="allow-scripts"` con una CSP sin red. Antes que nada corre `instalarReloj`, que cambia
`performance.now`, `Date`, los temporizadores, `requestAnimationFrame` y `Math.random` por los del video. Para cada
cuadro, la aplicación pide «ir» a t: el reloj avanza a pasos de 1/60 s (hacia atrás se reabre el marco), `motorHtml`
deja cada Web Animation y transición en su instante, escribe sus valores en una copia del documento, congela las
`@keyframes` con un retraso negativo, cambia los `<canvas>` por su imagen y devuelve el XHTML, que se pinta como el de
siempre. La autoprueba es `htmlguion`.

```js
// intro.video.mjs → node agent/cli.ts codigo intro.video.mjs [--vigilar] [--tabla filas.csv]
export default ({ datos }) => ({
  formato: '9:16',
  segundos: 5,
  capas: [
    { texto: datos.titular ?? 'Hola', y: 0.4, en: 0, hasta: 5 },
    { html: '<h1>Código</h1>', css: 'h1{font:800 110px Inter;animation:a .8s both}@keyframes a{from{opacity:0}}', en: 0.5, hasta: 5 },
  ],
})
```

El **video en código** (`agent/codigo.ts`, orden `primecut_codigo`) carga el módulo, comprueba la composición y la
monta con `applyLayers` en un proyecto aparte antes de guardarlo; apunta la huella de cada proyecto para no pisar el que
se cambió después. El módulo **Código** de la interfaz (`ui/src/components/CodePanel.tsx`) usa esa misma orden: la
aplicación (`MainWindow.Codigo.cs`) guarda el texto en un `.mjs`, ejecuta `codigo … --proyecto <de paso> --sobrescribir`
con Node y la interfaz pone el resultado con `replaceProject` (un paso de deshacer) en el proyecto que creó para el
código. La guía para agentes: [codigo](../agent/skills/primecut/codigo.md).

### De fábrica: pieza del catálogo

1. La ficha, en un `ui/src/model/kit-*.ts` (`KitKind`): `kind`, nombre, grupo, texto y opciones (`seconds`, `photos`,
   `glass`, `settle`…). Súmala a `KIT` en `ui/src/model/kit.ts`.
2. El dibujo, en `ui/src/media/`: `DRAW['tipo'] = (b) => …`. `b` trae el lienzo `g`, la unidad `u`, los colores
   (`accent`, `panel`, `ink`), los textos (`title.text`, `second`), `value`, el tiempo `t` y el cuadro `frame`.
   Impórtalo en `ui/src/media/graphics.ts`.

```ts
DRAW['mi-boton'] = (b) =>
  unit(() => {
    enter(b)                                   // la llegada de fábrica
    const hecho = b.t > 1.3
    const ancho = measure(b, b.title.text, 44) + 150
    button(b, hecho ? b.second : b.title.text, ancho, hecho ? b.panel : b.accent, hecho ? b.ink : over(b.accent))
    click(b, 40, 10, 1.3)                      // el cursor que pulsa a los 1,3 s
  })
```

Nada al azar de verdad (usa `hash`), y lo que se pinta con varias pinceladas, dentro de `unit()` para poder separarlo
en partes.

---

## 7. Materiales, degradados y fondos

**Sin código**: `primecut_biblioteca guardarMaterial` / `guardarAcabado` (y `primecut_referencia` propone paleta y
degradado desde una imagen). Variaciones de color de algo que ya existe van siempre como ajuste, no como ficha nueva.

**De fábrica**: degradados en `ui/src/model/gradients.ts` (el orden es el número del dibujo: los nuevos al final),
materiales en `ui/src/model/material-presets.ts` y, si piden un dibujo nuevo, su sombreador en `ui/src/media/material.ts`.

```ts
g('aurora-fria', 'Aurora fría', '#36e2c4', '#3a6bff', '#050816', 3),  // colores: principal, segundo, base; dibujo 3
```

El cristal desenfoca lo que tiene debajo: compruébalo sobre una foto, no sobre negro.

---

## 8. Cámaras 3D

Una receta más en `CAMERA_PRESETS` de `ui/src/model/camera-presets.ts` (lente, movimiento o profundidad de campo), con
su prueba en `ui/src/model/cameras.test.ts`. El módulo Cámaras y el catálogo del agente (`que: "camaras"`) la toman
solos. Guía: [capas-3d](../agent/skills/primecut/capas-3d.md).

---

## 9. Plugins (.pcp)

Un plugin junta ajustes con vista previa y un botón «Aplicar» que monta piezas, animaciones y transiciones que ya
existen. Uno propio no necesita código: `primecut_plugins crear`; uno de serie es un `PluginDef` en
`ui/src/model/plugins.ts`. El formato completo está en la guía [plugins](../agent/skills/primecut/plugins.md).

---

## 10. Proyectos listos (plantillas)

Un `MotionPlan` como los de `ui/src/model/templates.ts` y su ficha **al principio** de `PROJECTS` en
`ui/src/model/ready.ts`. Las capas se nombran «Grupo: parte», y así cada grupo entra solo en la biblioteca.
Las recreaciones generadas (como `ui/src/model/instagram/DeZoePdMpYc.ts`) se registran al principio de
`ui/src/model/instagram/index.ts`.

---

## 11. La pieza nativa de plugins VST

`src/PrimeCut.Vst/host.cpp` es un programa de consola aparte que abre los `.vst3`; la aplicación le habla con un archivo
de trabajo y él contesta una línea `@@OK {…}`. Se compila con `compilar.ps1` (lo llaman `run.cmd` y `publicar.cmd`), que
descarga el SDK de Steinberg en revisiones fijas. El plugin de `prueba/` deja comprobarlo muestra a muestra:

```powershell
.\src\PrimeCut.Vst\compilar.ps1 -Prueba
```

Para la autoprueba `vst`, `PRIMECUT_VST_DIR` apunta a `src\PrimeCut.Vst\bin\prueba` y `PRIMECUT_VST_CERRAR=800` cierra
sola la ventana. Solo se cargan plugins de las carpetas de plugins del equipo: un proyecto ajeno no puede hacer que se
ejecute otro archivo.

---

## 12. Espacios, equipo y Google Drive

Un **espacio** tiene **proyectos**, un proyecto tiene **carpetas** y en ellas van los **videos**. En el código, el proyecto es
un `tablero` y cada video suyo una `tarjeta`, que apunta al `.primecut` que se abre con ella (`ui/src/videos.ts`).

Lo compartido no tiene servidor propio: cada espacio, tablero o `.primecut` compartido es un documento JSON en el Drive de quien lo crea.
`ui/src/model/nube.ts` lo junta campo a campo (gana lo último que se escribió), así que dos personas pueden cambiar videos
distintos a la vez; `tablero.ts` y `espacio.ts` son sus reglas, y `ui/src/compartido.ts` lleva los turnos de un proyecto.
En C#, `GoogleAccount.cs` entra en el navegador de la persona, `DriveFiles.cs` sube y baja y `MainWindow.Cloud.cs` los une.

El acceso a Google no está en el código público. Quien compile su copia crea en Google Cloud un cliente OAuth «App de
escritorio», con las API de Drive y de Picker y solo el permiso `drive.file`, y guarda
`{"id": "…", "clave": "…"}` en `%USERPROFILE%\.primecut\google-cliente.json` (o da la ruta en `PRIMECUT_GOOGLE`): se incluye al compilar. Sin él todo
funciona menos compartir. Nunca se sube al repositorio. En GitHub sale del secreto cifrado `GOOGLE_CLIENTE` (ese mismo
JSON); si no está, los paquetes hechos allí salen sin conexión con Google.

La autoprueba `nube` recorre entrar, compartir, turnos, espacio y cliente contra un Google simulado en el mismo equipo:

```powershell
.\tests\autoprueba.ps1 -App "<carpeta>\Prime Cut Pro.exe" -Prueba nube
```

---

## 13. Mascotas del agente

- **Una forma:** `FORMAS` en `ui/src/model/mascotas.ts`. `silueta` es el cuerpo, un SVG de un solo color dentro de un círculo de
  100 × 100; el color se lo pone el degradado. En `partes` van las orejas, alas o cola, cada una con su eje de giro y su
  movimiento: el hueco con el cuerpo sale solo.
- **Un atuendo:** `CABEZA`, `CARA` o `ESPALDA` en `ui/src/model/mascotas-cosas.ts`. Lo de la cabeza lleva `suelo` (hasta dónde
  baja el dibujo): así flota a la misma distancia que los demás.
- **Una mascota lista:** una línea en `MASCOTAS`, con su forma, color y atuendos.
- Las piezas cuelgan de muelles (`ui/src/model/muelles.ts`): no hay que animar cómo reaccionan.
- **Lo que dice al volver a un video:** `PREGUNTAS` en `ui/src/model/saludos.ts`, cada una con sus respuestas y su gesto.
- Pon los nombres en `ui/src/i18n/en.json` y ejecuta `node web/scripts/personaje.mjs`, que lleva la mascota a la web.

## Después de programar algo

1. Que la IA también lo alcance: `agent/` y la skill (`agent/skills/primecut`, con sus copias iguales en
   `.claude/skills` y `.agents/skills`).
2. La ayuda (`ui/src/model/help.ts`), el `README.md`, el [registro de cambios](../CHANGELOG.md) (sale de
   `web/lib/novedades.ts` y `web/lib/en/novedades.ts`, con `npm run cambios`) y, si cambia el alcance, el [PRD](../PRD.md).
3. Comprobar desde la raíz: `npm run check`, `npm --prefix ui run build` y `dotnet build -c Release`. Si tocas el instalador
   o las actualizaciones, también `tests/instalador.ps1` y `tests/actualizacion.ps1` (una actualización de verdad, con un
   instalador y una web de prueba; pide la aplicación publicada y ninguna Prime Cut Pro abierta).
   Las pruebas enteras también corren en GitHub, repartidas en varias máquinas: al subir a `main`, a una rama
   `prueba/…` (no publica nada) o a mano, en *Actions → Comprobaciones*.
4. Mirarlo de verdad, también en mitad del gesto: `node agent/cli.ts mirar <proyecto> --segundos "0.2|1|2.5"`.
5. La documentación de la web (`/documentacion`) se genera sola al construirla desde estos mismos archivos.

Más detalle por tema: [ampliar](../agent/skills/primecut/ampliar.md) (tabla de dónde va cada cosa),
[biblioteca](BIBLIOTECA.md) (packs y compartir) y [CONTRIBUTING](../CONTRIBUTING.md).
