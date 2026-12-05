/**
 * Lo que se pone encima del video, y los efectos de sonido, no se recortan: si pasan del final, la pista
 * principal crece con una cola de fondo negro, que se encoge cuando ya no hace falta. Sin videos, el
 * fondo por defecto del proyecto (ver background.ts) hace lo mismo y no baja de su mínimo; si además no
 * hay nada que ver, la música también entra entera.
 */
import type { Item } from './connected.ts'
import { nothingToSee, reach } from './background.ts'
import { isBase } from './gaps.ts'
import { duration, length, MIN_CLIP, type Clip } from './timeline.ts'

/** El lienzo no pasa de una hora. */
const LONGEST = 3600

/** Si para que quepa lo cambiado hay que añadir un lienzo nuevo al final. */
export const needsCanvas = (clips: Clip[], changed: Item[]): boolean =>
  clips.length > 0 && clips.at(-1)!.canvas === undefined && reach(changed) > duration(clips) + 0.02

/**
 * La pista principal después de poner, mover o alargar `changed`. `blank` da un clip de fondo
 * nuevo (con `canvas: 0`); solo se usa si `needsCanvas`. `previous` son los conectados de antes.
 * Devuelve la misma lista si no cambia nada.
 */
export function room(clips: Clip[], items: Item[], changed: Item[], blank: () => Clip, previous: Item[] = []): Clip[] {
  const last = clips.at(-1)
  if (!last) return clips
  if (last.canvas === undefined) {
    if (!needsCanvas(clips, changed)) return clips
    const extra = Math.min(LONGEST, reach(changed) - duration(clips))
    return [...clips, { ...blank(), from: 0, to: extra, muted: true, canvas: 0 }]
  }
  const total = duration(clips)
  const before = total - length(last)
  // Sin videos: la música entra entera si no hay nada que ver, y la que ya cabía no se corta al añadir algo.
  const noVideo = clips.every(isBase)
  const quiet = nothingToSee(items)
  const fitted = new Set(previous.filter((i) => i.at + length(i) <= total + 0.02).map((i) => i.id))
  const whole = (i: Item) => noVideo && (fitted.has(i.id) || (quiet && changed.includes(i)))
  const wanted = Math.min(LONGEST, Math.max(last.canvas, reach(items, whole) - before, 0))
  if (wanted < MIN_CLIP && clips.length > 1) return clips.slice(0, -1)
  if (Math.abs(wanted - length(last)) < 0.001) return clips
  return [...clips.slice(0, -1), { ...last, to: last.from + Math.max(MIN_CLIP, wanted) }]
}
