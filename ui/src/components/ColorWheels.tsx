import { RotateCcw } from 'lucide-react'
import { useRef, type PointerEvent } from 'react'
import { ZONES, type Color, type Wheel } from '../model/color'
import { Slider } from './Slider'

/**
 * Las cuatro ruedas: el punto empuja el color de esa zona de luz hacia donde se
 * arrastra; debajo, su brillo y su saturación.
 */
export function ColorWheels({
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
  return (
    <div className="wheels">
      {ZONES.map(([zone, name]) => (
        <One
          key={zone}
          zone={zone}
          name={name}
          wheel={color?.[zone] ?? {}}
          onStart={onStart}
          onChange={(wheel) => onChange({ [zone]: wheel })}
          onEnd={onEnd}
        />
      ))}
    </div>
  )
}

function One({
  zone,
  name,
  wheel,
  onStart,
  onChange,
  onEnd,
}: {
  zone: string
  name: string
  wheel: Wheel
  onStart: () => void
  onChange: (wheel: Wheel) => void
  onEnd: () => void
}) {
  const dragging = useRef(false)
  const { x = 0, y = 0, light = 0, saturation = 0 } = wheel
  const used = x || y || light || saturation

  const place = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    let nx = ((e.clientX - box.left) / box.width) * 2 - 1
    let ny = ((e.clientY - box.top) / box.height) * 2 - 1
    const radius = Math.hypot(nx, ny)
    if (radius > 1) {
      nx /= radius
      ny /= radius
    }
    // Cerca del centro vuelve a quedarse neutro.
    if (radius < 0.07) nx = ny = 0
    onChange({ ...wheel, x: Math.round(nx * 100) / 100, y: Math.round(ny * 100) / 100 })
  }

  const slider = (key: 'light' | 'saturation', label: string, value: number) => (
    <label>
      <span>{label}</span>
      <Slider
        id={`wheel-${zone}-${key}`}
        min={-100}
        max={100}
        step={1}
        value={Math.round(value * 100)}
        aria-label={`${label} de ${name.toLowerCase()}`}
        onChange={(e) => {
          onStart()
          onChange({ ...wheel, [key]: Number(e.target.value) / 100 })
        }}
        onPointerUp={onEnd}
        onKeyUp={onEnd}
        onBlur={onEnd}
      />
    </label>
  )

  return (
    <div className="wheel">
      <div className="wheel-head">
        <span>{name}</span>
        <button
          className="icon"
          disabled={!used}
          onClick={() => {
            onStart()
            onChange({})
            onEnd()
          }}
          aria-label={`Restablecer ${name.toLowerCase()}`}
          title="Restablecer"
        >
          <RotateCcw size={11} />
        </button>
      </div>
      <div
        className="wheel-disc"
        role="slider"
        tabIndex={0}
        aria-label={`Color de ${name.toLowerCase()}`}
        aria-valuenow={Math.round(Math.hypot(x, y) * 100)}
        aria-valuetext={used ? `${Math.round(x * 100)}, ${Math.round(y * 100)}` : 'neutro'}
        onPointerDown={(e) => {
          if (e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          dragging.current = true
          onStart()
          place(e)
        }}
        onPointerMove={(e) => dragging.current && place(e)}
        onPointerUp={() => {
          dragging.current = false
          onEnd()
        }}
        onKeyDown={(e) => {
          const step: Record<string, [number, number]> = { ArrowLeft: [-0.05, 0], ArrowRight: [0.05, 0], ArrowUp: [0, -0.05], ArrowDown: [0, 0.05] }
          const move = step[e.key]
          if (!move) return
          e.preventDefault()
          e.stopPropagation()
          onStart()
          onChange({ ...wheel, x: Math.max(-1, Math.min(1, x + move[0])), y: Math.max(-1, Math.min(1, y + move[1])) })
          onEnd()
        }}
      >
        <i style={{ left: `${50 + x * 50}%`, top: `${50 + y * 50}%` }} />
      </div>
      {slider('light', 'Brillo', light)}
      {slider('saturation', 'Saturación', saturation)}
    </div>
  )
}
