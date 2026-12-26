import { useEffect, useState, useSyncExternalStore } from 'react'
import type { Gesto } from './model/mascotas.ts'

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
 * El personaje vive en el botón «Agente». Mientras está en la isla (o de camino) no está en el botón: ahí queda solo el
 * texto. Con `espera` sigue en el botón aunque la isla ya enseñe la tarea: aún se está eligiendo dónde guardar.
 */
let enIsla = 0
let espera = false
const fueraListeners = new Set<() => void>()
const avisarFuera = () => {
  for (const listener of fueraListeners) listener()
}
const oirFuera = (listener: () => void) => {
  fueraListeners.add(listener)
  return () => fueraListeners.delete(listener)
}

/** Lo llama quien lo enseña en la isla, mientras lo enseña. */
export function sacarDelBoton(): () => void {
  enIsla++
  avisarFuera()
  return () => {
    enIsla--
    avisarFuera()
  }
}

export function esperarAlSalto(value: boolean): void {
  if (value === espera) return
  espera = value
  avisarFuera()
}

export const usePersonajeFuera = (): boolean => useSyncExternalStore(oirFuera, () => enIsla > 0)
export const useEsperaAlSalto = (): boolean => useSyncExternalStore(oirFuera, () => espera)

/** Cuántas veces se ha pedido que el personaje salte a la isla (components/SaltoALaIsla.tsx). */
let saltos = 0
const saltoListeners = new Set<() => void>()

/** Empieza algo que se quiere enseñar (una exportación): el personaje sale en grande y se mete en la isla. */
export function saltarALaIsla(): void {
  esperarAlSalto(false)
  saltos++
  for (const listener of saltoListeners) listener()
}

export function useSaltoALaIsla(): number {
  return useSyncExternalStore(
    (listener) => {
      saltoListeners.add(listener)
      return () => saltoListeners.delete(listener)
    },
    () => saltos,
  )
}

/** La cara que se le pide al personaje de la isla; con otro `n` la repite. */
let cara: { gesto: Gesto; n: number } | undefined
const caraListeners = new Set<() => void>()
let relojes: number[] = []

/** Una cara detrás de otra: lo que le dura el susto al volver de su paseo (components/Paseo.tsx). */
export function carasEnLaIsla(gestos: readonly Gesto[]): void {
  relojes.forEach(clearTimeout)
  relojes = gestos.map((gesto, i) =>
    window.setTimeout(() => {
      cara = { gesto, n: (cara?.n ?? 0) + 1 }
      for (const listener of caraListeners) listener()
    }, i * 1700),
  )
}

export function useCaraEnLaIsla(): { gesto: Gesto; n: number } | undefined {
  return useSyncExternalStore(
    (listener) => {
      caraListeners.add(listener)
      return () => caraListeners.delete(listener)
    },
    () => cara,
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
