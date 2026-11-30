import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { commands } from '../commands'
import { FLAT } from '../model/mask'
import { beginChange, currentComposition, player, useStore } from '../store'

const NAMES = ['arriba izquierda', 'arriba derecha', 'abajo derecha', 'abajo izquierda']
const BASE = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
]

/** Dónde va la capa del clip en el instante que se ve, como fracciones del cuadro. */
function placed(clipId: number) {
  const time = player.time
  const layer = currentComposition()
    .tracks.flat()
    .filter((l) => l.clipId === clipId && l.at <= time + 0.002)
    .sort((a, b) => b.at - a.at)[0]
  if (!layer) return null
  return layer.keyed ? layer.keyed(time - layer.at).geometry : layer.geometry
}

/** Los cuatro puntos para arrastrar las esquinas del clip sobre el video. */
export function CornerHandles() {
  const clip = useStore((s) => {
    const id = s.cornerEdit
    if (id === null || !s.selection.includes(id)) return undefined
    return s.clips.find((c) => c.id === id) ?? s.items.find((c) => c.id === id)
  })
  const [, redraw] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; y: number; finish: () => void } | null>(null)

  useEffect(() => {
    if (!clip) return
    const update = () => redraw((n) => n + 1)
    update()
    const stop = player.subscribe(update)
    window.addEventListener('resize', update)
    return () => {
      stop()
      window.removeEventListener('resize', update)
    }
  }, [clip])

  if (!clip) return null
  const geometry = placed(clip.id)
  const stage = box.current?.parentElement
  const canvas = stage?.querySelector('canvas')
  const corners = clip.corners ?? FLAT
  const points: [number, number][] = []
  if (geometry && stage && canvas) {
    const outer = stage.getBoundingClientRect()
    const inner = canvas.getBoundingClientRect()
    const angle = (geometry.rotate * Math.PI) / 180
    BASE.forEach(([u, v], i) => {
      const x = (u - 0.5 + corners[i * 2]) * geometry.width * inner.width
      const y = (v - 0.5 + corners[i * 2 + 1]) * geometry.height * inner.height
      points.push([
        inner.left - outer.left + geometry.x * inner.width + x * Math.cos(angle) - y * Math.sin(angle),
        inner.top - outer.top + geometry.y * inner.height + x * Math.sin(angle) + y * Math.cos(angle),
      ])
    })
  }

  /** Un desplazamiento en pantalla, llevado a fracciones de la capa. */
  const nudge = (corner: number, dx: number, dy: number) => {
    const inner = canvas?.getBoundingClientRect()
    if (!geometry || !inner) return
    const angle = (-geometry.rotate * Math.PI) / 180
    const x = (dx * Math.cos(angle) - dy * Math.sin(angle)) / (geometry.width * inner.width)
    const y = (dx * Math.sin(angle) + dy * Math.cos(angle)) / (geometry.height * inner.height)
    const state = useStore.getState()
    const now = [...state.clips, ...state.items].find((c) => c.id === clip.id)?.corners ?? FLAT
    commands.setCorners(
      clip.id,
      now.map((c, k) => (k === corner * 2 ? c + x : k === corner * 2 + 1 ? c + y : c)),
    )
  }

  const events = (corner: number) => ({
    onPointerDown(e: PointerEvent<HTMLButtonElement>) {
      e.preventDefault()
      e.currentTarget.setPointerCapture(e.pointerId)
      drag.current = { x: e.clientX, y: e.clientY, finish: beginChange() }
    },
    onPointerMove(e: PointerEvent<HTMLButtonElement>) {
      const current = drag.current
      if (!current) return
      nudge(corner, e.clientX - current.x, e.clientY - current.y)
      current.x = e.clientX
      current.y = e.clientY
    },
    onPointerUp() {
      drag.current?.finish()
      drag.current = null
    },
    onKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
      const step = e.shiftKey ? 10 : 2
      const by = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key]
      if (!by) return
      e.preventDefault()
      e.stopPropagation()
      const finish = beginChange()
      nudge(corner, by[0], by[1])
      finish()
    },
  })

  return (
    <div ref={box} className="corner-handles">
      {points.map(([x, y], corner) => (
        <button key={corner} style={{ left: x, top: y }} aria-label={`Esquina de ${NAMES[corner]}`} title={`Esquina de ${NAMES[corner]}`} {...events(corner)} />
      ))}
    </div>
  )
}
