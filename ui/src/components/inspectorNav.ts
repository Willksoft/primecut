/** Moverse por el panel derecho: bajar hasta la tarjeta que se pide, saber en cuál se está y buscar un ajuste. */
import { useEffect, useLayoutEffect, useReducer, useState, type RefObject, type SyntheticEvent } from 'react'
import { useStore } from '../store'
import type { Tab } from './InspectorParts'

/** El último tema atendido: al volver a montarse el panel no se repite lo ya hecho. */
let handled: Tab | null = 'video'
/** Vuelve a mirar qué tarjeta se pide, con el panel ya abierto. */
let look: (() => void) | null = null

/** Pide una tarjeta desde un menú: se abre y se baja hasta ella aunque sea la misma que la última vez. */
export function askCard(inspectorTab: Tab): void {
  handled = null
  useStore.setState({ inspectorTab })
  look?.()
}

/** Cuando se pide un tema desde fuera (un menú, un comando), se abre su primera tarjeta y se baja hasta ella. */
export function useAskedCard(body: RefObject<HTMLElement | null>): void {
  const wanted = useStore((s) => s.inspectorTab)
  const [, again] = useReducer((n: number) => n + 1, 0)
  useEffect(() => {
    look = again
    return () => {
      look = null
    }
  }, [])
  useEffect(() => {
    if (wanted === handled) return
    const host = body.current
    const card = host?.querySelector<HTMLElement>(`.section[data-ask~="${wanted}"]`)
    if (!host || !card) return
    handled = wanted
    card.querySelector<HTMLButtonElement>(':scope > header > .section-title[aria-expanded="false"]')?.click()
    host.scrollTop += card.getBoundingClientRect().top - host.getBoundingClientRect().top - 8
  })
}

/** Tocar una tarjeta dice en qué tema se está (el visor enseña el recorrido solo mientras se anima). */
export function touchedCard(e: SyntheticEvent): void {
  const ask = (e.target as Element).closest('.section[data-ask]')?.getAttribute('data-ask')?.split(' ')[0] as Tab | undefined
  if (!ask || ask === useStore.getState().inspectorTab) return
  handled = ask
  useStore.setState({ inspectorTab: ask })
}

const plain = (text: string) => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')

/** Los nombres que se leen en una tarjeta, sin las opciones de sus listas. */
function words(card: HTMLElement): string {
  const found = [card.dataset.keywords ?? '']
  for (const el of card.querySelectorAll<HTMLElement>('.section-title, label, .label, .studio-label, h3, h4, button, summary, [aria-label]')) {
    found.push(el.getAttribute('aria-label') ?? '', (el.tagName === 'LABEL' ? (el.querySelector('span') ?? el) : el).textContent ?? '')
  }
  return plain(found.join(' '))
}

/** Con algo escrito en el buscador quedan solo las tarjetas que lo mencionan. Dice si no queda ninguna. */
export function useCardSearch(body: RefObject<HTMLElement | null>, query: string): boolean {
  const [none, setNone] = useState(false)
  useLayoutEffect(() => {
    const wanted = plain(query.trim())
    const cards = [...(body.current?.querySelectorAll<HTMLElement>('.section') ?? [])].filter((card) => !card.parentElement?.closest('.section'))
    let found = 0
    for (const card of cards) {
      const match = !wanted || words(card).includes(wanted)
      card.toggleAttribute('data-nomatch', !match)
      if (match) found++
    }
    setNone(Boolean(wanted) && !found)
  })
  return none
}
