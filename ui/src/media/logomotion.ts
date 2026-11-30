/**
 * El logo de Prime Cut Pro en movimiento, sencillo y en blanco y negro: la ficha aparece, la marca
 * se dibuja a línea, se llena y la cruza un brillo. Con un logo propio, el mismo recorrido.
 */
import { box, flat, soft, type Space } from './agents'
import { ownLogo } from './brand'
import { expoInOut, expoOut, mixed, phase } from './stage'

export const MARK =
  'M 107.00 89.01 L 107.00 34.00 A 13.00 13.00 0 0 1 126.50 22.74 L 200.64 65.55 A 31.00 31.00 0 0 1 216.14 92.39 L 216.14 178.00 A 13.00 13.00 0 0 1 196.64 189.26 L 49.86 104.52 L 49.86 167.61 A 5.00 5.00 0 0 0 52.36 171.94 L 107.00 203.48 L 107.00 155.98 L 133.00 170.99 L 133.00 226.00 A 13.00 13.00 0 0 1 113.50 237.26 L 39.36 194.45 A 31.00 31.00 0 0 1 23.86 167.61 L 23.86 82.00 A 13.00 13.00 0 0 1 43.36 70.74 L 190.14 155.48 L 190.14 92.39 A 5.00 5.00 0 0 0 187.64 88.06 L 133.00 56.52 L 133.00 104.02 Z'

/** La animación en (x, y). Dura unos 2 s y luego se queda quieta. */
export function animatedLogo(p: Space, x: number, y: number, side: number, t: number): void {
  const { g } = p
  if (t <= 0) return
  const born = expoOut(phase(t, 0, 0.6))
  const half = side / 2
  g.save()
  g.translate(x, y)
  g.globalAlpha *= phase(t, 0, 0.25)
  g.scale(0.82 + 0.18 * born, 0.82 + 0.18 * born)
  soft(p, side * 0.28, 'rgba(16,18,40,0.22)', side * 0.09)
  box(g, -half, -half, side, side, side * 0.22, '#0b0b0d')
  flat(g)
  const drawn = expoInOut(phase(t, 0.3, 0.9))
  const filled = phase(t, 1.05, 0.35)
  if (p.b.title.graphic?.logo) {
    // Tu logo se destapa de abajo arriba.
    const edge = side * 0.38 - drawn * side * 0.76
    g.save()
    g.beginPath()
    g.rect(-half, edge, side, half - edge)
    g.clip()
    ownLogo(g, p.b.title.graphic, 0, 0, side * 0.62, 1.2)
    g.restore()
  } else {
    g.save()
    g.scale(side / 260, side / 260)
    g.translate(-130 + 51.6, -130 + 44.2)
    g.scale(0.66, 0.66)
    const path = new Path2D(MARK)
    if (drawn > 0 && filled < 1) {
      g.setLineDash([1750 * drawn, 4000])
      g.strokeStyle = '#ffffff'
      g.lineWidth = 6
      g.lineJoin = 'round'
      g.stroke(path)
      g.setLineDash([])
    }
    if (filled > 0) {
      g.globalAlpha *= filled
      g.fillStyle = '#ffffff'
      g.fill(path)
    }
    g.restore()
  }
  // Un solo brillo que la cruza.
  const sweep = phase(t, 1.55, 0.7)
  if (sweep > 0 && sweep < 1) {
    g.save()
    g.beginPath()
    g.roundRect(-half, -half, side, side, side * 0.22)
    g.clip()
    g.rotate(0.5)
    const at = mixed(-side, side, expoInOut(sweep))
    const band = g.createLinearGradient(at - side * 0.18, 0, at + side * 0.18, 0)
    band.addColorStop(0, 'rgba(255,255,255,0)')
    band.addColorStop(0.5, 'rgba(255,255,255,0.22)')
    band.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = band
    g.fillRect(at - side * 0.18, -side, side * 0.36, side * 2)
    g.restore()
  }
  g.restore()
}
