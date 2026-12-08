/**
 * Escenas 16 a 19 (44,767 → 50,6): los ajustes de idioma vistos de cerca, el «System prompt» que se escribe, la
 * interfaz entera que se aleja en su marco y «to the standards you set» sobre la rejilla oscura. Medidas en 960×540.
 */
import { x9, y9, a9, r4, INTER, rejilla } from './comun.mjs'

const TINTA = '#1a1a1c'
const GRIS_T = '#6b6b70'

function linea(g, parte, texto, izq, y, letra, color, extra = {}) {
  g.texto(parte, texto, { izquierda: x9(izq), y: y9(y), letra: a9(letra), color, fuente: INTER, peso: 400, ...extra })
}
const aparece = (en, dura = 0.25) => ({ en: r4(en), entrada: 'fade|all|forward', tiempoAnim: dura })
/** Palabra a palabra, de `en` a `fin`. */
function porPalabras(texto, en, fin) {
  const n = texto.split(/\s+/).length
  return { en: r4(en), entrada: 'fade|word|forward', tiempoAnim: r4(fin - en), ajustes: { entrada: { escalonado: r4((fin - en - 0.1) / Math.max(1, n - 1)), curva: 'linear' } } }
}
/** Una bandera redonda hecha con dos colores. */
function bandera(g, parte, x, y, arriba, abajo, extra = {}) {
  g.forma(parte, { forma: 'circle', x: x9(x), y: y9(y), ancho: a9(26), alto: a9(26), color: arriba, color2: abajo, relleno: 'degradado', angulo: 90, ...extra })
}

/** Escena 16 (44,767 → 46,0): «Agent language» con English y Spanish; la vista se desliza a la derecha. */
function escena16(R, ui) {
  const T0 = 44.767
  const T1 = 46.0
  R.capa({ tipo: 'forma', nombre: 'Escena 16: fondo', forma: 'rect', x: 0.5, y: 0.5, ancho: 1.9, alto: 1.1, color: '#fcfcfc', en: T0, hasta: T1, pista: 1 })
  R.compuesto('Idioma', () => {
    const g = ui.grupo('Idioma', { en: T0, hasta: T1, mov: [[T0, { dx: x9(-56) }, 'lineal'], [45.5, { dx: x9(-12) }, 'frena'], [45.95, { dx: 0 }]] })
    g.forma('borde del menú', { x: x9(128), y: y9(270), ancho: a9(1.2), alto: 1.2, color: '#ececee' })
    g.forma('selector', { x: x9(450), y: y9(4), ancho: a9(548), alto: a9(52), esquinas: 0.2, color: '#ffffff', borde: '#e4e4e8', grosor: a9(1.2) })
    g.icono('selector: flecha', 'icon-chevron-down', { x: x9(699), y: y9(8), lado: a9(15), color: '#9a9aa0' })
    g.forma('ajustes', { x: x9(768), y: y9(4), ancho: a9(52), alto: a9(52), esquinas: 0.2, color: '#ffffff', borde: '#e4e4e8', grosor: a9(1.2) })
    g.icono('ajustes: icono', 'icon-settings', { x: x9(768), y: y9(8), lado: a9(17), color: '#2a2a2e' })
    linea(g, 'título', 'Agent language', 177, 108, 23, TINTA, { peso: 500 })
    linea(g, 'explicación 1', 'Choose the default language the agent', 177, 153, 21.5, GRIS_T)
    linea(g, 'explicación 2', 'will communicate in.', 177, 189, 21.5, GRIS_T)
    // La lista crece de una fila a dos (45,0 → 45,15): baja su borde de abajo.
    const crece = [[44.97, a9(72)], [45.15, a9(145), [0.16, 1, 0.3, 1]]]
    g.forma('lista', { x: x9(487.5), y: y9(294.5), ancho: a9(621), alto: a9(145), esquinas: 0.07, color: '#ffffff', borde: '#e4e4e8', grosor: a9(1.2), animar: { alto: crece }, propio: [[44.97, { dy: y9(-36.5) }, 'frena'], [45.15, { dy: 0 }]] })
    g.forma('Spanish: resalte', { x: x9(487.5), y: y9(333), ancho: a9(619), alto: a9(70), esquinas: 0.06, color: '#eef6fa', en: 45.0, propio: [[45.0, { opacidad: 0 }, 'suave'], [45.15, { opacidad: 1 }], [45.45, { opacidad: 1 }, 'suave'], [45.85, { opacidad: 0 }]] })
    bandera(g, 'English: bandera', 202, 261, '#3d5fae', '#c8363f')
    linea(g, 'English', 'English', 225, 261, 20.5, TINTA, { peso: 500 })
    g.forma('Default', { x: x9(378), y: y9(261), ancho: a9(78), alto: a9(25), esquinas: 0.3, color: '#f1f1f3' })
    linea(g, 'Default: texto', 'Default', 351, 261, 14.5, '#7a7a80', { peso: 500 })
    g.icono('English: flecha', 'icon-chevron-right', { x: x9(774), y: y9(261), lado: a9(15), color: '#a0a0a6' })
    g.forma('separador', { x: x9(487.5), y: y9(297), ancho: a9(621), alto: a9(1), color: '#ececee', en: 45.0, ...aparece(45.0, 0.15) })
    const sp = aparece(45.0, 0.35)
    bandera(g, 'Spanish: bandera', 202, 333, '#c8363f', '#f2c230', sp)
    linea(g, 'Spanish', 'Spanish', 225, 333, 20.5, TINTA, { peso: 500, ...sp })
    g.icono('Spanish: flecha', 'icon-chevron-right', { x: x9(774), y: y9(333), lado: a9(15), color: '#a0a0a6', ...sp })
    const llm = aparece(45.05, 0.4)
    linea(g, 'LLM', 'LLM', 177, 459, 23, TINTA, { peso: 500, ...llm })
    linea(g, 'LLM: explicación', 'Select which provider and model to use for the LLM.', 177, 498, 21.5, GRIS_T, llm)
  })
}

const PARRAFO_1 = ['You are answering inbound calls for Lakeside Veterinary Clinic. You are warm,', 'patient, and efficient, and you speak like a real person on the phone. Your main', 'job is to book, reschedule, and cancel appointments using the clinic calendar,', 'and to answer common questions about hours, pricing, and prep from the clinic docs.']
const PARRAFO_2 = ['Greet callers in English and switch to Spanish immediately if the caller prefers it.', 'Before offering times, ask for the pet’s name, species, and the reason for the', 'visit. Confirm the date and time back to the caller before booking.']

/** Escena 17 (46,0 → 47,05): «Agent» y el «System prompt» que se escribe línea a línea. */
function escena17(R, ui) {
  const T0 = 46.0
  const T1 = 47.05
  R.capa({ tipo: 'forma', nombre: 'Escena 17: fondo', forma: 'rect', x: 0.5, y: 0.5, ancho: 1.9, alto: 1.1, color: '#fcfcfc', en: T0, hasta: T1, pista: 1 })
  R.compuesto('Prompt', () => {
    const g = ui.grupo('Prompt', { en: T0, hasta: T1, ancla: [0.07, 0.18], mov: [[T0, { escala: 1.06 }, 'frena'], [46.95, { escala: 1 }]] })
    linea(g, 'pestañas', 'Workflow      Branches      Voice      Tools      Dashboard      Analysis      Tests      Security', 190, 5, 15, '#8a8a90')
    linea(g, 'Agent', 'Agent', 64, 96, 62, '#111111', { espaciado: -0.02 })
    linea(g, 'System prompt', 'System prompt', 66, 183, 14.5, TINTA, { peso: 500 })
    g.icono('System prompt: ayuda', 'icon-info', { x: x9(170), y: y9(184), lado: a9(10), color: '#9a9aa0' })
    g.forma('varita', { x: x9(909), y: y9(183), ancho: a9(30), alto: a9(30), esquinas: 0.2, color: '#ffffff', borde: '#e4e4e8', grosor: a9(1) })
    g.icono('varita: icono', 'icon-wand-sparkles', { x: x9(909), y: y9(183), lado: a9(14), color: '#4a4a50' })
    g.forma('caja', { x: x9(501), y: y9(420), ancho: a9(870), alto: a9(426), esquinas: 0.025, color: '#fafafa', borde: '#e8e8ea', grosor: a9(1.2) })
    g.icono('caja: ampliar', 'icon-maximize-2', { x: x9(906), y: y9(236), lado: a9(13), color: '#a0a0a6' })
    PARRAFO_1.forEach((texto, i) => {
      const en = r4(46.07 + i * 0.1)
      linea(g, `párrafo 1: línea ${i + 1}`, texto, 81, 240 + i * 33, 20.8, '#2a2a2e', porPalabras(texto, en, r4(en + 0.28)))
    })
    PARRAFO_2.forEach((texto, i) => {
      const en = r4(46.6 + i * 0.05)
      linea(g, `párrafo 2: línea ${i + 1}`, texto, 81, 390 + i * 33, 20.8, '#2a2a2e', { ...porPalabras(texto, en, r4(en + 0.12)), colorClaves: { color: [[46.6, '#c4c4c8'], [47.0, '#c4c4c8'], [47.06, '#2a2a2e']] } })
    })
  })
}

/** Una línea gris de relleno (texto de la interfaz pequeña que no se lee). */
function renglon(g, parte, izq, y, ancho, color = '#c9c9cd') {
  g.forma(parte, { x: x9(izq + ancho / 2), y: y9(y), ancho: a9(ancho), alto: a9(3.2), esquinas: 0.5, color })
}

/** Escena 18 (47,05 → 48,4): la interfaz entera en su tarjeta, que se aleja, se tiñe de azul y queda en un marco. */
function escena18(R, ui) {
  const T0 = 47.05
  const T1 = 48.4
  R.capa({ tipo: 'forma', nombre: 'Escena 18: fondo', forma: 'rect', x: 0.5, y: 0.5, ancho: 1.9, alto: 1.1, color: '#f3f3f3', color2: '#cfcfd1', relleno: 'radial', en: T0, hasta: T1, pista: 1 })
  // De muy cerca («Agent» donde estaba en la escena 17) a entera (47,3), y al final se encoge en el marco (48,25 → 48,4).
  const mov = [[T0, { escala: 3.05, dx: x9(482), dy: y9(318) }, 'frena'], [47.32, { escala: 1, dx: 0, dy: 0 }], [48.22, { escala: 0.985, opacidad: 1 }, 'arranca'], [48.36, { escala: 0.83, opacidad: 0 }]]
  R.compuesto('Interfaz entera', () => {
    const g = ui.grupo('Interfaz entera', { en: T0, hasta: T1, ancla: [0.5, 0.5], mov })
    g.forma('tarjeta', { x: x9(486), y: y9(279), ancho: a9(612), alto: a9(456), esquinas: 0.02, color: '#ffffff', propiedades: { sombra: { color: '#0000001f', suavidad: 0.03, y: 0.008 } } })
    linea(g, 'cabecera', 'Support Agent  ·  agent_01jxcrm7nae7ka3g1e1xptxyh4', 198, 69, 6.5, '#6a6a70')
    linea(g, 'Preview agent', 'Preview agent', 650, 69, 6.5, TINTA, { peso: 500 })
    g.forma('Publish', { x: x9(757), y: y9(69), ancho: a9(36), alto: a9(14), esquinas: 0.2, color: '#111111' })
    linea(g, 'Publish: texto', 'Publish', 745, 69, 6, '#ffffff', { peso: 500 })
    linea(g, 'pestañas', 'Agent     Workflow     Branches     Voice     Tools     Dashboard     Analysis     Tests     Security', 198, 84, 5.5, '#8a8a90')
    g.forma('pestañas: línea', { x: x9(486), y: y9(92), ancho: a9(588), alto: a9(0.8), color: '#ececee' })
    linea(g, 'Agent', 'Agent', 203, 123, 16, '#111111')
    g.forma('Personality', { x: x9(225), y: y9(153), ancho: a9(40), alto: a9(12), esquinas: 0.3, color: '#f1f1f3' })
    linea(g, 'tipos', 'Personality       Goal       Environment       Guardrails       Tools', 208, 153, 5.5, '#4a4a50')
    const p = [[180, 330], [192, 335], [204, 320], [216, 210], [240, 330], [252, 335], [264, 180], [288, 330], [300, 330], [312, 220]]
    p.forEach(([y, ancho], i) => renglon(g, `prompt ${i + 1}`, 210, y, ancho, i === 6 || i === 9 ? '#b8d8ec' : '#cfcfd3'))
    linea(g, 'Add variable', '+  Add variable', 210, 339, 6, '#4a4a50', { peso: 500 })
    linea(g, 'First message', 'First message', 204, 381, 7, TINTA, { peso: 500 })
    renglon(g, 'First message: texto 1', 204, 393, 250)
    renglon(g, 'First message: texto 2', 204, 402, 150)
    g.forma('First message: caja', { x: x9(380), y: y9(438), ancho: a9(352), alto: a9(36), esquinas: 0.08, color: '#fafafa', borde: '#e8e8ea', grosor: a9(0.8) })
    // La columna de la derecha.
    linea(g, 'Voice', 'Voice', 600, 159, 7, TINTA, { peso: 500 })
    renglon(g, 'Voice: texto', 600, 170, 150)
    g.forma('Voice: fila', { x: x9(682), y: y9(192), ancho: a9(164), alto: a9(18), esquinas: 0.15, color: '#ffffff', borde: '#e8e8ea', grosor: a9(0.8) })
    linea(g, 'Voice: Maria', 'Maria - Calm and friendly', 612, 192, 5.8, TINTA)
    linea(g, 'LLM', 'LLM', 600, 222, 7, TINTA, { peso: 500 })
    g.forma('LLM: fila', { x: x9(682), y: y9(244), ancho: a9(164), alto: a9(18), esquinas: 0.15, color: '#ffffff', borde: '#e8e8ea', grosor: a9(0.8) })
    linea(g, 'LLM: modelo', 'GPT 4o', 606, 244, 5.8, TINTA)
    linea(g, 'Agent language', 'Agent language', 600, 270, 7, TINTA, { peso: 500 })
    renglon(g, 'Agent language: texto', 600, 281, 130)
    g.forma('Agent language: lista', { x: x9(682), y: y9(321), ancho: a9(164), alto: a9(40), esquinas: 0.1, color: '#ffffff', borde: '#e8e8ea', grosor: a9(0.8) })
    linea(g, 'Agent language: English', 'English  Default', 610, 311, 5.8, TINTA)
    linea(g, 'Agent language: Spanish', 'Spanish', 610, 331, 5.8, TINTA)
    // El velo azul (48,0 → 48,25).
    g.forma('velo azul', { x: x9(486), y: y9(279), ancho: a9(612), alto: a9(456), esquinas: 0.02, color: '#cfe6f2', en: 47.95, propio: [[47.95, { opacidad: 0 }, 'suave'], [48.2, { opacidad: 0.6 }]] })
  })
  // El marco que queda (48,25 → 48,4) y los cuatro puntos de las esquinas.
  R.compuesto('Marco', () => {
    const g = ui.grupo('Marco', { en: 48.22, hasta: T1 })
    g.forma('marco', { x: x9(493), y: y9(271), ancho: a9(525), alto: a9(375), esquinas: 0.05, color: '#00000000', borde: '#3a3a3c', grosor: a9(1.2), vacia: true, propio: [[48.22, { opacidad: 0, escala: 1.16 }, 'frena'], [48.36, { opacidad: 1, escala: 1 }]] })
    for (const [px, py] of [[156, 30], [836, 30], [156, 528], [836, 528]]) g.forma(`punto ${px}-${py}`, { x: x9(px), y: y9(py), ancho: a9(4), alto: a9(4), color: '#1a1a1a' })
  })
}

/** Escena 19 (48,4 → 50,6): «to the standards you set» sobre la rejilla oscura, palabra a palabra de gris a blanco. */
function escena19(R, ui) {
  const T0 = 48.4
  const T1 = 50.6
  R.capa({ tipo: 'forma', nombre: 'Escena 19: fondo', forma: 'rect', x: 0.5, y: 0.5, ancho: 1.9, alto: 1.1, color: '#0b0c0d', en: T0, hasta: T1, pista: 1 })
  rejilla(R, 'Escena 19: rejilla', T0, T1, { 'Zoom en el tiempo': '0:0.75 1.4:0.62 2.2:0.6', Celda: 0.45, Lente: 0.73, Hueco: 0, Esquinas: 0.14, Línea: '#202226', Grosor: 1.3, Fondo: '#0b0c0d' }, { claves: [{ en: T0, opacidad: 0 }, { en: 48.9, opacidad: 1 }] })
  R.compuesto('Estándares', () => {
    const g = ui.grupo('Estándares', { en: T0, hasta: T1, ancla: [0.5, 0.5], mov: [[T0, { escala: 1.18, opacidad: 1 }, 'frena'], [49.7, { escala: 1 }, 'suave'], [50.42, { escala: 0.96, opacidad: 1 }], [50.5, { opacidad: 0 }]] })
    g.forma('marco', { x: 0.5, y: y9(273), ancho: a9(375), alto: a9(288), esquinas: 0.07, color: '#00000000', borde: '#34363a', grosor: a9(1.2), vacia: true, propio: [[T0, { opacidad: 1 }, 'suave'], [48.95, { opacidad: 0 }]] })
    const GRIS_O = '#55575b'
    const BLANCO = '#f2f2f2'
    const APAGADO = '#45474b'
    // La frase entera en gris y, encima, sus comienzos en blanco que se funden uno tras otro: así el espaciado es
    // siempre el de una sola línea.
    const FRASE = 'to the standards you set'
    linea(g, 'frase gris', FRASE, 257, 270, 41, GRIS_O, { espaciado: -0.02, colorClaves: { color: [[50.2, GRIS_O], [50.4, APAGADO]] } })
    const blanco = (parte, texto, en, hasta) => linea(g, parte, texto, 257, 270, 41, BLANCO, { espaciado: -0.02, en, hasta, propio: [[en, { opacidad: 0 }, 'suave'], [r4(en + 0.3), { opacidad: 1 }], [50.2, { opacidad: 1 }, 'suave'], [50.4, { opacidad: 0 }]] })
    blanco('to the', 'to the', 48.6, 49.2)
    blanco('to the standards', 'to the standards', 48.9, 49.8)
    blanco('frase blanca', FRASE, 49.5, T1)
  })
  // El cuadro gris que será la primera foto (50,45 → 50,6).
  R.capa({ tipo: 'forma', nombre: 'Escena 19: cuadro gris', forma: 'rect', x: x9(484), y: y9(277), ancho: a9(177), alto: a9(177), esquinas: 0.12, color: '#8c8c8c', en: 50.45, hasta: T1, claves: [{ en: 50.45, escala: 0.55, opacidad: 0 }, { en: 50.55, escala: 1, opacidad: 1 }], curva: 'frena' })
}

export function escenas16a19(R, ui) {
  escena16(R, ui)
  escena17(R, ui)
  escena18(R, ui)
  escena19(R, ui)
}
