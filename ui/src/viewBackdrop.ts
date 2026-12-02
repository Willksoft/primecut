/**
 * Qué se ve detrás de lo montado en el visor: el fondo negro del proyecto o la cuadrícula de
 * transparencia que usa cualquier imagen sin fondo. Solo cambia cómo lo miras: ni el proyecto ni lo
 * que se exporta ni las vistas rápidas. Se recuerda entre sesiones.
 */
import { create } from 'zustand'
import { player } from './store'

export type Backdrop = 'black' | 'grid'

const KEY = 'viewBackdrop'

function saved(): Backdrop {
  try {
    return localStorage.getItem(KEY) === 'grid' ? 'grid' : 'black'
  } catch {
    return 'black'
  }
}

export const useBackdrop = create<{ mode: Backdrop }>()(() => ({ mode: saved() }))

export function setBackdrop(mode: Backdrop): void {
  try {
    localStorage.setItem(KEY, mode)
  } catch {
    // Sin dónde recordarlo, vale solo para esta sesión.
  }
  useBackdrop.setState({ mode })
}

// El reproductor pinta según este modo; las vistas rápidas lo ponen en negro por su cuenta (ver stills.ts).
player.backdrop = useBackdrop.getState().mode
useBackdrop.subscribe(({ mode }) => {
  player.backdrop = mode
})
