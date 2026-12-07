/**
 * El editor de texto sencillo («Editor») y el de siempre («Avanzado», con los fotogramas clave y todas las
 * propiedades) conviven: esto guarda cuál se ve.
 */
import { create } from 'zustand'

export type EditorMode = 'studio' | 'advanced'
export type MotionMode = 'in' | 'out' | 'loop' | 'emphasis'

const KEY = 'text-editor'

interface Saved {
  mode: EditorMode
}

function saved(): Saved {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    return { mode: data.mode === 'advanced' ? 'advanced' : 'studio' }
  } catch {
    // Si lo guardado está roto se empieza por el editor sencillo.
    return { mode: 'studio' }
  }
}

interface State extends Saved {
  /** Qué se anima en la pestaña «Animación»: la entrada, la salida, el bucle o el énfasis. */
  motion: MotionMode
  setMode: (mode: EditorMode) => void
  setMotion: (motion: MotionMode) => void
}

export const useEditor = create<State>()((set) => ({
  ...saved(),
  motion: 'in',
  setMode: (mode) => {
    set({ mode })
    localStorage.setItem(KEY, JSON.stringify({ mode }))
  },
  setMotion: (motion) => set({ motion }),
}))
