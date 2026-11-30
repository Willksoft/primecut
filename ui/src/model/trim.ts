/**
 * Ajustes finos que no mueven lo demás: rodar (cambiar dónde está un corte),
 * deslizar (cambiar qué parte del original se ve) y reemplazar un clip.
 */
import { isGap } from './gaps.ts'
import { length, MIN_CLIP, speedOf, type Clip } from './timeline.ts'

export type DurationOf = (clip: Clip) => number

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value))

/**
 * Mueve el corte entre el clip `index` y el siguiente `delta` segundos del
 * timeline: uno se alarga lo que el otro se acorta, así nada más se mueve.
 */
export function roll(clips: Clip[], index: number, delta: number, durationOf: DurationOf): Clip[] {
  const left = clips[index]
  const right = clips[index + 1]
  if (!left || !right || isGap(left) || isGap(right)) return clips
  const low = Math.max(-(length(left) - MIN_CLIP), -right.from / speedOf(right))
  const high = Math.min(length(right) - MIN_CLIP, (durationOf(left) - left.to) / speedOf(left))
  const moved = clamp(delta, Math.min(low, 0), Math.max(high, 0))
  if (Math.abs(moved) < 0.0005) return clips
  return clips.map((c, i) => {
    if (i === index) return { ...c, to: c.to + moved * speedOf(c) }
    if (i === index + 1) return { ...c, from: c.from + moved * speedOf(c) }
    return c
  })
}

/** Desplaza la parte del original que se ve, sin cambiar sitio ni duración. */
export function slip<T extends Clip>(clip: T, delta: number, mediaDuration: number): T {
  const moved = clamp(delta * speedOf(clip), -clip.from, Math.max(0, mediaDuration - clip.to))
  if (Math.abs(moved) < 0.0005) return clip
  return { ...clip, from: clip.from + moved, to: clip.to + moved }
}

/**
 * Pone otro archivo donde estaba un clip, con la misma duración si alcanza.
 * `from` es la marca de entrada del archivo nuevo.
 */
export function replaced<T extends Clip>(clip: T, mediaId: string, from: number, mediaDuration: number): T {
  const wanted = length(clip) * speedOf(clip)
  // Si desde la entrada no alcanza, se empieza antes.
  const start = Math.max(0, Math.min(from, mediaDuration - wanted))
  const { title: _, ...rest } = clip
  return { ...rest, mediaId, from: start, to: Math.min(mediaDuration, start + wanted) } as T
}
