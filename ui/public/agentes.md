# Prime Cut Pro en el navegador: guía para agentes de IA

> English: the full guide is in [agentes.en.md](agentes.en.md). Prime Cut Pro is a video editor. An AI agent that drives a browser controls it through `window.primecut`
> (same orders as the Windows app's AI channel; orders and messages are in Spanish). Two ways: the **full app** served
> to the browser on this PC (`node agent/cli.ts servidor`, real projects, FFmpeg export) or the limited **web demo**.

Una IA que maneja un navegador (Claude en Chrome, Playwright, el navegador de un agente…) usa el editor de dos formas,
y conviene mezclarlas:

1. **Como una persona**: mirar la pantalla y pulsar. Todos los botones tienen nombre (`aria-label` o texto).
2. **Con órdenes**: `await window.primecut.orden({ orden: '…', ... })`, las mismas que recibe la aplicación de
   Windows por su canal para IA. Devuelven JSON o lanzan un `Error` con el motivo en español.

```js
await window.primecut.orden({ orden: 'estado' })   // qué hay abierto, el cursor y el proyecto entero en «datos»
window.primecut.ordenes()                           // las órdenes que funcionan aquí
window.primecut.aplicacion                          // true: el programa de verdad; undefined: la demo web
```

## El programa entero, servido a tu navegador

Con la aplicación instalada (o este repositorio compilado), en una consola del mismo equipo:

```
node agent/cli.ts servidor              # dice la dirección: http://127.0.0.1:PUERTO/?clave=…
node agent/cli.ts servidor --parar      # o cerrar su ventana pequeña
```

Sin consola: en la aplicación, **Configuración → Agentes → «Servir»** lo arranca y deja copiar o abrir la dirección
(y «Parar» lo cierra). Con MCP, la herramienta `primecut_servidor` (`accion`: arrancar, estado o parar).

Abre la dirección completa (la clave se guarda en una cookie de esa pestaña; sin ella contesta 403) y tendrás la
aplicación de verdad: «Tus proyectos», guardado automático, FFmpeg, subtítulos automáticos, voz, quitar el fondo,
sonidos y exportar. Solo escucha en 127.0.0.1 y atiende **una pestaña cada vez**: la última que se abre sustituye a la
anterior. Se puede usar con la aplicación normal abierta a la vez: comparten «Tus proyectos», así que no toquéis el
mismo proyecto las dos.

Además de las órdenes de la tabla de abajo:

| Orden | Qué hace | Ejemplo |
|---|---|---|
| `proyectos` / `abrir` / `nuevo` | Lista «Tus proyectos», abre uno por `id` o crea uno | `{ orden: 'nuevo', nombre: 'Promo' }` |
| `importar` | Añade al proyecto videos, fotos o audios del equipo, por su ruta | `{ orden: 'importar', rutas: ['C:\\videos\\toma.mp4'] }` |
| `abrirArchivo` | Abre un `.primecut` de cualquier carpeta | `{ orden: 'abrirArchivo', ruta: 'C:\\…\\video.primecut' }` |
| `guardar` | Guarda ya (se guarda solo igualmente) | `{ orden: 'guardar' }` |
| `biblioteca` | La biblioteca propia: leer, sumar, reemplazar | `{ orden: 'biblioteca', accion: 'leer' }` |
| `acciones` + `exportar` | Exporta con FFmpeg a una carpeta, sin ventanas | `{ orden: 'acciones', acciones: [{ accion: 'exportar', nombre: 'promo', carpeta: 'C:\\salida' }] }` |

`acciones` también transcribe, pone subtítulos, narra con las voces de Windows, quita silencios, estabiliza, quita el
fondo, tapa y sigue una cara (`taparZona`), pega una imagen a una pantalla que se mueve (`seguirSuperficie`), limpia el
ruido (`limpiarVideo`), gira un video de 360 (`video360`) o lleva varias líneas de tiempo (`lineaDeTiempo`): una acción mal escrita responde con todas las que hay. Las ventanas de Windows (elegir archivos, «Guardar
como») se abren en el escritorio, donde una IA no llega: usa `importar` y `exportar` con `carpeta`. Lo que se suelta
o se elige en la pestaña se sube y queda en `Documentos/Prime Cut Pro/Subidos desde el navegador`. Para crear videos
desde cero en capas o recrear uno de referencia, mejor el servidor MCP `primecut` (`node agent/cli.ts mcp`).

## La demo web

<https://primecutpro.vercel.app/demo>: la misma interfaz, sin la aplicación detrás. Espera unos 10 segundos al abrir
(pasa la intro de la marca). Sin guardar proyectos (se pierde al cerrar la pestaña), proyectos guardados, subtítulos
automáticos, voz, quitar el fondo, sonidos de la biblioteca, el agente ni FFmpeg: «Exportar» graba el video mientras se
reproduce (MP4 o WebM, a la medida del visor) y tarda lo que dura el video. Las órdenes que dependen de la aplicación
responden que solo funcionan en ella.

## Las órdenes (en los dos)

| Orden | Qué hace | Ejemplo |
|---|---|---|
| `estado` | Pantalla, cursor, duración, lo elegido, avisos y, con un proyecto, `version` y `datos` (el proyecto en JSON) | `{ orden: 'estado' }` |
| `controles` | Los botones y campos visibles, con su nombre y su centro en píxeles | `{ orden: 'controles' }` |
| `donde` | El centro de un control por su nombre (`n` si hay varios iguales) | `{ orden: 'donde', nombre: 'Plantillas' }` |
| `ir` | Lleva el cursor a un segundo | `{ orden: 'ir', en: 3.5 }` |
| `reproducir` / `pausar` | Reproduce o para | `{ orden: 'reproducir' }` |
| `seleccionar` | Elige capas (números como en `estado`) o nada | `{ orden: 'seleccionar', capas: [1, 2] }` |
| `poner` | Sustituye el proyecto entero por el que pasas. Con `base` (la `version` que leíste), falla si la persona cambió algo mientras | `{ orden: 'poner', proyecto: datos, base: version }` |
| `acciones` | Lo que hacen los botones, en lista: cortar, borrar, duplicar, recortar, congelar, invertir, pantalla dividida, pistas, agrupar… | `{ orden: 'acciones', acciones: [{ accion: 'cortar', en: 2 }] }` |
| `deshacer` / `rehacer` | Como Ctrl+Z y Ctrl+Y | `{ orden: 'deshacer' }` |
| `distribucion` | Dónde va cada panel de la ventana (solo la vista) | `{ orden: 'distribucion', id: 'reels' }` |
| `cargar` | Abre un proyecto `.primecut` que ya tienes en JSON | `{ orden: 'cargar', proyecto: {...}, id: 'mio' }` |

Las capturas, los clics y el teclado los haces con tus herramientas del navegador; `donde` y `controles` dicen dónde
está cada cosa.

## Cómo se hace un video

- **Con una plantilla**: pulsa «Plantillas» arriba y una ficha. Luego cambia textos, colores y fotos en el panel de la
  derecha, o lee el proyecto con `estado`, cambia `datos` y devuélvelo con `poner`.
- **Con los módulos**: Texto, Gráficos (940 piezas animadas), Formas, Transiciones, Efectos, Materiales,
  Animaciones… Se añaden pulsando su ficha, igual que una persona.

El formato del proyecto, las piezas y las técnicas de motion están en la skill del repositorio (público):
<https://github.com/Willksoft/primecut/tree/main/agent/skills/primecut>. La aplicación para Windows es gratis:
<https://primecutpro.vercel.app/descargar>.
