/**
 * Deshacer solo en un clip: sale del historial de siempre (fotos completas de las pistas), buscando los pasos en los que
 * cambió algo de ese clip. Se recupera su aspecto, su sonido, su texto o sus efectos; su sitio, su corte y los demás
 * clips se quedan como están. Todo es puro.
 */
import type { Item } from './connected.ts'
import type { Clip } from './timeline.ts'

/** Una foto del historial. `only`: el paso que vino después fue un deshacer de esos clips. */
export interface Moment {
  clips: Clip[]
  items: Item[]
  only?: number[]
}

/** Dónde y cuándo está el clip, y con quién va: eso solo lo cambia el deshacer general. */
const PLACE: ReadonlySet<string> = new Set(['id', 'at', 'lane', 'from', 'to', 'canvas', 'group', 'transition', 'hidden', 'angle', 'link', 'sfxOf', 'fadeGroup'])

const own = (clip: Clip): [string, unknown][] =>
  Object.entries(clip)
    .filter(([key, value]) => !PLACE.has(key) && value !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : 1))

const same = (a: Clip, b: Clip): boolean => a === b || JSON.stringify(own(a)) === JSON.stringify(own(b))

const find = (moment: Moment, id: number): Clip | undefined => moment.clips.find((c) => c.id === id) ?? moment.items.find((i) => i.id === id)

/** Los pasos del clip que se pueden deshacer, del más antiguo al más nuevo: cómo estaba y cómo quedó. */
function steps(past: readonly Moment[], now: Moment, id: number): [before: Clip, after: Clip][] {
  const stack: [Clip, Clip][] = []
  past.forEach((moment, i) => {
    const before = find(moment, id)
    const after = find(past[i + 1] ?? now, id)
    if (!before || !after) stack.length = 0
    else if (same(before, after)) return
    else if (moment.only?.includes(id)) stack.pop()
    else stack.push([before, after])
  })
  return stack
}

/** El clip como estaba antes de su último cambio, en el sitio donde está ahora; undefined si no hay nada que deshacer. */
export function previousClip(past: readonly Moment[], now: Moment, id: number): Clip | undefined {
  const current = find(now, id)
  const step = steps(past, now, id).at(-1)
  if (!current || !step) return undefined
  const [before, after] = step
  const place = Object.entries(current).filter(([key]) => PLACE.has(key))
  // Al cambiar de archivo (invertir, voz, estabilizar…) los segundos son de ese archivo: vuelven con él si cambiaron.
  const range = before.mediaId !== after.mediaId && (before.from !== after.from || before.to !== after.to) ? { from: before.from, to: before.to } : {}
  return Object.assign(Object.fromEntries([...own(before), ...place]), range) as unknown as Clip
}
