/**
 * El icono de cada aplicación, dibujado en simple con sus colores. Las marcas son de sus
 * dueños.
 */
import { appOf } from '../model/apps'
import { TAU, type Brush } from './elements'
import { glyph, write } from './stage'

const WHITE = '#ffffff'

/** El dibujo solo, sin el cuadro de color: `color` lo cambia; si no, va con el de la marca. */
export interface SinCuadro {
  color?: string
}

/** Centrado en (x, y), de lado `s`. */
export function appIcon(b: Brush, id: string, x: number, y: number, s: number, loose?: SinCuadro): void {
  const app = appOf(id) ?? appOf('mensajes')!
  const g = b.g
  g.save()
  g.translate(x, y)
  // Sin cuadro, el dibujo crece hasta ocupar su sitio.
  const u = (s / 100) * (loose ? 1.42 : 1)
  g.scale(u, u)
  const brand = app.colors[app.id === 'instagram' ? 1 : 0]
  const ink = loose ? (loose.color ?? brand) : WHITE
  /** El color de los detalles que van calados sobre el dibujo. */
  const cut = (i: number) => (loose ? (ink.toLowerCase() === WHITE ? '#101014' : WHITE) : app.colors[i])
  const back = g.createLinearGradient(-50, app.colors.length > 2 ? 50 : -50, 50, app.colors.length > 2 ? -50 : 50)
  app.colors.forEach((color, i) => back.addColorStop(i / Math.max(1, app.colors.length - 1), color))
  if (!loose) {
    g.beginPath()
    g.roundRect(-50, -50, 100, 100, 24)
    g.fillStyle = app.colors.length > 1 ? back : app.colors[0]
    g.fill()
  }
  g.shadowColor = 'transparent'

  const circle = (cx: number, cy: number, r: number, fill: string) => {
    g.beginPath()
    g.arc(cx, cy, r, 0, TAU)
    g.fillStyle = fill
    g.fill()
  }
  const line = (width: number, color: string, draw: () => void) => {
    g.beginPath()
    draw()
    g.lineWidth = width
    g.lineCap = 'round'
    g.lineJoin = 'round'
    g.strokeStyle = color
    g.stroke()
  }
  const fill = (color: string, draw: () => void) => {
    g.beginPath()
    draw()
    g.fillStyle = color
    g.fill()
  }
  const poly = (...points: [number, number][]) => () => {
    points.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py)))
    g.closePath()
  }
  const letter = (value: string, size: number, color = ink, dy = 3) => write(b, value, 0, dy, size, color, 800)

  switch (app.id) {
    case 'whatsapp':
      line(7, ink, () => g.arc(2, -2, 29, Math.PI * 0.82, Math.PI * 2.72))
      fill(ink, poly([-31, 31], [-25, 9], [-9, 25]))
      glyph(b, 'phone', 2, -2, 32, ink, 3.2, ink)
      break
    case 'instagram':
      line(8, ink, () => g.roundRect(-30, -30, 60, 60, 18))
      line(8, ink, () => g.arc(0, 0, 14, 0, TAU))
      circle(17, -17, 5, ink)
      break
    case 'tiktok':
      for (const [dx, dy, color] of [[-3, -2, '#25f4ee'], [3, 2, '#fe2c55'], [0, 0, ink]] as const) {
        line(10, color, () => {
          g.moveTo(dx + 3, dy - 30)
          g.lineTo(dx + 3, dy + 14)
          g.arc(dx - 10, dy + 14, 13, 0, Math.PI * 1.55)
        })
        line(10, color, () => {
          g.moveTo(dx + 3, dy - 28)
          g.quadraticCurveTo(dx + 9, dy - 10, dx + 27, dy - 9)
        })
      }
      break
    case 'youtube':
      fill(ink, () => g.roundRect(-34, -24, 68, 48, 14))
      fill(cut(0), poly([-9, -13], [15, 0], [-9, 13]))
      break
    case 'facebook':
      letter('f', 88, ink, 6)
      break
    case 'messenger':
      fill(ink, () => g.ellipse(0, -3, 33, 30, 0, 0, TAU))
      fill(ink, poly([-22, 16], [-24, 34], [-6, 24]))
      line(7, cut(1), () => {
        g.moveTo(-19, 6)
        g.lineTo(-5, -9)
        g.lineTo(5, -1)
        g.lineTo(19, -12)
      })
      break
    case 'telegram':
      fill(ink, poly([-32, -2], [30, -28], [20, 28], [1, 14], [-9, 24], [-8, 8], [17, -15], [-15, 5]))
      break
    case 'x':
      letter('𝕏', 66)
      break
    case 'snapchat':
      g.beginPath()
      g.moveTo(0, -30)
      g.bezierCurveTo(22, -30, 20, -12, 20, -2)
      g.quadraticCurveTo(30, 0, 32, -4)
      g.quadraticCurveTo(34, 6, 21, 10)
      g.quadraticCurveTo(26, 22, 38, 24)
      g.quadraticCurveTo(20, 28, 18, 32)
      g.quadraticCurveTo(8, 24, 0, 33)
      g.quadraticCurveTo(-8, 24, -18, 32)
      g.quadraticCurveTo(-20, 28, -38, 24)
      g.quadraticCurveTo(-26, 22, -21, 10)
      g.quadraticCurveTo(-34, 6, -32, -4)
      g.quadraticCurveTo(-30, 0, -20, -2)
      g.bezierCurveTo(-20, -12, -22, -30, 0, -30)
      g.fillStyle = WHITE
      g.fill()
      g.lineWidth = 4
      g.strokeStyle = '#111111'
      g.stroke()
      break
    case 'spotify':
      circle(0, 0, 35, ink)
      for (const [i, width] of [[0, 8], [1, 6.5], [2, 5]])
        line(width, cut(1), () => {
          g.moveTo(-21 + i * 3, -11 + i * 13)
          g.quadraticCurveTo(0, -20 + i * 13, 21 - i * 3, -7 + i * 13)
        })
      break
    case 'gmail':
      line(13, '#ea4335', () => {
        g.moveTo(-29, 24)
        g.lineTo(-29, -20)
        g.lineTo(0, 3)
        g.lineTo(29, -20)
        g.lineTo(29, 24)
      })
      break
    case 'discord':
      glyph(b, 'gamepad-2', 0, 0, 66, ink, 2.6)
      break
    case 'twitch':
      fill(ink, poly([-26, -32], [30, -32], [30, 8], [14, 24], [0, 24], [-12, 34], [-12, 24], [-30, 24], [-30, -22]))
      line(7, cut(0), () => {
        g.moveTo(0, -17)
        g.lineTo(0, 1)
        g.moveTo(16, -17)
        g.lineTo(16, 1)
      })
      break
    case 'linkedin':
      letter('in', 62)
      break
    case 'pinterest':
      circle(0, 0, 34, ink)
      letter('P', 52, cut(0))
      break
    case 'threads':
      letter('@', 68)
      break
    case 'reddit':
      circle(0, 6, 28, ink)
      circle(-11, 2, 5.5, cut(0))
      circle(11, 2, 5.5, cut(0))
      line(4, cut(0), () => g.arc(0, 8, 13, 0.25 * Math.PI, 0.75 * Math.PI))
      circle(22, -22, 7, ink)
      line(4, ink, () => {
        g.moveTo(0, -22)
        g.lineTo(5, -34)
        g.lineTo(20, -28)
      })
      break
    case 'calendario':
      fill('#ff3b30', () => g.roundRect(-50, -50, 100, 30, [24, 24, 0, 0]))
      letter(String(new Date().getDate()), 52, '#111312', 16)
      break
    case 'fotos':
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU
        g.globalAlpha = 0.8
        fill(['#ff3b30', '#ff9500', '#ffcc00', '#34c759', '#5ac8fa', '#007aff', '#af52de', '#ff2d55'][i], () =>
          g.ellipse(Math.cos(a) * 18, Math.sin(a) * 18, 18, 10, a, 0, TAU),
        )
      }
      break
    case 'mensajes':
      glyph(b, 'message-circle', 0, 0, 62, ink, 2.2, ink)
      break
    case 'telefono':
      glyph(b, 'phone', 0, 0, 58, ink, 2.2, ink)
      break
    case 'correo':
      glyph(b, 'mail', 0, 0, 64, ink, 2.4)
      break
    case 'banco':
      glyph(b, 'credit-card', 0, 0, 62, ink, 2.2)
      break
    case 'tienda':
      glyph(b, 'shopping-bag', 0, 0, 62, ink, 2.4)
      break
    case 'entrega':
      glyph(b, 'package', 0, 0, 62, ink, 2.4)
      break
    case 'salud':
      glyph(b, 'heart', 0, 0, 60, ink, 2.2, ink)
      break
    case 'clima':
      glyph(b, 'cloud-sun', 0, 0, 68, ink, 2.2)
      break
    default:
      glyph(b, 'gamepad-2', 0, 0, 66, ink, 2.6)
  }
  g.restore()
}
