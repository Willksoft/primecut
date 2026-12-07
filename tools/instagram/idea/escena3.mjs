/**
 * Escena 3 de «Having an idea» (cuadros 82 a 131): «is ✿ easy» sobre crema con brillos en las esquinas. La flor de
 * color llega grande, se encoge frenando entre las dos palabras y, al final, todo sube y se borra de derecha a izquierda
 * («easy» en el 124, la flor en el 128 y «is» en el 132). Las palabras nacen con un degradado cálido → violeta que se
 * apaga en unos 13 cuadros hasta el ciruela. Todo medido cuadro a cuadro: la flor ajustando su silueta
 * (flor_negra3), las palabras con agent/utilidades/seguir-elemento.py (centro y escala respecto al cuadro 110), el color
 * del corazón de las letras y los brillos con un ajuste gaussiano por esquina.
 */
import { BRILLOS, CREMA, FLOR_COLOR, SANS, X, Y, cuadro, mover, r4, simplificar } from './comun.mjs'

export const FIN3 = 131

// Flor: [cuadro, centro x, centro y, radio de las puntas] en px.
const FLOR = [
  [82, 482.7, 971.0, 139.4], [83, 491.4, 967.0, 139.5], [84, 496.5, 963.2, 94.7], [85, 490.0, 959.9, 86.4], [86, 485.4, 956.7, 79.7],
  [87, 483.1, 954.0, 74.6], [88, 481.4, 951.6, 70.2], [89, 481.3, 949.5, 66.5], [90, 481.8, 947.7, 63.2], [91, 482.1, 946.1, 60.1],
  [92, 482.4, 944.7, 57.4], [93, 482.4, 943.5, 54.9], [94, 482.6, 942.5, 52.6], [95, 482.6, 941.7, 50.8], [96, 482.8, 940.9, 49.2],
  [97, 482.9, 940.2, 47.8], [98, 483.1, 939.7, 46.7], [99, 483.1, 939.2, 45.6], [100, 483.2, 938.7, 44.5], [101, 483.0, 938.4, 43.7],
  [102, 482.9, 938.1, 43.0], [103, 482.9, 937.9, 42.4], [104, 482.9, 937.7, 41.9], [105, 483.0, 937.7, 41.5], [106, 483.3, 937.5, 41.2],
  [107, 483.6, 937.5, 40.9], [108, 484.0, 937.3, 40.7], [109, 484.2, 937.3, 40.5], [110, 484.4, 937.3, 40.6], [111, 484.6, 937.1, 40.6],
  [112, 484.9, 937.1, 40.6], [113, 484.8, 936.6, 40.8], [114, 484.8, 936.2, 41.0], [115, 484.8, 935.8, 41.0], [116, 484.7, 935.0, 41.1],
  [117, 485.0, 934.3, 41.0], [118, 485.1, 933.2, 40.8], [119, 485.1, 932.0, 40.9], [120, 484.9, 930.7, 40.9], [121, 484.3, 929.2, 41.4],
  [122, 483.7, 927.4, 41.9], [123, 483.0, 924.4, 42.0], [124, 482.0, 920.4, 42.1], [125, 481.9, 914.1, 41.6], [126, 481.6, 910.0, 40.6],
  [127, 473.9, 910.7, 19.8],
]

// Palabras: [cuadro, centro x, centro y de la tinta, escala respecto al cuadro 110] (seguir-elemento.py).
const IS = [
  [84, 369.6, 960.9, 1.148], [85, 372.3, 956.0, 1.1366], [86, 374.6, 950.9, 1.1366], [87, 376.7, 946.4, 1.1254], [88, 378.6, 943.2, 1.1367],
  [89, 380.5, 941.2, 1.1367], [90, 382.0, 939.5, 1.1255], [91, 383.5, 937.9, 1.1143], [92, 385.2, 936.7, 1.1256], [93, 386.7, 935.5, 1.1035],
  [94, 387.9, 934.5, 1.1035], [95, 388.9, 934.2, 1.0926], [96, 389.8, 933.3, 1.0926], [97, 390.6, 932.5, 1.0926], [98, 390.9, 931.4, 1.0712],
  [99, 391.6, 930.6, 1.0712], [100, 392.4, 930.0, 1.082], [101, 393.0, 929.2, 1.0608], [102, 393.4, 929.1, 1.0503], [103, 394.2, 928.6, 1.0399],
  [104, 394.7, 928.4, 1.0399], [105, 394.9, 928.1, 1.0296], [106, 395.5, 928.6, 1.0094], [107, 395.6, 928.3, 1.0196], [108, 396.1, 928.8, 0.9996],
  [109, 396.6, 928.6, 1.02], [110, 397.0, 929.0, 1.0], [111, 397.5, 929.4, 0.98], [112, 397.9, 929.1, 0.9996], [113, 398.3, 929.5, 0.9796],
  [114, 398.6, 929.2, 0.9894], [115, 399.2, 929.6, 0.9795], [116, 399.5, 929.3, 0.9893], [117, 399.8, 929.3, 0.9893], [118, 400.4, 929.7, 0.9794],
  [119, 400.9, 929.4, 0.9794], [120, 401.3, 928.5, 0.9794], [121, 401.3, 926.9, 0.9696], [122, 401.5, 924.7, 0.989], [123, 402.1, 922.8, 0.9692],
  [124, 402.8, 920.3, 0.9692], [125, 403.4, 917.6, 0.9595], [126, 404.6, 914.9, 0.9499], [127, 405.3, 911.0, 0.9499], [128, 405.3, 905.8, 0.9214],
  [129, 405.0, 901.3, 0.9122], [130, 405.0, 899.1, 0.894], [131, 405.0, 899.1, 0.894],
]
const EASY = [
  [88, 641.7, 991.7, 1.1046], [89, 640.3, 983.8, 1.0937], [90, 638.8, 977.3, 1.0937], [91, 637.5, 973.1, 1.0829], [92, 636.2, 969.4, 1.0829],
  [93, 635.1, 966.1, 1.0721], [94, 634.0, 963.4, 1.0721], [95, 633.1, 961.0, 1.0615], [96, 632.4, 959.2, 1.0615], [97, 631.8, 957.9, 1.0615],
  [98, 631.2, 957.0, 1.051], [99, 630.7, 956.0, 1.051], [100, 630.2, 954.8, 1.0406], [101, 629.7, 953.9, 1.0406], [102, 629.4, 952.9, 1.0303],
  [103, 628.9, 952.1, 1.0303], [104, 629.0, 951.1, 1.0201], [105, 628.7, 950.4, 1.0201], [106, 628.3, 949.7, 1.0201], [107, 628.0, 949.3, 1.01],
  [108, 627.6, 948.5, 1.01], [109, 627.3, 947.8, 1.01], [110, 627.0, 947.0, 1.0], [111, 626.8, 946.3, 0.99], [112, 626.5, 945.8, 0.99],
  [113, 626.2, 945.2, 0.99], [114, 626.1, 944.6, 0.99], [115, 625.8, 944.0, 0.9801], [116, 626.1, 942.8, 0.9703], [117, 625.8, 940.2, 0.9703],
  [118, 625.6, 935.5, 0.9703], [119, 625.3, 930.0, 0.9703], [120, 625.0, 924.5, 0.9606], [121, 624.7, 920.4, 0.9606], [122, 624.5, 919.0, 0.9702],
  [123, 623.9, 919.0, 0.9702],
]

// La letra en el cuadro 110 y el espaciado: los de la tinta del original (dispersión vertical y horizontal de cada
// palabra, tinta.py; las dos palabras dan lo mismo). Y cuánto hay que correr la capa desde el centro que da el
// seguimiento para que el centroide de su tinta caiga en el del original (en px a escala 1; crece con la escala).
const LETRA = r4(80.7 / 1296)
const ESPACIADO = -0.015
const TINTA = { is: { dx: 0.1, dy: -6.95 }, easy: { dx: 0.99, dy: 9.56 } }
const CIRUELA = '#553c4f'
// El degradado con que nacen (de izquierda a derecha) y cuánto queda de él en cada cuadro (medido en el corazón de las
// letras: de cálido a ciruela en ~13 cuadros, «easy» un cuadro después de «is»).
const DEGRADADO = ['#c26179', '#7c6894']
const QUEDA_IS = { 84: 1, 86: 1, 87: 0.87, 88: 0.65, 89: 0.5, 90: 0.42, 92: 0.36, 94: 0.27, 96: 0.2, 97: 0.15, 98: 0.09, 100: 0.02, 101: 0 }
const QUEDA_EASY = { 88: 0.86, 89: 0.65, 90: 0.43, 92: 0.38, 93: 0.33, 94: 0.24, 96: 0.19, 97: 0.1, 98: 0.05, 100: 0.03, 101: 0 }
// Lo que «mover» de comparar pide a la flor (px): el ajuste de su silueta cae algo más arriba, tanto más cuanto más
// grande es (2,1 px con radio 139 y 1 px con radio 40).
const corre = ([n, x, y, r]) => [n, x + 0.8, y + 0.5 + 0.0115 * r, r]
// Fuerza de los brillos (1 = 0,35 de opacidad en la esquina), del ajuste gaussiano en cinco cuadros.
const BRILLO = { 82: 0.6, 94: 0.76, 106: 0.83, 118: 0.92, 130: 0.91 }

/** La escala sin el escalón de la búsqueda (pasos del 1 %): media de tres cuadros. */
function suave(tabla) {
  return tabla.map(([n, x, y], i) => {
    const vecinos = tabla.slice(Math.max(0, i - 1), i + 2).map((f) => f[3])
    return [n, x, y, vecinos.reduce((a, b) => a + b, 0) / vecinos.length]
  })
}

/** Lo que queda del degradado en un cuadro: en línea recta entre los medidos. */
function queda(tabla, n) {
  const ks = Object.keys(tabla).map(Number).sort((a, b) => a - b)
  if (n <= ks[0]) return tabla[ks[0]]
  for (let i = 1; i < ks.length; i++) {
    if (n <= ks[i]) return tabla[ks[i - 1]] + ((tabla[ks[i]] - tabla[ks[i - 1]]) * (n - ks[i - 1])) / (ks[i] - ks[i - 1])
  }
  return tabla[ks[ks.length - 1]]
}

/** Una palabra: la capa ciruela y, encima, la misma con el degradado que se apaga. */
function palabra(R, texto, tabla, tinta, desvanece) {
  const filas = suave(tabla)
  const primero = filas[0][0]
  const ultimo = filas[filas.length - 1][0]
  // La capa se coloca por el centro de su caja: el de la tinta menos su desvío, que crece con la escala.
  const claves = filas.map(([n, x, y, s]) => ({ en: cuadro(n), x: X(x - tinta.dx * s), y: Y(y - tinta.dy * s), escala: r4(s) }))
  const comun = {
    tipo: 'texto', texto, fuente: SANS, peso: 600, letra: LETRA, espaciado: ESPACIADO, x: claves[0].x, y: claves[0].y,
    en: cuadro(primero - 0.5), hasta: cuadro(ultimo + 0.5), curva: 'constante', desenfoqueDeClaves: false,
  }
  R.capa({ ...comun, nombre: `Is easy: «${texto}»`, color: CIRUELA, claves })
  R.capa({
    ...comun, nombre: `Is easy: «${texto}» con degradado`, color: DEGRADADO[0], degradado: DEGRADADO, anguloDegradado: 90,
    hasta: cuadro(101.5),
    claves: claves.filter((c) => c.en <= cuadro(101)).map((c) => ({ ...c, opacidad: r4(queda(desvanece, Math.round(c.en * 60))) })),
  })
}

export function escena3(R) {
  const en = cuadro(81.5)
  const hasta = cuadro(FIN3 + 0.5)
  R.capa({ tipo: 'forma', nombre: 'Is easy: fondo crema', forma: 'rect', ancho: 0.62, alto: 1.1, x: 0.5, y: 0.5, color: CREMA, en, hasta })
  R.capa({
    tipo: 'pieza', pieza: 'propia', nombre: 'Is easy: brillos en las esquinas', codigo: BRILLOS, en, hasta, estela: 0,
    claves: Object.entries(BRILLO).map(([n, o]) => ({ en: cuadro(Number(n)), opacidad: o })), curva: 'constante',
  })
  const flor = FLOR.map(corre)
  const [, x0, y0] = flor[0]
  // Los radios van en el tiempo de la capa (empieza medio cuadro antes del 82); solo los que no caen en línea recta
  // entre sus vecinos (un cuarto de píxel), para que quepan en los 500 caracteres del ajuste.
  const radios = simplificar(FLOR.map(([n, , , r]) => [n, r]), 0.25).map(([n, r]) => `${r4((n - 81.5) / 60)}:${r4(r / 1920)}`).join(' ')
  R.capa({
    tipo: 'pieza', pieza: 'propia', nombre: 'Is easy: flor de color', codigo: FLOR_COLOR, en, hasta: cuadro(127.5), estela: 0,
    controles: { Centro: { x: r4(x0 / 1080), y: r4(y0 / 1920) }, 'Radios en el tiempo': radios, 'Suavidad del borde': 0.55 },
    claves: mover(flor, x0, y0), curva: 'constante', desenfoqueDeClaves: false,
  })
  palabra(R, 'is', IS, TINTA.is, QUEDA_IS)
  palabra(R, 'easy', EASY, TINTA.easy, QUEDA_EASY)
}
