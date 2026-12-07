/**
 * Escenas 1 y 2 de «Having an idea» (cuadros 0 a 81):
 *  1. Sobre crema suben «Having», «an» e «idea» (Inter Tight 600, sin fundido); entre «an» e «idea» nace una flor
 *     negra que crece con el icono (la flor de luz pequeña) dentro; lo que tapa la flor se vuelve blanco.
 *  2. La flor de luz aparece con un halo lavanda, una flor negra se abre hasta cubrirlo todo y detrás salen dos flores
 *     desenfocadas: el túnel. La flor crece y vuelve hasta el corte del cuadro 82.
 * Medido cuadro a cuadro en píxeles de 1080×1920: la silueta ajustada a todo el contorno (flor_negra3.py), el radio de
 * la flor de luz por sus bordes, el pico de luz de las de detrás y los colores en rayos (rayos_vs.py).
 */
import { cuadro, r4, SANS, radios, correr, flor } from './comun.mjs'

/** Último cuadro de la escena 2. */
export const FIN = 81
const CX = 656.5 / 1080
const CY = 941.7 / 1920

// La flor negra: [cuadro, y del centro, radio de puntas] (la x se queda en 656,4).
const NEGRA = [[18, 950.4, 6.6], [19, 950.5, 10], [20, 950.5, 13.9], [21, 950.5, 19.5], [22, 950.5, 26.7], [23, 950.4, 35.5], [24, 950.4, 46.2],
  [25, 970, 58.9], [26, 989.4, 74.3], [27, 985.8, 92.6], [28, 980.4, 114.2], [29, 977.3, 141.5], [30, 974.3, 171.2], [31, 968.2, 199.6]]
// La que se abre detrás de la de luz hasta cubrirlo todo (en el 32 y el 33 no está); el túnel queda dentro de ella.
const TELON = [[34, 955.8, 422.9], [35, 949.8, 644.4], [36, 949.8, 899.7], [37, 949.8, 1076], [38, 949.8, 1181.2], [39, 949.8, 1248.2], [40, 949.8, 1300]]
// La flor de luz: radio de puntas por cuadro (32 a 35 por su contorno; desde el 36, por sus bordes con el centro fijo).
const LUZ = [[32, 265.5], [33, 265.5], [34, 369.9], [35, 369.9], [36, 382.1], [37, 395.1], [38, 401.9], [39, 409.4], [40, 415.9], [42, 425.7],
  [44, 433.9], [46, 438.3], [48, 444.1], [50, 448.8], [52, 452.5], [54, 455.4], [56, 457.4], [58, 457.9], [60, 457.4], [62, 454.8], [64, 450.3],
  [66, 442.9], [68, 432.4], [69, 425.4], [70, 418], [71, 409.3], [72, 399], [73, 388], [74, 375.4], [75, 361.5], [76, 346.3], [77, 329.4],
  [78, 311.1], [79, 291.2], [80, 270.6], [81, 250.1]]
// Su centro baja al aparecer y sube hasta quedarse (el del icono, que lo marca con medio píxel).
const CENTRO = [[32, 962.8], [33, 959.7], [34, 957.6], [35, 953], [36, 947.7], [37, 945.5], [38, 943.6], [39, 942.3], [40, 941.7], [FIN, 941.7]]
// El pico de luz de la primera de detrás (su borde desenfocado); su radio de puntas es el pico / 0,96 y la segunda,
// 1,765 veces la primera.
const PICOS = [[36, 495.2], [37, 535.3], [38, 566.3], [39, 580.9], [40, 585.9], [42, 600.8], [44, 609.4], [46, 617.1], [48, 625.6], [50, 632.6],
  [52, 636.8], [54, 639.7], [56, 647.2], [58, 651.8], [60, 650.2], [62, 646.4], [64, 643.9], [66, 634.8], [68, 626.9], [70, 617.7], [71, 610.5],
  [72, 601.1], [73, 591.4], [74, 581], [75, 567.3], [76, 548.5], [77, 529.5], [78, 503.7], [79, 475.4], [80, 440.5], [81, 407.5]]
// Su desenfoque cambia con el tiempo: el ancho a media altura de su borde, medido (eco_pico.py), relativo al del 60.
// Al final se afinan más de lo que dice ese ancho: lo mío salía 1,2 a 1,6 veces más ancho en el 81 (pico_imagen.py).
const NITIDEZ = { 36: 0.52, 38: 0.78, 40: 0.8, 44: 0.86, 50: 0.88, 60: 1, 64: 1, 70: 0.86, 74: 0.8, 78: 0.72, 81: 0.66 }
// Las de detrás se encienden: la cercana en cuatro cuadros; la lejana, más despacio (luz de las zonas de fuera,
// luz_zonas.py frente a lo mío).
const ENCIENDE = { 36: 0.5, 37: 0.6, 38: 0.72, 39: 0.85 }
const ENCIENDE_LEJOS = { 36: 0.05, 37: 0.2, 38: 0.33, 39: 0.55, 40: 0.72, 42: 0.88, 44: 0.93, 46: 0.97 }

const TINTA = '#0a0602'
const BLANCO = '#f6f1f0'
const CREMA = '#f1ede3'
// 87 px de letra: la aplicación pinta `letra × mín(alto, 1,2 × ancho)`, en 1080×1920 son 1296 px.
const LETRA = r4(87 / 1296)
const Y_FINAL = 0.486599
// Cada palabra sube desde y0 hasta Y_FINAL con su curva (ajustar-curva.py sobre la tinta medida cuadro a cuadro).
const PALABRAS = [
  { texto: 'Having', izquierda: 0.19204, desde: 1.5, llega: 19.81, y0: 0.521391, bezier: [0.1675, 0.9206, 0.6429, 0.8739] },
  { texto: 'an', izquierda: 0.46963, desde: 11.5, llega: 30.14, y0: 0.517927, bezier: [0.164, 0.205, 0.0734, 0.7971] },
  { texto: 'idea', izquierda: 0.65815, desde: 25.5, llega: 43.16, y0: 0.524146, bezier: [0.351, 1.1594, 1, 0.913] },
]

function palabra(R, p, color, hasta, extra = {}) {
  const en = r4(p.desde / 60)
  return R.capa({
    tipo: 'texto', nombre: `Having an idea: ${p.texto}${color === BLANCO ? ' en blanco' : ''}`, texto: p.texto, fuente: SANS, peso: 600,
    letra: LETRA, espaciado: 0.01, color, izquierda: p.izquierda, y: Y_FINAL, en, hasta,
    // Sin desenfoque de movimiento: en el original suben nítidas.
    claves: [{ en, y: p.y0, bezier: p.bezier }, { en: r4(p.llega / 60), y: Y_FINAL }], desenfoqueDeClaves: false, ...extra,
  })
}

/** Los ajustes de las flores de detrás: sin estrella ni halo, borde fino y la banda cálida de antes. */
const DETRAS = {
  Centro: { x: CX, y: CY }, 'Flores detrás': 0, 'Tamaño de la estrella': 0, 'Alcance del halo': 0, 'Brillo del borde hacia dentro': 0,
  'Grosor del borde': 0.032, 'Suavidad del borde': 0.028, 'Ángulo de la banda cálida': 108, 'Ancho de la banda cálida': 45, 'Ángulo del naranja': 108,
  // Su pared, un 12 % más apagada que la de la flor (el valle entre bordes salía más claro que en el original).
  'Pared (tono medio)': '#33416d', 'Pared (lado de la luz)': '#6f63ca',
}

export function escenas1y2(R) {
  const fin = cuadro(FIN + 0.5)
  R.capa({ tipo: 'forma', nombre: 'Having an idea: fondo crema', forma: 'rect', ancho: 0.62, alto: 1.1, x: 0.5, y: 0.5, color: CREMA, en: 0, hasta: cuadro(33.5) })
  R.capa({ tipo: 'forma', nombre: 'Flor de luz: fondo negro', forma: 'rect', ancho: 0.62, alto: 1.1, x: 0.5, y: 0.5, color: '#000000', en: cuadro(33.5), hasta: fin })

  // La flor negra que nace entre «an» e «idea».
  const plana = (y0) => ({ Estilo: 'Plana', 'Color plano': '#000000', Centro: { x: 656.4 / 1080, y: y0 / 1920 } })
  flor(R, 'Flor negra: crece', {
    en: cuadro(17.5), hasta: cuadro(31.5), controles: { ...plana(950.4), 'Radios en el tiempo': radios(NEGRA.map(([n, , r]) => [n, r]), 18) },
    claves: correr(NEGRA.map(([n, y]) => [n, y]), 950.4),
  })
  // Un halo lavanda liso alrededor de la flor de luz recién llegada (1,134 veces su radio).
  flor(R, 'Flor de luz: halo lavanda', {
    en: cuadro(31.5), hasta: cuadro(33.5), controles: { Estilo: 'Plana', 'Color plano': '#dad3db', Centro: { x: CX, y: CY }, 'Radios en el tiempo': radios([[32, 301], [33, 301]], 32) },
    claves: correr(CENTRO.slice(0, 2), 941.7),
  })

  // El túnel: dos flores detrás, más grandes, desenfocadas y apagadas, que se encienden al llegar.
  const y = Object.fromEntries(CENTRO)
  const detras = (base, enciende) => {
    const n = [...new Set([...CENTRO.map(([c]) => c), ...Object.keys(enciende).map(Number)])].filter((c) => c >= 36).sort((a, b) => a - b)
    const yEn = (c) => y[c] ?? (c > 40 ? 941.7 : y[c - 1])
    return correr(n.map((c) => [c, yEn(c), r4(base * (enciende[c] ?? 1))]), 941.7)
  }
  const conNitidez = (k, base) => PICOS.map(([n, p]) => [n, (p * k) / 0.96, NITIDEZ[n] === undefined ? undefined : r4(base * NITIDEZ[n])])
  flor(R, 'Flor de luz: detrás lejos', {
    en: cuadro(35.5), hasta: fin, controles: { ...DETRAS, 'Radios en el tiempo': radios(conNitidez(1.765, 0.06), 36), Desenfoque: 0.06 },
    claves: detras(0.45, ENCIENDE_LEJOS),
  })
  flor(R, 'Flor de luz: detrás', {
    en: cuadro(35.5), hasta: fin, controles: { ...DETRAS, 'Radios en el tiempo': radios(conNitidez(1, 0.064), 36), Desenfoque: 0.064 },
    claves: detras(0.85, ENCIENDE),
  })
  flor(R, 'Flor de luz: flor', {
    en: cuadro(31.5), hasta: fin, controles: { Centro: { x: CX, y: CY }, 'Flores detrás': 0, 'Radios en el tiempo': radios(LUZ, 32) },
    claves: correr(CENTRO, 941.7),
  })
  // El icono: la misma flor en pequeño, con el borde más marcado; sigue el centro de la flor negra y luego el de la de luz.
  const centroIcono = [[26, 989.8], [27, 986.2], [28, 980.9], [29, 978.1], [30, 975], [31, 969], ...CENTRO.slice(0, 2), [34, 956.7], [35, 952.1], ...CENTRO.slice(4)]
  flor(R, 'Flor de luz: icono', {
    en: cuadro(25.5), hasta: fin,
    controles: {
      Centro: { x: CX, y: CY }, 'Flores detrás': 0, 'Radios en el tiempo': radios([[26, 38.5], [35, 38.5], [36, 44.5], [FIN, 44.5]], 26),
      'Tamaño de la estrella': 0.27, 'Grosor del borde': 0.05, 'Suavidad del borde': 0.03, 'Borde (lado oscuro)': '#8a88d0',
    },
    claves: correr(centroIcono, 941.7),
  })

  // Tras el corte, el túnel está dentro de una flor negra que se abre: fuera de ella sigue el crema (un crema encima,
  // recortado al revés con la silueta de esa flor).
  R.capa({
    tipo: 'forma', nombre: 'Flor negra: crema por fuera', forma: 'rect', ancho: 0.62, alto: 1.1, x: 0.5, y: 0.5, color: CREMA, en: cuadro(33.5), hasta: cuadro(40.5),
    mascaraDeCapa: { capa: 'Flor negra: telón', invertir: true },
  })
  flor(R, 'Flor negra: telón', {
    en: cuadro(33.5), hasta: cuadro(40.5), controles: { ...plana(955.8), 'Radios en el tiempo': radios(TELON.map(([n, , r]) => [n, r]), 34) },
    claves: correr(TELON.map(([n, y]) => [n, y]), 955.8),
  })

  // Las palabras: negras sobre el crema y blancas donde las tapa una flor (recortadas con su silueta).
  for (const p of PALABRAS) palabra(R, p, TINTA, cuadro(40.5))
  for (const p of PALABRAS) palabra(R, p, BLANCO, fin, { mascaraDeCapa: { capa: 'Having an idea: lo que se vuelve blanco' } })
  // La silueta que vuelve blancas las letras: la flor negra, la de luz en el 32 y el 33, el telón y, desde el 41, todo.
  const silueta = [...NEGRA, [32, 962.8, 265.5], [33, 959.7, 265.5], ...TELON, [41, 949.8, 3000]]
  flor(R, 'Having an idea: lo que se vuelve blanco', {
    en: 0, hasta: fin, controles: { ...plana(950.4), 'Radios en el tiempo': radios([[17, 0], ...silueta.map(([n, , r]) => [n, r])], 0.5) },
    claves: correr([[17, 950.4], ...silueta.map(([n, y]) => [n, y])], 950.4),
  })
  return FIN
}
