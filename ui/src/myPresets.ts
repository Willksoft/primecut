/** Ajustes de un clip guardados para aplicarlos a otros. */
import { create } from 'zustand'
import { type Clip } from './model/timeline'

/** Lo que viaja en un preajuste: el aspecto, nunca los tiempos ni el archivo. */
export type Look = Pick<Clip, 'look' | 'blend' | 'opacity' | 'color' | 'filter' | 'effects'>

export interface Preset {
  name: string
  values: Look
}

function saved(): Preset[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem('my-presets') ?? '[]')
    return Array.isArray(list) ? list.filter((p) => typeof p?.name === 'string' && p.values) : []
  } catch {
    return []
  }
}

export const usePresets = create<{ list: Preset[] }>()(() => ({ list: saved() }))

function keep(list: Preset[]): void {
  if (list.length) localStorage.setItem('my-presets', JSON.stringify(list))
  else localStorage.removeItem('my-presets')
  usePresets.setState({ list })
}

export const lookOf = ({ look, blend, opacity, color, filter, effects }: Clip): Look => ({ look, blend, opacity, color, filter, effects })

export function savePreset(clip: Clip): string {
  const { list } = usePresets.getState()
  let n = list.length + 1
  while (list.some((p) => p.name === `Preajuste ${n}`)) n++
  const name = `Preajuste ${n}`
  keep([...list, { name, values: lookOf(clip) }])
  return name
}

export const removePreset = (name: string) => keep(usePresets.getState().list.filter((p) => p.name !== name))
