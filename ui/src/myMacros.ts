/** Los macros guardados en este equipo. Grabarlos y repetirlos está en macros.ts. */
import { create } from 'zustand'
import { tr } from './i18n/lang'
import { parseMacros, type Macro } from './model/macro'
import { READY_MACROS } from './model/macro-ready'
import { notify } from './store'

const KEY = 'my-macros'
/** Con más, la lista deja de ser una lista. */
export const MOST_MACROS = 60

export const useMacros = create<{ list: Macro[]; recording: boolean; steps: number; open: boolean; running: boolean }>()(() => ({ list: parseMacros(localStorage.getItem(KEY)), recording: false, steps: 0, open: false, running: false }))

export function keepMacros(list: Macro[]): boolean {
  try {
    if (list.length) localStorage.setItem(KEY, JSON.stringify(list))
    else localStorage.removeItem(KEY)
  } catch {
    // Sin sitio en el almacén del navegador.
    notify('No queda sitio para guardar más macros. Borra alguno.', { kind: 'error' })
    return false
  }
  useMacros.setState({ list })
  return true
}

/** Los propios y, detrás, los que trae la aplicación. */
export const allMacros = (): Macro[] => [...useMacros.getState().list, ...READY_MACROS]
/** Los que trae la aplicación se dicen en el idioma de la persona; los suyos, como los llamó. */
export const macroName = (macro: Macro): string => (READY_MACROS.includes(macro) ? tr(macro.name) : macro.name)

/** Suma los de un archivo a los que hay. Devuelve cuántos entraron. */
export function addMacros(raw: unknown): number {
  if (!Array.isArray(raw)) return 0
  const { list } = useMacros.getState()
  const more = parseMacros(JSON.stringify(raw)).filter((m) => !list.some((x) => x.id === m.id)).slice(0, MOST_MACROS - list.length)
  return more.length && keepMacros([...list, ...more]) ? more.length : 0
}
