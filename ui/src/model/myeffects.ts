/**
 * Efectos propios: una combinación de efectos ya ajustados (fuerza, velocidad, color, zona y pesos)
 * guardada con nombre, para ponerla de una vez en otra capa. No necesitan nada nuevo en el motor:
 * al ponerlos se añaden sus partes, que se exportan como cualquier efecto.
 */
import type { Applied } from './fx.ts'

export interface MyEffect {
  name: string
  effects: Applied[]
}

/** Lo que se guarda de cada parte: sin lo que depende de la capa de donde sale (reloj, propiedades). */
export const cleanStack = (list: Applied[]): Applied[] =>
  list.map(({ layer: _layer, clock: _clock, ...rest }) => JSON.parse(JSON.stringify(rest)) as Applied)

/** «Mi efecto 1», «Mi efecto 2»…: el primero que no esté. */
export function freeName(list: MyEffect[]): string {
  let n = list.length + 1
  while (list.some((e) => e.name === `Mi efecto ${n}`)) n++
  return `Mi efecto ${n}`
}

/** Las partes de uno propio puestas en una capa: si ya llevaba alguna, se sustituye por la guardada. */
export function addStack(current: Applied[] | undefined, mine: MyEffect): Applied[] {
  const parts = cleanStack(mine.effects)
  const ids = new Set(parts.map((p) => p.id))
  return [...(current ?? []).filter((e) => !ids.has(e.id)), ...parts]
}

/** Lo guardado que no valga se descarta; el resto se limpia. */
export function parseMine(raw: unknown): MyEffect[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter((e) => typeof e?.name === 'string' && Array.isArray(e.effects) && e.effects.every((p: Applied) => typeof p?.id === 'string' && Number.isFinite(p.amount)))
    .map((e) => ({ name: e.name, effects: cleanStack(e.effects) }))
}
