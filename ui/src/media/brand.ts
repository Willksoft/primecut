/**
 * El logo propio de una pieza (`graphic.logo`, una foto o un SVG de la biblioteca): donde la pieza
 * dibuja su marca, va el tuyo. Con `logoColor`, pintado de ese color.
 */
import type { Graphic } from '../model/graphics'
import { alVolverGrafica } from './grafica.ts'
import { pictures, sized } from './pictures'

type G = OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D

const painted = new Map<string, OffscreenCanvas>()
alVolverGrafica(() => painted.clear())

/** La silueta del logo en un solo color, hecha una vez. */
function tinted(id: string, image: ImageBitmap, color: string): OffscreenCanvas {
  const key = `${id}|${color}|${image.width}`
  let canvas = painted.get(key)
  if (!canvas) {
    const k = Math.min(1, 1024 / Math.max(image.width, image.height))
    canvas = new OffscreenCanvas(Math.max(1, Math.round(image.width * k)), Math.max(1, Math.round(image.height * k)))
    const c = canvas.getContext('2d')!
    c.drawImage(image, 0, 0, canvas.width, canvas.height)
    c.globalCompositeOperation = 'source-in'
    c.fillStyle = color
    c.fillRect(0, 0, canvas.width, canvas.height)
    if (painted.size > 24) painted.clear()
    painted.set(key, canvas)
  }
  return canvas
}

/** Lo que mide el logo cabiendo en `side` de alto y hasta `wide` veces eso de ancho. Null si no hay. */
export function logoSize(graphic: Graphic | undefined, side: number, wide = 2.2): { w: number; h: number } | null {
  const image = graphic?.logo ? pictures.get(graphic.logo) : undefined
  if (!image) return null
  const k = Math.min(side / image.height, (side * wide) / image.width)
  return { w: image.width * k, h: image.height * k }
}

/** Dibuja el logo centrado en (x, y). Devuelve false si la pieza no tiene: entonces pinta su marca. */
export function ownLogo(g: G, graphic: Graphic | undefined, x: number, y: number, side: number, wide = 2.2): boolean {
  const size = logoSize(graphic, side, wide)
  if (!size) return false
  if (side <= 1) return true
  const image = pictures.get(graphic!.logo!)!
  const m = g.getTransform()
  const source = graphic!.logoColor ? tinted(graphic!.logo!, image, graphic!.logoColor) : sized(image, size.w * Math.hypot(m.a, m.b))
  g.save()
  g.imageSmoothingQuality = 'high'
  g.drawImage(source, x - size.w / 2, y - size.h / 2, size.w, size.h)
  g.restore()
  return true
}
