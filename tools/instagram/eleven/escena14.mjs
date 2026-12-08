/**
 * Escenas 14 y 15 (29,867 → 44,767): el mosaico de pruebas (tintas, paneles oscuros con resultados) que se recoge en
 * una tarjeta rosa, se vuelve esfera y abre «Ask Architect»; luego la caja de chat sobre tinta rosa donde se dicta el
 * pedido palabra a palabra y caen los documentos. Medidas en 960×540.
 */
import { x9, y9, a9, r4, INTER, MONO, rejilla, tintaCapa } from './comun.mjs'

const OSCURO = '#1b1b1c'
const BLANCO = '#f2f2f4'

/** Un texto de una línea sujeto por la izquierda. */
function linea(g, parte, texto, izq, y, letra, color, extra = {}) {
  g.texto(parte, texto, { izquierda: x9(izq), y: y9(y), letra: a9(letra), color, fuente: INTER, peso: 400, ...extra })
}
/** Lo mismo en letra de máquina. */
function mono(g, parte, texto, izq, y, letra, color, extra = {}) {
  g.texto(parte, texto, { izquierda: x9(izq), y: y9(y), letra: a9(letra), color, fuente: MONO, peso: 400, espaciado: 0.04, ...extra })
}
/** Un cuadro del mosaico: liso, punteado o con tinta (x0, y0, x1, y1 en 960×540). */
function cuadro(g, parte, [x0, y0, x1, y1], relleno) {
  const sitio = { x: x9((x0 + x1) / 2), y: y9((y0 + y1) / 2) }
  if (Array.isArray(relleno)) {
    const [colores, ajustes = {}] = relleno
    g.capa(parte, { ...tintaCapa(colores, { 'Caja: ancho (0 = todo el cuadro)': a9(x1 - x0), 'Caja: alto': a9(y1 - y0), 'Caja: esquinas': 0, Suavidad: 0, ...ajustes }), ...sitio })
  } else g.forma(parte, { ...sitio, ancho: a9(x1 - x0), alto: a9(y1 - y0), color: relleno })
}
/** La etiqueta negra «RUNNING  …» de las pruebas. */
function corriendo(g, parte, texto, izq, y, ancho) {
  g.forma(`${parte}: fondo`, { x: x9(izq + ancho / 2), y: y9(y), ancho: a9(ancho), alto: a9(13), color: '#0c0c0c' })
  mono(g, `${parte}: texto`, texto, izq + 5, y, 6, '#e8e8ea')
}

const ROSA = [['#e2c6d0', '#4a0424', '#a3245e', '#f0e2e8'], { 'Ángulo de las vetas': -25, 'Centro de la tinta': { x: 0.35, y: 0.55 }, 'Cantidad de tinta': 2.1 }]
const AZUL_GRIS = [['#a9b8c6', '#4a5a7a', '#8aa0b8', '#d6dee6'], { 'Ángulo de las vetas': -60, 'Centro de la tinta': { x: 0.5, y: 0.5 }, 'Cantidad de tinta': 0.8 }]
const MARINO = [['#2c3566', '#111430', '#3a2a55', '#6f7fb8'], { 'Ángulo de las vetas': -20, 'Centro de la tinta': { x: 0.85, y: 0.75 }, 'Cantidad de tinta': 1.8 }]
const VERDE = [['#bcd2b0', '#6f9a5c', '#9fc08c', '#e3ecd9'], { 'Ángulo de las vetas': -35, 'Centro de la tinta': { x: 0.4, y: 0.5 } }]

/** Escena 14 (29,867 → 35,367): el mosaico (medido a 31,167), la tarjeta rosa, la esfera y «Ask Architect». */
function escena14(R, ui) {
  const T0 = 29.867
  const T1 = 35.367
  R.capa({ tipo: 'forma', nombre: 'Escena 14: fondo', forma: 'rect', x: 0.5, y: 0.5, ancho: 1.9, alto: 1.1, color: '#f1efeb', en: T0, hasta: T1, pista: 1 })
  const cam = ui.camara([[T0, x9(478), y9(270), 1.4, 'frena'], [30.6, x9(478), y9(270), 1.03, 'lineal'], [32.2, x9(470), y9(272), 1.0]])
  const se_va = [[32.2, { opacidad: 1, dx: 0 }, 'arranca'], [32.6, { opacidad: 0, dx: x9(-120) }]]
  R.compuesto('Mosaico', () => {
    const g = ui.grupo('Mosaico', { en: T0, hasta: 32.62, cam, mov: se_va })
    const PUNTEADO = '#f4f2ef'
    // Fila de arriba.
    cuadro(g, 'llamada', [0, -60, 228, 179], OSCURO)
    linea(g, 'llamada: nombre', 'PROD   Customer Support Agent', 13, 18, 8, '#c9c9cf', { peso: 500 })
    mono(g, 'llamada: tono', '[sympathetic]', 13, 38, 8, '#e05f9a')
    linea(g, 'llamada: mensaje 1', 'I am so sorry you’re dealing with', 82, 38, 8.5, BLANCO)
    linea(g, 'llamada: mensaje 2', 'that. I can definitely help you', 13, 50, 8.5, BLANCO)
    mono(g, 'llamada: LLM', 'LLM 387 MS', 13, 92, 6.5, '#8a8a90')
    cuadro(g, 'tinta de arriba', [228, -60, 573, 47], AZUL_GRIS)
    cuadro(g, 'punteado 1', [228, 47, 324, 179], PUNTEADO)
    cuadro(g, 'evaluación', [324, 47, 573, 179], OSCURO)
    g.icono('evaluación: marca', 'icon-circle-check', { x: x9(344), y: y9(64), lado: a9(10), color: '#7ad08a' })
    mono(g, 'evaluación: título', 'EVALUATION SUCCEEDED', 357, 64, 7.5, BLANCO, { peso: 600 })
    mono(g, 'evaluación: criterio 1', 'CRITERION 1: THE AGENT OFFERED EMAIL AND ORDER NUMBER\n             AFTER THE ACCOUNT LOOKUP FAILED.', 338, 90, 5.8, '#8a8a90', { entrelineado: 1.4 })
    mono(g, 'evaluación: criterio 2', 'CRITERION 2: THE CUSTOMER WAS VERIFIED, RECEIVED A\n             WHATSAPP', 338, 115, 5.8, '#8a8a90', { entrelineado: 1.4 })
    corriendo(g, 'prueba facturación', 'RUNNING   TEST STATUS FOR BILLING AGENT', 325, 170, 168)
    cuadro(g, 'tinta estrecha', [573, 47, 633, 179], AZUL_GRIS)
    cuadro(g, 'letras', [573, -60, 960, 47], '#232325')
    mono(g, 'letras: patrón', 'E L E V E N A G E N T S  E L E V E N A G E N T S', 590, 14, 9, '#4a4a4e')
    corriendo(g, 'prueba compras', 'RUNNING   TEST STATUS FOR SHOPPING AGENT', 573, 39, 169)
    cuadro(g, 'punteado 2', [633, 47, 960, 179], '#fbfbfa')
    // Fila del medio.
    cuadro(g, 'punteado 3', [-60, 179, 228, 361], PUNTEADO)
    corriendo(g, 'prueba soporte', '⎇  TEST STATUS FOR SUPPORT AGENT', 80, 351, 148)
    cuadro(g, 'tinta azul', [228, 179, 324, 361], AZUL_GRIS)
    cuadro(g, 'tinta rosa', [324, 179, 633, 361], ROSA)
    cuadro(g, 'pruebas', [633, 179, 1020, 361], OSCURO)
    g.icono('pruebas: marca', 'icon-circle-check', { x: x9(711), y: y9(199), lado: a9(10), color: '#e8e8ea' })
    mono(g, 'pruebas: título', 'PASSED', 724, 199, 7, BLANCO, { peso: 600 })
    mono(g, 'pruebas: cuenta', '5/5  ⌃', 873, 199, 7, '#7ad08a')
    const runs = ['RUN_2701KYNWP4CDE27HKGFTGFJHBFJX', 'TRUN_5901KYNWP4CFFVBV07SW41R1B3WN', 'TRUN_4701KYNWP4CHEFTACWSNBXRDS12E', 'TRUN_0601KYNWP4CGE168EP4613ZYFZ7S', 'TRUN_0501YYWVP2CTY44TES2143ZRTZ5N', 'TRUN_9501KYNWP4CEF1CBZEYSY69K3RD3']
    runs.forEach((run, i) => {
      const y = 224 + i * 22.8
      g.icono(`pruebas: estado ${i + 1}`, i ? 'icon-loader-circle' : 'icon-circle-check', { x: x9(711), y: y9(y), lado: a9(10), color: i ? '#9a9aa0' : BLANCO })
      mono(g, `pruebas: ${run}`, run, 724, y, 7.5, i ? '#6a6a70' : BLANCO)
    })
    // Fila de abajo.
    cuadro(g, 'tinta verde', [-60, 361, 228, 600], VERDE)
    g.forma('mejorar', { x: x9(111), y: y9(454.5), ancho: a9(120), alto: a9(27), esquinas: 0.3, color: '#ffffff' })
    g.icono('mejorar: icono', 'icon-loader', { x: x9(64), y: y9(454.5), lado: a9(10), color: '#2a2a2e' })
    linea(g, 'mejorar: texto', 'Improve response', 74, 454.5, 9, '#1a1a1c', { peso: 500 })
    cuadro(g, 'blanco', [228, 361, 324, 600], '#fbfbfa')
    cuadro(g, 'tinta marina', [324, 361, 1020, 600], MARINO)
    corriendo(g, 'prueba frustrado', 'RUNNING   FRUSTRATED CUSTOMER WITH RECURRING ISSUE', 324, 369, 214)
  })
  // La tarjeta rosa en su marco (32,6 → 33,5), que se encoge hasta ser la esfera.
  rejilla(R, 'Escena 14: rejilla', 33.2, T1, { 'Zoom en el tiempo': '0:1.1 2.1:1.2', Celda: 0.45, Lente: 0.73, Hueco: 0, Esquinas: 0.14, Línea: '#dedbd5', Grosor: 1.2, Fondo: '#f2f0ec' }, { claves: [{ en: 33.2, opacidad: 0 }, { en: 33.5, opacidad: 1 }] })
  R.compuesto('Tarjeta rosa', () => {
    const g = ui.grupo('Tarjeta rosa', { en: 32.55, hasta: 33.55, ancla: [0.5, 0.5], mov: [[32.55, { opacidad: 0 }, 'suave'], [32.7, { opacidad: 1 }], [33.05, { escala: 1 }, 'arranca'], [33.5, { escala: 0.2, opacidad: 0 }]] })
    g.forma('marco', { x: 0.5, y: 0.5, ancho: a9(570), alto: a9(390), esquinas: 0.12, color: '#f1efeb', borde: '#d8d5cf', grosor: a9(1), vacia: true })
    g.capa('tinta', { ...tintaCapa(ROSA[0], { ...ROSA[1], 'Caja: ancho (0 = todo el cuadro)': a9(345), 'Caja: alto': a9(222), 'Caja: esquinas': a9(26), Suavidad: 0 }), x: 0.5, y: 0.5 })
  })
  // La esfera, los puntos que se dispersan y la píldora «Ask Architect».
  R.compuesto('Esfera', () => {
    const g = ui.grupo('Esfera', { en: 33.3, hasta: T1 })
    g.forma('esfera', { forma: 'circle', x: 0.5, y: 0.5, ancho: a9(78), alto: a9(78), color: '#f6d3df', color2: '#9a1656', relleno: 'radial', propio: [[33.3, { escala: 1.8, opacidad: 0 }, 'frena'], [33.55, { escala: 1, opacidad: 1 }], [34.3, { escala: 0.58 }, 'frena'], [34.55, { escala: 0.58, dx: 0 }, 'frena'], [34.8, { escala: 0.3, dx: x9(348 - 480) }]] })
    const sitios = [[300, 110], [410, 160], [560, 120], [690, 180], [780, 250], [250, 260], [350, 330], [620, 330], [720, 390], [430, 420], [540, 460], [200, 380], [820, 150], [150, 180], [860, 400], [500, 80]]
    sitios.forEach(([px, py], i) => {
      const d = 3 + (i % 3)
      g.forma(`punto ${i + 1}`, { x: x9(480), y: y9(270), ancho: a9(d), alto: a9(d), color: '#1a1a1a', propio: [[33.35, { opacidad: 0, dx: 0, dy: 0 }, 'frena'], [33.45, { opacidad: 1 }], [33.9, { dx: x9(px - 480), dy: y9(py - 270), opacidad: 1 }, 'suave'], [34.2, { opacidad: 0, dx: x9((px - 480) * 1.15), dy: y9((py - 270) * 1.15) }]] })
    })
    const abre = [[34.5, { escala: 0.15, opacidad: 0 }, 'frena'], [34.6, { opacidad: 1 }], [34.8, { escala: 1 }]]
    const pildora = ui.grupo('Ask Architect', { en: 34.5, hasta: T1, ancla: [0.5, 0.5], mov: abre })
    pildora.forma('fondo', { x: 0.5, y: 0.5, ancho: a9(306), alto: a9(48), esquinas: 1, color: '#ffffff', propiedades: { sombra: { color: '#0000001a', suavidad: 0.02, y: 0.006 } } })
    linea(pildora, 'texto', 'Ask Architect', 375, 270, 19, '#1a1a1c', { peso: 500 })
    pildora.icono('micrófono', 'icon-mic', { x: x9(522), y: y9(270), lado: a9(14), color: '#6a6a70' })
    pildora.forma('atajo', { x: x9(558), y: y9(270), ancho: a9(24), alto: a9(20), esquinas: 0.25, color: '#f0f0f2' })
    pildora.texto('atajo: texto', '⌘K', { x: x9(558), y: y9(270), letra: a9(9), color: '#6a6a70', fuente: INTER, peso: 500 })
    pildora.texto('cerrar', '×', { x: x9(615), y: y9(269), letra: a9(17), color: '#8a8a90', fuente: INTER, peso: 400 })
  })
}

/** Un documento que cae en la caja (PDF o DOC). */
function documento(g, parte, tipo, cx, en) {
  const color = tipo === 'DOC' ? '#1f6fd6' : '#d42a20'
  const cae = [[en, { dx: x9(150 - cx), dy: y9(162 - 217), escala: 1.4, opacidad: 0 }, 'frena'], [r4(en + 0.08), { opacidad: 1 }], [r4(en + 0.4), { dx: 0, dy: 0, escala: 1 }]]
  g.forma(`${parte}: marco`, { x: x9(cx), y: y9(217), ancho: a9(37), alto: a9(44), esquinas: 0.2, color: '#ffffff', borde: '#e6e6e8', grosor: a9(1), en, propio: cae })
  g.forma(`${parte}: hoja`, { x: x9(cx), y: y9(217), ancho: a9(26), alto: a9(32), esquinas: 0.12, color, en, propio: cae })
  g.texto(`${parte}: tipo`, tipo, { x: x9(cx), y: y9(220), letra: a9(9.5), color: '#ffffff', fuente: INTER, peso: 600, en, propio: cae })
}

/** Unas palabras que aparecen una a una (dictado), de `en` a `fin`. */
function dicta(g, parte, texto, izq, y, en, fin) {
  const n = texto.split(/\s+/).length
  linea(g, parte, texto, izq, y, 15.5, '#1a1a1c', { en, entrada: 'fade|word|forward', tiempoAnim: r4(fin - en), ajustes: { entrada: { escalonado: r4((fin - en - 0.12) / Math.max(1, n - 1)), curva: 'linear' } } })
}

/** Escena 15 (35,367 → 44,767): la caja de chat sobre tinta rosa (medida a 43,5). */
function escena15(R, ui) {
  const T0 = 35.367
  const T1 = 44.767
  R.capa({ tipo: 'forma', nombre: 'Escena 15: fondo', forma: 'rect', x: 0.5, y: 0.5, ancho: 1.9, alto: 1.1, color: '#f4f2f0', en: T0, hasta: T1, pista: 1 })
  const cam = ui.camara([[T0, 0.5, 0.5, 0.93, 'frena'], [35.7, 0.5, 0.5, 1.0]])
  R.compuesto('Dictado', () => {
    const fondo = ui.grupo('Dictado', { en: T0, hasta: T1, cam })
    fondo.capa('tinta rosa', { ...tintaCapa(['#cdb0bb', '#240210', '#6a0f38', '#e6d6dc'], { 'Caja: ancho (0 = todo el cuadro)': a9(936), 'Caja: alto': a9(518), 'Caja: esquinas': a9(12), Suavidad: 0, 'Ángulo de las vetas': -30, 'Centro de la tinta': { x: 0.08, y: 0.6 }, 'Cantidad de tinta': 2.3, Velocidad: 0.04 }), x: 0.5, y: 0.5 })
    // La caja crece al llegar los documentos (39,65 → 40,0): sube su borde de arriba y baja el de abajo.
    const crece = (desde, hasta) => [[39.65, a9(desde)], [40.0, a9(hasta), [0.16, 1, 0.3, 1]]]
    fondo.forma('caja', { x: 0.5, y: y9(267), ancho: a9(540), alto: a9(102), esquinas: 0.2, color: '#ffffff', animar: { ancho: crece(540, 568), alto: crece(102, 184) }, propiedades: { sombra: { color: '#3a0a201a', suavidad: 0.03, y: 0.01 } } })
    linea(fondo, 'sugerencia', 'Ask Architect anything... Type @ to reference, / for commands', 225, 246, 13.5, '#b4b4ba', { hasta: 37.3 })
    // La fila de abajo, que baja con la caja.
    const baja = [[39.65, { dy: y9(-42) }, 'frena'], [40.0, { dy: 0 }]]
    const fila = ui.grupo('Dictado', { en: T0, hasta: T1, cam })
    fila.texto('más', '+', { x: x9(225), y: y9(330), letra: a9(20), color: '#1a1a1c', fuente: INTER, peso: 300, propio: baja })
    linea(fila, 'Hold', 'Hold', 501, 330, 15.5, '#a0a0a6', { propio: baja })
    fila.forma('tecla 1', { x: x9(554.5), y: y9(330), ancho: a9(23), alto: a9(22), esquinas: 0.25, color: '#f0f0f2', propio: baja })
    fila.texto('tecla 1: texto', '⌘', { x: x9(554.5), y: y9(330), letra: a9(11), color: '#7a7a80', fuente: INTER, peso: 500, propio: baja })
    fila.forma('tecla 2', { x: x9(579), y: y9(330), ancho: a9(12), alto: a9(22), esquinas: 0.25, color: '#f0f0f2', propio: baja })
    linea(fila, 'to dictate', 'to dictate', 596, 330, 15.5, '#a0a0a6', { propio: baja })
    fila.icono('micrófono', 'icon-mic', { x: x9(693), y: y9(330), lado: a9(15), color: '#6a6a70', hasta: 37.3, propio: baja })
    fila.forma('parar', { forma: 'circle', x: x9(693), y: y9(330), ancho: a9(34), alto: a9(34), color: '#111111', en: 37.3, propio: baja })
    fila.forma('parar: cuadro', { x: x9(693), y: y9(330), ancho: a9(10), alto: a9(10), esquinas: 0.2, color: '#ffffff', en: 37.3, propio: baja })
    fila.forma('enviar', { forma: 'circle', x: x9(735), y: y9(330), ancho: a9(34), alto: a9(34), color: '#111111', propio: baja })
    fila.icono('enviar: flecha', 'icon-arrow-up', { x: x9(735), y: y9(330), lado: a9(16), color: '#ffffff', propio: baja })
  })
  R.compuesto('Dictado: texto', () => {
    const g = ui.grupo('Dictado', { en: T0, hasta: T1, cam, mov: [[39.65, { dy: y9(-17) }, 'frena'], [40.0, { dy: 0 }]] })
    dicta(g, 'frase 1', 'I need an agent that can set appointments and answer questions. See', 215, 263, 37.35, 40.75)
    dicta(g, 'frase 2', 'the docs I’m sharing.', 215, 285, 40.9, 41.9)
    dicta(g, 'frase 3', 'Oh - and about half of our callers', 381, 285, 42.35, 43.4)
    dicta(g, 'frase 4', 'prefer Spanish.', 616, 285, 43.75, 44.25)
    const docs = ui.grupo('Documentos', { en: 39.55, hasta: T1, cam })
    documento(docs, 'PDF 1', 'PDF', 234.5, 39.55)
    documento(docs, 'PDF 2', 'PDF', 281.5, 40.4)
    documento(docs, 'DOC', 'DOC', 327.5, 41.6)
  })
}

export function escenas14y15(R, ui) {
  escena14(R, ui)
  escena15(R, ui)
}
