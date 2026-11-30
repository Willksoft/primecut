/** Cómo entra y cómo sale una pieza: se ve cada una en marcha y se elige con un clic. */
import { useState, type ReactNode } from 'react'
import { SIDE } from '../media/sample'
import type { Graphic } from '../model/graphics'
import { ENTER_TIME, LEAVE_TIME, poseAt, poseName, POSES } from '../model/poses'
import { Tile } from './Tile'

type SliderRow = (id: string, label: string, shown: string, min: number, max: number, step: number, value: number, apply: (value: number) => void) => ReactNode

/** Una tarjeta de muestra haciendo esa entrada o salida. */
function sample(g: CanvasRenderingContext2D, id: string, leaving: boolean, time: number): void {
  const length = 2
  const posing = leaving ? { leave: id, leaveTime: 0.6 } : { enter: id, enterTime: 0.8 }
  const at = poseAt(posing, leaving ? Math.min(length, (time % 2.4) + 0.6) : time % 2, length)
  g.fillStyle = '#16161a'
  g.fillRect(0, 0, SIDE, SIDE)
  g.save()
  g.translate(SIDE / 2, SIDE / 2)
  if (at) {
    g.translate(at.dx * SIDE, at.dy * SIDE)
    g.rotate(at.angle)
    g.transform(1, 0, at.skew, 1, 0, 0)
    g.scale(at.sx, at.sy)
    g.globalAlpha = at.alpha
    if (at.blur > 0.5) g.filter = `blur(${(at.blur * SIDE) / 1000}px)`
  }
  g.fillStyle = '#c6f432'
  g.beginPath()
  g.roundRect(-SIDE * 0.27, -SIDE * 0.18, SIDE * 0.54, SIDE * 0.36, 12)
  g.fill()
  g.fillStyle = '#111312'
  g.fillRect(-SIDE * 0.17, -SIDE * 0.06, SIDE * 0.34, 7)
  g.fillRect(-SIDE * 0.17, SIDE * 0.04, SIDE * 0.22, 7)
  g.restore()
}

export function Entrances({ graphic, set, live, slider }: {
  graphic: Graphic
  set: (change: Partial<Graphic>) => void
  live: (change: Partial<Graphic>) => void
  slider: SliderRow
}) {
  const [open, setOpen] = useState<'enter' | 'leave' | null>(null)
  const part = (key: 'enter' | 'leave', label: string) => {
    const leaving = key === 'leave'
    const chosen = graphic[key] ?? ''
    const time = graphic[`${key}Time`] ?? (leaving ? LEAVE_TIME : ENTER_TIME)
    return (
      <>
        <button className="pose-row" aria-expanded={open === key} onClick={() => setOpen(open === key ? null : key)}>
          <span>{label}</span>
          <strong>{poseName(chosen)}</strong>
        </button>
        {open === key && (
          <>
            <div className="fx-grid poses">
              <Tile name="Ninguna" pressed={!chosen} onClick={() => set({ [key]: '' })} paint={(g) => sample(g, '', leaving, 1.5)} />
              {POSES.map((p) => (
                <Tile key={p.id} name={p.name} loop pressed={chosen === p.id} onClick={() => set({ [key]: p.id })} paint={(g, seconds) => sample(g, p.id, leaving, seconds)} />
              ))}
            </div>
            {chosen &&
              slider(`pose-${key}`, 'Cuánto tarda', `${time.toFixed(2)} s`, 15, 200, 5, Math.round(time * 100), (v) => live({ [`${key}Time`]: v / 100 }))}
          </>
        )}
      </>
    )
  }
  return (
    <>
      {part('enter', 'Entrada')}
      {part('leave', 'Salida')}
    </>
  )
}
