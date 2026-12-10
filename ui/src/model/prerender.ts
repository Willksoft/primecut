/** Qué se ve en un tramo del timeline: para saber si lo prerenderizado (ver ../prerender.ts) sigue valiendo. */
import type { Item } from './connected.ts'
import { length, place, type Clip } from './timeline.ts'

/** Lo que solo cambia el sonido o el nombre no cambia la imagen. */
function pictured(clip: Clip): Record<string, unknown> {
  const { volume: _v, muted: _m, pan: _p, pans: _ps, points: _q, name: _n, tag: _t, ...rest } = clip
  return rest
}

/**
 * Una huella de la imagen del tramo [a, b], contada desde su principio: si lo de antes crece o mengua y el tramo solo se
 * corre, es la misma. Entran los clips vecinos (asoman en las transiciones) y las capas de las que dependen otras (cámaras,
 * capas a las que se sigue o que recortan).
 */
export function pictureOf(clips: Clip[], items: Item[], a: number, b: number): string {
  const at = (time: number) => Math.round((time - a) * 1000) / 1000
  const main = place(clips)
  const inside = main.flatMap((p, i) => (p.start < b && p.end > a ? [i] : []))
  const near = main.filter((_, i) => i >= inside[0] - 1 && i <= inside[inside.length - 1] + 1)
  const over = items.filter((i) => i.lane > 0 && ((i.at < b && i.at + length(i) > a) || i.cam || i.link !== undefined))
  return JSON.stringify([near.map((p) => [at(p.start), pictured(p.clip)]), over.map((i) => [at(i.at), { ...pictured(i), at: 0 }])])
}

/** Dónde está un tramo: a tantos segundos del principio de un clip de la principal, para que lo siga si se mueve. */
export interface Anchor {
  clip: number
  offset: number
}

export function anchorAt(clips: Clip[], time: number): Anchor | null {
  const under = place(clips).find((p) => time >= p.start - 0.0005 && time < p.end - 0.0005)
  return under ? { clip: under.clip.id, offset: time - under.start } : null
}

export function anchored(clips: Clip[], anchor: Anchor): number | null {
  const under = place(clips).find((p) => p.clip.id === anchor.clip)
  return under ? under.start + anchor.offset : null
}
