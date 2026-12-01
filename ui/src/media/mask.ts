/** Dibuja la máscara: blanco donde se ve la imagen, transparente donde no. La usan el visor y la exportación. */
import type { Mask } from '../model/mask'
import { familyOf, type Title } from '../model/title'

type G = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D

/** Una sola máscara sobre un lienzo limpio. */
function one(g: G, mask: Mask, width: number, height: number): void {
  g.save()
  g.clearRect(0, 0, width, height)
  g.fillStyle = '#fff'
  if (mask.invert) {
    g.fillRect(0, 0, width, height)
    g.globalCompositeOperation = 'destination-out'
  }
  const soft = (mask.feather / 100) * 0.12 * Math.min(width, height)
  if (soft > 0.05) g.filter = `blur(${soft}px)`
  g.translate(mask.x * width, mask.y * height)
  g.rotate((mask.turn * Math.PI) / 180)
  const w = mask.width * width
  const h = mask.height * height
  // Lo que no tiene fin se dibuja mucho más grande que la capa, para que el difuminado no asome por los bordes.
  const far = 3 * Math.max(width, height)
  if (mask.shape === 'text') words(g, mask, w, h)
  else {
    g.beginPath()
    if (mask.shape === 'ellipse') g.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2)
    else if (mask.shape === 'rect') g.roundRect(-w / 2, -h / 2, w, h, (mask.round / 100) * (Math.min(w, h) / 2))
    else if (mask.shape === 'half') g.rect(-far, 0, far * 2, far)
    else if (mask.shape === 'band') g.rect(-far, -h / 2, far * 2, h)
    else if (mask.shape === 'star') {
      for (let i = 0; i < 10; i++) {
        const angle = (i * Math.PI) / 5 - Math.PI / 2
        const reach = i % 2 ? 0.42 : 1
        g.lineTo((Math.cos(angle) * w * reach) / 2, (Math.sin(angle) * h * reach) / 2)
      }
      g.closePath()
    } else if (mask.shape === 'free') free(g, mask, w, h)
    else {
      g.moveTo(0, h / 2)
      g.bezierCurveTo(-w * 0.7, h * 0.05, -w * 0.45, -h * 0.65, 0, -h * 0.2)
      g.bezierCurveTo(w * 0.45, -h * 0.65, w * 0.7, h * 0.05, 0, h / 2)
    }
    g.fill()
  }
  g.restore()
}

/** Las letras, tan grandes como quepan en la caja. */
function words(g: G, mask: Mask, w: number, h: number): void {
  const lines = (mask.text ?? '').split('\n')
  const family = familyOf({ font: mask.font } as Title)
  g.font = `700 100px ${family}`
  const wide = Math.max(1, ...lines.map((line) => g.measureText(line).width))
  const size = Math.max(1, Math.min((w / wide) * 100, h / (lines.length * 1.05)))
  g.font = `700 ${size}px ${family}`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  lines.forEach((line, i) => g.fillText(line, 0, (i - (lines.length - 1) / 2) * size * 1.05 + size * 0.04))
}

/** El contorno de los puntos: recto, o suavizado pasando por todos. */
function free(g: G, mask: Mask, w: number, h: number): void {
  const points = (mask.points ?? []).map(([x, y]) => [x * w, y * h] as const)
  const n = points.length
  if (n < 3) return
  g.moveTo(...points[0])
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [points[(i + n - 1) % n], points[i], points[(i + 1) % n], points[(i + 2) % n]]
    if (mask.smooth) g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1])
    else g.lineTo(...c)
  }
  g.closePath()
}

export function drawMask(g: G, mask: Mask, width: number, height: number): void {
  one(g, mask, width, height)
  if (!mask.more?.length) return
  const extra = new OffscreenCanvas(width, height)
  const e = extra.getContext('2d')!
  for (const next of mask.more) {
    one(e, next, width, height)
    g.save()
    g.globalCompositeOperation = next.mode === 'subtract' ? 'destination-out' : next.mode === 'intersect' ? 'destination-in' : 'source-over'
    g.drawImage(extra, 0, 0)
    g.restore()
  }
}

/** La máscara como imagen para el motor, con los lados en la proporción de la capa. */
export function maskImage(mask: Mask, aspect: number): string {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(2, Math.round(aspect >= 1 ? 1280 : 1280 * aspect))
  canvas.height = Math.max(2, Math.round(aspect >= 1 ? 1280 / aspect : 1280))
  drawMask(canvas.getContext('2d')!, mask, canvas.width, canvas.height)
  return canvas.toDataURL('image/png').split(',')[1]
}
