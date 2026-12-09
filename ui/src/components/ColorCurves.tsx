import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import type { Color } from '../model/color'
import { CHANNEL_NAMES, curveOf, isStraight, MOST_POINTS, straight, tidyCurves, tidyPoints, type Channel, type Point } from '../model/tonecurve'
import { ResetButton } from './ResetButton'

const SIZE = 200
const TINT: Record<Channel, string> = { master: '#e8e8ea', red: '#ff6b6b', green: '#4ade80', blue: '#60a5fa' }

/**
 * Curvas de color: se arrastra un punto, un clic en el hueco añade otro y el doble clic (o Supr) lo quita.
 * Abajo a la izquierda es lo oscuro; arriba a la derecha, lo claro.
 */
export function ColorCurves({
  color,
  onStart,
  onChange,
  onEnd,
}: {
  color: Color | undefined
  /** Para que todo un arrastre sea un solo paso de deshacer. */
  onStart: () => void
  onChange: (change: Partial<Color>) => void
  onEnd: () => void
}) {
  const [channel, setChannel] = useState<Channel>('master')
  const [chosen, setChosen] = useState<number | null>(null)
  const dragging = useRef<number | null>(null)
  // Una curva recta no se guarda en el clip, pero sus puntos tienen que seguir aquí para poder arrastrarlos.
  const [draft, setDraft] = useState<{ channel: Channel; points: Point[] } | null>(null)
  const points = color?.curves?.[channel] ?? (draft?.channel === channel && isStraight(draft.points) ? draft.points : straight())
  // Lo último puesto, sin esperar al siguiente pintado.
  const live = useRef(points)
  live.current = points

  const put = (next: Point[]) => {
    live.current = next
    setDraft({ channel, points: next })
    onChange({ curves: tidyCurves({ ...color?.curves, [channel]: next }) })
  }

  const at = (e: PointerEvent<SVGSVGElement>): Point => {
    const box = e.currentTarget.getBoundingClientRect()
    const clamp = (v: number) => Math.round(Math.max(0, Math.min(1, v)) * 1000) / 1000
    return [clamp((e.clientX - box.left) / box.width), clamp(1 - (e.clientY - box.top) / box.height)]
  }

  /** Mueve un punto sin pasar por encima de sus vecinos. */
  const move = (index: number, [x, y]: Point) => {
    const now = live.current
    const min = index ? now[index - 1][0] + 0.01 : 0
    const max = index < now.length - 1 ? now[index + 1][0] - 0.01 : 1
    put(now.map((p, i) => (i === index ? [Math.max(min, Math.min(max, x)), y] : p)))
  }

  const remove = (index: number) => {
    if (points.length <= 2) return
    onStart()
    put(points.filter((_, i) => i !== index))
    onEnd()
    setChosen(null)
  }

  const shown = curveOf(tidyPoints(points))
  const line = Array.from({ length: 65 }, (_, i) => `${(i / 64) * SIZE},${SIZE - shown(i / 64) * SIZE}`).join(' ')

  const key = (e: KeyboardEvent<SVGCircleElement>, index: number) => {
    const step: Record<string, Point> = { ArrowLeft: [-0.01, 0], ArrowRight: [0.01, 0], ArrowUp: [0, 0.01], ArrowDown: [0, -0.01] }
    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault()
      e.stopPropagation()
      return remove(index)
    }
    const by = step[e.key]
    if (!by) return
    e.preventDefault()
    e.stopPropagation()
    onStart()
    move(index, [points[index][0] + by[0], Math.max(0, Math.min(1, points[index][1] + by[1]))])
    onEnd()
  }

  return (
    <div className="section-body color-curves">
      <div className="curve-channels" role="radiogroup" aria-label="Canal de la curva">
        {CHANNEL_NAMES.map(([id, name]) => (
          <button
            key={id}
            role="radio"
            aria-checked={channel === id}
            data-used={color?.curves?.[id] ? true : undefined}
            onClick={() => {
              setChannel(id)
              setChosen(null)
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        aria-label={`Curva de ${CHANNEL_NAMES.find(([id]) => id === channel)![1].toLowerCase()}`}
        onPointerDown={(e) => {
          if (e.button !== 0) return
          const p = at(e)
          let index = points.findIndex(([x, y]) => Math.hypot(x - p[0], y - p[1]) < 0.06)
          onStart()
          if (index < 0) {
            if (points.length >= MOST_POINTS) return onEnd()
            const next = [...points, p].sort((a, b) => a[0] - b[0])
            index = next.indexOf(p)
            put(next)
          }
          dragging.current = index
          setChosen(index)
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => dragging.current !== null && move(dragging.current, at(e))}
        onPointerUp={() => {
          if (dragging.current !== null) onEnd()
          dragging.current = null
        }}
        onDoubleClick={() => chosen !== null && remove(chosen)}
      >
        {[0.25, 0.5, 0.75].map((v) => (
          <g key={v} className="curve-grid">
            <line x1={v * SIZE} y1={0} x2={v * SIZE} y2={SIZE} />
            <line x1={0} y1={v * SIZE} x2={SIZE} y2={v * SIZE} />
          </g>
        ))}
        <line className="curve-diagonal" x1={0} y1={SIZE} x2={SIZE} y2={0} />
        <polyline points={line} style={{ stroke: TINT[channel] }} />
        {points.map(([x, y], i) => (
          <circle
            key={i}
            cx={x * SIZE}
            cy={SIZE - y * SIZE}
            r={chosen === i ? 6 : 5}
            style={{ stroke: TINT[channel] }}
            tabIndex={0}
            role="slider"
            aria-label={`Punto ${i + 1}`}
            aria-valuenow={Math.round(y * 100)}
            aria-valuetext={`entrada ${Math.round(x * 100)}, salida ${Math.round(y * 100)}`}
            onFocus={() => setChosen(i)}
            onKeyDown={(e) => key(e, i)}
          />
        ))}
      </svg>
      <ResetButton
        label="Restablecer curvas"
        disabled={!color?.curves}
        onClick={() => {
          onStart()
          onChange({ curves: undefined })
          onEnd()
          setChosen(null)
        }}
      />
    </div>
  )
}
