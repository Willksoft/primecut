/**
 * Escena 3 de «Que el trabajo fluya» (5,8 → 10,967): el cuadro del pedido. Llega girado en 3D muy cerca de la cámara,
 * se asienta, se rellena de un barrido blanco y en él se escribe «Now monday.com gives your team» (cada letra entra
 * rosa, pasa a violeta y se oscurece) con sus cuatro etiquetas debajo; la cámara, muy cerca, sigue el texto y se aleja
 * de golpe. Luego el cuadro se convierte en la tarjeta «Assigning agents», salen las tres tarjetas de agentes y la
 * cámara se mete en «Goal Tracker» (agentes.mjs).
 *
 * Mundo = la pantalla en el segundo 8 (1280×720). Las capas se añaden en un orden pensado para las pistas: lo que vive
 * más (el fondo) primero, la tarjeta de detrás antes que la de asignar, y las tarjetas que llegan cuando el texto ya se
 * fue, en las pistas que este dejó libres.
 */
import { camara, QUIETA } from '../ui.mjs'
import { X, Y, A, F, r4, aparece, escribeHasta, letras, suaviza, trayectoria, enElTiempo, cuadros } from './comun.mjs'
import { asignando, meetingSummarizer, riskAnalyzer, goalTracker } from './agentes.mjs'
import { fondo4, CORTE } from './escena4.mjs'

export const T3 = 10.967
const recta = (claves) => ({ curva: 'constante', claves })

/**
 * Los fondos: un color con luces redondas (de su color en el centro a transparente en el borde), ajustados a cuadros
 * del original con ajusta_fondo (error de 1 a 2 tonos por canal). Con la cámara pegada al cuadro (de 6,0 a 7,225) el
 * fondo es un lavanda claro y parejo; al alejarse, violeta con la luz clara arriba a la derecha, rosa abajo y violeta
 * oscura abajo a la izquierda. El de paso (5,8) es el que deja la escena anterior al irse: en dos décimas pasa al de cerca.
 */
const luz = (x, y, d, color, alfa = 'ff') => ({ forma: 'rect', x, y, ancho: d, alto: d, relleno: 'radial', color: `${color}${alfa}`, color2: `${color}00` })
const base = (color) => ({ forma: 'rect', x: 0.5, y: 0.5, ancho: 1.96, alto: 1.1, color })
const FONDO_PASO = [
  ['base', base('#beb8ed')],
  ['luz blanca', luz(0.7539, -0.0703, 1.7263, '#f2fafa', 'f1')],
  ['luz rosa', luz(0.3757, 1.4622, 2.0616, '#ff93bd')],
  ['luz violeta', luz(0.1069, 0.0573, 2.7376, '#5750d6', 'a1')],
  ['luz lavanda', luz(0.2744, 0.556, 1.6829, '#c0b3e8', 'd4')],
]
const FONDO_CERCA = [
  ['base', base('#c2bcee')],
  ['luz blanca', luz(0.9099, -0.0951, 1.8859, '#e5ecf8', 'f5')],
  ['luz rosa', luz(0.2549, 1.4805, 2.2602, '#be78c4', 'ad')],
  ['luz violeta', luz(-0.0776, -0.3411, 2.8255, '#8e83e2', 'c6')],
  ['luz lavanda', luz(0.4304, 0.5339, 1.1816, '#aea5e8', 'db')],
]
/** Cuándo la cámara deja de estar pegada al cuadro (y cambia el fondo). */
const LEJOS = 7.225
const FONDO = [
  ['base', { forma: 'rect', x: 0.5, y: 0.5, ancho: 1.96, alto: 1.1, color: '#9b94e8' }],
  ['luz clara', luz(0.8148, 0.3208, 1.5333, '#d4d9f3')],
  ['luz rosa', luz(0.5906, 1.1611, 1.4, '#efb6d9', 'fa')],
  ['luz violeta', luz(0.1016, 1.2389, 1.4278, '#6b5fde')],
  ['luz blanca', luz(0.7883, -0.0333, 1.2472, '#ecf1f8')],
]

/**
 * La cámara: muy cerca (zoom 2,133) sigue lo que se escribe y en 7,225 se aleja de golpe a la vista entera, que sigue
 * deslizándose un poco hasta pararse en 8,3.
 */
const cerca = suaviza([[6.4, 0.3588], [6.5, 0.3602], [6.6, 0.3636], [6.7, 0.366], [6.8, 0.37], [6.9, 0.3753], [7.0, 0.381], [7.1, 0.388], [7.2, 0.3985], [7.224, 0.401]])
const lejos = suaviza([[7.225, 0.458], [7.2333, 0.4594], [7.3, 0.473], [7.4, 0.4805], [7.5, 0.4867], [7.6, 0.4906], [7.7, 0.4938], [7.8, 0.4964], [7.9, 0.4982], [8.0, 0.5], [8.1, 0.5012], [8.2, 0.5023], [8.3, 0.5028]])

/**
 * La frase que se escribe y el cuadro (de 60) en que aparece cada carácter, espacios incluidos (el cursor de texto
 * también salta con ellos), medido cuadro a cuadro. Cada letra sale entera de un cuadro al siguiente.
 */
const FRASE = 'Now monday.com gives your team'
const CUADRO_EN = [373, 378, 382, 385, 388, 390, 392, 394, 396, 398, 400, 402, 404, 407, 409, 412, 415, 418, 421, 424, 428, 432, 436, 441, 446, 452, 458, 464, 471, 478]
/** El segundo de cada carácter: un poco antes de su cuadro, para que en él ya se vea entero. */
const LETRA_EN = CUADRO_EN.map((n) => r4(n / 60 - 0.003))
/**
 * El color de las letras: lo recorren dos frentes, el de violeta a oscuro y, por delante, el de rosa a violeta. Los dos
 * salen de la N, adelantan a lo que se escribe (por eso «.com» y «gives» ya nacen violetas), frenan y se quedan quietos
 * en «your team», que acaba en degradado de oscuro a rosa. Ajustados a la fase medida de cada letra cuadro a cuadro
 * (de 6,2 a 7,25, con la cámara cerca; error medio de 0,05 entre rosa = 0 y oscura = 2): [segundo, centro del frente
 * oscuro, su ancho, centro del rosa, su ancho], en letras (la N va de 0 a 1).
 */
const FRENTES = [
  [6.2, -2.38, 3.5, 0, 3.12], [6.25, -2.28, 3.5, 0, 3.78], [6.3, -2.19, 3.5, 0, 4.44], [6.35, -2.12, 3.5, 0.12, 4.75], [6.4, -2.03, 3.5, 0.62, 4.53],
  [6.45, -1.78, 3.44, 1.58, 4.19], [6.5, -1.16, 3.28, 2.1, 3.94], [6.55, -0.02, 3.06, 2.84, 3.97], [6.6, 1.71, 2.75, 4.52, 4.5], [6.65, 3.57, 2.5, 7.07, 5.28],
  [6.7, 5.93, 3.25, 10.38, 5.19], [6.75, 8.91, 4.12, 13.06, 4.62], [6.8, 11.02, 3.94, 14.88, 4.09], [6.85, 12.34, 3.28, 16.12, 3.72], [6.9, 13.21, 3.06, 17, 3.53],
  [6.95, 13.72, 3.72, 17.66, 3.5], [7.0, 14.65, 4.62, 18.24, 3.5], [7.05, 15.39, 5.12, 18.75, 3.5], [7.1, 16.12, 4.84, 19.29, 3.5], [7.15, 16.71, 4.62, 19.86, 3.5],
  [7.2, 16.92, 4.59, 20.43, 3.5], [7.25, 16.94, 4.56, 21, 3.5],
  // Con la cámara lejos las letras son pequeñas y la medida se tiñe; esto se ajustó comparando con el mismo instrumento.
  [7.35, 17.35, 4.7, 21.4, 3.9], [7.5, 17.85, 4.9, 22, 4.6], [7.7, 18.35, 5, 22.6, 5.4], [7.9, 18.65, 5, 23, 5.9], [8.1, 18.8, 5, 23.2, 6], [8.62, 18.85, 5, 23.3, 6],
]
/**
 * Al irse, las letras se apagan de izquierda a derecha (deprisa al principio) mientras el texto resbala a la derecha:
 * [segundo, frente en letras] y [segundo, píxeles a la derecha], medidos cuadro a cuadro.
 */
const SE_APAGA = [[8.417, -0.3], [8.433, 3], [8.45, 8.4], [8.467, 13], [8.483, 17.4], [8.5, 19], [8.517, 20.4], [8.533, 22], [8.55, 23.4], [8.567, 24], [8.583, 24.4], [8.6, 25], [8.617, 26.2]]
const RESBALA = [[8.4, 0], [8.417, 1.3], [8.433, 4], [8.45, 10], [8.467, 19.3], [8.483, 28], [8.5, 35.3], [8.517, 40.7], [8.533, 44.7], [8.55, 47.3], [8.567, 50], [8.583, 51.3], [8.6, 52.7], [8.62, 53.5]]
/**
 * Las etiquetas: [nombre, centro x, ancho, fondo, tinta, icono, centro del icono, borde izquierdo del texto, aparece,
 * se va desde, hasta]. Medido cuadro a cuadro: el fondo y el icono se funden en línea recta en 0,1 s y, en cuanto
 * están, el nombre en otras 0,09 s (resbalando un poco a la derecha).
 */
const ETIQUETAS = [
  ['Plan', 399, 61.6, '#ede1fd', '#6526ad', 'icon-sparkle', 381.8, 393, 6.07, 8.3, 8.4],
  ['Research', 484.2, 93.8, '#e0edfe', '#2f6690', 'icon-search', 451.1, 461.9, 6.285, 8.38, 8.47],
  ['Build', 571.4, 65.6, '#fae9d8', '#8f4121', 'icon-wrench', 551.3, 563.2, 6.5, 8.45, 8.55],
  ['Report', 648.9, 76.2, '#d9f6e5', '#287c50', 'icon-chart-no-axes-column', 624.6, 634.2, 6.71, 8.53, 8.62],
]
/** Un fundido de entrada en línea recta. */
const funde = (en, dura) => ({ en, entrada: 'fade|all|forward', tiempoAnim: dura, ajustes: { entrada: { curva: 'linear' } } })

/** La punta del cursor [segundo, x, y] en la pantalla: antes del corte de 10,4 y después. */
const CURSOR = [
  [5.55, 948, 608], [5.6, 885, 525], [5.65, 830, 476], [5.7, 785, 452], [5.75, 750, 438], [5.8, 723, 431], [5.9, 680, 417], [6.0, 653, 409],
  [6.1, 637, 405], [6.2, 632, 409], [6.3, 628, 418], [6.4, 625, 428], [6.5, 624, 439], [6.6, 626, 453], [6.7, 632, 467], [6.8, 645, 481],
  [6.9, 664, 492], [7.0, 690, 501], [7.1, 723, 507], [7.2, 765, 511], [7.3, 814, 509], [7.4, 863, 507], [7.5, 899, 505], [7.6, 924, 502],
  [7.7, 941, 501], [7.8, 953, 499], [7.9, 961, 498], [8.0, 967, 498], [8.1, 970, 497], [8.2, 972, 497], [8.3, 973, 496], [8.6, 973, 497],
  [8.667, 952, 488], [8.733, 943, 485], [8.8, 937, 483], [8.867, 932, 482], [8.933, 927, 480], [9.0, 923, 479], [9.067, 919, 479],
  [9.133, 915, 479], [9.2, 911, 479], [9.267, 907, 480], [9.333, 902, 481], [9.4, 897, 482], [9.467, 890, 484], [9.533, 882, 486],
  [9.6, 876, 493], [9.667, 869, 500], [9.733, 862, 510], [9.8, 854, 521], [9.867, 846, 531], [9.933, 835, 541], [10.0, 823, 552],
  [10.067, 806, 568], [10.133, 782, 590], [10.2, 738, 620], [10.267, 652, 662], [10.333, 558, 670], [10.383, 566, 648],
]
const CURSOR_TRAS = [[10.4, 675, 600], [10.467, 688, 565], [10.533, 676, 539], [10.6, 664, 510], [10.667, 658, 485], [10.733, 652, 471], [10.8, 645, 458], [10.867, 640, 446]]

export function escena3(R, ui, T2) {
  // El fondo llega antes del corte: copias que se funden encima de la escena anterior (la de paso, que acaba de llegar
  // en T2, y encima la de cerca, de T2 a 6,0) y los de verdad desde 6,0, debajo de todo lo de esta escena (hasta 6,0
  // aquí solo está el cursor). El de lejos, desde que la cámara se aleja.
  const veloPaso = [[5.5, 0], [5.6, 0.04], [5.667, 0.14], [5.7, 0.27], [5.733, 0.49], [5.767, 0.75], [T2, 1]]
  for (const [parte, spec] of FONDO_PASO)
    R.capa({ tipo: 'forma', nombre: `Paso a los agentes: ${parte}`, ...spec, en: 5.5, hasta: 6.0, claves: veloPaso.map(([en, opacidad]) => ({ en, opacidad })), curva: 'constante', desenfoqueDeClaves: false })
  const veloCerca = [[T2, 0], [5.833, 0.33], [5.867, 0.5], [5.9, 0.7], [5.933, 0.85], [5.967, 0.95], [6.0, 1]]
  for (const [parte, spec] of FONDO_CERCA)
    R.capa({ tipo: 'forma', nombre: `Paso a los agentes: cerca, ${parte}`, ...spec, en: T2, hasta: 6.0, claves: veloCerca.map(([en, opacidad]) => ({ en, opacidad })), curva: 'constante', desenfoqueDeClaves: false })
  for (const [parte, spec] of FONDO_CERCA) R.capa({ tipo: 'forma', nombre: `Fondo de cerca: ${parte}`, ...spec, en: 6.0, hasta: LEJOS })
  for (const [parte, spec] of FONDO) R.capa({ tipo: 'forma', nombre: `Fondo de los agentes: ${parte}`, ...spec, en: LEJOS, hasta: CORTE })
  // Desde el corte de 10,4 el fondo ya es el de la escena 4 (que se mueve despacio).
  fondo4(R)

  const cam3 = camara([
    [T2, 0.3588, 0.5045, 2.133, 'lineal'],
    ...cerca.map(([t, cx]) => [t, cx, 0.5045, 2.133, 'lineal']),
    ...lejos.map(([t, cx]) => [t, cx, 0.5, 1, 'lineal']),
  ])

  // La tarjeta de detrás de la de asignar va antes que ella.
  meetingSummarizer(ui)

  // ── El cuadro del pedido: el marco llega girado en 3D y muy cerca, y en 6,06 cae plano casi en su sitio; lo de
  // dentro va plano desde el principio y resbala a su sitio por su cuenta (el texto más que las etiquetas). ──
  const CAJA = [634.5, 355]
  // Ajustado con la perspectiva de la aplicación a los bordes del marco medidos cuadro a cuadro (ajusta3d y asiento):
  // en el aire gira de 25 a 29,5 grados, un poco más cerca (−0,35) y más alto; al posarse (6,06) le queda un giro de 5
  // grados que se va hasta 6,75 y resbala 16 píxeles a su sitio.
  const DX_MARCO = enElTiempo([[6.06, 16], [6.1, 12.5], [6.15, 9], [6.2, 8.5], [6.3, 8], [6.367, 5.5], [6.433, 3], [6.5, 1.8], [6.6, 1.2], [6.7, 0]])
  const marco = ui.grupo('Cuadro del pedido', {
    en: 6.0, hasta: 8.43, cam: cam3, ancla: [X(CAJA[0]), Y(CAJA[1])],
    mov: [
      ...[[6.0, -25.3], [6.017, -27.2], [6.033, -28.6], [6.05, -29.5], [6.06, -5], [6.15, -5], [6.3, -2.5], [6.6, -1.5], [6.75, 0]].map(([t, v]) => [t, { giro3D: v }, 'lineal']),
      [6.0, { profundidad: -0.35 }, 'lineal'], [6.05, { profundidad: -0.35 }, 'lineal'], [6.06, { profundidad: 0 }],
      [6.0, { dy: Y(3.6) }, 'lineal'], [6.05, { dy: Y(3.6) }, 'lineal'], [6.06, { dy: Y(-0.3) }, 'lineal'], [6.7, { dy: 0 }],
      ...[[6.0, -10.6], [6.017, -14.4], [6.033, -18], [6.05, -21.2]].map(([t, v]) => [t, { dx: X(v) }, 'lineal']),
      ...cuadros(6.06, 6.7, 1 / 30).map((t) => [t, { dx: X(r4(DX_MARCO(t))) }, 'lineal']),
    ],
  })
  /** Lo medido en el mundo, en el sitio del marco (que aún resbala): se le quita lo que se ha movido. */
  const enElMarco = (t, x) => (t >= 6.06 ? x - DX_MARCO(t) : x)
  const resbala = (puntos) => ({ en: 6.0, hasta: 8.64, cam: cam3, ancla: [X(CAJA[0]), Y(CAJA[1])], mov: trayectoria(suaviza(puntos.map(([t, v]) => [t, CAJA[0] + v, CAJA[1]])), CAJA) })
  const caja = ui.grupo('Cuadro del pedido', resbala([[6.0, 36.6], [6.05, 30], [6.067, 28.1], [6.1, 25.3], [6.15, 21.1], [6.2, 17.4], [6.3, 10], [6.4, 2], [6.5, 0]]))
  const fila = ui.grupo('Cuadro del pedido', resbala([[6.0, 14], [6.15, 13], [6.2, 11.5], [6.27, 8.5], [6.37, 5], [6.45, 3], [6.55, 2], [6.7, 0]]))
  // El cristal: en el aire es más alto; al posarse se ciñe al cuadro y sus esquinas pasan de 29 a 16 píxeles.
  const cristal = [
    [6.0, 605, 174.5, 29.3], [6.05, 605, 174.5, 28.9], [6.06, 611, 156.5, 28.8], [6.15, 609, 157.5, 27.6], [6.2, 607.5, 155, 26.8], [6.3, 604, 153, 25],
    [6.367, 600, 149, 23.5], [6.433, 596, 145.6, 22], [6.5, 593.5, 143.5, 21], [6.6, 590, 140.7, 19.5], [6.7, 587, 139, 18], [6.83, 585.5, 136.5, 16.5], [6.9, 585, 136, 16],
  ]
  // Desenfoca lo de detrás sin teñirlo: en el original el fondo se ve igual dentro y fuera del marco.
  marco.forma('cristal', {
    x: X(CAJA[0]), y: Y(CAJA[1]), ancho: A(605), alto: A(174.5), esquinas: 0.34, color: '#ffffff07', borde: '#ffffffd9', grosor: A(1.3), hasta: 8.43, sinTinte: true,
    animar: { ancho: recta(cristal.map(([t, w]) => [t, A(w)])), alto: recta(cristal.map(([t, , h]) => [t, A(h)])), esquinas: recta(cristal.map(([t, , h, r]) => [t, r4(r / (h / 2))])) },
  })
  // El relleno blanco entra por la derecha como una rampa de unos 300 píxeles (de transparente a blanco) que barre
  // hacia la izquierda; cuando la cola llega al borde, el borde se va cubriendo (velo) hasta quedarse en un 82 %. Medido
  // cuadro a cuadro: el frente (ya blanco del todo), la cola de la rampa, el borde izquierdo del relleno (se abre de
  // 353 a 342 mientras el cristal se ciñe) y el alfa en ese borde. Tres capas: el velo (todo el relleno, con el alfa
  // del borde), la rampa y el blanco de detrás del frente.
  // Frente y cola se midieron en el mundo (se pasan al sitio del marco, que aún resbala); el borde ya va en el sitio del
  // marco (el del cristal más el hueco medido entre los dos).
  const FRENTE = enElTiempo([[6.0, 1180], [6.05, 905], [6.1, 818], [6.133, 759], [6.167, 709], [6.2, 670], [6.233, 632], [6.267, 597], [6.3, 572], [6.333, 546], [6.367, 526], [6.4, 509], [6.45, 492], [6.5, 480.5], [6.55, 468], [6.6, 459], [6.7, 455], [7.0, 470]])
  const COLA = enElTiempo([[6.0, 680], [6.05, 607], [6.083, 521], [6.1, 480], [6.133, 429], [6.167, 391], [6.2, 358], [6.233, 334], [6.267, 315]])
  const BORDE = enElTiempo([[6.2, 348], [6.3, 346.5], [6.4, 345.3], [6.6, 345.8], [6.7, 345.3], [6.8, 343.8], [6.9, 342.5], [7.0, 342]])
  const VELO = enElTiempo([[6.2, 0], [6.233, 0.01], [6.267, 0.08], [6.3, 0.2], [6.333, 0.24], [6.367, 0.3], [6.4, 0.34], [6.433, 0.4], [6.467, 0.5], [6.5, 0.54], [6.567, 0.6], [6.6, 0.64], [6.633, 0.69], [6.7, 0.71], [6.8, 0.74], [6.9, 0.77], [7.0, 0.8], [7.2, 0.82]])
  const BLANCO = '#fbfbfd'
  const frente = (t) => enElMarco(t, FRENTE(t))
  const izquierda = (t) => Math.max(enElMarco(t, COLA(t)), BORDE(t))
  const derecha = (t) => 2 * CAJA[0] - BORDE(t)
  const enCaja = { x: X(CAJA[0]), y: Y(CAJA[1]), alto: A(136), esquinas: 0.235, hasta: 8.43 }
  const veloEn = cuadros(6.2, 7.2)
  marco.forma('velo', {
    ...enCaja, en: 6.2, ancho: A(2 * (CAJA[0] - BORDE(6.2))), color: BLANCO,
    animar: { ancho: recta(veloEn.map((t) => [t, A(2 * (CAJA[0] - BORDE(t)))])) },
    propio: veloEn.map((t) => [t, { opacidad: r4(VELO(t)) }, 'lineal']),
  })
  const rampaEn = cuadros(6.0, 7.0)
  marco.forma('rampa', {
    ...enCaja, ancho: A(2 * (frente(6.0) - izquierda(6.0))), relleno: 'degradado', angulo: 0, color: `${BLANCO}00`, color3: BLANCO, color2: BLANCO,
    animar: { ancho: recta(rampaEn.map((t) => [t, A(2 * (frente(t) - izquierda(t)))])) },
    propio: rampaEn.map((t) => [t, { dx: X(frente(t) - CAJA[0]) }, 'lineal']),
  })
  const blancoEn = cuadros(6.05, 7.0)
  marco.forma('blanco', {
    ...enCaja, en: 6.05, ancho: A(Math.max(1, derecha(6.05) - frente(6.05))), color: BLANCO,
    animar: { ancho: recta(blancoEn.map((t) => [t, A(Math.max(1, derecha(t) - frente(t)))])) },
    propio: blancoEn.map((t) => [t, { dx: X((frente(t) + derecha(t)) / 2 - CAJA[0]) }, 'lineal']),
  })

  // «Assigning agents…»: la pastilla blanca de debajo, que se estira, se encoge y se va. Se mueve con su borde
  // izquierdo, que es donde van la rueda y el texto.
  const pastilla = [[6.0, 479.9, 449.7, 154, 30.5], [6.05, 474.8, 450.3, 155, 30.7], [6.067, 473.6, 450.5, 155.5, 30.8], [6.4, 454.1, 454.6, 163, 32], [6.47, 454.1, 454.6, 163, 32], [6.53, 454.1, 454.6, 155, 31], [6.6, 454.1, 454.6, 149, 30], [6.67, 454.1, 454.6, 125, 25], [6.72, 454.1, 454.6, 110, 22]]
  const asigna = ui.grupo('Asignando', {
    en: 6.0, hasta: 6.72, cam: cam3, ancla: [X(454.1), Y(454.6)],
    mov: [...pastilla.map(([t, cx, cy]) => [t, { dx: X(cx - 454.1), dy: Y(cy - 454.6) }, 'lineal']), [6.62, { opacidad: 1 }, 'lineal'], [6.72, { opacidad: 0 }]],
  })
  asigna.forma('pastilla', { x: X(454.1), y: Y(454.6), ancho: A(163), alto: A(32), esquinas: 1, color: '#ffffff', animar: { ancho: recta(pastilla.map(([t, , , w]) => [t, A(w)])), alto: recta(pastilla.map(([t, , , , h]) => [t, A(h)])) } })
  const conElBorde = pastilla.map(([t, , , w]) => [t, { dx: X((163 - w) / 2) }, 'lineal'])
  asigna.icono('rueda', 'icon-loader-circle', { x: X(454.1 - 81.5 + 16), y: Y(454.6), lado: A(11), color: '#2e2d32', propio: [...conElBorde, [6.0, { giro: 0 }, 'lineal'], [6.72, { giro: 324 }]] })
  asigna.texto('texto', 'Assigning agents…', { izquierda: X(454.1 - 81.5 + 30), y: Y(454.6), letra: A(12.5), color: '#2e2d32', fuente: F, peso: 400, propio: conElBorde })

  // La tarjeta en que se convierte el cuadro (encima de «Meeting Summarizer», debajo del texto que se va).
  asignando(ui)

  // ── El texto, una sola capa con cuatro animadores de letras: se escribe (cada letra sale en su cuadro), dos frentes la
  // tiñen (oscura de base, violeta por delante del primero y rosa por delante del segundo) y al final se apaga de
  // izquierda a derecha mientras resbala. Los frentes son rampas de «inicio» a «fin» en fracción del texto. ──
  const LETRA = A(20.6)
  const ancho = (texto) => ui.anchoTexto(texto, LETRA, 'poppins-400') * 720
  const COLORES = { rosa: '#d35fbf', violeta: '#5a50d6', oscura: '#16142a' }
  const cuantas = letras(FRASE)
  /** De letras (la primera va de 0 a 1) a fracción del texto, como cuenta el selector. */
  const enTexto = (c) => r4(c / cuantas)
  const escritas = [...FRASE].map((c, i) => [c, LETRA_EN[i]]).filter(([c]) => c.trim()).map(([, t]) => t)
  // Cada letra pasa de escondida a entera entre el cuadro de antes y el suyo.
  const escribe = [[6.2, -1], ...escritas.flatMap((t, k) => [[r4(t - 0.009), k + 0.1], [t, k + 0.9]])]
  const rampa = (k, desde) => ({ [`inicio${k}`]: recta(FRENTES.map((f) => [f[0], enTexto(f[desde] - f[desde + 1] / 2)])), [`fin${k}`]: recta(FRENTES.map((f) => [f[0], enTexto(f[desde] + f[desde + 1] / 2)])) })
  caja.texto('texto', FRASE, {
    izquierda: X(369.5), y: Y(338.5), letra: LETRA, color: COLORES.oscura, fuente: F, peso: 400, en: 6.2, hasta: 8.62,
    animadores: [
      { nombre: 'Se escribe', por: 'letra', forma: 'rampa', opacidad: 0, inicio: enTexto(-0.3), fin: enTexto(0.3) },
      { nombre: 'Violeta', por: 'letra', forma: 'rampa', color: COLORES.violeta },
      { nombre: 'Rosa', por: 'letra', forma: 'rampa', color: COLORES.rosa },
      { nombre: 'Se apaga', por: 'letra', forma: 'rampaAtras', opacidad: 0, inicio: enTexto(-0.3), fin: enTexto(0.3) },
    ],
    animar: {
      recorrido1: recta(escribe.map(([t, c]) => [t, enTexto(c)])),
      ...rampa(2, 1),
      ...rampa(3, 3),
      recorrido4: recta(SE_APAGA.map(([t, c]) => [t, enTexto(c)])),
    },
    propio: RESBALA.map(([t, dx]) => [t, { dx: X(dx) }, 'lineal']),
  })
  // El cursor de texto avanza a saltos con cada carácter (nítido: salta de un cuadro al siguiente).
  const avance = (i) => X(ancho(FRASE.slice(0, i)))
  const saltos = LETRA_EN.flatMap((t, i) => [[r4(t - 0.004), { dx: avance(i) }, 'lineal'], [t, { dx: avance(i + 1) }, 'lineal']])
  caja.forma('cursor de texto', { x: X(370.7), y: Y(337), ancho: A(1.6), alto: A(20.5), color: '#16151a', hasta: 8.31, desenfoqueDeClaves: false, propio: [[6.0, { dx: 0 }, 'lineal'], ...saltos] })

  // Las etiquetas aparecen una a una (el texto llega resbalando) y se apagan de izquierda a derecha.
  for (const [nombre, cx, w, fondo, tinta, icono, ix, lx, t, seVa, fin] of ETIQUETAS) {
    const apaga = [[seVa, { opacidad: 1 }, 'lineal'], [fin, { opacidad: 0 }]]
    fila.forma(`${nombre} fondo`, { x: X(cx), y: Y(388.4), ancho: A(w), alto: A(27), esquinas: 0.48, color: fondo, ...funde(t, 0.095), hasta: fin, propio: apaga })
    fila.icono(`${nombre} icono`, icono, { x: X(ix), y: Y(388.4), lado: A(9), color: tinta, ...funde(t, 0.095), hasta: fin, propio: apaga })
    const sale = r4(t + 0.1)
    fila.texto(nombre, nombre, { izquierda: X(lx), y: Y(388), letra: A(12.5), color: tinta, fuente: F, peso: 500, ...funde(sale, 0.09), hasta: fin, propio: [[sale, { dx: X(-3) }, 'frena'], [r4(sale + 0.2), { dx: 0 }], ...apaga] })
  }

  // Las tarjetas que llegan cuando el texto ya se fue, en sus pistas (encima de la de asignar).
  const pista = 32
  riskAnalyzer(ui, pista)
  goalTracker(ui, pista, T3)

  // El cursor: llega grande (la cámara está cerca), se endereza, empuja las tarjetas y, tras el corte, crece con ellas.
  const pasa = (puntos) => suaviza(puntos).map(([t, x, y]) => [t, X(x), Y(y), 'lineal'])
  ui.cursor('Cursor', [...pasa(CURSOR), ...pasa(CURSOR_TRAS)], {
    en: 5.53, hasta: 10.88, alto: A(35),
    escalas: [[5.53, 2.05], [7.224, 2.05, 'lineal'], [7.225, 1], [10.383, 1, 'lineal'], [10.4, 1.35], [10.6, 1.35, 'suave'], [10.7, 2.3, 'lineal'], [10.8, 2.5, 'lineal'], [10.867, 1.8]],
    giros: [
      [5.55, 0, 'lineal'], [5.8, 8, 'lineal'], [5.9, 21, 'lineal'], [6.0, 23, 'lineal'], [6.6, 22, 'lineal'], [6.7, 19, 'lineal'], [6.8, 18, 'lineal'], [6.9, 17, 'lineal'],
      [7.0, 16, 'lineal'], [7.1, 13.5, 'lineal'], [7.2, 11, 'lineal'], [7.3, 8, 'lineal'], [7.4, 4, 'lineal'], [7.5, 0, 'lineal'], [9.6, 0, 'lineal'], [9.667, -5, 'lineal'],
      [9.733, -10, 'lineal'], [9.8, -23, 'lineal'], [9.867, -28, 'lineal'], [9.933, -42, 'lineal'], [10.0, -55, 'lineal'], [10.067, -67, 'lineal'], [10.133, -74, 'lineal'],
      [10.2, -75, 'lineal'], [10.333, -80, 'lineal'], [10.383, -80, 'lineal'], [10.4, -60, 'lineal'], [10.467, -55, 'lineal'], [10.533, -40, 'lineal'], [10.6, -25, 'lineal'],
      [10.667, -15, 'lineal'], [10.733, 0],
    ],
  })
  return T3
}
