/**
 * Lo común del anuncio «ElevenAgents Architect» (reel DeZoePdMpYc, 16:9 a 30 cuadros, medido a 1280×720): unidades,
 * letras, colores, el logotipo y las dos piezas propias (la tinta fluida de los fondos y la rejilla redondeada).
 */
import { readFileSync } from 'node:fs'
import { letra } from '../lib.mjs'

export const r4 = (n) => Math.round(n * 10000) / 10000
/** De píxeles de un cuadro de 1280×720 a fracciones: x del ancho, y del alto, tamaños en altos. */
export const X = (px) => r4(px / 1280)
export const Y = (py) => r4(py / 720)
export const A = (p) => r4(p / 720)
/** El segundo en que empieza un cuadro (30 por segundo), medio cuadro antes para que caiga dentro. */
export const C = (cuadro) => r4((cuadro - 0.5) / 30)
/** Lo mismo medido en un cuadro de 960×540 (las hojas de cuadros a tamaño completo). */
export const x9 = (px) => r4(px / 960)
export const y9 = (py) => r4(py / 540)
export const a9 = (p) => r4(p / 540)

export const INTER = letra('inter', 400, 700, 'Inter')
export const MONO = letra('geist-mono', 400, 600, 'Geist Mono')
export const FONDO = '#f4f2f0'
export const NEGRO = '#111111'
export const GRIS = '#8d8b88'
/** El azul grisáceo de «Architect». */
export const LAVANDA = '#646a96'

const TINTA = readFileSync(new URL('./tinta-fluida.js', import.meta.url), 'utf8')
const REJILLA = readFileSync(new URL('./rejilla-redondeada.js', import.meta.url), 'utf8')
const PUNTOS = readFileSync(new URL('./esfera-de-puntos.js', import.meta.url), 'utf8')

/**
 * Tinta fluida (pieza propia): `colores` [fondo, tinta, media, brillo] y lo demás de sus ajustes («Ángulo de las
 * vetas», «Caja: ancho»…). `extra` va a la capa (claves, máscara, opacidad…).
 */
export function tinta(R, nombre, en, hasta, colores, ajustes = {}, extra = {}) {
  const [fondo, tinta, media, brillo] = colores
  return R.capa({
    tipo: 'pieza', pieza: 'propia', nombre, codigo: TINTA, en: r4(en), hasta: r4(hasta), estela: 0,
    controles: { Fondo: fondo, Tinta: tinta, 'Tinta media': media, Brillo: brillo, ...ajustes },
    ...extra,
  })
}

/** La tinta como capa suelta (para ponerla en un grupo de ui.mjs y moverla con él). */
export function tintaCapa(colores, ajustes = {}) {
  const [fondo, tinta, media, brillo] = colores
  return { tipo: 'pieza', pieza: 'propia', codigo: TINTA, estela: 0, controles: { Fondo: fondo, Tinta: tinta, 'Tinta media': media, Brillo: brillo, ...ajustes } }
}

/** La rejilla de cuadros redondeados del fondo del logotipo (pieza propia); `zoom`: claves «segundo:valor» de la capa. */
export function rejilla(R, nombre, en, hasta, ajustes = {}, extra = {}) {
  return R.capa({ tipo: 'pieza', pieza: 'propia', nombre, codigo: REJILLA, en: r4(en), hasta: r4(hasta), estela: 0, controles: ajustes, ...extra })
}

/** La esfera de puntos que gira detrás de «Elevate your customer experiences» (pieza propia). */
export function esferaDePuntos(R, nombre, en, hasta, ajustes = {}, extra = {}) {
  return R.capa({ tipo: 'pieza', pieza: 'propia', nombre, codigo: PUNTOS, en: r4(en), hasta: r4(hasta), estela: 0, controles: ajustes, ...extra })
}

/**
 * El logotipo «IIElevenAgents Architect» medido al final (63,5 s): las dos barras, «Eleven» en negrita, «Agents» y
 * «Architect» en lavanda. `g` es un grupo de ui.mjs; `partes` dice qué palabras van (para escribirlo a trozos).
 */
export function logo(g, { en, hasta, dx = 0, letra = 41, palabras = {} } = {}) {
  const k = letra / 41
  const x = (px) => X(640 + (px - 640) * k + dx)
  const caja = { en, hasta }
  g.forma('barra 1', { x: x(405), y: Y(356), ancho: A(7 * k), alto: A(30 * k), color: NEGRO, ...caja, ...(palabras.barra1 ?? {}) })
  g.forma('barra 2', { x: x(418), y: Y(356), ancho: A(7 * k), alto: A(30 * k), color: NEGRO, ...caja, ...(palabras.barra2 ?? {}) })
  g.texto('Eleven', 'Eleven', { izquierda: x(425), y: Y(357), letra: A(letra), color: NEGRO, fuente: INTER, peso: 700, espaciado: -0.045, ...caja, ...(palabras.eleven ?? {}) })
  g.texto('Agents', 'Agents', { izquierda: x(553), y: Y(357), letra: A(letra), color: NEGRO, fuente: INTER, peso: 400, espaciado: -0.01, ...caja, ...(palabras.agents ?? {}) })
  g.texto('Architect', 'Architect', { izquierda: x(703), y: Y(357), letra: A(letra), color: LAVANDA, fuente: INTER, peso: 400, espaciado: -0.01, ...caja, ...(palabras.architect ?? {}) })
}

/** Se escribe letra a letra desde `en` a `porSegundo` letras por segundo, cada una fundiéndose en `funde`. */
export function escribe(texto, en, porSegundo = 30, funde = 0.12) {
  const n = [...texto].filter((c) => c.trim()).length
  const cada = 1 / porSegundo
  return { en: r4(en), entrada: 'fade|char|forward', tiempoAnim: r4(cada * (n - 1) + funde), ajustes: { entrada: { escalonado: r4(cada), curva: 'linear' } } }
}
