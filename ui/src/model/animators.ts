/**
 * Animadores de texto, como los de After Effects: un cambio (subir, crecer, teñirse…) que se aplica
 * según un **selector** que recorre las letras, las palabras o las líneas. Animando por dónde va el
 * selector, la ola pasa por el texto.
 */
import type { FxTrack } from './fxanim.ts'

export type AnimatorUnit = 'char' | 'word' | 'line'
export type AnimatorOrder = 'forward' | 'reverse' | 'center' | 'random'
/** Cómo se reparte el efecto dentro del tramo elegido. */
export type SelectorShape = 'square' | 'up' | 'down' | 'triangle' | 'smooth'

export interface Animator {
  unit: AnimatorUnit
  order?: AnimatorOrder
  shape?: SelectorShape
  /** El tramo elegido, de 0 a 1 del texto, y cuánto se ha corrido. */
  start?: number
  end?: number
  offset?: number
  /** Lo que cambia donde está elegido del todo. Distancias y desenfoque, en altos de letra. */
  x?: number
  y?: number
  scale?: number
  rotate?: number
  alpha?: number
  blur?: number
  skew?: number
  color?: string
  /** Cada pieza se mueve a su aire, así de rápido; 0 = quieto. */
  wiggle?: number
}

export type AnimatorNumber = 'start' | 'end' | 'offset' | 'x' | 'y' | 'scale' | 'rotate' | 'alpha' | 'blur' | 'skew'

export const ANIMATOR_UNITS: [AnimatorUnit, string][] = [['char', 'Letra'], ['word', 'Palabra'], ['line', 'Línea']]
export const ANIMATOR_ORDERS: [AnimatorOrder, string][] = [['forward', 'Del principio al final'], ['reverse', 'Del final al principio'], ['center', 'Desde el centro'], ['random', 'Al azar']]
export const SELECTOR_SHAPES: [SelectorShape, string][] = [
  ['square', 'Todo el tramo'], ['up', 'Rampa hacia delante'], ['down', 'Rampa hacia atrás'], ['triangle', 'Pico en medio'], ['smooth', 'Ola suave'],
]

const clamp = (v: number) => Math.max(0, Math.min(1, v))
const chance = (n: number) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return v - Math.floor(v)
}

/** Dónde queda la pieza `i` de `n` en el recorrido del selector, de 0 a 1. */
export function placeOf(order: AnimatorOrder, i: number, n: number): number {
  if (order === 'reverse') return (n - i - 0.5) / n
  if (order === 'center') return Math.abs((i + 0.5) / n - 0.5) * 2
  if (order === 'random') {
    // Un reparto fijo: el puesto de su número entre los de todas.
    const mine = chance(i + 1)
    let before = 0
    for (let k = 0; k < n; k++) if (chance(k + 1) < mine) before++
    return (before + 0.5) / n
  }
  return (i + 0.5) / n
}

/** Cuánto le toca (0 a 1; con temblor, de -1 a 1) a la pieza `i` de `n` en ese momento. */
export function weight(animator: Animator, i: number, n: number, time: number): number {
  const u = placeOf(animator.order ?? 'forward', i, n)
  const offset = animator.offset ?? 0
  const [a, b] = [(animator.start ?? 0) + offset, (animator.end ?? 1) + offset]
  const [from, to] = [Math.min(a, b), Math.max(a, b)]
  const span = Math.max(1e-4, to - from)
  const p = (u - from) / span
  const shape = animator.shape ?? 'square'
  let w: number
  // Los bordes del tramo se suavizan lo que ocupa una pieza.
  if (shape === 'square') w = clamp((u - from) * n + 0.5) * clamp((to - u) * n + 0.5)
  else if (shape === 'up') w = clamp(p)
  else if (shape === 'down') w = 1 - clamp(p)
  else if (p <= 0 || p >= 1) w = 0
  else w = shape === 'triangle' ? 1 - Math.abs(2 * p - 1) : Math.sin(Math.PI * p)
  if (animator.wiggle) {
    const clock = time * animator.wiggle
    const step = Math.floor(clock)
    const q = clock - step
    const value = (k: number) => chance(k * 13 + i * 7 + 5) * 2 - 1
    w *= value(step) + (value(step + 1) - value(step)) * q * q * (3 - 2 * q)
  }
  return w
}

export interface AnimatorState {
  x: number
  y: number
  scale: number
  rotate: number
  alpha: number
  blur: number
  skew: number
}

/** El cambio que le toca con ese peso; giros en radianes. */
export const stateFor = (a: Animator, w: number): AnimatorState => ({
  x: (a.x ?? 0) * w,
  y: (a.y ?? 0) * w,
  scale: Math.max(0.001, 1 + ((a.scale ?? 1) - 1) * w),
  rotate: (((a.rotate ?? 0) * Math.PI) / 180) * w,
  alpha: clamp(1 + ((a.alpha ?? 1) - 1) * Math.abs(w)),
  blur: Math.abs((a.blur ?? 0) * w),
  skew: (((a.skew ?? 0) * Math.PI) / 180) * w,
})

export interface AnimatorPreset {
  id: string
  name: string
  group: string
  animator: Animator
  /** El selector pasa de un sitio a otro durante estos segundos. */
  sweep?: [from: number, to: number, seconds: number]
}

const preset = (group: string, id: string, name: string, animator: Animator, sweep?: AnimatorPreset['sweep']): AnimatorPreset => ({ group, id, name, animator, sweep })

/** Revelar: lo que está por delante del selector sigue escondido; al pasar, queda en su sitio. */
const reveal = (id: string, name: string, change: Partial<Animator>, unit: AnimatorUnit = 'char', seconds = 1.2) =>
  preset('Aparecen una a una', id, name, { unit, shape: 'up', start: 0, end: 0.25, alpha: 0, ...change }, [-0.25, 1, seconds])
/** Una ola que cruza el texto y lo deja como estaba. */
const wave = (id: string, name: string, change: Partial<Animator>) =>
  preset('Ola que cruza', id, name, { unit: 'char', shape: 'smooth', start: 0, end: 0.3, ...change }, [-0.3, 1, 1.4])

export const ANIMATOR_PRESETS: AnimatorPreset[] = [
  reveal('an-fade', 'Fundido por letra', {}),
  reveal('an-rise', 'Suben', { y: 0.9 }),
  reveal('an-drop', 'Caen', { y: -0.9 }),
  reveal('an-grow', 'Crecen', { scale: 0.2 }),
  reveal('an-shrink', 'Encogen al llegar', { scale: 2.4 }),
  reveal('an-spin', 'Giran al llegar', { rotate: -90, y: 0.4 }),
  reveal('an-focus', 'Se enfocan', { blur: 0.5 }),
  reveal('an-slide', 'Derrapan', { x: 1.5, skew: -25 }),
  reveal('an-words', 'Palabra a palabra', { y: 0.6, blur: 0.25 }, 'word', 1.4),
  reveal('an-lines', 'Línea a línea', { y: 0.8 }, 'line', 1),
  reveal('an-random', 'En desorden', { scale: 0.4, order: 'random' }),
  reveal('an-center', 'Desde el centro', { y: 0.7, order: 'center' }),
  wave('an-wave-jump', 'Salto', { y: -0.55 }),
  wave('an-wave-big', 'Se agrandan', { scale: 1.6 }),
  wave('an-wave-color', 'Se tiñen', { color: '#ffd60a' }),
  wave('an-wave-turn', 'Se ladean', { rotate: 22, y: -0.2 }),
  wave('an-wave-glow', 'Destello de color', { color: '#38e8c0', scale: 1.2 }),
  preset('Se mueven solas', 'an-shake', 'Temblor por letra', { unit: 'char', y: 0.16, rotate: 9, wiggle: 9 }),
  preset('Se mueven solas', 'an-float', 'Flotan a su aire', { unit: 'char', y: 0.2, wiggle: 1.6 }),
  preset('Se mueven solas', 'an-blink', 'Parpadean al azar', { unit: 'char', alpha: 0.15, wiggle: 6 }),
  preset('Quietas', 'an-ramp-size', 'De pequeñas a grandes', { unit: 'char', shape: 'up', scale: 1.7 }),
  preset('Quietas', 'an-ramp-fade', 'Se desvanecen', { unit: 'char', shape: 'up', alpha: 0.1 }),
  preset('Quietas', 'an-arc', 'En arco', { unit: 'char', shape: 'smooth', y: -0.7 }),
]

/** El animador de un ajuste hecho y, si recorre el texto, las claves de su recorrido desde `from`. */
export function fromPreset(id: string, from: number, length: number): { animator: Animator; offset?: FxTrack } | null {
  const found = ANIMATOR_PRESETS.find((p) => p.id === id)
  if (!found) return null
  if (!found.sweep) return { animator: { ...found.animator } }
  const [a, b, seconds] = found.sweep
  const end = from + Math.max(0.2, Math.min(seconds, length * 0.8))
  return { animator: { ...found.animator, offset: a }, offset: { keys: [[from, a], [Math.round(end * 1e4) / 1e4, b]], ease: 'linear' } }
}
