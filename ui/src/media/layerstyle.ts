/** Dibuja la sombra, el resplandor y el contorno de una capa ya pintada sobre transparente (ver model/layerstyle.ts). */
import type { LayerStyle } from '../model/layerstyle'

type Work = (name: string, width: number, height: number) => OffscreenCanvasRenderingContext2D

const rgba = (color: string, alpha: number) => {
  const n = parseInt(color.slice(1), 16)
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${alpha})`
}

export function dressed(image: OffscreenCanvas, style: LayerStyle, width: number, height: number, work: Work): OffscreenCanvas {
  let whole = image
  const { shadow, glow, stroke } = style
  const thick = (stroke?.size ?? 0) * height
  if (stroke && thick > 0.2) {
    // El contorno es la silueta, de su color, puesta alrededor en círculo.
    const flat = work('style-flat', width, height)
    flat.drawImage(image, 0, 0)
    flat.globalCompositeOperation = 'source-in'
    flat.fillStyle = stroke.color
    flat.fillRect(0, 0, width, height)
    const edged = work('style-edge', width, height)
    const steps = Math.max(12, Math.min(40, Math.ceil(thick * 2.2)))
    for (const radius of thick > 4 ? [thick, thick / 2] : [thick])
      for (let i = 0; i < steps; i++) {
        const angle = (i / steps) * Math.PI * 2
        edged.drawImage(flat.canvas, Math.cos(angle) * radius, Math.sin(angle) * radius)
      }
    edged.drawImage(image, 0, 0)
    whole = edged.canvas
  }
  const board = work('style-board', width, height)
  // La imagen se pinta fuera del cuadro y solo cae dentro su sombra: así sus bordes no se repintan.
  const cast = (color: string, blur: number, x: number, y: number) => {
    board.save()
    board.shadowColor = color
    board.shadowBlur = blur
    board.shadowOffsetX = width * 2 + x
    board.shadowOffsetY = y
    board.drawImage(whole, -width * 2, 0)
    board.restore()
  }
  if (shadow && shadow.strength > 0) cast(rgba(shadow.color, shadow.strength), shadow.blur * height * 2, shadow.x * height, shadow.y * height)
  if (glow && glow.size > 0)
    for (let left = glow.strength; left > 0.01; left -= 1) cast(rgba(glow.color, Math.min(1, left)), glow.size * height * 2, 0, 0)
  board.drawImage(whole, 0, 0)
  return board.canvas
}
