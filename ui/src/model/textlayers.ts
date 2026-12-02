/**
 * Qué le pasa a cada pieza de un texto en un instante: la entrada, la salida, el bucle y los animadores,
 * cada uno sobre sus letras, palabras, líneas o el bloque entero. Es la parte que no dibuja: el visor y
 * la exportación la comparten con `media/titles.ts`, así que lo que se ve es lo que sale.
 *
 * Cada cambio se aplica alrededor del centro **de su propio trozo**: girar una palabra gira la palabra
 * entera, no cada una de sus letras. Por eso cada pieza que se dibuja lleva una lista de capas, de la
 * más grande (el bloque) a la más pequeña (la letra), y se pone una dentro de otra.
 */
import { animationTime, combine, emphasisWindow, loopOf, motionOf, noise, REST, staggerProgress, withCurve, type Motion, type State, type Unit } from './anim.ts'
import { curveFnOf, periodOf, shareFor, tuneState } from './animtune.ts'
import { curveFn, progressFor, stateAtProgress, stateFor, weight, type Animator } from './animators.ts'
import { mixColor } from './fxanim.ts'
import type { Title } from './title.ts'

/** De las más grandes a las más pequeñas. */
export const UNIT_ORDER: Unit[] = ['all', 'line', 'word', 'char']

/** Cómo está partido el texto. */
export interface Structure {
  /** En qué trozos se dibuja: los más pequeños que pide alguna animación. */
  unit: Unit
  /** Cuántos trozos hay de cada tipo en todo el texto. */
  count: Record<Unit, number>
  /** De cada pieza que se dibuja: a qué línea, palabra y letra pertenece (contadas en todo el texto). */
  of: { line: number; word: number; char: number }[]
}

export interface Capa {
  unit: Unit
  /** Cuál de los trozos de esa clase es, para saber alrededor de qué centro se mueve. */
  group: number
  state: State
}

export interface PieceLook {
  /** De la capa más grande a la más pequeña. */
  layers: Capa[]
  fill?: string
  stroke?: string
  /** Cuánto del contorno se ve, de 0 a 1: el que no tenía el texto aparece donde pasa el animador. */
  strokeAmount: number
  scramble: boolean
}

export interface Looks {
  pieces: PieceLook[]
  /** Lo que le pasa al bloque entero (y a su caja). */
  block: State
  /** La entrada o la salida que está en marcha y cuánto lleva, de 0 a 1; 1 = ninguna. */
  progress: number
  motion: Motion | undefined
}

/** Un instante dentro del clip de texto. */
export interface At {
  time: number
  length: number
}

/** Cómo queda partido un texto en esa unidad, sin medir ni dibujar nada (para pruebas y revisiones). */
export function structureOfText(text: string, unit: Unit): Structure {
  const lines = text.split('\n')
  const of: Structure['of'] = []
  let words = 0
  let chars = 0
  lines.forEach((line, row) => {
    for (const word of line.split(/\s+/).filter(Boolean)) {
      const w = words++
      if (unit === 'char') for (const _ of Array.from(word)) of.push({ line: row, word: w, char: chars++ })
      else if (unit === 'word') of.push({ line: row, word: w, char: 0 })
    }
    if (unit === 'line') of.push({ line: row, word: 0, char: 0 })
  })
  if (unit === 'all') of.push({ line: 0, word: 0, char: 0 })
  const total = text.split(/\s+/).filter(Boolean)
  return { unit, of, count: { all: 1, line: lines.length, word: total.length, char: total.join('').length } }
}

/** Los trozos más pequeños en que hay que partir el texto para que todas las animaciones quepan. */
export function finestUnit(title: Pick<Title, 'animators' | 'animLoop' | 'animEmphasis'>, motion: Motion | undefined, loop = loopOf(title.animLoop)): Unit {
  const animators = title.animators ?? []
  const emphasis = loopOf(title.animEmphasis)
  return (['char', 'word', 'line', 'all'] as Unit[]).find((u) => u === motion?.unit || u === loop?.unit || u === emphasis?.unit || animators.some((a) => a.unit === u)) ?? 'all'
}

/** La entrada o la salida que toca a esa altura del clip, y cuánto lleva. */
export function windowOf(title: Title, at: At | undefined): { motion: Motion | undefined; p: number; pIn: number; pOut: number; kind: 'in' | 'out' | undefined } {
  let motion: Motion | undefined
  let kind: 'in' | 'out' | undefined
  let p = 1
  let pIn = 1
  let pOut = 1
  if (at) {
    const span = animationTime(title, at.length)
    // Con «retraso inicial» el texto espera antes de entrar.
    const wait = title.animTune?.in?.delay ?? 0
    // Un margen de un milisegundo: ahí el texto ya está en su sitio.
    if (at.time < wait + span - 0.001) pIn = Math.max(0, (at.time - wait) / span)
    else if (at.time > at.length - span + 0.001) pOut = Math.max(0, (at.length - at.time) / span)
    if (motionOf(title.animIn) && at.time < wait + span - 0.001) {
      motion = motionOf(title.animIn)
      p = pIn
      kind = 'in'
    } else if (motionOf(title.animOut) && at.time > at.length - span + 0.001) {
      motion = motionOf(title.animOut)
      p = pOut
      kind = 'out'
    }
  }
  return { motion, p, pIn, pOut, kind }
}

const alignShare = (align: Title['align']) => (align === 'left' ? 0 : align === 'right' ? 1 : 0.5)

/**
 * El estado de cada pieza. `at` es el instante de la capa si se está moviendo (con él se sabe qué entrada
 * o salida toca); `clock` es el reloj de los animadores (el instante más lo recortado del principio).
 */
export function looksOf(title: Title, at: At | undefined, structure: Structure, clock = (at?.time ?? 0) + (title.fxShift ?? 0), block = false): Looks {
  const animators = title.animators ?? []
  const { motion, p, pIn, pOut, kind } = windowOf(title, at)
  const loop = at ? loopOf(title.animLoop) : undefined
  const emphasis = at ? loopOf(title.animEmphasis) : undefined
  const emphasisAt = at ? emphasisWindow(title, at.length) : undefined
  const { count, of } = structure
  // Una forma o una pieza no tiene letras: todo lo que se pida actúa sobre el bloque entero.
  const unitOf = (u: Unit): Unit => (block ? 'all' : u)

  // Lo que le toca a cada trozo, una vez por trozo.
  const known = new Map<string, State>()
  const stateOf = (unit: Unit, group: number): State => {
    const key = `${unit}:${group}`
    const found = known.get(key)
    if (found) return found
    const n = count[unit]
    let state = REST
    if (motion && unitOf(motion.unit) === unit && p < 1) {
      // Los ajustes sencillos (ver animtune.ts) van encima de la fórmula de la animación, que no cambia.
      const tune = kind ? title.animTune?.[kind] : undefined
      const share = shareFor(tune?.stagger, n, animationTime(title, at!.length))
      const pp = staggerProgress(motion.order, Boolean(motion.step), share, group, n, p)
      const seed = unit === 'line' ? noise(group + 1) : group + 1
      state = combine(state, tuneState(withCurve(curveFnOf(tune), () => motion.at(pp, seed)), tune, pp))
    }
    if (loop && unitOf(loop.unit) === unit) {
      const tune = title.animTune?.loop
      const t = at!.time - (tune?.delay ?? 0)
      // Con «repeticiones», el bucle se para tras esas vueltas.
      const stopped = tune?.repeat !== undefined && t >= tune.repeat * periodOf(loop)
      if (t >= 0 && !stopped) state = combine(state, tuneState(loop.at(t, unit === 'all' ? 0 : group), tune, 1))
    }
    if (emphasis && emphasisAt && unitOf(emphasis.unit) === unit) {
      const tune = title.animTune?.emphasis
      const u = (at!.time - emphasisAt[0]) / (emphasisAt[1] - emphasisAt[0])
      if (u >= 0 && u <= 1) {
        // Empieza y acaba en su sitio: la fuerza sube y baja como media onda.
        const k = Math.sin(Math.PI * u)
        state = combine(state, tuneState(emphasis.at(at!.time - emphasisAt[0], unit === 'all' ? 0 : group), { ...tune, intensity: (tune?.intensity ?? 1) * k, distance: (tune?.distance ?? 1) * k }, 1))
      }
    }
    for (const a of animators) {
      if (unitOf(a.unit) !== unit) continue
      if (a.when) {
        const progress = a.when === 'in' ? pIn : pOut
        if (progress < 1) state = combine(state, stateAtProgress(a, progressFor(a, group, n, progress)))
      } else state = combine(state, stateFor(a, weight(a, group, n, clock)))
    }
    known.set(key, state)
    return state
  }
  const groupOf = (i: number, unit: Unit) => (unit === 'all' ? 0 : of[i][unit])

  const pieces: PieceLook[] = of.map((_, i) => ({
    layers: UNIT_ORDER.filter((unit) => UNIT_ORDER.indexOf(unit) <= UNIT_ORDER.indexOf(structure.unit)).flatMap((unit): Capa[] => {
      const group = groupOf(i, unit)
      const state = stateOf(unit, group)
      return state === REST ? [] : [{ unit, group, state }]
    }),
    strokeAmount: 0,
    scramble: false,
  }))

  // Los colores se mezclan pieza a pieza, por donde pasa cada animador.
  for (const a of animators) {
    if (block || (!a.color && !a.outline)) continue
    of.forEach((_, i) => {
      const group = groupOf(i, a.unit)
      const w = colorWeight(a, group, count[a.unit], clock, pIn, pOut)
      if (!w) return
      if (a.color) pieces[i].fill = mixColor(pieces[i].fill ?? title.color, a.color, Math.min(1, Math.abs(w)))
      if (a.outline) {
        pieces[i].stroke = mixColor(pieces[i].stroke ?? title.outline ?? title.color, a.outline, Math.min(1, Math.abs(w)))
        pieces[i].strokeAmount = Math.max(pieces[i].strokeAmount, Math.min(1, Math.abs(w)))
      }
    })
  }

  // El espacio que abre cada animador tras sus piezas: se suma por línea y se reparte según la alineación.
  for (const a of animators) {
    if (block || !a.spacing || (a.unit !== 'char' && a.unit !== 'word')) continue
    const weights = of.map((_, i) => colorWeight(a, groupOf(i, a.unit), count[a.unit], clock, pIn, pOut))
    const lines = new Map<number, number[]>()
    of.forEach((piece, i) => lines.set(piece.line, [...(lines.get(piece.line) ?? []), i]))
    for (const members of lines.values()) {
      const shifts: number[] = []
      let run = 0
      members.forEach((i, k) => {
        shifts.push(run)
        // El hueco se abre al terminar el trozo, no en medio de una palabra.
        const next = members[k + 1]
        if (next === undefined || groupOf(next, a.unit) !== groupOf(i, a.unit)) run += a.spacing! * weights[i]
      })
      const centre = run * alignShare(title.align)
      members.forEach((i, k) => {
        const dx = shifts[k] - centre
        if (!dx) return
        const last = pieces[i].layers[pieces[i].layers.length - 1]
        if (last && last.unit === structure.unit) last.state = { ...last.state, x: last.state.x + dx }
        else pieces[i].layers.push({ unit: structure.unit, group: groupOf(i, structure.unit), state: { ...REST, x: dx } })
      })
    }
  }

  pieces.forEach((piece) => {
    piece.scramble = piece.layers.some((l) => l.state.scramble)
  })
  return { pieces, block: stateOf('all', 0), progress: p, motion }
}

/** Cuánto se tiñe o se separa una pieza por ese animador. */
function colorWeight(a: Animator, group: number, n: number, clock: number, pIn: number, pOut: number): number {
  if (a.when) {
    const progress = a.when === 'in' ? pIn : pOut
    return progress >= 1 ? 0 : 1 - curveFn(a.curve)(progressFor(a, group, n, progress))
  }
  return weight(a, group, n, clock)
}
