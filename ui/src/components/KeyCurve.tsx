/**
 * La curva de velocidad entre dos claves, como el editor de gráficos de After Effects: de izquierda
 * a derecha pasa el tiempo y de abajo arriba se avanza. Los dos tiradores se arrastran.
 */
import { useRef } from 'react'
import { bezierAt, easeBy, type Bezier, type KeyEase } from '../model/keyframes'

const WIDTH = 220
const HEIGHT = 150
/** Margen arriba y abajo para las curvas que se pasan y vuelven. */
const SPARE = 32
const x = (v: number) => 8 + v * (WIDTH - 16)
const y = (v: number) => HEIGHT - SPARE - v * (HEIGHT - SPARE * 2)

export const CURVE_PRESETS: [name: string, curve: Bezier][] = [
  ['Suave', [0.42, 0, 0.58, 1]],
  ['Frena al llegar', [0.16, 1, 0.3, 1]],
  ['Arranca despacio', [0.7, 0, 0.84, 0]],
  ['Golpe seco', [0.87, 0, 0.13, 1]],
  ['Se pasa y vuelve', [0.34, 1.56, 0.64, 1]],
  ['Constante', [0.33, 0.33, 0.67, 0.67]],
]

export function KeyCurve({ curve, ease, onStart, onChange, onEnd, onPick }: {
  curve: Bezier | undefined
  /** La curva del desplegable, que es la que se ve mientras el tramo no tenga la suya. */
  ease: KeyEase
  onStart: () => void
  onChange: (curve: Bezier) => void
  onEnd: () => void
  onPick: (curve: Bezier | undefined) => void
}) {
  const box = useRef<SVGSVGElement>(null)
  const held = useRef<0 | 1 | null>(null)
  const shown: Bezier = curve ?? [0.42, 0, 0.58, 1]
  const line = Array.from({ length: 61 }, (_, i) => {
    const p = i / 60
    return `${i ? 'L' : 'M'}${x(p).toFixed(1)} ${y(curve ? bezierAt(curve, p) : easeBy(ease, p)).toFixed(1)}`
  }).join(' ')

  const move = (clientX: number, clientY: number) => {
    const handle = held.current
    if (handle === null) return
    const area = box.current!.getBoundingClientRect()
    const px = Math.max(0, Math.min(1, (((clientX - area.left) / area.width) * WIDTH - 8) / (WIDTH - 16)))
    const py = Math.max(-0.6, Math.min(1.6, (HEIGHT - SPARE - ((clientY - area.top) / area.height) * HEIGHT) / (HEIGHT - SPARE * 2)))
    const next: Bezier = [...shown]
    next[handle * 2] = Math.round(px * 100) / 100
    next[handle * 2 + 1] = Math.round(py * 100) / 100
    onChange(next)
  }
  const grip = (handle: 0 | 1, name: string) => (
    <circle
      cx={x(shown[handle * 2])}
      cy={y(shown[handle * 2 + 1])}
      r={7}
      className="grip"
      role="slider"
      tabIndex={0}
      aria-label={name}
      aria-valuenow={shown[handle * 2 + 1]}
      onPointerDown={(e) => {
        held.current = handle
        e.currentTarget.setPointerCapture(e.pointerId)
        onStart()
      }}
      onPointerMove={(e) => move(e.clientX, e.clientY)}
      onPointerUp={() => {
        held.current = null
        onEnd()
      }}
      onKeyDown={(e) => {
        const steps: Record<string, [number, number]> = { ArrowLeft: [-0.05, 0], ArrowRight: [0.05, 0], ArrowUp: [0, 0.05], ArrowDown: [0, -0.05] }
        const delta = steps[e.key]
        if (!delta) return
        e.preventDefault()
        e.stopPropagation()
        const next: Bezier = [...shown]
        next[handle * 2] = Math.max(0, Math.min(1, next[handle * 2] + delta[0]))
        next[handle * 2 + 1] = Math.max(-0.6, Math.min(1.6, next[handle * 2 + 1] + delta[1]))
        onPick(next)
      }}
    />
  )

  return (
    <div className="key-curve">
      <svg ref={box} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="group" aria-label="Curva entre las dos claves">
        <rect x={x(0)} y={y(1)} width={x(1) - x(0)} height={y(0) - y(1)} className="frame" />
        <line x1={x(0)} y1={y(0)} x2={x(shown[0])} y2={y(shown[1])} className="arm" />
        <line x1={x(1)} y1={y(1)} x2={x(shown[2])} y2={y(shown[3])} className="arm" />
        <path d={line} className="path" />
        {grip(0, 'Tirador de salida')}
        {grip(1, 'Tirador de llegada')}
      </svg>
      <div className="chips tight" role="group" aria-label="Curvas listas">
        {CURVE_PRESETS.map(([name, preset]) => (
          <button key={name} type="button" className="chip" aria-pressed={JSON.stringify(curve) === JSON.stringify(preset)} onClick={() => onPick(preset)}>
            {name}
          </button>
        ))}
        {curve && (
          <button type="button" className="chip" onClick={() => onPick(undefined)}>
            Como las demás
          </button>
        )}
      </div>
    </div>
  )
}
