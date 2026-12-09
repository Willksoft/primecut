import { useSyncExternalStore } from 'react'

/**
 * ¿Hay isla a la vista en la cabecera? Mientras la hay, los avisos «en marcha» y el avance de exportar salen en ella;
 * si no cabe (ventana estrecha, teléfono) o no se ve (pantalla de inicio), los enseña el Toaster como siempre.
 */
let room = false
const listeners = new Set<() => void>()

export function setIslandRoom(value: boolean): void {
  if (value === room) return
  room = value
  for (const listener of listeners) listener()
}

export function useIslandRoom(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => room,
  )
}

/**
 * ¿Se está tragando la isla los iconos de la barra? Es verdad mientras la isla se ve (hay algo en marcha): la cabecera
 * los esconde con un movimiento hacia el centro y, cuando la isla se retira, los suelta con un rebote.
 */
let shown = false
const shownListeners = new Set<() => void>()

export function setIslandShown(value: boolean): void {
  if (value === shown) return
  shown = value
  for (const listener of shownListeners) listener()
}

export function useIslandShown(): boolean {
  return useSyncExternalStore(
    (listener) => {
      shownListeners.add(listener)
      return () => shownListeners.delete(listener)
    },
    () => shown,
  )
}
