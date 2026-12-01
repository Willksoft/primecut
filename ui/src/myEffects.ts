/** Los efectos que cada uno guarda para volver a usarlos (ver model/myeffects.ts). */
import { create } from 'zustand'
import type { Applied } from './model/fx'
import { cleanStack, freeName, parseMine, type MyEffect } from './model/myeffects'

const KEY = 'my-effects'

function saved(): MyEffect[] {
  try {
    return parseMine(JSON.parse(localStorage.getItem(KEY) ?? '[]'))
  } catch {
    return []
  }
}

export const useMyEffects = create<{ list: MyEffect[] }>()(() => ({ list: saved() }))

function keep(list: MyEffect[]): boolean {
  try {
    if (list.length) localStorage.setItem(KEY, JSON.stringify(list))
    else localStorage.removeItem(KEY)
  } catch {
    return false
  }
  useMyEffects.setState({ list })
  return true
}

/** Guarda estos efectos como uno solo; devuelve su nombre, o null si no hay sitio. */
export function saveEffect(effects: Applied[]): string | null {
  const { list } = useMyEffects.getState()
  const name = freeName(list)
  return keep([...list, { name, effects: cleanStack(effects) }]) ? name : null
}

export const renameEffect = (name: string, next: string) => {
  const clean = next.trim()
  const { list } = useMyEffects.getState()
  if (clean && !list.some((e) => e.name === clean)) keep(list.map((e) => (e.name === name ? { ...e, name: clean } : e)))
}

export const removeEffect = (name: string) => keep(useMyEffects.getState().list.filter((e) => e.name !== name))
