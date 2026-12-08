/**
 * La demo del editor: dos plantillas de voz de Prime Cut Pro, «Motor de voz» y «Agentes de voz», tal como están en la
 * aplicación. `demo-voz.json` trae cada pieza de su timeline (sacado de la aplicación); los videos de `public/media/demo`
 * los pintó su visor cuadro a cuadro.
 */
import datos from './demo-voz.json'
import { locales, type Idioma } from './i18n'
import { portada } from './textos/portada'

export type Pieza = {
  id: number
  /** Pista: la 1 es la de abajo (los fondos). */
  p: number
  /** Empieza y dura (s). */
  i: number
  d: number
  /** Nombre en el catálogo y su grupo («Fondos» para los fondos). */
  n: string
  g: string
  /** Sus textos, separados por «|» cuando lleva más de uno. */
  t: string
  col: string[]
  /** Velocidad de su animación (1 = la normal). */
  v: number
  /** Cómo entra («fade»), si tiene entrada propia. */
  e: string
  /** Posición de su miniatura en la tira de la plantilla. */
  m: number
}

export type Plantilla = {
  id: string
  nombre: string
  nota: string
  fin: number
  piezas: Pieza[]
}

export const FPS = 25
export const plantillas: Plantilla[] = datos
export const video = (p: Plantilla) => `/media/demo/${p.id}.mp4`
export const poster = (p: Plantilla) => `/media/demo/${p.id}.jpg`
export const miniaturas = (p: Plantilla) => `/media/demo/${p.id}-miniaturas.jpg`

export const esFondo = (p: Pieza) => p.g === 'Fondos'
export const activa = (p: Pieza, t: number) => t >= p.i && t < p.i + p.d
export const textos = (p: Pieza) =>
  p.t
    .split(/\||\n/)
    .map((s) => s.trim())
    .filter(Boolean)
export const entrada = (p: Pieza, lang: Idioma) => (p.e === 'fade' ? portada[lang].demo.fundido : portada[lang].demo.laDeLaPieza)

/** La pieza de la pista de arriba que se ve en `t` (o el fondo, si no hay ninguna). */
export function seguida(pl: Plantilla, t: number): Pieza | undefined {
  const vivas = pl.piezas.filter((p) => activa(p, t))
  return vivas.find((p) => !esFondo(p)) ?? vivas[0]
}

const dos = (n: number) => String(n).padStart(2, '0')
/** Como el visor de la aplicación: 00:00:03:12 (horas, minutos, segundos y cuadro). */
export function codigo(t: number) {
  const cuadros = Math.round(t * FPS)
  const s = Math.floor(cuadros / FPS)
  return `00:${dos(Math.floor(s / 60))}:${dos(s % 60)}:${dos(cuadros % FPS)}`
}
/** Como las etiquetas del timeline: «0:03», «1:02». */
export const corto = (s: number) => `${Math.floor(s / 60)}:${dos(Math.round(s) % 60)}`
/** Una duración corta: «2,4 s» en español, «2.4 s» en inglés. */
export const segundos = (s: number, lang: Idioma) => `${s.toLocaleString(locales[lang].html, { maximumFractionDigits: 1 })} s`
