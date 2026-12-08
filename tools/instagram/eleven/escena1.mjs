/**
 * Escena 1 (0 → 4,467): las dos barras del logotipo, «Your agents» que se abre entre ellas y se borra hasta quedar en
 * un cuadrado negro, que crece con imágenes de tinta y rótulos de máquina de escribir alrededor, y la cámara que se mete
 * dentro hasta el botón de pausa.
 */
import { X, Y, A, C, r4, INTER, MONO, FONDO, NEGRO, GRIS, tinta } from './comun.mjs'

/** Un rótulo de máquina con su marca negra a la izquierda (o gris sin marca). */
function rotulo(g, parte, texto, izquierda, y, { gris = false, en, hasta, hacia = [0, 0] } = {}) {
  const mueve = (dx, dy) => (hacia[0] || hacia[1] ? { propio: [[en, { dx: 0, dy: 0 }, 'suave'], [hasta, { dx: X(dx), dy: Y(dy) }]] } : {})
  const m = mueve(...hacia)
  if (!gris) g.forma(`${parte} marca`, { x: X(izquierda + 2), y: Y(y), ancho: A(4), alto: A(9), color: NEGRO, en, hasta, entrada: 'fade|all|forward', tiempoAnim: 0.05, ...m })
  g.texto(parte, texto, {
    izquierda: X(gris ? izquierda : izquierda + 10), y: Y(y), letra: A(11), color: gris ? '#9c9a96' : '#2a2a2a', fuente: MONO, peso: 400, espaciado: 0.06,
    entrelineado: 1.1, en, hasta, entrada: 'fade|char|forward', tiempoAnim: 0.25, ajustes: { entrada: { escalonado: 0.012, curva: 'linear' } }, ...m,
  })
}

export function escena1(R, ui) {
  const FIN = C(134)
  R.capa({ tipo: 'forma', nombre: 'Escena 1: fondo', forma: 'rect', ancho: 1.9, alto: 1.1, x: 0.5, y: 0.5, color: FONDO, en: 0, hasta: FIN, pista: 1 })

  // Las barras aparecen (cuadros 2 a 6), se separan acelerando (0,733 → 1,03) descubriendo el texto y salen
  // disparadas hacia los lados, donde se quedan como dos puntos.
  const barras = ui.grupo('Your agents', { en: C(2), hasta: C(32) })
  const separa = (desde, a27, a30, a31) => [[C(2), { dx: 0, opacidad: 0 }, 'suave'], [C(6), { opacidad: 1 }], [C(22), { dx: 0 }, 'arranca'], [C(27), { dx: X(a27 - desde) }, 'lineal'], [C(30), { dx: X(a30 - desde) }, 'lineal'], [C(31.5), { dx: X(a31 - desde) }]]
  barras.forma('barra izquierda', { x: X(630), y: Y(358.5), ancho: A(10), alto: A(46), color: NEGRO, hasta: C(28), propio: separa(630, 614, 589, 520) })
  barras.forma('barra derecha', { x: X(649), y: Y(358.5), ancho: A(10), alto: A(46), color: NEGRO, hasta: C(28), propio: separa(649, 666, 696, 760) })

  // «Your agents» se descubre entre las barras (tapas del color del fondo pegadas a ellas por fuera) y se borra desde los
  // dos lados hacia el centro con dos cuadraditos (1,733 → 2,0), que llevan sus tapas igual.
  R.capa({ tipo: 'texto', nombre: 'Your agents: texto', texto: 'Your agents', x: X(642), y: Y(359.5), letra: A(36.5), color: NEGRO, fuente: INTER, peso: 400, espaciado: -0.035, en: C(28), hasta: C(60) })
  const tapa = (g, parte, borde, lado, propio) => g.forma(parte, { x: X(borde + lado * 150), y: Y(359), ancho: A(300), alto: A(70), color: FONDO, propio })
  const abre = ui.grupo('Your agents', { en: C(28), hasta: C(31.5) })
  tapa(abre, 'tapa izquierda', 625, -1, separa(630, 614, 589, 520))
  tapa(abre, 'tapa derecha', 654, 1, separa(649, 666, 696, 760))
  // Las barras, encima de sus tapas.
  barras.forma('barra izquierda (encima)', { x: X(630), y: Y(358.5), ancho: A(10), alto: A(46), color: NEGRO, en: C(28), propio: separa(630, 614, 589, 520) })
  barras.forma('barra derecha (encima)', { x: X(649), y: Y(358.5), ancho: A(10), alto: A(46), color: NEGRO, en: C(28), propio: separa(649, 666, 696, 760) })
  const come = ui.grupo('Your agents', { en: C(51), hasta: C(60) })
  tapa(come, 'tapa del borrador izquierdo', 548.5, -1, [[C(51), { dx: 0 }, 'suave'], [C(59), { dx: X(83) }]])
  tapa(come, 'tapa del borrador derecho', 735.5, 1, [[C(51), { dx: 0 }, 'suave'], [C(59), { dx: X(-83) }]])
  come.forma('borrador izquierdo', { x: X(553), y: Y(359), ancho: A(9), alto: A(9), color: NEGRO, propio: [[C(51), { dx: 0 }, 'suave'], [C(59), { dx: X(83) }]] })
  come.forma('borrador derecho', { x: X(731), y: Y(359), ancho: A(9), alto: A(9), color: NEGRO, propio: [[C(51), { dx: 0 }, 'suave'], [C(59), { dx: X(-83) }]] })
  // Los puntos de los lados.
  const puntos = ui.grupo('Your agents', { en: C(31.5), hasta: C(66) })
  puntos.forma('punto izquierdo', { x: X(185), y: Y(359.5), ancho: A(8), alto: A(8), color: NEGRO, propio: [[C(31.5), { dx: X(335) }, 'frena'], [C(45), { dx: 0 }], [C(61), { opacidad: 1 }], [C(62), { opacidad: 0 }]] })
  puntos.forma('punto derecho', { x: X(1100), y: Y(359.5), ancho: A(8), alto: A(8), color: NEGRO, propio: [[C(31.5), { dx: X(-340) }, 'frena'], [C(45), { dx: 0 }], [C(60), { dx: 0 }, 'suave'], [C(63), { dx: X(-76) }]] })

  // El cuadrado negro que crece (2,0 → 2,2) y se convierte en la ventana de tinta.
  R.capa({
    tipo: 'forma', nombre: 'Cuadro de tinta: cuadrado', forma: 'rect', x: X(639), y: Y(359), ancho: A(13), alto: A(13), color: '#1c1c1c', esquinas: 0.05, en: C(60), hasta: C(66),
    claves: [{ en: C(60), escala: 1 }, { en: C(62), escala: 1.55 }, { en: C(64), escala: 4.2 }, { en: C(65.5), escala: 12 }], curva: 'arranca',
  })

  // La ventana de tinta: cada tramo con sus colores; todas crecen igual.
  const crece = [[2.2, 1], [2.95, 1.217], [3.65, 1.547], [4.0, 1.77], [4.133, 2.17], [4.233, 2.82], [4.3, 4.43], [4.433, 6.8]]
  // Se dibuja 3,4 veces mayor y se encoge con las claves: crecida hasta llenar el cuadro sigue nítida.
  const K = 3.4
  const claves = (en, hasta) => crece.filter(([t]) => t >= en - 0.4 && t <= hasta + 0.4).map(([t, e]) => ({ en: r4(t), escala: r4(e / K) }))
  const tramos = [
    [C(66), 2.633, ['#b7c3cf', '#2b2a6e', '#6a6fb0', '#d6dde4'], { 'Ángulo de las vetas': -30, 'Centro de la tinta': { x: 0.25, y: 0.55 } }],
    [2.633, 3.033, ['#c2cbd1', '#1b4e7d', '#5c8bb2', '#e6eaed'], { 'Ángulo de las vetas': -55, 'Centro de la tinta': { x: 0.18, y: 0.3 } }],
    [3.033, 3.433, ['#e7d3db', '#9e1050', '#cd7a9d', '#f1e8ec'], { 'Ángulo de las vetas': -40, 'Centro de la tinta': { x: 0.15, y: 0.35 } }],
    [3.433, 3.7, ['#e1dbc6', '#e0b25c', '#cbd2d4', '#efe9da'], { 'Ángulo de las vetas': 0, 'Centro de la tinta': { x: 0.5, y: 0.75 } }],
    [3.7, 3.833, ['#b1c2cc', '#4b3e8b', '#9aa9c4', '#c4d1d8'], { 'Ángulo de las vetas': 10, 'Centro de la tinta': { x: 0.5, y: -0.05 } }],
    [3.833, 3.967, ['#c0cbd2', '#1a4b7a', '#5a87ad', '#e3e8eb'], { 'Ángulo de las vetas': -55, 'Centro de la tinta': { x: 0.2, y: 0.3 } }],
    [3.967, 4.1, ['#e4ccd8', '#8c0e4a', '#c66b93', '#eee4e9'], { 'Ángulo de las vetas': -50, 'Centro de la tinta': { x: 0.12, y: 0.75 } }],
    [4.1, 4.2, ['#b4c2cc', '#3e4a8c', '#8695bb', '#cfd8de'], { 'Ángulo de las vetas': -60, 'Centro de la tinta': { x: 0.15, y: 0.95 } }],
    [4.2, 4.4, ['#d9cdb6', '#c39a62', '#e1c79a', '#e6e2d8'], { 'Ángulo de las vetas': 25, Estirado: 4.5, 'Centro de la tinta': { x: 0.55, y: 0.65 } }],
    [4.4, FIN, ['#d9c2cc', '#6d6064', '#c37a9b', '#e9dfe2'], { 'Ángulo de las vetas': -45, 'Centro de la tinta': { x: 0.1, y: 0.25 } }],
  ]
  tramos.forEach(([en, hasta, colores, ajustes], i) =>
    tinta(R, `Cuadro de tinta: imagen ${i + 1}`, en, hasta, colores, { 'Caja: ancho (0 = todo el cuadro)': r4(A(212) * K), 'Caja: alto': r4(A(198) * K), 'Caja: esquinas': r4(A(5) * K), Suavidad: 0, 'Cantidad de tinta': 1.4, ...ajustes }, { claves: claves(en, hasta), curva: 'constante' }),
  )

  // Los rótulos alrededor: un juego hasta 3,3 s y otro después, que se abren un poco mientras la ventana crece.
  const r1 = ui.grupo('Rótulos', { en: C(66), hasta: 3.3 })
  const a = { en: C(66), hasta: 3.3, hacia: [-8, 0] }
  const b = { en: C(66), hasta: 3.3, hacia: [8, 0] }
  rotulo(r1, 'párrafo', 'GOOD MORNING JOHN! OF COURSE,\nLET ME PULL UP THE PRICING\nDETAILS FOR YOU.', 169, 178, { gris: true, ...a })
  rotulo(r1, 'REVIEWING RESPONSES', 'REVIEWING RESPONSES', 172, 218, a)
  rotulo(r1, 'INVESTIGATING TRANSFERS', 'INVESTIGATING TRANSFERS', 172, 470, a)
  rotulo(r1, 'ANALYZING CONVERSATIONS', 'ANALYZING CONVERSATIONS', 930, 152, b)
  rotulo(r1, 'WRITING FIX', 'WRITING FIX', 930, 244, { ...b, en: 2.5 })
  rotulo(r1, 'RUNNING SIMULATIONS', 'RUNNING SIMULATIONS', 930, 272, b)
  rotulo(r1, 'NEW PROCEDURE ADDED', 'NEW PROCEDURE ADDED', 930, 406, { gris: true, ...b, en: 2.6 })
  rotulo(r1, 'PROPOSING CHANGE', 'PROPOSING CHANGE', 930, 425, b)
  const r2 = ui.grupo('Rótulos 2', { en: 3.3, hasta: C(124) })
  const c = { en: 3.3, hasta: C(124), hacia: [-10, 0] }
  const d = { en: 3.3, hasta: C(124), hacia: [10, 0] }
  rotulo(r2, 'MONITORING CALL', 'MONITORING CALL', 125, 219, { ...c, en: 3.45 })
  rotulo(r2, 'párrafo', 'GOOD MORNING JOHN! OF COURSE,\nLET ME PULL UP THE PRICING\nDETAILS FOR YOU.', 128, 253, { gris: true, ...c })
  rotulo(r2, 'REVIEWING RESPONSES', 'REVIEWING RESPONSES', 192, 336, c)
  rotulo(r2, 'INVESTIGATING TRANSFERS', 'INVESTIGATING TRANSFERS', 120, 470, c)
  rotulo(r2, 'ANALYZING CONVERSATIONS', 'ANALYZING CONVERSATIONS', 971, 152, d)
  rotulo(r2, 'FOUND DRIVERS OF ESCALATIONS', 'FOUND DRIVERS OF ESCALATIONS', 976, 174, { gris: true, ...d, en: 3.4 })
  rotulo(r2, 'RUNNING SIMULATIONS', 'RUNNING SIMULATIONS', 1023, 244, d)
  rotulo(r2, 'PROPOSING CHANGE', 'PROPOSING CHANGE', 969, 354, d)
  // Así, con la errata, en el original.
  rotulo(r2, 'ROLLING OUT EXPERIEMNTS', 'ROLLING OUT EXPERIEMNTS', 964, 425, { ...d, en: 3.45 })

  // La cámara entra en la ventana: el botón de pausa del centro crece hasta llenar el paso a la escena 2.
  R.capa({
    tipo: 'forma', nombre: 'Botón de pausa: fondo', forma: 'rect', x: 0.5, y: 0.5, ancho: A(9), alto: A(9), esquinas: 0.18, color: '#fbfaf8', en: C(123), hasta: C(140),
    claves: [{ en: C(123), escala: 1 }, { en: C(128), escala: 2 }, { en: C(132), escala: 4.5 }, { en: C(136), escala: 8.6 }, { en: C(139), escala: 9 }, { en: C(140), escala: 9, opacidad: 0 }], curva: 'suave',
  })
  for (const [lado, dx] of [['izquierda', -1.6], ['derecha', 1.6]]) {
    R.capa({
      tipo: 'forma', nombre: `Botón de pausa: barra ${lado}`, forma: 'rect', x: X(640 + dx), y: 0.5, ancho: A(1.3), alto: A(4.6), color: NEGRO, en: C(123), hasta: C(140),
      claves: [{ en: C(123), escala: 1, x: X(640 + dx) }, { en: C(128), escala: 2, x: X(640 + dx * 2) }, { en: C(132), escala: 4.5, x: X(640 + dx * 4.5) }, { en: C(136), escala: 8.6, x: X(640 + dx * 8.6) }, { en: C(139), escala: 9, x: X(640 + dx * 9) }],
      curva: 'suave',
    })
  }
  // Tras el corte (4,467), el fondo crema de la última imagen mientras el botón se encoge.
  R.capa({ tipo: 'forma', nombre: 'Escena 2: fondo crema', forma: 'rect', ancho: 1.9, alto: 1.1, x: 0.5, y: 0.5, color: '#e7e0cc', en: FIN, hasta: C(140), pista: 1 })
}
