/** Más fondos animados. `colors`: base y tres colores de la paleta. */

type G = OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D
type Background = (g: G, colors: [string, string, string, string], t: number, W: number, H: number) => void

const TAU = Math.PI * 2
const clamp = (v: number) => Math.max(0, Math.min(1, v))
const hash = (n: number) => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453
  return v - Math.floor(v)
}
const rgba = (hex: string, alpha: number) => {
  const part = (at: number) => parseInt(hex.slice(at, at + 2), 16)
  return `rgba(${part(1)}, ${part(3)}, ${part(5)}, ${clamp(alpha)})`
}
function fill(g: G, color: string | CanvasGradient, W: number, H: number): void {
  g.fillStyle = color
  g.fillRect(0, 0, W, H)
}
function glow(g: G, x: number, y: number, r: number, color: string, alpha: number): void {
  const gradient = g.createRadialGradient(x, y, 0, x, y, r)
  gradient.addColorStop(0, rgba(color, alpha))
  gradient.addColorStop(1, rgba(color, 0))
  g.fillStyle = gradient
  g.fillRect(x - r, y - r, r * 2, r * 2)
}
const dot = (g: G, x: number, y: number, r: number, color: string) => {
  g.beginPath()
  g.arc(x, y, Math.max(0, r), 0, TAU)
  g.fillStyle = color
  g.fill()
}

/** Una mancha que cambia de forma, difuminada. */
function drop(g: G, x: number, y: number, r: number, color: string, seed: number, t: number): void {
  const points = 9
  const at = (i: number) => {
    const angle = (i / points) * TAU
    const radius = r * (1 + 0.28 * Math.sin(t * (0.6 + hash(seed + i) * 0.7) + hash(seed * 3 + i) * TAU))
    return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius] as const
  }
  g.beginPath()
  const first = at(0)
  const last = at(points - 1)
  g.moveTo((first[0] + last[0]) / 2, (first[1] + last[1]) / 2)
  for (let i = 0; i < points; i++) {
    const now = at(i)
    const next = at((i + 1) % points)
    g.quadraticCurveTo(now[0], now[1], (now[0] + next[0]) / 2, (now[1] + next[1]) / 2)
  }
  g.fillStyle = color
  g.fill()
}

export const BACKGROUNDS: Record<string, Background> = {
  // Nubes grandes de color que se mueven despacio, de borde a borde.
  'bg-nube': (g, [base, a, b, c], t, W, H) => {
    fill(g, base, W, H)
    const s = Math.max(W, H)
    glow(g, W * (0.12 + 0.1 * Math.sin(t * 0.5)), H * (0.28 + 0.08 * Math.cos(t * 0.4)), s * 0.42, a, 0.95)
    glow(g, W * (0.72 + 0.12 * Math.cos(t * 0.35)), H * (0.74 + 0.08 * Math.sin(t * 0.55)), s * 0.46, b, 0.95)
    glow(g, W * (0.88 + 0.08 * Math.sin(t * 0.45)), H * (0.08 + 0.06 * Math.sin(t * 0.3)), s * 0.34, c, 0.9)
    glow(g, W * (0.18 + 0.08 * Math.cos(t * 0.6)), H * (0.98 + 0.04 * Math.sin(t * 0.4)), s * 0.3, c, 0.6)
  },
  // La misma nube recogida en el centro, sobre un color claro.
  'bg-nubeclara': (g, [base, a, b, c], t, W, H) => {
    fill(g, base, W, H)
    const s = Math.min(W, H)
    glow(g, W * (0.42 + 0.08 * Math.sin(t * 0.7)), H * (0.34 + 0.05 * Math.cos(t * 0.5)), s * 0.72, a, 0.9)
    glow(g, W * (0.66 + 0.07 * Math.cos(t * 0.6)), H * (0.64 + 0.05 * Math.sin(t * 0.8)), s * 0.7, b, 0.9)
    glow(g, W * (0.28 + 0.06 * Math.sin(t * 0.9)), H * (0.56 + 0.05 * Math.cos(t * 0.6)), s * 0.55, a, 0.8)
    glow(g, W * (0.78 + 0.05 * Math.sin(t * 0.5)), H * 0.32, s * 0.45, c, 0.7)
  },
  'bg-papel': (g, [base], _t, W, H) => fill(g, base, W, H),
  // Fondo claro con gotas de color que se funden: el de los anuncios de aplicaciones.
  'bg-liquid': (g, [base, a, b, c], t, W, H) => {
    fill(g, base, W, H)
    const s = Math.min(W, H)
    g.save()
    g.filter = `blur(${s * 0.045}px)`
    ;[a, b, c, a].forEach((color, i) => {
      const x = W * (0.5 + 0.55 * Math.sin(t * (0.23 + i * 0.07) + i * 1.9))
      const y = H * (0.5 + 0.55 * Math.cos(t * (0.19 + i * 0.05) + i * 2.6))
      drop(g, x, y, s * (0.3 + 0.07 * i), rgba(color, 0.9), i + 1, t * 1.5)
    })
    g.restore()
  },
  // Noche con luz de color que sube desde abajo.
  'bg-liquidnight': (g, [base, a, b], t, W, H) => {
    fill(g, base, W, H)
    const s = Math.min(W, H)
    g.save()
    g.filter = `blur(${s * 0.09}px)`
    drop(g, W * (0.28 + 0.12 * Math.sin(t * 0.5)), H * 1.04, s * 0.46, rgba(a, 0.95), 2, t)
    drop(g, W * (0.75 + 0.1 * Math.cos(t * 0.4)), H * 1.1, s * 0.52, rgba(a, 0.85), 5, t)
    drop(g, W * (0.55 + 0.2 * Math.sin(t * 0.3)), H * 0.98, s * 0.3, rgba(b, 0.7), 9, t)
    g.restore()
    const step = s / 24
    g.fillStyle = rgba(a, 0.16)
    for (let y = step / 2; y < H; y += step) for (let x = step / 2; x < W; x += step) g.fillRect(x, y, 2.4, 2.4)
  },
  // Puntos en rejilla con anillos de luz que se abren desde el centro.
  'bg-matrix': (g, [base, a], t, W, H) => {
    fill(g, base, W, H)
    const step = Math.min(W, H) / 38
    const far = Math.hypot(W, H) / 2
    const rings = [0, 1, 2].map((i) => ((t * 0.42 + i / 3) % 1) * far * 1.2)
    glow(g, W / 2, H / 2, Math.min(W, H) * 0.5, a, 0.16)
    g.fillStyle = a
    for (let y = step / 2; y < H; y += step) {
      for (let x = step / 2; x < W; x += step) {
        const d = Math.hypot(x - W / 2, y - H / 2)
        let near = 0
        for (const r of rings) near = Math.max(near, 1 - Math.abs(d - r) / (step * 3))
        g.globalAlpha = 0.14 + Math.max(0, near) * 0.8
        const s = step * (0.16 + Math.max(0, near) * 0.22)
        g.fillRect(x - s / 2, y - s / 2, s, s)
      }
    }
    g.globalAlpha = 1
  },
  'bg-stripes': (g, [base, a, b], t, W, H) => {
    fill(g, base, W, H)
    const step = Math.min(W, H) / 7
    g.save()
    g.translate(W / 2, H / 2)
    g.rotate(-0.55)
    const far = Math.hypot(W, H)
    for (let i = -Math.ceil(far / step); i <= far / step; i++) {
      g.fillStyle = rgba(i % 2 ? a : b, 0.55)
      g.fillRect(i * step * 2 + ((t * step * 0.5) % (step * 2)), -far, step * 0.8, far * 2)
    }
    g.restore()
  },
  'bg-waves': (g, [base, a, b, c], t, W, H) => {
    fill(g, base, W, H)
    ;[a, b, c, a].forEach((color, k) => {
      g.beginPath()
      g.moveTo(0, H)
      for (let x = 0; x <= W; x += W / 80) {
        const y = H * (0.38 + k * 0.15) + Math.sin((x / W) * (5 + k) + t * (0.8 + k * 0.25) + k * 2) * H * 0.07
        g.lineTo(x, y)
      }
      g.lineTo(W, H)
      g.closePath()
      g.fillStyle = rgba(color, 0.55)
      g.fill()
    })
  },
  'bg-starfield': (g, [base, a, b], t, W, H) => {
    fill(g, base, W, H)
    glow(g, W / 2, H / 2, Math.max(W, H) * 0.55, a, 0.35)
    for (let i = 0; i < 260; i++) {
      const angle = hash(i) * TAU
      const p = (hash(i + 7) + t * (0.08 + hash(i + 3) * 0.1)) % 1
      const far = p * p * Math.hypot(W, H) * 0.62
      dot(g, W / 2 + Math.cos(angle) * far, H / 2 + Math.sin(angle) * far, (0.4 + p * 2.6) * (H / 500), rgba(i % 7 ? '#ffffff' : b, p))
    }
  },
  'bg-bokeh': (g, [base, a, b, c], t, W, H) => {
    fill(g, base, W, H)
    for (let i = 0; i < 42; i++) {
      const x = ((hash(i) + t * (0.006 + hash(i + 1) * 0.014)) % 1) * W * 1.2 - W * 0.1
      const y = hash(i + 2) * H + Math.sin(t * 0.5 + i) * H * 0.03
      const r = H * (0.03 + hash(i + 3) * 0.11)
      const color = [a, b, c][i % 3]
      dot(g, x, y, r, rgba(color, 0.16 + 0.1 * Math.sin(t * 1.3 + i)))
      g.beginPath()
      g.arc(x, y, r, 0, TAU)
      g.strokeStyle = rgba(color, 0.3)
      g.lineWidth = Math.max(1, H / 600)
      g.stroke()
    }
  },
  'bg-hexagons': (g, [base, a, b], t, W, H) => {
    fill(g, base, W, H)
    const r = Math.min(W, H) / 12
    const w = Math.sqrt(3) * r
    for (let row = -1; row * r * 1.5 < H + r; row++)
      for (let col = -1; col * w < W + w; col++) {
        const x = col * w + (row % 2 ? w / 2 : 0)
        const y = row * r * 1.5
        const light = Math.max(0, Math.sin((x + y) / (r * 5) - t * 1.6))
        g.beginPath()
        for (let k = 0; k < 6; k++) {
          const angle = (k / 6) * TAU + Math.PI / 6
          g.lineTo(x + Math.cos(angle) * r * 0.93, y + Math.sin(angle) * r * 0.93)
        }
        g.closePath()
        g.fillStyle = rgba(light > 0.6 ? b : a, 0.08 + light ** 4 * 0.6)
        g.fill()
      }
  },
  'bg-synthwave': (g, [base, a, b, c], t, W, H) => {
    const sky = g.createLinearGradient(0, 0, 0, H * 0.62)
    sky.addColorStop(0, base)
    sky.addColorStop(1, a)
    fill(g, sky, W, H)
    const horizon = H * 0.6
    const r = H * 0.26
    g.save()
    g.beginPath()
    g.rect(0, 0, W, horizon)
    g.clip()
    const sun = g.createLinearGradient(0, horizon - r * 2, 0, horizon)
    sun.addColorStop(0, c)
    sun.addColorStop(1, b)
    glow(g, W / 2, horizon - r * 0.7, r * 2.4, b, 0.5)
    g.beginPath()
    g.arc(W / 2, horizon - r * 0.7, r, 0, TAU)
    g.fillStyle = sun
    g.fill()
    for (let i = 0; i < 7; i++) {
      g.fillStyle = sky
      g.fillRect(W / 2 - r, horizon - r * 0.9 + i * r * 0.17 + ((t * 8) % (r * 0.17)), r * 2, 1 + i * (H / 420))
    }
    g.restore()
    g.fillStyle = base
    g.fillRect(0, horizon, W, H - horizon)
    g.strokeStyle = rgba(b, 0.85)
    g.lineWidth = Math.max(1, H / 480)
    for (let i = 0; i < 12; i++) {
      const p = ((i + ((t * 1.2) % 1)) / 12) ** 2.4
      g.beginPath()
      g.moveTo(0, horizon + p * (H - horizon))
      g.lineTo(W, horizon + p * (H - horizon))
      g.stroke()
    }
    for (let i = -14; i <= 14; i++) {
      g.beginPath()
      g.moveTo(W / 2 + (i * W) / 70, horizon)
      g.lineTo(W / 2 + (i * W) / 8, H)
      g.stroke()
    }
  },
  'bg-triangles': (g, [base, a, b, c], t, W, H) => {
    fill(g, base, W, H)
    const s = Math.min(W, H) / 6
    const tall = s * 0.866
    for (let row = 0; row * tall < H; row++)
      for (let col = -1; col * (s / 2) < W; col++) {
        const up = (row + col) % 2 === 0
        const x = col * (s / 2)
        const y = row * tall
        g.beginPath()
        g.moveTo(x, up ? y + tall : y)
        g.lineTo(x + s / 2, up ? y : y + tall)
        g.lineTo(x + s, up ? y + tall : y)
        g.closePath()
        const k = Math.floor(hash(row * 91 + col) * 3)
        g.fillStyle = rgba([a, b, c][k], 0.12 + 0.5 * Math.max(0, Math.sin(t * 0.9 + hash(row * 7 + col * 13) * TAU)) ** 2)
        g.fill()
      }
  },
  'bg-tunnel': (g, [base, a, b], t, W, H) => {
    fill(g, base, W, H)
    const cx = W / 2 + Math.sin(t * 0.5) * W * 0.04
    const cy = H / 2 + Math.cos(t * 0.7) * H * 0.04
    for (let i = 16; i >= 0; i--) {
      const p = ((i + ((t * 1.4) % 1)) / 16) ** 2
      const w = W * 1.4 * p
      const h = H * 1.4 * p
      g.save()
      g.translate(cx, cy)
      g.rotate(t * 0.12 + i * 0.07)
      g.strokeStyle = rgba(i % 2 ? a : b, 0.2 + p)
      g.lineWidth = Math.max(1, p * H * 0.02)
      g.strokeRect(-w / 2, -h / 2, w, h)
      g.restore()
    }
  },
  'bg-sunrays': (g, [base, a, b], t, W, H) => {
    fill(g, base, W, H)
    const far = Math.hypot(W, H)
    for (let i = 0; i < 24; i += 2) {
      g.beginPath()
      g.moveTo(W / 2, H / 2)
      g.arc(W / 2, H / 2, far, (i / 24) * TAU + t * 0.18, ((i + 1) / 24) * TAU + t * 0.18)
      g.closePath()
      g.fillStyle = rgba(a, 0.4)
      g.fill()
    }
    glow(g, W / 2, H / 2, far * 0.4, b, 0.75)
  },
  'bg-constellation': (g, [base, a, b], t, W, H) => {
    fill(g, base, W, H)
    glow(g, W * 0.7, H * 0.3, Math.max(W, H) * 0.5, a, 0.3)
    const points = Array.from({ length: 54 }, (_, i): [number, number] => [
      (hash(i) + 0.03 * Math.sin(t * (0.4 + hash(i + 5)) + i)) * W,
      (hash(i + 1) + 0.03 * Math.cos(t * (0.3 + hash(i + 9)) + i * 2)) * H,
    ])
    const near = Math.min(W, H) * 0.24
    g.lineWidth = Math.max(1, H / 600)
    for (let i = 0; i < points.length; i++)
      for (let k = i + 1; k < points.length; k++) {
        const d = Math.hypot(points[i][0] - points[k][0], points[i][1] - points[k][1])
        if (d > near) continue
        g.beginPath()
        g.moveTo(...points[i])
        g.lineTo(...points[k])
        g.strokeStyle = rgba(b, (1 - d / near) * 0.7)
        g.stroke()
      }
    for (const [x, y] of points) dot(g, x, y, H / 230, rgba('#ffffff', 0.85))
  },
  'bg-squares': (g, [base, a, b, c], t, W, H) => {
    fill(g, base, W, H)
    for (let i = 0; i < 28; i++) {
      const side = H * (0.04 + hash(i) * 0.14)
      const y = H * 1.2 - (((hash(i + 1) + t * (0.03 + hash(i + 2) * 0.05)) % 1) * H * 1.4)
      g.save()
      g.translate(hash(i + 3) * W, y)
      g.rotate(t * (hash(i + 4) - 0.5) + i)
      g.beginPath()
      g.roundRect(-side / 2, -side / 2, side, side, side * 0.22)
      g.fillStyle = rgba([a, b, c][i % 3], 0.35)
      g.fill()
      g.restore()
    }
  },
  'bg-rain': (g, [base, a], t, W, H) => {
    const sky = g.createLinearGradient(0, 0, 0, H)
    sky.addColorStop(0, base)
    sky.addColorStop(1, a)
    fill(g, sky, W, H)
    g.lineCap = 'round'
    for (let i = 0; i < 170; i++) {
      const speed = 1.1 + hash(i) * 1.3
      const y = ((hash(i + 1) + t * speed) % 1) * H * 1.2 - H * 0.1
      const x = hash(i + 2) * W * 1.2 - y * 0.18
      const length = H * (0.025 + hash(i + 3) * 0.05)
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(x - length * 0.18, y + length)
      g.strokeStyle = rgba('#e6f6ff', 0.25 + hash(i + 4) * 0.5)
      g.lineWidth = Math.max(1, H / 420)
      g.stroke()
    }
  },
  'bg-snow': (g, [base, a], t, W, H) => {
    const sky = g.createLinearGradient(0, 0, 0, H)
    sky.addColorStop(0, base)
    sky.addColorStop(1, a)
    fill(g, sky, W, H)
    for (let i = 0; i < 200; i++) {
      const speed = 0.05 + hash(i) * 0.1
      const y = ((hash(i + 1) + t * speed) % 1) * H * 1.1 - H * 0.05
      const x = hash(i + 2) * W + Math.sin(t * (0.6 + hash(i + 3)) + i) * H * 0.03
      dot(g, x, y, H * (0.002 + hash(i + 4) * 0.007), rgba('#ffffff', 0.35 + hash(i + 5) * 0.55))
    }
  },
  'bg-confetti': (g, [base, a, b, c], t, W, H) => {
    fill(g, base, W, H)
    for (let i = 0; i < 120; i++) {
      const y = ((hash(i + 1) + t * (0.09 + hash(i) * 0.14)) % 1) * H * 1.15 - H * 0.08
      const size = H * (0.012 + hash(i + 3) * 0.018)
      g.save()
      g.translate(hash(i + 2) * W + Math.sin(t + i) * H * 0.025, y)
      g.rotate(t * (2 + hash(i + 4) * 4) + i)
      g.scale(1, Math.abs(Math.sin(t * 3 + i)) * 0.8 + 0.2)
      g.fillStyle = [a, b, c, '#ffffff'][i % 4]
      g.fillRect(-size / 2, -size, size, size * 2)
      g.restore()
    }
  },
  'bg-blobs': (g, [base, a, b, c], t, W, H) => {
    fill(g, base, W, H)
    ;[a, b, c].forEach((color, k) => {
      const cx = W * (0.2 + k * 0.3 + 0.12 * Math.sin(t * 0.35 + k * 2))
      const cy = H * (0.5 + 0.28 * Math.cos(t * 0.28 + k * 2.6))
      const r = Math.min(W, H) * (0.3 + k * 0.04)
      g.beginPath()
      for (let i = 0; i <= 72; i++) {
        const angle = (i / 72) * TAU
        const wobble = 1 + 0.16 * Math.sin(angle * 3 + t * 1.1 + k) + 0.1 * Math.sin(angle * 5 - t * 0.8)
        g.lineTo(cx + Math.cos(angle) * r * wobble, cy + Math.sin(angle) * r * wobble)
      }
      g.closePath()
      g.fillStyle = rgba(color, 0.72)
      g.fill()
    })
  },
  'bg-checker': (g, [base, a], t, W, H) => {
    fill(g, base, W, H)
    const s = Math.min(W, H) / 8
    const shift = (t * s * 0.6) % (s * 2)
    g.fillStyle = rgba(a, 0.4)
    for (let y = -2; y * s < H + s * 2; y++)
      for (let x = -2; x * s < W + s * 2; x++)
        if ((x + y) % 2 === 0) g.fillRect(x * s + shift, y * s + shift, s, s)
  },
  'bg-rings': (g, [base, a, b, c], t, W, H) => {
    fill(g, base, W, H)
    const far = Math.hypot(W, H) * 0.55
    for (let i = 14; i > 0; i--) {
      const p = ((i + ((t * 0.7) % 1)) / 14)
      dot(g, W / 2, H / 2, far * p, rgba([a, b, c][(((i - Math.floor(t * 0.7)) % 3) + 3) % 3], 0.5 * (1 - p * 0.5)))
    }
  },
  'bg-soundwave': (g, [base, a, b], t, W, H) => {
    fill(g, base, W, H)
    glow(g, W / 2, H / 2, Math.max(W, H) * 0.45, a, 0.35)
    const bars = 72
    const step = W / bars
    for (let i = 0; i < bars; i++) {
      const wave = Math.abs(Math.sin(i * 0.31 + t * 3.1) * Math.sin(i * 0.13 - t * 1.7) + 0.35 * Math.sin(i * 0.9 + t * 6))
      const tall = H * (0.04 + wave * 0.42) * Math.sin(((i + 1) / (bars + 1)) * Math.PI)
      g.beginPath()
      g.roundRect(i * step + step * 0.2, H / 2 - tall / 2, step * 0.6, tall, step * 0.3)
      g.fillStyle = i % 2 ? a : b
      g.fill()
    }
  },
}
