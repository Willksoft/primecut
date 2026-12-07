/**
 * Escena 5 de «Que el trabajo fluya» (15,167 → 17,8): el fondo pasa a franjas de cristal acanalado (cada franja da la
 * vuelta a lo de detrás y lo encoge) y llega por la derecha una línea blanca: «3», tres cuadros con su icono que saltan
 * uno tras otro y «emerging trends identified», que se escribe letra a letra mientras la línea frena hacia la izquierda.
 * Justo antes de 16,5 la línea da un tirón a la izquierda y un corte la deja más pequeña (0,609) con las estrías más
 * finas; al final se desenfoca y se apaga detrás de las tarjetas de la escena 6.
 *
 * El fondo son luces quietas debajo de una capa de ajuste con el efecto «Cristal acanalado»: lo de detrás se ve a través
 * de la lente, como en el video. Sus colores salen de ajustar la rejilla de luces con esa misma lente (fondo5.json). La
 * línea se mide cuadro a cuadro a 60 por segundo por el borde izquierdo del «3» (en píxeles de 1280×720).
 */
import { readFileSync } from 'node:fs'
import { QUIETA } from '../ui.mjs'
import { X, Y, A, F, r4, letras } from './comun.mjs'
import { T4 } from './escena4.mjs'

/** El corte: desde aquí la línea es más pequeña y las estrías más finas. */
export const CORTE5 = 16.5
/** Hasta cuándo se ve la línea (desenfocada, detrás de las tarjetas de la escena 6). */
export const T5 = 17.8
const recta = (claves) => ({ curva: 'constante', claves })
/** El segundo de un cuadro de 60. */
const cuadro = (n) => r4(n / 60)

const FONDO = JSON.parse(readFileSync(new URL('./fondo5.json', import.meta.url), 'utf8'))

/**
 * Los colores de la base (0) o de una luz (1 a 36) en el tiempo, con `sufijo` de opacidad: los del primer ajuste
 * valen desde el principio, y en el corte se salta a los del segundo.
 */
function colores(i, sufijo) {
  const antes = FONDO.antes.map(([t, lista]) => [t, lista[i] + sufijo])
  const despues = FONDO.despues.map(([t, lista]) => [t, lista[i] + sufijo])
  return [...antes, [r4(CORTE5 - 0.004), antes.at(-1)[1]], [CORTE5, despues[0][1]], ...despues]
}

/**
 * El fondo acanalado: una base, 36 luces redondas que no se mueven (cambian de color) y encima el cristal. Va debajo de
 * todo lo de la escena; `hasta` lo alarga para la escena 6, que pasa sobre el mismo fondo.
 */
export function fondo5(R, hasta = T5) {
  R.capa({ tipo: 'forma', nombre: 'Fondo acanalado: base', forma: 'rect', x: 0.5, y: 0.5, ancho: 1.96, alto: 1.1, en: T4, hasta, color: FONDO.antes[0][1][0], colorClaves: { color: colores(0, '') }, curva: 'constante' })
  const lado = A(2 * FONDO.radio)
  FONDO.sitios.forEach(([x, y], k) => {
    const [centro, borde] = [colores(k + 1, 'ff'), colores(k + 1, '00')]
    R.capa({
      tipo: 'forma', nombre: `Fondo acanalado: luz ${k + 1}`, forma: 'rect', x: X(x), y: Y(y), ancho: lado, alto: lado, relleno: 'radial',
      color: centro[0][1], color2: borde[0][1], en: T4, hasta, colorClaves: { color: centro, color2: borde }, curva: 'constante',
    })
  })
  // El cristal: lo de debajo se ve a través de sus franjas. Tras el corte, más estrías y lo de detrás menos apretado.
  R.capa({ tipo: 'ajuste', nombre: 'Fondo acanalado: cristal', en: T4, hasta: CORTE5, efectos: [{ efecto: 'a-fluted', fuerza: 1 }] })
  R.capa({ tipo: 'ajuste', nombre: 'Fondo acanalado: cristal fino', en: CORTE5, hasta, efectos: [{ efecto: 'a-fluted', fuerza: 1, ajustes: { flutes: 1.6444, flutep: 1.6086, sy: 0.4241 } }] })
  // El filo de cada franja: sus últimos píxeles se oscurecen un poco (un 7 %) y el paso a la siguiente se suaviza en
  // unos tres píxeles, como en el video.
  const filo = (nombre, bordes, alto, en, fin) =>
    bordes.forEach((b, k) =>
      R.capa({ tipo: 'forma', nombre: `Fondo acanalado: ${nombre} ${k + 1}`, forma: 'rect', x: 0.5, y: Y(b - alto / 2), ancho: 1.8, alto: A(alto), relleno: 'degradado', angulo: 90, color: '#1a0f3a00', color2: '#1a0f3a13', en, hasta: fin }),
    )
  filo('sombra', [99.7, 271.54, 443.38, 615.22], 12, T4, CORTE5)
  filo('sombra fina', [97.5, 202, 306.5, 411, 515.4, 619.9], 7.3, CORTE5, hasta)
  R.capa({ tipo: 'ajuste', nombre: 'Fondo acanalado: filo suave', en: T4, hasta, propiedades: { desenfoque: 0.0017 } })
  // Con las tarjetas de la escena 6 el fondo se desenfoca (hasta unos 32 píxeles a 720), medido cuadro a cuadro.
  const borroso = FONDO.desenfoque.filter(([t]) => t < hasta)
  if (hasta > T5 && borroso.length)
    R.capa({ tipo: 'ajuste', nombre: 'Fondo acanalado: desenfoque', en: borroso[0][0], hasta, propiedades: { desenfoque: borroso[0][1] }, propiedadClaves: { desenfoque: borroso } })
}

/** Dónde está el borde izquierdo del «3» en el mundo de la escena (el del cuadro 952): las demás partes, a su lado. */
const ORIGEN = 299
/** [cuadro, borde izquierdo del «3»]: escala 1 hasta el corte (con el tirón final) y 0,609 después. */
const BORDE = [
  [911, 604], [912, 590], [913, 577], [914, 564], [915, 552], [916, 540], [917, 528], [918, 517], [919, 506], [920, 495], [921, 485], [922, 475], [923, 466],
  [924, 457], [925, 449], [926, 441], [927, 433], [928, 425], [929, 418], [930, 411], [931, 404], [932, 398], [933, 391], [934, 385], [935, 379], [936, 374],
  [937, 368], [938, 362], [939, 357], [940, 352], [941, 347], [942, 342], [943, 337], [944, 333], [945, 328], [946, 324], [947, 320], [948, 315], [949, 311],
  [950, 307], [951, 303], [952, 299], [953, 296], [954, 292], [955, 288], [956, 285], [957, 281], [958, 278], [959, 274], [960, 271], [961, 268], [962, 265],
  [963, 262], [964, 259], [965, 256], [966, 253], [967, 250], [968, 248], [969, 245], [970, 242], [971, 240], [972, 237], [973, 235], [974, 232], [975, 230],
  [976, 227], [977, 224], [978, 220], [979, 216], [980, 211], [981, 206], [982, 200], [983, 193], [984, 186], [985, 177], [986, 167], [987, 156], [988, 141], [989, 121],
  [990, 262], [991, 253], [992, 248], [993, 245], [994, 242], [995, 240], [996, 238], [997, 236], [998, 234], [1000, 230], [1002, 228], [1004, 225], [1006, 223],
  [1008, 221], [1010, 219], [1012, 217], [1014, 216], [1016, 214], [1018, 213], [1020, 212], [1022, 211], [1024, 210], [1026, 209], [1028, 208], [1032, 207],
  [1036, 206], [1040, 205], [1050, 202], [1068, 197],
]
const PEQUENA = 0.609
/** [cuadro, arrastre horizontal en píxeles a 720] durante el tirón, medido contra un cuadro nítido de la misma escala. */
const TIRON = [[985, 0], [986, 5], [987, 5], [988, 7], [989, 9], [990, 9], [991, 7], [992, 7], [993, 3], [994, 0]]

/** Lo que tarda un cuadro en crecer y resbalar hasta su sitio, por cuadros desde que aparece: [cuadros, píxeles de más a la derecha, escala]. */
const SALTO = [[0, 62, 0.39], [1, 48, 0.565], [2, 40, 0.674], [3, 32, 0.77], [4, 25, 0.837], [5, 21, 0.88], [6, 17, 0.913], [7, 14.5, 0.946], [8, 11.5, 0.967], [9, 9.5, 0.989], [10, 8, 1], [13, 4], [17, 1], [19, 0]]
/**
 * Los tres cuadros, en orden de izquierda a derecha: aparece primero la hoja, luego la persona y al final el carrito.
 * Los iconos van más gruesos que los del catálogo (trazo de 4,8 píxeles). La hoja no es la del catálogo: se dibuja.
 */
const CUADROS = [
  { parte: 'carrito', icono: 'icon-shopping-cart', color: '#6e03c4', x: 412, aparece: 917, lado: 42, grosor: 4.8 },
  { parte: 'persona', icono: 'icon-user-round', color: '#236d9c', x: 516.5, aparece: 914, lado: 41, grosor: 4.8 },
  { parte: 'hoja', color: '#279f3c', x: 621.5, aparece: 911 },
]
/**
 * La hoja, medida a 1080: una lente (dos arcos de círculo; contorno de 5,3 píxeles a 720) inclinada 45° hacia arriba a la
 * derecha, y un nervio recto de puntas redondas que sale de la punta de abajo y pasa un poco del centro. `dx` y `dy`: su
 * centro respecto al del cuadro.
 */
const LENTE = { dx: 0.4, dy: -0.8, largo: 40.7, ancho: 18.3, grosor: 5.3 }
const NERVIO = { dx: -5, dy: 4.6, largo: 25.3, grosor: 5.3 }
/**
 * La lente en su caja (de -0,5 a 0,5): las dos puntas y lo más alto y lo más bajo, unidos por cuartos de un arco de
 * círculo de 97° (cada tramo, 48,5°). Una figura libre necesita al menos tres puntos para cerrarse.
 */
const PUNTOS_LENTE = [[-0.5, 0], [0, -0.5], [0.5, 0], [0, 0.5]]
const ARCOS = [[0.1267, 0.3176, 0.1267, -0.3176], [-0.1911, 0, 0.1911, 0], [-0.1267, -0.3176, -0.1267, 0.3176], [0.1911, 0, -0.1911, 0]]

const FRASE = 'emerging trends identified'
/** El cuadro en el que aparece cada letra (sin contar espacios): «emerging» de golpe, «trends» más despacio, una pausa e «identified», que frena al final. */
const LETRA_EN = [936, 937, 937.5, 938, 939, 940, 941, 942, 944, 946, 948, 950, 952, 955, 977, 984, 988, 989, 990, 992, 993, 996, 1002, 1014]

/**
 * Al irse, la línea no se apaga: se desenfoca en 13 cuadros, se va un poco a la derecha, encoge y se queda borrosa
 * detrás de las tarjetas de la escena 6. Medido cuadro a cuadro contra el original, con nuestro fondo sin la línea y
 * sin mirar donde hay tarjetas: [cuadro, centro del cuadro del medio (x, y), escala respecto a la de n1038, opacidad,
 * desenfoque en píxeles a 720]. Desde n1086 casi no se ve entre las tarjetas: se deja ir despacio hasta lo medido en n1184.
 */
const LEJOS = [
  [1039, 337.7, 360, 1, 1, 0], [1040, 336.6, 360.1, 1, 0.98, 2.1], [1042, 336, 360.1, 1, 0.98, 3.5], [1044, 335.5, 360.1, 1, 0.98, 4.9],
  [1046, 335.2, 360.2, 1, 0.98, 6.5], [1048, 335.2, 360.2, 1, 0.98, 8], [1050, 335.6, 360.2, 0.998, 0.98, 9.8], [1052, 336.5, 360.1, 0.994, 0.98, 11.3],
  [1054, 338.4, 360.1, 0.988, 0.975, 11.25], [1056, 341.3, 360.1, 0.979, 0.965, 11.2], [1058, 345.2, 360.2, 0.973, 0.95, 11.2], [1060, 350.3, 360.4, 0.965, 0.935, 11.2],
  [1062, 354.8, 360.6, 0.946, 0.935, 11.2], [1064, 358.7, 360.8, 0.922, 0.945, 11.2], [1066, 361.1, 361.2, 0.901, 0.955, 11.2], [1068, 363.1, 361.3, 0.879, 0.96, 11.2],
  [1070, 364.9, 361.5, 0.86, 0.96, 11.2], [1072, 366.4, 361.8, 0.842, 0.955, 11.1], [1074, 367.4, 361.9, 0.822, 0.94, 10.9], [1076, 367.8, 362, 0.8, 0.925, 10.7],
  [1078, 367.6, 362, 0.776, 0.91, 10.6], [1080, 367.2, 362, 0.756, 0.9, 10.5], [1090, 368.5, 361.6, 0.74, 0.9, 10.5], [1184, 385, 360, 0.75, 0.9, 10.5],
]
/** El cuadro del medio (el de la persona) en el mundo de la escena: en n1038 queda a 0,609 × 217,5 px a la derecha del borde del «3». */
const MEDIO = 516.5

/** `fondoHasta`: hasta cuándo siguen el fondo acanalado y la línea (la escena 6 pasa por encima de los dos). */
export function escena5(R, ui, fondoHasta = T5) {
  fondo5(R, fondoHasta)

  const lejos = LEJOS.filter(([n]) => cuadro(n) <= fondoHasta)
  const mov = [
    ...BORDE.filter(([n]) => n < lejos[0][0]).map(([n, x]) => [cuadro(n), { dx: X(x - ORIGEN) }, 'lineal']),
    [cuadro(989), { escala: 1 }, 'lineal'],
    [cuadro(990), { escala: PEQUENA }],
    ...lejos.map(([n, cx, cy, s, opacidad]) => [cuadro(n), { dx: X(cx - s * PEQUENA * (MEDIO - ORIGEN) - ORIGEN), dy: Y(cy - 360), escala: r4(PEQUENA * s), opacidad }, 'lineal']),
  ]
  const linea = ui.grupo('Tendencias', { en: r4(cuadro(911) - 0.004), hasta: fondoHasta, cam: QUIETA, ancla: [X(ORIGEN), Y(360)], mov })
  // El desenfoque de una capa se aplica antes de su escala: para tantos píxeles en pantalla, se divide por la escala.
  const desenfoque = lejos.map(([n, , , s, , sigma]) => [cuadro(n), r4(sigma / (720 * PEQUENA * s))])
  const sale = { propiedadClaves: { desenfoque } }
  // El «3» y el texto comparten la línea de base (386 píxeles).
  linea.texto('3', '3', { x: X(ORIGEN + 18), y: Y(367.75), letra: A(73), color: '#ffffff', fuente: F, peso: 500, en: r4(cuadro(912) - 0.004), ...sale })

  for (const { parte, icono, color, x, aparece, lado, grosor } of CUADROS) {
    const en = r4(cuadro(aparece) - 0.004)
    // Cada parte crece sobre el centro de su cuadro: lo que está apartado de él (ox, oy) se le acerca al encoger.
    const propio = (ox = 0, oy = 0) =>
      SALTO.map(([k, dx, escala = 1]) => [cuadro(aparece + k), { dx: X(dx - (1 - escala) * ox), dy: Y(-(1 - escala) * oy), escala }, 'lineal'])
    linea.forma(parte, { x: X(x), y: Y(360), ancho: A(91), alto: A(91), esquinas: 0.35, color: '#ffffff', en, propio: propio(), ...sale })
    if (icono) {
      linea.icono(`${parte} icono`, icono, { x: X(x), y: Y(360), lado: A(lado), grosor: A(grosor), color, en, propio: propio(), ...sale })
      continue
    }
    linea.forma(`${parte}: contorno`, {
      forma: 'free', puntos: PUNTOS_LENTE, tiradores: ARCOS, cerrada: true, vacia: true, grosor: A(LENTE.grosor),
      x: X(x + LENTE.dx), y: Y(360 + LENTE.dy), ancho: A(LENTE.largo), alto: A(LENTE.ancho), giro: -45, color, en, propio: propio(LENTE.dx, LENTE.dy), ...sale,
    })
    linea.forma(`${parte}: nervio`, {
      x: X(x + NERVIO.dx), y: Y(360 + NERVIO.dy), ancho: A(NERVIO.largo), alto: A(NERVIO.grosor), esquinas: 1, giro: -45, color, en, propio: propio(NERVIO.dx, NERVIO.dy), ...sale,
    })
  }

  // El texto se escribe con un selector que corre por las letras: cada una pasa de escondida a entera entre el cuadro de
  // antes y el suyo.
  const cuantas = letras(FRASE)
  const enTexto = (c) => r4(c / cuantas)
  const desde = r4(cuadro(911))
  const escribe = [[desde, -1], ...LETRA_EN.flatMap((n, k) => [[r4(n / 60 - 0.005), k + 0.1], [r4(n / 60), k + 0.9]])]
  linea.texto('texto', FRASE, {
    izquierda: X(ORIGEN + 396), y: Y(368), letra: A(71.7), color: '#ffffff', fuente: F, peso: 500, en: desde,
    animadores: [{ nombre: 'Se escribe', por: 'letra', forma: 'rampa', opacidad: 0, inicio: enTexto(-0.3), fin: enTexto(0.3) }],
    animar: { recorrido1: recta(escribe.map(([t, c]) => [t, enTexto(c)])) },
    ...sale,
  })

  // El tirón (n985 a n994): la línea corre a la izquierda y salta a pequeña, y solo ahí va arrastrada en horizontal
  // (medido: de 5 a 9 píxeles a 720). Los cuadros que entran antes van nítidos: no es desenfoque de movimiento.
  // «Movido de lado» arrastra 0,12 del alto (86,4 píxeles a 720) con fuerza 1; el fondo, liso a lo ancho, ni se nota.
  R.capa({
    tipo: 'ajuste', nombre: 'Tendencias: arrastre del tirón', en: cuadro(984.5), hasta: cuadro(994.5),
    efectos: [{ efecto: 'a-moved', fuerza: 0 }],
    animar: { 'fuerza:a-moved': TIRON.map(([n, px]) => [cuadro(n), r4(px / 86.4)]) },
  })

  // La entrada, medida cuadro a cuadro: sobre el final de la escena 4 aparece una rejilla de 7 × 4 baldosas que se
  // velan todas a la vez (n906 a n909); tras el corte, cada baldosa sin ordenar va borrosa, aclarada y con su costura,
  // y se ordenan de izquierda a derecha, con algo de azar, hasta n921. Encima de todo, también de la línea.
  const entrada = cuadro(905)
  R.capa({
    tipo: 'ajuste', nombre: 'Fondo acanalado: entrada en baldosas', en: entrada, hasta: cuadro(923),
    claves: [{ en: cuadro(905.3), opacidad: 0 }, { en: cuadro(909), opacidad: 1 }], curva: 'constante',
    efectos: [{ efecto: 'a-tilesort', fuerza: 1 }],
    animar: { 'fuerza:a-tilesort': [[entrada, 1], [cuadro(909), 0.93], [cuadro(921.5), 0]] },
  })
  return T5
}
