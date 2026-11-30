import { useRef, useState, type PointerEvent } from 'react'
import { CURVES, MAX_SPEED, MIN_SPEED, speedAtPosition, tidyCurve, type Curve } from '../model/ramp'
import { useMyCurves, removeCurve, saveCurve } from '../myCurves'

const WIDTH = 240
const HEIGHT = 132
const PAD = 8

const across = (position: number) => PAD + position * (WIDTH - PAD * 2)
/** La velocidad va en escala logarítmica: de 0,1× a 10×, con 1× en el centro. */
const down = (speed: number) => HEIGHT / 2 - (Math.log10(speed) * (HEIGHT / 2 - PAD))
const position = (x: number) => (x - PAD) / (WIDTH - PAD * 2)
const speed = (y: number) => 10 ** ((HEIGHT / 2 - y) / (HEIGHT / 2 - PAD))

const path = (curve: Curve, points = 80) =>
  Array.from({ length: points + 1 }, (_, i) => {
    const p = i / points
    return `${i ? 'L' : 'M'}${across(p).toFixed(1)},${down(speedAtPosition(curve, p)).toFixed(1)}`
  }).join('')

const label = (value: number) => `${Math.round(value * 100) / 100}×`

/**
 * Curva de velocidad: los puntos se arrastran, doble clic en el fondo añade uno y doble
 * clic (o botón derecho) en un punto lo quita.
 */
export function CurveEditor({ curve, onChange }: { curve: Curve | undefined; onChange: (curve: Curve | undefined) => void }) {
  const svg = useRef<SVGSVGElement>(null)
  /** Mientras se arrastra, la curva solo cambia aquí; el timeline, al soltar. */
  const [draft, setDraft] = useState<Curve | null>(null)
  const dragging = useRef(-1)
  const mine = useMyCurves((s) => s.list)
  const shown = draft ?? curve ?? [[0, 1], [1, 1]]

  const where = (e: PointerEvent | React.MouseEvent) => {
    const box = svg.current!.getBoundingClientRect()
    return [((e.clientX - box.left) / box.width) * WIDTH, ((e.clientY - box.top) / box.height) * HEIGHT] as const
  }

  const move = (e: PointerEvent) => {
    const index = dragging.current
    if (index < 0) return
    const [x, y] = where(e)
    const list = draft ?? shown
    const end = index === 0 || index === list.length - 1
    // Los extremos no se mueven de lado, y ningún punto adelanta a sus vecinos.
    const p = end ? list[index][0] : Math.max(list[index - 1][0] + 0.01, Math.min(list[index + 1][0] - 0.01, position(x)))
    const raw = Math.max(MIN_SPEED, Math.min(MAX_SPEED, speed(y)))
    // Cerca de 1× se queda justo en 1×.
    const s = Math.abs(raw - 1) < 0.08 ? 1 : Math.round(raw * 100) / 100
    setDraft(list.map((point, i) => (i === index ? [p, s] : point)))
  }

  const release = () => {
    if (dragging.current < 0) return
    dragging.current = -1
    if (draft) onChange(draft)
    setDraft(null)
  }

  const add = (e: React.MouseEvent) => {
    const [x, y] = where(e)
    onChange(tidyCurve([...shown, [position(x), speed(y)]]))
  }

  const remove = (index: number) => {
    if (index === 0 || index === shown.length - 1) return
    onChange(shown.filter((_, i) => i !== index))
  }

  const presets = [...CURVES, ...mine.map((m) => ({ id: m.name, name: m.name, points: m.points, own: true }))]
  const same = (points: Curve) => JSON.stringify(points) === JSON.stringify(curve)

  return (
    <div className="curve">
      <svg
        ref={svg}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="group"
        aria-label="Curva de velocidad"
        onPointerMove={move}
        onPointerUp={release}
        onDoubleClick={add}
      >
        {[10, 5, 2, 1, 0.5, 0.2, 0.1].map((s) => (
          <g key={s}>
            <line x1={PAD} x2={WIDTH - PAD} y1={down(s)} y2={down(s)} className={s === 1 ? 'one' : undefined} />
            {(s === 10 || s === 1 || s === 0.1) && (
              <text x={PAD + 2} y={down(s) + (s === 10 ? 9 : -2)}>
                {s}×
              </text>
            )}
          </g>
        ))}
        <path d={path(shown)} />
        {shown.map(([p, s], i) => (
          <circle
            key={i}
            cx={across(p)}
            cy={down(s)}
            r={5.5}
            tabIndex={0}
            role="slider"
            aria-label={`Punto ${i + 1} de la curva`}
            aria-valuemin={MIN_SPEED}
            aria-valuemax={MAX_SPEED}
            aria-valuenow={s}
            aria-valuetext={label(s)}
            onPointerDown={(e) => {
              if (e.button !== 0) return
              e.stopPropagation()
              svg.current!.setPointerCapture(e.pointerId)
              dragging.current = i
              setDraft(shown)
            }}
            onDoubleClick={(e) => {
              e.stopPropagation()
              remove(i)
            }}
            onContextMenu={(e) => {
              e.preventDefault()
              remove(i)
            }}
            onKeyDown={(e) => {
              const step = e.key === 'ArrowUp' ? 1.15 : e.key === 'ArrowDown' ? 1 / 1.15 : 0
              if (e.key === 'Delete') remove(i)
              else if (step) onChange(tidyCurve(shown.map((point, n) => (n === i ? [point[0], point[1] * step] : point))))
              else return
              e.preventDefault()
              e.stopPropagation()
            }}
          >
            <title>{label(s)}</title>
          </circle>
        ))}
      </svg>
      {draft && <p className="note">{label(draft[Math.max(0, dragging.current)]?.[1] ?? 1)}</p>}
      <p className="note">Arrastra los puntos · doble clic añade o quita</p>
      <div className="curve-presets">
        <button aria-pressed={!curve} onClick={() => onChange(undefined)}>
          <svg viewBox="0 0 40 24" aria-hidden>
            <path d="M2,12L38,12" />
          </svg>
          Ninguna
        </button>
        {presets.map((preset) => (
          <button
            key={preset.id}
            aria-pressed={same(preset.points)}
            onClick={() => onChange(preset.points)}
            onContextMenu={(e) => {
              if (!('own' in preset)) return
              e.preventDefault()
              removeCurve(preset.name)
            }}
            title={'own' in preset ? 'Botón derecho para borrarla' : undefined}
          >
            <svg viewBox="0 0 40 24" aria-hidden>
              <path
                d={Array.from({ length: 25 }, (_, i) => {
                  const p = i / 24
                  return `${i ? 'L' : 'M'}${2 + p * 36},${(12 - Math.log10(speedAtPosition(preset.points, p)) * 10).toFixed(1)}`
                }).join('')}
              />
            </svg>
            {preset.name}
          </button>
        ))}
      </div>
      <button className="toggle" disabled={!curve} onClick={() => saveCurve(curve!)}>
        Guardar como curva mía
      </button>
    </div>
  )
}
