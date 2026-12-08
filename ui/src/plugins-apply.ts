/**
 * Aplicar un plugin (ver model/plugins.ts) en la aplicación: sus acciones, ya rellenas con los ajustes, pasan a
 * órdenes del editor. `capa` va a las capas elegidas (o, si es de texto y no hay ninguno, a un texto nuevo),
 * `nuevaCapa` pone una pieza o un texto en el cursor y `corte` pone la transición en el clip elegido.
 */
import { addGraphic } from './additions'
import { commands, transitionTarget } from './commands'
import { TRANSITIONS } from './model/fx'
import { isOwn } from './model/ktrans'
import { between, MOVE_SLOT_NAMES, moveOf, pieceOf, textAnimationOf } from './model/plugin-parts'
import { resolveActions, type PluginAction, type PluginDef, type PluginValues } from './model/plugins'
import { styled } from './model/title'
import { notify, player, useStore } from './store'
import { dropText } from './textAndShapes'

const SLOTS = MOVE_SLOT_NAMES
const TEXT_KEYS: [name: 'entrada' | 'salida' | 'bucle', kind: 'animIn' | 'animOut' | 'animLoop'][] = [
  ['entrada', 'animIn'],
  ['salida', 'animOut'],
  ['bucle', 'animLoop'],
]

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

/** Lo elegido en el timeline que tiene imagen (clips y capas, no huecos). */
function chosen() {
  const { clips, items, selection } = useStore.getState()
  return [...clips, ...items].filter((c) => c.mediaId && selection.includes(c.id))
}

/** Las animaciones de clip de una acción en las capas elegidas. */
function applyMoves(given: unknown, ids: Set<number>): boolean {
  if (!isObject(given)) return false
  let done = false
  for (const [name, slot] of SLOTS) {
    if (given[name] === undefined) continue
    const made = moveOf(slot, given[name])
    if (!made) {
      notify(`El plugin pide una animación que no existe: «${String((given[name] as { animacion?: unknown }).animacion)}».`, { kind: 'error' })
      continue
    }
    commands.setMotion(ids, slot, made)
    done = true
  }
  return done
}

/** Las animaciones de texto de una acción en los textos, formas o piezas elegidos (o en uno nuevo). */
function applyText(layer: Record<string, unknown>): boolean {
  const wanted = TEXT_KEYS.filter(([name]) => typeof layer[name] === 'string')
  const seconds = between(layer.tiempoAnim, 0.1, 10)
  if (!wanted.length && seconds === undefined) return false
  let targets = chosen().filter((c) => c.title)
  if (!targets.length) {
    // Sin nada elegido, un texto nuevo en el cursor (queda elegido).
    commands.addTitle()
    targets = chosen().filter((c) => c.title)
    if (!targets.length) return false
  }
  for (const target of targets) {
    const block = Boolean(target.title!.shape || target.title!.graphic)
    for (const [name, kind] of wanted) {
      const id = kind === 'animLoop' ? String(layer[name]) : textAnimationOf(layer[name], block)
      if (id) commands.setAnimation(kind, id, target.id)
    }
  }
  if (seconds !== undefined) commands.setAnimationTime(new Set(targets.map((t) => t.id)), seconds)
  return true
}

/** Una capa nueva: una pieza o, sin pieza, un texto. Luego, lo que lleve de animaciones. */
async function applyNewLayer(layer: Record<string, unknown>): Promise<boolean> {
  if (layer.pieza !== undefined) {
    const title = pieceOf(layer)
    if (!title) {
      notify(`El plugin pide una pieza que no existe: «${String(layer.pieza)}».`, { kind: 'error' })
      return false
    }
    await addGraphic(title, player.time)
  } else {
    const text = typeof layer.texto === 'string' && layer.texto.trim() ? layer.texto : 'Tu texto'
    dropText({ shape: { ...styled('title', text), size: 0.12, bold: true } }, player.time, 0)
  }
  const ids = new Set(chosen().map((c) => c.id))
  if (ids.size) applyMoves(layer.animacion, ids)
  applyText({ ...layer, animacion: undefined })
  return true
}

/** La transición en el corte del clip elegido (o el más cercano al cursor). */
function applyCut(cut: NonNullable<PluginAction['corte']>): boolean {
  const id = cut.transicion
  if (!isOwn(id) && !TRANSITIONS.some((t) => t.id === id)) {
    notify(`El plugin pide una transición que no existe: «${id}».`, { kind: 'error' })
    return false
  }
  commands.setTransition(id)
  const target = transitionTarget()
  const seconds = between(cut.segundos, 0.1, 5)
  if (target?.clip.transition?.id.split('~')[0] === id && seconds !== undefined) commands.setTransitionDuration(new Set([target.clip.id]), seconds)
  return Boolean(target)
}

/** Lo que pide el plugin para aplicarse: qué tiene que estar elegido. */
export function needs(plugin: PluginDef, values: PluginValues): 'capa' | 'corte' | 'nada' {
  const actions = resolveActions(plugin, values)
  if (actions.some((a) => a.capa && isObject(a.capa.animacion))) return 'capa'
  if (actions.some((a) => a.corte)) return 'corte'
  return 'nada'
}

/** Aplica el plugin con estos ajustes. Devuelve si hizo algo. */
export async function applyPlugin(plugin: PluginDef, values: PluginValues): Promise<boolean> {
  const actions = resolveActions(plugin, values)
  if (!actions.length) {
    notify('Con estos ajustes el plugin no hace nada.')
    return false
  }
  player.pause()
  let done = false
  for (const action of actions) {
    if (action.capa) {
      const { animacion, ...rest } = action.capa
      if (animacion !== undefined) {
        const ids = new Set(chosen().map((c) => c.id))
        if (!ids.size) notify('Elige primero una capa en el timeline.')
        else done = applyMoves(animacion, ids) || done
      }
      done = applyText(rest) || done
    }
    if (action.nuevaCapa) done = (await applyNewLayer(action.nuevaCapa)) || done
    if (action.corte) done = applyCut(action.corte) || done
  }
  return done
}

/** Quita de lo elegido lo que pone el plugin (animaciones de clip y de texto, la transición del corte). */
export function removePlugin(plugin: PluginDef, values: PluginValues): void {
  const actions = resolveActions(plugin, values)
  const layers = chosen()
  const ids = new Set(layers.map((c) => c.id))
  for (const action of actions) {
    const layer = action.capa
    if (layer && isObject(layer.animacion) && ids.size) for (const [name, slot] of SLOTS) if (layer.animacion[name] !== undefined) commands.setMotion(ids, slot, undefined)
    if (layer) for (const [name, kind] of TEXT_KEYS) if (layer[name] !== undefined) for (const c of layers.filter((x) => x.title)) commands.setAnimation(kind, undefined, c.id)
    if (action.corte) {
      const target = transitionTarget()
      if (target?.clip.transition) commands.removeTransition(new Set([target.clip.id]))
    }
  }
}
