/**
 * Animaciones de texto: cómo está cada letra, palabra, línea o el bloque entero en un
 * momento dado. La salida es la entrada vista al revés.
 */

import { colorMoves, fxMoves, type ColorKeys, type FxKeys } from './fxanim.ts'
import { pathMoves, type PathKey } from './pen.ts'
import { ADDITIONS, additionOf, mixed, touched } from './anim-mix.ts'
import { MORE_EFFECTS, MORE_LOOPS } from './anim-more.ts'

export type Unit = 'char' | 'word' | 'line' | 'all'

/** Cambios sobre la posición normal. Distancias y desenfoque, en altos de letra. */
export interface State {
  alpha: number
  x: number
  y: number
  scale: number
  /** Escala solo a lo ancho y solo a lo alto. */
  stretch: number
  tall: number
  /** Inclinación, en radianes. */
  skew: number
  /** Radianes. */
  rotate: number
  blur: number
  /** Parte que ya asoma, de 0 a 1: de izquierda a derecha o de abajo arriba. */
  wipe?: number
  rise?: number
  /** Las letras se cambian por otras al azar hasta que se descubren. */
  scramble?: boolean
}

export const REST: State = { alpha: 1, x: 0, y: 0, scale: 1, stretch: 1, tall: 1, skew: 0, rotate: 0, blur: 0 }

export type Order = 'forward' | 'reverse' | 'center' | 'edges' | 'random'

export interface Motion {
  /** "efecto|unidad|orden". */
  id: string
  /** El efecto sin la unidad ni el orden. */
  effect: string
  name: string
  group: string
  unit: Unit
  order: Order
  /** Aparecen de golpe, una tras otra. */
  step?: boolean
  /** `p` va de 0 (todavía fuera) a 1 (en su sitio). `n` es un número fijo propio de la pieza. */
  at: (p: number, n: number) => Partial<State>
}

/**
 * Una curva elegida por quien edita el texto: mientras se calcula una animación manda sobre la que trae
 * (ver animtune.ts y `withCurve`). Sin curva elegida, todo sale como siempre.
 */
let chosen: ((p: number) => number) | null = null

/** Calcula `run` con esa curva en lugar de las de las animaciones. */
export function withCurve<T>(fn: ((p: number) => number) | undefined, run: () => T): T {
  const before = chosen
  chosen = fn ?? null
  try {
    return run()
  } finally {
    chosen = before
  }
}

/** Las curvas con las que llegan a su sitio. */
export const ease = (p: number) => (chosen ? chosen(p) : 1 - (1 - p) ** 3)
export const back = (p: number) => (chosen ? chosen(p) : 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2)
export const elastic = (p: number) => (chosen ? chosen(p) : p <= 0 ? 0 : p >= 1 ? 1 : 2 ** (-9 * p) * Math.sin((p * 9 - 0.75) * ((2 * Math.PI) / 3)) + 1)
export function bounce(p: number): number {
  if (chosen) return chosen(p)
  const k = 7.5625
  if (p < 1 / 2.75) return k * p * p
  if (p < 2 / 2.75) return k * (p -= 1.5 / 2.75) * p + 0.75
  if (p < 2.5 / 2.75) return k * (p -= 2.25 / 2.75) * p + 0.9375
  return k * (p -= 2.625 / 2.75) * p + 0.984375
}
/** Número "al azar" pero siempre el mismo para la misma pieza: entre -1 y 1. */
export const noise = (seed: number) => (((Math.sin(seed * 127.1 + 311.7) * 43758.5453) % 1) + 1) % 1 * 2 - 1

const shows = (p: number) => Math.min(1, p * 1.6)

const blurred = (state: Partial<State>, p: number, amount = 0.6): Partial<State> => ({ ...state, blur: (1 - p) * amount })

interface Effect {
  id: string
  name: string
  group: string
  step?: boolean
  at: Motion['at']
}

const fx = (group: string, id: string, name: string, at: Motion['at'], step?: boolean): Effect => ({ group, id, name, at, step })

/** De dónde viene cada dirección, en altos de letra. */
const SIDES: [id: string, name: string, x: number, y: number][] = [
  ['up', 'sube', 0, 1.2],
  ['down', 'baja', 0, -1.2],
  ['left', 'desde la izquierda', -3, 0],
  ['right', 'desde la derecha', 3, 0],
  ['upleft', 'desde abajo izq.', -2, 1.2],
  ['upright', 'desde abajo der.', 2, 1.2],
  ['downleft', 'desde arriba izq.', -2, -1.2],
  ['downright', 'desde arriba der.', 2, -1.2],
]

/** Cada dirección con una forma de moverse; `left` es lo que le falta por recorrer, de 1 a 0. */
const toward = (group: string, prefix: string, label: string, sides: number, left: (p: number) => number, extra: (p: number) => Partial<State> = () => ({})) =>
  SIDES.slice(0, sides).map(([id, name, x, y]) =>
    fx(group, `${prefix}${id}`, `${label} ${name}`, (p) => ({ alpha: shows(p), x: x * left(p), y: y * left(p), ...extra(p) })),
  )

/** Los dos sentidos de un giro, una inclinación… */
const both = (group: string, id: string, name: string, at: (p: number, sign: number) => Partial<State>) => [
  fx(group, `${id}-cw`, `${name} ↻`, (p) => at(p, 1)),
  fx(group, `${id}-ccw`, `${name} ↺`, (p) => at(p, -1)),
]

const TURN = Math.PI * 2

const EFFECTS: Effect[] = [
  fx('Fundido', 'fade', 'Fundido', (p) => ({ alpha: p })),
  fx('Fundido', 'step', 'Máquina de escribir', (p) => ({ alpha: p }), true),
  fx('Fundido', 'flicker', 'Neón que enciende', (p, n) => ({ alpha: p >= 1 ? 1 : noise(n + Math.floor(p * 12)) < p * 2 - 1 ? 1 : 0.08 })),
  fx('Fundido', 'flash', 'Destello', (p) => ({ alpha: p >= 1 ? 1 : Math.sin(p * Math.PI * 3.5) ** 2 })),

  fx('Desenfoque', 'blur', 'Enfocar', (p) => blurred({ alpha: shows(p) }, p)),
  fx('Desenfoque', 'blur-strong', 'Enfocar de lejos', (p) => blurred({ alpha: p }, p, 1.5)),
  fx('Desenfoque', 'blur-zoom-in', 'Enfoque que crece', (p) => blurred({ alpha: shows(p), scale: 0.4 + 0.6 * ease(p) }, p)),
  fx('Desenfoque', 'blur-zoom-out', 'Enfoque que encoge', (p) => blurred({ alpha: shows(p), scale: 1.8 - 0.8 * ease(p) }, p)),
  fx('Desenfoque', 'blur-stretch', 'Estela', (p) => blurred({ alpha: shows(p), stretch: 1.9 - 0.9 * ease(p) }, p)),
  fx('Desenfoque', 'blur-tall', 'Estela vertical', (p) => blurred({ alpha: shows(p), tall: 2.2 - 1.2 * ease(p) }, p)),

  ...toward('Deslizar', '', 'Desliza:', 8, (p) => 1 - ease(p)),
  ...toward('Deslizar y enfocar', 'blur-', 'Enfoca y', 8, (p) => 1 - ease(p), (p) => ({ blur: (1 - p) * 0.6 })),
  ...toward('Rebote', 'back-', 'Se pasa:', 4, (p) => 1 - back(p)),
  ...toward('Rebote', 'elastic-', 'Elástico:', 4, (p) => 1 - elastic(p)),
  ...toward('Rebote', 'bounce-', 'Bota:', 4, (p) => 1 - bounce(p)),

  fx('Escala', 'grow', 'Crecer', (p) => ({ alpha: shows(p), scale: 0.3 + 0.7 * ease(p) })),
  fx('Escala', 'shrink', 'Encoger', (p) => ({ alpha: shows(p), scale: 2.2 - 1.2 * ease(p) })),
  fx('Escala', 'pop', 'Saltar', (p) => ({ alpha: shows(p), scale: back(p) })),
  fx('Escala', 'elastic-pop', 'Muelle', (p) => ({ alpha: shows(p), scale: Math.max(0.001, elastic(p)) })),
  fx('Escala', 'bounce-grow', 'Crecer botando', (p) => ({ alpha: shows(p * 2), scale: Math.max(0.001, bounce(p)) })),
  fx('Escala', 'stamp', 'Sello', (p) => ({ alpha: shows(p), scale: 3 - 2 * ease(p) })),
  fx('Escala', 'stretch-wide', 'Estirar a lo ancho', (p) => ({ alpha: shows(p), stretch: 2.4 - 1.4 * ease(p) })),
  fx('Escala', 'stretch-narrow', 'Desplegar a lo ancho', (p) => ({ alpha: shows(p), stretch: Math.max(0.001, back(p)) })),
  fx('Escala', 'stretch-tall', 'Estirar a lo alto', (p) => ({ alpha: shows(p), tall: 2.6 - 1.6 * ease(p) })),
  fx('Escala', 'squash', 'Desplegar a lo alto', (p) => ({ alpha: shows(p), tall: Math.max(0.001, back(p)) })),
  fx('Escala', 'jelly', 'Gelatina', (p) => {
    const wobble = Math.sin(p * Math.PI * 5) * (1 - p) * 0.45
    return { alpha: shows(p), stretch: 1 + wobble, tall: 1 - wobble }
  }),
  fx('Escala', 'beat', 'Doble latido', (p) => ({ alpha: shows(p), scale: 1 + Math.sin(p * Math.PI * 4) * (1 - p) * 0.5 })),

  ...both('Giro', 'spin', 'Girar', (p, k) => ({ alpha: shows(p), rotate: k * (1 - ease(p)) * -Math.PI })),
  ...both('Giro', 'spin-grow', 'Girar y crecer', (p, k) => ({ alpha: shows(p), rotate: k * (1 - ease(p)) * -Math.PI, scale: ease(p) })),
  ...both('Giro', 'spin-shrink', 'Girar y encoger', (p, k) => ({ alpha: shows(p), rotate: k * (1 - ease(p)) * -Math.PI, scale: 2.5 - 1.5 * ease(p) })),
  ...both('Giro', 'tilt', 'Inclinado', (p, k) => ({ alpha: shows(p), rotate: k * 0.5 * (1 - back(p)), y: 0.6 * (1 - ease(p)) })),
  ...both('Giro', 'swing', 'Columpio', (p, k) => ({ alpha: shows(p), rotate: k * 0.45 * (1 - elastic(p)) })),
  ...both('Giro', 'whirl', 'Remolino', (p, k) => ({ alpha: shows(p), rotate: k * (1 - ease(p)) * -TURN, scale: ease(p) })),

  fx('Volteo', 'flip-x', 'Voltear de lado', (p) => ({ alpha: shows(p), stretch: Math.cos((1 - ease(p)) * Math.PI) || 0.001 })),
  fx('Volteo', 'flip-y', 'Voltear de arriba', (p) => ({ alpha: shows(p), tall: Math.cos((1 - ease(p)) * Math.PI) || 0.001 })),
  fx('Volteo', 'flip-x-blur', 'Voltear de lado y enfocar', (p) => blurred({ alpha: shows(p), stretch: Math.cos((1 - ease(p)) * Math.PI) || 0.001 }, p)),
  fx('Volteo', 'flip-y-blur', 'Voltear de arriba y enfocar', (p) => blurred({ alpha: shows(p), tall: Math.cos((1 - ease(p)) * Math.PI) || 0.001 }, p)),

  ...both('Inclinar', 'skew', 'Enderezar', (p, k) => ({ alpha: shows(p), skew: k * 0.9 * (1 - ease(p)) })),
  ...both('Inclinar', 'skew-slide', 'Derrapar', (p, k) => ({ alpha: shows(p), skew: k * -0.7 * (1 - back(p)), x: k * -3 * (1 - ease(p)) })),

  fx('Asomar', 'wipe', 'Barrido', (p) => ({ wipe: p })),
  fx('Asomar', 'rise', 'Asomar', (p) => ({ rise: ease(p) })),
  fx('Asomar', 'rise-spin', 'Asomar girando', (p) => ({ rise: ease(p), rotate: 0.25 * (1 - ease(p)) })),
  fx('Asomar', 'rise-blur', 'Asomar y enfocar', (p) => blurred({ rise: ease(p) }, p, 0.35)),

  ...both('Caída', 'tumble', 'Caer rodando', (p, k) => ({ alpha: shows(p * 2), y: -2.4 * (1 - bounce(p)), rotate: k * 1.4 * (1 - ease(p)) })),
  ...both('Caída', 'leaf', 'Hoja que cae', (p, k) => ({ alpha: shows(p), y: -2 * (1 - p), x: k * Math.sin(p * Math.PI * 3) * (1 - p), rotate: k * Math.sin(p * Math.PI * 3) * (1 - p) * 0.6 })),

  ...both('Recorrido', 'spiral', 'Espiral', (p, k) => {
    const r = 3 * (1 - ease(p))
    return { alpha: shows(p), x: Math.cos(k * p * TURN) * r, y: Math.sin(k * p * TURN) * r }
  }),
  ...both('Recorrido', 'arc', 'Arco', (p, k) => ({ alpha: shows(p), x: k * -3 * (1 - ease(p)), y: -Math.sin(p * Math.PI) * 1.6 })),
  fx('Recorrido', 'wave-in', 'Ola que llega', (p) => ({ alpha: shows(p), y: Math.sin(p * Math.PI * 4) * (1 - p) * 1.2 })),

  fx('Descifrar', 'scramble', 'Descifrar', (p) => (p >= 1 ? {} : { scramble: true })),
  fx('Descifrar', 'scramble-fade', 'Descifrar apareciendo', (p) => (p >= 1 ? {} : { alpha: shows(p * 3), scramble: true })),
  fx('Descifrar', 'scramble-pop', 'Descifrar creciendo', (p) => (p >= 1 ? {} : { scale: 0.6 + 0.4 * ease(p), scramble: true })),

  fx('Caos', 'scatter', 'Juntarse', (p, n) => ({ alpha: shows(p), x: noise(n) * 3 * (1 - ease(p)), y: noise(n + 7) * 3 * (1 - ease(p)), rotate: noise(n + 3) * 2 * (1 - ease(p)) })),
  fx('Caos', 'scatter-zoom', 'Explosión al revés', (p, n) => ({ alpha: shows(p), x: noise(n) * 5 * (1 - ease(p)), y: noise(n + 7) * 3 * (1 - ease(p)), scale: 1 + Math.abs(noise(n + 1)) * 2.5 * (1 - ease(p)) })),
  fx('Caos', 'glitch', 'Interferencia', (p, n) => {
    const tick = Math.floor(p * 18) + n
    return p >= 1 ? {} : { alpha: noise(tick + 2) > -0.4 ? 1 : 0.2, x: noise(tick) * 0.5 * (1 - p), y: noise(tick + 9) * 0.15 * (1 - p) }
  }),
  fx('Caos', 'shake-in', 'Llega temblando', (p, n) => ({ alpha: shows(p), x: noise(Math.floor(p * 30) + n) * 0.35 * (1 - p), y: noise(Math.floor(p * 30) + n + 5) * 0.35 * (1 - p) })),
  fx('Caos', 'drift', 'Desde cualquier sitio', (p, n) => ({ alpha: p, x: noise(n + 11) * 4 * (1 - ease(p)), y: noise(n + 23) * 4 * (1 - ease(p)), blur: (1 - p) * 0.5 })),
]

EFFECTS.push(...MORE_EFFECTS)
// Segunda tanda: maneras de entrar que no había.
EFFECTS.push(
  fx('Novedades', 'domino', 'Fichas de dominó', (p) => ({ alpha: shows(p), rotate: -1.57 * (1 - bounce(p)), x: -0.5 * (1 - bounce(p)), y: 0.35 * (1 - bounce(p)) })),
  fx('Novedades', 'pendulum', 'Colgadas de un hilo', (p) => ({ alpha: shows(p), y: -2 * (1 - ease(p)), rotate: Math.sin(p * 11) * (1 - p) * 1.1, x: Math.sin(p * 11) * (1 - p) * 0.7 })),
  fx('Novedades', 'slingshot', 'Tirachinas', (p) => {
    // Primero se echa hacia atrás y luego sale disparada.
    const far = p < 0.4 ? -2 - 2 * ease(p / 0.4) : -4 * (1 - back((p - 0.4) / 0.6))
    return { alpha: shows(p), x: far, stretch: p < 0.4 ? 1 - 0.35 * (p / 0.4) : 1 + 0.9 * Math.max(0, 1 - (p - 0.4) / 0.4) }
  }),
  fx('Novedades', 'balloon', 'Globo que se infla', (p) => ({ alpha: shows(p * 2), stretch: Math.max(0.001, elastic(p)), tall: Math.max(0.001, back(Math.min(1, p * 1.4))), y: 1.5 * (1 - ease(p)) })),
  fx('Novedades', 'magnet', 'Imán', (p, n) => ({ alpha: shows(p * 2), x: noise(n + 31) * 5 * (1 - p ** 4), y: noise(n + 47) * 2.5 * (1 - p ** 4), stretch: 1 + 0.5 * p ** 4 * (1 - p) * 8 })),
  fx('Novedades', 'orbit-in', 'Llegan orbitando', (p, n) => ({ alpha: shows(p), x: Math.cos(n + p * 9.4) * 2.6 * (1 - ease(p)), y: Math.sin(n + p * 9.4) * 1.1 * (1 - ease(p)), scale: 1 + Math.sin(n + p * 9.4) * 0.5 * (1 - ease(p)) })),
  fx('Novedades', 'unroll', 'Se desenrolla', (p) => ({ alpha: shows(p * 2), tall: Math.max(0.001, ease(p)), y: -0.7 * (1 - ease(p)), skew: Math.sin(p * Math.PI * 2) * 0.6 * (1 - p) })),
  fx('Novedades', 'trapdoor', 'Trampilla', (p) => ({ alpha: shows(p * 2), tall: Math.max(0.001, Math.abs(Math.cos((1 - bounce(p)) * 1.5))), y: 0.9 * (1 - bounce(p)) })),
  fx('Novedades', 'focus-pull', 'Cambio de foco', (p) => ({ alpha: 0.15 + 0.85 * shows(p), blur: p >= 1 ? 0 : Math.abs(Math.cos(p * Math.PI * 1.5)) * (1 - p) * 1.4, scale: 1 + Math.sin(p * Math.PI * 3) * (1 - p) * 0.18 })),
  fx('Novedades', 'teleport', 'Teletransporte', (p, n) => {
    const hop = Math.floor(p * 7)
    return p >= 1 ? {} : { alpha: p * 7 - hop < 0.7 ? 0.3 + 0.7 * p : 0, x: noise(n + hop * 3) * 3 * (1 - p), y: noise(n + hop * 5) * 1.5 * (1 - p), scale: 1 + Math.abs(noise(n + hop)) * (1 - p) }
  }),
  fx('Novedades', 'skid', 'Frenazo', (p) => ({ alpha: shows(p * 2), x: 5 * (1 - ease(p)), skew: p >= 1 ? 0 : Math.sin(p * Math.PI * 3) * (1 - p) * 1.1, stretch: 1 + 0.5 * (1 - ease(p)) })),
  fx('Novedades', 'heartbeat-in', 'Aparece latiendo', (p) => ({ alpha: p, scale: p >= 1 ? 1 : 1 + 0.75 * Math.max(0, Math.sin(p * Math.PI * 6)) ** 4 * (1 - p) - 0.35 * (1 - p) })),
)

export const UNITS: [Unit, string][] = [
  ['char', 'Letra'],
  ['word', 'Palabra'],
  ['line', 'Línea'],
  ['all', 'Todo'],
]

export const ORDERS: [Order, string][] = [
  ['forward', 'Del principio al final'],
  ['reverse', 'Del final al principio'],
  ['center', 'Desde el centro'],
  ['edges', 'Desde los bordes'],
  ['random', 'Al azar'],
]

/** Moviéndose todo a la vez no hay orden; con pocas líneas, centro y bordes casi se confunden. */
export const ordersOf = (unit: Unit): Order[] =>
  unit === 'all' ? ['forward'] : unit === 'line' ? ['forward', 'reverse', 'center', 'random'] : ORDERS.map(([id]) => id)

const unitName = (unit: Unit) => UNITS.find(([id]) => id === unit)![1].toLowerCase()
const orderName = (order: Order) => ORDERS.find(([id]) => id === order)![1].toLowerCase()

/** Todas las combinaciones de efecto, por qué entra y en qué orden. */
export const MOTIONS: Motion[] = EFFECTS.flatMap((effect) =>
  UNITS.flatMap(([unit]) =>
    ordersOf(unit).map((order) => ({
      id: `${effect.id}|${unit}|${order}`,
      effect: effect.id,
      name:
        unit === 'all'
          ? `${effect.name} · todo`
          : `${effect.name} · por ${unitName(unit)}${order === 'forward' ? '' : `, ${orderName(order)}`}`,
      group: effect.group,
      unit,
      order,
      step: effect.step,
      at: effect.at,
    })),
  ),
)

/** Los efectos sueltos, para elegirlos en el panel. */
export const KINDS = EFFECTS.map(({ id, name, group }) => ({ id, name, group }))

export const motionId = (effect: string, unit: Unit, order: Order) =>
  `${effect}|${unit}|${ordersOf(unit).includes(order) ? order : 'forward'}`

/** Nombres que tenían las primeras animaciones, por si un proyecto los guarda. */
const OLD: Record<string, string> = {}
for (const [name, effect, unit, order = 'forward'] of [
  ['fade', 'fade', 'all'], ['fade-char', 'fade', 'char'], ['fade-word', 'fade', 'word'], ['fade-line', 'fade', 'line'],
  ['fade-reverse', 'fade', 'char', 'reverse'], ['fade-center', 'fade', 'char', 'center'], ['fade-random', 'fade', 'char', 'random'],
  ['blur', 'blur', 'all'], ['blur-char', 'blur', 'char'], ['blur-word', 'blur', 'word'], ['blur-line', 'blur', 'line'],
  ['blur-random', 'blur', 'char', 'random'], ['blur-zoom', 'blur-zoom-out', 'all'], ['blur-up', 'blur-up', 'char'],
  ['blur-side', 'blur-stretch', 'all'], ['up', 'up', 'all'], ['up-char', 'up', 'char'], ['up-word', 'up', 'word'],
  ['up-line', 'up', 'line'], ['down', 'down', 'all'], ['down-char', 'down', 'char'], ['down-line', 'down', 'line'],
  ['left', 'left', 'all'], ['right', 'right', 'all'], ['left-char', 'left', 'char'], ['cross-line', 'left', 'line'],
  ['rise-line', 'rise', 'line'], ['rise-word', 'rise', 'word'], ['wipe', 'wipe', 'all'], ['wipe-line', 'wipe', 'line'],
  ['zoom-in', 'grow', 'all'], ['zoom-out', 'shrink', 'all'], ['pop-char', 'pop', 'char'], ['pop-word', 'pop', 'word'],
  ['stamp', 'stamp', 'word'], ['stretch', 'stretch-wide', 'all'], ['open', 'stretch-narrow', 'line'],
  ['spin-char', 'spin-grow-ccw', 'char'], ['flip-char', 'flip-x', 'char'], ['tilt-word', 'tilt-ccw', 'word'],
  ['swing', 'swing-cw', 'line'], ['whirl', 'whirl-cw', 'all'], ['bounce-char', 'bounce-down', 'char'],
  ['bounce-word', 'bounce-down', 'word'], ['bounce', 'bounce-down', 'all'], ['elastic-char', 'elastic-up', 'char'],
  ['elastic', 'elastic-pop', 'all'], ['type', 'step', 'char'], ['type-word', 'step', 'word'], ['type-line', 'step', 'line'],
  ['scatter', 'scatter', 'char'], ['glitch', 'glitch', 'all'], ['flicker', 'flicker', 'char', 'random'],
] as [string, string, Unit, Order?][])
  OLD[name] = motionId(effect, unit, order)

/** Movimiento que no para mientras el texto está en pantalla. */
export interface Loop {
  id: string
  name: string
  unit: Unit
  at: (seconds: number, index: number) => Partial<State>
}

const turn = Math.PI * 2

export const LOOPS: Loop[] = [
  { id: 'wave', name: 'Ola', unit: 'char', at: (t, i) => ({ y: Math.sin(t * 1.2 * turn - i * 0.55) * 0.18 }) },
  { id: 'jump', name: 'Saltitos', unit: 'char', at: (t, i) => ({ y: -Math.max(0, Math.sin(t * turn - i * 0.4)) * 0.35 }) },
  { id: 'pulse', name: 'Latido suave', unit: 'all', at: (t) => ({ scale: 1 + Math.sin(t * turn) * 0.05 }) },
  { id: 'heartbeat', name: 'Corazón', unit: 'all', at: (t) => ({ scale: 1 + Math.max(0, Math.sin(t * turn * 2)) ** 6 * 0.14 }) },
  { id: 'float', name: 'Flotar', unit: 'all', at: (t) => ({ y: Math.sin(t * turn * 0.4) * 0.22 }) },
  { id: 'sway', name: 'Balanceo', unit: 'all', at: (t) => ({ rotate: Math.sin(t * turn * 0.5) * 0.05 }) },
  { id: 'shake', name: 'Temblor', unit: 'all', at: (t) => ({ x: noise(Math.floor(t * 24)) * 0.06, y: noise(Math.floor(t * 24) + 5) * 0.06 }) },
  { id: 'wiggle', name: 'Letras inquietas', unit: 'char', at: (t, i) => ({ rotate: noise(Math.floor(t * 10) + i * 13) * 0.14 }) },
  { id: 'blink', name: 'Parpadeo', unit: 'all', at: (t) => ({ alpha: t % 1 < 0.6 ? 1 : 0.15 }) },
  { id: 'shine', name: 'Brillo que corre', unit: 'char', at: (t, i) => ({ alpha: 0.55 + 0.45 * Math.max(0, Math.sin(t * turn * 0.8 - i * 0.4)) }) },
  { id: 'breathe', name: 'Respirar', unit: 'all', at: (t) => ({ blur: (1 - Math.cos(t * turn * 0.5)) * 0.04, alpha: 0.85 + 0.15 * Math.cos(t * turn * 0.5) }) },
]

LOOPS.push(...MORE_LOOPS)

const byId = new Map(MOTIONS.map((motion) => [motion.id, motion]))
const effectById = new Map(EFFECTS.map((e) => [e.id, e]))

/** "efecto+añadido|unidad|orden": se arma la primera vez que se pide. */
function mix(id: string): Motion | undefined {
  const [what, unit, order] = id.split('|') as [string, Unit, Order]
  const [base, ids] = what.split('+')
  const effect = effectById.get(base)
  const extras = ids ? additionOf(ids) : null
  const plain = effect && byId.get(`${effect.id}|${unit}|${order}`)
  if (!effect || !extras || !plain) return undefined
  const motion: Motion = {
    ...plain,
    id,
    effect: what,
    name: `${plain.name} + ${extras.map((e) => e.name).join(' y ')}`,
    at: mixed(effect.at, extras),
  }
  byId.set(id, motion)
  return motion
}

export const motionOf = (id: string | undefined) => (id ? (byId.get(OLD[id] ?? id) ?? (id.includes('+') ? mix(id) : undefined)) : undefined)

let every: { id: string; name: string; group: string }[] | null = null
/** Todos los movimientos distintos: los efectos solos y con añadidos. */
export function everyEffect(): { id: string; name: string; group: string }[] {
  if (every) return every
  const touches = EFFECTS.map((e) => touched(e.at))
  every = [...KINDS]
  // Por rondas de añadido, para que cada página mezcle efectos distintos.
  for (const extras of ADDITIONS)
    EFFECTS.forEach((effect, i) => {
      // "Descifrar" con desenfoque ya existe como efecto propio.
      if (effect.step || extras.some((e) => touches[i].has(e.touches)) || (effect.id === 'scramble' && extras.some((e) => e.id === 'blur'))) return
      every!.push({
        id: `${effect.id}+${extras.map((e) => e.id).join('.')}`,
        name: `${effect.name} + ${extras.map((e) => e.name).join(' y ')}`,
        group: effect.group,
      })
    })
  return every
}
export const loopOf = (id: string | undefined) => LOOPS.find((loop) => loop.id === id)

export const ANIMATION_TIME = 0.8

/** Lo que hace falta de un título para saber si se mueve. */
export interface Animated {
  /** Ajustes sencillos de la entrada: solo importa cuánto espera antes de empezar (ver animtune.ts). */
  animTune?: { in?: { delay?: number } }
  /** Propiedades animadas y lo recortado del principio de la capa (ver fxanim.ts). */
  fxKeys?: FxKeys
  colorKeys?: ColorKeys
  fxShift?: number
  /** Los gráficos dependen siempre del instante. */
  graphic?: unknown
  /** Las formas animadas, igual. */
  shape?: { anim?: string; paint?: string }
  /** Un material con reflejos que se mueven, también. */
  material?: { speed?: number }
  materialKeys?: object
  propKeys?: object
  pathKeys?: PathKey[]
  animators?: { wiggle?: number; cycle?: object; when?: 'in' | 'out' }[]
  clipMask?: { keys?: object }
  materialColors?: object
  /** Recortada por otra capa: se dibuja cuadro a cuadro. */
  cutout?: object
  animIn?: string
  animOut?: string
  animLoop?: string
  /** El énfasis: un movimiento de los de bucle que se hace una vez, mientras el texto está quieto. */
  animEmphasis?: string
  /** Segundo en que empieza (sin decir, justo después de la entrada) y segundos que dura (1 si no se dice). */
  emphasisAt?: number
  emphasisTime?: number
  /** Segundos que duran la entrada y la salida. */
  animTime?: number
}

/** Cuándo se hace el énfasis de un texto: desde qué segundo del clip y hasta cuál; sin énfasis, nada. */
export function emphasisWindow(title: Animated, length: number): [number, number] | undefined {
  if (!loopOf(title.animEmphasis)) return undefined
  const entry = motionOf(title.animIn) || entering(title, 'in') ? animationTime(title, length) + (title.animTune?.in?.delay ?? 0) : 0
  const start = Math.max(0, title.emphasisAt ?? entry + 0.3)
  return [start, start + Math.max(0.2, title.emphasisTime ?? 1)]
}

/** La entrada y la salida nunca ocupan más de medio clip cada una. */
export const animationTime = (title: Animated, length: number) => Math.max(0.05, Math.min(title.animTime ?? ANIMATION_TIME, length / 2))

/** El temblor de una forma, o de las letras de un animador (o su vaivén sin fin), se mueve solo. */
const trembles = (title: Animated) =>
  (Boolean((title.shape as { wiggle?: number } | undefined)?.wiggle) && (title.shape as { wiggleSpeed?: number }).wiggleSpeed !== 0) ||
  Boolean(title.animators?.some((a) => a.wiggle || a.cycle))

/** Un animador atado a la entrada o a la salida se mueve mientras dura cada una. */
const entering = (title: Animated, when: 'in' | 'out') => Boolean(title.animators?.some((a) => a.when === when))

/** En ese instante del clip, ¿el dibujo es distinto del quieto? */
export function moving(title: Animated, time: number, length: number): boolean {
  if (title.cutout || title.graphic || title.shape?.anim || title.shape?.paint === 'marmol' || title.material?.speed) return true
  return ownMoves(title, time, length)
}

/** Lo mismo, pero solo por sus animaciones de texto (entrada, salida, bucle y animadores). */
export function ownMoves(title: Animated, time: number, length: number): boolean {
  if (loopOf(title.animLoop) || trembles(title)) return true
  const emphasis = emphasisWindow(title, length)
  if (emphasis && time >= emphasis[0] - 0.001 && time <= emphasis[1] + 0.001) return true
  const span = animationTime(title, length)
  const wait = title.animTune?.in?.delay ?? 0
  return ((Boolean(motionOf(title.animIn)) || entering(title, 'in')) && time < span + wait - 0.001) || ((Boolean(motionOf(title.animOut)) || entering(title, 'out')) && time > length - span + 0.001)
}

/** ¿Se mueve en algún momento del tramo? */
export function movesBetween(title: Animated, from: number, to: number, length: number): boolean {
  const shift = title.fxShift ?? 0
  if (fxMoves(title.fxKeys, from + shift, to + shift) || colorMoves(title.colorKeys, from + shift, to + shift)) return true
  if (fxMoves(title.materialKeys as FxKeys, from + shift, to + shift) || colorMoves(title.materialColors as ColorKeys, from + shift, to + shift)) return true
  if (fxMoves(title.propKeys as FxKeys, from + shift, to + shift)) return true
  if (trembles(title) || pathMoves(title.pathKeys, from + shift, to + shift) || fxMoves(title.clipMask?.keys as FxKeys, from + shift, to + shift)) return true
  if (title.cutout) return true
  if (title.graphic || title.shape?.anim || title.shape?.paint === 'marmol' || title.material?.speed || loopOf(title.animLoop)) return true
  const emphasis = emphasisWindow(title, length)
  if (emphasis && from <= emphasis[1] && to >= emphasis[0]) return true
  const span = animationTime(title, length)
  const wait = title.animTune?.in?.delay ?? 0
  return ((Boolean(motionOf(title.animIn)) || entering(title, 'in')) && from < span + wait - 0.001) || ((Boolean(motionOf(title.animOut)) || entering(title, 'out')) && to > length - span + 0.001)
}

/** Posición de la pieza `i` de `n` en el orden en que van entrando. */
export function rank(order: Order, i: number, n: number): number {
  if (order === 'reverse') return n - 1 - i
  if (order === 'center') return Math.abs(i - (n - 1) / 2) * 2
  if (order === 'edges') return n - 1 - Math.abs(i - (n - 1) / 2) * 2
  if (order === 'random') {
    const key = (j: number) => noise(j + 41)
    let before = 0
    for (let j = 0; j < n; j++) if (key(j) < key(i)) before++
    return before
  }
  return i
}

/** Cuánto lleva de su entrada la pieza `i` de `n` cuando el conjunto va por `p`; `share` es el tiempo propio de cada una. */
export function staggerProgress(order: Order, step: boolean, share: number, i: number, n: number, p: number): number {
  // Los decimales no deben dejar la última pieza al 99,99 %.
  if (p >= 1) return 1
  const place = rank(order, i, n)
  if (step) return p >= 1 || p * n > place + 0.0001 ? 1 : 0
  if (n <= 1) return Math.max(0, Math.min(1, p))
  const start = (place / Math.max(1, n - 1)) * (1 - share)
  return Math.max(0, Math.min(1, (p - start) / share))
}

/** Cuánto lleva de su entrada la pieza `i` cuando el conjunto va por `p`. */
export const progressOf = (motion: Motion, i: number, n: number, p: number): number => staggerProgress(motion.order, Boolean(motion.step), SHARE, i, n, p)

/** Lo que dura la entrada de cada pieza, como parte del total. */
export const SHARE = 0.45

/** Otra letra o cifra al azar, del mismo tipo; los espacios y signos no cambian. */
export function scrambled(text: string, seed: number): string {
  return Array.from(text, (letter, i) => {
    const lower = letter.toLocaleLowerCase('es')
    const set = /\p{L}/u.test(letter) ? 'abcdefghijklmnopqrstuvwxyz' : /\d/.test(letter) ? '0123456789' : ''
    if (!set) return letter
    const pick = set[Math.floor(((noise(seed + i * 17.3) + 1) / 2) * set.length) % set.length]
    return letter === lower ? pick : pick.toLocaleUpperCase('es')
  }).join('')
}

export const combine = (a: State, b: Partial<State>): State => ({
  ...(a.scramble || b.scramble ? { scramble: true } : {}),
  alpha: a.alpha * (b.alpha ?? 1),
  x: a.x + (b.x ?? 0),
  y: a.y + (b.y ?? 0),
  scale: a.scale * (b.scale ?? 1),
  stretch: a.stretch * (b.stretch ?? 1),
  tall: a.tall * (b.tall ?? 1),
  skew: a.skew + (b.skew ?? 0),
  rotate: a.rotate + (b.rotate ?? 0),
  blur: a.blur + (b.blur ?? 0),
  ...((a.wipe ?? b.wipe) === undefined ? {} : { wipe: Math.min(a.wipe ?? 1, b.wipe ?? 1) }),
  ...((a.rise ?? b.rise) === undefined ? {} : { rise: Math.min(a.rise ?? 1, b.rise ?? 1) }),
})
