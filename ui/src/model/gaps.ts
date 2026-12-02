/**
 * Edición con el imán de pista desactivado: en vez de cerrarse, los huecos quedan.
 * Un hueco es un clip sin video (negro y en silencio), así el resto del modelo
 * sigue valiendo para él.
 */
import { insertionIndex, length, MIN_CLIP, nextId, place, speedOf, split, type Clip, type Snap } from './timeline.ts'

export const GAP = ''
export const isGap = (clip: Clip) => clip.mediaId === GAP

/**
 * El fondo por defecto del proyecto: un hueco de la pista principal que lleva `canvas` (lo mínimo
 * que dura). No es un archivo: se ve negro, no hace falta ponerlo ni guardarlo aparte y crece o
 * encoge con lo que se pone encima (ver room.ts). Con `canvas: 0` es la cola que se añade sola
 * detrás de un video cuando algo encima pasa de su final.
 */
export const isBase = (clip: Clip) => clip.mediaId === GAP && clip.canvas !== undefined

export const gap = (duration: number, id = nextId()): Clip => ({
  id,
  mediaId: GAP,
  from: 0,
  to: duration,
  volume: 1,
  muted: false,
})

/** Dos huecos seguidos como uno solo; si alguno era fondo, el resultado sigue siéndolo. */
function joined(a: Clip, b: Clip): Clip {
  const merged = gap(length(a) + length(b), a.id)
  if (!isBase(a) && !isBase(b)) return merged
  return { ...merged, muted: true, canvas: Math.max(a.canvas ?? 0, b.canvas ?? 0) }
}

/** Une huecos seguidos y quita el que quede al final: después del último clip no hay nada. El fondo se queda. */
export function tidy(clips: Clip[]): Clip[] {
  if (!clips.some(isGap)) return clips
  const result: Clip[] = []
  for (const clip of clips) {
    const previous = result.at(-1)
    if (isGap(clip) && length(clip) < MIN_CLIP && !isBase(clip)) continue
    if (isGap(clip) && previous && isGap(previous)) result[result.length - 1] = joined(previous, clip)
    else result.push(clip)
  }
  while (result.length && isGap(result.at(-1)!) && !isBase(result.at(-1)!)) result.pop()
  const same = result.length === clips.length && result.every((c, i) => c === clips[i])
  return same ? clips : result
}

/** Borra dejando el hueco. Borrar un hueco sí lo cierra. */
export function lift(clips: Clip[], ids: ReadonlySet<number>): Clip[] {
  return tidy(
    clips.flatMap((c) => {
      if (!ids.has(c.id)) return [c]
      return isGap(c) ? [] : [gap(length(c))]
    }),
  )
}

/** Quita el tramo [a, b) dejando negro en su lugar. */
export function liftRange(clips: Clip[], a: number, b: number, snap: Snap): Clip[] {
  const cut = split(split(clips, a, snap), b, snap)
  const inside = new Set(
    place(cut)
      .filter((p) => p.start >= a - 0.02 && p.end <= b + 0.02)
      .map((p) => p.clip.id),
  )
  return lift(cut, inside)
}

/**
 * Conserva la posición del resto después de recortar o alargar un clip: lo que se
 * quita se vuelve hueco y lo que se alarga se come el hueco de al lado.
 * `before` y `after` solo difieren en el clip `id`.
 */
export function keepPositions(before: Clip[], after: Clip[], id: number): Clip[] {
  const old = before.find((c) => c.id === id)
  const index = after.findIndex((c) => c.id === id)
  if (!old || index < 0) return after
  const next = after[index]
  // En segundos del timeline: > 0 si se recortó por ese lado.
  const head = (next.from - old.from) / speedOf(old)
  const tail = (old.to - next.to) / speedOf(old)
  if (Math.abs(head) < 0.0005 && Math.abs(tail) < 0.0005) return after

  const result = [...after]
  // Primero el final, para que los índices de delante no cambien.
  adjust(result, index + 1, tail)
  adjust(result, index, head, true)
  return tidy(result)
}

/** Añade (positivo) o quita (negativo) hueco en la posición `at`. */
function adjust(clips: Clip[], at: number, amount: number, before = false): void {
  if (Math.abs(amount) < 0.0005) return
  if (amount > 0) {
    clips.splice(at, 0, gap(amount))
    return
  }
  const neighbour = before ? at - 1 : at
  const found = clips[neighbour]
  if (!found || !isGap(found)) return // no hay hueco que comer: el resto se desplaza
  const left = length(found) + amount
  if (left < MIN_CLIP) clips.splice(neighbour, 1)
  else clips[neighbour] = gap(left, found.id)
}

/** Lleva un clip a un instante libre; si ahí hay video, se inserta en el corte más cercano. */
export function moveTo(clips: Clip[], id: number, time: number): Clip[] {
  const moving = clips.find((c) => c.id === id)
  if (!moving) return clips
  const rest = clips.map((c) => (c.id === id ? gap(length(c)) : c))
  const base = tidy(rest)
  const size = length(moving)
  const start = Math.max(0, time)
  const total = base.reduce((sum, c) => sum + length(c), 0)

  if (start >= total - 0.0005) return tidy([...base, gap(start - total), moving])

  const hole = place(base).find((p) => isGap(p.clip) && start >= p.start - 0.0005 && start + size <= p.end + 0.0005)
  if (hole) {
    return tidy(
      base.toSpliced(hole.index, 1, gap(start - hole.start), moving, gap(hole.end - start - size)),
    )
  }
  return tidy(base.toSpliced(insertionIndex(base, start), 0, moving))
}
