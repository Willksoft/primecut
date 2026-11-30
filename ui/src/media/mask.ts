/** Dibuja la máscara: blanco donde se ve la imagen, transparente donde no. La usan el visor y la exportación. */
import type { Mask } from '../model/mask'

export function drawMask(g: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, mask: Mask, width: number, height: number): void {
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
  } else {
    g.moveTo(0, h / 2)
    g.bezierCurveTo(-w * 0.7, h * 0.05, -w * 0.45, -h * 0.65, 0, -h * 0.2)
    g.bezierCurveTo(w * 0.45, -h * 0.65, w * 0.7, h * 0.05, 0, h / 2)
  }
  g.fill()
  g.restore()
}

/** La máscara como imagen para el motor, con los lados en la proporción de la capa. */
export function maskImage(mask: Mask, aspect: number): string {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(2, Math.round(aspect >= 1 ? 1280 : 1280 * aspect))
  canvas.height = Math.max(2, Math.round(aspect >= 1 ? 1280 / aspect : 1280))
  drawMask(canvas.getContext('2d')!, mask, canvas.width, canvas.height)
  return canvas.toDataURL('image/png').split(',')[1]
}
