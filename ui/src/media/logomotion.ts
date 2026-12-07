/**
 * El logo de Prime Cut Pro en movimiento, sencillo y en blanco y negro: la ficha aparece, la marca
 * se dibuja a línea, se llena y la cruza un brillo. Con un logo propio, el mismo recorrido.
 */
import { EN_FICHA, LARGO_PETALO, PETALOS, TRAZO_LOGO } from '../marca'
import { box, flat, soft, type Space } from './agents'
import { ownLogo } from './brand'
import { expoInOut, expoOut, mixed, phase } from './stage'

/** Las esquinas de la ficha, en proporción a su lado (las del icono de la aplicación). */
const ESQUINA = EN_FICHA.radio / 260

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
  box(g, -half, -half, side, side, side * ESQUINA, '#0b0b0d')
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
    g.translate(-130 + EN_FICHA.x, -130 + EN_FICHA.y)
    g.scale(EN_FICHA.escala, EN_FICHA.escala)
    if (drawn > 0 && filled < 1) {
      // Los seis pétalos se dibujan a línea a la vez, cada uno desde su primera esquina.
      g.setLineDash([LARGO_PETALO * drawn, 4000])
      g.strokeStyle = '#ffffff'
      g.lineWidth = 12.6
      g.lineJoin = 'round'
      for (const petalo of PETALOS) g.stroke(new Path2D(petalo))
      g.setLineDash([])
    }
    if (filled > 0) {
      g.globalAlpha *= filled
      g.fillStyle = '#ffffff'
      g.fill(new Path2D(TRAZO_LOGO))
    }
    g.restore()
  }
  // Un solo brillo que la cruza.
  const sweep = phase(t, 1.55, 0.7)
  if (sweep > 0 && sweep < 1) {
    g.save()
    g.beginPath()
    g.roundRect(-half, -half, side, side, side * ESQUINA)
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
