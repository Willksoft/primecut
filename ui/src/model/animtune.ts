/**
 * Los ajustes sencillos de una animación de texto (entrada, salida o bucle): hasta dónde llega, con qué fuerza, cuándo
 * empieza, cuánto se escalona y con qué curva. Se aplican **encima** de cualquier animación de la lista, sin cambiar sus
 * fórmulas, y por eso valen para todas (las miles de siempre). Sin ajustes, todo sale como antes.
 */
import { KINDS, motionOf, SHARE, withCurve, type Loop, type State } from './anim.ts'
import { curveById, type CurveFn } from './curves.ts'

export interface Tune {
  /** Cuánto se mueve de su sitio: 1 es lo normal de la animación, 0 no se desplaza. */
  distance?: number
  /** Cuánta fuerza tiene (giro, tamaño, desenfoque y transparencia): 1 es lo normal. */
  intensity?: number
  /** Segundos de espera antes de empezar (entrada y bucle). */
  delay?: number
  /** Segundos entre una pieza y la siguiente; sin decir, el de la animación. */
  stagger?: number
  /** Una de las curvas de curves.ts; sin decir, la de la animación. */
  curve?: string
  /** Desenfoque de movimiento añadido, en altos de letra, que se va al llegar. */
  blur?: number
  /** Cuántas veces se repite un bucle antes de pararse; sin decir, no para. */
  repeat?: number
}

export interface TuneSet {
  in?: Tune
  out?: Tune
  loop?: Tune
  /** El énfasis: un movimiento que se hace una vez mientras el texto está quieto. */
  emphasis?: Tune
}

export type TuneSlot = keyof TuneSet

export const TUNE_DEFAULT: Required<Pick<Tune, 'distance' | 'intensity' | 'delay'>> = { distance: 1, intensity: 1, delay: 0 }

/** ¿Hay algún ajuste puesto? Los que valen lo normal no cuentan. */
export function tuned(tune: Tune | undefined): boolean {
  return Boolean(
    tune &&
      ((tune.distance !== undefined && tune.distance !== 1) ||
        (tune.intensity !== undefined && tune.intensity !== 1) ||
        tune.delay ||
        tune.stagger !== undefined ||
        tune.curve ||
        tune.blur ||
        tune.repeat),
  )
}

/** Quita lo que vale lo normal; sin nada, desaparece. */
export function tidyTune(tune: Tune | undefined): Tune | undefined {
  if (!tune) return undefined
  const out: Tune = {}
  if (tune.distance !== undefined && Math.abs(tune.distance - 1) > 0.001) out.distance = Math.round(Math.max(0, Math.min(4, tune.distance)) * 1000) / 1000
  if (tune.intensity !== undefined && Math.abs(tune.intensity - 1) > 0.001) out.intensity = Math.round(Math.max(0, Math.min(3, tune.intensity)) * 1000) / 1000
  if (tune.delay && tune.delay > 0.001) out.delay = Math.round(Math.min(5, tune.delay) * 1000) / 1000
  if (tune.stagger !== undefined && tune.stagger >= 0) out.stagger = Math.round(Math.min(1, tune.stagger) * 1000) / 1000
  if (tune.curve && curveById(tune.curve)) out.curve = tune.curve
  if (tune.blur && tune.blur > 0.001) out.blur = Math.round(Math.min(2, tune.blur) * 1000) / 1000
  if (tune.repeat && tune.repeat >= 1) out.repeat = Math.min(99, Math.round(tune.repeat))
  return Object.keys(out).length ? out : undefined
}

export function tidyTuneSet(set: TuneSet | undefined): TuneSet | undefined {
  if (!set) return undefined
  const out: TuneSet = {}
  for (const slot of ['in', 'out', 'loop', 'emphasis'] as const) {
    const tune = tidyTune(set[slot])
    if (tune) out[slot] = tune
  }
  return Object.keys(out).length ? out : undefined
}

/** Cambia un ajuste de un tramo; vuelve a lo normal si se queda sin nada. */
export function withTune(set: TuneSet | undefined, slot: TuneSlot, change: Partial<Tune>): TuneSet | undefined {
  return tidyTuneSet({ ...set, [slot]: { ...set?.[slot], ...change } })
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v))

/** El estado de una pieza con la distancia y la fuerza pedidas: cada cambio se mide desde «en su sitio». */
export function tuneState(state: Partial<State>, tune: Tune | undefined, p: number): Partial<State> {
  if (!tune) return state
  const k = tune.intensity ?? 1
  const d = tune.distance ?? 1
  const out: Partial<State> = { ...state }
  if (d !== 1) {
    if (state.x !== undefined) out.x = state.x * d
    if (state.y !== undefined) out.y = state.y * d
  }
  if (k !== 1) {
    if (state.alpha !== undefined) out.alpha = clamp01(1 - (1 - state.alpha) * k)
    if (state.scale !== undefined) out.scale = Math.max(0.01, 1 + (state.scale - 1) * k)
    if (state.stretch !== undefined) out.stretch = Math.max(0.01, 1 + (state.stretch - 1) * k)
    if (state.tall !== undefined) out.tall = Math.max(0.01, 1 + (state.tall - 1) * k)
    if (state.rotate !== undefined) out.rotate = state.rotate * k
    if (state.skew !== undefined) out.skew = state.skew * k
    if (state.blur !== undefined) out.blur = state.blur * k
  }
  if (tune.blur) out.blur = (out.blur ?? 0) + tune.blur * (1 - p)
  return out
}

/** La parte del tiempo total que ocupa cada pieza para que entre una pieza y la siguiente pasen `stagger` segundos. */
export function shareFor(stagger: number | undefined, count: number, span: number): number {
  if (stagger === undefined || count <= 1 || span <= 0) return SHARE
  return Math.max(0.05, Math.min(1, 1 - (stagger * (count - 1)) / span))
}

/** Cuántos segundos hay entre una pieza y la siguiente con el reparto de siempre (para enseñarlo como punto de partida). */
export function defaultStagger(count: number, span: number): number {
  return count <= 1 ? 0 : ((1 - SHARE) * span) / (count - 1)
}

const periods = new Map<string, number>()

/** Lo que dura una vuelta de un bucle, en segundos: la más corta tras la que vuelve a empezar igual (1 s si no se repite). */
export function periodOf(loop: Loop): number {
  const known = periods.get(loop.id)
  if (known !== undefined) return known
  const same = (a: Partial<State>, b: Partial<State>) => (Object.keys({ ...a, ...b }) as (keyof State)[]).every((k) => Math.abs((Number(a[k] ?? 0) || 0) - (Number(b[k] ?? 0) || 0)) < 1e-6)
  let found = 1
  for (let t = 0.1; t <= 6; t += 0.05) {
    if ([0.13, 0.71, 1.37].every((from) => [0, 1].every((i) => same(loop.at(from, i), loop.at(from + t, i))))) {
      found = Math.round(t * 100) / 100
      break
    }
  }
  periods.set(loop.id, found)
  return found
}

export const curveFnOf = (tune: Tune | undefined): CurveFn | undefined => curveById(tune?.curve)?.fn

/* ------------------------------------------------------------------ Direcciones */

/** De dónde viene el texto, como las nueve casillas del editor. */
export type Origin = 'top-left' | 'top' | 'top-right' | 'left' | 'center' | 'right' | 'bottom-left' | 'bottom' | 'bottom-right'

export const ORIGINS: Origin[] = ['top-left', 'top', 'top-right', 'left', 'center', 'right', 'bottom-left', 'bottom', 'bottom-right']

/** Cada sufijo de las animaciones con dirección («sube» viene de abajo, «baja» de arriba…). */
const SUFFIX: Record<string, Origin> = {
  up: 'bottom',
  down: 'top',
  left: 'left',
  right: 'right',
  upleft: 'bottom-left',
  upright: 'bottom-right',
  downleft: 'top-left',
  downright: 'top-right',
}

const PATTERN = /^(.*?)(upleft|upright|downleft|downright|up|down|left|right)$/

const ids = new Set(KINDS.map((k) => k.id))

/** Las animaciones de una misma familia que solo cambian de dónde vienen: origen → id. */
export function directionsOf(effect: string): Map<Origin, string> | undefined {
  const m = effect.match(PATTERN)
  if (!m) return undefined
  const family = m[1].replace(/^diag-/, '')
  const found = new Map<Origin, string>()
  for (const [suffix, origin] of Object.entries(SUFFIX)) {
    for (const candidate of [`${family}${suffix}`, `diag-${family}${suffix}`]) if (ids.has(candidate)) found.set(origin, candidate)
  }
  return found.size > 1 ? found : undefined
}

/** De dónde viene esa animación, si tiene dirección. */
export function originOf(effect: string): Origin | undefined {
  const m = effect.match(PATTERN)
  return m ? SUFFIX[m[2]] : undefined
}

const curveUse = new Map<string, boolean>()

/** ¿Esa animación usa la curva estándar de las que se pueden elegir? Algunas llevan la suya dentro (un temblor, un latido…). */
export function usesCurve(effect: string): boolean {
  const known = curveUse.get(effect)
  if (known !== undefined) return known
  const motion = motionOf(`${effect}|all|forward`)
  const probe = (fn: CurveFn) => withCurve(fn, () => [0.2, 0.5, 0.8].map((p) => JSON.stringify(motion?.at(p, 1))).join())
  const used = Boolean(motion) && probe((p) => p) !== probe((p) => p * p)
  curveUse.set(effect, used)
  return used
}
