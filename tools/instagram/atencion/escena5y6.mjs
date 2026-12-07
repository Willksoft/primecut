/**
 * Escenas 5 y 6 de «Atención» (cuadros 226 a 341): la subasta de la atención.
 *  5. El índice se va a la izquierda y la foto del coche se queda en el centro, sobre gris claro con un «day» lila que
 *     se apaga y los rótulos de la subasta en los bordes («Index / 08», «Auction», «SESSION A-0427 / LIVE»…).
 *  6. A 24 imágenes por segundo (cada una dura 2 o 3 cuadros de 60): la foto se encoge y alrededor aparecen
 *     «Attention» y «Revenue», tres productos con su nodo «+», la tarjeta del lote con su precio y líneas que los unen
 *     un momento. Todo deriva despacio, alguno salta, y al final se juntan hacia el centro mientras la foto crece; corte.
 * Medido cuadro a cuadro en píxeles de 1280×720. Cada elemento es un compuesto quieto (como está en el cuadro 330) y
 * sus claves lo mueven y lo escalan alrededor de su centro (subasta.mov.json: lo medido, respecto al cuadro 330).
 */
import { existsSync, readFileSync } from 'node:fs'
import { cuadro, forma, capas, SANS, r4 } from './comun.mjs'

/** Primer cuadro de la escena 5 y primero de la 7 (corte). */
const T5 = cuadro(226)
const FIN = 342
const W = 1280
const H = 720
const r5 = (n) => Math.round(n * 1e5) / 1e5
/** Píxeles de 720 de alto → altos del cuadro. */
const px = (p) => r5(p / 720)
/** La monoespaciada de la tarjeta y de los rótulos de abajo. */
const PLEX = 'web:ibm-plex-mono:latin:400-700:IBM Plex Mono'
/** Lo medido de cada elemento: [[cuadro en que empieza su imagen, dx, dy, escala]] respecto al cuadro 330. */
const MOV = JSON.parse(readFileSync(new URL('./subasta.mov.json', import.meta.url), 'utf8'))

// ─────────────── Movimiento a 24 por segundo ───────────────
/** La escala medida va a saltos del 1 %: se suaviza con sus vecinas (la primera, la de entrada, se queda). */
function suaviza(filas) {
  return filas.map((f, i) => {
    if (i === 0) return f
    const vecinas = filas.slice(Math.max(1, i - 2), i + 3).map((g) => g[3])
    return [f[0], f[1], f[2], vecinas.reduce((a, b) => a + b, 0) / vecinas.length]
  })
}

/**
 * Claves de un compuesto que se ve como en el cuadro 330 y se mueve como `filas`: cada imagen se queda quieta hasta la
 * siguiente (clave a medio cuadro antes del cambio). La escala va alrededor de `centro` (el compuesto escala alrededor
 * del centro del cuadro: se compensa con el desplazamiento).
 */
function claves24([cx, cy], filas, desde, hasta = FIN) {
  const pose = (n, [, dx, dy, s]) => ({ en: cuadro(n), x: r5(0.5 + ((cx - W / 2) * (1 - s) + dx) / W), y: r5(0.5 + ((cy - H / 2) * (1 - s) + dy) / H), escala: r4(s) })
  const vistas = filas.filter(([n]) => n < hasta)
  const out = []
  vistas.forEach((f, i) => {
    out.push(pose(Math.max(f[0], desde), f))
    const sig = vistas[i + 1]
    out.push(pose((sig ? sig[0] : hasta) - 0.5, f))
  })
  return out
}

/** Un elemento de la subasta: un compuesto con sus capas en su sitio del cuadro 330 que entra en `desde`. */
function elemento(R, nombre, { centro, mov, desde }, hacer) {
  R.compuesto(nombre, hacer, { claves: claves24(centro, suaviza(MOV[mov]), desde), curva: 'constante', desenfoqueDeClaves: false })
}

/** Lo que lleva cada capa de dentro de un elemento: se ve de `desde` al final de la escena. */
const vida = (desde) => ({ en: cuadro(desde - 0.5), hasta: cuadro(FIN - 0.5) })

// ─────────────── Piezas ───────────────
/** El nodo: un cuadrado gris de 14,7 con un «+» blanco dentro. */
function nodo(R, nombre, x, y, desde) {
  R.capa({ tipo: 'forma', nombre: `${nombre}: nodo`, forma: 'rect', ancho: px(14.67), alto: px(14.67), esquinas: 0.06, color: '#cacaca', x: r5(x / W), y: r5(y / H), ...vida(desde) })
  R.capa({
    tipo: 'forma', nombre: `${nombre}: nodo, cruz`, forma: 'free', vacia: true, grosor: px(1.9), color: '#ffffff', ancho: px(8.2), alto: px(8.2), x: r5(x / W), y: r5(y / H), ...vida(desde),
    contornos: [{ puntos: [[-0.5, 0], [0.5, 0]], cerrada: false }, { puntos: [[0, -0.5], [0, 0.5]], cerrada: false }],
  })
}

/** Una foto de producto (una muestra de la biblioteca en lugar de la del video) de `w`×`h` centrada en (x, y). */
function foto(R, nombre, { x, y, w, h, muestra, desde, propiedades }) {
  R.capa({ tipo: 'forma', nombre, forma: 'rect', ancho: px(w), alto: px(h), color: '#d9d9d9', foto: `muestra:${muestra}`, x: r5(x / W), y: r5(y / H), ...vida(desde), ...(propiedades ? { propiedades } : {}) })
}

/** Un texto. `ref`: x del borde por el que se sujeta (según `alineacion`); `y`: la mitad de las mayúsculas. */
function texto(R, nombre, t, { fuente, peso = 500, E, color, alineacion = 'izquierda', ref, y, desde, escalaX, espaciado }) {
  const valores = { ...(escalaX ? { escalaX } : {}), ...(espaciado ? { espaciado } : {}) }
  R.capa({
    tipo: 'texto', nombre, texto: t, fuente, peso, letra: px(E), color, alineacion, [alineacion === 'centro' ? 'x' : alineacion]: r5(ref / W), y: r5(y / H), ...vida(desde),
    ...(Object.keys(valores).length ? { valores } : {}),
  })
}

// ─────────────── Los productos, las etiquetas y la tarjeta ───────────────
function productos(R) {
  // Las etiquetas: Inter Tight 500 más apretada (el original es algo más estrecho y alto que la normal).
  const etiqueta = { fuente: SANS, peso: 500, E: 36.9, espaciado: -0.05, color: '#4a4a4c' }
  elemento(R, 'Subasta: Attention', { centro: [540, 179.3], mov: 'attention', desde: 250 }, () => {
    texto(R, 'Subasta: Attention', 'Attention', { ...etiqueta, ref: 458.5, y: 181.04, desde: 250 })
    nodo(R, 'Subasta: Attention', 613.33, 180.67, 250)
  })
  elemento(R, 'Subasta: sérum', { centro: [240.13, 201.93], mov: 'serum', desde: 252 }, () => {
    foto(R, 'Subasta: sérum, foto', { x: 240.13, y: 201.93, w: 151.06, h: 150.75, muestra: 'cuidado-piel', desde: 252 })
    nodo(R, 'Subasta: sérum', 324.67, 118, 252)
  })
  elemento(R, 'Subasta: reloj', { centro: [1051.33, 248.76], mov: 'reloj', desde: 255 }, () => {
    reloj(R, 255)
    nodo(R, 'Subasta: reloj', 1138.33, 335.33, 255)
  })
  elemento(R, 'Subasta: Revenue', { centro: [588.3, 590], mov: 'revenue', desde: 255 }, () => {
    nodo(R, 'Subasta: Revenue', 515.33, 590, 255)
    texto(R, 'Subasta: Revenue', 'Revenue', { ...etiqueta, ref: 539.5, y: 591.7, desde: 255 })
  })
  elemento(R, 'Subasta: auriculares', { centro: [927.15, 578.27], mov: 'cascos', desde: 260 }, () => {
    // Los de la muestra son negros sobre madera: aclarados y sin color se parecen más a los grises del video.
    foto(R, 'Subasta: auriculares, foto', { x: 927.15, y: 578.27, w: 167.45, h: 167.12, muestra: 'audifonos', desde: 260, propiedades: { brillo: 0.35, contraste: -0.35, saturacion: -0.85 } })
    nodo(R, 'Subasta: auriculares', 835.33, 486.67, 260)
  })
  elemento(R, 'Subasta: lote', { centro: [292.78, 503.82], mov: 'tarjeta', desde: 260 }, () => {
    tarjeta(R, 260)
    nodo(R, 'Subasta: lote', 388, 418.67, 260)
  })
}

/** Recorta un polígono convexo [[x, y]] a una caja (Sutherland–Hodgman). */
function recorta(poligono, [x0, y0, x1, y1]) {
  const lados = [[(p) => p[0] >= x0, (a, b) => [x0, a[1] + ((b[1] - a[1]) * (x0 - a[0])) / (b[0] - a[0])]], [(p) => p[0] <= x1, (a, b) => [x1, a[1] + ((b[1] - a[1]) * (x1 - a[0])) / (b[0] - a[0])]], [(p) => p[1] >= y0, (a, b) => [a[0] + ((b[0] - a[0]) * (y0 - a[1])) / (b[1] - a[1]), y0]], [(p) => p[1] <= y1, (a, b) => [a[0] + ((b[0] - a[0]) * (y1 - a[1])) / (b[1] - a[1]), y1]]]
  let out = poligono
  for (const [dentro, corte] of lados) {
    const entra = out
    out = []
    entra.forEach((p, i) => {
      const q = entra[(i + 1) % entra.length]
      if (dentro(p)) out.push(p)
      if (dentro(p) !== dentro(q)) out.push(corte(p, q))
    })
  }
  return out
}

/**
 * El reloj, dibujado (no hay foto de un reloj en la biblioteca): fondo azul noche, la correa lila en diagonal, la caja
 * plateada girada y la pantalla negra con un brillo morado. Como en el cuadro 330.
 */
function reloj(R, desde) {
  const [cx, cy, w, h] = [1051.33, 248.76, 157.34, 157.14]
  const caja = [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2]
  const sitio = { x: r5(cx / W), y: r5(cy / H), ...vida(desde) }
  R.capa({ tipo: 'forma', nombre: 'Subasta: reloj, fondo', forma: 'rect', ancho: px(w), alto: px(h), color: '#28263a', color2: '#5d5a78', relleno: 'degradado', angulo: 135, ...sitio })
  // La correa: una banda de 52 de ancho a -52° que se sale de la foto (recortada a ella).
  const a = (-52.4 * Math.PI) / 180
  const [ux, uy, nx, ny] = [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a)]
  const banda = [[-200, -26], [200, -26], [200, 26], [-200, 26]].map(([t, s]) => [1050 + ux * t + nx * s, 250 + uy * t + ny * s])
  const correa = recorta(banda, caja)
  R.capa({
    tipo: 'forma', nombre: 'Subasta: reloj, correa', forma: 'free', ancho: px(w), alto: px(h), color: '#6f6b8f', color2: '#c3c0de', relleno: 'degradado', angulo: 300, ...sitio,
    contornos: [{ puntos: correa.map(([x, y]) => [r5((x - cx) / w), r5((y - cy) / h)]) }],
  })
  const girada = (nombre, x, y, ancho, alto, color, extra = {}) =>
    R.capa({ tipo: 'forma', nombre: `Subasta: reloj, ${nombre}`, forma: 'rect', ancho: px(ancho), alto: px(alto), giro: -38, color, x: r5(x / W), y: r5(y / H), ...vida(desde), ...extra })
  girada('caja', 1056, 238, 84, 96, '#e4e3ea', { esquinas: 0.05, color2: '#8f8da0', relleno: 'degradado', angulo: 120 })
  girada('corona', 1103, 213, 12, 16, '#bdbcc8', { esquinas: 0.03 })
  girada('pantalla', 1054, 240, 70, 82, '#14131b', { esquinas: 0.04 })
  girada('brillo', 1060, 246, 46, 18, '#5a3ccf', { opacidad: 0.85, propiedades: { desenfoque: 0.006 } })
}

/**
 * La tarjeta del lote (como en el cuadro 330): cabecera oscura «LOT 0427 ● LIVE», el precio por segundo de mirada,
 * dos filas con divisores y una barra de 12 rayas (10 llenas).
 */
function tarjeta(R, desde) {
  const [x0, x1, y0, y1] = [206.13, 379.43, 427.45, 580.19]
  const caja = (nombre, a, b, c, d, color, extra = {}) =>
    R.capa({ tipo: 'forma', nombre: `Subasta: lote, ${nombre}`, forma: 'rect', ancho: px(b - a), alto: px(d - c), color, x: r5((a + b) / 2 / W), y: r5((c + d) / 2 / H), ...vida(desde), ...extra })
  caja('cuerpo', x0, x1, y0, y1, '#e5e5e0', { esquinas: 0.012 })
  caja('cabecera', x0, x1, y0, 450, '#40423d', { esquinas: 0.012 })
  const mono = (nombre, t, o) => texto(R, `Subasta: lote, ${nombre}`, t, { fuente: PLEX, desde, ...o })
  mono('LOT 0427', 'LOT 0427', { E: 8.3, color: '#b3b3ae', ref: 215.5, y: 439.1, espaciado: 0.06 })
  mono('LIVE', 'LIVE', { E: 8.3, color: '#b3b3ae', alineacion: 'derecha', ref: 370, y: 439.1, espaciado: 0.06 })
  R.capa({ tipo: 'forma', nombre: 'Subasta: lote, punto', forma: 'circle', ancho: px(3.8), alto: px(3.8), color: '#c4c4bf', x: r5(342.6 / W), y: r5(439.1 / H), ...vida(desde) })
  mono('precio', '$0.0031', { peso: 600, E: 21.6, escalaX: 0.965, color: '#3b3b36', ref: 215.2, y: 477.06 })
  mono('por segundo', 'PER SECOND OF GAZE', { E: 8.6, color: '#b2b2ad', ref: 215.5, y: 496.71, espaciado: 0.006 })
  caja('divisor 1', 215.5, 370, 509.75, 510.75, '#d3d3cc')
  mono('SOLD', 'SOLD', { E: 10.4, color: '#878782', ref: 215.5, y: 525.31, espaciado: 0.05 })
  mono('vendido', '14,212 S', { E: 10.4, color: '#41413b', alineacion: 'derecha', ref: 369.4, y: 525.31 })
  caja('divisor 2', 215.5, 370, 537, 538, '#d3d3cc')
  mono('YIELD', 'YIELD', { E: 10.4, color: '#878782', ref: 215.5, y: 553.13, espaciado: 0.05 })
  mono('rendimiento', '$44.07', { E: 10.4, color: '#41413b', alineacion: 'derecha', ref: 369.4, y: 553.06 })
  // La barra: 12 rayas de 10,6 cada 13,1 (las 10 primeras oscuras), en una forma cada color.
  const raya = (i) => {
    const a = 215.33 + 13.1 * i
    return { puntos: [[a, 567.33], [a + 10.6, 567.33], [a + 10.6, 570.67], [a, 570.67]] }
  }
  const barra = (nombre, rayas, color) => {
    const bx0 = Math.min(...rayas.flatMap((r) => r.puntos.map((p) => p[0])))
    const bx1 = Math.max(...rayas.flatMap((r) => r.puntos.map((p) => p[0])))
    const cx = (bx0 + bx1) / 2
    const w = bx1 - bx0
    R.capa({
      tipo: 'forma', nombre: `Subasta: lote, ${nombre}`, forma: 'free', color, ancho: px(w), alto: px(3.34), x: r5(cx / W), y: r5(569 / H), ...vida(desde),
      contornos: rayas.map((r) => ({ puntos: r.puntos.map(([x, y]) => [r5((x - cx) / w), r5((y - 569) / 3.34)]) })),
    })
  }
  barra('barra', Array.from({ length: 10 }, (_, i) => raya(i)), '#3a3a34')
  barra('barra, resto', [raya(10), raya(11)], '#cdcdc6')
}

// ─────────────── Las líneas de unión ───────────────
/** Dónde está en el cuadro n (a 24 por segundo) un punto que se mueve con el elemento `mov` y en `ref` estaba en (x, y). */
function sigue(mov, ref, [x, y]) {
  const filas = MOV[mov]
  const en = (n) => filas.filter(([m]) => m <= n).at(-1) ?? filas[0]
  const [, rx, ry] = en(ref)
  return (n) => {
    const [, dx, dy] = en(n)
    return [x + dx - rx, y + dy - ry]
  }
}

/**
 * Una línea fina de A a B (que siguen a sus elementos) de `desde` a `hasta`: un rectángulo de 1 píxel girado, con su
 * largo animado. `opacidades`: [[cuadro, opacidad]].
 */
function linea(R, nombre, { a, b, desde, hasta, opacidades = [] }) {
  const claves = []
  const largo = []
  const cambios = [...new Set(Object.values(MOV).flatMap((f) => f.map(([n]) => n)))].filter((n) => n > desde && n < hasta).sort((p, q) => p - q)
  const pose = (n, t) => {
    const [ax, ay] = a(n)
    const [bx, by] = b(n)
    const op = opacidades.filter(([m]) => m <= n).at(-1)?.[1] ?? 1
    claves.push({ en: cuadro(t), x: r5((ax + bx) / 2 / W), y: r5((ay + by) / 2 / H), giro: r4((Math.atan2(by - ay, bx - ax) * 180) / Math.PI), opacidad: op })
    largo.push([cuadro(t), px(Math.hypot(bx - ax, by - ay))])
  }
  const tramos = [desde, ...cambios.filter((n) => n > desde), hasta]
  for (let i = 0; i < tramos.length - 1; i++) {
    pose(tramos[i], tramos[i])
    pose(tramos[i], tramos[i + 1] - 0.5)
  }
  R.capa({
    tipo: 'forma', nombre, forma: 'rect', ancho: largo[0][1], alto: px(1), color: '#dcdcdc', x: 0.5, y: 0.5,
    en: cuadro(desde - 0.5), hasta: cuadro(hasta - 0.5), claves, curva: 'constante', desenfoqueDeClaves: false, animar: { ancho: largo },
  })
}

function lineas(R) {
  linea(R, 'Subasta: línea sérum → Revenue', {
    a: sigue('serum', 262, [294.2, 119.45]), b: sigue('revenue', 262, [496.3, 590.8]), desde: 255, hasta: 270,
    opacidades: [[255, 1], [262, 0.9], [265, 0.65], [267, 0.57]],
  })
  linea(R, 'Subasta: línea lote → Attention', { a: sigue('tarjeta', 277, [384.6, 420]), b: sigue('attention', 277, [620.4, 169]), desde: 270, hasta: 285 })
  linea(R, 'Subasta: línea lote → Revenue', { a: sigue('tarjeta', 277, [390.8, 411]), b: sigue('revenue', 277, [511.2, 593.9]), desde: 270, hasta: 285 })
  linea(R, 'Subasta: línea reloj → auriculares', { a: sigue('reloj', 290, [1150, 335.2]), b: sigue('cascos', 290, [846.8, 479]), desde: 280, hasta: 300 })
}

// ─────────────── Los rótulos de los bordes ───────────────
/** Quietos del 231 al final: arriba en la grotesca, abajo en la monoespaciada estrecha; cruces finas y medidas. */
function rotulos(R) {
  const D = 231
  const GRIS = '#9b9b9b'
  const sans = (nombre, t, o) => texto(R, `Subasta: ${nombre}`, t, { fuente: SANS, peso: 500, color: GRIS, desde: D, ...o })
  const mono = (nombre, t, o) => texto(R, `Subasta: ${nombre}`, t, { fuente: PLEX, peso: 500, E: 7.2, escalaX: 0.92, color: '#c8c8c8', desde: D, ...o })
  sans('Index / 08', 'Index / 08', { E: 11, color: '#b3b3b3', ref: 52, y: 34 })
  R.capa({ tipo: 'forma', nombre: 'Subasta: Index / 08, cuadrado', forma: 'rect', vacia: true, grosor: px(1.3), ancho: px(7.4), alto: px(7.4), color: GRIS, x: r5(42 / W), y: r5(34 / H), ...vida(D) })
  sans('Auction', 'Auction', { E: 10.1, color: '#a3a3a3', ref: 631, y: 34 })
  // El icono de «Auction»: cuatro esquinas de un marco y una raya en medio.
  const e = 0.36
  R.capa({
    tipo: 'forma', nombre: 'Subasta: Auction, icono', forma: 'free', vacia: true, grosor: px(1.4), color: GRIS, ancho: px(10.6), alto: px(10.6), x: r5(619.5 / W), y: r5(34 / H), ...vida(D),
    contornos: [
      { puntos: [[-0.5, -0.5 + e], [-0.5, -0.5], [-0.5 + e, -0.5]], cerrada: false },
      { puntos: [[0.5 - e, -0.5], [0.5, -0.5], [0.5, -0.5 + e]], cerrada: false },
      { puntos: [[0.5, 0.5 - e], [0.5, 0.5], [0.5 - e, 0.5]], cerrada: false },
      { puntos: [[-0.5 + e, 0.5], [-0.5, 0.5], [-0.5, 0.5 - e]], cerrada: false },
      { puntos: [[-0.3, 0], [0.3, 0]], cerrada: false },
    ],
  })
  sans('>> Marketplace', '>> Marketplace', { E: 8.4, alineacion: 'derecha', ref: 1242, y: 27.05 })
  sans('AttentionIndex.Live', 'AttentionIndex.Live )', { E: 8.4, alineacion: 'derecha', ref: 1242, y: 38.05 })
  mono('SESSION', 'SESSION  A-0427 / LIVE', { ref: 38, y: 683.7 })
  mono('BIDS', 'BIDS  1,208', { ref: 37.33, y: 693.9 })
  mono('T+', 'T+ 00:14:32', { escalaX: 0.85, alineacion: 'derecha', ref: 1242.67, y: 683.9 })
  mono('INDEX', 'INDEX  0.0031 ↑', { escalaX: 0.94, alineacion: 'derecha', ref: 1242, y: 694.3 })
  mono('1200 · 480', '1200 · 480', { E: 7.3, escalaX: 0.8, color: '#d9d9d9', ref: 806.5, y: 329.5 })
  mono('240 · 960', '240 · 960', { E: 7.3, escalaX: 0.8, color: '#d9d9d9', ref: 166.67, y: 649.33 })
  ;[[800, 160], [800, 320], [320, 346.67]].forEach(([x, y], i) =>
    R.capa({
      tipo: 'forma', nombre: `Subasta: cruz ${i + 1}`, forma: 'free', vacia: true, grosor: px(1), color: '#d2d2d2', ancho: px(5.6), alto: px(5.6), x: r5(x / W), y: r5(y / H), ...vida(D),
      contornos: [{ puntos: [[-0.5, 0], [0.5, 0]], cerrada: false }, { puntos: [[0, -0.5], [0, 0.5]], cerrada: false }],
    }),
  )
}

// ─────────────── El fondo ───────────────
/**
 * Gris casi blanco con luces suaves (ajustadas al video con agent/utilidades/ajustar-fondo.py) y el «day» de las
 * escenas anteriores, ahora lila: fuerte al cortar y se apaga a tirones hasta el 268. Va antes que el índice (que aún
 * se ve encima hasta el 230): se llama antes de la escena 4.
 */
export function fondoSubasta(R) {
  R.capa({ tipo: 'forma', nombre: 'Subasta: fondo', forma: 'rect', ancho: 2, alto: 1.2, x: 0.5, y: 0.5, color: '#f9f9f9', en: T5, hasta: cuadro(FIN) })
  if (existsSync(new URL('./fondo5.capas.json', import.meta.url))) {
    const luces = capas('fondo5')
    R.compuesto('Subasta: luces', () => luces.forEach((c) => R.capa({ ...c, en: T5, hasta: cuadro(FIN) })))
  }
  const day = forma('day')
  const apaga = [[226, 1], [228, 0.5], [231, 0.8], [236, 0.4], [241, 0.4], [246, 0.5], [251, 0.5], [256, 0.45], [262, 0.1], [268, 0]]
  R.capa({
    ...day, nombre: 'Subasta: day lila', color: '#a08ce61a', en: T5, hasta: cuadro(268), propiedades: { desenfoque: 0.0106 },
    claves: apaga.map(([n, o]) => ({ en: cuadro(n), x: day.x, y: day.y, opacidad: o })), curva: 'constante', desenfoqueDeClaves: false,
  })
}

/** Lo de encima del fondo: los rótulos, las líneas y los elementos de la subasta. */
export function subasta(R) {
  R.compuesto('Subasta: rótulos', () => rotulos(R))
  R.compuesto('Subasta: líneas', () => lineas(R))
  productos(R)
  return cuadro(FIN)
}
