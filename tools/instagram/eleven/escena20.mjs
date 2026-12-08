/**
 * Escenas 20 a 24 (50,6 → final): las fotos de clientes («For Real Customers») y su rejilla que corre, «Connect
 * Architect to —» con un nombre y una tinta para cada uno, la esfera azul entre «Improve» y «your agents», «Elevate your
 * customer experiences» sobre la esfera de puntos y el logotipo final sobre la rejilla. Medidas en 960×540.
 */
import { x9, y9, a9, r4, X, INTER, rejilla, tintaCapa, logo, escribe, esferaDePuntos } from './comun.mjs'

const CLARO = '#f2f0ec'
const ROSA = '#c88aa6'

function linea(g, parte, texto, izq, y, letra, color, extra = {}) {
  g.texto(parte, texto, { izquierda: x9(izq), y: y9(y), letra: a9(letra), color, fuente: INTER, peso: 400, ...extra })
}
/** Una foto de la biblioteca con las esquinas un poco redondas. */
function foto(g, parte, muestra, cx, cy, ancho, alto, extra = {}) {
  g.forma(parte, { x: x9(cx), y: y9(cy), ancho: a9(ancho), alto: a9(alto), esquinas: 0.03, color: '#d8d8d8', foto: muestra, ...extra })
}

/** Las claves de un movimiento sin la opacidad (para un velo que se funde por su cuenta). */
function sinOpacidad(claves) {
  return claves
    .map(([t, v, c]) => {
      const { opacidad: _, ...resto } = v
      return Object.keys(resto).length ? (c ? [t, resto, c] : [t, resto]) : null
    })
    .filter(Boolean)
}

/** Escena 20 (50,6 → 54,2): una foto rosa que se abre en tres, las palabras, y la rejilla de fotos que corre. */
function escena20(R, ui) {
  const T0 = 50.6
  const T1 = 54.2
  R.capa({ tipo: 'forma', nombre: 'Escena 20: fondo', forma: 'rect', x: 0.5, y: 0.5, ancho: 1.9, alto: 1.1, color: CLARO, en: T0, hasta: T1, pista: 1 })
  const T_REJILLA = 52.85
  R.compuesto('Clientes', () => {
    const g = ui.grupo('Clientes', { en: T0, hasta: T_REJILLA })
    // Cada foto: de su tamaño a 50,9 al de 51,1 (de alto entero) y al de la vista alejada (52,5 → 52,75).
    const tres = [
      ['mujer', 'muestra:mujer-telefono', 162, 276, 252, 276, 160, 321, 183],
      ['hombre', 'muestra:hombre-telefono', 490, 277, 309, 489, 489, 312, 481],
      ['mujer al teléfono', 'muestra:usuario-movil', 814, 276, 249, 276, 813, 306, 777],
    ]
    tres.forEach(([parte, muestra, x0, y0, w0, h0, x1, w1, x2], i) => {
      const en = i === 1 ? T0 : 50.78
      const ancho = [[en, a9(i === 1 ? 264 : w0 * 0.8)], [50.9, a9(w0), [0.16, 1, 0.3, 1]], [51.1, a9(w1), [0.16, 1, 0.3, 1]]]
      const alto = [[en, a9(i === 1 ? 267 : h0 * 0.8)], [50.9, a9(h0), [0.16, 1, 0.3, 1]], [51.1, a9(525), [0.16, 1, 0.3, 1]]]
      const mueve = [[en, { dx: 0, dy: 0, opacidad: i === 1 ? 1 : 0 }, 'frena'], [r4(en + 0.1), { opacidad: 1 }], [50.9, { dx: 0, dy: y9(0) }, 'frena'], [51.1, { dx: x9(x1 - x0), dy: y9(274 - y0) }], [52.48, { dx: x9(x1 - x0), escala: 1 }, 'frena'], [52.75, { dx: x9(x2 - x0), escala: 0.79 }]]
      foto(g, parte, muestra, x0, y0, w0, h0, { en, animar: { ancho, alto }, propio: mueve })
      g.forma(`${parte}: velo`, { x: x9(x0), y: y9(y0), ancho: a9(w0), alto: a9(h0), esquinas: 0.03, color: ROSA, en, animar: { ancho, alto }, propio: sinOpacidad(mueve).concat([[en, { opacidad: 0.7 }, 'suave'], [51.05, { opacidad: 0.7 }], [51.15, { opacidad: 0 }]]).sort((a, b) => a[0] - b[0]) })
    })
    const palabra = (parte, texto, izq, en) => linea(g, parte, texto, izq, 276, 36, '#ffffff', { en, hasta: 52.48, entrada: 'fade|all|forward', tiempoAnim: 0.15 })
    palabra('For', 'For', 30, 51.85)
    palabra('Real', 'Real', 366, 51.97)
    palabra('Customers', 'Customers', 663, 52.15)
  })
  // La rejilla de fotos (52,85 → 54,2): tres columnas, la del medio baja y las de los lados suben; se va acercando.
  const columnas = [
    [201, ['muestra:hombre-cafeteria', 'muestra:mujer-telefono', 'muestra:repartidor', 'muestra:profesional-portatil'], -1],
    [486, ['muestra:agente-atencion-mujer', 'muestra:hombre-telefono', 'muestra:usuario-portatil', 'muestra:mujer-comprando'], 1],
    [760, ['muestra:hombre-comprando', 'muestra:usuario-movil', 'muestra:agente-atencion-hombre', 'muestra:mujer-parque'], -1],
  ]
  R.compuesto('Rejilla de fotos', () => {
    const g = ui.grupo('Rejilla de fotos', { en: T_REJILLA, hasta: T1, ancla: [0.5, 0.5], mov: [[T_REJILLA, { escala: 1 }, 'arranca'], [T1, { escala: 1.22 }]] })
    columnas.forEach(([cx, fotos, sentido], c) => {
      fotos.forEach((muestra, i) => {
        const cy = 286 + (i - 1) * 255 + (c === 1 ? -40 : 0)
        foto(g, `columna ${c + 1}: foto ${i + 1}`, muestra, cx, cy, 252, 231, { propio: [[T_REJILLA, { dy: 0 }, 'constante'], [T1, { dy: y9(sentido * -150) }]] })
      })
    })
  })
}

/** Los nombres de «Connect Architect to —» y la tinta de cada uno. */
const NOMBRES = [
  ['Claude', 54.2, 55.0, ['#a9c3cf', '#c98a3c', '#e2b878', '#dfe7ea'], { 'Ángulo de las vetas': -8, 'Centro de la tinta': { x: 0.5, y: 0.8 }, 'Cantidad de tinta': 1.9 }],
  ['Claude Code', 55.0, 55.42, ['#d9c3a0', '#8a5a2a', '#c49a62', '#efe2cc'], { 'Ángulo de las vetas': -4, 'Centro de la tinta': { x: 0.5, y: 0.5 }, 'Cantidad de tinta': 1.4, Estirado: 4 }],
  ['Cursor', 55.42, 56.18, ['#b4c8d4', '#3a0a18', '#4a5aa0', '#d2dde6'], { 'Ángulo de las vetas': -25, 'Centro de la tinta': { x: 0.15, y: 0.2 }, 'Cantidad de tinta': 2 }],
  ['Grok Bot', 56.18, 57.15, ['#d8b9c4', '#2a0614', '#9c2c5c', '#eadde3'], { 'Ángulo de las vetas': -30, 'Centro de la tinta': { x: 0.75, y: 0.55 }, 'Cantidad de tinta': 1.8 }],
]
const AZUL = [['#a9bfd9', '#24307a', '#4a62b8', '#d4e0ee'], { 'Ángulo de las vetas': -55, 'Centro de la tinta': { x: 0.55, y: 0.65 }, 'Cantidad de tinta': 1.6 }]

/** Escena 21 (54,2 → 57,9): la tarjeta de tinta que crece y cambia con cada nombre; la última es un círculo azul. */
function escena21(R, ui) {
  const T0 = 54.2
  const T1 = 57.95
  R.capa({ tipo: 'forma', nombre: 'Escena 21: fondo', forma: 'rect', x: 0.5, y: 0.5, ancho: 1.9, alto: 1.1, color: CLARO, en: T0, hasta: 59.5, pista: 1 })
  R.compuesto('Conectar', () => {
    // La tarjeta: medida a 940×522; crece de 0,82 a más que el cuadro (55,25) y desde «Cursor» queda casi entera.
    const crece = [[T0, { escala: 0.86 }, 'frena'], [54.45, { escala: 0.96 }, 'suave'], [55.4, { escala: 1.12 }, 'mantener'], [55.42, { escala: 1.0 }, 'suave'], [57.15, { escala: 0.99 }]]
    const g = ui.grupo('Conectar', { en: T0, hasta: 57.15, ancla: [0.5, 0.5], mov: crece })
    NOMBRES.forEach(([nombre, en, hasta, colores, ajustes]) => {
      g.capa(`tinta ${nombre}`, { ...tintaCapa(colores, { 'Caja: ancho (0 = todo el cuadro)': a9(940), 'Caja: alto': a9(522), 'Caja: esquinas': a9(9), Suavidad: 0, Velocidad: 0.08, ...ajustes }), x: 0.5, y: 0.5, en, hasta })
    })
  })
  // El círculo azul de «ChatGPT»: muy grande, se encoge hasta ser la esfera de «Improve … your agents».
  R.compuesto('Esfera azul', () => {
    const g = ui.grupo('Esfera azul', { en: 57.15, hasta: 59.5, ancla: [0.5, 0.5], mov: [[57.15, { escala: 1.9, dy: y9(40), opacidad: 0 }, 'suave'], [57.2, { opacidad: 1 }], [57.45, { escala: 2.0, dy: y9(40) }, 'arranca'], [57.88, { escala: 0.46, dx: x9(8), dy: 0 }, 'frena'], [58.1, { escala: 0.45, dx: x9(-3) }, 'suave'], [59.4, { escala: 0.44, dx: 0, opacidad: 1 }], [59.52, { opacidad: 0 }]] })
    g.capa('tinta', { ...tintaCapa(AZUL[0], { ...AZUL[1], 'Caja: ancho (0 = todo el cuadro)': a9(500), 'Caja: alto': a9(500), 'Caja: esquinas': a9(250), Suavidad: 0, Velocidad: 0.1 }), x: 0.5, y: 0.5 })
  })
  R.compuesto('Conectar: textos', () => {
    const g = ui.grupo('Conectar: textos', { en: T0, hasta: T1 })
    linea(g, 'Connect Architect to', 'Connect Architect to', 190, 273, 33.5, '#ffffff', { espaciado: -0.01 })
    g.forma('raya', { x: x9(536), y: y9(274), ancho: a9(30), alto: a9(1.2), color: '#ffffffaa' })
    const nombres = [...NOMBRES.map(([n, en, hasta]) => [n, en, hasta]), ['ChatGPT', 57.15, T1]]
    nombres.forEach(([nombre, en, hasta]) => linea(g, `nombre: ${nombre}`, nombre, 566, 273, 33.5, '#ffffff', { en, hasta, espaciado: -0.01, entrada: 'fade|all|forward', tiempoAnim: 0.1 }))
  })
}

/** Escena 22 (57,75 → 59,5): «Improve» y «your agents» a los lados de la esfera. */
function escena22(R, ui) {
  const g = ui.grupo('Improve', { en: 57.75, hasta: 59.5, mov: [[57.75, { dx: x9(9), opacidad: 0 }, 'frena'], [57.9, { opacidad: 1 }], [58.15, { dx: 0 }]] })
  linea(g, 'Improve', 'Improve', 237, 270, 28, '#1a1a1a', { espaciado: -0.01 })
  linea(g, 'your agents', 'your agents', 603, 270, 28, '#1a1a1a', { espaciado: -0.01 })
}

/** Escena 23 (59,5 → 61,75): «Elevate your customer experiences», palabra a palabra, sobre la esfera de puntos. */
function escena23(R, ui) {
  const T0 = 59.5
  const T1 = 61.75
  R.capa({ tipo: 'forma', nombre: 'Escena 23: fondo', forma: 'rect', x: 0.5, y: 0.5, ancho: 1.9, alto: 1.1, color: CLARO, en: T0, hasta: T1, pista: 1 })
  esferaDePuntos(R, 'Escena 23: esfera de puntos', T0, T1, { Puntos: '#9a9894', Radio: 0.5, 'Tamaño del punto': 1.7, 'Abrir en el tiempo': '0:0.9 1.6:1.05 2.25:2.3', 'Opacidad en el tiempo': '0:0 0.3:1 1.9:1 2.25:0.4' })
  const GRIS_C = '#c8c6c2'
  const g = ui.grupo('Elevate', { en: T0, hasta: T1, mov: [[61.55, { opacidad: 1 }, 'suave'], [61.75, { opacidad: 0 }]] })
  linea(g, 'Elevate your', 'Elevate your', 237, 270, 28, '#1a1a1a', { espaciado: -0.01, entrada: 'fade|all|forward', tiempoAnim: 0.12 })
  linea(g, 'customer', 'customer', 412, 270, 28, GRIS_C, { espaciado: -0.01, colorClaves: { color: [[59.6, GRIS_C], [59.78, '#1a1a1a']] } })
  linea(g, 'experiences', 'experiences', 554, 270, 28, GRIS_C, { espaciado: -0.01, colorClaves: { color: [[59.95, GRIS_C], [60.5, '#1a1a1a']] } })
}

/** Escena 24 (61,75 → final): la rejilla clara y el logotipo, que sale de las barras y se escribe. */
function escena24(R, ui) {
  const T0 = 61.75
  const FIN = R.total
  rejilla(R, 'Escena 24: rejilla', T0, FIN, { 'Zoom en el tiempo': '0:1.1 0.4:0.68 3.5:0.62', Celda: 0.45, Lente: 0.73, Hueco: 0, Esquinas: 0.14, Línea: '#d6d3ce', Grosor: 1.3 }, { pista: 1 })
  const marca = ui.grupo('Logotipo final', { en: T0, hasta: FIN, ancla: [0.5, 0.5], mov: [[T0, { dx: X(85) }], [62.72, { dx: X(85) }, 'frena'], [62.97, { dx: X(5) }]] })
  logo(marca, {
    en: T0,
    hasta: FIN,
    palabras: {
      barra1: { propio: [[62.0, { dx: X(632 - 405 - 85) }, 'suave'], [62.2, { dx: 0 }]] },
      barra2: { propio: [[62.0, { dx: X(660 - 418 - 85) }, 'suave'], [62.2, { dx: 0 }]] },
      eleven: escribe('Eleven', 62.12, 40, 0.06),
      agents: escribe('Agents', 62.12, 30, 0.06),
      architect: escribe('Architect', 62.72, 40, 0.12),
    },
  })
}

export function escenas20a24(R, ui) {
  escena20(R, ui)
  escena21(R, ui)
  escena22(R, ui)
  escena23(R, ui)
  escena24(R, ui)
}
