/**
 * Escena 4 de «Atención» (cuadros 126 a 230): un índice editorial que se monta a saltos (12 por segundo) mientras la
 * cámara se aleja frenando. Reglas arriba y abajo, líneas finas, «Noise / INDEX», la palabra «Attention» que se escribe
 * dentro de una caja de selección y luego baja a su sitio, filas que se escriben («001.ATTN  Focus integrity
 * DEGRADED»), datos con puntos, un porcentaje que sube y una foto que se revela desde lo oscuro (sobreexpuesta y en
 * «oscurecer»: lo claro se queda en el color del fondo) y sube. Al final el índice se va a la izquierda a saltos y la
 * foto se desliza hacia el centro: empieza la escena 5.
 * Medido cuadro a cuadro (60 por segundo) en píxeles de 1280×720; las posiciones son las del índice ya montado y la
 * cámara las lleva a la pantalla (ver mundo.mjs).
 */
import { existsSync } from 'node:fs'
import { cuadro, forma, capas, SANS, r4 } from './comun.mjs'
import { mundo, aSaltos, entre } from './mundo.mjs'
import { T2, T3 } from './escenas1a3.mjs'

/** La monoespaciada del índice: Reddit Mono, un poco estrechada (escalaX). */
export const MONO = 'web:reddit-mono:latin:400-600:Reddit Mono'
/** Primer cuadro de la escena 5 (cambia el fondo; el índice aún se ve, ya fuera, hasta el 230). */
export const T4 = cuadro(226)
/** Primer cuadro sin índice. */
const FIN = 231

const r5 = (n) => Math.round(n * 1e5) / 1e5
/** Píxeles de 720 de alto → altos del cuadro. */
const px = (p) => r5(p / 720)

// ─────────────── La cámara ───────────────
/** El zoom de cada cuadro del 126 al 155 (después, 1): se aleja frenando alrededor de (640, 352). */
const ZOOM = [1.1177, 1.0925, 1.0799, 1.0704, 1.0624, 1.0563, 1.0512, 1.0459, 1.0409, 1.0369, 1.0332, 1.0298, 1.027, 1.0238, 1.0213, 1.0193, 1.017, 1.0153, 1.0131, 1.0117, 1.0098, 1.0084, 1.0074, 1.006, 1.0053, 1.0038, 1.0033, 1.0024, 1.0019, 1.0013]
const zoom = (n) => (n >= 126 && n < 156 ? ZOOM[n - 126] : 1)
/** Al final todo se va a la izquierda a saltos (píxeles de pantalla). */
const A_LA_IZQUIERDA = [[211, -0.7], [216, -4.1], [221, -14.1], [226, -550]]
const desplazamiento = (n) => [aSaltos(A_LA_IZQUIERDA, n, 0), 0]

// ─────────────── Piezas del índice ───────────────
/** Un texto en la monoespaciada. `borde`: x del borde por el que se sujeta (izquierda o derecha) o del centro. */
function mono(M, nombre, texto, { peso = 500, E, escalaX, color = '#363636', alineacion = 'izquierda', borde, y, desde, hasta = FIN, pasos }) {
  return M.capa({ tipo: 'texto', nombre, texto, fuente: MONO, peso, letra: px(E), color, alineacion, valores: { escalaX } }, { ancla: [borde, y], desde, hasta, pasos })
}

/** Un texto en la grotesca (Inter Tight normal), sujeto por la izquierda. `E`: el tamaño de la letra en píxeles. */
function sans(M, nombre, texto, { E = 14.55, color = '#1e1e1e', izq, y, desde, hasta = FIN, pasos }) {
  return M.capa({ tipo: 'texto', nombre, texto, fuente: SANS, peso: 500, letra: px(E), color, alineacion: 'izquierda' }, { ancla: [izq, y], desde, hasta, pasos })
}

/**
 * Un texto que se escribe a trozos (como en el original, varias letras de golpe cada 5 cuadros): una capa por estado;
 * la última lleva el nombre limpio. `estados`: [[cuadro, texto], ...].
 */
function escribe(M, nombre, estados, opciones) {
  estados.forEach(([n, texto], i) => {
    const ultimo = i === estados.length - 1
    sans(M, ultimo ? nombre : `${nombre} (se escribe ${i + 1} de ${estados.length - 1})`, texto, { ...opciones, desde: n, hasta: ultimo ? (opciones.hasta ?? FIN) : estados[i + 1][0] })
  })
}

/**
 * Una caja de selección (de x0 a x1 y de y0 a y1, mundo): marco de 1 píxel con cuatro tiradores cuadrados de 6 en las
 * esquinas (relleno claro y borde del color del marco). Dos formas: los rellenos debajo y los trazos encima.
 */
function caja(M, nombre, { x0, x1, y0, y1, desde, hasta = FIN, pasos }) {
  const cx = (x0 + x1) / 2
  const cy = (y0 + y1) / 2
  const w = x1 - x0 + 10
  const h = y1 - y0 + 10
  const p = (x, y) => [r5((x - cx) / w), r5((y - cy) / h)]
  const esquinas = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
  const tirador = ([x, y]) => ({ puntos: [p(x - 3, y - 3), p(x + 3, y - 3), p(x + 3, y + 3), p(x - 3, y + 3)] })
  const lados = [[[x0 + 3, y0], [x1 - 3, y0]], [[x1, y0 + 3], [x1, y1 - 3]], [[x1 - 3, y1], [x0 + 3, y1]], [[x0, y1 - 3], [x0, y0 + 3]]]
  const comun = { tipo: 'forma', forma: 'free', ancho: px(w), alto: px(h) }
  const sitio = { ancla: [cx, cy], desde, hasta, pasos }
  M.capa({ ...comun, nombre: `${nombre}: tiradores`, contornos: esquinas.map(tirador), color: '#f0f2f8' }, sitio)
  M.capa({ ...comun, nombre: `${nombre}: marco`, vacia: true, grosor: px(1), color: '#8b909f', contornos: [...lados.map(([a, b]) => ({ puntos: [p(...a), p(...b)], cerrada: false })), ...esquinas.map(tirador)] }, sitio)
}

/**
 * Un trozo de regla (x de `x0` a `x1`, mundo): una raya cada 6,67 píxeles, más larga cada 5 y cada 10. Las de cada 60
 * van aparte, más oscuras (`fuertes`). Cada raya es un rectángulo de 1,33 de ancho.
 */
function regla(M, nombre, { arriba, x0, x1, fuertes }) {
  const LARGO = arriba ? { corta: [41.33, 46.67], media: [41.33, 50.67], larga: [41.33, 56] } : { corta: [667.3, 672], media: [662, 672], larga: [657, 672] }
  const rayas = []
  for (let k = 0; k <= 240; k++) {
    const x = 6.6667 * k - 0.333
    if (x < x0 || x >= x1 || (k % 60 === 0) !== fuertes) continue
    const [ya, yb] = LARGO[k % 10 === 0 ? 'larga' : k % 5 === 0 ? 'media' : 'corta']
    rayas.push([x - 0.667, x + 0.667, ya, yb])
  }
  const bx0 = Math.min(...rayas.map((r) => r[0])) - 2
  const bx1 = Math.max(...rayas.map((r) => r[1])) + 2
  const by0 = Math.min(...rayas.map((r) => r[2])) - 2
  const by1 = Math.max(...rayas.map((r) => r[3])) + 2
  const cx = (bx0 + bx1) / 2
  const cy = (by0 + by1) / 2
  const p = (x, y) => [r5((x - cx) / (bx1 - bx0)), r5((y - cy) / (by1 - by0))]
  M.capa(
    { tipo: 'forma', nombre, forma: 'free', color: fuertes ? '#aeaeae' : '#d1d1d1', ancho: px(bx1 - bx0), alto: px(by1 - by0), contornos: rayas.map(([a, b, c, d]) => ({ puntos: [p(a, c), p(b, c), p(b, d), p(a, d)] })) },
    { ancla: [cx, cy], desde: 126, hasta: FIN },
  )
}

function reglasYLineas(M) {
  // La de arriba sigue más allá del cuadro (se ve al irse todo a la izquierda); la de abajo acaba en 1280.
  for (const arriba of [true, false]) {
    const donde = arriba ? 'de arriba' : 'de abajo'
    ;(arriba ? [[-5, 640], [640, 1280], [1280, 1605]] : [[-5, 640], [640, 1281]]).forEach(([x0, x1], i) => {
      regla(M, `Índice: regla ${donde} ${i + 1}`, { arriba, x0, x1, fuertes: false })
      regla(M, `Índice: regla ${donde} ${i + 1}, marcas fuertes`, { arriba, x0, x1, fuertes: true })
    })
  }
  const linea = { tipo: 'forma', forma: 'rect', ancho: px(1), alto: 1.05 }
  M.capa({ ...linea, nombre: 'Índice: línea izquierda', color: '#e5e5e5' }, { ancla: [92.5, 360], desde: 126, hasta: FIN, pasos: [[126, 247.1, 0], [141, 24.3, 0], [146, 6.2, 0], [151, 0.5, 0], [156, 0, 0]] })
  M.capa({ ...linea, nombre: 'Índice: línea derecha', color: '#dfdfdf' }, { ancla: [640, 360], desde: 126, hasta: FIN })
  M.capa(
    { tipo: 'forma', forma: 'rect', nombre: 'Índice: línea horizontal', ancho: px(548), alto: px(1), color: '#e0e0e0' },
    { ancla: [366, 354.4], desde: 181, hasta: FIN, pasos: [[181, 0, -13], [186, 0, -5.5], [191, 0, -2], [196, 0, -0.7], [201, 0, 0]] },
  )
}

function textos(M) {
  mono(M, 'Índice: Noise', 'Noise', { E: 13.9, escalaX: 0.939, color: '#939393', borde: 92.6, y: 116.7, desde: 126, pasos: [[126, 327.4, -0.8], [156, 318.4, -0.4], [161, 2.2, 0], [166, 0.6, 0], [171, 0, 0]] })
  mono(M, 'Índice: INDEX', 'INDEX', { E: 24.07, escalaX: 0.937, borde: 92.1, y: 143.3, desde: 126, pasos: [[126, 463.3, -30.7], [156, 454.3, -30.2], [161, 3.5, 0.1], [166, 0.5, 0], [171, 0, 0]] })
  for (const [texto, desde, hasta] of [['95%', 166, 196], ['96%', 196, 201], ['97%', 201, FIN]])
    mono(M, `Índice: porcentaje ${texto}`, texto, { peso: 600, E: 49, escalaX: 0.972, alineacion: 'derecha', borde: 639.9, y: 135.4, desde, hasta, pasos: [[166, 0, 2], [171, 0, 0.5], [176, 0, 0]] })
  mono(M, 'Índice: Module D', 'Module D', { peso: 600, E: 37, escalaX: 0.932, alineacion: 'derecha', borde: 639.1, y: 415, desde: 186, pasos: [[186, 0, -0.7], [191, 0, 0]] })

  // «Attention» se escribe a la derecha dentro de su caja y a los 141 salta a la izquierda y baja a su sitio.
  const ATT = { peso: 600, E: 48.1, escalaX: 0.957 }
  for (const [texto, desde, hasta, izq, x0, x1] of [['Atte', 126, 131, 510.1, 507.6, 640.9], ['Attenti', 131, 136, 456.1, 450.7, 640.9], ['Attentio', 136, 141, 429.8, 425.1, 641]]) {
    caja(M, `Índice: caja de ${texto}`, { x0, x1, y0: 252.9, y1: 320.5, desde, hasta })
    mono(M, `Índice: Attention (se escribe: ${texto})`, texto, { ...ATT, borde: izq, y: 292.45, desde, hasta })
  }
  const baja = [[141, 24.6, -116.2], [146, 6.1, -116.2], [151, 0.5, -116.2], [156, 0, -116.2], [176, 0, -110.9], [181, 0, -7], [186, 0, -2.9], [191, 0, -1.1], [196, 0, -0.2], [201, 0, 0]]
  caja(M, 'Índice: caja de Attention', { x0: 92, x1: 327.3, y0: 370.7, y1: 436.7, desde: 141, pasos: baja })
  mono(M, 'Índice: Attention', 'Attention', { ...ATT, borde: 95.1, y: 408.65, desde: 141, pasos: baja })

  // Fila 1: el código, la medida que se escribe y su estado que se escribe después; bajan a saltos a los 176.
  const fila1 = [[126, 0, -25], [176, 0, -21.8], [181, 0, -2.4], [186, 0, 0]]
  sans(M, 'Índice: 001.ATTN', '001.ATTN', { izq: 92.28, y: 506.2, desde: 126, pasos: fila1 })
  escribe(M, 'Índice: Focus integrity', [[131, 'F'], [136, 'Foc'], [141, 'Focu'], [146, 'Focus'], [151, 'Focus in'], [156, 'Focus inte'], [161, 'Focus integ'], [166, 'Focus integri'], [171, 'Focus integrity']], { izq: 249.47, y: 506.2, pasos: fila1 })
  escribe(M, 'Índice: DEGRADED', [[156, 'DE'], [161, 'DEG'], [166, 'DEGRA'], [171, 'DEGRAD'], [176, 'DEGRADED']], { izq: 565.47, y: 506.2, pasos: fila1 })

  // Los datos (aparecen a los 186, quietos): nombre, valor y un punto (el último, apagado).
  for (const [t, izq, y] of [['Screen time', 92.3, 230.35], ['Pickups', 252.75, 230.35], ['Session depth', 92.3, 291.65], ['Idle recovery', 252.75, 291.65]]) sans(M, `Índice: ${t}`, t, { E: 14.8, color: '#545454', izq, y, desde: 186 })
  for (const [t, izq, y] of [['7h 42m / day', 111.45, 253.5], ['96 / day', 271.92, 253.5], ['214 scrolls', 111.55, 311.5], ['Offline', 271.92, 311.5]]) sans(M, `Índice: ${t}`, t, { E: 10.6, color: '#595959', izq, y, desde: 186 })
  ;[[100, 254, '#3a393a'], [260, 254, '#3a393a'], [100, 312, '#3a393a'], [260, 312, '#989898']].forEach(([x, y, color], i) =>
    M.capa({ tipo: 'forma', nombre: `Índice: punto ${i + 1}`, forma: 'circle', ancho: px(13.3), alto: px(13.3), color }, { ancla: [x, y], desde: 186, hasta: FIN }),
  )

  // Fila 2: llega a los 186 un poco más arriba y se asienta.
  const fila2 = [[186, 0, -7.5], [191, 0, -1.2], [196, 0, 0]]
  sans(M, 'Índice: 002.DOPA', '002.DOPA', { izq: 91.58, y: 598.4, desde: 186, pasos: fila2 })
  sans(M, 'Índice: Reward response', 'Reward response', { izq: 249.47, y: 598.4, desde: 186, pasos: fila2 })
  sans(M, 'Índice: OVERLOADED', 'OVERLOADED', { izq: 549.68, y: 598.4, desde: 186, pasos: fila2 })
}

// ─────────────── La foto ───────────────
/** Sube frenando a los 148 (y del centro, mundo) y al final se desliza hacia el centro (x, pantalla). */
const FOTO_Y = [[147, 415], [148, 393.7], [149, 386.2], [150, 381.9], [151, 379.3], [152, 377.2], [153, 375.4], [154, 374.5], [155, 373.2], [156, 372.2], [157, 371.4], [158, 370.7], [159, 370.1], [161, 369.3], [164, 369]]
const FOTO_X = [[211, 997], [212, 995.7], [214, 994.8], [216, 993.5], [217, 992.5], [218, 991.5], [219, 990.2], [220, 988.4], [221, 986.2], [222, 982.9], [223, 976.1], [224, 976.1], [225, 675.8], [226, 665.6], [227, 661.3], [228, 658.1], [229, 655.5], [230, 653.5], [231, 651.9], [232, 650.4], [233, 649.2], [234, 648.3], [235, 647.4], [236, 646.6], [237, 645.2], [239, 645.2], [240, 644.5]]
/** Lo sobreexpuesta que está (veces la luz normal) hasta los 147: lo oscuro aparece primero. */
const exposicion = (n) => Math.exp(3 - 0.146 * (n - 128))
/**
 * En la subasta (escenas 5 y 6, a 24 imágenes por segundo) se encoge de golpe a los 250, sigue encogiendo despacio y
 * al final crece: su tamaño en cada imagen (medido por sus bordes), respecto al del índice.
 */
const ESCALA = [
  [237, 1], [242, 0.999], [245, 0.991], [247, 0.9757], [250, 0.87], [252, 0.761], [255, 0.7396], [257, 0.7258], [260, 0.7167], [262, 0.7087], [265, 0.7027],
  [267, 0.6995], [270, 0.6975], [272, 0.695], [275, 0.694], [277, 0.693], [280, 0.6925], [282, 0.6912], [285, 0.6895], [287, 0.6883], [290, 0.688], [292, 0.6874],
  [295, 0.6862], [297, 0.6855], [300, 0.6853], [302, 0.685], [305, 0.6845], [307, 0.6836], [315, 0.683], [324, 0.6855], [327, 0.6915], [329, 0.7], [332, 0.7128],
  [334, 0.7302], [337, 0.7564], [339, 0.7996],
]

function foto(M, hasta) {
  const brillo = []
  for (let n = 128; n <= 147; n++) brillo.push([cuadro(n), r4(exposicion(n) - 1)])
  brillo.push([cuadro(147.5), 0])
  M.capa(
    {
      tipo: 'forma', nombre: 'Índice: foto', forma: 'rect', ancho: px(202), alto: px(252), color: '#000000', foto: 'muestra:carretera-otono', fusion: 'darken',
      propiedades: { brillo: brillo[0][1], saturacion: -0.45 }, propiedadClaves: { brillo },
    },
    { ancla: [997, 369], desde: 128, hasta, conDesplazamiento: false, mueve: (n) => ({ dx: entre(FOTO_X, n) - 997, dy: entre(FOTO_Y, n) - 369, escala: aSaltos(ESCALA, n, 1) }) },
  )
}

// ─────────────── El fondo ───────────────
/**
 * Gris casi blanco con luces suaves (ajustadas al video con agent/utilidades/ajustar-fondo.py) y el mismo «day» de las
 * escenas 2 y 3, en su sitio y muy flojo: 3,5 niveles arriba y 5,3 abajo (un degradado con la opacidad de la capa).
 */
function fondo(R) {
  R.capa({ tipo: 'forma', nombre: 'Índice: fondo', forma: 'rect', ancho: 2, alto: 1.2, x: 0.5, y: 0.5, color: '#f9f9f9', en: T3, hasta: T4 })
  if (existsSync(new URL('./fondo4.capas.json', import.meta.url))) {
    const luces = capas('fondo4')
    R.compuesto('Índice: luces', () => luces.forEach((c) => R.capa({ ...c, en: T3, hasta: T4 })))
  }
  R.capa({
    ...forma('day'), nombre: 'Índice: day de fondo', color: '#000000a8', color3: '#000000d4', color2: '#000000ff', relleno: 'degradado', angulo: 90, opacidad: 0.0208,
    // El 225 ya no lo tiene (es el cuadro del corte).
    en: T3, hasta: cuadro(225), propiedades: { desenfoque: 0.0106 },
  })
}

/**
 * El borde oscuro del cuadro en las escenas claras (del 83 al 140): una sombra de 10 píxeles por dentro de los cuatro
 * lados (47 % en el borde, 13 % a 5 píxeles, nada a 10), encima de todo; se apaga del 126 al 141. Va la última.
 */
export function bordeOscuro(R) {
  const apaga = [[83, 1], [126, 0.97], [128, 0.92], [131, 0.82], [133, 0.72], [135, 0.6], [137, 0.48], [138, 0.4], [139, 0.3], [140, 0.15], [141, 0]]
  const lado = (nombre, sitio, angulo) => {
    const k = (x, y) => apaga.map(([n, opacidad]) => ({ en: cuadro(n), x, y, opacidad }))
    R.capa({ tipo: 'forma', nombre: `Borde oscuro: ${nombre}`, forma: 'rect', ...sitio, color: '#00000078', color3: '#00000021', color2: '#00000000', relleno: 'degradado', angulo, en: T2, hasta: cuadro(141), claves: k(sitio.x, sitio.y), curva: 'constante', desenfoqueDeClaves: false })
  }
  R.compuesto('Borde oscuro', () => {
    lado('arriba', { ancho: 1.78, alto: px(10), x: 0.5, y: r5(5 / 720) }, 90)
    lado('abajo', { ancho: 1.78, alto: px(10), x: 0.5, y: r5(715 / 720) }, 270)
    lado('izquierda', { ancho: px(10), alto: 1, x: r5(5 / 1280), y: 0.5 }, 0)
    lado('derecha', { ancho: px(10), alto: 1, x: r5(1275 / 1280), y: 0.5 }, 180)
  })
}

export function escena4(R) {
  fondo(R)
  const M = mundo(R, { zoom, punto: [640, 352], desplazamiento })
  R.compuesto('Índice: reglas y líneas', () => reglasYLineas(M))
  R.compuesto('Índice', () => textos(M))
  // La foto sigue en la subasta hasta el corte a la escena 7.
  foto(M, 342)
  return T4
}
