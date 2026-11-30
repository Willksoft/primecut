/** Acercar la imagen del visor solo para mirar: no cambia el video ni lo que se exporta. */
import { create } from 'zustand'

export const MAX_VIEW = 8

interface ViewZoom {
  scale: number
  /** Desplazamiento en píxeles desde el centro. */
  x: number
  y: number
}

export const useViewZoom = create<ViewZoom>()(() => ({ scale: 1, x: 0, y: 0 }))

/** Tamaño de la imagen sin acercar, para no dejar que se vaya fuera. */
let size = { width: 0, height: 0 }

function set(scale: number, x: number, y: number): void {
  const limit = (offset: number, length: number) => {
    const most = (length * (scale - 1)) / 2
    return Math.max(-most, Math.min(most, offset))
  }
  if (scale <= 1.001) useViewZoom.setState({ scale: 1, x: 0, y: 0 })
  else useViewZoom.setState({ scale, x: limit(x, size.width), y: limit(y, size.height) })
}

export function measureView(width: number, height: number): void {
  size = { width, height }
}

export const fitView = () => set(1, 0, 0)

/** `at`: punto que no se mueve, medido desde el centro de la imagen sin acercar. */
export function zoomView(factor: number, at = { x: 0, y: 0 }): void {
  const { scale, x, y } = useViewZoom.getState()
  const next = Math.max(1, Math.min(MAX_VIEW, scale * factor))
  const ratio = next / scale
  set(next, at.x - (at.x - x) * ratio, at.y - (at.y - y) * ratio)
}

export function panView(dx: number, dy: number): void {
  const { scale, x, y } = useViewZoom.getState()
  set(scale, x + dx, y + dy)
}
