/** El dibujo de las formas. La vista previa y la exportación usan este mismo. */
import { picture } from './samples'
import type { Size } from '../model/compose'
import type { Title } from '../model/title'
import type { Shape } from '../model/shapes'
import { customLength, customPath, fillPaint } from './shapepaint'
import { Recorder, trimmed } from '../model/pathflat'
import { deform, deforms } from '../model/pathops'

type Point = [number, number]

/** Polígono con vértices en un cuadro de -0,5 a 0,5. */
function polygon(path: Path2D, points: Point[], w: number, h: number): void {
  points.forEach(([x, y], i) => (i ? path.lineTo(x * w, y * h) : path.moveTo(x * w, y * h)))
  path.closePath()
}

/** `n` vértices alrededor, alternando radio si es una estrella. */
function around(n: number, inner = 1): Point[] {
  return Array.from({ length: n }, (_, i) => {
    const angle = (i / n) * Math.PI * 2 - Math.PI / 2
    const radius = i % 2 ? 0.5 * inner : 0.5
    return [Math.cos(angle) * radius, Math.sin(angle) * radius] as Point
  })
}

const hash = (n: number) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return v - Math.floor(v)
}

/** Une los puntos redondeando cada esquina: `round` de 0 (picos) a 1. */
function soft(path: Path2D, points: Point[], w: number, h: number, round: number): void {
  if (!round) return polygon(path, points, w, h)
  const n = points.length
  const at = (i: number): Point => [points[(i + n) % n][0] * w, points[(i + n) % n][1] * h]
  const toward = (a: Point, b: Point): Point => [a[0] + (b[0] - a[0]) * round * 0.5, a[1] + (b[1] - a[1]) * round * 0.5]
  path.moveTo(...toward(at(0), at(-1)))
  for (let i = 0; i < n; i++) {
    const corner = at(i)
    path.quadraticCurveTo(corner[0], corner[1], ...toward(corner, at(i + 1)))
    path.lineTo(...toward(at(i + 1), corner))
  }
  path.closePath()
}

/** Una curva cerrada o abierta dada por ángulo o por avance de 0 a 1. */
function trace(path: Path2D, steps: number, at: (p: number) => Point, w: number, h: number, close: boolean): void {
  for (let i = 0; i <= steps; i++) {
    const [x, y] = at(i / steps)
    if (i) path.lineTo(x * w, y * h)
    else path.moveTo(x * w, y * h)
  }
  if (close) path.closePath()
}

const polar = (radius: number, p: number): Point => [Math.cos(p * Math.PI * 2 - Math.PI / 2) * radius, Math.sin(p * Math.PI * 2 - Math.PI / 2) * radius]

/** Las formas de familia: `p-familia-a-b-c`. */
function family(path: Path2D, kind: string, w: number, h: number): void {
  const [, name, ...rest] = kind.split('-')
  const [a = 0, b = 0, c = 0] = rest.map(Number)
  const short = Math.min(w, h)
  switch (name) {
    case 'poly':
      return soft(path, around(a), w, h, [0, 0.35, 0.8][b])
    case 'star':
      return soft(path, around(a * 2, b / 100), w, h, c ? 0.55 : 0)
    case 'flor':
      return trace(path, a * 24, (p) => polar(0.5 * (1 - [0.16, 0.34, 0.56][b - 1] * (1 - Math.abs(Math.sin(p * a * Math.PI)))), p), w, h, true)
    case 'engr': {
      const inner = b > 1 ? 0.34 : 0.4
      const teeth = Array.from({ length: a * 4 }, (_, i) => polar(i % 4 < 2 ? 0.5 : inner, (i + (i % 4 === 1 || i % 4 === 3 ? -0.2 : 0.2)) / (a * 4)))
      polygon(path, teeth, w, h)
      path.ellipse(0, 0, w * 0.13, h * 0.13, 0, 0, Math.PI * 2, true)
      return
    }
    case 'sello':
      return trace(path, a * 16, (p) => polar(0.5 - [0.025, 0.045, 0.07][b - 1] * (0.5 - 0.5 * Math.cos(p * a * Math.PI * 2)), p), w, h, true)
    case 'mancha': {
      const n = 6 + (a % 5)
      return soft(path, Array.from({ length: n }, (_, i) => polar(0.27 + 0.23 * hash(a * 17 + i), (i + 0.35 * hash(a * 5 + i)) / n)), w, h, 1)
    }
    case 'rosa': {
      const depth = 0.08 + 0.09 * b
      return trace(path, 360, (p) => {
        const [x, y] = polar(0.5 - depth / 2 + (depth / 2) * Math.cos(p * a * Math.PI * 2), p)
        return [x, y]
      }, w, h, true)
    }
    case 'onda': {
      const amp = 0.5
      const wave = (p: number) => {
        const k = (p * a) % 1
        if (c === 1) return amp * (k < 0.5 ? -1 + 4 * k : 3 - 4 * k)
        if (c === 2) return k < 0.5 ? -amp : amp
        if (c === 3) return amp - 2 * amp * Math.abs(Math.sin(k * Math.PI))
        return amp * Math.sin(p * a * Math.PI * 2)
      }
      return trace(path, a * 48, (p) => [p - 0.5, wave(p)], w, h, false)
    }
    case 'espiral':
      return trace(path, a * 72, (p) => polar(0.5 * p, (b ? -1 : 1) * p * a), w, h, false)
    case 'lisa':
      return trace(path, 480, (p) => [0.5 * Math.sin(p * a * Math.PI * 2 + Math.PI / 2), 0.5 * Math.sin(p * b * Math.PI * 2)], w, h, true)
    case 'arco': {
      const end = (a / 360) * Math.PI * 2 - Math.PI / 2
      const inner = b === 0 ? 0 : b === 1 ? 0.88 : 0.62
      path.ellipse(0, 0, w / 2, h / 2, 0, -Math.PI / 2, end)
      if (inner) path.ellipse(0, 0, (w / 2) * inner, (h / 2) * inner, 0, end, -Math.PI / 2, true)
      else path.lineTo(0, 0)
      path.closePath()
      return
    }
    case 'flecha': {
      const neck = 0.5 - [0.22, 0.32, 0.45, 0.6][a - 1]
      const t = [0.1, 0.2, 0.32][b - 1]
      if (c === 1) return polygon(path, [[-0.5, 0], [-neck, -0.5], [-neck, -t], [neck, -t], [neck, -0.5], [0.5, 0], [neck, 0.5], [neck, t], [-neck, t], [-neck, 0.5]], w, h)
      if (c === 2) return polygon(path, [[neck - t * 2, -0.5], [0.5, 0], [neck - t * 2, 0.5], [neck - t * 4, 0.5], [0.5 - t * 2.4, 0], [neck - t * 4, -0.5]], w, h)
      const tail: Point[] = c === 3 ? [[-0.38, 0], [-0.5, -t]] : [[-0.5, -t]]
      return polygon(path, [[-0.5, t], ...tail, [neck, -t], [neck, -0.5], [0.5, 0], [neck, 0.5], [neck, t]], w, h)
    }
    case 'bocad': {
      const bottom = h * 0.26
      const tip = [-0.3, -0.05, 0.12, 0.32][b] * w
      if (a === 1) path.ellipse(0, -h * 0.12, w / 2, h * 0.38, 0, 0, Math.PI * 2)
      else if (a === 3) {
        for (let i = 0; i < 9; i++) {
          const [x, y] = polar(0.34, i / 9)
          path.moveTo(x * w + w * 0.17, y * h * 0.8 - h * 0.1)
          path.arc(x * w, y * h * 0.8 - h * 0.1, w * 0.17 * 0.9, 0, Math.PI * 2)
        }
        path.ellipse(0, -h * 0.1, w * 0.36, h * 0.3, 0, 0, Math.PI * 2)
      } else path.roundRect(-w / 2, -h / 2, w, h / 2 + bottom, a === 0 ? short * 0.2 : short * 0.03)
      path.moveTo(tip - w * 0.09, bottom - h * 0.04)
      path.lineTo(tip - w * 0.04 + (b - 1.5) * w * 0.06, h / 2)
      path.lineTo(tip + w * 0.09, bottom - h * 0.04)
      path.closePath()
      return
    }
    case 'cruz': {
      const t = 0.05 + a * 0.055
      return soft(path, [[-t, -0.5], [t, -0.5], [t, -t], [0.5, -t], [0.5, t], [t, t], [t, 0.5], [-t, 0.5], [-t, t], [-0.5, t], [-0.5, -t], [-t, -t]], w, h, b ? 0.5 : 0)
    }
    case 'cuadro': {
      const r = short * 0.2
      const [x, y] = [w / 2, h / 2]
      if (a < 3) path.roundRect(-x, -y, w, h, [0, short * 0.12, short * 0.34][a])
      else if (a === 3) polygon(path, [[-x + r, -y], [x - r, -y], [x, -y + r], [x, y - r], [x - r, y], [-x + r, y], [-x, y - r], [-x, -y + r]], 1, 1)
      else if (a === 4) {
        path.moveTo(-x + r, -y)
        path.lineTo(x - r, -y)
        path.arc(x, -y, r, Math.PI, Math.PI / 2, true)
        path.lineTo(x, y - r)
        path.arc(x, y, r, -Math.PI / 2, Math.PI, true)
        path.lineTo(-x + r, y)
        path.arc(-x, y, r, 0, -Math.PI / 2, true)
        path.lineTo(-x, -y + r)
        path.arc(-x, -y, r, Math.PI / 2, 0, true)
        path.closePath()
      } else {
        path.moveTo(-x, -y)
        path.lineTo(x, -y)
        path.lineTo(x, -r)
        path.arc(x, 0, r, -Math.PI / 2, Math.PI / 2, true)
        path.lineTo(x, y)
        path.lineTo(-x, y)
        path.lineTo(-x, r)
        path.arc(-x, 0, r, Math.PI / 2, -Math.PI / 2, true)
        path.closePath()
      }
      return
    }
    case 'nube': {
      // Un solo contorno: bultos redondos por arriba y la base lisa.
      const deep = [0.45, 0.7, 0.95][b - 1]
      const bumps = Math.max(3, a - 2)
      const base = h * 0.18
      const at = (i: number): Point => {
        const angle = Math.PI + (i / bumps) * Math.PI
        return [Math.cos(angle) * w * 0.38, base + Math.sin(angle) * h * 0.38]
      }
      path.moveTo(...at(0))
      for (let i = 0; i < bumps; i++) {
        const [x0, y0] = at(i)
        const [x1, y1] = at(i + 1)
        // El tirador sale hacia fuera, más cuanto más largo es el tramo.
        const out = deep * Math.hypot(x1 - x0, y1 - y0)
        const mid = Math.PI + ((i + 0.5) / bumps) * Math.PI
        const push = (px: number, py: number): Point => [px + Math.cos(mid) * out, py + Math.sin(mid) * out]
        path.bezierCurveTo(...push(x0, y0), ...push(x1, y1), x1, y1)
      }
      path.bezierCurveTo(w * 0.55, base, w * 0.54, h * 0.5, w * 0.3, h * 0.5)
      path.lineTo(-w * 0.3, h * 0.5)
      path.bezierCurveTo(-w * 0.54, h * 0.5, -w * 0.55, base, ...at(0))
      path.closePath()
      return
    }
    case 'gota': {
      const k = [0.45, 0.65, 0.85, 1.1][a - 1]
      path.moveTo(0, -h * 0.5)
      path.bezierCurveTo(w * (0.12 + 0.3 * (1 - k)), -h * (0.5 - 0.35 * k), w * 0.5, -h * 0.05, w * 0.5, h * 0.17)
      path.bezierCurveTo(w * 0.5, h * 0.35, w * 0.28, h * 0.5, 0, h * 0.5)
      path.bezierCurveTo(-w * 0.28, h * 0.5, -w * 0.5, h * 0.35, -w * 0.5, h * 0.17)
      path.bezierCurveTo(-w * 0.5, -h * 0.05, -w * (0.12 + 0.3 * (1 - k)), -h * (0.5 - 0.35 * k), 0, -h * 0.5)
      path.closePath()
      return
    }
    case 'luna': {
      // El borde de dentro se va hundiendo: de creciente fina a casi llena.
      const bite = [0.78, 0.55, 0.3, 0, -0.35, -0.7][a - 1]
      path.ellipse(0, 0, w / 2, h / 2, 0, -Math.PI / 2, Math.PI / 2)
      path.ellipse(0, 0, Math.abs(bite) * (w / 2) + 0.001, h / 2, 0, Math.PI / 2, -Math.PI / 2, bite > 0)
      path.closePath()
      return
    }
    case 'hoja': {
      const x = (v: number) => v * w
      const y = (v: number) => v * h
      const stem = () => polygon(path, [[-0.025, 0.3], [0.025, 0.3], [0.025, 0.5], [-0.025, 0.5]], w, h)
      if (a === 1) {
        path.moveTo(0, y(-0.5))
        path.quadraticCurveTo(x(0.75), y(-0.08), 0, y(0.36))
        path.quadraticCurveTo(x(-0.75), y(-0.08), 0, y(-0.5))
      } else if (a === 2) {
        path.moveTo(0, y(-0.5))
        path.bezierCurveTo(x(0.12), y(-0.24), x(0.5), y(-0.14), x(0.5), y(0.12))
        path.bezierCurveTo(x(0.5), y(0.34), x(0.22), y(0.42), 0, y(0.34))
        path.bezierCurveTo(x(-0.22), y(0.42), x(-0.5), y(0.34), x(-0.5), y(0.12))
        path.bezierCurveTo(x(-0.5), y(-0.14), x(-0.12), y(-0.24), 0, y(-0.5))
      } else if (a === 3) {
        // Curvada, como de sauce.
        path.moveTo(x(0.42), y(-0.5))
        path.bezierCurveTo(x(0.34), y(-0.1), x(0.2), y(0.22), 0, y(0.36))
        path.bezierCurveTo(x(-0.42), y(0.06), x(-0.14), y(-0.32), x(0.42), y(-0.5))
      } else if (a === 4) {
        // Tres hojitas.
        for (const [cx, cy, angle] of [[0, -0.22, 0], [-0.24, 0.1, -1.15], [0.24, 0.1, 1.15]]) {
          path.moveTo(x(cx) + w * 0.2 * Math.cos(angle), y(cy) + w * 0.2 * Math.sin(angle))
          path.ellipse(x(cx), y(cy), w * 0.2, h * 0.27, angle, 0, Math.PI * 2)
        }
        polygon(path, [[-0.025, 0.1], [0.025, 0.1], [0.025, 0.5], [-0.025, 0.5]], w, h)
        return
      } else {
        // Con el borde en lóbulos, como de roble.
        const side = (p: number, k: number): Point => [k * w * (0.42 * Math.sin(p * Math.PI) ** 0.7) * (1 - 0.3 * Math.abs(Math.sin(p * Math.PI * 4))), y(-0.5 + p * 0.86)]
        for (let i = 0; i <= 60; i++) {
          if (i) path.lineTo(...side(i / 60, 1))
          else path.moveTo(...side(0, 1))
        }
        for (let i = 60; i >= 0; i--) path.lineTo(...side(i / 60, -1))
      }
      path.closePath()
      stem()
      return
    }
    case 'rayo': {
      const forms: Point[][] = [
        [[0.12, -0.5], [-0.34, 0.08], [-0.02, 0.08], [-0.14, 0.5], [0.36, -0.1], [0.04, -0.1]],
        [[-0.05, -0.5], [0.42, -0.5], [0.08, -0.08], [0.38, -0.08], [-0.34, 0.5], [-0.06, 0.04], [-0.38, 0.04]],
        [[0.2, -0.5], [-0.4, 0.12], [-0.08, 0.06], [-0.3, 0.5], [0.4, -0.16], [0.06, -0.1]],
        [[-0.2, -0.5], [0.26, -0.5], [0.04, -0.2], [0.34, -0.2], [-0.04, 0.16], [0.2, 0.16], [-0.3, 0.5], [-0.12, 0.2], [-0.36, 0.2], [-0.1, -0.12], [-0.36, -0.12]],
        [[0.5, -0.5], [-0.5, 0.06], [-0.04, 0.1], [-0.5, 0.5], [0.5, -0.08], [0.02, -0.12]],
      ]
      return polygon(path, forms[a - 1], w, h)
    }
    case 'escudo': {
      const x = w / 2
      const y = h / 2
      if (a === 1) {
        path.moveTo(-x, -y)
        path.lineTo(x, -y)
        path.lineTo(x, 0)
        path.quadraticCurveTo(x, y * 0.7, 0, y)
        path.quadraticCurveTo(-x, y * 0.7, -x, 0)
      } else if (a === 2) {
        path.moveTo(0, -y)
        path.quadraticCurveTo(x * 0.5, -y * 0.65, x, -y * 0.7)
        path.quadraticCurveTo(x * 1.05, y * 0.55, 0, y)
        path.quadraticCurveTo(-x * 1.05, y * 0.55, -x, -y * 0.7)
        path.quadraticCurveTo(-x * 0.5, -y * 0.65, 0, -y)
      } else if (a === 3) {
        polygon(path, [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.18], [0, 0.5], [-0.5, 0.18]], w, h)
      } else if (a === 4) {
        path.moveTo(-x, -y * 0.7)
        path.quadraticCurveTo(-x * 0.5, -y * 1.15, 0, -y * 0.75)
        path.quadraticCurveTo(x * 0.5, -y * 1.15, x, -y * 0.7)
        path.quadraticCurveTo(x * 0.85, y * 0.55, 0, y)
        path.quadraticCurveTo(-x * 0.85, y * 0.55, -x, -y * 0.7)
      } else {
        path.moveTo(-x, y)
        path.lineTo(-x, 0)
        path.ellipse(0, 0, x, y, 0, Math.PI, Math.PI * 2)
        path.lineTo(x, y)
      }
      path.closePath()
      return
    }
    case 'cinta': {
      if (a === 0) return polygon(path, [[-0.5, -0.5], [0.5, -0.5], [0.4, 0], [0.5, 0.5], [-0.5, 0.5], [-0.4, 0]], w, h)
      if (a === 1) return polygon(path, [[-0.42, -0.5], [0.42, -0.5], [0.5, 0], [0.42, 0.5], [-0.42, 0.5], [-0.5, 0]], w, h)
      if (a === 2) {
        const at = (x: number) => Math.sin(x * Math.PI * 3) * h * 0.18
        for (let i = 0; i <= 48; i++) {
          const x = i / 48 - 0.5
          if (i) path.lineTo(x * w, at(x) - h * 0.32)
          else path.moveTo(x * w, at(x) - h * 0.32)
        }
        for (let i = 48; i >= 0; i--) path.lineTo((i / 48 - 0.5) * w, at(i / 48 - 0.5) + h * 0.32)
        path.closePath()
        return
      }
      polygon(path, [[-0.34, -0.5], [0.34, -0.5], [0.34, 0.28], [-0.34, 0.28]], w, h)
      for (const side of [-1, 1]) polygon(path, [[side * 0.35, -0.22], [side * 0.5, -0.22], [side * 0.45, 0.14], [side * 0.5, 0.5], [side * 0.35, 0.5]], w, h)
      return
    }
    case 'corona': {
      const points: Point[] = [[-0.5, 0.5], [-0.5, -0.3]]
      for (let i = 0; i < a - 1; i++) points.push([-0.5 + (i + 0.5) / (a - 1), 0.12], [-0.5 + (i + 1) / (a - 1), -0.3])
      points.push([0.5, 0.5])
      polygon(path, points, w, h)
      if (b)
        for (let i = 0; i < a; i++) {
          const x = (-0.5 + i / (a - 1)) * w
          path.moveTo(x + w * 0.06, -h * 0.38)
          path.arc(x, -h * 0.38, w * 0.06, 0, Math.PI * 2)
        }
      return
    }
    case 'sol': {
      path.ellipse(0, 0, w * 0.2, h * 0.2, 0, 0, Math.PI * 2)
      const half = ([0.18, 0.34, 0.52][b - 1] * Math.PI) / a
      for (let i = 0; i < a; i++) {
        const angle = (i / a) * Math.PI * 2 - Math.PI / 2
        const at = (turn: number, far: number): Point => [Math.cos(angle + turn) * far, Math.sin(angle + turn) * far]
        polygon(path, [at(-half, 0.27), at(-half * 0.45, 0.5), at(half * 0.45, 0.5), at(half, 0.27)], w, h)
      }
      return
    }
    case 'seg': {
      const inner = [0.84, 0.68, 0.46][b - 1]
      const gap = 0.1
      for (let i = 0; i < a; i++) {
        const from = (i / a) * Math.PI * 2 - Math.PI / 2 + gap / 2
        const to = ((i + 1) / a) * Math.PI * 2 - Math.PI / 2 - gap / 2
        path.moveTo((Math.cos(from) * w) / 2, (Math.sin(from) * h) / 2)
        path.ellipse(0, 0, w / 2, h / 2, 0, from, to)
        path.ellipse(0, 0, (w / 2) * inner, (h / 2) * inner, 0, to, from, true)
        path.closePath()
      }
      return
    }
    case 'puntos': {
      const dot = (x: number, y: number, r: number) => {
        path.moveTo(x + r, y)
        path.arc(x, y, r, 0, Math.PI * 2)
      }
      if (b) {
        for (let i = 0; i < a; i++) dot(...(polar(0.4, i / a).map((v, n) => v * (n ? h : w)) as Point), Math.min(w, h) * Math.min(0.12, 1 / (a + 2)))
        return
      }
      for (let i = 0; i < a; i++) for (let j = 0; j < a; j++) dot(((i + 0.5) / a - 0.5) * w, ((j + 0.5) / a - 0.5) * h, (Math.min(w, h) / a) * 0.28)
      return
    }
    case 'iris': {
      // `b`: en vez de medio arco centrado, un cuarto desde la esquina de abajo.
      const cx = b ? -w / 2 : 0
      const cy = h / 2
      const rx = b ? w : w / 2
      const from = b ? -Math.PI / 2 : -Math.PI
      const step = 1 / (a + 0.6)
      for (let i = 0; i < a; i++) {
        const outer = 1 - i * step
        const inner = outer - step * 0.68
        path.moveTo(cx + Math.cos(from) * rx * outer, cy + Math.sin(from) * h * outer)
        path.ellipse(cx, cy, rx * outer, h * outer, 0, from, 0)
        path.ellipse(cx, cy, rx * inner, h * inner, 0, 0, from, true)
        path.closePath()
      }
      return
    }
    case 'super': {
      const n = [0.6, 0.8, 1.3, 1.6, 2.6, 3.4, 4.5, 7][a - 1]
      return trace(path, 240, (p) => {
        const angle = p * Math.PI * 2
        const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
        return [0.5 * Math.sign(cos) * Math.abs(cos) ** (2 / n), 0.5 * Math.sign(sin) * Math.abs(sin) ** (2 / n)]
      }, w, h, true)
    }
  }
}

export function shapePath(kind: string, w: number, h: number, shape?: Shape, path: Path2D = new Path2D()): Path2D {
  const short = Math.min(w, h)
  if (shape && (kind === 'custom' || kind === 'free')) {
    customPath(path, shape, w, h)
    return path
  }
  // Con la redondez puesta a mano, manda sobre la de la figura.
  if (shape?.corner !== undefined && ['rect', 'round', 'pill'].includes(kind)) {
    path.roundRect(-w / 2, -h / 2, w, h, (shape.corner * short) / 2)
    return path
  }
  if (kind.startsWith('p-')) {
    family(path, kind, w, h)
    return path
  }
  switch (kind) {
    case 'round':
    case 'frame':
      path.roundRect(-w / 2, -h / 2, w, h, kind === 'frame' ? short * 0.04 : short * 0.18)
      break
    case 'pill':
    case 'line':
      path.roundRect(-w / 2, -h / 2, w, h, short / 2)
      break
    case 'circle':
    case 'ring':
      path.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2)
      break
    case 'arrow':
      polygon(path, [[-0.5, -0.2], [0.08, -0.2], [0.08, -0.5], [0.5, 0], [0.08, 0.5], [0.08, 0.2], [-0.5, 0.2]], w, h)
      break
    case 'arrows':
      polygon(path, [[-0.5, 0], [-0.2, -0.5], [-0.2, -0.2], [0.2, -0.2], [0.2, -0.5], [0.5, 0], [0.2, 0.5], [0.2, 0.2], [-0.2, 0.2], [-0.2, 0.5]], w, h)
      break
    case 'triangle':
      polygon(path, [[0, -0.5], [0.5, 0.5], [-0.5, 0.5]], w, h)
      break
    case 'corner':
      polygon(path, [[-0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]], w, h)
      break
    case 'diamond':
      polygon(path, around(4), w, h)
      break
    case 'pentagon':
      polygon(path, around(5), w, h)
      break
    case 'hexagon':
      polygon(path, [[-0.25, -0.5], [0.25, -0.5], [0.5, 0], [0.25, 0.5], [-0.25, 0.5], [-0.5, 0]], w, h)
      break
    case 'star':
      polygon(path, around(10, 0.45), w, h)
      break
    case 'burst':
      polygon(path, around(24, 0.72), w, h)
      break
    case 'cross':
      polygon(path, [[-0.17, -0.5], [0.17, -0.5], [0.17, -0.17], [0.5, -0.17], [0.5, 0.17], [0.17, 0.17], [0.17, 0.5], [-0.17, 0.5], [-0.17, 0.17], [-0.5, 0.17], [-0.5, -0.17], [-0.17, -0.17]], w, h)
      break
    case 'heart':
      path.moveTo(0, h * 0.5)
      path.bezierCurveTo(-w * 0.2, h * 0.3, -w * 0.5, h * 0.08, -w * 0.5, -h * 0.18)
      path.bezierCurveTo(-w * 0.5, -h * 0.56, -w * 0.08, -h * 0.6, 0, -h * 0.26)
      path.bezierCurveTo(w * 0.08, -h * 0.6, w * 0.5, -h * 0.56, w * 0.5, -h * 0.18)
      path.bezierCurveTo(w * 0.5, h * 0.08, w * 0.2, h * 0.3, 0, h * 0.5)
      path.closePath()
      break
    case 'bubble': {
      // Un rectángulo redondeado con el pico abajo a la izquierda, de una sola pieza.
      const r = short * 0.18
      const bottom = h * 0.28
      path.moveTo(-w / 2 + r, -h / 2)
      path.arcTo(w / 2, -h / 2, w / 2, bottom, r)
      path.arcTo(w / 2, bottom, -w / 2, bottom, r)
      path.lineTo(-w * 0.1, bottom)
      path.lineTo(-w * 0.28, h / 2)
      path.lineTo(-w * 0.26, bottom)
      path.arcTo(-w / 2, bottom, -w / 2, -h / 2, r)
      path.arcTo(-w / 2, -h / 2, w / 2, -h / 2, r)
      path.closePath()
      break
    }
    default:
      path.rect(-w / 2, -h / 2, w, h)
  }
  return path
}

/** Segundo en que se enseña una forma animada cuando está quieta (miniaturas). */
const REST_AT = 1.4

/** El trazado deformado y recortado; sin nada de eso, el trazado tal cual. */
function finalPath(shape: Shape, w: number, h: number, unit: number, time: number): Path2D {
  const start = shape.trimStart ?? 0
  const end = shape.trimEnd ?? 1
  const trim = start > 0 || end < 1
  if (!trim && !deforms(shape)) return shapePath(shape.kind, w, h, shape)
  // Las mismas órdenes, apuntadas como puntos para poder trabajarlas.
  const recorder = new Recorder()
  shapePath(shape.kind, w, h, shape, recorder as unknown as Path2D)
  let lines = deforms(shape) ? deform(recorder.lines, shape, unit, time) : recorder.lines
  // El círculo se traza desde la derecha: se corre para que empiece arriba.
  const top = shape.kind === 'circle' || shape.kind === 'ring' ? 0.75 : 0
  if (trim) lines = trimmed(lines, start, end, (shape.trimOffset ?? 0) + top)
  const path = new Path2D()
  for (const line of lines) {
    line.points.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)))
    if (line.closed) path.closePath()
  }
  return path
}

interface Pose {
  dx: number
  dy: number
  sx: number
  sy: number
  turn: number
  alpha: number
  /** Parte ya dibujada, de 0 a 1. */
  drawn: number
}

/** Dónde está la forma a los `t` segundos; `length` es lo que dura su capa. */
function movedAt(anim: string, t: number, length: number): Pose {
  const pose: Pose = { dx: 0, dy: 0, sx: 1, sy: 1, turn: 0, alpha: 1, drawn: 1 }
  const s = Math.sin
  if (anim === 'gira') pose.turn = t * Math.PI * 0.5
  else if (anim === 'late') pose.sx = pose.sy = 1 + 0.16 * Math.max(0, s(t * 5)) ** 3
  else if (anim === 'flota') pose.dy = 0.025 * s(t * 2)
  else if (anim === 'dibuja') pose.drawn = Math.min(1, (t % 3) / 1.3)
  else if (anim === 'rebota') {
    const jump = Math.abs(s(t * 3.6))
    pose.dy = -0.09 * jump
    pose.sy = 1 - 0.16 * (1 - jump) ** 4
    pose.sx = 2 - pose.sy
  } else if (anim === 'respira') pose.sx = pose.sy = 1 + 0.07 * s(t * 1.8)
  else if (anim === 'tiembla') {
    pose.dx = 0.006 * s(t * 47)
    pose.dy = 0.005 * s(t * 59 + 1)
    pose.turn = 0.05 * s(t * 41)
  } else if (anim === 'balancea') pose.turn = 0.28 * s(t * 2.6)
  else if (anim === 'parpadea') pose.alpha = 0.25 + 0.75 * Math.min(1, Math.max(0, 0.5 + 3 * s(t * 5.5)))
  else if (anim === 'gelatina') {
    const k = 0.16 * s(t * 9) * (0.35 + 0.65 * Math.max(0, s(t * 2.1)))
    pose.sx = 1 + k
    pose.sy = 1 - k
  } else if (anim === 'aparece') {
    const into = Math.min(1, t / 0.7)
    // Entra pasándose un poco y, al final de la capa, se encoge.
    const pop = into >= 1 ? 1 : 1 - 2 ** (-8 * into) * Math.cos(into * 11)
    const away = length > 0 ? Math.max(0, Math.min(1, (length - t) / 0.4)) : 1
    pose.sx = pose.sy = Math.max(0.001, pop * away)
    pose.alpha = Math.min(1, into * 3) * away
  }
  return pose
}

export function drawShape(g: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D, title: Title, size: Size, time?: number, length = 0): void {
  const shape = title.shape!
  const unit = size.height
  const path = finalPath(shape, shape.width * unit, shape.height * unit, unit, time ?? REST_AT)
  const filled = shape.fill !== false
  const line = Math.max(1, (shape.stroke ?? 0.008) * unit)
  const t = time ?? REST_AT
  const pose = shape.anim ? movedAt(shape.anim, t, time === undefined ? 0 : length) : undefined
  const traced = shape.anim === 'dibuja' && !filled && (shape.kind === 'custom' || shape.kind === 'free')

  const paint = () => {
    if (title.glow) {
      g.shadowColor = title.glow
      g.shadowBlur = unit * 0.05
    } else if (shape.shadow) {
      g.shadowColor = 'rgb(0 0 0 / 0.38)'
      g.shadowBlur = unit * 0.09 * shape.shadow
      g.shadowOffsetY = unit * 0.035 * shape.shadow
    } else if (!title.flat) {
      g.shadowColor = 'rgb(0 0 0 / 0.5)'
      g.shadowBlur = unit * 0.02
      g.shadowOffsetY = unit * 0.008
    }
    let fill: string | CanvasGradient = title.color
    if (shape.color2) {
      const half = (shape.height * unit) / 2
      fill = g.createLinearGradient(-half, -half, half, half)
      fill.addColorStop(0, title.color)
      fill.addColorStop(1, shape.color2)
    }
    if (filled) {
      if (shape.paint) fillPaint(g, path, shape, title.color, shape.width * unit, shape.height * unit, t)
      else {
        g.fillStyle = fill
        g.fill(path, shape.fillRule ?? 'nonzero')
      }
      // La sombra ya está puesta: el borde no la repite.
      g.shadowColor = 'transparent'
      const image = shape.photo ? picture(shape.photo) : undefined
      if (image) {
        const w = shape.width * unit
        const h = shape.height * unit
        const scale = Math.max(w / image.width, h / image.height) * (shape.photoZoom ?? 1)
        const wide = image.width * scale
        const tall = image.height * scale
        g.save()
        g.clip(path)
        g.drawImage(image, -wide / 2 - (wide - w) * (shape.photoX ?? 0), -tall / 2 - (tall - h) * (shape.photoY ?? 0), wide, tall)
        g.restore()
      }
    }
    if (title.outline || !filled) {
      g.strokeStyle = title.outline ?? fill
      g.lineWidth = line
      g.lineJoin = 'round'
      g.lineCap = 'round'
      if ((shape.dashGap ?? 0) > 0) {
        // Con largo 0 y punta redonda, cada raya es un punto del grueso del borde.
        g.setLineDash([line * Math.max(0.01, shape.dashLength ?? 0), line * shape.dashGap!])
        g.lineDashOffset = -line * (shape.dashOffset ?? 0)
      } else if (shape.dash) g.setLineDash([line * 2.4, line * 2.2])
      // Una línea libre que «se dibuja» avanza por su recorrido.
      else if (traced && pose!.drawn < 1) {
        const long = customLength(shape, shape.width * unit, shape.height * unit)
        g.setLineDash([long * Math.max(0.001, pose!.drawn), long * 2])
      }
      g.stroke(path)
      g.setLineDash([])
      g.lineDashOffset = 0
      if (shape.double) {
        g.save()
        g.scale(0.82, 0.82)
        g.stroke(path)
        g.restore()
      }
    }
  }

  g.save()
  g.translate(title.x * size.width + (pose?.dx ?? 0) * unit, title.y * size.height + (pose?.dy ?? 0) * unit)
  g.rotate(((shape.turn ?? 0) * Math.PI) / 180 + (pose?.turn ?? 0))
  if (pose) {
    g.scale(pose.sx, pose.sy)
    g.globalAlpha *= pose.alpha
    if (pose.drawn < 1 && !traced) {
      // Se descubre como las agujas de un reloj: vale para cualquier forma.
      const far = (shape.width + shape.height) * unit
      g.beginPath()
      g.moveTo(0, 0)
      g.arc(0, 0, far, -Math.PI / 2, -Math.PI / 2 + Math.max(0.001, pose.drawn) * Math.PI * 2)
      g.closePath()
      g.clip()
    }
  }
  if (shape.anim === 'eco') {
    for (const k of [0, 1 / 3, 2 / 3]) {
      const p = (t / 1.8 + k) % 1
      g.save()
      g.scale(1 + p * 0.7, 1 + p * 0.7)
      g.globalAlpha *= (1 - p) * 0.55
      paint()
      g.restore()
    }
  }
  const copies = Math.max(1, Math.min(60, Math.round(shape.repeatCount ?? 1)))
  if (copies === 1) paint()
  else {
    const base = g.globalAlpha
    // La primera queda encima: se pinta desde la última.
    for (let i = copies - 1; i >= 0; i--) {
      g.save()
      g.translate((shape.repeatX ?? 0.06) * unit * i, (shape.repeatY ?? 0) * unit * i)
      g.rotate((((shape.repeatRotate ?? 0) * Math.PI) / 180) * i)
      const grow = Math.max(0.001, (shape.repeatScale ?? 1) ** i)
      g.scale(grow, grow)
      g.globalAlpha = base * (1 + ((shape.repeatOpacity ?? 1) - 1) * (i / (copies - 1)))
      paint()
      g.restore()
    }
  }
  g.restore()
}
