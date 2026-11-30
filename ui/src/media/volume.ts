/** Luz de arriba, sombra en la base y un filo claro: que no parezca un recorte plano. */
export function volume(g: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  g.save()
  g.shadowColor = 'transparent'
  g.beginPath()
  g.roundRect(x, y, w, h, r)
  g.clip()
  const light = g.createLinearGradient(0, y, 0, y + h)
  light.addColorStop(0, 'rgba(255,255,255,0.22)')
  light.addColorStop(0.42, 'rgba(255,255,255,0.02)')
  light.addColorStop(1, 'rgba(0,0,0,0.13)')
  g.fillStyle = light
  g.fillRect(x, y, w, h)
  const rim = g.createLinearGradient(0, y, 0, y + h)
  rim.addColorStop(0, 'rgba(255,255,255,0.75)')
  rim.addColorStop(0.3, 'rgba(255,255,255,0.08)')
  rim.addColorStop(1, 'rgba(255,255,255,0.22)')
  g.strokeStyle = rim
  g.lineWidth = 3
  g.beginPath()
  g.roundRect(x, y, w, h, r)
  g.stroke()
  g.restore()
}
