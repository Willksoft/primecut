# Video con código: composiciones y capas HTML

Prime Cut Pro tiene su propio sistema para hacer video con código, sin Remotion ni HyperFrames y con licencia MIT. Hay dos piezas, y se pueden usar juntas:

1. **Composición en código**: un módulo `.mjs` describe el video y se convierte en un proyecto `.primecut` editable.
2. **Capa HTML**: HTML, CSS y JavaScript (`@keyframes`, transiciones, GSAP, anime.js, lienzos…), pintado cuadro a cuadro dentro del video con el reloj del video.

El resultado es siempre un proyecto normal: se abre, se retoca en la aplicación y se exporta como cualquier otro.

## La composición (`.mjs`)

```js
// intro.video.mjs
export default {
  nombre: 'Intro',
  formato: '9:16',      // 16:9, 9:16, 1:1 o 4:5
  segundos: 6,
  fps: 30,              // opcional, como en primecut_ajustes
  capas: [
    { tipo: 'forma', forma: 'rect', ancho: 0.5625, alto: 1, color: '#ffffff', en: 0, hasta: 6 },
    { texto: 'Dale vida a tus ideas', letra: 0.07, y: 0.4, en: 0.3, hasta: 6 },
    { html: '<div class="chip">Nuevo</div>', css: '.chip{…}', en: 0, hasta: 6 },
  ],
}
```

- `capas` usa **el mismo vocabulario que `primecut_capas`**: textos, formas, piezas, fotos, videos, sonido, claves y animación (tema `capas`).
- Las rutas de fotos, videos y sonidos se leen **desde la carpeta del módulo**.
- También puede exportar una **función** que recibe `{ datos, indice, total }` y devuelve la composición. Sirve para variantes: un video por fila de una tabla.
- Al ser JavaScript, se puede calcular todo: repetir capas con `Array.from`, escalonar tiempos, leer colores de un objeto de marca, etc.

### Convertirla

- MCP: `primecut_codigo { archivo: "C:/videos/intro.video.mjs" }` devuelve `proyecto`, `capas`, `segundos` y `siguiente`.
- Consola: `node agent/cli.ts codigo intro.video.mjs`.
- Sale junto al módulo, con su nombre: `intro.video.mjs` → `intro.primecut`. Con `proyecto` se elige otra ruta.
- Con `exportar: true` también sale el video (solo si la persona lo pide).

### En la aplicación: módulo «Código»

La persona también lo escribe dentro de Prime Cut Pro: módulo «Código» de la barra de arriba, con un ejemplo listo. «Ver» (Ctrl+Intro) lo monta con esta misma orden y lo pone en el visor. La primera vez crea un proyecto nuevo y después rehace ese mismo (Ctrl+Z vuelve atrás), sin tocar otro proyecto abierto. «Abrir» y «Guardar» trabajan con archivos `.mjs`; con uno abierto, «Ver» lo guarda antes y sus rutas se leen desde su carpeta. Necesita Node (Configuración → Agentes). Una IA que maneja la ventana no puede usar este módulo: usa `primecut_codigo`.

### Un video por fila

```bash
node agent/cli.ts codigo promo.mjs --tabla clientes.csv
```

Con una función, `datos` es la fila (la primera línea del CSV son los nombres de columna; también vale un `.json` o `filas: [...]`). Los proyectos van a una carpeta con el nombre del módulo; la columna `archivo` da el nombre de cada uno.

### Vista en vivo mientras escribes

```bash
node agent/cli.ts codigo intro.video.mjs --vigilar
```

Rehace el proyecto cada vez que guardas el módulo. Si Prime Cut Pro está abierto con Agentes encendido, lo abre la primera vez y después pone cada versión nueva al momento. Solo lo hace mientras siga abierto ese mismo proyecto y nadie lo haya cambiado en la ventana. Desde el MCP no se vigila: es una orden que se queda esperando.

### El código manda, pero no pisa

Cada proyecto hecho desde código queda apuntado con su huella. Si después alguien lo cambia (en la aplicación o a mano), rehacerlo falla con «no lo piso». Para rehacerlo igualmente, `sobrescribir: true`; si no, pasa el cambio al `.mjs` o usa otro `proyecto`. Si una capa falla, el proyecto que había se queda como estaba.

## La capa HTML

```json
{ "html": "<h1>Hola</h1>", "css": "h1{font:800 120px Inter;animation:entra .8s both}@keyframes entra{from{opacity:0;transform:translateY(40px)}}", "en": 0, "hasta": 4 }
```

- En `primecut_capas`, `html` (y opcionalmente `css`) crea una capa HTML. Con `editar`, la cambia. En la aplicación es «HTML animado» (Elementos), con su cuadro de código en la pestaña de contenido.
- **Se escribe para 1080 de alto**: en 16:9 el lienzo mide 1920×1080 píxeles CSS y en 9:16, 608×1080. La capa ocupa el cuadro entero; `x`, `y` la mueven y su tamaño la escala desde el centro.
- **Animaciones**: `@keyframes` con `animation` (retrasos, curvas, varias a la vez, también en `::before` y `::after`). Cada cuadro congela las animaciones en su segundo, así que **se ve y se exporta igual**, sin depender de la velocidad del equipo. El segundo 0 es el principio de la capa.
- **Letras**: las del catálogo libre (Inter, DM Sans, Space Grotesk…) se incrustan solas por su nombre en `font-family`. Las instaladas en el equipo también se ven.
- **Imágenes**: `<img src="…">` se incrusta al prepararla. Mejor fotos grandes en capas de foto.
- **JavaScript con el reloj del video**: los `<script>` corren en un marco aislado donde `performance.now`, `Date`, `setTimeout`, `setInterval`, `requestAnimationFrame` y `Math.random` (con semilla) van con el segundo de la capa. Los cuadros del guion caen cada 1/60 s; GSAP, las Web Animations (`el.animate`) y las transiciones CSS salen en el instante exacto. Volver atrás reabre el marco y lo avanza desde 0, así que **el mismo segundo sale siempre igual**. Un `<canvas>` pintado por el guion sale como imagen.
- **Bibliotecas**: `<script src>` solo por https desde `cdn.jsdelivr.net`, `unpkg.com` o `cdnjs.cloudflare.com`. La aplicación las baja una vez, las guarda y las mete dentro; las demás se quitan con aviso. Un `<script type="module">` no puede importar de internet: usa la versión UMD (`gsap.min.js`).
- **Aislado**: el guion no ve la aplicación, ni archivos, ni internet (sin `fetch`). Se quitan iframes, `<link>` y `javascript:`; `@import` y `url()` de internet en el CSS no cargan nada.
- **GSAP**: anima con una línea de tiempo normal, sin pausarla; el segundo 0 es el principio de la capa.
- **Lienzos que se repiten**: si el dibujo se llama a sí mismo con `requestAnimationFrame(f)`, no uses `f` para otra cosa dentro (un punto, una curva): la tapas y el dibujo se queda en el primer cuadro o falla. Mira dos instantes de la capa, no uno. Para calcular el movimiento usa `performance.now()`, no un contador.

```html
<div class="caja"></div>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js"></script>
<script>
  gsap.timeline()
    .from('.caja', { scale: 0, rotation: -90, duration: 0.8, ease: 'back.out(1.7)' })
    .to('.caja', { x: 600, duration: 1.2, ease: 'power3.inOut' })
</script>
```
- Hasta 200.000 caracteres.

## Cuándo usar cada cosa

- **Capas normales** (textos, formas, piezas): lo editable a mano en la aplicación. Es lo primero.
- **Capa HTML**: maquetación que en HTML es fácil (tarjetas, listas, tablas, gráficos con CSS, rótulos con varias líneas y estilos) y animaciones ya escritas en `@keyframes`, GSAP o anime.js.
- **Pieza propia** (`primecut_crear_pieza`, tema `crear`): dibujo con código frame a frame en un lienzo (partículas, curvas, cosas que dependen de `t`).
- **Composición en código**: cuando el video sale de datos o se repite con variantes, o cuando quieres versionarlo en git.
