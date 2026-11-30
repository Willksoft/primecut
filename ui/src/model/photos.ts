/**
 * Las fotos de una pieza: una lista en orden, cada una con su encuadre. Todo lo que se hace
 * con ellas pasa por aquí, para que la foto y su encuadre no se separen nunca.
 */

export type Frame = [zoom: number, x: number, y: number]

export interface Slot {
  id: string
  frame: Frame
}

export const WHOLE: Frame = [1, 0, 0]

export const slotsOf = (images: string[] = [], fit: Frame[] = []): Slot[] => images.map((id, i) => ({ id, frame: fit[i] ?? WHOLE }))

export const fromSlots = (slots: Slot[]) => ({ images: slots.map((s) => s.id), fit: slots.map((s) => s.frame) })

/** Lleva la foto de `from` al sitio `to` (0 = la primera); las demás se corren. */
export function moveSlot(slots: Slot[], from: number, to: number): Slot[] {
  if (from < 0 || from >= slots.length) return slots
  const list = [...slots]
  const [one] = list.splice(from, 1)
  list.splice(Math.max(0, Math.min(list.length, to)), 0, one)
  return list
}

export const insertSlots = (slots: Slot[], ids: string[], at = slots.length): Slot[] => [
  ...slots.slice(0, at),
  ...ids.map((id) => ({ id, frame: WHOLE })),
  ...slots.slice(at),
]

export const removeSlot = (slots: Slot[], at: number) => slots.filter((_, i) => i !== at)

export const replaceSlot = (slots: Slot[], at: number, id: string) => slots.map((s, i) => (i === at ? { id, frame: WHOLE } : s))

/** Por nombre como lo lee una persona: «2» va antes que «10». */
export const byName = <T>(list: T[], name: (item: T) => string): T[] =>
  [...list].sort((a, b) => name(a).localeCompare(name(b), 'es', { numeric: true, sensitivity: 'base' }))

/** Mantiene el encuadre dentro de lo que se puede: sin salirse de la foto. */
export const tidyFrame = ([zoom, x, y]: Frame): Frame => {
  const round = (v: number, low: number, high: number) => Math.round(Math.max(low, Math.min(high, v)) * 100) / 100
  return [round(zoom, 1, 4), round(x, -1, 1), round(y, -1, 1)]
}
