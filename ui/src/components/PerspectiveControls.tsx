import { useRef, type PointerEvent, type ReactNode } from 'react'
import { commands } from '../commands'
import { CORNER_REACH, cornersFor, PERSPECTIVE_LOOKS, type Perspective } from '../model/perspective'
import type { Title } from '../model/title'
import { beginChange } from '../store'

type SliderRow = (id: string, label: string, shown: string, min: number, max: number, step: number, value: number, apply: (value: number) => void) => ReactNode

const WIDE = 220
const TALL = 130
/** La pieza sin deformar ocupa este trozo del recuadro, y queda sitio para sacar las esquinas. */
const BOX = { x: 50, y: 30, w: 120, h: 70 }
const HOMES: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]]
const NAMES = ['arriba izquierda', 'arriba derecha', 'abajo derecha', 'abajo izquierda']
const clamp = (v: number) => Math.round(Math.max(-CORNER_REACH, Math.min(CORNER_REACH, v)) * 100) / 100

/** Perspectiva de la pieza: tres mandos y sus cuatro esquinas para arrastrar. */
export function PerspectiveControls({ title, ids, slider }: { title: Title; ids: Set<number>; slider: SliderRow }) {
  const p = title.perspective ?? {}
  const offsets = cornersFor(p)
  const points = HOMES.map(([hx, hy], i): [number, number] => [BOX.x + (hx + offsets[i * 2]) * BOX.w, BOX.y + (hy + offsets[i * 2 + 1]) * BOX.h])
  const drag = useRef<{ corner: number; x: number; y: number; from: number[]; done: () => void } | null>(null)

  const live = (change: Partial<Perspective>) => commands.setTitle(ids, { perspective: { ...p, ...change } })
  const set = (value: Perspective) => {
    const done = beginChange()
    commands.setTitle(ids, { perspective: value })
    done()
  }
  const amount = (key: 'v' | 'h' | 'skew', label: string) =>
    slider(`persp-${key}`, label, `${p[key] ?? 0}`, -100, 100, 1, p[key] ?? 0, (value) => live({ [key]: value }))

  const move = (e: PointerEvent<SVGSVGElement>) => {
    const d = drag.current
    if (!d) return
    const scale = WIDE / e.currentTarget.getBoundingClientRect().width
    const next = [...d.from]
    next[d.corner * 2] = clamp(d.from[d.corner * 2] + ((e.clientX - d.x) * scale) / BOX.w)
    next[d.corner * 2 + 1] = clamp(d.from[d.corner * 2 + 1] + ((e.clientY - d.y) * scale) / BOX.h)
    live({ corners: next })
  }
  const drop = () => {
    drag.current?.done()
    drag.current = null
  }
  const nudge = (corner: number, dx: number, dy: number) => {
    const next = [...(p.corners ?? [0, 0, 0, 0, 0, 0, 0, 0])]
    next[corner * 2] = clamp(next[corner * 2] + dx)
    next[corner * 2 + 1] = clamp(next[corner * 2 + 1] + dy)
    set({ ...p, corners: next })
  }

  return (
    <details className="space-box" open>
      <summary>Perspectiva</summary>
      <div className="chips tight" role="group" aria-label="Perspectivas listas">
        {PERSPECTIVE_LOOKS.map(([name, value]) => (
          <button key={name} className="chip" onClick={() => set(value)}>
            {name}
          </button>
        ))}
      </div>
      {amount('v', 'Vertical')}
      {amount('h', 'Horizontal')}
      {amount('skew', 'Inclinar')}
      <svg className="persp-pad" viewBox={`0 0 ${WIDE} ${TALL}`} onPointerMove={move} onPointerUp={drop} onPointerCancel={drop}>
        <rect x={BOX.x} y={BOX.y} width={BOX.w} height={BOX.h} className="home" />
        <polygon points={points.map((pt) => pt.join(',')).join(' ')} />
        {points.map(([x, y], i) => (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={8}
            tabIndex={0}
            role="button"
            aria-label={`Esquina ${NAMES[i]}: arrástrala o usa las flechas`}
            onPointerDown={(e) => {
              e.currentTarget.ownerSVGElement!.setPointerCapture(e.pointerId)
              drag.current = { corner: i, x: e.clientX, y: e.clientY, from: [...(p.corners ?? [0, 0, 0, 0, 0, 0, 0, 0])], done: beginChange() }
            }}
            onKeyDown={(e) => {
              const step = { ArrowLeft: [-0.02, 0], ArrowRight: [0.02, 0], ArrowUp: [0, -0.02], ArrowDown: [0, 0.02] }[e.key]
              if (!step) return
              e.preventDefault()
              e.stopPropagation()
              nudge(i, step[0], step[1])
            }}
          />
        ))}
      </svg>
      <p className="note">Arrastra las esquinas para ajustar la pieza sobre una pantalla, una pared o un cartel.</p>
    </details>
  )
}
