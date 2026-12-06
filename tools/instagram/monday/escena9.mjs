/**
 * Escena 9 de «Que el trabajo fluya» (25,008 → 30,658): el cierre. Sobre el gris claro con su rejilla de puntos, el
 * punto verde de monday se estira hacia arriba, salta, cae y rebota; de él brotan la barra amarilla y luego la roja, que
 * se estiran de más y vuelven como muelles; caen de arriba «Let», «work» y «flow.» (morado), una cada 8 cuadros, y
 * abajo asoma «monday.com». Mientras, la cámara se aleja despacio (zoom de 1,377 a 1 entre los cuadros 1486 y 1790).
 *
 * Medido cuadro a cuadro a 60 por segundo (escena9.json). El mundo es la pantalla del final (zoom 1). La cámara se
 * aleja alrededor de un punto fijo de la pantalla: uno para el logo y los textos y otro, algo distinto, para la rejilla
 * (así va en el original). Lo que dice el JSON:
 *   z: [cuadro, zoom] (sale del paso de la rejilla); fijo: los dos puntos fijos;
 *   verde: [cuadro, x, y, ancho, alto] del punto; barras: el extremo de arriba de cada una (quieto), su grueso y
 *   [cuadro, distancia entre los centros de sus extremos]; palabras: [cuadro, línea base, borde izquierdo de la tinta].
 */
import { readFileSync } from 'node:fs'
import { interfaz, camara } from '../ui.mjs'
import { X, Y, A, F, r4 } from './comun.mjs'

const cuadro = (n) => r4(n / 60)
const M = JSON.parse(readFileSync(new URL('./escena9.json', import.meta.url), 'utf8'))
/** El principio (el punto verde pasa de la escena 8, cuya T8 es esta) y el último instante con imagen (el 1840 es negro). */
const T8 = cuadro(1500.5)
export const FIN = cuadro(1839.5)

/** La cámara que se aleja: el punto `fijo` de la pantalla (en píxeles) se queda quieto. */
function alejandose([sx, sy]) {
  return camara(M.z.map(([n, z]) => [cuadro(n), (sx - (sx - 640) / z) / 1280, (sy - (sy - 360) / z) / 720, z, 'lineal']))
}
const camLogo = alejandose(M.fijo.logo)
const camRejilla = alejandose(M.fijo.rejilla)

// ─────────────── El fondo: gris claro con una rejilla de puntos ───────────────
const GRIS = '#f0f3f5'
/** Puntos de 3 píxeles cada 80,43 en el mundo, de color fijo. Cada fila es una raya de puntos (rayas de largo 0). */
const REJILLA = { x0: 34.7, y0: 35.67, paso: 80.43, columnas: 16, filas: 9, d: 3, color: '#c4c6c9' }

/**
 * El gris claro, que tapa poco a poco el lavanda de la escena 8, y la rejilla, que aparece de golpe a medias en el
 * cuadro 1488 y se completa en 12 cuadros. Lo llama la escena 8 (va debajo de su píldora) y dura hasta el final.
 */
export function fondoGris(ui) {
  const gris = ui.grupo('Fondo gris', { en: cuadro(1461.5), hasta: FIN, mov: [[cuadro(1462), { opacidad: 0 }, 'lineal'], [cuadro(1495), { opacidad: 1 }]] })
  gris.forma('gris', { x: 0.5, y: 0.5, ancho: 2, alto: 1.2, color: GRIS })
  const { x0, y0, paso, columnas, filas, d, color } = REJILLA
  // Cada raya pasa un píxel del último punto (el que cae justo en la punta podría no dibujarse).
  const [izq, der] = [x0, x0 + (columnas - 1) * paso + 1]
  const [arriba, abajo] = [y0, y0 + (filas - 1) * paso]
  const [w, h] = [der - izq, abajo - arriba]
  const contornos = Array.from({ length: filas }, (_, i) => {
    const v = r4((y0 + i * paso - (arriba + abajo) / 2) / h)
    return { puntos: [[-0.5, v], [0.5, v]], cerrada: false }
  })
  const aparece = [[1487.5, 0], [1488, 0.55], [1492, 0.6], [1494, 0.84], [1498, 0.9], [1500, 1]]
  const rejilla = ui.grupo('Rejilla', { en: cuadro(1487.5), hasta: FIN, cam: camRejilla, mov: aparece.map(([n, o]) => [cuadro(n), { opacidad: o }, 'lineal']) })
  rejilla.forma('puntos', {
    forma: 'free', contornos, x: X((izq + der) / 2), y: Y((arriba + abajo) / 2), ancho: A(w), alto: A(h),
    vacia: true, grosor: A(d), color, valores: { rayaLargo: 0, rayaHueco: r4(paso / d) },
  })
}

// ─────────────── El logo ───────────────
const VERDE = '#0ac26c'
const AMARILLA = '#f5c804'
const ROJA = '#ec2558'
/** El grueso de las barras y el diámetro del punto (en el mundo). */
const GRUESO = 36.2
/** Las barras van giradas 32° (a favor del reloj): de arriba a la derecha hacia abajo a la izquierda. */
const GIRO = 32
const U = [-Math.sin((GIRO * Math.PI) / 180), Math.cos((GIRO * Math.PI) / 180)]

/**
 * El punto verde: quieto donde lo deja la escena 8, se estira hacia arriba sin despegar la base, salta, cae, se hunde
 * un poco por debajo de su sitio y rebota hasta quedarse. Claves de cada cuadro (posición y alto) de lo medido.
 */
function punto(ui) {
  const [, fx, fy] = M.verde[M.verde.length - 1]
  const g = ui.grupo('Logo', { en: T8, hasta: FIN, cam: camLogo })
  const propio = M.verde.map(([n, x, y]) => [cuadro(n), { dx: X(n <= 1506 ? x - fx : 0), dy: Y(y - fy) }, 'lineal'])
  const alto = M.verde.filter(([n]) => n >= 1505 && n <= 1524).map(([n, , , , h]) => [cuadro(n), A(Math.max(GRUESO, h))])
  g.forma('punto verde', {
    x: X(fx), y: Y(fy), ancho: A(GRUESO), alto: A(GRUESO), esquinas: 1, color: VERDE,
    propio, animar: { alto: [[cuadro(1505), A(GRUESO)], ...alto, [cuadro(1525), A(GRUESO)]] },
  })
}

/**
 * Una barra: nace en su extremo de arriba (que no se mueve) y crece hacia abajo a la izquierda con rebote. Se dibuja
 * con su largo final; cada cuadro, su alto y su centro van a lo medido.
 */
function barra(ui, nombre, color, desde) {
  const { arriba, largo } = M.barras[nombre]
  const final = largo[largo.length - 1][1]
  const centro = (dd) => [arriba[0] + (U[0] * dd) / 2, arriba[1] + (U[1] * dd) / 2]
  const [cx, cy] = centro(final)
  const tramo = [[desde, 0], ...largo.filter(([n]) => n <= 1600)]
  const g = ui.grupo('Logo', { en: cuadro(desde), hasta: FIN, cam: camLogo })
  g.forma(`barra ${nombre}`, {
    x: X(cx), y: Y(cy), ancho: A(GRUESO), alto: A(GRUESO + final), esquinas: 1, color, giro: GIRO,
    propio: tramo.map(([n, dd]) => {
      const [x, y] = centro(dd)
      return [cuadro(n), { dx: X(x - cx), dy: Y(y - cy) }, 'lineal']
    }),
    animar: { alto: tramo.map(([n, dd]) => [cuadro(n), A(GRUESO + dd)]) },
  })
}

// ─────────────── Los textos ───────────────
/**
 * «Let work flow.»: Poppins normal con las letras algo juntas (−0,03 em). Sus mayúsculas miden 30,6 píxeles (44 de
 * letra en la fuente), pero la aplicación la dibuja un 2,5 % mayor: se le pide 42,94. La línea base queda 0,2715
 * veces la letra pedida por debajo del centro del texto.
 */
const LETRA = 42.94
const ESPACIADO = -0.03
const BASE = 267.44
const BAJO_CENTRO = 0.2715
const OSCURO = '#171a20'
const MORADO = '#5f52ff'
/**
 * Cada palabra aparece de golpe 71,5 píxeles más arriba y baja frenando hasta su sitio en 36 cuadros (curva ajustada a
 * lo medido: error medio 0,1 píxeles); entran una cada 8 cuadros.
 */
const CAE = { alto: 71.52, cuadros: 36.01, curva: [0.0022, 0.1029, 0.0549, 1] }
/**
 * [palabra, color, primer cuadro, borde izquierdo de su tinta, margen izquierdo de su primera letra en em]. La «L» de
 * la Poppins de la aplicación tiene menos margen que la de Google Fonts (0,0557 em en vez de 0,077).
 */
const PALABRAS = [
  ['Let', OSCURO, 1592, 507.9, 0.0557],
  ['work', OSCURO, 1600, 573.86, 0.012],
  ['flow.', MORADO, 1608, 682.7, 0.023],
]

function textos(ui) {
  for (const [palabra, color, n0, tinta, margen] of PALABRAS) {
    const g = ui.grupo('Let work flow', {
      en: cuadro(n0 - 0.5), hasta: FIN, cam: camLogo,
      mov: [[cuadro(n0), { dy: Y(-CAE.alto) }, CAE.curva], [cuadro(n0 + CAE.cuadros), { dy: 0 }]],
    })
    g.texto(palabra, palabra, { izquierda: X(tinta - margen * LETRA), y: Y(BASE - BAJO_CENTRO * LETRA), letra: A(LETRA), espaciado: ESPACIADO, color, fuente: F, peso: 400 })
  }
  // «monday.com», quieto en el mundo: entra por abajo al alejarse la cámara. Tinta de 588,6 a 691,3 y base en 664,2.
  const LETRA_WEB = 15.64
  ui.grupo('monday.com', { en: T8, hasta: FIN, cam: camLogo }).texto('texto', 'monday.com', {
    izquierda: X(588.6 - 0.0747 * LETRA_WEB), y: Y(664.17 - BAJO_CENTRO * LETRA_WEB), letra: A(LETRA_WEB), color: '#55585e', fuente: F, peso: 400,
  })
}

export function escena9(R) {
  // Todo se mueve con la cámara: se mira cada cuadro.
  const ui = interfaz(R, { estela: false, paso: 1 / 60 })
  punto(ui)
  barra(ui, 'amarilla', AMARILLA, 1546.5)
  barra(ui, 'roja', ROJA, 1551.5)
  textos(ui)
  // El último cuadro del original es negro.
  R.capa({ tipo: 'forma', nombre: 'Final: negro', forma: 'rect', ancho: 2, alto: 1.2, x: 0.5, y: 0.5, color: '#000000', en: FIN, hasta: Math.round(R.total * 100) / 100 })
  return FIN
}
