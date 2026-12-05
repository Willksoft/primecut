/**
 * El visor es la vista previa de los textos: aquí se reproduce el trozo que se está tocando y el cursor vuelve a un
 * instante en el que el texto se lee. Con el bucle encendido, el trozo se repite hasta que se pause. Si la persona
 * pausa, mueve el cursor o reproduce por su cuenta mientras tanto, se le deja donde lo puso.
 */
import { useEffect, useRef } from 'react'
import { create } from 'zustand'
import { animationTime, emphasisWindow, motionOf } from './model/anim'
import { length, type Clip } from './model/timeline'
import { player, useStore } from './store'

export type TextPart = 'in' | 'out' | 'loop' | 'emphasis' | 'all'

/** El botón de bucle que va junto a «Reproducir» en el panel del texto. */
export const useTextLoop = create<{ on: boolean }>()(() => ({ on: false }))

/** Un instante en el que el texto ya entró y todavía no sale. Si `now` ya es uno de ellos, se queda en él. */
export function restOf(clip: Clip, at: number, now: number): number {
  const title = clip.title!
  const total = length(clip)
  const moves = (when: 'in' | 'out') => Boolean(motionOf(when === 'in' ? title.animIn : title.animOut) || title.animators?.some((a) => a.when === when))
  const span = animationTime(title, total)
  const from = moves('in') ? span : 0
  const to = total - (moves('out') ? span : 0)
  const inside = now - at
  if (inside >= from && inside <= to && inside < total - 0.01) return now
  return at + Math.max(0, Math.min(total - 0.05, (from + to) / 2))
}

/** El trozo del texto, en segundos desde que empieza, donde se ve esa parte de su animación. */
export function partRange(clip: Clip, part: TextPart): [number, number] {
  const title = clip.title!
  const total = length(clip)
  const span = animationTime(title, total)
  const stress = part === 'emphasis' ? emphasisWindow(title, total) : undefined
  const [from, to] =
    part === 'in'
      ? [0, span + 0.6]
      : part === 'out'
        ? [total - span - 0.5, total]
        : part === 'loop'
          ? [0, 2.5]
          : stress
            ? [stress[0] - 0.3, stress[1] + 0.4]
            : [0, total]
  return [Math.max(0, from), Math.min(total, to)]
}

/** Lo que se está enseñando ahora: cómo soltarlo y dónde estaba el cursor antes de empezar. */
let stop: (() => void) | null = null
let home: number | null = null

function release(): void {
  stop?.()
  stop = null
}

/**
 * Reproduce de `from` a `to` (segundos del video); al llegar, repite si `again` lo dice y, si no, para y deja el
 * cursor donde diga `after`.
 */
function playRange(from: number, to: number, after: (before: number) => number, again: () => boolean): void {
  release()
  // Si ya se estaba enseñando algo, se vuelve a donde estaba el cursor antes de aquello.
  const before = home ?? player.time
  home = before
  player.pause()
  player.seek(Math.max(0, from))
  let off: (() => void) | null = null
  let dropped = false
  stop = () => {
    dropped = true
    off?.()
  }
  void player.play().then(() => {
    if (dropped) return
    if (!player.playing) {
      home = null
      return
    }
    off = player.subscribe(() => {
      const reached = player.time >= Math.min(to, player.duration) - 0.02
      if (player.playing && !reached) return
      release()
      // Lo paró o lo movió la persona: se queda donde lo dejó.
      if (!reached) {
        home = null
        return
      }
      if (again()) return playRange(from, to, after, again)
      home = null
      player.pause()
      player.seek(after(before))
    })
  })
}

/** Enseña en el visor una parte de la animación del texto y vuelve a donde se lee. */
export function showPart(clip: Clip, at: number, part: TextPart): void {
  const [from, to] = partRange(clip, part)
  // El bucle es de los textos; si se deja de tener elegido el que se estaba repitiendo, termina la vuelta y se para.
  const text = !clip.title!.shape && !clip.title!.graphic
  const chosen = () => useStore.getState().selection.includes(clip.id)
  const held = chosen()
  playRange(
    at + from,
    at + to,
    (before) => restOf(clip, at, before),
    () => text && useTextLoop.getState().on && (!held || chosen()),
  )
}

/** Enciende o apaga el bucle. Al encenderlo se empieza a ver; al apagarlo, la vuelta en marcha termina y se para. */
export function toggleTextLoop(clip: Clip, at: number): void {
  const on = !useTextLoop.getState().on
  useTextLoop.setState({ on })
  if (on && !player.playing) showPart(clip, at, 'all')
}

/**
 * Al tocar un ajuste de la animación (duración, intensidad, curva, énfasis…), se enseña en el visor cuando se deja de
 * mover. Elegir la animación ya la enseña (ver `setAnimation`).
 */
export function useShowChanges(clip: Clip, at: number, part: TextPart): void {
  const title = clip.title!
  const key = JSON.stringify([title.animTime, title.animTune, title.animEmphasis, title.emphasisAt, title.emphasisTime, title.anchor])
  const seen = useRef({ id: clip.id, key })
  const latest = useRef({ clip, at, part })
  latest.current = { clip, at, part }
  useEffect(() => {
    // Otro texto elegido no es un cambio.
    if (seen.current.id !== clip.id) seen.current = { id: clip.id, key }
    if (seen.current.key === key) return
    const timer = window.setTimeout(() => {
      seen.current = { id: clip.id, key }
      const now = latest.current
      showPart(now.clip, now.at, now.part)
    }, 450)
    return () => window.clearTimeout(timer)
  }, [clip.id, key])
}
