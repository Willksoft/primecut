/**
 * Escena 3 de «Que el trabajo fluya», segunda mitad: el cuadro del pedido se convierte en la tarjeta «Assigning agents»
 * y de ella salen las tres tarjetas de agentes, que vuelan hacia fuera hasta que la cámara se mete en la de «Goal
 * Tracker»: se inclina hacia atrás y hacia delante y acaba en un círculo con la cara. Todo en píxeles de la pantalla
 * (cámara quieta), medido cuadro a cuadro a 60 cuadros por segundo.
 */
import { QUIETA } from '../ui.mjs'
import { X, Y, A, F, r4, aparece, letras, suaviza, trayectoria, escribeHasta, pedazos } from './comun.mjs'

const TINTA = '#2e2d32'
const BLANCO = '#fdfdfd'
/** Claves de una propiedad animada que van en línea recta (sin la curva de la capa). */
const recta = (claves) => ({ curva: 'constante', claves })

// ─────────────────────────── «Assigning agents» ───────────────────────────

/** La tarjeta se queda quieta y luego sube a la derecha y crece, cada vez más deprisa, hasta el corte (10,4). */
const SUBE = suaviza([
  [9.3, 631, 366, 1], [9.73, 631, 365, 1], [9.8, 636, 363.5, 1], [9.87, 639.8, 360.5, 1], [9.93, 643, 357.5, 1], [10.0, 647.5, 353, 1],
  [10.07, 652, 347.5, 1.01], [10.13, 659.4, 340, 1.03], [10.2, 668, 329.5, 1.05], [10.27, 679.8, 314, 1.076], [10.33, 690, 290, 1.1], [10.383, 840, 236, 1.195],
])

/**
 * El cuadro del pedido (585×136) se encoge hasta la tarjeta (328×182): [segundo, centro x, centro y, ancho, alto],
 * con las esquinas siempre de 16 píxeles.
 */
const ENCOGE = [
  [8.43, 630, 356.5, 576, 135], [8.467, 629, 357, 566, 140], [8.5, 629, 358, 546, 150], [8.533, 629, 358.5, 514, 163], [8.567, 629, 360, 486, 176],
  [8.6, 628, 360.5, 466, 185], [8.633, 629, 361.5, 432, 183], [8.667, 629, 362, 412, 184], [8.7, 629, 362.5, 398, 185], [8.733, 629, 363, 386, 186],
  [8.767, 629.5, 363.5, 375, 186], [8.8, 629.6, 363.8, 367, 186], [8.867, 629.9, 364.3, 355, 185.6], [8.933, 630.2, 364.8, 347, 185.2],
  [9.0, 630.4, 365.2, 337, 184.8], [9.1, 630.7, 365.6, 333, 184.4], [9.2, 631, 366, 331, 184], [9.3, 631, 366, 328, 182],
]

/** La tarjeta «Assigning agents» con su cabecera, la raya y las tres filas (dos hechas y una cargando) con sus caras. */
export function asignando(ui, { en = 8.43, hasta = 10.4 } = {}) {
  const ancla = [X(631), Y(366)]
  const sube = trayectoria(SUBE, [631, 366])
  const fondo = ui.grupo('Asignando agentes', { en, hasta, cam: QUIETA, ancla, mov: [...ENCOGE.map(([t, cx, cy]) => [t, { dx: X(cx - 631), dy: Y(cy - 366) }, 'lineal']), ...sube] })
  fondo.forma('tarjeta', {
    x: X(631), y: Y(366), ancho: A(328), alto: A(182), esquinas: r4(16 / 91), color: BLANCO,
    animar: { ancho: recta(ENCOGE.map(([t, , , w]) => [t, A(w)])), alto: recta(ENCOGE.map(([t, , , , h]) => [t, A(h)])), esquinas: recta(ENCOGE.map(([t, , , , h]) => [t, r4(16 / (h / 2))])) },
  })
  // Lo de dentro entra resbalando desde la izquierda y un poco desde arriba mientras la tarjeta se ciñe.
  const resbala = [
    ...[[8.5, -24], [8.6, -20], [8.7, -13], [8.8, -8], [8.9, -4.5], [9.0, -2], [9.15, 0]].map(([t, v]) => [t, { dx: X(v) }, 'lineal']),
    ...[[8.6, -9], [8.7, -7], [8.8, -5], [8.9, -3.5], [9.0, -2], [9.15, 0]].map(([t, v]) => [t, { dy: Y(v) }, 'lineal']),
  ]
  const g = ui.grupo('Asignando agentes', { en, hasta, cam: QUIETA, ancla, mov: [...resbala, ...sube] })
  g.forma('cabecera círculo', { forma: 'circle', x: X(517), y: Y(309), ancho: A(20), alto: A(20), color: '#efeefb', ...aparece(8.5, 0.08) })
  g.icono('cabecera icono', 'icon-sparkle', { x: X(517), y: Y(309), lado: A(10), color: '#7a6ee8', ...aparece(8.5, 0.08) })
  g.texto('cabecera', 'Assigning agents', { izquierda: X(535), y: Y(309), letra: A(15), color: TINTA, fuente: F, peso: 500, ...aparece(8.5, 0.08) })
  g.forma('raya', { x: X(633.5), y: Y(332), ancho: A(277), alto: A(1), color: '#ededf3', ...aparece(8.52, 0.08) })
  const FILA = { letra: A(12.3), color: '#3b3a45', fuente: F, peso: 400 }
  // Las dos filas hechas: el visto morado y su texto; la segunda llega resbalando.
  ;[['Weekly reports', 355, 8.56, 0.06, null], ['Meeting notes', 386, 8.62, 0.07, [[8.62, { dx: X(-10) }, 'frena'], [8.69, { dx: 0 }]]]].forEach(([texto, y, t, dura, propio], i) => {
    const extra = { ...aparece(t, dura), ...(propio ? { propio } : {}) }
    g.forma(`fila ${i + 1} visto`, { forma: 'circle', x: X(513), y: Y(y), ancho: A(14), alto: A(14), color: '#6c5ce7', ...extra })
    g.icono(`fila ${i + 1} marca`, 'icon-check', { x: X(513), y: Y(y), lado: A(9), color: '#ffffff', ...extra })
    g.texto(`fila ${i + 1}`, texto, { izquierda: X(530), y: Y(y), ...FILA, ...extra })
  })
  // La tercera sigue cargando: la rueda gira dos vueltas y el texto queda gris.
  g.icono('fila 3 cargando', 'icon-loader-circle', { x: X(513), y: Y(418), lado: A(13), color: '#8b85c9', ...aparece(8.66, 0.06), propio: [[8.66, { giro: 0 }, 'lineal'], [hasta, { giro: 720 }]] })
  g.texto('fila 3', 'Goal tracking', { izquierda: X(530), y: Y(418), ...FILA, color: '#bdbdc6', ...aparece(8.58, 0.06) })
  // La cara del agente de cada fila salta al asignarse (la de la que carga, a media luz).
  ;[['cara:c04', 355, 8.72, 1], ['cara:c05', 386, 8.84, 1], ['cara:c03', 418, 8.98, 0.5]].forEach(([foto, y, t, opacidad], i) => {
    g.foto(`fila ${i + 1} cara`, foto, { x: X(750), y: Y(y), d: A(16), opacidad, ...aparece(t, 0.05), propio: [[t, { escala: 0.4 }, 'vuelve'], [t + 0.15, { escala: 1 }]] })
  })
}

// ─────────────────────────── Las tarjetas de agentes ───────────────────────────

/** Tarjeta de agente a escala 1 (320×298), centrada en la pantalla: así se miden sus partes desde la esquina. */
const [ANCHO, ALTO] = [320, 298]
const [IZQ, ARRIBA] = [640 - ANCHO / 2, 360 - ALTO / 2]

/**
 * Una tarjeta de agente: la imagen arriba con la pastilla de su dato encima, el nombre y la descripción, que se escribe
 * a trozos [texto, segundo, ritmo] (cada trozo a su ritmo, como en el video). `tramos` son listas de medidas [segundo,
 * centro x, centro y, escala] en píxeles que se suavizan por separado (un corte no se suaviza); `entra`, el fundido de
 * llegada; `capas`, lo que se cambia o añade a cada parte por su nombre.
 */
export function tarjetaAgente(ui, { nombre, foto, dato, titulo, trozos, en, hasta, tramos, entra, pista, mov = [], capas = {} }) {
  const movimiento = [...tramos.flatMap((t) => trayectoria(t.length > 2 ? suaviza(t) : t)), [entra[0], { opacidad: 0 }, 'lineal'], [entra[1], { opacidad: 1 }], ...mov]
  const g = ui.grupo(nombre, { en, hasta, cam: QUIETA, ancla: [X(640), Y(360)], mov: movimiento, ...(pista !== undefined ? { pista } : {}) })
  const de = (parte) => capas[parte] ?? {}
  g.forma('tarjeta', { x: X(640), y: Y(360), ancho: A(ANCHO), alto: A(ALTO), esquinas: 0.08, color: BLANCO, ...de('tarjeta') })
  g.forma('imagen', { x: X(IZQ + 159.5), y: Y(ARRIBA + 116), ancho: A(295), alto: A(210), esquinas: 0.076, color: '#ededf0', foto, ...de('imagen') })
  // La pastilla se ciñe a su texto (diez píxeles de margen a la derecha).
  const fin = IZQ + 62 + ui.anchoTexto(dato, A(13.7), 'poppins-400') * 720 + 10
  g.forma('pastilla', { x: X((IZQ + 25 + fin) / 2), y: Y(ARRIBA + 193), ancho: A(fin - IZQ - 25), alto: A(26), esquinas: 1, color: '#ffffff', ...de('pastilla') })
  g.foto('cara', foto, { x: X(IZQ + 40), y: Y(ARRIBA + 193), d: A(16), ...de('cara') })
  g.texto('dato', dato, { izquierda: X(IZQ + 62), y: Y(ARRIBA + 193), letra: A(13.7), color: TINTA, fuente: F, peso: 400, ...de('dato') })
  g.texto('nombre', titulo, { izquierda: X(IZQ + 17), y: Y(ARRIBA + 247), letra: A(17.8), color: TINTA, fuente: F, peso: 500, ...de('nombre') })
  // La aplicación acorta la entrada a la mitad de la capa, y una parte no empieza antes que su grupo: un trozo largo que
  // se escribe despacio va en los pedazos que quepan (cada uno empieza antes y espera, ver escribeHasta).
  const acaba = de('descripción').hasta ?? hasta
  let escrito = ''
  let n = 0
  for (const [texto, t0, cada] of trozos) {
    const caben = Math.floor(((acaba - en - 0.02) / 2 - 0.03) / cada) + 1
    for (const [pedazo, antes] of pedazos(texto, caben)) {
      const limpio = pedazo.trimStart()
      escrito += pedazo.slice(0, pedazo.length - limpio.length)
      const izquierda = X(IZQ + 17 + ui.anchoTexto(escrito, A(11.7), 'poppins-400') * 720)
      const entra = escribeHasta('char', letras(limpio), r4(t0 + antes * cada), cada, 0.03, acaba, en)
      g.texto(`descripción ${++n}`, limpio, { izquierda, y: Y(ARRIBA + 270), letra: A(11.7), color: '#8e8e98', fuente: F, peso: 400, ...entra, ...de('descripción') })
      escrito += limpio
    }
  }
  return g
}

/** «Meeting Summarizer»: sale de detrás de la tarjeta de asignar y sube a la izquierda. */
export const meetingSummarizer = (ui) =>
  tarjetaAgente(ui, {
    nombre: 'Meeting Summarizer', foto: 'cara:c05', dato: '6 action items captured', titulo: 'Meeting Summarizer',
    trozos: [['Turns meetings', 8.65, 0.0237], [' into', 9.0, 0.0333], [' action', 9.2, 0.0667], [' items', 9.733, 0.167]],
    en: 8.68, hasta: 10.433, entra: [8.68, 8.72],
    tramos: [
      [[8.7, 579, 544, 0.33], [8.733, 556, 534, 0.525], [8.783, 503.5, 494.5, 0.634], [8.833, 448, 465, 0.7125], [8.883, 415, 441, 0.78], [9.0, 360, 375, 0.875], [9.2, 328, 317.5, 0.95], [9.4, 317, 278, 0.98], [9.6, 312.5, 250, 0.997], [9.8, 318, 227, 1.0], [10.0, 332, 198.5, 1.01], [10.1, 340, 179, 1.02], [10.2, 362, 153.5, 1.05], [10.267, 370, 142, 1.066], [10.317, 389, 116, 1.1], [10.35, 409.5, 96, 1.11], [10.383, 453.5, 39, 1.17]],
      // El corte: la cámara se mete en «Goal Tracker» y esta se va por arriba.
      [[10.4, 574, -94, 1.3875], [10.417, 602, -126, 1.425], [10.433, 640, -240, 1.5]],
    ],
  })

/** «Risk Analyzer»: aparece arriba a la derecha y se va por la derecha en el corte. */
export const riskAnalyzer = (ui, pista) =>
  tarjetaAgente(ui, {
    nombre: 'Risk Analyzer', foto: 'cara:c04', dato: '12 weekly reports delivered', titulo: 'Risk Analyzer', pista,
    trozos: [['Flags tasks', 8.816, 0.028], [' nearing', 9.167, 0.05], [' deadline', 9.633, 0.127]],
    en: 8.85, hasta: 10.4, entra: [8.85, 8.89],
    tramos: [[[8.867, 845.5, 176.5, 0.403], [8.9, 881, 168.5, 0.594], [8.933, 900, 171.5, 0.675], [9.0, 934.5, 187.5, 0.828], [9.1, 953, 203.5, 0.919], [9.2, 963.5, 218.5, 0.978], [9.3, 970, 232, 1.025], [9.4, 973, 243.5, 1.056], [9.5, 974, 253.5, 1.075], [9.6, 976, 262.5, 1.0875], [9.7, 978, 269, 1.1], [9.8, 982.5, 273, 1.103], [9.9, 990.5, 274.5, 1.116], [10.0, 1004, 273.6, 1.125], [10.2, 1062, 249, 1.175], [10.267, 1080, 235, 1.17], [10.317, 1100, 219, 1.2], [10.35, 1120, 193, 1.2], [10.383, 1256, 150, 1.39]]],
  })

/**
 * El final de «Goal Tracker» desde 10,683 (escala del grupo ya fija en 1,8625): [segundo, centro x, centro y, ancho,
 * alto, radio de las esquinas, inclinación (grados, positiva = arriba más cerca), ancho de la imagen, alto, centro de la
 * imagen respecto al de la tarjeta], en píxeles de la pantalla y sin perspectiva. Se inclina hacia atrás, de golpe hacia
 * delante creciendo (la tarjeta se hace un marco grande alrededor de la imagen), se endereza encogiéndose y se redondea
 * hasta ser un círculo con la cara.
 */
const S0 = 1.8625
const FINAL_GT = [
  [10.683, 583.5, 412.5, 596, 555, 22, 0, 549, 391, -61.5],
  [10.7, 582.5, 416, 617, 568, 23, 0, 560, 398, -64],
  [10.717, 583.5, 414.5, 623, 573, 24, 0, 565, 402, -64],
  [10.733, 584, 440, 660, 640, 30, -9, 570, 404, -95],
  [10.75, 586, 450, 680, 665, 34, -11, 572, 404, -105],
  [10.767, 587, 455, 705, 690, 38, -13, 575, 404, -110],
  [10.783, 588, 385, 705, 720, 42, 20, 560, 430, -42],
  [10.8, 590, 387, 707, 776, 45, 32, 535, 475, -38],
  [10.817, 591, 380, 712, 790, 46, 34, 535, 480, -40],
  [10.833, 592, 376, 715, 795, 47, 34, 535, 480, -40],
  [10.85, 594, 372, 700, 760, 48, 22, 530, 470, -40],
  [10.867, 602, 363, 575, 515, 50, 6, 443, 312, -12],
  [10.883, 603, 360, 557, 506, 70, 2, 430, 314, -8],
  [10.9, 604.5, 354, 517, 476, 110, 0, 413, 315, -4],
  [10.917, 605, 345, 499, 465, 150, 0, 400, 325, -4],
  [10.933, 606.5, 335, 471, 450, 190, 0, 390, 345, -2],
  [10.95, 607.5, 333, 463, 460, 220, 0, 430, 420, 0],
  [10.967, 608, 330, 456, 456, 228, 0, 456, 456, 0],
]

/** «Goal Tracker»: entra por abajo, sube a la izquierda y es la que se queda en el corte para cerrar la escena. */
export function goalTracker(ui, pista, hasta) {
  const local = (px) => A(px / S0)
  const antes = (valor) => [[8.77, valor], [10.683, valor]]
  const tarjeta = {
    animar: {
      ancho: recta([...antes(A(ANCHO)), ...FINAL_GT.map(([t, , , w]) => [t, local(w)])]),
      alto: recta([...antes(A(ALTO)), ...FINAL_GT.map(([t, , , , h]) => [t, local(h)])]),
      esquinas: recta([...antes(0.08), ...FINAL_GT.map(([t, , , w, h, r]) => [t, r4(Math.min(1, r / (Math.min(w, h) / 2)))])]),
    },
  }
  // La imagen: crece con la tarjeta y al final llena el círculo; su centro se acerca al de la tarjeta.
  const imagen = {
    animar: {
      ancho: recta([...antes(A(295)), ...FINAL_GT.map(([t, , , , , , , iw]) => [t, local(iw)])]),
      alto: recta([...antes(A(210)), ...FINAL_GT.map(([t, , , , , , , , ih]) => [t, local(ih)])]),
      esquinas: recta([...antes(0.076), ...FINAL_GT.map(([t, , , , , r, , iw, ih]) => [t, r4(Math.min(1, (t >= 10.9 ? r : 8 * S0) / (Math.min(iw, ih) / 2)))])]),
    },
    propio: FINAL_GT.map(([t, , , , , , , , , idy]) => [t, { dy: Y(idy / S0 + 33) }, 'lineal']),
  }
  // Lo de debajo de la imagen se borra antes de que se incline.
  const vase = (desde, fin) => ({ hasta: fin, propio: [[desde, { opacidad: 1 }, 'lineal'], [fin, { opacidad: 0 }]] })
  return tarjetaAgente(ui, {
    nombre: 'Goal Tracker', foto: 'cara:c03', dato: '3 off-track goals caught', titulo: 'Goal Tracker', pista,
    trozos: [['Reports on progress', 8.8, 0.03], [' automatically', 9.3, 0.11]],
    en: 8.75, hasta, entra: [8.75, 8.79],
    tramos: [
      [[8.77, 761, 684, 0.344], [8.8, 657, 738, 0.53], [8.833, 602.5, 754, 0.616], [8.867, 561.5, 762, 0.678], [8.9, 528, 764, 0.725], [8.933, 499.5, 765, 0.766], [9.0, 434.5, 757, 0.853], [9.1, 389, 744, 0.9125], [9.2, 355.5, 728, 0.953], [9.3, 330.5, 713.6, 0.984], [9.4, 310.5, 699.5, 1.003], [9.5, 295.5, 685, 1.016], [9.6, 284, 673.7, 1.025], [9.7, 277, 661.6, 1.031], [9.8, 273, 648.6, 1.031], [9.9, 272, 637.6, 1.0375], [10.0, 274.5, 626, 1.053], [10.1, 281.5, 613.7, 1.072], [10.2, 290.5, 604.5, 1.0906], [10.25, 300, 594.8, 1.106], [10.3, 314, 584.5, 1.1375], [10.333, 328.5, 573.7, 1.159], [10.35, 338.5, 567.5, 1.178], [10.367, 353, 558.7, 1.206], [10.383, 378, 543.3, 1.25]],
      // Tras el corte, cuadro a cuadro: la cámara se acerca a ella.
      [[10.4, 483, 480, 1.431], [10.417, 507.5, 464.5, 1.49], [10.433, 521.5, 455.5, 1.528], [10.45, 531.5, 448.5, 1.56], [10.467, 539, 443.5, 1.5875], [10.483, 545.5, 439.5, 1.615], [10.5, 550, 435.5, 1.639], [10.517, 555, 431.5, 1.662], [10.533, 558.5, 429, 1.684], [10.55, 563, 426.5, 1.706], [10.567, 565.5, 424, 1.728], [10.583, 568.5, 421.5, 1.747], [10.6, 571, 420, 1.767], [10.617, 573.5, 418.5, 1.79], [10.633, 576, 416.5, 1.81], [10.65, 578.5, 415, 1.828], [10.667, 581.5, 414, 1.845], [10.683, 583.5, 412.5, S0]],
      FINAL_GT.slice(1).map(([t, cx, cy]) => [t, cx, cy]),
    ],
    mov: FINAL_GT.map(([t, , , , , , b]) => [t, { inclinacion3D: b }, 'lineal']),
    capas: { tarjeta, imagen, pastilla: vase(10.6, 10.683), cara: vase(10.6, 10.683), dato: vase(10.6, 10.683), nombre: vase(10.62, 10.733), descripción: vase(10.62, 10.733) },
  })
}
