/**
 * Escenas 2 y 3 (4,467 → 10,633): el logotipo que se escribe sobre la rejilla redondeada, la cámara que entra en la
 * caja de chat («Customer support agent»), la pregunta que se escribe y el clic en enviar sobre la tinta azul.
 */
import { X, Y, A, C, r4, INTER, NEGRO, tinta, rejilla, logo, escribe } from './comun.mjs'

/** La caja de chat medida a 9,5 y 10 s (cámara en reposo): 650×186 con el centro en (634, 359). */
export function cajaDeChat(g) {
  g.forma('caja', { x: X(634), y: Y(359), ancho: A(650), alto: A(186), esquinas: 0.22, color: '#ffffff', borde: '#dfe3ea', grosor: A(1.2), propiedades: { sombra: { color: '#1b234026', suavidad: 0.03, y: 0.01 } } })
  g.forma('etiqueta', { x: X(453), y: Y(295.5), ancho: A(262), alto: A(35), esquinas: 1, color: '#ffffff', borde: '#e1e1e6', grosor: A(1.3) })
  g.forma('etiqueta: icono', { forma: 'circle', x: X(339.5), y: Y(295.5), ancho: A(16), alto: A(16), color: '#6b6b72' })
  g.icono('etiqueta: persona', 'icon-user', { x: X(339.5), y: Y(295.5), lado: A(10), color: '#ffffff' })
  g.texto('etiqueta: texto', 'Customer support agent', { izquierda: X(356), y: Y(296), letra: A(16.5), color: '#2a2a2f', fuente: INTER, peso: 500 })
  g.texto('etiqueta: cerrar', '×', { x: X(564), y: Y(295), letra: A(15), color: '#8b8b93', fuente: INTER, peso: 400 })
  g.texto('arroba', '@', { izquierda: X(334), y: Y(416), letra: A(25), color: '#111111', fuente: INTER, peso: 500 })
  g.forma('enviar', { forma: 'circle', x: X(921), y: Y(415), ancho: A(50), alto: A(50), color: '#0d0d0d' })
  g.icono('enviar: flecha', 'icon-arrow-up', { x: X(921), y: Y(415), lado: A(22), color: '#ffffff' })
}

/**
 * La pregunta, escrita a 26 letras por segundo desde `en`, en tres trozos (la aplicación acorta una entrada que pasa de
 * la mitad de la capa, y la caja se va antes de que acabe una sola de 41 letras).
 */
export function pregunta(g, en) {
  const trozos = [['Why do customers ask to', 335], ['talk to a', 611], ['person?', 721]]
  let t = en
  for (const [texto, izquierda] of trozos) {
    g.texto(`pregunta: ${texto}`, texto, { izquierda: X(izquierda), y: Y(347), letra: A(22), color: '#1d1d22', fuente: INTER, peso: 400, ...escribe(texto, t, 26, 0.25) })
    t += [...texto].filter((c) => c.trim()).length / 26
  }
}

export function escena2(R, ui) {
  const T1 = C(270)
  const T2 = C(319)

  // La rejilla de cuadros redondeados (grandes en el centro), que se acerca rápido al principio y luego muy despacio;
  // el logotipo sale de las barras de pausa y se escribe encima (4,7 → 5,6).
  rejilla(R, 'Escena 2: rejilla', C(139), C(228), { 'Zoom en el tiempo': '0:1 0.2:1.35 2.9:1.45', Celda: 0.45, Lente: 0.73, Hueco: 0, Esquinas: 0.14, Línea: '#d6d3ce', Grosor: 1.3 }, { pista: 1 })
  const marca = ui.grupo('Logotipo', { en: C(139), hasta: C(230), ancla: [0.5, 0.5], mov: [[C(139), { dx: X(85) }], [C(160), { dx: X(85) }, 'frena'], [C(168), { dx: X(5) }]] })
  logo(marca, {
    en: C(139),
    hasta: C(230),
    palabras: {
      barra1: { propio: [[C(141), { dx: X(610 - 405 - 85) }, 'suave'], [C(144), { dx: 0 }]] },
      barra2: { propio: [[C(141), { dx: X(662 - 418 - 85) }, 'suave'], [C(144), { dx: 0 }]] },
      eleven: escribe('Eleven', C(143.5), 40, 0.06),
      agents: escribe('Agents', C(143.5), 30, 0.06),
      architect: escribe('Architect', C(160), 40, 0.12),
    },
  })
  // El paso a la caja: la tinta clara entra desde la derecha y tapa el logotipo.
  tinta(R, 'Escena 2: tinta clara', C(222), T1, ['#a9bcc5', '#5f6f96', '#8fa2b6', '#c6d2d7'], { 'Ángulo de las vetas': -20, 'Centro de la tinta': { x: 0.85, y: 0.95 }, Suavidad: 70, 'Cantidad de tinta': 0.6 }, {
    claves: [{ en: C(222), opacidad: 0, x: 0.7 }, { en: C(230), opacidad: 1, x: 0.5 }], curva: 'frena',
  })
  // Escena 3 (corte a 9,0): la tinta azul con su veta rojiza, debajo de la caja.
  tinta(R, 'Escena 3: tinta azul', T1, T2, ['#9fb3c6', '#1f2a5c', '#5d6f9e', '#c8d4de'], { 'Ángulo de las vetas': -62, Estirado: 3.6, Suavidad: 22, 'Centro de la tinta': { x: 0.42, y: 0.62 }, Velocidad: 0.12, 'Cantidad de tinta': 1.3 }, { pista: 1 })
  tinta(R, 'Escena 3: veta rojiza', T1, T2, ['#00000000', '#4a1520', '#6e2f3c', '#00000000'], { 'Ángulo de las vetas': -70, Estirado: 4, Suavidad: 26, 'Centro de la tinta': { x: 0.3, y: 0.95 }, 'Cantidad de tinta': 1 }, { opacidad: 0.8 })

  // La caja de chat: una sola, vista de cerca (×2,62 en (503, 362)) hasta el corte de 9,0 y entera después, para que la
  // pregunta siga escribiéndose a través del corte. Entra deslizándose desde la derecha y fundiéndose. El corte de la
  // cámara cae justo entre dos milésimas (las claves se redondean a milésimas).
  const cam = ui.camara([[C(228), 0.64, Y(362), 2.62, 'frena'], [C(240), X(503), Y(362), 2.62, 'suave'], [8.981, X(498), Y(361), 2.58, 'lineal'], [8.983, 0.5, 0.5, 1]])
  const sale = [[C(230), { opacidad: 0 }, 'suave'], [C(248), { opacidad: 1 }], [C(312), { opacidad: 1, escala: 1 }, 'suave'], [C(318), { escala: 0.98 }], [C(319.5), { opacidad: 0 }]]
  cajaDeChat(ui.grupo('Caja de chat', { en: C(230), hasta: C(320), cam, mov: sale }))
  pregunta(ui.grupo('Caja de chat', { en: C(230), hasta: C(320), cam, mov: sale }), 8.42)
  ui.cursor('Ratón', [[T1, X(1150), Y(640), 'frena'], [9.5, X(932), Y(438), 'suave'], [10.0, X(924), Y(421), 'suave'], [T2, X(926), Y(423)]], { en: T1, hasta: T2, alto: A(44), clics: [10.37] })
}
/** Lo que tarda en verse entero un texto escrito con `escribe`. */
export const fin = (spec) => r4(spec.en + spec.tiempoAnim)
export { NEGRO }
