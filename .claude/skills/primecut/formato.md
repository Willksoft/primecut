# Cómo es un archivo `.primecut`

Un proyecto es un **archivo JSON**. Lo normal es **no escribirlo a mano**: `primecut_nuevo`, `primecut_capas` y las demás órdenes lo crean y lo cambian con todas las comprobaciones (nombres, límites, curvas, fuentes). Esta guía sirve para **leer** uno, entender qué hay dentro y, si de verdad solo puedes leer y escribir archivos, crear uno sencillo. Es una descripción de lo esencial, no del archivo completo: ante la duda, crea la capa con una orden y mira cómo la guarda.

## Lo de arriba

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

- `media`: las rutas de los archivos que usa el proyecto (videos, fotos, audios, recortes). Las capas los nombran **por su posición** en esta lista (0, 1, 2…). Una ruta puede ser **relativa a la carpeta del proyecto**.
- `format`: `auto`, `16:9`, `9:16`, `1:1` o `4:5`. `fps` y `resolution` (lado corto) son opcionales (sin ellos, automáticos). `duration` es la duración del proyecto: la escriben las órdenes y la aplicación; no hace falta tocarla.
- `clips`: la **pista principal**, en orden, uno detrás de otro.
- `items`: las capas de encima (**pistas conectadas**): textos, formas, piezas, fotos, videos, sonidos y capas de ajuste.
- `tracks`: pistas silenciadas, bloqueadas u ocultas, y su `name` y `color` propios (si no, «Principal», «Pista 1», «Audio 1»…). `markers`: marcas con nombre (en la aplicación salen como capítulos al exportar). `marks`: entrada y salida marcadas por archivo.

## El fondo por defecto

Todo proyecto trae un fondo negro que **no es un archivo**: un clip de la principal con `"media": -1` y `canvas` (los segundos que dura). Crece con lo que pongas encima. El primer video que se ponga en la principal lo **sustituye**. Los proyectos antiguos con una imagen `Base 16x9.png` se abren igual y se guardan sin ella.

## Qué es `media` en un clip o una capa

| `media` | Qué es |
|---|---|
| `0`, `1`, … | El archivo que está en esa posición de la lista `media` (video, foto, audio) |
| `-1` | Un hueco o el fondo por defecto (con `canvas`) |
| `-2` | Una capa **dibujada**: texto, forma o pieza; lo que sea va en `title` |
| `-3` | Una **capa de efectos** (actúa sobre todo lo que tiene debajo); con `cam: true`, una cámara |
| `-4` | Un clip **compuesto**: lleva dentro su propia lista (`inner`) |

## Un clip o una capa

Campos habituales (todos opcionales salvo los primeros):

- `media`, `from`, `to`: de qué archivo y qué trozo, en **segundos del original**. En una capa dibujada, `from: 0` y `to` = lo que dura.
- Solo en `items`: `at` = **segundo del timeline** en que empieza; `lane` = la pista (1 es la primera de encima; más alto, más arriba y más tapa).
- `volume`, `muted`, `speed`, `fadeIn`, `fadeOut`, `opacity`, `blend` (modo de fusión), `name` y `tag` (color de la tarjeta del timeline: `rojo`, `naranja`, `amarillo`, `verde`, `turquesa`, `azul`, `morado` o `rosa`; no cambia el video).
- `keys`: fotogramas clave `{ "at": segundos desde que empieza la capa, "x", "y", "zoom", "rotate", "opacity" }` (x e y son desplazamientos, no posiciones). `keyEase`: la curva.
- `motionBlur`: desenfoque de movimiento. `filter`, `effects`, `color`, `chroma` (croma), `mask`, `corners`: lo que se le aplica.
- Recorte de personas: `cutout` (qué recorte usa y cómo se ajusta su borde) y `behind` (una capa que pasa **por detrás** de la persona recortada).
- Enlaces entre capas: `link`, `follow` (seguir a otra capa), `matte` (recortar con otra capa).

## `title`: lo que dibuja una capa `-2`

Un **texto**: `text`, `x`, `y` (el centro, de 0 a 1 del cuadro), `size` (fracción del **alto**), `color`, `bold`, `italic`, `uppercase`, `align`, `font`, `outline`, `gradient`, `animIn`, `animOut`, `animLoop`, `animTime`, `animTune` (ajustes sencillos de `in`, `out`, `loop` y `emphasis`: `intensity`, `distance`, `delay`, `stagger`, `curve`, `blur`, `repeat`), `animEmphasis` con `emphasisAt` y `emphasisTime`, `anchor` (`top-left`, `top`, … `center`), `align` también `justify`, `weight` (100 a 900), `textCase` (`lower` o `capitalize`), `underline`, `strike`, `wordSpacing`, `figures` (cifras de ancho fijo, en fracción del alto de la letra), `blockWidth`, `gradientAngle`, `animators`…

- `font`: una del catálogo (`primecut_catalogo` con `que: "fuentes"`), de Google Fonts como `web:<familia>:latin:<pesos>:<Nombre>`, o de Windows como `sys:<nombre>` (solo existe en ese equipo).

Una **forma**: lo mismo, más `shape`: `{ "kind": "rect", "width", "height", "corner", "color2", … }` (`width` y `height` en fracción del **alto**; `photo` para rellenar con una foto, `muestra:<nombre>` para las de ejemplo de la aplicación).

Una **pieza** del catálogo: `graphic`: `{ "kind": "tx-swarm", "colors": [...], "size", "font", … }` (la `font` es la de todos sus textos).

## Un ejemplo pequeño real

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

(Hecho con `primecut_nuevo` y dos capas de `primecut_capas`. Para ver cómo guarda cualquier otra cosa, créala con la orden y abre el archivo.)

## Cosas que sorprenden

- Las **unidades de las órdenes** (`en`, `hasta`, `x`, `y`, `letra`, `ancho`, `alto`) no son las del archivo (`at`, `from`/`to`, `size`, `shape.width`…): las órdenes traducen. Si lees el archivo, `size` y `shape` van en fracción del alto; `x` e `y` de un título, en fracción del cuadro.
- Una capa de fondo, un texto y una forma son **la misma cosa** en el archivo (`media: -2` con `title`); lo que cambia es qué trae `title` (`shape`, `graphic` o ninguno de los dos).
- Rutas relativas: se resuelven **desde la carpeta del proyecto**. Si un archivo no aparece al exportar, mira `media`.
- Un campo mal escrito puede **ignorarse en silencio** (no hay un esquema que avise): por eso es mejor usar las órdenes, que sí rechazan lo que no existe.
