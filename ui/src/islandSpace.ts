import { useEffect, useState, useSyncExternalStore } from 'react'

/**
 * ¿Puede enseñar la isla la cabecera? Si no (ventana estrecha, teléfono, inicio, agente, un diálogo encima), la enseña
 * la que flota por encima de todo.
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

/**
 * El diálogo modal (o lo que esté a pantalla completa) que tapa la ventana, si lo hay. Abrirse y cerrarse no avisa a
 * nadie, así que se mira de vez en cuando, y solo mientras la isla tiene algo que enseñar (`watching`).
 */
export function useOpenDialog(watching: boolean): Element | null {
  const [open, setOpen] = useState<Element | null>(null)
  useEffect(() => {
    if (!watching) return
    const look = () => setOpen(covering())
    look()
    const timer = setInterval(look, 250)
    return () => clearInterval(timer)
  }, [watching])
  return watching ? open : null
}

/** El que tiene el foco es el de encima; si ninguno lo tiene, el último. */
function covering(): Element | null {
  const dialogs = [...document.querySelectorAll('dialog[open]')]
  const focused = document.activeElement?.closest('dialog[open]') ?? null
  return focused ?? dialogs.at(-1) ?? document.fullscreenElement ?? null
}
