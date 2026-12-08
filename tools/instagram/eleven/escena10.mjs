/**
 * Escenas 10 a 13 (20,933 → 29,867): el collage grande de llamadas (fotos, tintas, rótulos), el paso a oscuro con los
 * cuadros que se vuelven puntos alrededor de «Scanning conversations...», la configuración con los cambios en rojo y
 * la tabla «Proposals». Fotos de la biblioteca (muestra:) en lugar de las del anuncio.
 */
import { X, Y, A, x9, y9, a9, r4, INTER, MONO, NEGRO, escribe, tintaCapa } from './comun.mjs'

/** Un rótulo de máquina corto (cabecera, líneas y la pastilla de lo que hace), en px de 1280×720. */
function rotulo(g, parte, { izq, y, titulo, lineas = [], accion, en }) {
  const ap = { en, entrada: 'fade|all|forward', tiempoAnim: 0.12 }
  g.forma(`${parte}: marca`, { x: X(izq + 2), y: Y(y), ancho: A(3.5), alto: A(9), color: NEGRO, ...ap })
  g.texto(`${parte}: título`, titulo, { izquierda: X(izq + 9), y: Y(y), letra: A(9), color: '#1a1a1a', fuente: MONO, peso: 600, espaciado: 0.06, ...ap })
  if (lineas.length) g.texto(`${parte}: líneas`, lineas.join('\n'), { izquierda: X(izq + 9), y: Y(y + 13 + (lineas.length - 1) * 7.5), letra: A(8.5), color: '#8d8b88', fuente: MONO, peso: 400, espaciado: 0.06, entrelineado: 1.65, ...ap })
  if (!accion) return
  const ancho = accion.length * 6.2 + 14
  const ya = y + 20 + lineas.length * 15
  g.forma(`${parte}: acción`, { x: X(izq + 9 + ancho / 2), y: Y(ya), ancho: A(ancho), alto: A(16), esquinas: 0.15, color: '#efefef', ...ap })
  g.texto(`${parte}: acción texto`, accion, { izquierda: X(izq + 16), y: Y(ya), letra: A(7.5), color: '#a2a2a2', fuente: MONO, peso: 400, espaciado: 0.06, ...ap })
}

/** Una foto del collage con su velo de color (rosa o azul) que se va al llegar. */
function foto(g, parte, muestra, cx, cy, ancho, alto, velo, en) {
  g.forma(`${parte}`, { x: X(cx), y: Y(cy), ancho: A(ancho), alto: A(alto), esquinas: 0.07, color: '#d8d8d8', foto: muestra })
  g.forma(`${parte}: velo`, { x: X(cx), y: Y(cy), ancho: A(ancho), alto: A(alto), esquinas: 0.07, color: velo, propio: [[en, { opacidad: 0.88 }, 'suave'], [r4(en + 0.35), { opacidad: 0 }]] })
}

/** Escena 10 (20,933 → 22,7): el collage grande, medido a 22,133 s. */
const ROSA = '#b4577f'
const AZUL = '#6d7fd9'

function escena10(R, ui) {
  const T0 = 20.933
  const T1 = 22.7
  R.capa({ tipo: 'forma', nombre: 'Escena 10: fondo', forma: 'rect', x: 0.5, y: 0.5, ancho: 1.9, alto: 1.1, color: '#fbfbfb', en: T0, hasta: 22.8, pista: 1 })
  const cam = ui.camara([[T0, X(705), Y(362), 1.26, 'frena'], [21.4, X(645), Y(352), 1.02, 'lineal'], [T1, 0.5, 0.5, 0.97]])
  R.compuesto('Collage 2', () => {
    const g = ui.grupo('Collage 2', { en: T0, hasta: 22.8, cam })
    foto(g, 'cara izquierda', 'muestra:mujer-parque', 30, 168, 130, 184, ROSA, T0)
    foto(g, 'hombre al teléfono', 'muestra:hombre-telefono', 389, 53, 234, 146, ROSA, T0)
    rotulo(g, 'DELIVERY RESCHEDULE', { izq: 514, y: 66, titulo: 'DELIVERY RESCHEDULE', lineas: ['CUSTOMER CAN’T RECEIVE', 'THURSDAY’S DELIVERY. OFFERING', 'THE SATURDAY MORNING SLOT.'], accion: 'UPDATING ORDER...', en: 21.1 })
    g.forma('rejilla de arriba', { x: X(680), y: Y(4), ancho: A(128), alto: A(48), esquinas: 0.1, color: '#f0eee8' })
    g.forma('rejilla de la esquina', { x: X(1236), y: Y(30), ancho: A(88), alto: A(76), esquinas: 0.1, color: '#f0eee8' })
    rotulo(g, 'SUPPORT CALL 1', { izq: 188, y: 188, titulo: 'SUPPORT CALL', en: 21.15 })
    // El móvil con la llamada entrante.
    g.forma('móvil: tarjeta', { x: X(292), y: Y(271), ancho: A(200), alto: A(138), esquinas: 0.06, color: '#efede8' })
    g.capa('móvil: pantalla', { ...tintaCapa(['#dfe6f4', '#2f3f8f', '#8ea2d8', '#f4f6fb'], { 'Caja: ancho (0 = todo el cuadro)': A(132), 'Caja: alto': A(150), 'Caja: esquinas': A(16), Suavidad: 0, 'Ángulo de las vetas': -70, 'Centro de la tinta': { x: 0.2, y: 0.9 } }), x: X(290), y: Y(286) })
    g.forma('móvil: aviso', { x: X(290), y: Y(286), ancho: A(92), alto: A(60), esquinas: 0.18, color: '#ffffff' })
    g.forma('móvil: botón', { x: X(270), y: Y(265), ancho: A(30), alto: A(14), esquinas: 1, color: '#111111' })
    g.texto('móvil: hora', '00:00', { x: X(312), y: Y(265), letra: A(8), color: '#111111', fuente: INTER, peso: 500 })
    g.texto('móvil: mensaje', 'Customer\nHey I’m having some\npayment iss', { izquierda: X(250), y: Y(292), letra: A(7.5), color: '#1a1a1a', fuente: INTER, peso: 400, entrelineado: 1.35 })
    foto(g, 'hombre andando', 'muestra:hombre-comprando', 661, 298, 230, 188, ROSA, 20.98)
    // La tinta alta con el mensaje que se confirma.
    g.capa('tinta alta', { ...tintaCapa(['#a8b6e6', '#7a2340', '#5f6fc4', '#dde4f6'], { 'Caja: ancho (0 = todo el cuadro)': A(202), 'Caja: alto': A(290), 'Caja: esquinas': A(10), Suavidad: 0, 'Ángulo de las vetas': -60, 'Centro de la tinta': { x: 0.8, y: 0.9 }, 'Cantidad de tinta': 1.4 }), x: X(975), y: Y(185) })
    g.forma('tinta alta: burbuja', { x: X(972), y: Y(168), ancho: A(158), alto: A(58), esquinas: 0.25, color: '#ffffff' })
    const hola = 'Hi Sarah! Happy to send those\nover — let me just confirm a\ncouple of details first.'
    g.texto('tinta alta: mensaje', hola, { izquierda: X(902), y: Y(168), letra: A(8.5), color: '#1a1a1a', fuente: INTER, peso: 400, entrelineado: 1.4, ...escribe(hola, 21.2, 100, 0.06) })
    g.forma('tinta alta: estado', { x: X(941), y: Y(214), ancho: A(90), alto: A(30), esquinas: 1, color: '#ffffff' })
    g.icono('tinta alta: rueda', 'icon-loader-circle', { x: X(911), y: Y(214), lado: A(12), color: '#3a3a40', propio: [[21.0, { giro: 0 }, 'lineal'], [22.7, { giro: 720 }]] })
    g.texto('tinta alta: verificando', 'Verifying...', { izquierda: X(922), y: Y(214), letra: A(8.5), color: '#1a1a1a', fuente: INTER, peso: 400 })
    rotulo(g, 'DOCUMENT REQUEST', { izq: 1080, y: 164, titulo: 'DOCUMENT REQUEST', lineas: ['COPIES NEEDED FOR A THIRD PARTY'], accion: 'SHARING RECEIPT...', en: 21.2 })
    rotulo(g, 'SUPPORT CALL 2', { izq: 872, y: 344, titulo: 'SUPPORT CALL', en: 21.2 })
  })
  R.compuesto('Collage 2: abajo', () => {
    const g = ui.grupo('Collage 2', { en: T0, hasta: 22.8, cam })
    // La tinta pequeña con el teléfono.
    g.capa('tinta pequeña', { ...tintaCapa(['#d9b8c9', '#6b1a3c', '#b05a85', '#f2e6ec'], { 'Caja: ancho (0 = todo el cuadro)': A(120), 'Caja: alto': A(88), 'Caja: esquinas': A(8), Suavidad: 0, 'Ángulo de las vetas': -30, 'Centro de la tinta': { x: 0.2, y: 0.6 } }), x: X(104), y: Y(470) })
    g.forma('tinta pequeña: círculo', { forma: 'circle', x: X(106), y: Y(470), ancho: A(28), alto: A(28), color: '#ffffff' })
    g.icono('tinta pequeña: teléfono', 'icon-phone', { x: X(106), y: Y(470), lado: A(12), color: '#111111' })
    rotulo(g, 'RECORDS REQUEST', { izq: 44, y: 530, titulo: 'RECORDS REQUEST', en: 21.25 })
    g.forma('rejilla del medio', { x: X(389), y: Y(479), ancho: A(202), alto: A(150), esquinas: 0.05, color: '#f0eee8' })
    g.forma('rejilla del medio: estado', { x: X(395), y: Y(480), ancho: A(130), alto: A(24), esquinas: 0.2, color: '#ffffff' })
    g.texto('rejilla del medio: texto', 'REVIEWING INVOICE...', { izquierda: X(350), y: Y(480), letra: A(7.5), color: '#8d8b88', fuente: MONO, peso: 400, espaciado: 0.06 })
    rotulo(g, 'BILLING QUERY', { izq: 500, y: 496, titulo: 'BILLING QUERY', lineas: ['ZERO DWELLINGS ON TUESDAY’S', 'INVOICE. PULLING I'], accion: 'REVIEWING INVOICE...', en: 21.25 })
    foto(g, 'mujer con el móvil', 'muestra:usuario-movil', 964, 502, 204, 152, AZUL, 20.98)
    g.forma('mujer con el móvil: burbuja', { x: X(910), y: Y(472), ancho: A(32), alto: A(18), esquinas: 1, color: '#ffffff' })
    g.texto('mujer con el móvil: puntos', '•••', { x: X(910), y: Y(472), letra: A(9), color: '#111111', fuente: INTER, peso: 700 })
    rotulo(g, 'URGENT TRIAGE', { izq: 526, y: 612, titulo: 'URGENT TRIAGE', en: 21.3 })
    foto(g, 'mujer con portátil', 'muestra:profesional-portatil', 608, 696, 164, 128, ROSA, 21.0)
    foto(g, 'mujer comprando', 'muestra:mujer-comprando', 269, 700, 126, 136, AZUL, 21.0)
    g.forma('mujer comprando: estado', { x: X(255), y: Y(707), ancho: A(78), alto: A(18), esquinas: 1, color: '#111111' })
    g.texto('mujer comprando: texto', 'Checking pricing...', { x: X(255), y: Y(707), letra: A(6.5), color: '#ffffff', fuente: INTER, peso: 400 })
    rotulo(g, 'PRICE MATCH REQUEST', { izq: 0, y: 704, titulo: 'PRICE MATCH REQUEST', en: 21.3 })
    foto(g, 'escritorio', 'muestra:espacio-trabajo', 1214, 628, 132, 184, AZUL, 21.0)
    g.forma('escritorio: aviso', { x: X(1240), y: Y(668), ancho: A(84), alto: A(80), esquinas: 0.15, color: '#ffffff' })
    g.forma('escritorio: botón', { x: X(1228), y: Y(642), ancho: A(40), alto: A(16), esquinas: 1, color: '#111111' })
    g.texto('escritorio: mensaje', 'Customer\nHey', { izquierda: X(1208), y: Y(675), letra: A(9.5), color: '#1a1a1a', fuente: INTER, peso: 500, entrelineado: 1.4 })
    g.forma('rejilla de abajo', { x: X(862), y: Y(690), ancho: A(116), alto: A(64), esquinas: 0.1, color: '#f0eee8' })
  })
}

/** Escena 11 (22,7 → 25,9): todo se oscurece, los cuadros se vuelven puntos y giran alrededor del texto. */
function escena11(R, ui) {
  const T0 = 22.7
  const T1 = 25.9
  R.capa({ tipo: 'forma', nombre: 'Escena 11: fondo oscuro', forma: 'rect', x: 0.5, y: 0.5, ancho: 1.9, alto: 1.1, color: '#1c1c1c', en: T0, hasta: T1, claves: [{ en: T0, opacidad: 0 }, { en: 22.8, opacidad: 1 }, { en: 25.65, opacidad: 1 }, { en: T1, opacidad: 0 }], curva: 'suave' })
  // Los cuadros oscuros: primero con su dibujo de líneas, luego lisos; a 23,9 se encogen hasta ser puntos.
  const cuadros = [[352, 160], [712, 245], [1028, 291], [335, 404], [913, 593], [139, 650], [521, 673], [1230, 690], [38, 100], [600, 470]]
  const puntos = [[695, 104, 16], [442, 180, 12], [890, 284, 14], [817, 168, 6], [384, 436, 10], [830, 540, 9], [576, 616, 8], [378, 302, 5], [960, 420, 7], [310, 560, 6]]
  R.compuesto('Cuadros oscuros', () => {
    const g = ui.grupo('Cuadros oscuros', { en: T0, hasta: 24.1 })
    cuadros.forEach(([cx, cy], i) => {
      const [px, py, d] = puntos[i]
      const mueve = [[T0, { escala: 1.15, opacidad: 0 }, 'suave'], [22.85, { opacidad: 1 }], [23.4, { escala: 1, dx: 0, dy: 0 }, 'suave'], [23.5, { escala: 0.9 }, 'frena'], [23.8, { escala: 0.32, dx: X((px - cx) * 0.6), dy: Y((py - cy) * 0.6) }, 'suave'], [23.9, { escala: d / 156, dx: X(px - cx), dy: Y(py - cy) }]]
      g.forma(`cuadro ${i + 1}`, { x: X(cx), y: Y(cy), ancho: A(156), alto: A(160), esquinas: 0.1, color: '#2b2b2b', colorClaves: { color: [[23.82, '#2b2b2b'], [23.9, '#ffffff']] }, propio: mueve })
      g.forma(`cuadro ${i + 1}: dibujo`, { x: X(cx), y: Y(cy), ancho: A(140), alto: A(144), esquinas: 0.12, color: '#2b2b2b', borde: '#4a4a4a', grosor: A(1.5), vacia: true, propio: [[T0, { opacidad: 0, escala: 1.15 }, 'suave'], [22.85, { opacidad: 1 }], [23.15, { opacidad: 1 }], [23.3, { opacidad: 0, escala: 1 }]] })
    })
  })
  // Los puntos que giran alrededor del texto (24,0 → 25,9).
  R.compuesto('Escaneo', () => {
    const g = ui.grupo('Escaneo', { en: 24.0, hasta: T1 })
    const n = 12
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2 + 0.3
      const d = 5 + (i % 3) * 2
      const radio = (t) => (t < 24.6 ? 140 + (t - 24) * 170 : 240 + (t - 24.6) * 45)
      const claves = []
      for (let t = 24.0; t <= T1 + 0.001; t += 0.1) {
        const a = a0 + (t - 24) * 0.45
        const r = radio(t)
        const k = [r4(t), { dx: X(Math.cos(a) * r * 1.08), dy: Y(Math.sin(a) * r) }, 'lineal']
        if (i % 3 === 2) k[1].opacidad = t > 25.1 ? Math.max(0, 1 - (t - 25.1) * 4) : 1
        claves.push(k)
      }
      g.forma(`punto ${i + 1}`, { x: X(640), y: Y(360), ancho: A(d), alto: A(d), color: '#ffffff', propio: claves })
    }
    const texto = { en: 24.0, hasta: 25.85 }
    const crece = [[24.0, { escala: 0.5 }, 'frena'], [24.5, { escala: 1 }], [25.6, { opacidad: 1 }, 'suave'], [25.85, { opacidad: 0 }]]
    g.forma('texto: caja', { x: X(640), y: Y(360), ancho: A(300), alto: A(40), color: '#3a4a6a', ...texto, propio: [[24.0, { escala: 0.5, opacidad: 1 }, 'frena'], [24.4, { escala: 1, opacidad: 0 }]] })
    g.texto('texto', 'Scanning conversations...', { x: X(640), y: Y(360), letra: A(21), color: '#8090d8', fuente: INTER, peso: 400, colorClaves: { color: [[24.3, '#8090d8'], [24.9, '#c8d0f0'], [25.3, '#f2f2f2']] }, ...texto, propio: crece })
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.forma(`texto: esquina ${sx}${sy}`, { x: X(640 + sx * 150), y: Y(360 + sy * 13), ancho: A(4), alto: A(4), color: '#ffffff', ...texto, propio: crece })
  })
  // El paso a la escena clara: un gris con el marco del texto (25,65 → 25,9).
  R.capa({ tipo: 'forma', nombre: 'Paso a la configuración: gris', forma: 'rect', x: 0.5, y: 0.5, ancho: 1.9, alto: 1.1, color: '#3a3a3a', en: 25.6, hasta: 26.0, claves: [{ en: 25.6, opacidad: 0 }, { en: 25.72, opacidad: 1 }, { en: 25.9, opacidad: 1 }, { en: 26.0, opacidad: 0 }], curva: 'suave' })
}

/** Líneas finas con puntos en los cruces (las guías de las escenas claras), en 960×540. */
function guias(g, xs, ys) {
  for (const x of xs) g.forma(`guía vertical ${x}`, { x: x9(x), y: 0.5, ancho: a9(0.8), alto: 1.2, color: '#d6d3cd' })
  for (const y of ys) g.forma(`guía horizontal ${y}`, { x: 0.5, y: y9(y), ancho: 2, alto: a9(0.8), color: '#d6d3cd' })
  for (const x of xs) for (const y of ys) g.forma(`cruce ${x} ${y}`, { x: x9(x), y: y9(y), ancho: a9(4), alto: a9(4), color: NEGRO })
}

/** Escena 12 (25,9 → 28,3): la configuración del procedimiento, con los cambios que llegan en rojo (medida a 26,833). */
function escena12(R, ui) {
  const T0 = 25.9
  const T1 = 28.3
  R.capa({ tipo: 'forma', nombre: 'Escena 12: fondo', forma: 'rect', x: 0.5, y: 0.5, ancho: 1.9, alto: 1.1, color: '#e9e7e2', color2: '#f8f8f7', relleno: 'degradado', angulo: 90, en: T0, hasta: T1, pista: 1 })
  const cam = ui.camara([[T0, 0.5, 0.5, 1.25, 'frena'], [26.5, 0.5, 0.5, 1.0, 'suave'], [26.9, 0.5, 0.5, 1.0, 'suave'], [27.6, 0.5, 0.5, 1.205, 'lineal'], [27.95, 0.5, 0.5, 1.22, 'arranca'], [T1, 0.5, y9(420), 1.25]])
  R.compuesto('Configuración', () => {
    const g = ui.grupo('Configuración', { en: T0, hasta: T1, cam, mov: [[27.95, { opacidad: 1 }, 'suave'], [28.25, { opacidad: 0 }]] })
    guias(g, [175, 783], [31, 507])
    const ap = (en) => ({ en, entrada: 'fade|all|forward', tiempoAnim: 0.2 })
    g.forma('tarjeta', { x: x9(479), y: y9(269.5), ancho: a9(566), alto: a9(433), esquinas: 0.04, color: '#ffffff', propiedades: { sombra: { color: '#00000014', suavidad: 0.02, y: 0.006 } }, ...ap(26.1) })
    const secciones = [
      ['Alternate verification', null, 61, 122],
      ['Tools', 'icon-wrench', 131, 221],
      ['LLM', 'icon-brain', 233, 314],
      ['Turn taking', 'icon-shuffle', 324, 385],
      ['Guardrails', 'icon-shield', 395, 477],
    ]
    secciones.forEach(([titulo, icono, y0, y1], i) => {
      const en = r4(26.15 + i * 0.08)
      g.forma(`${titulo}: caja`, { x: x9(479), y: y9((y0 + y1) / 2), ancho: a9(550), alto: a9(y1 - y0), esquinas: 0.06, color: '#ffffff', borde: '#eeeeef', grosor: a9(0.8), ...ap(en) })
      g.forma(`${titulo}: cabecera`, { x: x9(479), y: y9(y0 + 14), ancho: a9(548), alto: a9(27), color: '#f5f7f9', color2: '#e3eef7', relleno: 'degradado', angulo: 0, ...ap(en) })
      g.icono(`${titulo}: flecha`, 'icon-chevron-down', { x: x9(218), y: y9(y0 + 14), lado: a9(7), color: '#77777d', ...ap(en) })
      if (icono) g.icono(`${titulo}: icono`, icono, { x: x9(231), y: y9(y0 + 14), lado: a9(8.5), color: '#44444a', ...ap(en) })
      g.texto(`${titulo}: título`, titulo, { izquierda: x9(icono ? 241 : 228), y: y9(y0 + 14), letra: a9(9.5), color: '#1a1a1e', fuente: INTER, peso: 600, ...ap(en) })
    })
  })
  R.compuesto('Configuración: textos', () => {
    const g = ui.grupo('Configuración', { en: T0, hasta: T1, cam, mov: [[27.95, { opacidad: 1 }, 'suave'], [28.25, { opacidad: 0 }]] })
    const ap = (en) => ({ en, entrada: 'fade|all|forward', tiempoAnim: 0.2 })
    const t = (parte, texto, izq, y, { color = '#1a1a1e', peso = 400, en = 26.4, ...extra } = {}) => g.texto(parte, texto, { izquierda: x9(izq), y: y9(y), letra: a9(9), color, fuente: INTER, peso, ...ap(en), ...extra })
    const gris = '#7a7a80'
    const ROJO = '#e0294f'
    t('Trigger', 'Trigger: Run this procedure when account lookup fails', 215, 105)
    g.forma('send_whatsapp_confirmation: chip', { x: x9(284.5), y: y9(177), ancho: a9(143), alto: a9(16), esquinas: 0.25, color: '#efefef', ...ap(26.4) })
    t('send_whatsapp_confirmation', 'send_whatsapp_confirmation', 218, 177, { color: gris })
    t('Added', 'Added', 362, 178)
    g.forma('order_lookup: chip', { x: x9(247.5), y: y9(203), ancho: a9(69), alto: a9(16), esquinas: 0.25, color: '#efefef', ...ap(26.4) })
    t('order_lookup', 'order_lookup', 218, 203, { color: gris })
    t('If Tool Fails', '→  If Tool Fails:', 288, 204, { color: gris })
    // Lo que cambia: lo viejo se tacha en rojo y lo nuevo llega detrás de una flecha.
    const cambio = (parte, viejo, izqViejo, y, nuevo, izqFlecha, cuando, { pesoViejo = 600, pesoNuevo = 400 } = {}) => {
      t(`${parte}: antes`, viejo, izqViejo, y, { peso: pesoViejo, colorClaves: { color: [[r4(cuando - 0.05), '#1a1a1e'], [cuando, ROJO]] } })
      g.forma(`${parte}: tachado`, { x: x9(izqViejo + viejo.length * 2.6), y: y9(y), ancho: a9(viejo.length * 5.2), alto: a9(0.9), color: ROJO, en: cuando, entrada: 'wipe|all|forward', tiempoAnim: 0.15 })
      t(`${parte}: flecha`, '→', izqFlecha, y, { color: gris, en: r4(cuando + 0.05) })
      t(`${parte}: nuevo`, nuevo, izqFlecha + 12, y, { peso: pesoNuevo, ...escribe(nuevo, r4(cuando + 0.08), 110, 0.06) })
    }
    cambio('Transfer', 'Transfer', 360, 204, 'Retry once, then continue', 404.3, 27.05)
    t('LLM: nombre', 'LLM:', 214, 276, { color: gris })
    cambio('LLM', 'gpt-5.6-luna', 241, 276, 'claude-opus-4-8', 304, 27.15)
    t('Order: nombre', 'Order:', 214, 297, { color: gris })
    cambio('Order', 'gpt-5.6-luna, claude-sonnet-5', 248, 297, 'claude-opus-4-8, claude-sonnet-5, gpt-5.6-terra', 396, 27.25)
    t('Turn Model: nombre', 'Turn Model:', 215, 369, { color: gris })
    cambio('Turn Model', 'turn_v2', 274, 369, 'turn_v3', 312, 27.35, { pesoViejo: 400 })
    t('Guardrails 1', 'Custom  →  Out Of Scope Requests  →  Is Enabled:', 215, 440, { color: gris })
    cambio('Is Enabled', 'Off', 450, 440, 'On', 470, 27.45)
    t('Guardrails 2', 'Custom  →  Config  →  Configs', 215, 460, { color: gris })
    g.forma('Modified', { x: x9(380.5), y: y9(460), ancho: a9(43), alto: a9(14), esquinas: 0.25, color: '#fdf0c4', en: 27.55, entrada: 'fade|all|forward', tiempoAnim: 0.15 })
    g.texto('Modified: texto', 'Modified', { x: x9(380.5), y: y9(460), letra: a9(8), color: '#b58a1a', fuente: INTER, peso: 500, en: 27.55, entrada: 'fade|all|forward', tiempoAnim: 0.15 })
  })
}

/** Escena 13 (28,3 → 29,867): la tabla «Proposals» que se llena fila a fila (medida a 29,333). */
function escena13(R, ui) {
  const T0 = 28.3
  const T1 = 29.867
  R.capa({ tipo: 'forma', nombre: 'Escena 13: fondo', forma: 'rect', x: 0.5, y: 0.5, ancho: 1.9, alto: 1.1, color: '#e9e7e2', color2: '#fbfbfa', relleno: 'degradado', angulo: 90, en: T0, hasta: T1, pista: 1 })
  const cam = ui.camara([[T0, 0.5, 0.5, 1.3, 'frena'], [28.45, 0.5, 0.5, 1.0, 'lineal'], [T1, 0.5, 0.5, 1.02]])
  R.compuesto('Proposals', () => {
    const g = ui.grupo('Proposals', { en: T0, hasta: T1, cam, mov: [[T0, { opacidad: 0.4 }, 'suave'], [28.42, { opacidad: 1 }]] })
    guias(g, [176, 781], [134, 404])
    g.forma('tarjeta', { x: x9(479), y: y9(269.5), ancho: a9(562), alto: a9(237), esquinas: 0.06, color: '#ffffff', propiedades: { sombra: { color: '#00000012', suavidad: 0.02, y: 0.006 } } })
    g.texto('título', 'Proposals', { izquierda: x9(210), y: y9(179), letra: a9(27), color: '#111111', fuente: INTER, peso: 400, espaciado: -0.02 })
    g.forma('tabla', { x: x9(479), y: y9(293), ancho: a9(538), alto: a9(168), esquinas: 0.04, color: '#ffffff', borde: '#ececec', grosor: a9(0.8), en: 28.45, entrada: 'fade|all|forward', tiempoAnim: 0.15 })
    for (const [texto, izq] of [['TITLE', 224], ['SOURCE', 599], ['STATUS', 688]]) g.texto(`cabecera ${texto}`, texto, { izquierda: x9(izq), y: y9(222), letra: a9(7), color: '#a0a0a6', fuente: INTER, peso: 500, espaciado: 0.04, en: 28.45, entrada: 'fade|all|forward', tiempoAnim: 0.15 })
    const filas = [
      ['Add alternate verification when account lookup fails', 'agtqa_0401m0gc0tsjfj2razmhpqawhcwd  ⧉  • Aug 20, 3:57 PM', 'Architect', 28.5],
      ['Update knowledge base for the new returns window', 'agtqa_1001m0gc03kqeb0sfgc0cg4sskt8  ⧉  • Aug 20, 3:57 PM', 'Architect', 28.65],
      ['Tighten guardrail for out of scope requests', 'agtqa_9401m0hdch6dfdmsnpx7qgr9s355  ⧉  • Aug 21, 1:41 AM', 'Manual', 28.95],
    ]
    filas.forEach(([titulo, sub, fuente, en], i) => {
      const y = 251 + i * 46.5
      const ap = { en, entrada: 'fade|all|forward', tiempoAnim: 0.25 }
      g.forma(`fila ${i + 1}: raya`, { x: x9(479), y: y9(y - 15), ancho: a9(538), alto: a9(0.8), color: '#efefef', ...ap })
      g.texto(`fila ${i + 1}: título`, titulo, { izquierda: x9(224), y: y9(y), letra: a9(9.5), color: '#1a1a1e', fuente: INTER, peso: 600, ...ap })
      g.texto(`fila ${i + 1}: datos`, sub, { izquierda: x9(224), y: y9(y + 16), letra: a9(7.5), color: '#a0a0a6', fuente: INTER, peso: 400, ...ap })
      const arq = fuente === 'Architect'
      g.forma(`fila ${i + 1}: origen`, { x: x9(arq ? 624 : 620.5), y: y9(y + 9), ancho: a9(arq ? 50 : 43), alto: a9(14), esquinas: 0.25, color: arq ? '#f1ebfb' : '#f2f2f2', ...ap })
      g.texto(`fila ${i + 1}: origen texto`, fuente, { x: x9(arq ? 624 : 620.5), y: y9(y + 9), letra: a9(7.5), color: arq ? '#7a4fd0' : '#555555', fuente: INTER, peso: 500, ...ap })
      g.forma(`fila ${i + 1}: estado`, { x: x9(711.5), y: y9(y + 9), ancho: a9(47), alto: a9(14), esquinas: 0.25, color: '#fdf1d8', ...ap })
      g.texto(`fila ${i + 1}: estado texto`, 'Pending', { x: x9(711.5), y: y9(y + 9), letra: a9(7.5), color: '#e69b1a', fuente: INTER, peso: 500, ...ap })
    })
  })
}

export function escenas10a13(R, ui) {
  escena10(R, ui)
  escena11(R, ui)
  escena12(R, ui)
  escena13(R, ui)
}
