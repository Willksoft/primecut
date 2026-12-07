/** Los puntos de una pieza propia, para arrastrarlos sobre el visor sin tocar el código. */
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { commands } from '../commands'
import { titleAt } from '../model/fxanim'
import { contextoDeCapa, declaracionesDePieza, EJEMPLO_PIEZA, PIEZA_PROPIA, type AjusteDeclarado } from '../model/ownpiece'
import { arrastreEnPieza, puntoEnVisor, type Colocacion } from '../model/ownpiece-place'
import { poseAt, type Posing } from '../model/poses'
import type { Graphic } from '../model/graphics'
import { beginChange, currentComposition, player, useStore } from '../store'

type Punto = { x: number; y: number }

const dentro = (v: number) => Math.max(0, Math.min(1, v))

function puntoDe(graphic: Graphic | undefined, ajuste: AjusteDeclarado): Punto {
  const guardado = graphic?.ajustes?.[ajuste.nombre]
  if (typeof guardado === 'object' && guardado !== null && Number.isFinite(guardado.x) && Number.isFinite(guardado.y))
    return { x: dentro(guardado.x), y: dentro(guardado.y) }
  return typeof ajuste.valor === 'object' && !Array.isArray(ajuste.valor) ? ajuste.valor : { x: 0.5, y: 0.5 }
}

/** Cómo está puesta la pieza en el instante que se ve; null si ahí no se ve. */
function colocada(clipId: number, ancho: number, alto: number): Colocacion | null {
  const time = player.time
  const layer = currentComposition()
    .tracks.flat()
    .filter((l) => l.clipId === clipId && l.at <= time + 0.002 && time < l.at + (l.to - l.from) / (l.speed ?? 1) + 0.002)
    .sort((a, b) => b.at - a.at)[0]
  if (!layer?.title?.graphic) return null
  const offset = Math.max(0, time - layer.at)
  const inside = (layer.titleAt ?? 0) + offset
  const title = titleAt(layer.title, inside + (layer.title.fxShift ?? 0))
  const graphic = title.graphic!
  return {
    x: title.x,
    y: title.y,
    escala: typeof graphic.size === 'number' && Number.isFinite(graphic.size) ? graphic.size : 1,
    pose: poseAt(graphic as Posing, inside, layer.titleLength ?? 0),
    geometry: layer.keyed ? layer.keyed(offset).geometry : layer.geometry,
    ancho,
    alto,
  }
}

export function OwnAdjustHandles() {
  const item = useStore((s) => {
    if (s.selection.length !== 1) return undefined
    const found = s.items.find((i) => i.id === s.selection[0] && i.title?.graphic) ?? s.clips.find((c) => c.id === s.selection[0] && c.title?.graphic)
    return found?.title?.graphic?.kind === PIEZA_PROPIA ? found : undefined
  })
  const [, redraw] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; y: number; ajuste: AjusteDeclarado; finish: () => void } | null>(null)

  useEffect(() => {
    if (!item) return
    const update = () => redraw((n) => n + 1)
    update()
    const stop = player.subscribe(update)
    window.addEventListener('resize', update)
    return () => {
      stop()
      window.removeEventListener('resize', update)
    }
  }, [item])

  const graphic = item?.title?.graphic
  const codigo = graphic?.code?.trim() ? graphic.code : EJEMPLO_PIEZA
  const declaraciones = useMemo(() => (item?.title ? declaracionesDePieza(codigo, item.title.graphic?.ajustes, contextoDeCapa(item.title)) : []), [item, codigo])

  if (!item?.title || !graphic) return null
  const ajustes = declaraciones.filter((a) => a.tipo === 'punto' && !a.automatico)
  if (!ajustes.length) return null

  const stage = box.current?.parentElement
  const canvas = stage?.querySelector('canvas')
  const outer = stage?.getBoundingClientRect()
  const inner = canvas?.getBoundingClientRect()
  // Mientras se reproduce, o si la capa no está en este instante, no hay tiradores.
  const puesta = inner && !player.playing ? colocada(item.id, inner.width, inner.height) : null
  const puntos = puesta && inner && outer
    ? ajustes.map((ajuste) => {
        const en = puntoEnVisor(puntoDe(graphic, ajuste), puesta)
        return { ajuste, left: inner.left - outer.left + en.x, top: inner.top - outer.top + en.y }
      })
    : []

  const mover = (ajuste: AjusteDeclarado, dx: number, dy: number) => {
    const ahora = useStore.getState()
    const found = [...ahora.items, ...ahora.clips].find((c) => c.id === item.id)
    const now = found?.title?.graphic
    const medidas = canvas?.getBoundingClientRect()
    const donde = medidas ? colocada(item.id, medidas.width, medidas.height) : null
    if (!now || !donde) return
    const p = puntoDe(now, ajuste)
    const paso = arrastreEnPieza(dx, dy, donde)
    const siguiente: Punto = { x: dentro(p.x + paso.x), y: dentro(p.y + paso.y) }
    commands.setTitle(new Set([item.id]), { graphic: { ...now, ajustes: { ...(now.ajustes ?? {}), [ajuste.nombre]: siguiente } } })
  }

  const events = (ajuste: AjusteDeclarado) => ({
    onPointerDown(e: PointerEvent<HTMLButtonElement>) {
      e.preventDefault()
      e.currentTarget.setPointerCapture(e.pointerId)
      drag.current = { x: e.clientX, y: e.clientY, ajuste, finish: beginChange() }
    },
    onPointerMove(e: PointerEvent<HTMLButtonElement>) {
      const current = drag.current
      if (!current) return
      mover(current.ajuste, e.clientX - current.x, e.clientY - current.y)
      current.x = e.clientX
      current.y = e.clientY
    },
    onPointerUp() {
      drag.current?.finish()
      drag.current = null
    },
    onKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
      // Las flechas mueven lo que se ve: un 1 % del cuadro (5 % con Mayús), aunque la capa esté girada.
      const step = e.shiftKey ? 0.05 : 0.01
      const by = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key]
      if (!by || !canvas) return
      e.preventDefault()
      e.stopPropagation()
      const finish = beginChange()
      mover(ajuste, by[0] * canvas.getBoundingClientRect().width, by[1] * canvas.getBoundingClientRect().height)
      finish()
    },
  })

  return (
    <div ref={box} className="own-adjust-handles">
      {puntos.map(({ ajuste, left, top }) => (
        <button key={ajuste.nombre} style={{ left, top }} aria-label={`Punto ${ajuste.nombre}`} title={`${ajuste.nombre} (arrastra para moverlo)`} {...events(ajuste)} />
      ))}
    </div>
  )
}
