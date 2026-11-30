/** Dibujar una línea o figura libre: clic para añadir un punto, arrastrar para moverlo, doble clic para quitarlo. */
import { useRef, useState } from 'react'
import type { Shape } from '../model/shapes'

const SIDE = 200
type Point = [number, number]

export function PathEditor({ shape, start, end, change }: { shape: Shape; start: () => void; end: () => void; change: (next: Partial<Shape>) => void }) {
  const box = useRef<SVGSVGElement>(null)
  const [held, setHeld] = useState<number | null>(null)
  const points: Point[] = shape.points?.length ? shape.points : [[-0.5, 0.3], [0, -0.3], [0.5, 0.3]]

  /** De la pantalla a -0,5…0,5, con un pequeño margen alrededor. */
  const at = (e: React.PointerEvent): Point => {
    const area = box.current!.getBoundingClientRect()
    const one = (v: number, from: number, size: number) => Math.round(Math.max(-0.5, Math.min(0.5, ((v - from) / size - 0.5) / 0.9)) * 100) / 100
    return [one(e.clientX, area.left, area.width), one(e.clientY, area.top, area.height)]
  }
  const draw = ([x, y]: Point): Point => [(x * 0.9 + 0.5) * SIDE, (y * 0.9 + 0.5) * SIDE]
  const outline = points.map(draw).map((p) => p.join(',')).join(' ')

  const release = () => {
    if (held === null) return
    setHeld(null)
    end()
  }

  return (
    <div className="path-editor">
      <svg
        ref={box}
        viewBox={`0 0 ${SIDE} ${SIDE}`}
        role="application"
        aria-label="Puntos de la figura"
        onPointerDown={(e) => {
          start()
          // En el hueco: un punto nuevo al final, y se puede seguir arrastrándolo.
          change({ points: [...points, at(e)] })
          setHeld(points.length)
          box.current!.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => held !== null && change({ points: points.map((p, i) => (i === held ? at(e) : p)) })}
        onPointerUp={release}
        onPointerCancel={release}
      >
        {shape.closed ? <polygon points={outline} /> : <polyline points={outline} />}
        {points.map((p, i) => (
          <circle
            key={i}
            cx={draw(p)[0]}
            cy={draw(p)[1]}
            r={7}
            onPointerDown={(e) => {
              e.stopPropagation()
              start()
              setHeld(i)
              box.current!.setPointerCapture(e.pointerId)
            }}
            onDoubleClick={() => points.length > 2 && change({ points: points.filter((_, n) => n !== i) })}
          />
        ))}
      </svg>
      <p className="note">Clic: añade un punto. Arrastra para moverlo. Doble clic sobre uno: lo quita.</p>
      <label className="row switch">
        <span>Curva suave</span>
        <input type="checkbox" role="switch" checked={Boolean(shape.smooth)} onChange={() => change({ smooth: !shape.smooth })} />
      </label>
      <label className="row switch">
        <span>Cerrada</span>
        <input type="checkbox" role="switch" checked={Boolean(shape.closed)} onChange={() => change({ closed: !shape.closed })} />
      </label>
    </div>
  )
}
