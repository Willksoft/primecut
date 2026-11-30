/** Los fondos de los videos de lanzamiento. `colors`: base y tres colores. */

type G = OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D
type Background = (g: G, colors: [string, string, string, string], t: number, W: number, H: number) => void

const clamp = (v: number) => Math.max(0, Math.min(1, v))
const rgba = (hex: string, alpha: number) => {
  const part = (at: number) => parseInt(hex.slice(at, at + 2), 16)
  return `rgba(${part(1)}, ${part(3)}, ${part(5)}, ${clamp(alpha)})`
}
const fill = (g: G, color: string, W: number, H: number) => {
  g.fillStyle = color
  g.fillRect(0, 0, W, H)
}
const glow = (g: G, x: number, y: number, rx: number, ry: number, color: string, alpha: number) => {
  if (rx <= 0 || ry <= 0) return
  g.save()
  g.translate(x, y)
  g.scale(1, ry / rx)
  const paint = g.createRadialGradient(0, 0, 0, 0, 0, rx)
  paint.addColorStop(0, rgba(color, alpha))
  paint.addColorStop(0.5, rgba(color, alpha * 0.6))
  paint.addColorStop(1, rgba(color, 0))
  g.fillStyle = paint
  g.fillRect(-rx, -rx, rx * 2, rx * 2)
  g.restore()
}

export const BACKGROUNDS3: Record<string, Background> = {
  // Claro, con un color cálido en un lado y otro frío en el opuesto.
  'bg-warmcool': (g, [base, a, b], t, W, H) => {
    fill(g, base, W, H)
    const s = Math.max(W, H)
    glow(g, W * (0.02 + 0.06 * Math.sin(t * 0.5)), H * (0.75 + 0.12 * Math.cos(t * 0.4)), s * 0.52, s * 0.52, a, 0.85)
    glow(g, W * (1 - 0.05 * Math.sin(t * 0.45)), H * (0.1 + 0.1 * Math.sin(t * 0.6)), s * 0.46, s * 0.46, b, 0.8)
    glow(g, W * (0.5 + 0.1 * Math.sin(t * 0.3)), H * 0.55, s * 0.42, s * 0.3, '#ffffff', 0.7)
  },
  // Columnas de llama que suben y bajan sobre negro.
  'bg-flames': (g, [base, a, b, c], t, W, H) => {
    fill(g, base, W, H)
    const pulse = (n: number) => 0.5 + 0.5 * Math.sin(t * 2.2 + n)
    glow(g, W * (0.5 + 0.06 * Math.sin(t * 0.9)), H * (1.05 - 0.3 * pulse(0)), W * 0.42, H * (0.55 + 0.35 * pulse(0)), a, 1)
    glow(g, W * (0.2 + 0.05 * Math.sin(t * 1.3)), H * (1.1 - 0.15 * pulse(2)), W * 0.3, H * 0.55, a, 0.8)
    glow(g, W * (0.82 + 0.05 * Math.cos(t * 1.1)), H * (1.12 - 0.15 * pulse(4)), W * 0.3, H * 0.5, a, 0.8)
    glow(g, W * 0.5, H * 1.02, W * 0.55, H * 0.4, b, 0.95)
    glow(g, W * (0.5 + 0.08 * Math.sin(t * 1.7)), H * 1.04, W * 0.3, H * (0.22 + 0.16 * pulse(1)), c, 0.95)
  },
  // Manchas de acuarela suaves que se funden.
  'bg-watercolor': (g, [base, a, b, c], t, W, H) => {
    fill(g, base, W, H)
    const s = Math.max(W, H)
    for (let i = 0; i < 12; i++) {
      const x = W * (0.5 + 0.55 * Math.sin(i * 2.1 + t * 0.14))
      const y = H * (0.5 + 0.55 * Math.cos(i * 3.4 + t * 0.11))
      glow(g, x, y, s * (0.16 + 0.1 * Math.abs(Math.sin(i))), s * (0.1 + 0.08 * Math.abs(Math.cos(i * 2))), [a, b, c][i % 3], 0.75)
    }
  },
  // Oscuro con una retícula de líneas que se desliza.
  'bg-gridlines': (g, [base, a], t, W, H) => {
    fill(g, base, W, H)
    const step = Math.min(W, H) / 3.2
    g.strokeStyle = rgba(a, 0.22)
    g.lineWidth = Math.max(1, Math.min(W, H) / 600)
    const shift = (t * step * 0.06) % step
    for (let x = (W / 2) % step - step + shift; x < W + step; x += step) {
      g.beginPath()
      g.moveTo(x, 0)
      g.lineTo(x, H)
      g.stroke()
    }
    for (let y = (H / 2) % step - step + shift * 0.6; y < H + step; y += step) {
      g.beginPath()
      g.moveTo(0, y)
      g.lineTo(W, y)
      g.stroke()
    }
  },
  // Crema con un resplandor de color que asoma por abajo y por los lados.
  'bg-bloom': (g, [base, a, b], t, W, H) => {
    fill(g, base, W, H)
    const s = Math.max(W, H)
    glow(g, W * (0.15 + 0.06 * Math.sin(t * 0.7)), H * 1.08, s * 0.4, s * 0.28, a, 0.7)
    glow(g, W * (0.85 + 0.06 * Math.cos(t * 0.6)), H * 1.05, s * 0.4, s * 0.3, b, 0.7)
    glow(g, W * 0.5, H * -0.15, s * 0.45, s * 0.22, a, 0.18)
  },
}
