/**
 * Las intros de logo en 2D moderno: cada técnica una vez (círculos, ficha con confeti, líquido, pincelada, anillo,
 * marco, píldoras, letras que botan, sombra larga, puntos, trazo, minimal, franjas y glitch). Lo común (las hojas del
 * logo, la paleta, el lema y cómo se registran) está en logobase.ts.
 */
import { clamp, hash, rgba, TAU } from './elements'
import { expoInOut, expoOut, font, mixed, phase } from './stage'
import { ART, backOut, bounceOut, dotsOf, finishOf, intro, lockup, outline, palette, put, reach, sheet, slideWord, tinted, type G } from './logobase'
// ---------- Círculos, ficha con confeti y líquido ----------

intro(
  'li-circulos',
  (b, a, k, y) => {
    const { g, t } = b
    const [A, B, C] = palette(b)
    const far = reach(b)
    // Tres círculos de color barren la pantalla y el último, del color del fondo, la deja limpia.
    ;[B, C, A, b.panel].forEach((color, i) => {
      const p = expoInOut(phase(t, 0.02 + i * 0.13, 0.7))
      if (p <= 0) return
      g.beginPath()
      g.arc(0, y, far * 1.05 * p, 0, TAU)
      g.fillStyle = color
      g.fill()
    })
    const size = Math.max(a.w, a.h) * k * 0.55
    const ring = phase(t, 0.78, 0.7)
    if (ring > 0 && ring < 1) {
      g.beginPath()
      g.arc(0, y, mixed(0.5, 1.15, expoOut(ring)) * size, 0, TAU)
      g.strokeStyle = A
      g.lineWidth = 18 * (1 - ring)
      g.stroke()
    }
    const burst = expoOut(phase(t, 0.8, 0.6))
    if (burst > 0 && burst < 1) {
      g.strokeStyle = B
      g.lineCap = 'round'
      g.lineWidth = 9
      for (let i = 0; i < 10; i++) {
        const angle = (i / 10) * TAU + 0.3
        const from = size * (0.75 + 0.45 * burst)
        g.beginPath()
        g.moveTo(Math.cos(angle) * from, y + Math.sin(angle) * from)
        g.lineTo(Math.cos(angle) * (from + 70 * (1 - burst)), y + Math.sin(angle) * (from + 70 * (1 - burst)))
        g.stroke()
      }
    }
    const pop = backOut(phase(t, 0.72, 0.55))
    if (pop <= 0) return
    g.translate(0, y)
    g.scale(pop, pop)
    put(g, a.canvas, a, k)
  },
  1.2,
)

/** Una pieza de confeti: punto, triángulo, cuadrado, aro o zigzag. */
function confetto(g: G, shape: number, size: number, color: string): void {
  g.fillStyle = color
  g.strokeStyle = color
  g.lineWidth = size * 0.28
  g.lineCap = 'round'
  g.lineJoin = 'round'
  g.beginPath()
  if (shape === 0) g.arc(0, 0, size * 0.42, 0, TAU)
  else if (shape === 1) {
    g.moveTo(0, -size * 0.55)
    g.lineTo(size * 0.5, size * 0.4)
    g.lineTo(-size * 0.5, size * 0.4)
    g.closePath()
  } else if (shape === 2) g.rect(-size * 0.38, -size * 0.38, size * 0.76, size * 0.76)
  else if (shape === 3) {
    g.arc(0, 0, size * 0.4, 0, TAU)
    g.stroke()
    return
  } else {
    for (let i = 0; i <= 4; i++) g.lineTo(-size * 0.6 + i * size * 0.3, i % 2 ? size * 0.22 : -size * 0.22)
    g.stroke()
    return
  }
  g.fill()
}

intro(
  'li-confeti',
  (b, _a, _k, y) => {
    const { g, t } = b
    const [A, B, C] = palette(b)
    const side = 230
    const l = lockup(b, side)
    const slide = l.word ? expoInOut(phase(t, 1, 0.7)) : 0
    const markX = mixed(0, l.markX, slide)
    // El confeti sale de la ficha y se queda flotando alrededor.
    for (let i = 0; i < 18; i++) {
      const out = expoOut(phase(t, 0.28 + hash(i * 3.3) * 0.12, 1.2))
      if (out <= 0) continue
      const angle = hash(i * 7.1) * TAU
      const far = out * (side * 0.75 + 300 * hash(i * 2.2))
      g.save()
      g.translate(markX + Math.cos(angle) * far, y + Math.sin(angle) * far * 0.8 + Math.sin(t * 1.4 + i) * 8)
      g.rotate(t * (hash(i * 5.5) - 0.5) * 3 + i)
      g.globalAlpha *= clamp(out * 4)
      confetto(g, i % 5, 18 + 14 * hash(i * 9.9), [A, B, C, b.ink][i % 4])
      g.restore()
    }
    // Dos arcos dan la vuelta a la ficha.
    const sweep = Math.sin(phase(t, 0.25, 1.5) * Math.PI)
    if (sweep > 0.01) {
      g.lineCap = 'round'
      g.lineWidth = 12
      ;[B, C].forEach((color, i) => {
        const start = t * 2.6 + i * Math.PI
        g.beginPath()
        g.arc(markX, y, side * 0.86, start, start + sweep * TAU * 0.3)
        g.strokeStyle = color
        g.stroke()
      })
    }
    // La ficha entra girando, se aplasta un poco al llegar y recupera la forma.
    const tile = phase(t, 0.1, 0.7)
    const pop = backOut(tile)
    if (pop > 0) {
      const squash = 0.14 * Math.sin(tile * Math.PI * 2) * (1 - tile)
      g.save()
      g.translate(markX, y)
      g.rotate((1 - expoOut(tile)) * -0.7)
      g.scale(pop * (1 + squash), pop * (1 - squash))
      g.beginPath()
      g.roundRect(-side / 2, -side / 2, side, side, side * 0.27)
      g.fillStyle = A
      g.fill()
      if (l.mark) put(g, l.mark.canvas, l.mark, l.km)
      g.restore()
    }
    slideWord(b, l, side, markX, y, slide)
  },
  1.5,
)

/** Una mancha líquida: un círculo con la orilla ondulada. */
function blobPath(r: number, seed: number, t: number, wobble: number): Path2D {
  const path = new Path2D()
  const n = 64
  for (let i = 0; i <= n; i++) {
    const angle = (i / n) * TAU
    const edge = 1 + wobble * (Math.sin(angle * 3 + seed + t * 1.1) * 0.5 + Math.sin(angle * 5 + seed * 2.1 - t * 1.6) * 0.3 + Math.sin(angle * 9 + seed * 3.7 + t) * 0.2)
    if (i === 0) path.moveTo(Math.cos(angle) * r * edge, Math.sin(angle) * r * edge)
    else path.lineTo(Math.cos(angle) * r * edge, Math.sin(angle) * r * edge)
  }
  path.closePath()
  return path
}

intro(
  'li-liquido',
  (b, a, k, y) => {
    const { g, t } = b
    const [A, B] = palette(b)
    const R = liquidR(a, k)
    g.translate(0, y)
    // Las gotas salen disparadas y caen.
    for (let i = 0; i < 14; i++) {
      const go = expoOut(phase(t, 0.08, 0.9))
      if (go <= 0) continue
      const fall = phase(t, 0.5, 1.4) ** 2
      const angle = hash(i * 4.7) * TAU
      const far = go * R * (1.15 + 0.7 * hash(i * 2.9))
      const r = (10 + 16 * hash(i * 6.1)) * (1 - 0.6 * fall)
      g.beginPath()
      g.arc(Math.cos(angle) * far, Math.sin(angle) * far * 0.8 + fall * 260, Math.max(0, r), 0, TAU)
      g.fillStyle = i % 3 ? A : B
      g.fill()
    }
    const calm = 0.24 - 0.14 * phase(t, 0.4, 1.4)
    g.fillStyle = A
    g.fill(blobPath(R * backOut(phase(t, 0.02, 0.85)), 1.3, t, calm))
    g.fillStyle = B
    g.fill(blobPath(R * 0.8 * backOut(phase(t, 0.22, 0.85)), 4.1, t, calm * 0.8))
    const pop = backOut(phase(t, 0.5, 0.6))
    if (pop <= 0) return
    g.scale(pop, pop)
    put(g, a.canvas, a, k)
  },
  1.2,
  // La mancha se ondula hasta un décimo más que su radio.
  (a, k) => liquidR(a, k) * 1.1,
)

/** El radio de la mancha líquida: abraza el logo sin pasar de un cuarto del cuadro. */
function liquidR(a: { w: number; h: number }, k: number): number {
  return Math.min(250, Math.max(a.w * k * 0.55, a.h * k * 0.9))
}

// ---------- Pincelada, anillo y marco ----------

/** Una franja de pincel: los bordes con pelos y las puntas deshilachadas. */
function brushPath(length: number, tall: number, seed: number): Path2D {
  const path = new Path2D()
  const n = 48
  for (let i = 0; i <= n; i++) path.lineTo(-length / 2 + (i / n) * length, -tall / 2 + (hash(seed + i * 1.7) - 0.5) * tall * 0.12)
  for (let i = 0; i <= 10; i++) path.lineTo(length / 2 + hash(seed * 3 + i) * tall * 0.25, -tall / 2 + (i / 10) * tall)
  for (let i = n; i >= 0; i--) path.lineTo(-length / 2 + (i / n) * length, tall / 2 + (hash(seed + i * 2.3 + 9) - 0.5) * tall * 0.12)
  for (let i = 10; i >= 0; i--) path.lineTo(-length / 2 - hash(seed * 5 + i) * tall * 0.25, -tall / 2 + (i / 10) * tall)
  path.closePath()
  return path
}

intro(
  'li-pincelada',
  (b, a, k, y) => {
    const { g, t } = b
    const [A, B] = palette(b)
    const W = a.w * k
    const H = a.h * k
    const length = W * 1.25
    g.translate(0, y)
    g.rotate(-0.05)
    // Dos brochazos, uno detrás del otro, de izquierda a derecha.
    const strokes: [color: string, delay: number, dx: number, dy: number, tall: number][] = [
      [B, 0.12, 22, 28, 0.7],
      [A, 0, 0, 0, 1],
    ]
    strokes.forEach(([color, delay, dx, dy, tall], i) => {
      const p = expoOut(phase(t, delay, 0.6))
      if (p <= 0) return
      g.save()
      g.beginPath()
      g.rect(-length, -H, length / 2 + length * 1.1 * p, H * 2)
      g.clip()
      g.translate(dx, dy)
      g.fillStyle = color
      g.fill(brushPath(length, H * 0.95 * tall, 11 + i * 7))
      g.restore()
    })
    // Rayas de velocidad.
    for (let i = 0; i < 3; i++) {
      const p = phase(t, 0.08 + i * 0.05, 0.5)
      if (p <= 0 || p >= 1) continue
      const x = mixed(-length * 0.7, length * 0.7, expoOut(p))
      g.fillStyle = rgba(b.ink, 0.8 * (1 - p))
      g.fillRect(x - 90, -H * 0.62 + i * H * 0.6, 180 * (1 - p), 5)
    }
    const show = expoOut(phase(t, 0.35, 0.7))
    if (show <= 0) return
    g.globalAlpha *= show
    put(g, a.canvas, a, k, -(1 - show) * 70)
  },
  1.1,
)

intro(
  'li-geometrico',
  (b, _a, _k, y) => {
    const { g, t } = b
    const [A, B, C] = palette(b)
    const side = 250
    const r = side / 2
    const l = lockup(b, side)
    const slide = l.word ? expoInOut(phase(t, 1.2, 0.7)) : 0
    const x = mixed(0, l.markX, slide)
    g.translate(x, y)
    // Las marcas de alrededor giran.
    g.save()
    g.rotate(t * 0.5)
    g.strokeStyle = C
    g.lineWidth = 6
    g.lineCap = 'round'
    const ticks = expoOut(phase(t, 0.3, 0.6))
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * TAU
      g.beginPath()
      g.moveTo(Math.cos(angle) * (r + 40), Math.sin(angle) * (r + 40))
      g.lineTo(Math.cos(angle) * (r + 40 + 26 * ticks), Math.sin(angle) * (r + 40 + 26 * ticks))
      g.stroke()
    }
    g.restore()
    // Cuatro puntos se acercan al anillo y vuelven a su sitio.
    for (let i = 0; i < 4; i++) {
      const size = 13 * backOut(phase(t, 0.15 + i * 0.05, 0.4))
      if (size <= 0) continue
      const angle = Math.PI / 4 + (i / 4) * TAU + t * 0.6
      const far = r + 90 - 50 * Math.sin(phase(t, 0.2, 1.3) * Math.PI)
      g.beginPath()
      g.arc(Math.cos(angle) * far, Math.sin(angle) * far, size, 0, TAU)
      g.fillStyle = B
      g.fill()
    }
    // El anillo se dibuja y se llena.
    const drawn = expoInOut(phase(t, 0.05, 0.8))
    g.beginPath()
    g.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + TAU * drawn)
    g.strokeStyle = A
    g.lineWidth = 14
    g.stroke()
    const disk = backOut(phase(t, 0.75, 0.5))
    if (disk > 0) {
      g.beginPath()
      g.arc(0, 0, (r - 22) * disk, 0, TAU)
      g.fillStyle = A
      g.fill()
    }
    const pop = backOut(phase(t, 0.9, 0.5))
    if (pop > 0 && l.mark) {
      g.save()
      g.scale(pop, pop)
      put(g, l.mark.canvas, l.mark, l.km * 0.78)
      g.restore()
    }
    g.translate(-x, -y)
    slideWord(b, l, side + 24, x, y, slide)
  },
  1.7,
)

intro(
  'li-marco',
  (b, a, k, y) => {
    const { g, t } = b
    const W = a.w * k + 90
    const H = ART * k * 0.7 + 70
    g.translate(0, y)
    // Una barra de color asoma por debajo del marco.
    const bar = expoInOut(phase(t, 0.55, 0.6))
    if (bar > 0) {
      g.fillStyle = b.accent
      g.fillRect(-W / 2 + 22, H / 2 - 8, (W - 44) * bar, 16)
    }
    const tuck = expoInOut(phase(t, 1.7, 0.7))
    g.strokeStyle = b.ink
    g.lineWidth = 4
    if (tuck <= 0) {
      // El marco se dibuja de una vez, desde la esquina de arriba a la izquierda.
      const around = 2 * (W + H)
      g.setLineDash([around * expoInOut(phase(t, 0.05, 0.8)), around])
      g.strokeRect(-W / 2, -H / 2, W, H)
      g.setLineDash([])
    } else {
      // Y se recoge en cuatro esquinas.
      const arm = (side: number) => mixed(side / 2, 34, tuck)
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        g.beginPath()
        g.moveTo((sx * W) / 2 - sx * arm(W), (sy * H) / 2)
        g.lineTo((sx * W) / 2, (sy * H) / 2)
        g.lineTo((sx * W) / 2, (sy * H) / 2 - sy * arm(H))
        g.stroke()
      }
    }
    const rise = expoOut(phase(t, 0.6, 0.8))
    if (rise <= 0) return
    g.beginPath()
    g.rect(-W / 2, -H / 2 + 4, W, H - 8)
    g.clip()
    put(g, a.canvas, a, k, 0, (1 - rise) * H)
  },
  1.5,
)

// ---------- Píldoras, letras que botan y sombra larga ----------

intro(
  'li-pildoras',
  (b, a, k, y) => {
    const { g, t } = b
    const [A, B, C] = palette(b)
    // El logo ya está detrás: las píldoras lo destapan al irse.
    const pop = backOut(phase(t, 0.7, 0.6))
    if (pop > 0) {
      g.save()
      g.translate(0, y)
      g.scale(0.85 + 0.15 * pop, 0.85 + 0.15 * pop)
      g.globalAlpha *= clamp(pop * 2)
      put(g, a.canvas, a, k)
      g.restore()
    }
    const tall = 120
    const long = b.frame.w * 0.95
    g.translate(0, y)
    g.rotate(-0.35)
    ;[A, B, C, b.ink, A].forEach((color, i) => {
      const from = i % 2 ? 1 : -1
      const enter = expoInOut(phase(t, 0.02 + i * 0.06, 0.5))
      const leave = expoInOut(phase(t, 0.6 + i * 0.05, 0.5))
      if (enter <= 0 || leave >= 1) return
      const x = from * (1 - enter) * long * 1.3 - from * leave * long * 1.3
      g.beginPath()
      g.roundRect(x - long / 2, (i - 2) * tall * 1.08 - tall / 2, long, tall, tall / 2)
      g.fillStyle = color
      g.fill()
    })
  },
  1.3,
)

intro(
  'li-rebote',
  (b, _a, k, y) => {
    const { g, t } = b
    const name = b.title.text.trim()
    const mark = b.title.graphic?.logo ? sheet(b, 'marca') : null
    const size = (mark ? 0.5 : 0.78) * ART * k
    font(b, size, 800)
    const widths = Array.from(name).map((ch) => g.measureText(ch).width)
    const markSide = mark ? ART * k * 0.8 : 0
    const gap = mark && name ? size * 0.4 : 0
    const total = markSide + gap + widths.reduce((s, w) => s + w, 0)
    let x = -total / 2
    // Tu logo llega rodando desde la izquierda.
    if (mark) {
      const roll = backOut(phase(t, 0, 0.8))
      const at = x + markSide / 2
      g.save()
      g.translate(mixed(b.frame.x - markSide, at, roll), y)
      g.rotate((1 - roll) * -TAU)
      put(g, mark.canvas, mark, Math.min(markSide / mark.w, markSide / mark.h))
      g.restore()
      x += markSide + gap
    }
    const base = y + size * 0.34
    g.textAlign = 'left'
    g.textBaseline = 'alphabetic'
    const look = finishOf(b)
    g.fillStyle = !mark && look === 'blanco' ? '#ffffff' : !mark && look === 'color' ? b.accent : b.ink
    Array.from(name).forEach((ch, i) => {
      const p = phase(t, 0.15 + i * 0.06, 0.8)
      if (p > 0) {
        // Cae, bota y se aplasta un poco en cada golpe.
        const hit = Math.max(0, 1 - Math.abs(p - 0.364) / 0.07) * 0.24 + Math.max(0, 1 - Math.abs(p - 0.727) / 0.05) * 0.1
        g.save()
        g.translate(x + widths[i] / 2, base - (1 - bounceOut(p)) * 420)
        g.scale(1 + hit, 1 - hit)
        g.fillText(ch, -widths[i] / 2, 0)
        g.restore()
      }
      x += widths[i]
    })
    const line = expoInOut(phase(t, 1.2, 0.6))
    if (line > 0) {
      g.fillStyle = b.accent
      g.fillRect(-total / 2, base + size * 0.16, total * line, size * 0.07)
    }
  },
  1.6,
)

intro(
  'li-sombra',
  (b, a, k, y) => {
    const { g, t } = b
    const pop = backOut(phase(t, 0.05, 0.6))
    if (pop <= 0) return
    g.translate(0, y - (1 - expoOut(phase(t, 0.05, 0.6))) * 60)
    g.scale(pop, pop)
    // La sombra larga crece en diagonal, hecha de copias del logo.
    const long = 170 * expoOut(phase(t, 0.45, 0.9))
    const shade = tinted(a, b.accent)
    const steps = Math.ceil(long / 3)
    for (let i = steps; i >= 1; i--) put(g, shade, a, k, (i / steps) * long, (i / steps) * long)
    put(g, a.canvas, a, k)
  },
  1.2,
  // La sombra baja 170 bajo el logo.
  (a, k) => (a.h * k) / 2 + 170,
)

// ---------- Puntos, trazo, minimal, franjas y glitch ----------

intro(
  'li-particulas',
  (b, a, k, y) => {
    const { g, t } = b
    const colors = palette(b)
    const { dots, step } = dotsOf(a, 1400)
    const real = phase(t, 1.6, 0.45)
    const r = Math.max(1.4, step * k * 0.55)
    const far = reach(b)
    const base = g.globalAlpha
    if (real < 1)
      for (let i = 0; i < dots.length; i++) {
        const d = dots[i]
        // Cada punto llega en espiral desde lejos, a su tiempo, con un color de la paleta.
        const p = expoInOut(phase(t, 0.05 + hash(i * 3.1) * 0.7, 1))
        const angle = hash(i * 7.3) * TAU + (1 - p) * 2.4
        const away = far * (0.3 + 0.7 * hash(i * 1.9)) * (1 - p)
        g.globalAlpha = base * (1 - real) * (0.3 + 0.7 * p)
        g.fillStyle = colors[i % 3]
        g.beginPath()
        g.arc(d.x * k + Math.cos(angle) * away, y + d.y * k + Math.sin(angle) * away, r * (1 + (1 - p)), 0, TAU)
        g.fill()
      }
    g.globalAlpha = base * real
    if (real > 0) {
      g.translate(0, y)
      const s = 0.96 + 0.04 * backOut(real)
      g.scale(s, s)
      put(g, a.canvas, a, k)
    }
  },
  1.8,
)

intro(
  'li-trazo',
  (b, a, k, y) => {
    const { g, t } = b
    const line = outline(a, b.accent, 5)
    const drawn = expoInOut(phase(t, 0.1, 1.5))
    const fill = expoOut(phase(t, 1.35, 0.8))
    const W = a.w * k
    const H = a.h * k
    g.translate(0, y)
    if (drawn > 0) {
      g.save()
      g.beginPath()
      // Un logo ancho se dibuja de izquierda a derecha; uno más cuadrado, dando la vuelta.
      if (a.w / a.h > 1.8) g.rect(-W / 2, -H / 2, W * drawn, H)
      else {
        g.moveTo(0, 0)
        g.arc(0, 0, Math.hypot(W, H), -Math.PI / 2, -Math.PI / 2 + TAU * drawn)
        g.closePath()
      }
      g.clip()
      g.globalAlpha *= 1 - 0.7 * fill
      put(g, line, a, k)
      g.restore()
    }
    if (fill <= 0) return
    g.globalAlpha *= fill
    g.scale(0.97 + 0.03 * fill, 0.97 + 0.03 * fill)
    put(g, a.canvas, a, k)
  },
  1.8,
)

intro(
  'li-minimal',
  (b, a, k, y) => {
    const { g, t } = b
    const W = a.w * k
    const H = a.h * k
    const span = (W + 90) * expoInOut(phase(t, 0.05, 0.6))
    const gap = (H / 2 + 14) * expoInOut(phase(t, 0.55, 0.7))
    // Las dos líneas se recogen hacia los lados cuando el logo ya está.
    const piece = mixed(span / 2, 46, expoInOut(phase(t, 1.7, 0.8)))
    g.translate(0, y)
    g.fillStyle = b.accent
    for (const edge of [-gap, gap]) {
      g.fillRect(-span / 2, edge - 2, piece, 4)
      g.fillRect(span / 2 - piece, edge - 2, piece, 4)
    }
    // El logo sube desde detrás de la línea de abajo.
    const rise = expoOut(phase(t, 0.75, 0.9))
    if (rise <= 0) return
    g.beginPath()
    g.rect(-W, -gap, W * 2, gap * 2)
    g.clip()
    put(g, a.canvas, a, k, 0, (1 - rise) * H * 1.05)
  },
  1.5,
)

intro(
  'li-rebanadas',
  (b, a, k, y) => {
    const { g, t } = b
    const n = 7
    const W = a.w * k
    const H = a.h * k
    const far = b.frame.w * 0.65
    const [A, B] = palette(b)
    for (let i = 0; i < n; i++) {
      const from = i % 2 ? 1 : -1
      const top = y - H / 2 + (a.h / n) * i * k
      const tall = (a.h / n) * k + 0.5
      // Primero cruza la franja de color; detrás llega su trozo de logo.
      const grow = expoInOut(phase(t, 0.05 + i * 0.06, 0.6))
      const leave = expoInOut(phase(t, 0.6 + i * 0.06, 0.5))
      const bar = W * 1.1 * (grow - leave)
      if (bar > 0.5) {
        g.fillStyle = i % 2 ? A : B
        g.fillRect(from < 0 ? -W * 0.55 + W * 1.1 * leave : W * 0.55 - W * 1.1 * grow, top, bar, tall)
      }
      const slide = expoOut(phase(t, 0.3 + i * 0.06, 0.8))
      if (slide > 0) g.drawImage(a.canvas, 0, (a.h / n) * i, a.w, a.h / n, -W / 2 + from * (1 - slide) * far, top, W, tall)
    }
  },
  1.5,
)

intro(
  'li-glitch',
  (b, a, k, y) => {
    const { g, t } = b
    const beat = Math.floor(t * 24)
    const calm = phase(t, 0.3, 1.5)
    // Se calma, y luego da un tirón de vez en cuando.
    let amount = 1 - expoOut(calm)
    if (calm >= 1 && hash(Math.floor(t * 6) * 1.7) > 0.86) amount = 0.35
    if (t < 0.45 && hash(beat * 2.3) < 0.4) return
    const W = a.w * k
    const H = a.h * k
    if (amount > 0.01) {
      g.save()
      g.globalAlpha *= 0.85
      put(g, tinted(a, '#ff2d55'), a, k, amount * 26, y)
      put(g, tinted(a, '#18e0ff'), a, k, -amount * 26, y)
      g.restore()
    }
    const bands = 9
    for (let i = 0; i < bands; i++) {
      const top = (a.h / bands) * i
      const jolt = hash(beat * 0.37 + i * 3.1) > 0.55 ? (hash(beat * 1.3 + i) - 0.5) * W * 0.35 * amount : 0
      g.drawImage(a.canvas, 0, top, a.w, a.h / bands, -W / 2 + jolt, y - H / 2 + top * k, W, (a.h / bands) * k + 0.5)
    }
    if (amount > 0.05)
      for (let i = 0; i < 6; i++) {
        if (hash(beat * 0.71 + i * 5.3) < 0.5) continue
        g.fillStyle = i % 2 ? rgba(b.accent, 0.75 * amount) : rgba('#ffffff', 0.5 * amount)
        g.fillRect((hash(i * 9 + beat) - 0.6) * W, y + (hash(i * 4 + beat * 2) - 0.5) * H, W * (0.05 + 0.3 * hash(i + beat * 3)), H * 0.05)
      }
  },
  1.5,
)
