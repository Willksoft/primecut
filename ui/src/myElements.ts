/**
 * «Mis elementos»: lo que se arma desde cero (formas, textos, iconos y gráficos, con sus
 * fotogramas clave) guardado para volver a ponerlo, y para pasárselo a otra persona.
 */
import { create } from 'zustand'
import type { Item } from './model/connected'

export interface MyElement {
  name: string
  /** Las capas, con sus instantes contados desde la primera y sus pistas desde la de abajo. */
  items: Item[]
}

const KEY = 'primecut.elements'

/** Solo capas dibujadas: sin archivos de video o audio, que no viajan con el elemento. */
const drawnOnly = (item: unknown): item is Item => {
  const it = item as Item
  return Boolean(it && typeof it === 'object' && Number.isFinite(it.at) && Number.isFinite(it.lane) && Number.isFinite(it.to) && (it.title || it.inner))
}

export function tidyElements(data: unknown): MyElement[] {
  return (Array.isArray(data) ? data : [data]).flatMap((e) => {
    const element = e as MyElement
    const items = Array.isArray(element?.items) ? element.items.filter(drawnOnly) : []
    return typeof element?.name === 'string' && items.length ? [{ name: element.name.slice(0, 60), items }] : []
  })
}

function saved(): MyElement[] {
  try {
    const text = localStorage.getItem(KEY)
    return text ? tidyElements(JSON.parse(text)) : []
  } catch {
    return []
  }
}

export const useMyElements = create<{ list: MyElement[] }>()(() => ({ list: saved() }))

function keep(list: MyElement[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(list))
  } catch {
    return false
  }
  useMyElements.setState({ list })
  return true
}

/** Un nombre que no esté ya puesto. */
function free(name: string, list: MyElement[]): string {
  let result = name
  for (let n = 2; list.some((e) => e.name === result); n++) result = `${name} (${n})`
  return result
}

/** Guarda uno nuevo delante; devuelve el nombre con el que quedó, o null si no hay sitio. */
export function addElement(wanted: string, items: Item[]): string | null {
  const { list } = useMyElements.getState()
  const name = free(wanted.trim() || `Mi elemento ${list.length + 1}`, list)
  return keep([{ name, items }, ...list]) ? name : null
}

export const removeElement = (name: string) => keep(useMyElements.getState().list.filter((e) => e.name !== name))

/** Mete los de un archivo; devuelve cuántos entraron. */
export function importElements(text: string): number {
  const found = tidyElements(JSON.parse(text))
  let { list } = useMyElements.getState()
  for (const element of found) list = [{ ...element, name: free(element.name, list) }, ...list]
  return found.length && keep(list) ? found.length : 0
}
