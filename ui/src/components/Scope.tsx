import { useEffect, useRef, useState } from 'react'
import { chromaOf, histogram, parade, SCOPES, TARGETS, vector, type ScopeKind } from '../model/scopes'

const SAMPLE_WIDTH = 160
const SAMPLE_HEIGHT = 90
const PANEL = 120
const GAP = 4
const HEIGHT = 100
const WIDTH = PANEL * 3 + GAP * 2
const VECTOR = 160

const remembered = (): ScopeKind => SCOPES.find(([id]) => id === localStorage.getItem('medidor'))?.[0] ?? 'parade'

/** Los medidores de color bajo el visor. Se leen de lo que está pintado en él. */
export function Scope() {
  const [kind, setKind] = useState<ScopeKind>(remembered)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [width, height] = kind === 'vector' ? [VECTOR, VECTOR] : [WIDTH, HEIGHT]
  const name = SCOPES.find(([id]) => id === kind)![1]

  useEffect(() => {
    const g = canvas.current!.getContext('2d')!
    const sample = new OffscreenCanvas(SAMPLE_WIDTH, SAMPLE_HEIGHT).getContext('2d', { willReadFrequently: true })!
    const [w, h] = [g.canvas.width, g.canvas.height]
    // Los puntos se pintan en un lienzo aparte: así las guías quedan por encima.
    const dots = new OffscreenCanvas(w, h).getContext('2d')!
    const image = dots.createImageData(w, h)
    const draw = () => {
      const stage = document.querySelector<HTMLCanvasElement>('.stage canvas')
      if (!stage?.width) return
      sample.drawImage(stage, 0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT)
      const pixels = sample.getImageData(0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT).data
      if (kind === 'parade') parade(pixels, SAMPLE_WIDTH, SAMPLE_HEIGHT, image.data, w, h, PANEL, GAP)
      else if (kind === 'histogram') histogram(pixels, image.data, w, h)
      else vector(pixels, image.data, w)
      dots.putImageData(image, 0, 0)
      g.clearRect(0, 0, w, h)
      g.fillStyle = g.strokeStyle = 'rgb(255 255 255 / 0.16)'
      if (kind === 'vector') guides(g, w)
      else if (kind === 'histogram') for (const level of [0.25, 0.5, 0.75]) g.fillRect(Math.round(level * (w - 1)), 0, 1, h)
      else for (const level of [0, 0.25, 0.5, 0.75, 1]) g.fillRect(0, Math.round(level * (h - 1)), w, 1)
      g.drawImage(dots.canvas, 0, 0)
    }
    draw()
    const timer = setInterval(draw, 120)
    return () => clearInterval(timer)
  }, [kind])

  return (
    <div className="scope-box">
      <div className="scope-kinds" role="radiogroup" aria-label="Medidor de color">
        {SCOPES.map(([id, label]) => (
          <button
            key={id}
            role="radio"
            aria-checked={kind === id}
            onClick={() => {
              localStorage.setItem('medidor', id)
              setKind(id)
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <canvas ref={canvas} key={kind} className={kind === 'vector' ? 'scope vector' : 'scope'} width={width} height={height} role="img" aria-label={name} />
    </div>
  )
}

/** La cruz, los círculos de saturación y las dianas de los seis colores del vectorscopio. */
function guides(g: CanvasRenderingContext2D, size: number): void {
  const mid = size / 2
  g.fillRect(mid, 0, 1, size)
  g.fillRect(0, mid, size, 1)
  for (const radius of [0.25, 0.48]) {
    g.beginPath()
    g.arc(mid, mid, radius * size, 0, Math.PI * 2)
    g.stroke()
  }
  g.font = '9px sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  for (const [name, r, gg, b] of TARGETS) {
    const [cb, cr] = chromaOf(r, gg, b)
    const x = (0.5 + cb) * size
    const y = (0.5 - cr) * size
    g.strokeRect(x - 4, y - 4, 8, 8)
    g.fillStyle = 'rgb(255 255 255 / 0.55)'
    g.fillText(name, x + (cb < 0 ? -11 : 11), y)
    g.fillStyle = 'rgb(255 255 255 / 0.16)'
  }
}
