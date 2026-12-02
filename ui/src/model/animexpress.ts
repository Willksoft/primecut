/**
 * Las animaciones de texto de la lista (entradas, salidas y bucles) dichas con los números de un
 * animador, para poder cambiar cada uno. Se calcula comparando la fórmula de cada animación con la forma
 * de un animador: si coincide en todos los puntos, se puede expresar tal cual; si no (azar, parpadeos,
 * oscilaciones con dos fases…), se queda como animación de la lista y solo se cambian su unidad, su
 * orden y su duración.
 */
import { back, bounce, ease, elastic, loopOf, motionOf, type Motion, type State } from './anim.ts'
import type { Animator, AnimatorChange, AnimatorCurve } from './animators.ts'

const GRID = Array.from({ length: 100 }, (_, i) => i / 100)
const CURVES: [AnimatorCurve, (p: number) => number][] = [['ease', ease], ['linear', (p) => p], ['back', back], ['elastic', elastic], ['bounce', bounce]]
const RATES = [1, 1.6, 3.2, 4.8, 6.4]
const CLOSE = 1e-7

/** Los cambios de un animador y el estado al que corresponden. */
const CHANGES: [AnimatorChange, keyof State, number][] = [
  ['x', 'x', 0], ['y', 'y', 0], ['scale', 'scale', 1], ['scaleX', 'stretch', 1], ['scaleY', 'tall', 1], ['rotate', 'rotate', 0], ['blur', 'blur', 0], ['skew', 'skew', 0],
  ['wipe', 'wipe', 1], ['rise', 'rise', 1],
]

const DEG = 180 / Math.PI
/** Lo que se guarda en el animador a partir del valor del estado (los giros, en grados). */
const toField = (field: AnimatorChange, value: number) => (field === 'rotate' || field === 'skew' ? value * DEG : value)

/** Los tamaños nunca bajan de milésima: así los dibuja el animador. */
const SIZES: AnimatorChange[] = ['scale', 'scaleX', 'scaleY']

const fits = (values: number[], rest: number, from: number, curve: (p: number) => number, floor = false) =>
  values.every((v, i) => {
    const guess = rest + (from - rest) * (1 - curve(GRID[i]))
    return floor ? Math.abs(Math.max(0.001, v) - Math.max(0.001, guess)) < CLOSE : Math.abs(v - guess) < CLOSE
  })

const memo = new Map<string, Expressed | null>()

export interface Expressed {
  /** Los animadores que dicen lo mismo que la animación de la lista. */
  animators: Animator[]
}

/** La entrada o la salida de la lista, dicha en un animador; null si no se puede decir tal cual. */
export function expressMotion(id: string | undefined, when: 'in' | 'out'): Expressed | null {
  const motion = motionOf(id)
  if (!motion) return null
  const key = `${when}|${motion.id}`
  if (memo.has(key)) return memo.get(key)!
  const found = fitMotion(motion, when)
  memo.set(key, found)
  return found
}

function fitMotion(motion: Motion, when: 'in' | 'out'): Expressed | null {
  // Lo que cambia con el número propio de cada pieza (el azar) no se puede decir con valores fijos.
  const at = (p: number, n = 1) => motion.at(p, n)
  for (const p of [0.1, 0.4, 0.8])
    for (const key of Object.keys({ ...at(p, 1), ...at(p, 5) }) as (keyof State)[]) if (at(p, 1)[key] !== at(p, 5)[key]) return null
  const out: Animator = { unit: motion.unit, when, from: motion.id, name: motion.name }
  if (motion.order !== 'forward') out.order = motion.order
  if (motion.step) out.step = true
  const curves: Partial<Record<AnimatorChange, AnimatorCurve>> = {}
  const used: AnimatorCurve[] = []
  const frames = GRID.map((p) => at(p))
  const known = new Set<string>(['alpha', 'scramble', ...CHANGES.map(([, state]) => state)])
  for (const frame of frames) for (const key of Object.keys(frame)) if (!known.has(key)) return null

  for (const [field, state, rest] of CHANGES) {
    const values = frames.map((f) => (f[state] as number | undefined) ?? rest)
    if (values.every((v) => Math.abs(v - rest) < 1e-9)) continue
    const floor = SIZES.includes(field)
    // Un tamaño que empieza en «casi nada» es en realidad nada.
    const from = floor && values[0] <= 0.0011 ? 0 : values[0]
    const curve = CURVES.find(([, fn]) => fits(values, rest, from, fn, floor))
    if (!curve) return null
    ;(out as unknown as Record<string, number>)[field] = toField(field, from)
    curves[field] = curve[0]
    used.push(curve[0])
  }

  const alphas = frames.map((f) => f.alpha ?? 1)
  if (alphas.some((a) => Math.abs(a - 1) > 1e-9)) {
    const from = alphas[0]
    const rate = RATES.find((k) => alphas.every((a, i) => Math.abs(a - (from + (1 - from) * Math.min(1, k * GRID[i]))) < CLOSE))
    const curve = CURVES.find(([, fn]) => fits(alphas, 1, from, fn))
    // La opacidad que llega antes que lo demás se dice con su ritmo; si no, va con la curva de siempre.
    if (rate) {
      out.alphaRate = rate
      out.alpha = from
    } else if (curve) {
      out.alpha = from
      curves.alpha = curve[0]
      used.push(curve[0])
    } else return null
  }
  if (frames.some((f) => f.scramble)) {
    if (!frames.every((f) => f.scramble)) return null
    out.scramble = true
  }

  // La curva de casi todos es la general; las que se salen de ella van aparte.
  const main = used.length ? ([...new Set(used)].sort((a, b) => used.filter((c) => c === b).length - used.filter((c) => c === a).length)[0] ?? 'ease') : 'ease'
  out.curve = main
  const others = Object.entries(curves).filter(([, c]) => c !== main)
  if (others.length) out.curves = Object.fromEntries(others) as Animator['curves']
  if (!used.length && !out.alphaRate && !out.scramble) return null
  return { animators: [out] }
}

// ---------- Bucles ----------

const TURN = Math.PI * 2
const turn = (radians: number) => radians * DEG

/** Los bucles que se pueden decir con números: ondas que suben y bajan sin parar. */
const LOOP_SPECS: Record<string, Animator> = {
  wave: { unit: 'char', y: 0.18, cycle: { speed: 1.2, spread: 0.55 } },
  jump: { unit: 'char', y: -0.35, cycle: { speed: 1, spread: 0.4, shape: 'half' } },
  pulse: { unit: 'all', scale: 1.05, cycle: { speed: 1 } },
  heartbeat: { unit: 'all', scale: 1.14, cycle: { speed: 2, shape: 'half', power: 6 } },
  float: { unit: 'all', y: 0.22, cycle: { speed: 0.4 } },
  sway: { unit: 'all', rotate: turn(0.05), cycle: { speed: 0.5 } },
  blink: { unit: 'all', alpha: 0.15, cycle: { speed: 1, shape: 'square', duty: 0.6, invert: true } },
  shine: { unit: 'char', alpha: 0.55, cycle: { speed: 0.8, spread: 0.4, shape: 'half', invert: true } },
  breathe: { unit: 'all', blur: 0.08, alpha: 0.7, cycle: { speed: 0.5, shape: 'swell' } },
  'swing-big': { unit: 'all', rotate: turn(0.18), cycle: { speed: 2.2 / TURN } },
  'swing-words': { unit: 'word', rotate: turn(0.12), cycle: { speed: 3 / TURN, spread: -2 } },
  'float-words': { unit: 'word', y: 0.2, cycle: { speed: 2 / TURN, spread: -1.9 } },
  jelly: { unit: 'all', scaleX: 1.09, scaleY: 0.91, cycle: { speed: 8 / TURN } },
  'pop-letters': { unit: 'char', scale: 1.35, cycle: { speed: 5 / TURN, spread: 0.6, shape: 'half', power: 8 } },
  'pop-words': { unit: 'word', scale: 1.22, cycle: { speed: 4 / TURN, spread: 1.6, shape: 'half', power: 8 } },
}
// Las olas de cada cambio, en tres velocidades, por letras y por palabras.
for (const [id, field, value] of [['x', 'x', 0.16], ['turn', 'rotate', turn(0.28)], ['size', 'scale', 1.2], ['wide', 'scaleX', 1.3], ['tall', 'scaleY', 1.32], ['skew', 'skew', turn(0.35)]] as [string, keyof Animator, number][])
  for (const [sid, speed] of [['slow', 0.5], ['mid', 1.1], ['fast', 2.4]] as [string, number][])
    for (const unit of ['char', 'word'] as const)
      LOOP_SPECS[`w-${id}-${sid}-${unit}`] = { unit, [field]: value, cycle: { speed, spread: unit === 'char' ? 0.55 : 1.65 } }

/** El bucle de la lista dicho en un animador; null si es de los que no se pueden. */
export function expressLoop(id: string | undefined): Expressed | null {
  const loop = loopOf(id)
  const spec = loop && LOOP_SPECS[loop.id]
  if (!loop || !spec) return null
  return { animators: [{ ...spec, cycle: { ...spec.cycle! }, from: loop.id, name: loop.name }] }
}

/** Cuáles de las entradas y salidas, y de los bucles, se pueden expresar (para la ayuda y las pruebas). */
export const expressible = {
  loops: (): string[] => Object.keys(LOOP_SPECS).filter((id) => loopOf(id)),
}

