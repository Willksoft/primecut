/** Grupos de capas: entran y salen juntos, y se editan de uno en uno. Parte del almacén (store.ts, que lo vuelve a exportar). */
import type { Clip } from './model/timeline'
import { commit, get, notify, player, set } from './store'

/** Lo elegido más los demás clips de sus grupos. */
export function withGroups(ids: number[]): number[] {
  const { clips, items, openGroup } = get()
  const all = [...clips, ...items]
  const groups = new Set(all.filter((c) => c.group && c.group !== openGroup && ids.includes(c.id)).map((c) => c.group))
  if (!groups.size) return ids
  return [...new Set([...ids, ...all.filter((c) => c.group && groups.has(c.group)).map((c) => c.id)])]
}

/** Entra en el grupo de esa capa para editarla sola; fuera del grupo se sale. Sin grupo, no hace nada. */
export function enterGroup(id: number): boolean {
  const { clips, items, openGroup } = get()
  const found = [...clips, ...items].find((c) => c.id === id)
  if (!found?.group || found.group === openGroup) return false
  set({ openGroup: found.group, selection: [id] })
  notify('Estás dentro del grupo: ahora editas solo esta capa. Haz clic fuera del grupo para salir.', { key: 'group' })
  return true
}

/** Agrupa lo elegido; con `join` en false lo separa. */
export function group(join: boolean): void {
  const { clips, items, selection } = get()
  if (selection.length < (join ? 2 : 1)) return notify('Elige con Ctrl+clic los clips que quieres agrupar.')
  const next = join ? 1 + Math.max(0, ...[...clips, ...items].map((c) => c.group ?? 0)) : undefined
  const apply = <T extends Clip>(list: T[]) =>
    list.some((c) => selection.includes(c.id)) ? list.map((c) => (selection.includes(c.id) ? { ...c, group: next } : c)) : list
  commit(apply(clips), { items: apply(items), time: player.time })
}
