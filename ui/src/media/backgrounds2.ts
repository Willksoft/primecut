/** Fondos de la segunda tanda. `colors`: base y tres colores de la paleta. */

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
const fill = (g: G, color: string | CanvasGradient, W: number, H: number) => {
  g.fillStyle = color
  g.fillRect(0, 0, W, H)
}
const glow = (g: G, x: number, y: number, r: number, color: string, alpha: number) => {
  if (r <= 0) return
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
const sky = (g: G, top: string, bottom: string, W: number, H: number) => {
  const gradient = g.createLinearGradient(0, 0, 0, H)
  gradient.addColorStop(0, top)
  gradient.addColorStop(1, bottom)
  fill(g, gradient, W, H)
}

export const BACKGROUNDS2: Record<string, Background> = {
  // Cordilleras en capas que pasan a distinta velocidad.
  'bg-mountains': (g, [base, a, b, c], t, W, H) => {
    sky(g, base, a, W, H)
    glow(g, W * 0.7, H * 0.32, Math.min(W, H) * 0.35, c, 0.9)
    dot(g, W * 0.7, H * 0.32, Math.min(W, H) * 0.07, c)
    for (let layer = 0; layer < 4; layer++) {
      const level = H * (0.52 + layer * 0.12)
      const high = H * (0.2 - layer * 0.025)
      g.beginPath()
      g.moveTo(0, H)
      for (let i = 0; i <= 60; i++) {
        const x = (i / 60) * W
        const at = (x / Math.min(W, H)) * (2.2 + layer * 0.5) + t * 0.03 * (layer + 1) + layer * 7
        const n = Math.floor(at)
        const k = at - n
        const peak = hash(n + layer * 31) * (1 - k) + hash(n + 1 + layer * 31) * k
        g.lineTo(x, level - peak * high)
      }
      g.lineTo(W, H)
      g.fillStyle = rgba(b, 0.35 + layer * 0.21)
      g.fill()
    }
  },
  // Ciudad de noche con ventanas que se encienden y se apagan.
  'bg-city': (g, [base, a, b, c], t, W, H) => {
    sky(g, base, a, W, H)
    const unit = Math.min(W, H) / 60
    for (let i = 0; i < 70; i++) dot(g, hash(i) * W, hash(i + 99) * H * 0.5, unit * 0.08 * (1 + Math.sin(t * 2 + i)), 'rgba(255,255,255,0.7)')
    for (let row = 0; row < 2; row++) {
      let x = -((t * (6 + row * 10) * unit * 0.1) % (unit * 14))
      for (let i = 0; x < W + unit * 14; i++) {
        const seed = i + Math.floor((t * (6 + row * 10) * unit * 0.1) / (unit * 14)) + row * 500
        const wide = unit * (5 + hash(seed) * 6)
        const tall = H * (0.18 + hash(seed + 7) * 0.3) * (row ? 0.8 : 1.15)
        g.fillStyle = row ? b : rgba(b, 0.55)
        g.fillRect(x, H - tall, wide, tall)
        if (row)
          for (let wx = x + unit; wx < x + wide - unit; wx += unit * 1.6)
            for (let wy = H - tall + unit; wy < H - unit; wy += unit * 2) {
              if (hash(wx * 3.1 + wy + Math.floor(t * 0.6 + hash(wx + wy) * 5)) > 0.62) {
                g.fillStyle = rgba(c, 0.85)
                g.fillRect(wx, wy, unit * 0.7, unit * 1)
              }
            }
        x += wide + unit * 0.6
      }
    }
  },
  // Figuras geométricas sueltas, al estilo de los años ochenta.
  'bg-memphis': (g, [base, a, b, c], t, W, H) => {
    fill(g, base, W, H)
    const unit = Math.min(W, H) / 18
    const cols = Math.ceil(W / (unit * 3.4)) + 1
    const rows = Math.ceil(H / (unit * 3.4)) + 1
    for (let i = 0; i < cols * rows; i++) {
      const x = (i % cols) * unit * 3.4 + (hash(i) - 0.5) * unit * 2
      const y = Math.floor(i / cols) * unit * 3.4 + (hash(i + 3) - 0.5) * unit * 2
      const kind = Math.floor(hash(i + 11) * 5)
      g.save()
      g.translate(x, y + Math.sin(t * 1.3 + i) * unit * 0.25)
      g.rotate(hash(i + 5) * TAU + t * 0.25 * (i % 2 ? 1 : -1))
      g.strokeStyle = g.fillStyle = [a, b, c][i % 3]
      g.lineWidth = unit * 0.28
      g.lineCap = 'round'
      g.beginPath()
      if (kind === 0) g.arc(0, 0, unit * 0.7, 0, TAU)
      else if (kind === 1) {
        g.moveTo(0, -unit)
        g.lineTo(unit * 0.9, unit * 0.6)
        g.lineTo(-unit * 0.9, unit * 0.6)
        g.closePath()
      } else if (kind === 2) for (let n = 0; n <= 24; n++) g.lineTo((n / 24 - 0.5) * unit * 2.4, Math.sin((n / 24) * TAU * 2) * unit * 0.35)
      else if (kind === 3) {
        g.moveTo(-unit * 0.7, 0)
        g.lineTo(unit * 0.7, 0)
        g.moveTo(0, -unit * 0.7)
        g.lineTo(0, unit * 0.7)
      } else g.arc(0, 0, unit * 0.8, 0, Math.PI)
      if (kind === 4) g.fill()
      else g.stroke()
      g.restore()
    }
  },
  // Cintas anchas que ondean de lado a lado.
  'bg-ribbonflow': (g, [base, a, b, c], t, W, H) => {
    fill(g, base, W, H)
    ;[a, b, c, a, b].forEach((color, i) => {
      const middle = H * (0.16 + i * 0.17)
      const thick = H * 0.085
      const wave = (x: number, shift: number) => middle + Math.sin((x / W) * TAU * (1 + i * 0.18) + t * (0.5 + i * 0.12) + shift) * H * 0.07
      g.beginPath()
      for (let n = 0; n <= 50; n++) g.lineTo((n / 50) * W, wave((n / 50) * W, 0))
      for (let n = 50; n >= 0; n--) g.lineTo((n / 50) * W, wave((n / 50) * W, 0.9) + thick)
      const paint = g.createLinearGradient(0, 0, W, 0)
      paint.addColorStop(0, rgba(color, 0.95))
      paint.addColorStop(1, rgba([a, b, c][(i + 1) % 3], 0.75))
      g.fillStyle = paint
      g.fill()
    })
  },
  // Galaxia en espiral que gira.
  'bg-galaxy': (g, [base, a, b, c], t, W, H) => {
    fill(g, base, W, H)
    const long = Math.max(W, H) * 0.6
    glow(g, W / 2, H / 2, long * 0.8, a, 0.35)
    for (let i = 0; i < 900; i++) {
      const far = hash(i) ** 0.7
      const arm = (i % 3) * (TAU / 3)
      const angle = arm + far * 5 + t * 0.12 + (hash(i + 7) - 0.5) * 0.7
      const x = W / 2 + Math.cos(angle) * far * long
      const y = H / 2 + Math.sin(angle) * far * long * 0.62
      dot(g, x, y, (Math.min(W, H) / 400) * (0.5 + hash(i + 13) * 1.6), rgba([c, b, '#ffffff'][i % 3], 0.4 + 0.6 * (1 - far)))
    }
    glow(g, W / 2, H / 2, long * 0.22, '#ffffff', 0.9)
  },
  // Brasas que suben desde abajo.
  'bg-embers': (g, [base, a, b, c], t, W, H) => {
    sky(g, base, a, W, H)
    glow(g, W / 2, H * 1.08, Math.max(W, H) * 0.55, b, 0.85)
    const unit = Math.min(W, H) / 200
    for (let i = 0; i < 160; i++) {
      const speed = 0.05 + hash(i + 3) * 0.13
      const life = (hash(i) + t * speed) % 1
      const x = hash(i + 7) * W + Math.sin(t * 1.5 + i) * unit * 12 * life
      const y = H * (1.04 - life * 1.1)
      const r = unit * (0.6 + hash(i + 11) * 2.2) * (1 - life * 0.6)
      glow(g, x, y, r * 4, b, 0.5 * (1 - life))
      dot(g, x, y, r, rgba(c, 1 - life))
    }
  },
  // Gotas de color que se juntan y se separan, como una lámpara de lava.
  'bg-lava': (g, [base, a, b, c], t, W, H) => {
    fill(g, base, W, H)
    const s = Math.min(W, H)
    for (let i = 0; i < 9; i++) {
      const x = W * (0.12 + hash(i) * 0.76) + Math.sin(t * 0.3 + i) * s * 0.1
      const y = H * (0.5 + 0.55 * Math.sin(t * (0.14 + hash(i + 5) * 0.16) + hash(i + 9) * TAU))
      const r = s * (0.09 + hash(i + 3) * 0.11)
      const color = [a, b, c][i % 3]
      const paint = g.createRadialGradient(x, y, 0, x, y, r * 1.25)
      paint.addColorStop(0, color)
      paint.addColorStop(0.68, rgba(color, 0.95))
      paint.addColorStop(1, rgba(color, 0))
      g.fillStyle = paint
      g.beginPath()
      g.ellipse(x, y, r * 1.25, r * 1.25 * (1 + 0.25 * Math.sin(t * 0.8 + i)), 0, 0, TAU)
      g.fill()
    }
  },
  // Cubos en perspectiva isométrica que suben y bajan.
  'bg-isocubes': (g, [base, a, b, c], t, W, H) => {
    fill(g, base, W, H)
    const r = Math.min(W, H) / 12
    const dx = r * Math.sqrt(3)
    const face = (points: [number, number][], color: string) => {
      g.beginPath()
      points.forEach(([x, y]) => g.lineTo(x, y))
      g.closePath()
      g.fillStyle = color
      g.fill()
    }
    for (let row = -1; row * r * 1.5 < H + r * 3; row++)
      for (let col = -1; col * dx < W + dx; col++) {
        const x = col * dx + (row % 2 ? dx / 2 : 0)
        const y = row * r * 1.5 + Math.sin(t * 1.4 + col * 0.7 + row * 0.5) * r * 0.45
        face([[x, y - r], [x + dx / 2, y - r / 2], [x, y], [x - dx / 2, y - r / 2]], a)
        face([[x - dx / 2, y - r / 2], [x, y], [x, y + r * 1.6], [x - dx / 2, y + r * 1.1]], b)
        face([[x + dx / 2, y - r / 2], [x, y], [x, y + r * 1.6], [x + dx / 2, y + r * 1.1]], c)
      }
  },
  // La luz que se quiebra en el fondo de una piscina.
  'bg-caustics': (g, [base, a, b, c], t, W, H) => {
    sky(g, a, base, W, H)
    const s = Math.min(W, H)
    g.save()
    g.globalCompositeOperation = 'lighter'
    g.lineWidth = s * 0.008
    for (let layer = 0; layer < 2; layer++) {
      const step = s / (7 + layer * 2)
      for (let line = -1; line * step < H + step; line++) {
        g.beginPath()
        for (let n = 0; n <= 60; n++) {
          const x = (n / 60) * W
          const y = line * step + Math.sin(x / step + t * (0.9 + layer * 0.4) + line) * step * 0.34 + Math.sin(x / (step * 0.47) - t * 1.3 + line * 2) * step * 0.18
          if (n) g.lineTo(x, y)
          else g.moveTo(x, y)
        }
        g.strokeStyle = rgba(layer ? c : b, 0.2)
        g.stroke()
      }
    }
    g.restore()
    glow(g, W * 0.4, -H * 0.05, Math.max(W, H) * 0.6, '#ffffff', 0.35)
  },
  // Rayas de velocidad que salen disparadas del centro.
  'bg-speedlines': (g, [base, a, b, c], t, W, H) => {
    fill(g, base, W, H)
    const far = Math.hypot(W, H) / 2
    glow(g, W / 2, H / 2, far * 0.7, a, 0.5)
    g.lineCap = 'round'
    for (let i = 0; i < 220; i++) {
      const angle = hash(i) * TAU
      const p = (hash(i + 5) + t * (0.5 + hash(i + 9) * 0.9)) % 1
      const from = far * (0.12 + p * p * 1.1)
      const to = from + far * (0.03 + p * 0.22)
      g.beginPath()
      g.moveTo(W / 2 + Math.cos(angle) * from, H / 2 + Math.sin(angle) * from)
      g.lineTo(W / 2 + Math.cos(angle) * to, H / 2 + Math.sin(angle) * to)
      g.strokeStyle = rgba([b, c, '#ffffff'][i % 3], p)
      g.lineWidth = (Math.min(W, H) / 500) * (1 + p * 4)
      g.stroke()
    }
  },
  // Telón de teatro con sus pliegues y un foco que lo recorre.
  'bg-theater': (g, [base, a, b, c], t, W, H) => {
    fill(g, base, W, H)
    const folds = Math.max(8, Math.round((W / H) * 10))
    const wide = W / folds
    for (let i = -1; i <= folds; i++) {
      const x = i * wide + Math.sin(t * 0.6 + i) * wide * 0.1
      const paint = g.createLinearGradient(x, 0, x + wide, 0)
      paint.addColorStop(0, b)
      paint.addColorStop(0.5, a)
      paint.addColorStop(1, b)
      g.fillStyle = paint
      g.fillRect(x, 0, wide + 2, H)
    }
    sky(g, 'rgba(0,0,0,0.55)', 'rgba(0,0,0,0)', W, H * 0.35)
    g.save()
    g.globalCompositeOperation = 'lighter'
    glow(g, W * (0.5 + 0.28 * Math.sin(t * 0.7)), H * (0.55 + 0.08 * Math.cos(t * 0.9)), Math.min(W, H) * 0.55, c, 0.45)
    g.restore()
  },
  // Cielo con nubes redondas que pasan.
  'bg-clouds': (g, [base, a, b, c], t, W, H) => {
    sky(g, base, a, W, H)
    glow(g, W * 0.82, H * 0.14, Math.min(W, H) * 0.4, c, 0.8)
    const s = Math.min(W, H)
    for (let i = 0; i < 9; i++) {
      const size = s * (0.07 + hash(i) * 0.08)
      const span = W + size * 8
      const x = ((hash(i + 3) * span + t * s * (0.015 + hash(i + 5) * 0.03)) % span) - size * 4
      const y = H * (0.08 + (i / 9) * 0.86)
      g.fillStyle = rgba(b, 0.5 + hash(i + 7) * 0.45)
      g.beginPath()
      for (const [dx, dy, r] of [[-1.5, 0.2, 0.8], [-0.5, -0.35, 1.15], [0.7, -0.15, 1], [1.7, 0.25, 0.7]]) {
        g.moveTo(x + dx * size + r * size, y + dy * size)
        g.arc(x + dx * size, y + dy * size, r * size, 0, TAU)
      }
      g.rect(x - size * 1.5, y + size * 0.2, size * 3.2, size * 0.75)
      g.fill()
    }
  },
  // Placa de circuito por la que corren pulsos.
  'bg-circuit': (g, [base, a, b, c], t, W, H) => {
    fill(g, base, W, H)
    const step = Math.min(W, H) / 12
    g.lineWidth = step * 0.05
    g.lineJoin = 'round'
    const cols = Math.ceil(W / step)
    const rows = Math.ceil(H / step)
    for (let i = 0; i < cols + rows; i++) {
      // Cada pista baja, dobla en diagonal y sigue.
      const x = (hash(i) * cols) | 0
      const bend = 2 + ((hash(i + 3) * (rows - 4)) | 0)
      const side = hash(i + 5) > 0.5 ? 1 : -1
      const reach = 1 + ((hash(i + 7) * 3) | 0)
      const points: [number, number][] = [[x, -1], [x, bend], [x + side * reach, bend + reach], [x + side * reach, rows + 1]]
      g.beginPath()
      points.forEach(([px, py]) => g.lineTo(px * step, py * step))
      g.strokeStyle = rgba(a, 0.45)
      g.stroke()
      dot(g, points[1][0] * step, points[1][1] * step, step * 0.11, rgba(b, 0.8))
      const p = (t * (0.12 + hash(i + 9) * 0.2) + hash(i + 11)) % 1
      const at = p * 3
      const n = Math.min(2, Math.floor(at))
      const k = at - n
      const px = (points[n][0] + (points[n + 1][0] - points[n][0]) * k) * step
      const py = (points[n][1] + (points[n + 1][1] - points[n][1]) * k) * step
      glow(g, px, py, step * 0.7, c, 0.9)
      dot(g, px, py, step * 0.07, '#ffffff')
    }
  },
  // Trama de cuadrados redondeados que respira.
  'bg-squircles': (g, [base, a], t, W, H) => {
    fill(g, base, W, H)
    const side = Math.min(W, H) / 4.5
    const cols = Math.ceil(W / side / 2) + 1
    const rows = Math.ceil(H / side / 2) + 1
    g.lineWidth = Math.max(1, side * 0.006)
    for (let col = -cols; col <= cols; col++)
      for (let row = -rows; row <= rows; row++) {
        const far = Math.hypot(col, row)
        const size = side * (0.94 + 0.06 * Math.sin(t * 1.2 - far * 0.8))
        g.beginPath()
        g.roundRect(W / 2 + col * side - size / 2, H / 2 + row * side - size / 2, size, size, size * 0.26)
        g.strokeStyle = rgba(a, 0.16)
        g.stroke()
      }
  },
  // Pinceladas muy suaves en diagonal, como una foto desenfocada.
  'bg-silk': (g, [base, a, b, c], t, W, H) => {
    fill(g, base, W, H)
    const s = Math.max(W, H)
    for (let i = 0; i < 11; i++) {
      const x = W * (0.5 + 0.55 * Math.sin(i * 2.4 + t * 0.12))
      const y = H * (0.5 + 0.55 * Math.cos(i * 1.7 + t * 0.1))
      g.save()
      g.translate(x, y)
      g.rotate(-0.6 + (i % 3) * 0.18 + Math.sin(t * 0.2 + i) * 0.12)
      g.scale(1, 0.24 + hash(i) * 0.14)
      glow(g, 0, 0, s * (0.3 + hash(i + 5) * 0.2), [a, b, c][i % 3], 0.85)
      g.restore()
    }
  },
  // Gris con grano y las sombras de unas hojas que se mueven.
  'bg-grainshadow': (g, [base, a, b], t, W, H) => {
    fill(g, base, W, H)
    const s = Math.max(W, H)
    glow(g, W * 0.25, H * 0.2, s * 0.6, a, 0.8)
    for (let i = 0; i < 7; i++) {
      g.save()
      g.translate(W * hash(i) + Math.sin(t * 0.35 + i) * s * 0.03, H * (0.3 + 0.8 * hash(i + 3)))
      g.rotate(0.9 + hash(i + 7) + Math.sin(t * 0.3 + i) * 0.1)
      g.scale(1, 0.28)
      glow(g, 0, 0, s * (0.18 + hash(i + 9) * 0.14), b, 0.8)
      g.restore()
    }
    const unit = Math.max(1, Math.min(W, H) / 360)
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = i % 2 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.09)'
      g.fillRect(hash(i * 1.3) * W, hash(i * 2.7 + 5) * H, unit, unit)
    }
  },
  // Papel recortado en capas, cada una con su sombra.
  'bg-papercut': (g, [base, a, b, c], t, W, H) => {
    fill(g, base, W, H)
    const colors = [a, b, c, a, b]
    const s = Math.min(W, H)
    colors.forEach((color, i) => {
      const level = H * (0.24 + i * 0.16)
      g.beginPath()
      g.moveTo(-20, H + 20)
      for (let n = 0; n <= 48; n++) {
        const x = (n / 48) * (W + 40) - 20
        g.lineTo(x, level + Math.sin((x / s) * (3.4 - i * 0.3) + i * 2.4 + t * 0.35 * (i % 2 ? -1 : 1)) * s * 0.07)
      }
      g.lineTo(W + 20, H + 20)
      g.shadowColor = 'rgba(0,0,0,0.35)'
      g.shadowBlur = s * 0.04
      g.shadowOffsetY = -s * 0.008
      g.fillStyle = color
      g.globalAlpha = 1 - (i > 2 ? 0.0 : 0.06)
      g.fill()
      g.shadowColor = 'transparent'
      g.globalAlpha = 1
    })
  },
}

