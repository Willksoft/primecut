/**
 * Cámaras para las capas en 3D (ver solid3d.ts). Una cámara es una capa de ajuste con `cam`.
 *
 * - De un nodo: se coloca (x, y y acercarse) y se le dice hacia dónde mira (inclinación y giro).
 * - De dos nodos: se coloca y mira siempre a un punto de interés (objetivo), como en After Effects.
 *
 * Cada una se puede apagar sin borrarla (como ocultar la capa). **Quién manda:** en cada instante,
 * la cámara encendida de la pista más alta que dure entonces. Si no hay ninguna encendida, las capas
 * 3D se ven con la cámara de siempre (sin lente, sin enfoque y sin moverse).
 */
import type { Item } from './connected.ts'
import { fullPose, is3D } from './channels.ts'
import { aim, type Camera } from './solid3d.ts'
import { length, sourceAt, type Clip } from './timeline.ts'

export const isCamera = (clip: Clip) => Boolean(clip.cam)

/** Una cámara encendida cuenta; apagada (la capa oculta) no. */
export const isOn = (clip: Item) => Boolean(clip.cam) && !clip.hidden

export const nodesOf = (clip: Clip): 1 | 2 => (clip.look?.nodes === 2 ? 2 : 1)

export const kindName = (clip: Clip) => (nodesOf(clip) === 2 ? 'Cámara de dos nodos' : 'Cámara de un nodo')

/** La cámara tal como está en el instante `at` del original (con dos nodos, girada hacia su objetivo). */
export function cameraPose(clip: Clip, at: number, aspect: number): Camera {
  const p = fullPose(clip, at)
  // Un proyecto escrito a mano puede traer un texto donde va un número: se toma como 0 (la lente, como 50).
  const num = (v: unknown, otherwise = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : otherwise)
  const base = { x: num(p.x), y: num(p.y), z: num(p.z), focus: num(p.focus, 3), aperture: num(p.aperture), lens: num(p.lens, 50) }
  const turn = nodesOf(clip) === 2 ? aim(base, [num(p.goalX), num(p.goalY), num(p.goalZ)], aspect) : { rotX: num(p.rotX), rotY: num(p.rotY) }
  return { ...base, ...turn }
}

const covers = (item: Item, time: number) => item.at <= time && time < item.at + length(item)

/** La que manda en ese instante: la encendida de la pista más alta que dure entonces. */
export function controlling<T extends Item>(items: readonly T[], time: number): T | undefined {
  return items.filter((i) => isOn(i) && covers(i, time)).sort((a, b) => b.lane - a.lane || b.at - a.at)[0]
}

/** La cámara en ese instante del timeline; sin ninguna encendida, null. */
export function cameraAt(items: readonly Item[], time: number, aspect: number): Camera | null {
  const cam = controlling(items, time)
  return cam ? cameraPose(cam, sourceAt(cam, time - cam.at), aspect) : null
}

/** Los tramos del timeline en que manda cada cámara encendida: id → [desde, hasta][]. */
export function cameraRuns(items: readonly Item[]): Map<number, [number, number][]> {
  const on = items.filter(isOn)
  const edges = [...new Set(on.flatMap((i) => [i.at, i.at + length(i)]))].sort((a, b) => a - b)
  const runs = new Map<number, [number, number][]>()
  for (let n = 0; n + 1 < edges.length; n++) {
    const [from, to] = [edges[n], edges[n + 1]]
    if (to - from < 1e-6) continue
    const cam = controlling(on, (from + to) / 2)
    if (!cam) continue
    const list = runs.get(cam.id) ?? []
    const last = list[list.length - 1]
    if (last && Math.abs(last[1] - from) < 1e-6) last[1] = to
    else list.push([from, to])
    runs.set(cam.id, list)
  }
  return runs
}

/** Pares de cámaras encendidas que coinciden en el tiempo: solo manda una (la de la pista más alta). */
export function clashes(items: readonly Item[]): { upper: Item; lower: Item; from: number; to: number }[] {
  const on = items.filter(isOn)
  const found: { upper: Item; lower: Item; from: number; to: number }[] = []
  for (let a = 0; a < on.length; a++)
    for (let b = a + 1; b < on.length; b++) {
      const from = Math.max(on[a].at, on[b].at)
      const to = Math.min(on[a].at + length(on[a]), on[b].at + length(on[b]))
      if (to - from < 0.05) continue
      const [upper, lower] = on[a].lane >= on[b].lane ? [on[a], on[b]] : [on[b], on[a]]
      found.push({ upper, lower, from, to })
    }
  return found
}

/** «Cámara 1», «Cámara 2»…: el primer número que no use ninguna. */
export function nextCameraName(items: readonly Clip[]): string {
  const used = new Set(items.flatMap((i) => (i.cam && i.name ? [i.name] : [])))
  let n = 1
  while (used.has(`Cámara ${n}`)) n++
  return `Cámara ${n}`
}

/** ¿Hay alguna capa que la cámara pueda mover? Solo las que tienen algo en 3D se enteran de ella. */
export const hasSolidLayers = (layers: readonly Clip[]) => layers.some((clip) => is3D(clip))
