/**
 * Lo que se pone encima del video no se recorta: si pasa del final, la pista principal
 * crece con una cola de fondo negro, y esa cola se encoge cuando ya no hace falta. Sin videos,
 * el fondo por defecto del proyecto (ver background.ts) hace lo mismo y no baja de su mínimo.
 */
import type { Item } from './connected.ts'
import { reach } from './background.ts'
import { duration, length, MIN_CLIP, type Clip } from './timeline.ts'

/** El lienzo no pasa de una hora. */
const LONGEST = 3600

/** Si para que quepa lo cambiado hay que añadir un lienzo nuevo al final. */
export const needsCanvas = (clips: Clip[], changed: Item[]): boolean =>
  clips.length > 0 && clips.at(-1)!.canvas === undefined && reach(changed) > duration(clips) + 0.02

/**
 * La pista principal después de poner, mover o alargar `changed`. `blank` da un clip de fondo
 * nuevo (con `canvas: 0`); solo se usa si `needsCanvas`. Devuelve la misma lista si no cambia nada.
 */
export function room(clips: Clip[], items: Item[], changed: Item[], blank: () => Clip): Clip[] {
  const last = clips.at(-1)
  if (!last) return clips
  if (last.canvas === undefined) {
    if (!needsCanvas(clips, changed)) return clips
    const extra = Math.min(LONGEST, reach(changed) - duration(clips))
    return [...clips, { ...blank(), from: 0, to: extra, muted: true, canvas: 0 }]
  }
  const before = duration(clips) - length(last)
  const wanted = Math.min(LONGEST, Math.max(last.canvas, reach(items) - before, 0))
  if (wanted < MIN_CLIP && clips.length > 1) return clips.slice(0, -1)
  if (Math.abs(wanted - length(last)) < 0.001) return clips
  return [...clips.slice(0, -1), { ...last, to: last.from + Math.max(MIN_CLIP, wanted) }]
}
