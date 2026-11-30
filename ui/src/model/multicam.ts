/**
 * Multicámara: la principal es la cámara 1; las demás, sincronizadas, van en
 * pistas encima. Elegir cámara desde el cursor muestra una y oculta las otras.
 */
import { splitItem, type Item } from './connected.ts'
import { length } from './timeline.ts'

const EPS = 0.02

export function chooseAngle(items: Item[], angle: number, time: number): Item[] {
  const live = items.filter((i) => i.angle !== undefined && time >= i.at - EPS && time < i.at + length(i) - EPS)
  if (!live.length) return items
  let result = items
  for (const item of live) {
    if (time > item.at + EPS) result = splitItem(result, item.id, time)
  }
  const ids = new Set(live.map((i) => i.id))
  // Cambia lo que empieza en el cursor: la segunda mitad de los divididos y los que ya empezaban ahí.
  return result.map((i) => {
    const starts = i.angle !== undefined && Math.abs(i.at - time) < EPS
    const whole = ids.has(i.id) && time <= i.at + EPS
    if (!starts && !whole) return i
    const hidden = i.angle !== angle
    if (Boolean(i.hidden) === hidden) return i
    const { hidden: _, ...rest } = i
    return hidden ? { ...rest, hidden } : (rest as Item)
  })
}
