/** Tamaños de los paneles elegidos por el usuario (null = el automático). */
import { phone } from './demo.ts'
import { create } from 'zustand'

export type Panel = 'library' | 'inspector' | 'timeline' | 'viewer'

const saved = (panel: Panel) => {
  const value = Number(localStorage.getItem(`panel-${panel}`))
  return value > 0 ? value : null
}

export const useLayout = create<Record<Panel, number | null>>()(() => ({
  library: saved('library'),
  inspector: saved('inspector'),
  timeline: saved('timeline'),
  viewer: saved('viewer'),
}))

/** Mínimo y máximo, según la ventana: ningún panel puede tapar al resto. */
export function panelLimits(panel: Panel): [number, number] {
  if (panel === 'timeline') return [110, Math.round(window.innerHeight * 0.68)]
  if (panel === 'viewer') return [240, Math.round(window.innerWidth * 0.55)]
  return [panel === 'library' ? 170 : 180, Math.round(window.innerWidth * (panel === 'library' ? 0.48 : 0.32))]
}

export function setPanel(panel: Panel, size: number | null): void {
  const [minimum, maximum] = panelLimits(panel)
  const next = size === null ? null : Math.round(Math.max(minimum, Math.min(maximum, size)))
  if (next === null) localStorage.removeItem(`panel-${panel}`)
  else localStorage.setItem(`panel-${panel}`, String(next))
  useLayout.setState({ [panel]: next })
}

/** El panel de la izquierda se puede cerrar con su aspa; pulsar un módulo lo vuelve a abrir. */
// En un teléfono la biblioteca es una hoja que tapa el timeline: empieza cerrada.
export const useLibraryPanel = create<{ closed: boolean }>()(() => ({ closed: phone || localStorage.getItem('library-closed') === '1' }))

export function showLibrary(shown: boolean): void {
  if (shown) localStorage.removeItem('library-closed')
  else localStorage.setItem('library-closed', '1')
  useLibraryPanel.setState({ closed: !shown })
}
