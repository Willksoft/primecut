# Prime Cut Pro en el navegador: guía para agentes de IA

> English: this is the web demo of Prime Cut Pro, a video editor. An AI agent that drives a browser can control it
> through `window.primecut` (same orders as the Windows app's AI channel). Orders and messages are in Spanish.

Esta página es la **demo web** del editor Prime Cut Pro: la misma interfaz que la aplicación de Windows, sin la
aplicación detrás. Una IA que maneja un navegador (Claude en Chrome, Playwright, el navegador de un agente…) puede
usarla de dos formas, y conviene mezclarlas:

1. **Como una persona**: mirar la pantalla y pulsar. Todos los botones tienen nombre (`aria-label` o texto).
2. **Con órdenes**: `await window.primecut.orden({ orden: '…', ... })`, las mismas que recibe la aplicación de
   Windows por su canal para IA. Devuelven JSON o lanzan un `Error` con el motivo en español.

```js
await window.primecut.orden({ orden: 'estado' })      // qué hay abierto, el cursor y el proyecto entero en «datos»
window.primecut.ordenes()                              // las órdenes que funcionan aquí
```

Espera unos 10 segundos al abrir: primero pasa la intro de la marca y no se puede pulsar nada.

## Las órdenes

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

Una acción mal escrita responde con lo que admite, así que se puede tantear.

## Cómo se hace un video aquí

- **Con una plantilla**: pulsa «Plantillas» arriba y una ficha. Luego cambia textos, colores y fotos en el panel de la
  derecha, o lee el proyecto con `estado`, cambia `datos` y devuélvelo con `poner`.
- **Con los módulos**: Texto, Gráficos (921 piezas animadas), Formas, Transiciones, Efectos, Materiales,
  Animaciones… Se añaden pulsando su ficha, igual que una persona.
- **Con archivos de la persona**: los videos, fotos y música los arrastra o importa ella. Una IA no puede elegir
  archivos del equipo, y nada se sube a ningún servidor.
- **Exportar**: el botón «Exportar» graba el video mientras se reproduce (MP4 o WebM, a la medida del visor) y lo baja.
  Tarda lo que dura el video; deja la pestaña a la vista.

El formato del proyecto, las piezas y las técnicas de motion están en la skill del repositorio (público):
<https://github.com/Willksoft/primecut/tree/main/agent/skills/primecut>. Para crear videos desde cero en capas, recrear
videos de referencia o exportar en 4K, la aplicación de Windows trae el servidor MCP `primecut`:
<https://primecutpro.vercel.app/descargar>.

## Lo que aquí no hay

Guardar proyectos (se pierde al cerrar la pestaña), proyectos guardados, subtítulos automáticos, voz, quitar el fondo,
sonidos de la biblioteca, el agente de la aplicación y exportar con FFmpeg. Las órdenes que dependen de eso responden
que solo funcionan en la aplicación de Windows.
