/** Estilos de texto que cada uno guarda para volver a usarlos. */
import { create } from 'zustand'
import { type Title } from './model/title'

export interface MyStyle {
  name: string
  style: Omit<Title, 'text'>
  /** El modo de fusión con lo de debajo, si el texto lo llevaba (ver model/blend.ts). */
  blend?: string
}

function saved(): MyStyle[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem('my-styles') ?? '[]')
    return Array.isArray(list) ? list.filter((s) => typeof s?.name === 'string' && typeof s.style?.size === 'number') : []
  } catch {
    return []
  }
}

export const useMyStyles = create<{ list: MyStyle[] }>()(() => ({ list: saved() }))

function keep(list: MyStyle[]): void {
  if (list.length) localStorage.setItem('my-styles', JSON.stringify(list))
  else localStorage.removeItem('my-styles')
  useMyStyles.setState({ list })
}

export function saveStyle(title: Title, blend?: string): string {
  const { text: _, ...style } = title
  const { list } = useMyStyles.getState()
  let n = list.length + 1
  while (list.some((s) => s.name === `Mi estilo ${n}`)) n++
  const name = `Mi estilo ${n}`
  keep([...list, { name, style, ...(blend ? { blend } : {}) }])
  return name
}

export const removeStyle = (name: string) => keep(useMyStyles.getState().list.filter((s) => s.name !== name))
