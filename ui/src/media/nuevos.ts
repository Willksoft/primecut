/**
 * Las piezas de «Nuevos» del último video de referencia: anillo de palabras, globo de
 * degradado con meridianos y campo de puntos en profundidad. Se dibujan con código para
 * que la vista previa y la exportación salgan igual.
 */
import { cloudAt, dotFieldSettings, latticeAt, meshAt, meshColor, ringLook, ringWords, type Degradado } from '../model/kit-nuevos.ts'
import { kitKind } from '../model/kit.ts'
import { circle, glow, measure, piece, write, type Space } from './agents'
import { appIcon } from './appicons'
import { clamp, DRAW, hash, rgba, TAU } from './elements'
import { alVolverGrafica } from './grafica.ts'
import { unit } from './parts'
import { ownApp } from './notifications'
import { expoOut, mixed, overshoot, phase } from './stage'

/** Escribe `word` letra a letra siguiendo la circunferencia de radio `r`, a partir del ángulo `from`. */
function around(p: Space, word: string, from: number, r: number, size: number, color: string, squeeze: number): void {
  let angle = from
  for (const letter of Array.from(word)) {
    const wide = measure(p, letter, size)
    const at = angle + ((wide / r) * squeeze) / 2
    p.g.save()
    p.g.rotate(at)
    p.g.translate(0, -r)
    write(p, letter, 0, 0, size, color, 500)
    p.g.restore()
    angle += ((wide + size * 0.02) / r) * squeeze
  }
}

/** Un anillo de palabras repartidas por toda la circunferencia. */
function ring(p: Space, words: string[], radius: number, size: number, color: string, gap: number, spin: number): void {
  if (!words.length || radius <= 1) return
  const widths = words.map((word) => measure(p, word, size))
  const spans = widths.map((wide) => wide / radius)
  const base = gap / radius
  const raw = spans.reduce((sum, span) => sum + span + base, 0)
  const squeeze = raw > TAU ? TAU / raw : 1
  // Si sobra sitio, se reparte entre las palabras para dar la vuelta entera.
  const extra = raw > TAU ? 0 : (TAU - raw) / words.length
  let angle = spin
  words.forEach((word, i) => {
    const step = (spans[i] + base + extra) * squeeze
    const span = spans[i] * squeeze
    around(p, word, angle + (step - span) / 2, radius, size, color, squeeze)
    angle += step
  })
}

DRAW['nv-ringwords'] = piece((p) => {
  const { g, t, b } = p
  const words = ringWords(b.title.text)
  const inner = ringWords(b.second)
  const look = ringLook(b.title.graphic?.style)
  const grow = phase(t, 0, 1.2)
  const radius = Math.min(p.W, p.H) * 0.5 * (Math.max(1, Math.min(100, b.value || 70)) / 100) * (b.title.graphic?.size ?? 1)
  const size = Math.max(6, radius * 0.055)
  const spin = look.direction * t * 0.08
  const alpha = look.opacity * grow
  g.save()
  // La circunferencia fina que acompaña a las palabras por dentro.
  const guide = radius * mixed(0.18, 1, grow) - size * 1.15
  if (words.length && guide > 1) circle(g, 0, 0, guide, undefined, rgba(b.accent, alpha * 0.55), 1)
  unit(() => ring(p, words, radius * mixed(0.18, 1, grow), size, rgba(b.accent, alpha), size * 0.55, spin))
  if (inner.length)
    unit(() => ring(p, inner, radius * 0.64 * mixed(0.18, 1, grow), size * 0.82, rgba(b.panel, alpha * 0.92), size * 0.5, -spin))
  g.restore()
})

/** El cuerpo del globo: disco lechoso que se deshace en el borde, con manchas de los dos colores. */
function milk(p: Space, r: number, main: string, second: string): void {
  const { g, t } = p
  const disc = g.createRadialGradient(0, 0, r * 0.55, 0, 0, r * 1.04)
  disc.addColorStop(0, 'rgba(246,244,243,0.96)')
  disc.addColorStop(0.7, 'rgba(244,242,241,0.82)')
  disc.addColorStop(1, 'rgba(244,242,241,0)')
  g.beginPath()
  g.arc(0, 0, r * 1.04, 0, TAU)
  g.fillStyle = disc
  g.fill()
  // [color, x, y, radio, opacidad]: ninguna mancha llega a salirse del disco.
  const blobs: [string, number, number, number, number][] = [
    [main, -0.14, -0.34, 0.64, 1],
    [second, 0.36, -0.06, 0.6, 1],
    [second, 0.04, 0.42, 0.56, 0.92],
    [main, -0.3, 0.16, 0.54, 0.7],
    [second, -0.42, 0.3, 0.4, 0.35],
  ]
  blobs.forEach(([color, x, y, size, alpha], i) => {
    const a = t * (0.5 + 0.13 * i) * (i % 2 ? 1 : -1) + i * 2.1
    const cx = (x + 0.11 * Math.cos(a)) * r
    const cy = (y + 0.11 * Math.sin(a * 0.8)) * r
    const room = Math.max(0.2 * r, 1.02 * r - Math.hypot(cx, cy))
    glow(g, cx, cy, Math.min(size * r, room + 0.12 * r), color, alpha)
    glow(g, cx, cy, Math.min(size * r, room) * 0.62, color, alpha * 0.8)
  })
}

/** La red de arcos blancos de una esfera inclinada: unos fuertes y otros, cruzados, más tenues. */
function net(p: Space, r: number, count: number): void {
  const { g, t } = p
  g.save()
  g.rotate(-0.72)
  const stroke = (alpha: number, width: number) => {
    const fade = g.createLinearGradient(-r, 0, r, 0)
    fade.addColorStop(0, 'rgba(255,255,255,0)')
    fade.addColorStop(0.5, `rgba(255,255,255,${alpha})`)
    fade.addColorStop(1, 'rgba(255,255,255,0.15)')
    g.strokeStyle = fade
    g.lineWidth = width
    g.stroke()
  }
  // Paralelos: media elipse (la cara de delante) a distintas alturas, que bajan despacio.
  for (let i = 0; i < count; i++) {
    const at = (((i + 0.5) / count + t * 0.035) % 1) * 1.5 - 0.75
    const half = r * Math.sqrt(1 - at * at)
    g.beginPath()
    g.ellipse(0, at * r, half, half * 0.3, 0, 0, Math.PI)
    stroke(0.95 * (1 - Math.abs(at) * 0.35), r * 0.011)
  }
  // Meridianos: cruzan a los paralelos y giran con la esfera.
  for (let i = 0; i < count; i++) {
    const phi = (t * 0.22 + (i * Math.PI) / count) % Math.PI
    const wide = Math.cos(phi)
    g.beginPath()
    g.ellipse(0, 0, Math.max(0.5, Math.abs(wide) * r * 0.99), r * 0.99, 0, -Math.PI / 2, Math.PI / 2, wide < 0)
    g.strokeStyle = 'rgba(255,255,255,0.4)'
    g.lineWidth = r * 0.007
    g.stroke()
  }
  g.restore()
}

/** Sin colores medidos: los tres de la pieza en una rejilla que respira despacio. */
function breathing(p: Space): Degradado {
  const { t, b } = p
  const tones = [b.accent, b.panel, b.ink].map((hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) || 0))
  const rgb = Array.from({ length: 9 }, (_, i) => {
    const turn = (((i * 0.37 + t * 0.12 + 0.25 * Math.sin(t * 0.5 + i * 1.9)) % 1) + 1) % 1
    const from = Math.floor(turn * 3)
    const f = turn * 3 - from
    return tones[from % 3].map((v, k) => v + (tones[(from + 1) % 3][k] - v) * f)
  }).flat()
  return { cols: 3, rows: 3, rgb }
}

/** En cuántos trozos por lado se pinta el degradado: tan finos que no se ven los saltos. */
const MESH_STEPS = 56

DRAW['nv-mesh'] = piece((p) => {
  const { g, t, b } = p
  const mesh = meshAt(b.second, t) ?? breathing(p)
  const [wide, tall] = [p.W / MESH_STEPS, p.H / MESH_STEPS]
  for (let y = 0; y < MESH_STEPS; y++)
    for (let x = 0; x < MESH_STEPS; x++) {
      const [r, gr, bl] = meshColor(mesh, (x + 0.5) / MESH_STEPS, (y + 0.5) / MESH_STEPS)
      g.fillStyle = `rgb(${Math.round(r)},${Math.round(gr)},${Math.round(bl)})`
      // Un pelo de solape: sin rayas entre trozos al escalar.
      g.fillRect(p.left + x * wide, p.top + y * tall, wide + 0.8, tall + 0.8)
    }
})

DRAW['nv-globe'] = piece((p) => {
  const { g, t, b } = p
  const grow = expoOut(phase(t, 0, 1))
  const scale = (b.title.graphic?.size ?? 1) * mixed(0.78, 1, grow)
  const r = Math.min(p.W, p.H) * 0.31 * scale
  const arcs = Math.max(2, Math.min(4, Math.round(b.value || 3)))
  g.save()
  // El anillo de palabras de alrededor, con su circunferencia fina.
  const words = ringWords(b.second)
  if (words.length) {
    const radius = r * 1.57
    const size = radius * 0.042
    circle(g, 0, 0, radius - size * 1.15, undefined, rgba('#8b8f94', 0.3 * grow), 1)
    unit(() => ring(p, words, radius, size, rgba('#8b8f94', 0.4 * grow), size * 0.55, t * 0.08))
  }
  milk(p, r, b.accent, b.panel)
  unit(() => net(p, r, arcs))
  circle(g, 0, 0, r, undefined, rgba(b.accent, 0.55), 1.2)
  const text = b.title.text.trim()
  if (text) {
    const pop = overshoot(phase(t, 0.55, 0.5))
    const base = text.length <= 3 ? r * 0.31 : r * 0.23
    const size = fitText(p, text, base, r * 1.62)
    g.globalAlpha = Math.min(1, pop)
    write(p, text, 0, 0, size, b.ink, 400)
    g.globalAlpha = 1
  }
  g.restore()
})

/** El tamaño con el que un texto cabe en `max`, sin bajar de su proporción. */
function fitText(p: Space, text: string, size: number, max: number): number {
  return size * Math.min(1, max / Math.max(1, measure(p, text, size, 400)))
}

DRAW['nv-dotfield'] = piece((p) => {
  const { g, t, b } = p
  if (b.title.graphic?.style === 'malla') return grid(p)
  const { density, glow: shine, hole, dotSize } = dotFieldSettings(b.title.graphic?.second, b.value, b.title.graphic?.size)
  const short = Math.min(p.W, p.H)
  const holeR = hole * short * 0.5
  // El fondo oscuro, con la nube azul que se mueve por detrás.
  if (!b.title.graphic?.bare) {
    const back = g.createLinearGradient(0, p.top, 0, p.top + p.H)
    back.addColorStop(0, '#0a1724')
    back.addColorStop(0.5, '#071019')
    back.addColorStop(1, '#03070b')
    g.fillStyle = back
    g.fillRect(p.left, p.top, p.W, p.H)
    unit(() => {
      glow(g, Math.sin(t * 0.38) * p.W * 0.16, Math.cos(t * 0.3) * p.H * 0.1, short * 0.66, '#1d64c8', 0.42 * shine)
      glow(g, -p.W * 0.12 + Math.sin(t * 0.22 + 2) * p.W * 0.1, p.H * 0.06, short * 0.42, '#2a9fd0', 0.26 * shine)
    })
  }
  // El hueco oscuro del centro, con su borde suave.
  if (holeR > 1) {
    const dark = g.createRadialGradient(0, 0, holeR * 0.2, 0, 0, holeR * 1.6)
    dark.addColorStop(0, 'rgba(3,7,10,0.85)')
    dark.addColorStop(0.55, 'rgba(3,7,10,0.48)')
    dark.addColorStop(1, 'rgba(3,7,10,0)')
    g.fillStyle = dark
    g.fillRect(-holeR * 1.6, -holeR * 1.6, holeR * 3.2, holeR * 3.2)
  }
  // La cámara se aleja: al principio pocos puntos grandes y al final muchos pequeños.
  const progress = clamp(t / 3.6)
  const eased = progress * progress * (3 - 2 * progress)
  const zoom = mixed(1.8, 0.5, eased)
  const step = (short / density) * mixed(1.9, 1.05, eased)
  const base = 4.6 * zoom ** 0.6 * dotSize
  const ox = Math.sin(t * 0.3) * step * 0.35
  const oy = Math.cos(t * 0.24) * step * 0.25
  const cols = Math.ceil(p.W / (2 * step)) + 2
  const rows = Math.ceil(p.H / (2 * step)) + 2
  unit(() => {
    for (let ix = -cols; ix <= cols; ix++) {
      for (let iy = -rows; iy <= rows; iy++) {
        const x = ix * step + ox
        const y = iy * step + oy
        if (x < p.left - step || x > p.left + p.W + step || y < p.top - step || y > p.top + p.H + step) continue
        const far = Math.hypot(x, y)
        if (far < holeR * 1.02) continue
        const seed = ix * 131 + iy * 17
        const pick = hash(seed + 3)
        const color = pick < 0.18 ? b.ink : pick < 0.55 ? b.accent : b.panel
        const radius = Math.max(0.5, base * (0.45 + 0.95 * hash(seed + 7)))
        const twinkle = 0.68 + 0.32 * Math.sin(t * (1.1 + hash(seed + 11)) + hash(seed + 13) * TAU)
        const fade = holeR > 1 ? clamp((far - holeR) / (holeR * 0.7)) : 1
        g.beginPath()
        g.arc(x, y, radius, 0, TAU)
        g.fillStyle = rgba(color, fade * twinkle)
        g.fill()
      }
    }
  })
  // Los bordes se hunden en negro para dar profundidad.
  const vignette = g.createRadialGradient(0, 0, short * 0.22, 0, 0, short * 0.78)
  vignette.addColorStop(0, 'rgba(0,0,0,0)')
  vignette.addColorStop(1, 'rgba(0,0,0,0.82)')
  g.fillStyle = vignette
  g.fillRect(p.left, p.top, p.W, p.H)
})

/** Entre dos casillas, con curva suave que pasa por ellas (Catmull-Rom). */
const curve = (a: number, b: number, c: number, d: number, f: number) => b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))

const SOFT = 56
let soft: OffscreenCanvas | undefined
alVolverGrafica(() => (soft = undefined))

/** La nube medida: las casillas se redondean en un lienzo pequeño y se estiran a todo el cuadro. */
function cloud(p: Space, side: number, rgb: number[]): void {
  soft ??= new OffscreenCanvas(SOFT, SOFT)
  const g = soft.getContext('2d')!
  const image = g.createImageData(SOFT, SOFT)
  const at = (x: number, y: number, k: number) => rgb[(Math.max(0, Math.min(side - 1, y)) * side + Math.max(0, Math.min(side - 1, x))) * 3 + k]
  for (let py = 0; py < SOFT; py++) {
    const y = ((py + 0.5) / SOFT) * side - 0.5
    const [row, fy] = [Math.floor(y), y - Math.floor(y)]
    for (let px = 0; px < SOFT; px++) {
      const x = ((px + 0.5) / SOFT) * side - 0.5
      const [column, fx] = [Math.floor(x), x - Math.floor(x)]
      for (let k = 0; k < 3; k++) {
        const line = (dy: number) => curve(at(column - 1, row + dy, k), at(column, row + dy, k), at(column + 1, row + dy, k), at(column + 2, row + dy, k), fx)
        image.data[(py * SOFT + px) * 4 + k] = curve(line(-1), line(0), line(1), line(2), fy)
      }
      image.data[(py * SOFT + px) * 4 + 3] = 255
    }
  }
  g.putImageData(image, 0, 0)
  p.g.drawImage(soft, p.left, p.top, p.W, p.H)
}

/** La malla de puntos con borde claro: cada punto va donde dicen los dos pasos de ese instante. */
function grid(p: Space): void {
  const { g, t, b } = p
  const { u, v, o, luz, tam } = latticeAt(b.second, t)
  const short = Math.min(p.W, p.H)
  const measured = b.title.graphic?.bare ? undefined : cloudAt(b.second, t)
  if (measured) cloud(p, measured.side, measured.rgb)
  else if (!b.title.graphic?.bare) {
    g.fillStyle = '#02080c'
    g.fillRect(p.left, p.top, p.W, p.H)
    unit(() => {
      glow(g, Math.sin(t * 0.5) * short * 0.05 - short * 0.04, short * 0.03, short * 0.7, '#0e5072', 0.62)
      glow(g, -short * 0.24, -short * 0.1, short * 0.42, '#0f6a86', 0.32)
      glow(g, short * 0.06, -short * 0.03, short * 0.22, '#8a8f96', 0.32)
    })
  }
  // El centro: apagado al principio y, con toda la luz, un aro encendido.
  const lit = clamp((luz - 0.45) / 0.55)
  if (lit > 0 && !measured) {
    const halo = g.createRadialGradient(0, 0, 0, 0, 0, short * 0.27)
    halo.addColorStop(0, `rgba(120,185,235,${0.45 * lit})`)
    halo.addColorStop(0.42, `rgba(180,230,255,${0.92 * lit})`)
    halo.addColorStop(0.66, `rgba(55,150,225,${0.55 * lit})`)
    halo.addColorStop(1, 'rgba(30,110,190,0)')
    g.fillStyle = halo
    g.fillRect(-short * 0.27, -short * 0.27, short * 0.54, short * 0.54)
  }
  // Qué casillas de la malla caen dentro del cuadro: las esquinas, pasadas a pasos.
  const det = u[0] * v[1] - u[1] * v[0]
  const corners = [[p.left, p.top], [p.left + p.W, p.top], [p.left, p.top + p.H], [p.left + p.W, p.top + p.H]].map(([x, y]) => {
    const [dx, dy] = [x / p.H - o[0], y / p.H - o[1]]
    return [(dx * v[1] - dy * v[0]) / det, (u[0] * dy - u[1] * dx) / det]
  })
  const range = (axis: number) => [Math.floor(Math.min(...corners.map((c) => c[axis]))) - 1, Math.ceil(Math.max(...corners.map((c) => c[axis]))) + 1]
  const [[i0, i1], [j0, j1]] = [range(0), range(1)]
  if ((i1 - i0) * (j1 - j0) > 4000) return
  const radius = p.H * 0.0076 * tam * (b.title.graphic?.size ?? 1)
  if (radius <= 0) return
  unit(() => {
    for (let i = i0; i <= i1; i++) {
      for (let j = j0; j <= j1; j++) {
        const x = (o[0] + i * u[0] + j * v[0]) * p.H
        const y = (o[1] + i * u[1] + j * v[1]) * p.H
        if (x < p.left - radius || x > p.left + p.W + radius || y < p.top - radius || y > p.top + p.H + radius) continue
        const seed = i * 131 + j * 17
        const pick = hash(seed + 3)
        const color = pick < 0.5 ? b.accent : pick < 0.82 ? b.ink : b.panel
        // Cerca del centro encendido, los puntos se vuelven casi blancos.
        const near = lit * clamp(1 - Math.hypot(x, y) / (short * 0.3))
        g.beginPath()
        g.arc(x, y, radius, 0, TAU)
        g.fillStyle = rgba(near > 0.5 ? '#eaf6fb' : color, 0.6 + 0.12 * Math.sin(t * 2 + hash(seed + 13) * TAU) + 0.28 * near)
        g.fill()
        g.strokeStyle = `rgba(235,244,248,${0.42 + 0.45 * near})`
        g.lineWidth = radius * 0.34
        g.stroke()
      }
    }
  })
}

/** El icono de una aplicación suelto, que entra con un salto y puede llevar su nombre debajo. */
DRAW['nv-appicon'] = piece((p) => {
  const label = p.b.title.text.trim()
  const k = p.b.title.graphic?.style === 'quieto' ? 1 : overshoot(phase(p.t, 0, 0.55))
  if (k <= 0) return
  p.g.save()
  p.g.translate(0, label ? -50 : 0)
  p.g.scale(k, k)
  // Sin el fondo de la pieza sale solo el dibujo, en el color de la marca o en el primero que se elija.
  const graphic = p.b.title.graphic
  const chosen = graphic?.colors?.[0]
  const own = chosen && chosen !== kitKind('nv-appicon')?.colors?.[0] ? chosen : undefined
  appIcon(p.b, ownApp(p.b).id, 0, 0, 260, graphic?.bare ? { color: own } : undefined)
  p.g.restore()
  if (label) write(p, label, 0, 150, 64, p.b.ink, 600)
})
