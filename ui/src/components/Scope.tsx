import { useEffect, useRef } from 'react'

const SAMPLE_WIDTH = 120
const SAMPLE_HEIGHT = 72
const PANEL = 120
const HEIGHT = 100

/**
 * Parada RGB: por cada columna de la imagen, dónde caen sus valores de rojo, verde y
 * azul. Se lee de lo que está pintado en el visor.
 */
export function Scope() {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const g = canvas.current!.getContext('2d')!
    const sample = new OffscreenCanvas(SAMPLE_WIDTH, SAMPLE_HEIGHT).getContext('2d', { willReadFrequently: true })!
    const image = g.createImageData(PANEL * 3 + 8, HEIGHT)
    const draw = () => {
      const stage = document.querySelector<HTMLCanvasElement>('.stage canvas')
      if (!stage?.width) return
      sample.drawImage(stage, 0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT)
      const pixels = sample.getImageData(0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT).data
      image.data.fill(0)
      for (let y = 0; y < SAMPLE_HEIGHT; y++)
        for (let x = 0; x < SAMPLE_WIDTH; x++)
          for (let channel = 0; channel < 3; channel++) {
            const value = pixels[(y * SAMPLE_WIDTH + x) * 4 + channel]
            const row = HEIGHT - 1 - Math.round((value / 255) * (HEIGHT - 1))
            const at = (row * image.width + channel * (PANEL + 4) + x) * 4
            image.data[at] = channel === 0 ? 255 : 90
            image.data[at + 1] = channel === 1 ? 255 : 90
            image.data[at + 2] = channel === 2 ? 255 : 110
            // Cuantos más puntos caen en el mismo sitio, más brilla.
            image.data[at + 3] = Math.min(255, image.data[at + 3] + 70)
          }
      g.clearRect(0, 0, image.width, HEIGHT)
      g.putImageData(image, 0, 0)
      g.fillStyle = 'rgb(255 255 255 / 0.16)'
      for (const level of [0, 0.25, 0.5, 0.75, 1]) g.fillRect(0, Math.round(level * (HEIGHT - 1)), image.width, 1)
    }
    draw()
    const timer = setInterval(draw, 120)
    return () => clearInterval(timer)
  }, [])

  return <canvas ref={canvas} className="scope" width={PANEL * 3 + 8} height={HEIGHT} role="img" aria-label="Parada RGB: rojo, verde y azul" />
}
