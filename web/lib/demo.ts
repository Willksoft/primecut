/**
 * La demo del editor: los 13 primeros segundos de la plantilla «Tu director de marketing», sacados de la aplicación.
 * `demo-capas.json` trae cada capa tal como está en su proyecto; el video de `public/media/demo` lo pintó el visor.
 */
import datos from './demo-capas.json'

export type Capa = {
  id: number
  /** Nombre en el timeline, con su escena delante («2: A business»). */
  n: string
  /** Pista: la 1 es la de abajo. */
  p: number
  /** Empieza (s). */
  i: number
  /** Dura (s). */
  d: number
  /** Fotogramas clave, en segundos desde el principio de la capa. */
  k: number[]
  /** Lo que cambia entre fotogramas clave. */
  c: string[]
  col: string
  t?: string
  f?: string
  l?: string
  fx?: string[]
  m?: string
  /** Tamaño y posición, en fracción del cuadro. */
  s: number
  x: number
  y: number
  /** Por dónde pasa: [centro x, centro y, escala] 10 veces por segundo desde que empieza, sacado de la aplicación. */
  r: number[][]
}

export const plantilla = 'Tu director de marketing'
export const DURACION = 13
export const FPS = 30
export const capas: Capa[] = datos
export const PISTAS = Math.max(...capas.map((c) => c.p))
export const CLAVES = capas.reduce((n, c) => n + c.k.length, 0)

const FORMAS: Record<string, string> = {
  rect: 'Rectángulo',
  circle: 'Círculo',
  bubble: 'Bocadillo',
  heart: 'Corazón',
  ring: 'Anillo',
  triangle: 'Triángulo',
}
const PROPIEDADES: Record<string, string> = {
  zoom: 'Escala',
  opacity: 'Opacidad',
  x: 'Posición X',
  y: 'Posición Y',
  rotate: 'Giro',
  curve: 'Curva',
}
const EFECTOS: Record<string, string> = { blur: 'Desenfoque', shadow: 'Sombra' }

export const tipo = (c: Capa) => (c.t ? 'Texto' : (FORMAS[c.f ?? ''] ?? 'Forma'))
export const propiedad = (k: string) => PROPIEDADES[k] ?? k
export const efecto = (k: string) => EFECTOS[k] ?? k
/** «web:poppins:latin:400-700:Poppins» → «Poppins». */
export const letra = (c: Capa) => (c.l ? (c.l.split(':').pop() ?? c.l) : 'Inter')
/** Sin el número de escena: «2: A business» → «A business». */
export const nombreCorto = (c: Capa) => c.n.replace(/^\d+:\s*/, '')
export const activa = (c: Capa, t: number) => t >= c.i && t < c.i + c.d

/** Dónde está la capa en el instante `t` y a qué escala, entre las muestras más cercanas. */
export function pose(c: Capa, t: number) {
  const pos = Math.max(0, Math.min(c.r.length - 1, (t - c.i) * 10))
  const a = c.r[Math.floor(pos)]
  const b = c.r[Math.ceil(pos)]
  const f = pos - Math.floor(pos)
  const mezcla = (n: number) => a[n] + (b[n] - a[n]) * f
  return { x: mezcla(0), y: mezcla(1), escala: mezcla(2) }
}

/** Como el visor de la aplicación: 00:00:03:12 (horas, minutos, segundos y cuadro). */
export function codigo(t: number) {
  const cuadros = Math.round(t * FPS)
  const s = Math.floor(cuadros / FPS)
  const dos = (n: number) => String(n).padStart(2, '0')
  return `00:00:${dos(s)}:${dos(cuadros % FPS)}`
}
/** Como las etiquetas del timeline: «0:03». */
export const corto = (s: number) => `0:${String(Math.round(s)).padStart(2, '0')}`
