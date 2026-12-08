/**
 * Escenas 6 a 9 (15,5 → 20,933): la barra de iconos que nace de un solo icono entre líneas finas, la lista de pasos
 * del procedimiento, «Reject / Approve» con el ratón y el primer collage (la llamada, la tinta con el teléfono y los
 * rótulos de máquina).
 */
import { X, Y, A, x9, y9, a9, r4, INTER, MONO, NEGRO, escribe, tintaCapa } from './comun.mjs'

/** Los cinco tipos de paso: icono, fondo y color (Tell, Ask, Tool, Say, If). */
const TIPOS = {
  Tell: ['icon-message-square', '#f1e6fb', '#8b2fd6'],
  Ask: ['icon-circle-question-mark', '#e2f0fb', '#1f7dbf'],
  Tool: ['icon-wrench', '#fdecdc', '#d8641a'],
  Say: ['icon-quote', '#ddf3e3', '#2b9a4e'],
  If: ['icon-shapes', '#fde2e8', '#d6244c'],
}
const ORDEN = ['Tell', 'Ask', 'Tool', 'Say', 'If']

/** Escena 6 (15,4 → 16,35): un icono crece entre cuatro líneas y salen los otros cuatro debajo. */
function escena6(R, ui) {
  const T0 = 15.4
  const T1 = 16.35
  R.capa({ tipo: 'forma', nombre: 'Escena 6: fondo', forma: 'rect', x: 0.5, y: 0.5, ancho: 1.9, alto: 1.1, color: '#fafafa', en: T0, hasta: T1, pista: 1 })
  R.compuesto('Barra de iconos', () => {
    const g = ui.grupo('Barra de iconos', { en: T0, hasta: T1 })
    // Las líneas: se abren a lo ancho con el primer icono y luego a lo alto con la columna.
    const v = [[T0, 610, 668], [15.53, 552, 726], [15.7, 552, 726], [15.8, 570, 714], [15.93, 576, 705], [16.13, 582, 702]]
    const h = [[T0, 268, 451], [15.7, 268, 451], [15.8, 238, 482], [15.93, 113, 601], [16.13, 100, 613]]
    const mueve = (claves, lado, eje) => claves.map(([t, a, b]) => [t, { [eje === 'x' ? 'dx' : 'dy']: (eje === 'x' ? X : Y)((lado ? b : a) - (lado ? claves[0][2] : claves[0][1])) }, 'frena'])
    for (const [lado, nombre] of [[0, 'izquierda'], [1, 'derecha']]) {
      g.forma(`línea ${nombre}`, { x: X(lado ? v[0][2] : v[0][1]), y: 0.5, ancho: A(1.2), alto: 1.2, color: '#dcdcdc', propio: mueve(v, lado, 'x') })
    }
    for (const [lado, nombre] of [[0, 'arriba'], [1, 'abajo']]) {
      g.forma(`línea ${nombre}`, { x: 0.5, y: Y(lado ? h[0][2] : h[0][1]), ancho: 2, alto: A(1.2), color: '#dcdcdc', propio: mueve(h, lado, 'y') })
    }
    // Los puntos de los cruces siguen a las líneas.
    for (const [lx, nx] of [[0, 'i'], [1, 'd']]) {
      for (const [ly, ny] of [[0, 'a'], [1, 'b']]) {
        const tiempos = [...new Set([...v.map((k) => k[0]), ...h.map((k) => k[0])])].sort((a, b) => a - b)
        const en = (claves, t) => {
          let k = claves[0]
          for (const c of claves) if (c[0] <= t) k = c
          return k
        }
        const x0 = lx ? v[0][2] : v[0][1]
        const y0 = ly ? h[0][2] : h[0][1]
        g.forma(`punto ${nx}${ny}`, {
          x: X(x0), y: Y(y0), ancho: A(4), alto: A(4), color: NEGRO,
          propio: tiempos.map((t) => [t, { dx: X((lx ? en(v, t)[2] : en(v, t)[1]) - x0), dy: Y((ly ? en(h, t)[2] : en(h, t)[1]) - y0) }, 'frena']),
        })
      }
    }
    // El primer icono crece (15,4 → 15,53) y se encoge al llegar los demás, que salen de él hacia abajo.
    const filas = [162, 262, 366, 476, 583]
    ORDEN.forEach((tipo, i) => {
      const [icono, fondo, color] = TIPOS[tipo]
      const sale = i === 0 ? [[T0, { escala: 0.27 }, 'frena'], [15.53, { escala: 1 }], [15.75, { escala: 1, dy: 0 }, 'frena'], [15.93, { escala: 0.68, dy: Y(filas[0] - 360) }], [16.13, { escala: 0.63 }]] : [[15.78, { opacidad: 0, dy: Y(filas[0] - 360), escala: 0.68 }, 'frena'], [15.82, { opacidad: 1 }], [15.93, { dy: Y(filas[i] - 360) }], [16.13, { escala: 0.63 }]]
      g.forma(`${tipo}: fondo`, { x: X(640), y: Y(360), ancho: A(116), alto: A(116), esquinas: 0.22, color: fondo, en: i ? 15.78 : T0, propio: sale })
      g.icono(`${tipo}: icono`, icono, { x: X(640), y: Y(360), lado: A(66), color, en: i ? 15.78 : T0, propio: sale })
    })
  })
}

/** Una etiqueta de paso (Tell, Ask…) y, si la hay, su argumento en el color claro del mismo tipo. */
function etiqueta(g, parte, tipo, izq, y, { texto = tipo, arg, en, ancho } = {}) {
  const [icono, fondo, color] = TIPOS[tipo]
  const w = ancho ?? 32 + texto.length * 9.5
  const aparece = { en, entrada: 'fade|all|forward', tiempoAnim: 0.12 }
  g.forma(`${parte}: etiqueta`, { x: x9(izq + w / 2), y: y9(y), ancho: a9(w), alto: a9(32), esquinas: 0.25, color: fondo, ...aparece })
  g.icono(`${parte}: icono`, icono, { x: x9(izq + 17), y: y9(y), lado: a9(15), color, ...aparece })
  g.texto(`${parte}: tipo`, texto, { izquierda: x9(izq + 29), y: y9(y), letra: a9(17.5), color, fuente: INTER, peso: 500, ...aparece })
  if (!arg) return izq + w
  const [argTexto, argAncho] = arg
  g.forma(`${parte}: argumento`, { x: x9(izq + w + argAncho / 2), y: y9(y), ancho: a9(argAncho), alto: a9(32), esquinas: 0.12, color: fondo, opacidad: 0.45, ...aparece })
  g.texto(`${parte}: valor`, argTexto, { izquierda: x9(izq + w + 7), y: y9(y), letra: a9(17.5), color: '#9c8a80', fuente: INTER, peso: 400, ...escribe(argTexto, r4(en + 0.08), 130, 0.08) })
  return izq + w + argAncho
}

/** Escena 7 (16,35 → 17,9): la lista de pasos del procedimiento (medida a 17,4 s en 960×540). */
function escena7(R, ui) {
  const T0 = 16.35
  const T1 = 17.9
  R.capa({ tipo: 'forma', nombre: 'Escena 7: fondo', forma: 'rect', x: 0.5, y: 0.5, ancho: 1.9, alto: 1.1, color: '#ffffff', en: T0, hasta: T1, pista: 1 })
  const cam = ui.camara([[T0, x9(470), y9(300), 0.94, 'frena'], [17.0, x9(482), y9(272), 0.99, 'suave'], [T1, x9(482), y9(270), 1.0]])
  R.compuesto('Pasos', () => {
    const g = ui.grupo('Pasos', { en: T0, hasta: T1, cam })
    // La barra lateral y la caja de arriba.
    g.forma('lateral', { x: x9(60), y: y9(270), ancho: a9(206), alto: a9(620), color: '#f7f7f8' })
    g.forma('lateral: borde', { x: x9(163.5), y: y9(270), ancho: a9(1), alto: a9(620), color: '#e6e6e8' })
    g.texto('lateral: grupo', 'Refund processes', { derecha: x9(134), y: y9(79), letra: a9(17), color: '#3a3a3e', fuente: INTER, peso: 500 })
    g.forma('lateral: elegido', { x: x9(60), y: y9(137), ancho: a9(190), alto: a9(52), esquinas: 0.25, color: '#eef0f2' })
    g.texto('lateral: elegido texto', 'Alternate verification route', { derecha: x9(6), y: y9(137), letra: a9(17), color: '#1a1a1e', fuente: INTER, peso: 500 })
    g.icono('lateral: más', 'icon-ellipsis-vertical', { x: x9(128), y: y9(137), lado: a9(15), color: '#55555a' })
    g.forma('caja de arriba', { x: x9(543), y: y9(-40), ancho: a9(678), alto: a9(114), esquinas: 0.2, color: '#ffffff', borde: '#e2e2e4', grosor: a9(1.2) })
    g.texto('Steps', 'Steps', { izquierda: x9(204), y: y9(44), letra: a9(16), color: '#a0a0a6', fuente: INTER, peso: 400, en: T0, entrada: 'fade|all|forward', tiempoAnim: 0.2 })
    const num = (n, izq, y, en) => g.texto(`paso ${n}: número`, n, { izquierda: x9(izq), y: y9(y), letra: a9(17), color: '#a6a6ac', fuente: INTER, peso: 400, en, entrada: 'fade|all|forward', tiempoAnim: 0.15 })
    const frase = (parte, texto, izq, y, en, color = '#1a1a1e') => g.texto(`${parte}: texto`, texto, { izquierda: x9(izq), y: y9(y), letra: a9(17.5), color, fuente: INTER, peso: 400, ...escribe(texto, en, 140, 0.08) })
    const raya = (parte, y0, y1, en) => g.forma(parte, { x: x9(255), y: y9((y0 + y1) / 2), ancho: a9(1.4), alto: a9(y1 - y0), color: '#e2e2e4', en, entrada: 'fade|all|forward', tiempoAnim: 0.15 })

    num('1.', 204, 89, 16.4)
    etiqueta(g, 'paso 1', 'Tell', 237, 89, { en: 16.4, ancho: 72 })
    frase('paso 1', 'the customer you can verify them another way', 320, 89, 16.5)
    num('2.', 204, 138, 16.45)
    etiqueta(g, 'paso 2', 'Ask', 237, 138, { en: 16.45, ancho: 72 })
    frase('paso 2', 'for their email and order number', 321, 138, 16.6)
    num('3.', 204, 184, 16.5)
    etiqueta(g, 'paso 3', 'Tool', 237, 184, { en: 16.5, ancho: 79, arg: ['order_lookup', 128] })
    frase('paso 3', 'using the email and order number', 455, 184, 16.75)
    raya('paso 3: rama', 213, 252, 16.6)
    etiqueta(g, 'paso 3 si falla', 'If', 316, 232, { en: 16.6, ancho: 54, arg: ['Tool fails', 91] })
    frase('paso 3 si falla', 'tell them you are still checking and try once more', 474, 232, 16.85)
    num('4.', 204, 281, 16.55)
    etiqueta(g, 'paso 4', 'If', 237, 281, { en: 16.55, ancho: 54 })
    frase('paso 4', 'the order is found', 303, 281, 16.75)
    raya('paso 4: rama', 310, 400, 16.65)
    num('4.1.', 274, 328, 16.65)
    etiqueta(g, 'paso 4.1', 'Say', 317, 328, { en: 16.65, ancho: 73 })
    frase('paso 4.1', 'You’re verified, let’s get this sorted', 403, 328, 16.9)
    num('4.2.', 270, 379, 16.7)
    etiqueta(g, 'paso 4.2', 'Tool', 317, 379, { en: 16.7, ancho: 79, arg: ['send_whatsapp_confirmation', 268] })
    etiqueta(g, 'si no', 'If', 237, 428, { texto: 'Else if', en: 16.8, ancho: 93 })
    frase('si no', 'verification still fails', 343, 428, 17.0, '#a01a3c')
    raya('paso 4.3: rama', 455, 500, 16.9)
    num('4.3.', 270, 475, 16.9)
    etiqueta(g, 'paso 4.3', 'Tool', 317, 475, { en: 16.9, ancho: 79, arg: ['transfer to number', 176] })
    g.forma('Add step', { x: x9(299.5), y: y9(524), ancho: a9(125), alto: a9(34), esquinas: 0.3, color: '#ffffff', borde: '#dcdcde', grosor: a9(1.2), en: 17.0, entrada: 'fade|all|forward', tiempoAnim: 0.15 })
    g.texto('Add step: texto', '+  Add step', { x: x9(299.5), y: y9(524.5), letra: a9(16.5), color: '#1a1a1e', fuente: INTER, peso: 500, en: 17.0, entrada: 'fade|all|forward', tiempoAnim: 0.15 })
  })
}

/** Escena 8 (17,9 → 19,1): «Reject / Approve» muy de cerca y el ratón que aprueba (medido a 18,167 s). */
function escena8(R, ui) {
  const T0 = 17.9
  const T1 = 19.1
  R.capa({ tipo: 'forma', nombre: 'Escena 8: fondo', forma: 'rect', x: 0.5, y: 0.5, ancho: 1.9, alto: 1.1, color: '#f7f7f7', en: T0, hasta: T1, pista: 1 })
  const cam = ui.camara([[T0, X(660), Y(386), 1.07, 'frena'], [18.2, X(642), Y(373), 1.0, 'suave'], [T1, X(636), Y(370), 0.98]])
  const g = ui.grupo('Aprobar', { en: T0, hasta: T1, cam })
  g.forma('tarjeta de fuera', { x: X(354), y: Y(133), ancho: A(908), alto: A(666), esquinas: 0.12, color: '#fcfcfc', borde: '#e2e2e2', grosor: A(3) })
  g.forma('tarjeta de dentro', { x: X(332), y: Y(38), ancho: A(864), alto: A(476), esquinas: 0.16, color: '#ffffff', borde: '#e0e0e0', grosor: A(3) })
  g.texto('Reject', 'Reject', { x: X(392), y: Y(370), letra: A(44), color: '#1a1a1a', fuente: INTER, peso: 400 })
  g.forma('Approve: botón', { x: X(642), y: Y(373), ancho: A(252), alto: A(106), esquinas: 0.24, color: '#161616', colorClaves: { color: [[18.56, '#161616'], [18.62, '#3a2430'], [18.95, '#2a1e28']] } })
  g.texto('Approve', 'Approve', { x: X(642), y: Y(371), letra: A(44), color: '#ffffff', fuente: INTER, peso: 400 })
  ui.cursor('Ratón 2', [[T0, X(860), Y(580), 'frena'], [18.0, X(823), Y(528), 'suave'], [18.167, X(750), Y(440), 'suave'], [18.333, X(726), Y(406), 'suave'], [18.62, X(695), Y(375), 'suave'], [19.0, X(723), Y(458)], [T1, X(735), Y(490)]], { en: T0, hasta: T1, alto: A(110), clics: [18.6] })
  // El brillo blanco que cruza y lleva al collage.
  R.capa({ tipo: 'forma', nombre: 'Paso al collage: brillo', forma: 'rect', x: 0.5, y: 0.5, ancho: 1.9, alto: 1.1, color: '#ffffff', en: 18.9, hasta: 19.25, claves: [{ en: 18.9, opacidad: 0 }, { en: T1, opacidad: 0.95 }, { en: 19.25, opacidad: 0 }], curva: 'suave' })
}

/** Un rótulo de máquina: cabecera con su marca, líneas grises que se escriben y la pastilla de lo que hace. */
function rotulo(g, parte, { izq, y, titulo, lineas, accion, en }) {
  g.forma(`${parte}: marca`, { x: X(izq + 2), y: Y(y), ancho: A(3.5), alto: A(9), color: NEGRO, en, entrada: 'fade|all|forward', tiempoAnim: 0.08 })
  g.texto(`${parte}: título`, titulo, { izquierda: X(izq + 9), y: Y(y), letra: A(9), color: '#1a1a1a', fuente: MONO, peso: 600, espaciado: 0.06, en, entrada: 'fade|all|forward', tiempoAnim: 0.1 })
  const texto = lineas.join('\n')
  g.texto(`${parte}: líneas`, texto, { izquierda: X(izq + 9), y: Y(y + 13 + (lineas.length - 1) * 7.5), letra: A(9), color: '#8d8b88', fuente: MONO, peso: 400, espaciado: 0.06, entrelineado: 1.65, ...escribe(texto, r4(en + 0.15), 85, 0.06) })
  const ancho = accion.length * 6.4 + 14
  const ya = y + 20 + lineas.length * 15
  g.forma(`${parte}: acción`, { x: X(izq + 9 + ancho / 2), y: Y(ya), ancho: A(ancho), alto: A(17), esquinas: 0.15, color: '#efefef', en: r4(en + 0.2), entrada: 'fade|all|forward', tiempoAnim: 0.1 })
  g.texto(`${parte}: acción texto`, accion, { izquierda: X(izq + 16), y: Y(ya), letra: A(8), color: '#a2a2a2', fuente: MONO, peso: 400, espaciado: 0.06, en: r4(en + 0.2), entrada: 'fade|all|forward', tiempoAnim: 0.1 })
}

/** Escena 9 (19,1 → 20,933): la persona al teléfono, la tinta con el teléfono, la charla y los rótulos (medido a 20,1). */
function escena9(R, ui) {
  const T0 = 19.1
  const T1 = 20.933
  R.capa({ tipo: 'forma', nombre: 'Escena 9: fondo', forma: 'rect', x: 0.5, y: 0.5, ancho: 1.9, alto: 1.1, color: '#fbfbfb', en: T0, hasta: T1, pista: 1 })
  const cam = ui.camara([[T0, 0.58, 0.47, 0.93, 'frena'], [20.1, 0.5, 0.5, 1, 'lineal'], [T1, 0.497, 0.535, 1.0]])
  R.compuesto('Collage 1', () => {
    const g = ui.grupo('Collage 1', { en: T0, hasta: T1, cam })
    // La charla sobre la rejilla (arriba), con «Checking pricing...» que se escribe.
    g.forma('charla: rejilla', { x: X(812), y: Y(96), ancho: A(392), alto: A(240), esquinas: 0.03, color: '#f1efe9', borde: '#e6e3dc', grosor: A(1) })
    g.forma('charla: burbuja', { x: X(774), y: Y(13), ancho: A(268), alto: A(86), esquinas: 0.3, color: '#ffffff' })
    g.texto('charla: mensaje', 'Good morning John! Of\ncourse, let me pull up the\npricing details for you.', { izquierda: X(656), y: Y(8), letra: A(15), color: '#1a1a1a', fuente: INTER, peso: 400, entrelineado: 1.45 })
    g.forma('charla: estado', { x: X(751), y: Y(90), ancho: A(210), alto: A(44), esquinas: 1, color: '#ffffff' })
    g.forma('charla: estado círculo', { forma: 'circle', x: X(668), y: Y(90), ancho: A(28), alto: A(28), color: '#efefef' })
    g.icono('charla: llave', 'icon-wrench', { x: X(668), y: Y(90), lado: A(14), color: '#6a6a70' })
    g.texto('charla: comprobando', 'Checking pricing...', { izquierda: X(690), y: Y(90), letra: A(15), color: '#3b3b8f', fuente: INTER, peso: 400, ...escribe('Checking pricing...', 19.75, 34, 0.08) })
    rotulo(g, 'BILLING QUERY', { izq: 1018, y: 138, titulo: 'BILLING QUERY', lineas: ['CHARGE ON THE ACCOUNT LOOKS', 'UNFAMILIAR TO THE CALLER.', 'PULLING LAST MONTH’S STATEMENT.'], accion: 'REVIEWING INVOICE...', en: 19.5 })
    // La persona al teléfono.
    g.forma('llamada: foto', { x: X(275), y: Y(298), ancho: A(330), alto: A(384), esquinas: 0.07, color: '#d9d9d9', foto: 'muestra:mujer-telefono' })
    rotulo(g, 'DELIVERY WINDOW', { izq: 468, y: 410, titulo: 'DELIVERY WINDOW', lineas: ['CALLER WANTS THE EARLIEST', 'DELIVERY THIS WEEK. TUESDAY IS', 'FULL, CHECKING THURSDAY.'], accion: 'CHECKING AVAILABILITY...', en: 19.35 })
    // La tinta con el teléfono.
    g.capa('tinta', { ...tintaCapa(['#9fb4e2', '#4a1f45', '#6f7fc4', '#cfdcf2'], { 'Caja: ancho (0 = todo el cuadro)': A(214), 'Caja: alto': A(214), 'Caja: esquinas': A(10), Suavidad: 0, 'Ángulo de las vetas': -40, 'Centro de la tinta': { x: 0.85, y: 0.75 }, 'Cantidad de tinta': 1.5 }), x: X(907), y: Y(435) })
    g.forma('tinta: círculo', { forma: 'circle', x: X(907), y: Y(434), ancho: A(56), alto: A(56), color: '#ffffff' })
    g.icono('tinta: teléfono', 'icon-phone', { x: X(907), y: Y(434), lado: A(22), color: '#111111' })
    rotulo(g, 'ACCOUNT UPDATE', { izq: 798, y: 560, titulo: 'ACCOUNT UPDATE', lineas: ['NEW NUMBER AND ADDRESS SINCE', 'THE LAST VISIT. CONFIRMING WITH', 'THE CALLER BEFORE SAVING.'], accion: 'UPDATING DETAILS...', en: 19.6 })
  })
}

export function escenas6a9(R, ui) {
  escena6(R, ui)
  escena7(R, ui)
  escena8(R, ui)
  escena9(R, ui)
}
