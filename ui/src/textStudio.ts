/**
 * El editor de texto sencillo («Editor») y el de siempre («Avanzado», con los fotogramas clave y todas las
 * propiedades) conviven: esto guarda cuál se ve y en qué pestaña del editor se estaba.
 */
import { create } from 'zustand'

export type EditorMode = 'studio' | 'advanced'
export type StudioTab = 'motion' | 'type' | 'look'
export type MotionMode = 'in' | 'out' | 'loop' | 'emphasis'

const KEY = 'text-editor'

interface Saved {
  mode: EditorMode
  tab: StudioTab
}

function saved(): Saved {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    return {
      mode: data.mode === 'advanced' ? 'advanced' : 'studio',
      tab: data.tab === 'type' || data.tab === 'look' ? data.tab : 'motion',
    }
  } catch {
    return { mode: 'studio', tab: 'motion' }
  }
}

interface State extends Saved {
  /** Qué se anima en la pestaña «Animación»: la entrada, la salida, el bucle o el énfasis. */
  motion: MotionMode
  setMode: (mode: EditorMode) => void
  setTab: (tab: StudioTab) => void
  setMotion: (motion: MotionMode) => void
}

export const useEditor = create<State>()((set, get) => ({
  ...saved(),
  motion: 'in',
  setMode: (mode) => {
    set({ mode })
    localStorage.setItem(KEY, JSON.stringify({ mode, tab: get().tab }))
  },
  setTab: (tab) => {
    set({ tab })
    localStorage.setItem(KEY, JSON.stringify({ mode: get().mode, tab }))
  },
  setMotion: (motion) => set({ motion }),
}))
