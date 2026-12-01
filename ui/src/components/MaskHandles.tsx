import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { commands } from '../commands'
import { maskAt } from '../model/mask'
import { beginChange, currentComposition, player, useStore } from '../store'

type Point = [number, number]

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

const turned = ([x, y]: Point, degrees: number): Point => {
  const a = (degrees * Math.PI) / 180
  return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]
}

/** Cuánto le falta a `p` para tocar el lado de `a` a `b`. */
function gap(p: Point, a: Point, b: Point): number {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)))
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy)
}

/** Los puntos de la máscara libre, para moverlos, añadirlos y quitarlos sobre el video. */
export function MaskHandles() {
  const editing = useStore((s) => (s.maskEdit && s.selection.includes(s.maskEdit.id) ? s.maskEdit : null))
  const clip = useStore((s) => (editing ? (s.clips.find((c) => c.id === editing.id) ?? s.items.find((c) => c.id === editing.id)) : undefined))
  const [, redraw] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const drag = useRef<(() => void) | null>(null)
  const mask = editing ? maskAt(clip?.mask, editing.index) : undefined
  const active = Boolean(clip && mask?.shape === 'free')

  useEffect(() => {
    if (!active) return
    const update = () => redraw((n) => n + 1)
    update()
    const stop = player.subscribe(update)
    window.addEventListener('resize', update)
    return () => {
      stop()
      window.removeEventListener('resize', update)
    }
  }, [active])

  if (!editing || !clip || !mask || mask.shape !== 'free') return null
  const geometry = placed(clip.id)
  const stage = box.current?.parentElement
  const canvas = stage?.querySelector('canvas')
  const points = mask.points ?? []

  /** De un punto de la máscara a la pantalla, y al revés. */
  const frame = () => {
    if (!geometry || !stage || !canvas) return null
    const outer = stage.getBoundingClientRect()
    const inner = canvas.getBoundingClientRect()
    const [W, H] = [geometry.width * inner.width, geometry.height * inner.height]
    const [w, h] = [mask.width * W, mask.height * H]
    const [cx, cy] = [inner.left - outer.left + geometry.x * inner.width, inner.top - outer.top + geometry.y * inner.height]
    return {
      show: ([u, v]: Point): Point => {
        const [mx, my] = turned([u * w, v * h], mask.turn)
        const [x, y] = turned([(mask.x - 0.5) * W + mx, (mask.y - 0.5) * H + my], geometry.rotate)
        return [cx + x, cy + y]
      },
      read: (clientX: number, clientY: number): Point => {
        const [x, y] = turned([clientX - outer.left - cx, clientY - outer.top - cy], -geometry.rotate)
        const [u, v] = turned([x - (mask.x - 0.5) * W, y - (mask.y - 0.5) * H], -mask.turn)
        const round = (n: number) => Math.round(n * 1000) / 1000
        return [round(u / w), round(v / h)]
      },
    }
  }
  const space = frame()
  const shown = space ? points.map(space.show) : []
  const put = (next: Point[]) => commands.setMask(clip.id, { points: next }, editing.index)
  const once = (next: Point[]) => {
    const finish = beginChange()
    put(next)
    finish()
  }

  /** Un clic en un hueco mete un punto en el lado que tenga más cerca. */
  const add = (e: PointerEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget || !space || !stage) return
    const outer = stage.getBoundingClientRect()
    const at: Point = [e.clientX - outer.left, e.clientY - outer.top]
    let best = 0
    for (let i = 1; i < shown.length; i++) if (gap(at, shown[i], shown[(i + 1) % shown.length]) < gap(at, shown[best], shown[(best + 1) % shown.length])) best = i
    once([...points.slice(0, best + 1), space.read(e.clientX, e.clientY), ...points.slice(best + 1)])
  }

  const events = (i: number) => ({
    onPointerDown(e: PointerEvent<HTMLButtonElement>) {
      e.preventDefault()
      e.stopPropagation()
      e.currentTarget.setPointerCapture(e.pointerId)
      drag.current = beginChange()
    },
    onPointerMove(e: PointerEvent<HTMLButtonElement>) {
      if (!drag.current || !space) return
      const next = space.read(e.clientX, e.clientY)
      put(points.map((p, k) => (k === i ? next : p)))
    },
    onPointerUp() {
      drag.current?.()
      drag.current = null
    },
    onDoubleClick() {
      if (points.length > 3) once(points.filter((_, k) => k !== i))
    },
    onKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
      if ((e.key === 'Delete' || e.key === 'Backspace') && points.length > 3) {
        e.preventDefault()
        e.stopPropagation()
        return once(points.filter((_, k) => k !== i))
      }
      const step = e.shiftKey ? 10 : 2
      const by = ({ ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] } as Record<string, Point>)[e.key]
      if (!by || !space || !stage) return
      e.preventDefault()
      e.stopPropagation()
      const outer = stage.getBoundingClientRect()
      const next = space.read(outer.left + shown[i][0] + by[0], outer.top + shown[i][1] + by[1])
      once(points.map((p, k) => (k === i ? next : p)))
    },
  })

  return (
    <div ref={box} className="corner-handles mask-handles" onPointerDown={add}>
      <svg aria-hidden>
        <polygon points={shown.map((p) => p.join(',')).join(' ')} />
      </svg>
      {shown.map(([x, y], i) => (
        <button key={i} style={{ left: x, top: y }} aria-label={`Punto ${i + 1} de la máscara`} title="Arrastrar; doble clic lo quita" {...events(i)} />
      ))}
    </div>
  )
}
