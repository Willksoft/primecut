/**
 * Graba lo que se hace en el editor y lo repite en otro clip. Los cambios se leen del historial (así valen los del panel, el
 * visor y el timeline) y las órdenes, de los botones y atajos. Qué guarda cada paso está en model/macro.ts.
 */
import { commands } from './commands'
import { ADJUSTMENT } from './model/fx'
import { isGap } from './model/gaps'
import { applyStep, AT_CURSOR, cursorStep, joined, MacroError, selectStep, startOf, stepsOf, type Macro, type OrderName, type Step, type World } from './model/macro'
import { clipAt, length } from './model/timeline'
import { TITLE } from './model/title'
import { allMacros, keepMacros as keep, macroName, MOST_MACROS as MOST, useMacros } from './myMacros'
import { watchOrders } from './orders'
import { commit, dismiss, notify, player, snap, useStore, type State } from './store'

const state = () => useStore.getState()

// ---------- Grabar ----------

interface Take {
  steps: Step[]
  /** Lo que tenía el historial tras cada paso: al deshacer se quitan los que ya no están. */
  depth: number[]
  undone: { step: Step; depth: number }[]
  /** Lo elegido y el cursor como los dejaría el macro; null hasta el primer paso, que vale para donde se use. */
  selection: number[] | null
  cursor: number
  /** Dónde estaba el cursor dentro del primer clip, para repetirlo en varios. */
  inside?: number
  warned: boolean
  stop: () => void
}

let take: Take | null = null
/** La orden que se está haciendo: sus cambios son suyos, no pasos aparte. */
let doing = 0
/** Órdenes que siguen trabajando después de volver (congelar, invertir). */
let pending = 0

function warn(): void {
  if (!take || take.warned) return
  take.warned = true
  notify('Ese último cambio no se puede grabar: el macro sigue sin él.', { key: 'macro-left' })
}

function push(step: Step): void {
  if (!take) return
  take.steps.push(step)
  take.depth.push(state().past.length)
  take.undone = []
  useMacros.setState({ steps: take.steps.length })
}

/** Apunta que ahora hay elegido otra cosa, si el macro no lo sabe ya. */
function pick(scene: Pick<State, 'clips' | 'items'>, ids: number[], cursor: number): void {
  if (!take) return
  if (take.selection === null) {
    take.selection = ids
    take.cursor = cursor
    if (ids.length === 1) {
      const start = startOf(scene, ids[0])
      if (start !== null) take.inside = Math.max(0, cursor - start)
    }
    return
  }
  if (take.selection.length === ids.length && take.selection.every((id) => ids.includes(id))) return
  const step = selectStep(scene, take.selection, ids, cursor)
  if (!step) return warn()
  if (step.do === 'select' && step.from === 'cursor') aim(scene, cursor)
  push(step)
  take.selection = ids
}

/** Lleva el cursor del macro a donde está. */
function aim(scene: Pick<State, 'clips' | 'items'>, cursor: number): void {
  if (!take) return
  const step = cursorStep(scene, take.selection ?? [], take.cursor, cursor)
  if (step) push(step)
  take.cursor = cursor
}

function watchOrder(name: OrderName, value: string | number | undefined, run: () => unknown): unknown {
  // Dentro de otra orden (Cortar es copiar y borrar) o repitiendo un macro, no hay nada que apuntar.
  if (!take || doing || useMacros.getState().running) return run()
  const before = state()
  const cursor = player.time
  doing++
  let result: unknown
  try {
    result = run()
  } finally {
    doing--
  }
  const slow = result instanceof Promise
  if (slow) {
    pending++
    void (result as Promise<unknown>).finally(() => pending--)
  }
  const now = state()
  const moved = Math.abs(player.time - cursor) > 0.002
  const did = slow || moved || now.past.length !== before.past.length || now.selection !== before.selection || now.markIn !== before.markIn || now.markOut !== before.markOut || now.clipboard !== before.clipboard
  if (!did || !take) return result
  if (name !== 'selectAll' && name !== 'deselect') pick(before, before.selection, cursor)
  else if (take.selection === null) take.cursor = cursor
  if (AT_CURSOR.has(name)) aim(before, cursor)
  push({ do: 'order', name, ...(value === undefined ? {} : { value }) })
  take.selection = now.selection
  if (moved) take.cursor = player.time
  return result
}

function watchChanges(now: State, before: State): void {
  if (!take || useMacros.getState().running) return
  if (now.projectId !== before.projectId || now.screen !== before.screen) return void stopMacro()
  // Entrar o salir de un compuesto cambia de timeline: no es una edición.
  if (now.nest !== before.nest || now.sequence !== before.sequence || now.past === before.past) return
  const depth = now.past.length
  if (depth < before.past.length) {
    while (take.depth.length && take.depth.at(-1)! > depth) take.undone.push({ step: take.steps.pop()!, depth: take.depth.pop()! })
    take.selection = now.selection
    return useMacros.setState({ steps: take.steps.length })
  }
  const again = before.future.at(-1)
  if (again && now.clips === again.clips && now.items === again.items) {
    while (take.undone.length && take.undone.at(-1)!.depth <= depth) {
      const { step, depth: at } = take.undone.pop()!
      take.steps.push(step)
      take.depth.push(at)
    }
    take.selection = now.selection
    return useMacros.setState({ steps: take.steps.length })
  }
  if (doing) return
  const past = now.past.at(-1)
  if (!past) return
  const found = stepsOf(past, now, player.time)
  // Lo que entrega una orden que tardaba (el video invertido, el cuadro congelado) ya está apuntado como orden.
  if (pending && (!found || found.steps.some((s) => s.do === 'add'))) {
    take.selection = now.selection
    return
  }
  if (!found) {
    if ((past.clips !== now.clips || past.items !== now.items)) warn()
    return
  }
  pick(past, found.ids, player.time)
  if (found.steps.some((s) => s.do === 'add')) aim(past, player.time)
  for (const step of found.steps) push(step)
  take.selection = now.selection
}

export function startMacro(): void {
  if (take) return
  if (useMacros.getState().list.length >= MOST) return notify(`Hay ${MOST} macros guardados. Borra alguno para grabar otro.`)
  take = { steps: [], depth: [], undone: [], selection: null, cursor: player.time, warned: false, stop: useStore.subscribe(watchChanges) }
  watchOrders(watchOrder)
  useMacros.setState({ recording: true, steps: 0, open: false })
  // Un aviso que se va solo: si se quedara, la isla taparía los módulos y no se podría elegir nada que grabar.
  notify('Grabando: haz tus cambios y pulsa el botón rojo.', { key: 'macro' })
}

/** Para y guarda lo grabado. Devuelve el macro, si hubo algo que guardar. */
export function stopMacro(name?: string): Macro | undefined {
  if (!take) return undefined
  const { stop } = take
  let { steps } = take
  take = null
  stop()
  watchOrders(null)
  dismiss('macro')
  useMacros.setState({ recording: false, steps: 0 })
  steps = steps.reduce(joined, [])
  // Elegir y mover el cursor sin hacer nada después no sirve de nada al repetirlo.
  while (steps.length && ['select', 'cursor'].includes(steps.at(-1)!.do)) steps.pop()
  if (!steps.length) {
    notify('No se grabó nada: haz un cambio mientras grabas.')
    return undefined
  }
  const { list } = useMacros.getState()
  let n = list.length + 1
  while (list.some((m) => m.name === `Macro ${n}`)) n++
  const made: Macro = { id: crypto.randomUUID(), name: name?.trim().slice(0, 60) || `Macro ${n}`, steps }
  if (!keep([...list, made])) return undefined
  useMacros.setState({ open: true })
  return made
}

export const toggleMacro = (): void => {
  if (useMacros.getState().recording) stopMacro()
  else startMacro()
}

/** Deja lo grabado sin guardar. */
export function dropMacro(): void {
  if (take) take.steps = []
  stopMacro()
}

// ---------- Repetir ----------

const world = (): World => {
  const { media, tracks } = state()
  return {
    tracks,
    lengthOf: (id) => media[id]?.asset?.media.duration ?? Infinity,
    has: (clip) => clip.mediaId === TITLE || clip.mediaId === ADJUSTMENT || clip.mediaId === '' || Boolean(media[clip.mediaId]),
    snap,
  }
}

const usesSelection = (step: Step): boolean =>
  step.do === 'change' || step.do === 'move' || step.do === 'reorder' || (step.do === 'order' && ['deleteSelection', 'copy', 'cut', 'duplicate', 'toggleMute', 'pasteAttributes', 'reverse', 'detachAudio'].includes(step.name))

async function once(steps: Step[]): Promise<void> {
  for (const step of steps) {
    if (step.do === 'order') {
      const run = commands[step.name] as (value?: string | number) => unknown
      await run(step.value)
      continue
    }
    const { clips, items, selection } = state()
    const next = applyStep({ clips, items, selection, time: player.time }, step, world())
    if (next.clips !== clips || next.items !== items) {
      if (!commit(next.clips, { items: next.items, selection: next.selection, time: next.time })) throw new MacroError('Esa pista está bloqueada. Quita el candado para editarla.')
    } else {
      useStore.setState({ selection: next.selection })
      if (Math.abs(next.time - player.time) > 0.001) player.seek(next.time)
    }
  }
}

/** Repite un macro en lo elegido: con varios clips, en cada uno. Se deshace de una vez. */
export async function runMacro(id: string): Promise<boolean> {
  const macro = allMacros().find((m) => m.id === id)
  if (!macro || useMacros.getState().running) return false
  if (useMacros.getState().recording) {
    notify('Termina de grabar antes de usar un macro.')
    return false
  }
  player.pause()
  const first = macro.steps[0]
  const start = state()
  const depth = start.past.length
  const origin = { cursor: player.time, clips: start.clips, items: start.items, projectId: start.projectId }
  let chosen = start.selection
  if (!chosen.length && usesSelection(first)) {
    const under = clipAt(start.clips, player.time)?.clip
    if (!under || isGap(under)) {
      notify('Elige primero el clip en el que usar el macro.')
      return false
    }
    chosen = [under.id]
  }
  // Grabado en un clip y con varios elegidos: a cada uno lo suyo. Grabado en varios, va a todos a la vez.
  const each = chosen.length > 1 && !(first.do === 'change' && first.patches.length > 1) && usesSelection(first) ? chosen.map((id) => [id]) : [chosen]
  useMacros.setState({ running: true })
  let problem = ''
  let done = 0
  try {
    for (const ids of each) {
      const alive = ids.filter((id) => [...state().clips, ...state().items].some((c) => c.id === id))
      if (!alive.length && ids.length) continue
      useStore.setState({ selection: alive })
      if (each.length > 1) {
        // El cursor, en cada clip, donde estaba en el primero.
        const at = startOf(state(), alive[0])
        const clip = [...state().clips, ...state().items].find((c) => c.id === alive[0])!
        const from = startOf(origin, chosen[0]) ?? 0
        if (at !== null) player.seek(at + Math.max(0, Math.min(length(clip) - 0.02, origin.cursor - from)))
      }
      await once(macro.steps)
      done++
    }
  } catch (e) {
    if (!(e instanceof MacroError)) throw e
    problem = e.message
  } finally {
    // Todo el macro es un solo paso de deshacer.
    useStore.setState((s) => (s.projectId === origin.projectId && s.past.length > depth + 1 ? { past: s.past.slice(0, depth + 1) } : {}))
    useMacros.setState({ running: false })
  }
  const changed = state().clips !== origin.clips || state().items !== origin.items
  if (problem) notify(problem, { kind: 'error' })
  else if (!changed) notify('El macro no cambió nada en ese clip.')
  else notify(done > 1 ? `«${macroName(macro)}» usado en ${done} clips.` : `«${macroName(macro)}» usado.`, { kind: 'success', key: 'macro-done' })
  return !problem && changed
}

/** El que ocupa ese puesto de la lista (Alt+1, Alt+2…). */
export function runMacroAt(index: number): void {
  const macro = useMacros.getState().list[index]
  if (macro) void runMacro(macro.id)
  else notify('No hay ningún macro en ese puesto. Grábalo con el botón de macros.')
}

export function renameMacro(id: string, name: string): void {
  const clean = name.trim().slice(0, 60)
  if (clean) keep(useMacros.getState().list.map((m) => (m.id === id ? { ...m, name: clean } : m)))
}

export const removeMacro = (id: string): void => void keep(useMacros.getState().list.filter((m) => m.id !== id))
export const showMacros = (open = !useMacros.getState().open): void => useMacros.setState({ open })
