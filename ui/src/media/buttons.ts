/**
 * Las piezas «btn-» de model/kit-buttons.ts. Unidades: 1000 = el alto del cuadro (o su ancho × 1,2),
 * con el origen en el centro del botón.
 */
import { buttonMove, buttonSign } from '../model/kit-buttons'
import { clamp, DRAW, hash, icon, rgba, TAU, type Brush } from './elements'
import { alVolverGrafica } from './grafica.ts'
import { blob, box, clipped, fill, halo, inner, rim, ring, slope } from './lightui'
import { unit } from './parts'
import { burst, expoInOut, expoOut, font, mixed, overshoot, phase, pointer, rows, step, travel } from './stage'

type G = Brush['g']

const W = 560
const H = 150
const WHITE = '#ffffff'

/** Registra un botón que mide `wide` de ancho: en un cuadro estrecho se encoge para caber. */
const fit =
  (wide: number, draw: (b: Brush) => void) =>
  (b: Brush): void => {
    const k = Math.min(1, (b.frame.w * 0.94) / wide)
    b.g.save()
    b.g.scale(k, k)
    appear(b, () => draw(b))
    b.g.restore()
  }

/** Entra creciendo un poco. */
function appear(b: Brush, draw: () => void): void {
  return unit(() => {
    const k = phase(b.t, 0, 0.55)
    if (k <= 0) return
    const g = b.g
    g.save()
    g.globalAlpha *= clamp(k * 2)
    g.translate(0, (1 - expoOut(k)) * 26)
    const s = mixed(0.86, 1, overshoot(k))
    g.scale(s, s)
    draw()
    g.restore()
  })
}

let noise: OffscreenCanvas | undefined
alVolverGrafica(() => (noise = undefined))
/** El grano fino de los botones brillantes (siempre el mismo). */
function grain(b: Brush, path: Path2D, strength: number): void {
  if (!noise) {
    noise = new OffscreenCanvas(96, 96)
    const g = noise.getContext('2d')!
    const pixels = g.createImageData(96, 96)
    for (let i = 0; i < 96 * 96; i++) {
      const v = hash(i) > 0.5 ? 255 : 0
      pixels.data.set([v, v, v, hash(i + 9999) * 120], i * 4)
    }
    g.putImageData(pixels, 0, 0)
  }
  const g = b.g
  g.save()
  g.clip(path)
  g.globalAlpha *= strength
  g.fillStyle = g.createPattern(noise, 'repeat')!
  g.fillRect(-1000, -500, 2000, 1000)
  g.restore()
}

// ---------- El texto con su icono ----------

/** Dibuja el icono en (x, y) con su movimiento. */
function mark(b: Brush, name: string, x: number, y: number, size: number, color: string, move: string, offset = 0): void {
  if (!name || name === 'none') return
  const g = b.g
  const t = b.t + offset
  g.save()
  g.translate(x, y)
  if (move === 'desliza') g.translate(Math.max(0, Math.sin(t * 4)) * size * 0.22, 0)
  else if (move === 'vuela') {
    // Quieto un rato, sale por la derecha y entra por la izquierda.
    const p = (t % 2.2) / 2.2
    if (p > 0.55 && p < 0.75) {
      const k = (p - 0.55) / 0.2
      g.globalAlpha *= 1 - k
      g.translate(k * k * size * 1.4, -k * k * size * 0.9)
    } else if (p >= 0.75) {
      const k = expoOut((p - 0.75) / 0.25)
      g.globalAlpha *= k
      g.translate((k - 1) * size * 1.2, (1 - k) * size * 0.7)
    }
  } else if (move === 'rebota') g.translate(0, -Math.abs(Math.sin(t * 3.4)) * size * 0.24)
  else if (move === 'gira') g.rotate(t * 1.8)
  else if (move === 'late') {
    const s = 1 + 0.2 * Math.max(0, Math.sin(t * 5)) ** 2
    g.scale(s, s)
  } else if (move === 'sacude') {
    const p = t % 1.8
    if (p < 0.6) g.rotate(Math.sin(p * 38) * 0.32 * (1 - p / 0.6))
  }
  if (name === 'punto') {
    g.fillStyle = color
    g.beginPath()
    g.arc(0, 0, size * 0.3, 0, TAU)
    g.fill()
  } else icon(b, name, 0, 0, size, color, 2.1)
  g.restore()
}

/** El texto y el icono juntos y centrados, cada uno a su lado. */
function label(b: Brush, color: string | CanvasGradient, size = 46, y = 0, value = b.title.text, glyph?: string): void {
  return unit(() => {
    const g = b.g
    const graphic = b.title.graphic!
    const [, side] = buttonSign(graphic.kind) ?? ['', 'derecha' as const]
    const name = glyph ?? graphic.icon ?? 'none'
    const left = (graphic.iconSide ? graphic.iconSide : side) === 'izquierda'
    const has = name !== 'none'
    const big = size * 1.12
    const gap = size * 0.42
    font(b, size, 600)
    const room = W - 90 - (has ? big + gap : 0)
    const wide = g.measureText(value).width
    const shrink = wide > room ? room / wide : 1
    if (shrink < 1) font(b, size * shrink, 600)
    const words = wide * shrink
    const total = words + (has && words ? gap : 0) + (has ? big : 0)
    const from = -total / 2
    g.textAlign = 'left'
    g.textBaseline = 'middle'
    g.fillStyle = color
    g.fillText(value, from + (has && left ? big + (words ? gap : 0) : 0), y + 2)
    if (has) mark(b, name, left ? from + big / 2 : from + total - big / 2, y, big, typeof color === 'string' ? color : WHITE, graphic.move ?? buttonMove(graphic.kind))
  })
}

const pillPath = (w = W, h = H) => box(-w / 2, -h / 2, w, h)

/** Un filo de colores que da vueltas. */
function turning(g: G, t: number, colors: string[]): CanvasGradient {
  const paint = g.createConicGradient(t, 0, 0)
  ;[...colors, colors[0]].forEach((color, i) => paint.addColorStop(i / colors.length, color))
  return paint
}

/** Una luz arriba y un filo claro, como un botón de vidrio. */
function gloss(b: Brush, path: Path2D, strength = 1, w = W, h = H): void {
  rim(b.g, path, slope(b.g, -w / 2, -h / 2, w, h, Math.PI / 2, [[0, `rgba(255,255,255,${0.7 * strength})`], [0.45, 'rgba(255,255,255,0.05)'], [1, `rgba(255,255,255,${0.35 * strength})`]]), 2.4)
}

// ---------- Píldora con halo ----------

DRAW['btn-generate'] = fit(W + 70, (b) => {
  const g = b.g
  const breath = 1 + Math.sin(b.t * 2.2) * 0.012
  const outer = box((-W / 2 - 24) * breath, (-H / 2 - 24) * breath, (W + 48) * breath, (H + 48) * breath)
  fill(g, outer, rgba(b.accent, 0.16))
  rim(g, outer, rgba(b.panel, 0.35), 2)
  const path = pillPath()
  halo(b, path, rgba(b.accent, 0.7), 44, 1, 10)
  fill(g, path, slope(g, -W / 2, -H / 2, W, H, Math.PI / 2, [[0, b.panel], [0.42, b.accent], [1, b.accent]]))
  clipped(g, path, () => {
    blob(g, Math.sin(b.t * 0.9) * 90, H * 0.62, W * 0.36, H * 0.62, b.panel, 0.95)
    blob(g, -W * 0.42, H * 0.1, W * 0.22, H * 0.8, '#000000', 0.16)
    blob(g, W * 0.42, H * 0.1, W * 0.22, H * 0.8, '#000000', 0.16)
  })
  grain(b, path, 0.35)
  gloss(b, path)
  label(b, b.ink)
})

// ---------- Barra que se abre ----------

DRAW['btn-tabs'] = (b) => {
  const g = b.g
  const list = rows(b.second).slice(0, 5).map((line) => {
    const [glyph = 'house', name = ''] = line.split('|')
    return { glyph, name }
  })
  if (!list.length) return
  const { index, age } = step(b, list.length, 1.8)
  const before = b.t < age + 0.001 ? index : (index + list.length - 1) % list.length
  const k = expoInOut(clamp(age / 0.5))
  const d = 118
  const gap = 18
  font(b, 36, 600)
  const open = list.map((item, i) => (i === index ? k : i === before && before !== index ? 1 - k : 0))
  const extra = list.map((item) => g.measureText(item.name).width + 34)
  const widths = list.map((_, i) => d + open[i] * extra[i])
  const total = widths.reduce((sum, w) => sum + w, 0) + gap * (list.length - 1) + 32
  const widest = list.length * d + gap * (list.length - 1) + 32 + Math.max(...extra)
  fit(widest, () => {
    const bar = box(-total / 2, -d / 2 - 16, total, d + 32)
    halo(b, bar, 'rgba(0,0,0,0.45)', 40, 1, 16)
    fill(g, bar, b.ink)
    rim(g, bar, 'rgba(255,255,255,0.1)', 1.6)
    let x = -total / 2 + 16
    list.forEach((item, i) => {
      const w = widths[i]
      const slot = box(x, -d / 2, w, d)
      fill(g, slot, '#2a2c32')
      if (open[i] > 0.01) {
        g.save()
        g.globalAlpha *= open[i]
        halo(b, slot, rgba(b.accent, 0.55), 30)
        fill(g, slot, slope(g, x, -d / 2, w, d, Math.PI / 2, [[0, b.panel], [1, b.accent]]))
        gloss(b, slot, 0.8, w, d)
        g.restore()
      }
      mark(b, item.glyph, x + d / 2, 0, 48, open[i] > 0.5 ? b.ink : '#c9ccd4', open[i] > 0.5 ? (b.title.graphic!.move ?? 'late') : 'quieto', i)
      if (open[i] > 0.02) {
        g.save()
        g.clip(slot)
        g.globalAlpha *= clamp(open[i] * 1.6 - 0.4)
        font(b, 36, 600)
        g.textAlign = 'left'
        g.textBaseline = 'middle'
        g.fillStyle = b.ink
        g.fillText(item.name, x + d - 14, 2)
        g.restore()
      }
      x += w + gap
    })
  })(b)
}

// ---------- Mancha que pasa ----------

DRAW['btn-blob'] = fit(W + 30, (b) => {
  const g = b.g
  const path = pillPath()
  halo(b, path, rgba(b.accent, 0.4), 46, 1, 14)
  fill(g, path, slope(g, -W / 2, -H / 2, W, H, Math.PI / 2, [[0, WHITE], [1, '#e4f7ff']]))
  clipped(g, path, () => {
    const x = Math.sin(b.t * 1.3) * W * 0.4
    blob(g, x, H * 0.45 + Math.cos(b.t * 1.7) * 18, W * 0.3, H * 0.9, b.accent, 0.9)
    blob(g, -x * 0.7, -H * 0.4, W * 0.28, H * 0.7, b.panel, 0.85)
  })
  rim(g, path, 'rgba(255,255,255,0.95)', 3)
  label(b, b.ink)
})

// ---------- Borde degradado ----------

DRAW['btn-outline'] = fit(W + 30, (b) => {
  const g = b.g
  const path = pillPath()
  halo(b, path, rgba(b.accent, 0.35), 34)
  fill(g, path, '#0b1030')
  clipped(g, path, () => blob(g, Math.sin(b.t * 0.8) * W * 0.3, H * 0.75, W * 0.3, H * 0.55, b.panel, 0.45))
  rim(g, path, turning(g, b.t * 0.9, [b.accent, b.panel, rgba(b.panel, 0.25), b.panel]), 4)
  label(b, b.ink)
})

// ---------- Aurora con luz abajo ----------

DRAW['btn-aurora'] = fit(W + 30, (b) => {
  const g = b.g
  const path = pillPath()
  halo(b, path, rgba(b.accent, 0.5), 44, 1, 12)
  fill(g, path, slope(g, -W / 2, -H / 2, W, H, 0.3, [[0, b.accent], [1, b.panel]]))
  clipped(g, path, () => {
    const s = Math.sin(b.t * 0.9)
    blob(g, -W * 0.3 + s * 60, -H * 0.2, W * 0.34, H, b.accent, 0.9)
    blob(g, W * 0.32 - s * 50, H * 0.05, W * 0.3, H * 0.95, b.panel, 0.95)
    blob(g, s * 70, H * 0.72, W * 0.34, H * 0.55, WHITE, 0.95)
  })
  grain(b, path, 0.22)
  gloss(b, path, 0.8)
  label(b, b.ink)
})

// ---------- Borde arcoíris ----------

DRAW['btn-rainbow'] = fit(W + 30, (b) => {
  const g = b.g
  const path = pillPath()
  const colors = turning(g, b.t * 1.2, [b.accent, '#ffc857', b.panel, '#6a5cff'])
  g.save()
  g.shadowColor = rgba(b.accent, 0.45)
  g.shadowBlur = 40 * b.u
  fill(g, path, '#0b0b10')
  g.restore()
  rim(g, path, colors, 4.5)
  clipped(g, path, () => blob(g, Math.sin(b.t) * W * 0.25, H * 0.8, W * 0.34, H * 0.4, b.panel, 0.28))
  label(b, b.ink)
})

// ---------- Luces suaves ----------

DRAW['btn-embers'] = fit(W + 30, (b) => {
  const g = b.g
  const path = pillPath()
  halo(b, path, 'rgba(0,0,0,0.45)', 36, 1, 14)
  fill(g, path, '#101014')
  clipped(g, path, () => {
    const colors = [b.accent, b.panel, '#1fc8a8', '#ffb347']
    colors.forEach((color, i) => {
      const t = b.t * (0.5 + i * 0.12) + i * 1.9
      blob(g, (i / 3 - 0.5) * W * 0.8 + Math.sin(t) * 60, (i % 2 ? 1 : -1) * H * 0.42 + Math.cos(t * 1.3) * 20, W * 0.2, H * 0.62, color, 0.6)
    })
  })
  grain(b, path, 0.2)
  rim(g, path, 'rgba(255,255,255,0.16)', 2)
  label(b, b.ink)
})

// ---------- Nebulosa ----------

DRAW['btn-nebula'] = fit(W + 30, (b) => {
  const g = b.g
  const path = pillPath()
  halo(b, path, rgba(b.panel, 0.55), 46)
  fill(g, path, '#0a0c3a')
  clipped(g, path, () => {
    const s = b.t * 0.45
    blob(g, Math.sin(s) * W * 0.3, Math.cos(s * 1.4) * 30, W * 0.4, H * 0.8, b.accent, 0.95)
    blob(g, Math.cos(s * 0.8) * W * 0.35, Math.sin(s * 1.1) * 40 + 20, W * 0.26, H * 0.75, b.panel, 0.85)
    blob(g, -Math.sin(s * 1.2) * W * 0.4, -30, W * 0.16, H * 0.5, '#ff7ad1', 0.45)
    for (let i = 0; i < 34; i++) {
      g.fillStyle = `rgba(255,255,255,${0.25 + 0.65 * Math.abs(Math.sin(b.t * (1 + hash(i)) + i))})`
      g.beginPath()
      g.arc((hash(i + 3) - 0.5) * W, (hash(i + 41) - 0.5) * H, 0.8 + hash(i + 17) * 1.8, 0, TAU)
      g.fill()
    }
  })
  rim(g, path, 'rgba(255,255,255,0.85)', 2.6)
  label(b, b.ink)
})

// ---------- Borde de neón ----------

DRAW['btn-neon'] = fit(W + 40, (b) => {
  const g = b.g
  const path = pillPath()
  const beat = 0.5 + 0.5 * Math.sin(b.t * 2.4)
  halo(b, path, rgba(b.accent, 0.55 + beat * 0.35), 30 + beat * 24, 1)
  fill(g, path, '#070914')
  inner(b, path, rgba(b.accent, 0.55 + beat * 0.3), 36)
  rim(g, path, slope(g, -W / 2, -H / 2, W, H, 0.25 + Math.sin(b.t * 0.8) * 0.2, [[0, b.accent], [0.5, rgba(b.panel, 0.75)], [1, b.accent]]), 3.4)
  label(b, b.ink)
})

// ---------- Luz en el centro ----------

DRAW['btn-core'] = fit(W + 30, (b) => {
  const g = b.g
  const path = pillPath()
  halo(b, path, rgba(b.accent, 0.8), 52, 1, 8)
  fill(g, path, b.accent)
  clipped(g, path, () => {
    const beat = 1 + Math.sin(b.t * 2) * 0.1
    blob(g, 0, H * 0.15, W * 0.36 * beat, H * 0.75 * beat, b.panel, 0.9)
    blob(g, -W * 0.45, -H * 0.2, W * 0.24, H * 0.9, '#04106a', 0.6)
    blob(g, W * 0.45, -H * 0.2, W * 0.24, H * 0.9, '#04106a', 0.6)
    // Un brillo que cruza de vez en cuando.
    const x = -W + ((b.t % 2.8) / 1.1) * W
    g.fillStyle = slope(g, x, -H / 2, 130, H, 0, [[0, 'rgba(255,255,255,0)'], [0.5, 'rgba(255,255,255,0.35)'], [1, 'rgba(255,255,255,0)']])
    g.transform(1, 0, -0.35, 1, 0, 0)
    g.fillRect(x, -H, 130, H * 2)
  })
  gloss(b, path)
  label(b, b.ink)
})

// ---------- Relleno que sube ----------

DRAW['btn-liquid'] = fit(W + 30, (b) => {
  const g = b.g
  const path = pillPath()
  const { age, every } = step(b, 1, 3.2)
  const level = expoInOut(clamp((age - 0.5) / (every * 0.4))) - expoInOut(clamp((age - every + 0.5) / 0.5))
  halo(b, path, rgba(b.accent, 0.3 * level), 40)
  fill(g, path, b.panel)
  label(b, b.ink)
  const surface = H / 2 + 16 - level * (H + 36)
  const wave = new Path2D()
  wave.moveTo(-W / 2, H)
  for (let x = -W / 2; x <= W / 2; x += 20) wave.lineTo(x, surface + Math.sin(x * 0.025 + b.t * 5) * 9)
  wave.lineTo(W / 2, H)
  wave.closePath()
  g.save()
  g.clip(path)
  g.clip(wave)
  fill(g, path, b.accent)
  label(b, b.panel)
  g.restore()
  rim(g, path, b.accent, 3)
})

// ---------- Botón con clic ----------

DRAW['btn-click'] = fit(W + 60, (b) => {
  const g = b.g
  const { age, every } = step(b, 1, 2.4)
  const hit = every * 0.45
  const press = clamp((age - hit) / 0.08) - clamp((age - hit - 0.14) / 0.2)
  g.save()
  g.scale(1 - press * 0.05, 1 - press * 0.07)
  const path = pillPath()
  halo(b, path, rgba(b.accent, 0.55 - press * 0.25), 44 - press * 20, 1, 16 - press * 10)
  fill(g, path, slope(g, -W / 2, -H / 2, W, H, Math.PI / 2, [[0, b.panel], [1, b.accent]]))
  clipped(g, path, () => {
    // La onda que sale desde donde se pulsa.
    const k = clamp((age - hit) / 0.6)
    if (k > 0 && k < 1) {
      g.fillStyle = `rgba(255,255,255,${0.4 * (1 - k)})`
      g.fill(ring(120, 20, 30 + expoOut(k) * W * 0.8))
    }
  })
  gloss(b, path, 0.8)
  label(b, b.ink)
  g.restore()
  const into = expoInOut(clamp(age / (hit - 0.05)))
  const away = expoInOut(clamp((age - hit - 0.5) / (every - hit - 0.5)))
  const [x, y] = away > 0 ? travel([130, 20], [300, 190], away) : travel([300, 190], [130, 20], into)
  burst(b, 'chispas', 130, 20, clamp((age - hit) / 0.5), 0.8)
  pointer(b, 'blanca', x, y, 1.5, press)
})

// ---------- Descarga que termina ----------

DRAW['btn-download'] = fit(W + 30, (b) => {
  const g = b.g
  const path = pillPath()
  const { age, every } = step(b, 1, 3.6)
  const done = every * 0.68
  const progress = clamp((age - 0.7) / (done - 0.7))
  const ready = clamp((age - done) / 0.35)
  halo(b, path, rgba(ready > 0 ? b.panel : '#000000', 0.45), 40, 1, 14)
  fill(g, path, b.accent)
  clipped(g, path, () => {
    g.fillStyle = rgba(b.panel, 0.45 + 0.55 * ready)
    g.fillRect(-W / 2, -H / 2, W * progress, H)
  })
  rim(g, path, 'rgba(255,255,255,0.18)', 2)
  if (age > 0.7 && ready <= 0) label(b, b.ink, 46, 0, `${Math.round(progress * 100)} %`, 'none')
  else if (ready > 0) {
    g.save()
    const s = mixed(0.6, 1, overshoot(ready))
    g.scale(s, s)
    label(b, b.ink, 46, 0, b.second, b.title.graphic!.icon === 'none' ? 'none' : 'check')
    g.restore()
  } else label(b, b.ink)
})

// ---------- Interruptor ----------

DRAW['btn-switch'] = fit(W + 30, (b) => {
  const g = b.g
  const { age } = step(b, 1, 1.8)
  const every = Math.max(0.3, b.title.graphic?.interval ?? 1.8)
  const odd = Math.floor(b.t / every) % 2 === 1
  const k = expoInOut(clamp(age / 0.35))
  const on = b.t < every ? 0 : odd ? k : 1 - k
  const path = pillPath()
  halo(b, path, 'rgba(0,0,0,0.4)', 36, 1, 14)
  fill(g, path, '#15161b')
  rim(g, path, 'rgba(255,255,255,0.12)', 2)
  font(b, 44, 600)
  g.textAlign = 'left'
  g.textBaseline = 'middle'
  g.fillStyle = b.ink
  g.fillText(b.title.text, -W / 2 + 56, 2)
  const track = box(W / 2 - 190, -42, 146, 84)
  fill(g, track, b.panel)
  if (on > 0) {
    g.save()
    g.globalAlpha *= on
    halo(b, track, rgba(b.accent, 0.6), 30)
    fill(g, track, b.accent)
    g.restore()
  }
  const knob = ring(W / 2 - 148 + on * 62, 0, 34)
  halo(b, knob, 'rgba(0,0,0,0.35)', 14, 1, 5)
  fill(g, knob, WHITE)
})

// ---------- Botones redondos ----------

DRAW['btn-round'] = (b) => {
  const g = b.g
  const list = rows(b.second).slice(0, 6).map((line) => {
    const [glyph = 'heart', name = ''] = line.split('|')
    return { glyph, name }
  })
  if (!list.length) return
  const { index, age } = step(b, list.length, 1.2)
  const d = 150
  const gap = 56
  const total = list.length * d + (list.length - 1) * gap
  fit(total + 60, () => {
    list.forEach((item, i) => {
      const x = -total / 2 + d / 2 + i * (d + gap)
      const live = i === index ? expoOut(clamp(age / 0.4)) : 0
      g.save()
      g.translate(x, -live * 14)
      const s = 1 + live * 0.1
      g.scale(s, s)
      const path = ring(0, 0, d / 2)
      halo(b, path, rgba(i % 2 ? b.panel : b.accent, 0.35 + live * 0.45), 30 + live * 24, 1, 10)
      fill(g, path, slope(g, -d / 2, -d / 2, d, d, 0.9, [[0, i % 2 ? b.panel : b.accent], [1, i % 2 ? b.accent : b.panel]]))
      grain(b, path, 0.25)
      rim(g, path, 'rgba(255,255,255,0.45)', 2.4)
      mark(b, item.glyph, 0, 0, 66, b.ink, live > 0 ? (b.title.graphic!.move ?? 'late') : 'quieto', i)
      g.restore()
      if (item.name) {
        font(b, 32, 600)
        g.textAlign = 'center'
        g.textBaseline = 'middle'
        g.fillStyle = b.ink
        g.fillText(item.name, x, d / 2 + 48)
      }
    })
  })(b)
}
