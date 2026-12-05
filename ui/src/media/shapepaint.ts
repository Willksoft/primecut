/**
 * Los rellenos para construir desde cero: degradado en ángulo, radial, esfera, mármol que se
 * mueve y cristal; y las líneas o figuras libres hechas punto a punto.
 */
import type { Shape } from '../model/shapes'

type G = OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D

const TAU = Math.PI * 2
const hash = (n: number) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return v - Math.floor(v)
}
const rgba = (hex: string, alpha: number) => {
  const part = (at: number) => parseInt(hex.slice(at, at + 2), 16)
  return `rgba(${part(1)}, ${part(3)}, ${part(5)}, ${alpha})`
}

/** Un subtrazado de los puntos a las órdenes del lienzo. */
function contourPath(
  path: Path2D,
  pointsRaw: [number, number][],
  handles: ([number, number, number, number] | null)[] | undefined,
  closedRaw: boolean,
  smooth: boolean | undefined,
  w: number,
  h: number,
): void {
  const points = pointsRaw.map(([x, y]) => [x * w, y * h] as const)
  const closed = closedRaw && points.length > 2
  const n = points.length
  if (!n) return
  path.moveTo(points[0][0], points[0][1])
  const last = closed ? n : n - 1
  for (let i = 0; i < last; i++) {
    const a = points[i]
    const b = points[(i + 1) % n]
    // Con tiradores puestos con la pluma, mandan ellos.
    const out = handles?.[i]
    const into = handles?.[(i + 1) % n]
    if (out || into) {
      path.bezierCurveTo(a[0] + (out?.[2] ?? 0) * w, a[1] + (out?.[3] ?? 0) * h, b[0] + (into?.[0] ?? 0) * w, b[1] + (into?.[1] ?? 0) * h, b[0], b[1])
      continue
    }
    if (!smooth) {
      path.lineTo(b[0], b[1])
      continue
    }
    // Curva que pasa por todos los puntos: los tiradores salen de los vecinos.
    const before = closed ? points[(i - 1 + n) % n] : points[Math.max(0, i - 1)]
    const after = closed ? points[(i + 2) % n] : points[Math.min(n - 1, i + 2)]
    path.bezierCurveTo(a[0] + (b[0] - before[0]) / 6, a[1] + (b[1] - before[1]) / 6, b[0] - (after[0] - a[0]) / 6, b[1] - (after[1] - a[1]) / 6, b[0], b[1])
  }
  if (closed) path.closePath()
}

/** Los puntos de una figura libre van de -0,5 a 0,5 de su caja; puede tener varios subtrazados. */
export function customPath(path: Path2D, shape: Shape, w: number, h: number): void {
  if (shape.contours?.length) {
    for (const contour of shape.contours) contourPath(path, contour.points, contour.handles, contour.closed, shape.smooth, w, h)
    return
  }
  contourPath(path, shape.points?.length ? shape.points : [[-0.5, 0.3], [0, -0.3], [0.5, 0.3]], shape.handles, Boolean(shape.closed), shape.smooth, w, h)
}

/** Largo aproximado de la figura libre, para dibujarla de un trazo. */
export function customLength(shape: Shape, w: number, h: number): number {
  const points = shape.points ?? []
  let total = 0
  for (let i = 1; i < points.length; i++) total += Math.hypot((points[i][0] - points[i - 1][0]) * w, (points[i][1] - points[i - 1][1]) * h)
  if (shape.closed && points.length > 2) total += Math.hypot((points[0][0] - points.at(-1)![0]) * w, (points[0][1] - points.at(-1)![1]) * h)
  // Las curvas dan un rodeo.
  return Math.max(1, total * (shape.smooth ? 1.2 : 1.01))
}

export const PAINTS: [id: string, name: string][] = [
  ['', 'Liso o degradado'], ['angulo', 'Degradado en ángulo'], ['radial', 'Desde el centro'], ['esfera', 'Esfera con volumen'], ['marmol', 'Mármol que se mueve'], ['cristal', 'Cristal'],
]

/** Rellena `path` (centrado en 0,0, de `w` × `h`) con la pintura elegida. */
export function fillPaint(g: G, path: Path2D, shape: Shape, color: string, w: number, h: number, t: number): void {
  const second = shape.color2 ?? '#ffffff'
  const third = shape.color3
  const r = Math.max(w, h) / 2
  if (shape.paint === 'angulo') {
    const a = ((shape.angle ?? 90) * Math.PI) / 180
    const dx = (Math.cos(a) * (Math.abs(Math.cos(a)) * w + Math.abs(Math.sin(a)) * h)) / 2
    const dy = (Math.sin(a) * (Math.abs(Math.cos(a)) * w + Math.abs(Math.sin(a)) * h)) / 2
    const fill = g.createLinearGradient(-dx, -dy, dx, dy)
    fill.addColorStop(0, color)
    if (third) fill.addColorStop(0.5, third)
    fill.addColorStop(1, second)
    g.fillStyle = fill
    g.fill(path, shape.fillRule ?? 'nonzero')
    return
  }
  if (shape.paint === 'radial') {
    const fill = g.createRadialGradient(0, 0, 0, 0, 0, r)
    fill.addColorStop(0, color)
    if (third) fill.addColorStop(0.55, third)
    fill.addColorStop(1, second)
    g.fillStyle = fill
    g.fill(path, shape.fillRule ?? 'nonzero')
    return
  }
  if (shape.paint === 'cristal') {
    const body = g.createLinearGradient(-w / 2, -h / 2, w * 0.2, h / 2)
    body.addColorStop(0, rgba(color, 0.42))
    body.addColorStop(0.5, rgba(color, 0.16))
    body.addColorStop(1, rgba(color, 0.3))
    g.fillStyle = body
    g.fill(path, shape.fillRule ?? 'nonzero')
    g.shadowColor = 'transparent'
    const edge = g.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2)
    edge.addColorStop(0, 'rgba(255,255,255,0.95)')
    edge.addColorStop(0.4, 'rgba(255,255,255,0.15)')
    edge.addColorStop(1, 'rgba(255,255,255,0.7)')
    g.strokeStyle = edge
    g.lineWidth = Math.max(1, Math.min(w, h) * 0.012)
    g.stroke(path)
    return
  }
  // Esfera y mármol: primero la base, y dentro de la silueta las luces.
  g.fillStyle = color
  g.fill(path, shape.fillRule ?? 'nonzero')
  g.save()
  g.shadowColor = 'transparent'
  g.clip(path)
  if (shape.paint === 'marmol') {
    const tones = [second, third ?? '#ffffff', color, second, third ?? '#0b2540', second, '#ffffff', color]
    tones.forEach((tone, i) => {
      const a = hash(i) * TAU + t * (0.2 + hash(i + 3) * 0.3) * (i % 2 ? 1 : -1)
      const x = Math.cos(a) * r * (0.2 + 0.6 * hash(i + 7))
      const y = Math.sin(a) * r * (0.2 + 0.6 * hash(i + 11))
      const size = r * (0.4 + 0.45 * hash(i + 13))
      const blot = g.createRadialGradient(x, y, 0, x, y, size)
      blot.addColorStop(0, rgba(tone, 0.9))
      blot.addColorStop(1, rgba(tone, 0))
      g.fillStyle = blot
      g.fillRect(x - size, y - size, size * 2, size * 2)
    })
  } else {
    const lit = g.createRadialGradient(-w * 0.18, -h * 0.22, 0, -w * 0.1, -h * 0.12, r * 1.15)
    lit.addColorStop(0, rgba(second, 0.95))
    lit.addColorStop(0.45, rgba(third ?? second, third ? 0.6 : 0.3))
    lit.addColorStop(1, rgba(second, 0))
    g.fillStyle = lit
    g.fillRect(-w, -h, w * 2, h * 2)
  }
  // La sombra del borde es la que da el volumen.
  const shade = g.createRadialGradient(-w * 0.12, -h * 0.16, r * 0.35, 0, 0, r * 1.06)
  shade.addColorStop(0, 'rgba(0,0,0,0)')
  shade.addColorStop(1, 'rgba(0,8,20,0.55)')
  // Más grande que la caja: una curva suave puede asomar fuera.
  g.fillStyle = shade
  g.fillRect(-w, -h, w * 2, h * 2)
  g.restore()
}
