/** Favoritos y lo usado hace poco, por tipo de cosa (efectos, transiciones, gráficos…). */
import { create } from 'zustand'

type Lists = Record<string, string[]>

const RECENT = 24

function saved(key: string): Lists {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? '{}')
    if (!value || typeof value !== 'object') return {}
    return Object.fromEntries(Object.entries(value).filter((e): e is [string, string[]] => Array.isArray(e[1])))
  } catch {
    return {}
  }
}

export const useFavorites = create<{ marked: Lists; recent: Lists }>()(() => ({ marked: saved('favorites'), recent: saved('recent') }))

function keep(key: 'marked' | 'recent', value: Lists): void {
  try {
    localStorage.setItem(key === 'marked' ? 'favorites' : 'recent', JSON.stringify(value))
  } catch {
    // Sin sitio para guardarlo, vale mientras la aplicación esté abierta.
  }
  useFavorites.setState({ [key]: value })
}

export function toggleFavorite(kind: string, id: string): void {
  const { marked } = useFavorites.getState()
  const list = marked[kind] ?? []
  keep('marked', { ...marked, [kind]: list.includes(id) ? list.filter((i) => i !== id) : [id, ...list] })
}

/** Lo último usado va primero. */
export function used(kind: string, id: string): void {
  const { recent } = useFavorites.getState()
  if (recent[kind]?.[0] === id) return
  keep('recent', { ...recent, [kind]: [id, ...(recent[kind] ?? []).filter((i) => i !== id)].slice(0, RECENT) })
}
