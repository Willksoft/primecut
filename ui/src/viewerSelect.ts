/**
 * Elegir y mover varias capas sobre el visor: pulsar con Mayús o Ctrl las suma o las quita, arrastrar un recuadro
 * elige las que toque y arrastrar mueve todas las elegidas a la vez.
 */
import { boundsOf } from './animationTools'
import { commands, poseNow } from './commands'
import { withGroups } from './groups'
import { layerBox } from './media/hittest'
import type { Item } from './model/connected'
import { hasChannels } from './model/channels'
import type { Bounds } from './model/bounds'
import { length, place, type Clip } from './model/timeline'
import { currentComposition, player, projectCanvas, useStore } from './store'

/** Un recuadro en fracciones del cuadro. */
export interface Area {
  left: number
  top: number
  right: number
  bottom: number
}

/** El recuadro que se está arrastrando y lo que quedaría elegido al soltar. */
export interface Marquee {
  area: Area
  ids: number[]
}

export const areaBetween = (a: { x: number; y: number }, b: { x: number; y: number }): Area => ({
  left: Math.min(a.x, b.x),
  top: Math.min(a.y, b.y),
  right: Math.max(a.x, b.x),
  bottom: Math.max(a.y, b.y),
})

/** Lo de dentro de un compuesto lleva un identificador negativo que dice de cuál es. */
const drawnNow = () => new Set(currentComposition().tracks.flat().map((l) => (l.clipId < 0 ? Math.floor(-l.clipId / 10_000) : l.clipId)))

/** Los clips elegidos que se están viendo ahora mismo, de arriba abajo. */
export function selectedVisible(): Clip[] {
  const { clips, items, selection } = useStore.getState()
  const time = player.time
  const main = place(clips).find((p) => time >= p.start - 0.002 && time < p.end)?.clip
  const over = items.filter((i) => i.lane > 0 && time >= i.at - 0.002 && time < i.at + length(i))
  const visible = drawnNow()
  return [...over, ...(main ? [main] : [])].filter((c) => selection.includes(c.id) && visible.has(c.id))
}

/** Las capas de encima que se ven ahora (textos, formas, piezas, videos y fotos) con su caja, la de más arriba primero. */
export function layersNow(only?: number[]): { item: Item; box: Bounds }[] {
  const time = player.time
  const visible = drawnNow()
  return useStore
    .getState()
    .items.filter((i) => i.lane > 0 && !i.hidden && !i.cam && time >= i.at - 0.002 && time < i.at + length(i) && visible.has(i.id) && (!only || only.includes(i.id)))
    .sort((a, b) => b.lane - a.lane)
    .map((item) => ({ item, box: boundsOf(item, time) }))
}

/** ¿El punto cae dentro de la caja, teniendo en cuenta su giro? */
function inside(box: Bounds, x: number, y: number): boolean {
  const frame = projectCanvas()
  const angle = (-box.rotate * Math.PI) / 180
  const dx = (x - box.x) * frame.width
  const dy = (y - box.y) * frame.height
  return Math.abs(dx * Math.cos(angle) - dy * Math.sin(angle)) <= (box.width * frame.width) / 2 && Math.abs(dx * Math.sin(angle) + dy * Math.cos(angle)) <= (box.height * frame.height) / 2
}

/** Un fondo es lo que tapa casi todo el cuadro: no se elige por tocarlo de pasada. */
const isBackdrop = (box: Bounds) => box.width >= 0.97 && box.height >= 0.97

/** La capa cuya caja contiene el punto: así se pueden sumar también las piezas, los videos y las fotos. */
export function boxAt(x: number, y: number): number | null {
  return layersNow().find(({ box }) => !isBackdrop(box) && inside(box, x, y))?.item.id ?? null
}

/** Las capas de una lista ya medida que toca el recuadro (con sus grupos enteros). */
export function inArea(layers: { item: Item; box: Bounds }[], area: Area): number[] {
  const hit = layers.filter(({ box }) => {
    if (isBackdrop(box)) return false
    return box.x + box.width / 2 >= area.left && box.x - box.width / 2 <= area.right && box.y + box.height / 2 >= area.top && box.y - box.height / 2 <= area.bottom
  })
  return withGroups(hit.map((l) => l.item.id))
}

/** Suma a lo elegido esa capa (con su grupo) o la quita si ya estaba. Devuelve si quedó elegida. */
export function toggleSelected(id: number): boolean {
  const { selection } = useStore.getState()
  const ids = withGroups([id])
  const had = ids.every((i) => selection.includes(i))
  useStore.setState({ selection: had ? selection.filter((i) => !ids.includes(i)) : [...new Set([...selection, ...ids])] })
  return !had
}

const rounded = (v: number) => Math.round(v * 1000) / 1000
const animated = (clip: Clip) => Boolean(clip.keys?.length) || hasChannels(clip)

/**
 * Mueve varias capas a la vez. `from` son como estaban al empezar a arrastrar; `total`, lo recorrido desde entonces, y
 * `step`, desde el aviso anterior (lo que usan las que se mueven con fotogramas clave).
 */
export function moveSelected(from: Clip[], total: { x: number; y: number }, step: { x: number; y: number }): void {
  const fixed = from.filter((c) => !animated(c) && c.title)
  // El conjunto se frena en el borde sin deshacer cómo estaban colocadas entre sí.
  const hold = (v: number, values: number[]) => (values.length ? Math.max(Math.min(0, -Math.min(...values)), Math.min(Math.max(0, 1 - Math.max(...values)), v)) : v)
  const dx = hold(total.x, fixed.map((c) => c.title!.x))
  const dy = hold(total.y, fixed.map((c) => c.title!.y))
  for (const clip of from) {
    if (animated(clip)) {
      const { clips, items } = useStore.getState()
      const now = [...items, ...clips].find((c) => c.id === clip.id)
      if (!now) continue
      const pose = poseNow(now)
      commands.setKeyValue(clip.id, { x: pose.x + step.x, y: pose.y + step.y })
    } else if (clip.title) commands.setTitle(new Set([clip.id]), { x: rounded(clip.title.x + dx), y: rounded(clip.title.y + dy) })
    else commands.setLook(new Set([clip.id]), { x: (clip.look?.x ?? 0) + total.x, y: (clip.look?.y ?? 0) + total.y })
  }
}

/** La caja de una capa para dibujar su contorno: la medida de verdad o, si no pinta nada todavía, la estimada. */
export function outlineOf(item: Item): Bounds {
  return (item.title ? layerBox(item.id, projectCanvas()) : null) ?? boundsOf(item, player.time)
}
