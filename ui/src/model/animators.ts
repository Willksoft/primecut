/**
 * Animadores de texto, como los de After Effects: un cambio (subir, crecer, teñirse…) que se aplica
 * según un **selector** que recorre las letras, las palabras, las líneas o el bloque entero. Animando
 * por dónde va el selector, la ola pasa por el texto.
 *
 * Un animador puede además ir **atado a la entrada o a la salida** del texto (`when`): entonces no hay
 * selector que mover, cada pieza llega a su sitio según avanza la entrada, una tras otra. Así se
 * dicen con números las animaciones de entrada y salida que antes solo se podían elegir de una lista.
 * Y con `cycle` el cambio se repite sin parar, como los bucles.
 */
import { back, bounce, ease, elastic, staggerProgress, SHARE, type Order, type State, type Unit } from './anim.ts'
import type { FxTrack, PropKeys } from './fxanim.ts'

/** Sobre qué trozos del texto actúa. */
export type AnimatorUnit = Unit
export type AnimatorOrder = 'forward' | 'reverse' | 'center' | 'edges' | 'random'
/** Cómo se reparte el efecto dentro del tramo elegido. */
export type SelectorShape = 'square' | 'up' | 'down' | 'triangle' | 'smooth'
/** La curva con la que pasa de nada a todo (sobre el reparto del selector). */
export type AnimatorEase = 'linear' | 'smooth' | 'in' | 'out'
/** La curva con la que llega a su sitio un animador atado a la entrada o la salida. */
export type AnimatorCurve = 'linear' | 'ease' | 'back' | 'elastic' | 'bounce'
export type CycleShape = 'sine' | 'swell' | 'half' | 'square'

/** Los números de un animador que cambian lo que se ve (no por dónde pasa). */
export type AnimatorChange = 'x' | 'y' | 'scale' | 'scaleX' | 'scaleY' | 'rotate' | 'alpha' | 'blur' | 'skew' | 'spacing' | 'wipe' | 'rise'

export interface AnimatorCycle {
  /** Vueltas por segundo. */
  speed: number
  /** Cuánto se retrasa cada pieza respecto a la anterior, en radianes. */
  spread?: number
  shape?: CycleShape
  /** Con `half`: cuánto se afila el pico. */
  power?: number
  /** Con `square`: la parte de cada vuelta que está encendido, de 0 a 1. */
  duty?: number
  /** Del revés: encendido donde estaría apagado. */
  invert?: boolean
}

export interface Animator {
  unit: AnimatorUnit
  order?: AnimatorOrder
  shape?: SelectorShape
  /** El tramo elegido, de 0 a 1 del texto, y cuánto se ha corrido. */
  start?: number
  end?: number
  offset?: number
  /** Cuánto se suavizan los bordes del tramo, como parte del texto; sin decir, lo que ocupa una pieza. */
  smooth?: number
  ease?: AnimatorEase
  /** Otro reparto al azar: cada número da un orden distinto. */
  seed?: number
  /** Lo que cambia donde está elegido del todo. Distancias y desenfoque, en altos de letra. */
  x?: number
  y?: number
  scale?: number
  /** Solo a lo ancho y solo a lo alto: 1 = igual. */
  scaleX?: number
  scaleY?: number
  rotate?: number
  alpha?: number
  blur?: number
  skew?: number
  /** Espacio que se abre tras cada pieza, en altos de letra. */
  spacing?: number
  /** Parte que asoma, de 0 a 1: de izquierda a derecha y de abajo arriba. */
  wipe?: number
  rise?: number
  /** Las letras se cambian por otras al azar mientras llega. */
  scramble?: boolean
  /** El relleno y el contorno se tiñen de este color donde pasa. */
  color?: string
  outline?: string
  /** Cada pieza se mueve a su aire, así de rápido; 0 = quieto. */
  wiggle?: number
  /** Atado a la entrada o a la salida del texto en vez de a un selector. */
  when?: 'in' | 'out'
  /** Con `when`: tiempo propio de cada pieza, como parte de la entrada (1 = todas a la vez). */
  share?: number
  curve?: AnimatorCurve
  /** Con `when`: la curva propia de algunos cambios, si no es la general. */
  curves?: Partial<Record<AnimatorChange, AnimatorCurve>>
  /** Con `when`: la opacidad llega más rápido que lo demás, tantas veces. */
  alphaRate?: number
  /** Con `when`: las piezas aparecen de golpe, una tras otra. */
  step?: boolean
  /** Se repite sin parar. */
  cycle?: AnimatorCycle
  /** De qué animación de la lista viene, si se hizo a partir de una. */
  from?: string
  /** Cómo se llama en la lista. */
  name?: string
}

export type AnimatorNumber =
  | 'start' | 'end' | 'offset' | 'smooth' | 'x' | 'y' | 'scale' | 'scaleX' | 'scaleY' | 'rotate' | 'alpha' | 'blur' | 'skew' | 'spacing' | 'wipe' | 'rise' | 'share' | 'wiggle'

export const ANIMATOR_UNITS: [AnimatorUnit, string][] = [['char', 'Letra'], ['word', 'Palabra'], ['line', 'Línea'], ['all', 'Todo el bloque']]
export const ANIMATOR_ORDERS: [AnimatorOrder, string][] = [
  ['forward', 'Del principio al final'], ['reverse', 'Del final al principio'], ['center', 'Desde el centro'], ['edges', 'Desde los bordes'], ['random', 'Al azar'],
]
export const SELECTOR_SHAPES: [SelectorShape, string][] = [
  ['square', 'Todo el tramo'], ['up', 'Rampa hacia delante'], ['down', 'Rampa hacia atrás'], ['triangle', 'Pico en medio'], ['smooth', 'Ola suave'],
]
export const ANIMATOR_EASES: [AnimatorEase, string][] = [['linear', 'Recta'], ['smooth', 'Suave'], ['in', 'Arranca despacio'], ['out', 'Frena al final']]
export const ANIMATOR_CURVES: [AnimatorCurve, string][] = [['ease', 'Frena al llegar'], ['linear', 'Recta'], ['back', 'Se pasa y vuelve'], ['elastic', 'Muelle'], ['bounce', 'Bota']]
export const CYCLE_SHAPES: [CycleShape, string][] = [['sine', 'Ida y vuelta'], ['swell', 'Respira'], ['half', 'Solo ida (picos)'], ['square', 'Enciende y apaga']]

/** Cada número de un animador: cómo se llama, entre qué valores va, cuánto vale si no se dice y cómo se enseña. */
export interface AnimatorField {
  field: AnimatorNumber
  /** Como lo llaman los agentes. */
  key: string
  name: string
  group: 'Cambio' | 'Selector' | 'Entrada y salida'
  min: number
  max: number
  rest: number
  factor: number
  unit: string
  step?: number
}

const field = (group: AnimatorField['group'], f: AnimatorNumber, key: string, name: string, min: number, max: number, rest: number, factor: number, unit: string, step = 1): AnimatorField => ({
  group, field: f, key, name, min, max, rest, factor, unit, step,
})

export const ANIMATOR_FIELDS: AnimatorField[] = [
  field('Cambio', 'x', 'x', 'Mover en horizontal', -20, 20, 0, 100, ' %'),
  field('Cambio', 'y', 'y', 'Mover en vertical', -20, 20, 0, 100, ' %'),
  field('Cambio', 'scale', 'escala', 'Tamaño', 0, 10, 1, 100, ' %'),
  field('Cambio', 'scaleX', 'escalaX', 'Estirar a lo ancho', 0, 10, 1, 100, ' %'),
  field('Cambio', 'scaleY', 'escalaY', 'Estirar a lo alto', 0, 10, 1, 100, ' %'),
  field('Cambio', 'rotate', 'giro', 'Giro', -1440, 1440, 0, 1, '°'),
  field('Cambio', 'alpha', 'opacidad', 'Opacidad', 0, 1, 1, 100, ' %'),
  field('Cambio', 'blur', 'desenfoque', 'Desenfoque', 0, 3, 0, 100, ' %'),
  field('Cambio', 'skew', 'inclinacion', 'Inclinación', -80, 80, 0, 1, '°'),
  field('Cambio', 'spacing', 'espaciado', 'Espacio tras cada pieza', -2, 5, 0, 100, ' %'),
  field('Cambio', 'wipe', 'barrido', 'Barrido de lado (parte que se ve)', 0, 1, 1, 100, ' %'),
  field('Cambio', 'rise', 'asomar', 'Asomar de abajo (parte que se ve)', 0, 1, 1, 100, ' %'),
  field('Selector', 'start', 'inicio', 'Principio del tramo', -1, 2, 0, 100, ' %'),
  field('Selector', 'end', 'fin', 'Final del tramo', -1, 2, 1, 100, ' %'),
  field('Selector', 'offset', 'recorrido', 'Recorrido del selector', -2, 2, 0, 100, ' %'),
  field('Selector', 'smooth', 'suavizado', 'Suavizado de los bordes', 0, 1, 0, 100, ' %'),
  field('Entrada y salida', 'share', 'reparto', 'Tiempo propio de cada pieza', 0.05, 1, 0.45, 100, ' %'),
  field('Cambio', 'wiggle', 'temblor', 'Velocidad del temblor', 0, 30, 0, 1, ''),
]

/** Dónde se guarda cada número, para quien solo quiere leerlo. */
export const animatorField = (name: AnimatorNumber): AnimatorField => ANIMATOR_FIELDS.find((f) => f.field === name)!

const clamp = (v: number) => Math.max(0, Math.min(1, v))
const chance = (n: number) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return v - Math.floor(v)
}

/** Dónde queda la pieza `i` de `n` en el recorrido del selector, de 0 a 1. */
export function placeOf(order: AnimatorOrder, i: number, n: number, seed = 0): number {
  const shift = seed * 101
  if (order === 'reverse') return (n - i - 0.5) / n
  if (order === 'center') return Math.abs((i + 0.5) / n - 0.5) * 2
  if (order === 'edges') return 1 - Math.abs((i + 0.5) / n - 0.5) * 2
  if (order === 'random') {
    // Un reparto fijo: el puesto de su número entre los de todas.
    const mine = chance(i + 1 + shift)
    let before = 0
    for (let k = 0; k < n; k++) if (chance(k + 1 + shift) < mine) before++
    return (before + 0.5) / n
  }
  return (i + 0.5) / n
}

const shaped = (ease: AnimatorEase | undefined, w: number): number => {
  if (ease === 'smooth') return w * w * (3 - 2 * w)
  if (ease === 'in') return w * w
  if (ease === 'out') return 1 - (1 - w) * (1 - w)
  return w
}

/** La onda de un animador que se repite, en el instante `time` para la pieza `i`. */
export function cycleWave(cycle: AnimatorCycle, i: number, time: number): number {
  const angle = time * cycle.speed * Math.PI * 2 - i * (cycle.spread ?? 0)
  const shape = cycle.shape ?? 'sine'
  let w: number
  if (shape === 'swell') w = (1 - Math.cos(angle)) / 2
  else if (shape === 'half') w = Math.max(0, Math.sin(angle)) ** (cycle.power ?? 1)
  else if (shape === 'square') {
    const turns = angle / (Math.PI * 2)
    w = turns - Math.floor(turns) < (cycle.duty ?? 0.5) ? 1 : 0
  } else w = Math.sin(angle)
  return cycle.invert ? 1 - w : w
}

/** Cuánto le toca (0 a 1; con temblor o ida y vuelta, de -1 a 1) a la pieza `i` de `n` en ese momento. */
export function weight(animator: Animator, i: number, n: number, time: number): number {
  if (animator.cycle) return cycleWave(animator.cycle, i, time)
  const u = placeOf(animator.order ?? 'forward', i, n, animator.seed)
  const offset = animator.offset ?? 0
  const [a, b] = [(animator.start ?? 0) + offset, (animator.end ?? 1) + offset]
  const [from, to] = [Math.min(a, b), Math.max(a, b)]
  const span = Math.max(1e-4, to - from)
  const p = (u - from) / span
  const shape = animator.shape ?? 'square'
  let w: number
  if (shape === 'square') {
    // Los bordes del tramo se suavizan lo que ocupa una pieza, o lo que diga el animador.
    const feather = animator.smooth === undefined ? 1 / Math.max(1, n) : Math.max(1e-4, animator.smooth)
    w = clamp((u - from) / feather + 0.5) * clamp((to - u) / feather + 0.5)
  } else if (shape === 'up') w = clamp(p)
  else if (shape === 'down') w = 1 - clamp(p)
  else if (p <= 0 || p >= 1) w = 0
  else w = shape === 'triangle' ? 1 - Math.abs(2 * p - 1) : Math.sin(Math.PI * p)
  w = shaped(animator.ease, w)
  if (animator.wiggle) {
    const clock = time * animator.wiggle
    const step = Math.floor(clock)
    const q = clock - step
    const value = (k: number) => chance(k * 13 + i * 7 + 5) * 2 - 1
    w *= value(step) + (value(step + 1) - value(step)) * q * q * (3 - 2 * q)
  }
  return w
}

/** El cambio que le toca con ese peso; giros en radianes. */
export const stateFor = (a: Animator, w: number): Partial<State> => {
  const state: Partial<State> = {
    x: (a.x ?? 0) * w,
    y: (a.y ?? 0) * w,
    scale: Math.max(0.001, 1 + ((a.scale ?? 1) - 1) * w),
    rotate: (((a.rotate ?? 0) * Math.PI) / 180) * w,
    alpha: clamp(1 + ((a.alpha ?? 1) - 1) * Math.abs(w)),
    blur: Math.abs((a.blur ?? 0) * w),
    skew: (((a.skew ?? 0) * Math.PI) / 180) * w,
  }
  if (a.scaleX !== undefined) state.stretch = Math.max(0.001, 1 + (a.scaleX - 1) * w)
  if (a.scaleY !== undefined) state.tall = Math.max(0.001, 1 + (a.scaleY - 1) * w)
  if (a.wipe !== undefined) state.wipe = 1 - (1 - a.wipe) * clamp(Math.abs(w))
  if (a.rise !== undefined) state.rise = 1 - (1 - a.rise) * clamp(Math.abs(w))
  if (a.scramble && Math.abs(w) > 1e-6) state.scramble = true
  return state
}

const CURVES: Record<AnimatorCurve, (p: number) => number> = { linear: (p) => p, ease, back, elastic, bounce }
export const curveFn = (curve: AnimatorCurve | undefined): ((p: number) => number) => CURVES[curve ?? 'ease']

/** Qué le queda a una pieza que va por `p` de su entrada (0 = fuera del todo, 1 = en su sitio). */
export function stateAtProgress(a: Animator, p: number): Partial<State> {
  const left = (name: AnimatorChange) => 1 - curveFn(a.curves?.[name] ?? a.curve)(p)
  const state: Partial<State> = {
    x: (a.x ?? 0) * left('x'),
    y: (a.y ?? 0) * left('y'),
    scale: Math.max(0.001, 1 + ((a.scale ?? 1) - 1) * left('scale')),
    rotate: (((a.rotate ?? 0) * Math.PI) / 180) * left('rotate'),
    blur: Math.abs((a.blur ?? 0) * left('blur')),
    skew: (((a.skew ?? 0) * Math.PI) / 180) * left('skew'),
  }
  // La opacidad puede llegar antes que lo demás.
  const from = a.alpha ?? 1
  state.alpha = a.alphaRate ? clamp(from + (1 - from) * Math.min(1, a.alphaRate * p)) : clamp(1 + (from - 1) * left('alpha'))
  if (a.scaleX !== undefined) state.stretch = Math.max(0.001, 1 + (a.scaleX - 1) * left('scaleX'))
  if (a.scaleY !== undefined) state.tall = Math.max(0.001, 1 + (a.scaleY - 1) * left('scaleY'))
  if (a.wipe !== undefined) state.wipe = 1 - (1 - a.wipe) * left('wipe')
  if (a.rise !== undefined) state.rise = 1 - (1 - a.rise) * left('rise')
  if (a.scramble && p < 1) state.scramble = true
  return state
}

/** Cuánto lleva de su entrada la pieza `i` de `n` de un animador atado a la entrada o a la salida. */
export const progressFor = (a: Animator, i: number, n: number, p: number): number =>
  staggerProgress((a.order ?? 'forward') as Order, Boolean(a.step), a.share ?? SHARE, i, n, p)

/** Los números que cambian lo que se ve, para saber si un animador toca algo. */
export const touchedBy = (a: Animator): AnimatorChange[] =>
  (['x', 'y', 'scale', 'scaleX', 'scaleY', 'rotate', 'alpha', 'blur', 'skew', 'spacing', 'wipe', 'rise'] as const).filter((name) => a[name] !== undefined && a[name] !== (name === 'scale' || name === 'scaleX' || name === 'scaleY' || name === 'alpha' || name === 'wipe' || name === 'rise' ? 1 : 0))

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
  reveal('an-stretch', 'Se estiran a lo ancho', { scaleX: 2.4 }),
  reveal('an-flat', 'Se levantan (a lo alto)', { scaleY: 0.05, y: 0.3 }),
  reveal('an-open', 'Se abren (espaciado)', { spacing: 0.6, alpha: 0 }),
  reveal('an-outline', 'Contorno que se tiñe', { outline: '#ffd60a', alpha: 0.2 }),
  reveal('an-block', 'Todo el bloque a la vez', { y: 0.6, scale: 0.8, blur: 0.3 }, 'all', 0.9),
  wave('an-wave-jump', 'Salto', { y: -0.55 }),
  wave('an-wave-big', 'Se agrandan', { scale: 1.6 }),
  wave('an-wave-color', 'Se tiñen', { color: '#ffd60a' }),
  wave('an-wave-turn', 'Se ladean', { rotate: 22, y: -0.2 }),
  wave('an-wave-glow', 'Destello de color', { color: '#38e8c0', scale: 1.2 }),
  wave('an-wave-wide', 'Se ensanchan', { scaleX: 1.8 }),
  wave('an-wave-outline', 'Contorno que corre', { outline: '#ff2ea6', scale: 1.1 }),
  wave('an-wave-space', 'Se separan al pasar', { spacing: 0.45 }),
  preset('Se mueven solas', 'an-shake', 'Temblor por letra', { unit: 'char', y: 0.16, rotate: 9, wiggle: 9 }),
  preset('Se mueven solas', 'an-float', 'Flotan a su aire', { unit: 'char', y: 0.2, wiggle: 1.6 }),
  preset('Se mueven solas', 'an-blink', 'Parpadean al azar', { unit: 'char', alpha: 0.15, wiggle: 6 }),
  preset('Se mueven solas', 'an-breathe-block', 'Todo respira', { unit: 'all', scale: 1.06, cycle: { speed: 0.5, shape: 'swell' } }),
  preset('Se mueven solas', 'an-sway-words', 'Palabras que se mecen', { unit: 'word', rotate: 7, cycle: { speed: 0.5, spread: 1.6 } }),
  preset('Quietas', 'an-ramp-size', 'De pequeñas a grandes', { unit: 'char', shape: 'up', scale: 1.7 }),
  preset('Quietas', 'an-ramp-fade', 'Se desvanecen', { unit: 'char', shape: 'up', alpha: 0.1 }),
  preset('Quietas', 'an-arc', 'En arco', { unit: 'char', shape: 'smooth', y: -0.7 }),
]

/** Los atajos de un clic, con el nombre con que los conoce quien empieza. */
export const ANIMATOR_SHORTCUTS: [id: string, label: string][] = [
  ['an-fade', 'Letra a letra'],
  ['an-words', 'Palabra a palabra'],
  ['an-lines', 'Línea a línea'],
  ['an-spin', 'Girar'],
  ['an-grow', 'Crecer'],
  ['an-wave-jump', 'Ola de saltos'],
]

/** El texto con ese animador hecho añadido al final, con las claves de su recorrido si las tiene. */
export function withAnimator<T extends { animators?: Animator[]; propKeys?: PropKeys }>(title: T, made: { animator: Animator; offset?: FxTrack }): T {
  const animators = [...(title.animators ?? []), made.animator]
  const propKeys = made.offset ? { ...title.propKeys, [`anim.${animators.length - 1}.offset`]: made.offset } : title.propKeys
  return { ...title, animators, ...(propKeys ? { propKeys } : {}) }
}

/**
 * Las claves de los animadores cuando cambia la lista: `copy` repite las del animador `index` para su
 * copia (que queda justo detrás), `swap` cambia de sitio dos animadores y `remove` quita las del animador
 * y recorre las de los que venían detrás.
 */
export function remapAnimatorKeys(keys: PropKeys | undefined, index: number, op: 'copy' | 'swap' | 'remove', other = index): PropKeys | undefined {
  if (!keys) return undefined
  const out: Record<string, FxTrack> = {}
  const put = (name: string, track: FxTrack) => {
    out[name] = { ...track, keys: track.keys.map((k) => [...k] as typeof k) }
  }
  for (const [name, track] of Object.entries(keys) as [string, FxTrack][]) {
    if (!name.startsWith('anim.')) {
      out[name] = track
      continue
    }
    const [, at, field] = name.split('.')
    const n = Number(at)
    if (op === 'copy') {
      put(`anim.${n > index ? n + 1 : n}.${field}`, track)
      if (n === index) put(`anim.${index + 1}.${field}`, track)
    } else if (op === 'swap') put(`anim.${n === index ? other : n === other ? index : n}.${field}`, track)
    else if (n !== index) put(`anim.${n > index ? n - 1 : n}.${field}`, track)
  }
  return Object.keys(out).length ? (out as PropKeys) : undefined
}

/** Un animador vacío de lo que cambia, para ir añadiéndole cosas: sube un poco por pieza. */
export const blankAnimator = (unit: AnimatorUnit = 'char'): Animator => ({ unit, order: 'forward', shape: 'square', start: 0, end: 1, y: 0.3 })

/**
 * El animador de un ajuste hecho y, si recorre el texto, las claves de su recorrido. Con `mode` «out» el
 * selector va al revés y termina donde acaba la capa: así las letras se van, en vez de llegar.
 */
export function fromPreset(id: string, from: number, length: number, mode: 'in' | 'out' = 'in'): { animator: Animator; offset?: FxTrack } | null {
  const found = ANIMATOR_PRESETS.find((p) => p.id === id)
  if (!found) return null
  if (!found.sweep) return { animator: { ...found.animator, name: found.name } }
  const [a, b, seconds] = found.sweep
  const span = Math.max(0.2, Math.min(seconds, length * 0.8))
  const round = (v: number) => Math.round(v * 1e4) / 1e4
  if (mode === 'out')
    return { animator: { ...found.animator, name: `${found.name} · al salir`, offset: b }, offset: { keys: [[round(from + length - span), b], [round(from + length), a]], ease: 'linear' } }
  return { animator: { ...found.animator, name: found.name, offset: a }, offset: { keys: [[from, a], [round(from + span), b]], ease: 'linear' } }
}
