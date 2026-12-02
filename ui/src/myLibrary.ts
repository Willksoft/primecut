/** La biblioteca propia dentro de la aplicación (ver model/mylibrary.ts): se guarda en el almacén del navegador. */
import { create } from 'zustand'
import type { Item } from './model/connected'
import { setMyMaterials } from './model/library'
import { emptyLibrary, materialPreset, mergeLibrary, packFromItems, slugOf, tidyLibrary, type MyLibrary, type MyMaterial, type MyPack } from './model/mylibrary'
import { useMyStyles } from './myStyles'

const KEY = 'my-library'

function stored(): Pick<MyLibrary, 'materiales' | 'packs'> {
  try {
    const { materiales, packs } = tidyLibrary(JSON.parse(localStorage.getItem(KEY) ?? 'null'))
    return { materiales, packs }
  } catch {
    return { materiales: [], packs: [] }
  }
}

export const useMyLibrary = create<Pick<MyLibrary, 'materiales' | 'packs'>>()(() => stored())
setMyMaterials(useMyLibrary.getState().materiales.map(materialPreset))

function keep(next: Pick<MyLibrary, 'materiales' | 'packs'>): void {
  if (next.materiales.length || next.packs.length) localStorage.setItem(KEY, JSON.stringify({ version: 1, ...next }))
  else localStorage.removeItem(KEY)
  useMyLibrary.setState(next)
  setMyMaterials(next.materiales.map(materialPreset))
}

/** Todo junto, como se exporta y como lo lee una IA; los estilos de texto son los de «Mis estilos». */
export function currentLibrary(): MyLibrary {
  const { materiales, packs } = useMyLibrary.getState()
  return { version: 1, materiales, packs, estilos: useMyStyles.getState().list }
}

/** Suma lo que llega (un archivo o una IA) a lo que ya hay. Devuelve cuántas cosas nuevas o cambiadas entraron. */
export function addToLibrary(raw: unknown): { materiales: number; packs: number; estilos: number } {
  const more = tidyLibrary(raw)
  const now = currentLibrary()
  const merged = mergeLibrary(now, more)
  keep({ materiales: merged.materiales, packs: merged.packs })
  const names = new Set(now.estilos.map((s) => s.name))
  const list = merged.estilos
  if (list.length !== now.estilos.length || more.estilos.length) {
    localStorage.setItem('my-styles', JSON.stringify(list))
    useMyStyles.setState({ list })
  }
  return { materiales: more.materiales.length, packs: more.packs.length, estilos: more.estilos.filter((s) => !names.has(s.name)).length }
}

/** Deja la biblioteca exactamente como llega (para que la IA y la aplicación tengan la misma). */
export function replaceLibrary(raw: unknown): void {
  const lib = tidyLibrary(raw)
  keep({ materiales: lib.materiales, packs: lib.packs })
  const list = lib.estilos
  if (list.length) localStorage.setItem('my-styles', JSON.stringify(list))
  else localStorage.removeItem('my-styles')
  useMyStyles.setState({ list })
}

export function removeMine(kind: 'materiales' | 'packs', id: string): void {
  const now = useMyLibrary.getState()
  keep({ ...now, [kind]: now[kind].filter((x: MyMaterial | MyPack) => x.id !== id) })
}

/** Guarda como estilo propio las capas de texto elegidas (dos o más, de abajo arriba). */
export function savePack(items: Item[]): string | null {
  const now = useMyLibrary.getState()
  let n = now.packs.length + 1
  while (now.packs.some((p) => p.id === `mi-${slugOf(`Mi estilo de textos ${n}`)}`)) n++
  const made = packFromItems(`Mi estilo de textos ${n}`, items)
  if (!made) return null
  keep({ ...now, packs: [...now.packs, made] })
  return made.name
}

export { emptyLibrary }
