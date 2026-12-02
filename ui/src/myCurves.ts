/** Curvas de velocidad que cada uno guarda para volver a usarlas. */
import { create } from 'zustand'
import { tidyCurve, type Curve } from './model/ramp'

export interface MyCurve {
  name: string
  points: Curve
}

function saved(): MyCurve[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem('my-curves') ?? '[]')
    return Array.isArray(list)
      ? list.filter((c) => typeof c?.name === 'string' && Array.isArray(c.points)).map((c) => ({ name: c.name, points: tidyCurve(c.points) }))
      : []
  } catch {
    return []
  }
}

export const useMyCurves = create<{ list: MyCurve[] }>()(() => ({ list: saved() }))

function keep(list: MyCurve[]): void {
  if (list.length) localStorage.setItem('my-curves', JSON.stringify(list))
  else localStorage.removeItem('my-curves')
  useMyCurves.setState({ list })
}

export function saveCurve(points: Curve): void {
  const { list } = useMyCurves.getState()
  let n = list.length + 1
  while (list.some((c) => c.name === `Mi curva ${n}`)) n++
  keep([...list, { name: `Mi curva ${n}`, points }])
}

export const removeCurve = (name: string) => keep(useMyCurves.getState().list.filter((c) => c.name !== name))
