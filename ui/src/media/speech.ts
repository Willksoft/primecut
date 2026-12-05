/** Las piezas de model/kit-speech.ts, en un cuadro de 720×1280 con el origen en su centro. */
import { unit } from './parts'
import { box, circle, fit, flat, glow, line, measure, pair, piece, soft, wordmark, wrap, write, type Space } from './agents'
import { clamp, DRAW, hash, icon, rgba, TAU } from './elements'
import { counted, curve, expoIn, expoInOut, expoOut, mixed, overshoot, phase, rows } from './stage'

/** El color `a` mezclado con `z`; ambos en #rrggbb. */
function mixColor(a: string, z: string, k: number): string {
  const part = (hex: string, at: number) => parseInt(hex.slice(at, at + 2), 16)
  return `#${[1, 3, 5].map((at) => Math.round(part(a, at) + (part(z, at) - part(a, at)) * k).toString(16).padStart(2, '0')).join('')}`
}

interface SpherePaint {
  base: [string, string, string]
  /** Un color de luz por cada mancha. */
  lights: string[]
  rim: string
  shade: number
  strength: number
}

/** Esfera: degradado de fondo y manchas de luz que giran por dentro. */
function sphere(p: Space, x: number, y: number, r: number, seed: number, paint: SpherePaint): void {
  return unit(() => {
    const { g, t } = p
    if (r <= 1) return
    g.save()
    g.beginPath()
    g.arc(x, y, r, 0, TAU)
    g.clip()
    const base = g.createLinearGradient(x, y - r, x + r * 0.4, y + r)
    base.addColorStop(0, paint.base[0])
    base.addColorStop(0.45, paint.base[1])
    base.addColorStop(1, paint.base[2])
    g.fillStyle = base
    g.fillRect(x - r, y - r, r * 2, r * 2)
    paint.lights.forEach((color, i) => {
      const a = hash(seed + i) * TAU + t * (0.35 + hash(seed + i + 4) * 0.4) * (i % 2 ? 1 : -1)
      glow(g, x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.45, r * (0.5 + hash(seed + i + 9) * 0.35), color, paint.strength)
    })
    const shade = g.createRadialGradient(x - r * 0.2, y - r * 0.3, r * 0.3, x, y, r)
    shade.addColorStop(0, 'rgba(0,0,0,0)')
    shade.addColorStop(1, `rgba(0,0,0,${paint.shade})`)
    g.fillStyle = shade
    g.fillRect(x - r, y - r, r * 2, r * 2)
    g.restore()
    circle(g, x, y, r, undefined, paint.rim, 1)
  })
}

/** Esfera plateada: bandas de luz que se mueven por dentro. */
export function silver(p: Space, x: number, y: number, r: number, seed = 0): void {
  sphere(p, x, y, r, seed, {
    base: ['#e9e9e9', '#7d7d7d', '#2c2c2c'],
    lights: ['#1a1a1a', '#ffffff', '#1a1a1a', '#ffffff', '#1a1a1a', '#ffffff'],
    rim: 'rgba(255,255,255,0.35)',
    shade: 0.42,
    strength: 0.75,
  })
}

/** La esfera sola y centrada: manchas grandes de color que giran despacio. «Tamaño» 1 la deja a media altura. */
DRAW['nv-orb'] = piece((p) => {
  const { g, t, b } = p
  const come = expoOut(phase(t, 0, 0.35))
  const r = 220 * mixed(0.92, 1, come) * (1 + 0.012 * Math.sin(t * 3.1))
  g.globalAlpha *= come
  g.save()
  g.beginPath()
  g.arc(0, 0, r, 0, TAU)
  g.clip()
  g.rotate(t * 0.42)
  const base = g.createLinearGradient(-r, -r, r * 0.7, r * 0.7)
  base.addColorStop(0, b.panel)
  base.addColorStop(0.35, b.panel)
  base.addColorStop(0.75, b.accent)
  base.addColorStop(1, b.accent)
  g.fillStyle = base
  g.fillRect(-r * 1.5, -r * 1.5, r * 3, r * 3)
  const drift = (k: number) => Math.sin(t * k) * r * 0.16
  glow(g, r * 0.62 + drift(1.3), -r * 0.2, r * 0.95, b.accent, 0.95)
  glow(g, -r * 0.5, -r * 0.55 + drift(0.9), r * 0.9, b.panel, 0.9)
  glow(g, -r * 0.3 + drift(1.1), r * 0.52, r * 0.82, b.ink, 1)
  glow(g, -r * 0.3 + drift(1.1), r * 0.52, r * 0.45, b.ink, 0.9)
  glow(g, r * 0.2, r * 0.78 + drift(1.7), r * 0.55, b.accent, 0.7)
  g.restore()
  circle(g, 0, 0, r, undefined, 'rgba(255,255,255,0.6)', 2)
})

/** Esfera de color: dos colores de degradado que fluyen por dentro. */
function orb(p: Space, x: number, y: number, r: number, main: string, second: string, seed = 0): void {
  const light = (color: string) => mixColor(color, '#ffffff', 0.45)
  sphere(p, x, y, r, seed, {
    base: [light(main), mixColor(main, '#ffffff', 0.8), second],
    lights: [main, second, light(main), light(second)],
    rim: 'rgba(255,255,255,0.42)',
    shade: 0.26,
    strength: 0.82,
  })
}

/** Texto que va apareciendo palabra a palabra, centrado, en hasta varias líneas. */
function spoken(p: Space, text: string, y: number, size: number, color: string, count: number, max: number): void {
  if (!text.trim()) return
  const lines = wrap(p, text, size, max)
  let n = 0
  lines.forEach((value, row) => {
    const words = value.split(' ')
    let x = -measure(p, value, size) / 2
    for (const word of words) {
      const k = clamp(count - n)
      if (k > 0) {
        p.g.globalAlpha = k
        write(p, word, x, y + row * size * 1.3, size, color, 500, 'left')
        p.g.globalAlpha = 1
      }
      x += measure(p, `${word} `, size)
      n++
    }
  })
}

DRAW['se-brand'] = piece((p) => {
  const { g, t, b } = p
  const shrink = expoInOut(phase(t, 0.25, 0.7))
  if (shrink < 1) {
    const w = mixed(42, 9, shrink)
    const h = mixed(165, 40, shrink)
    const gap = mixed(30, 7, shrink)
    for (const side of [-1, 1]) {
      const x = side < 0 ? -gap / 2 - w : gap / 2
      const fill = g.createLinearGradient(x, -h / 2, x + w, h / 2)
      fill.addColorStop(0, '#d0d0d0')
      fill.addColorStop(0.55, '#4a4a4a')
      fill.addColorStop(1, '#262626')
      g.fillStyle = fill
      g.fillRect(x, -h / 2, w, h * expoOut(phase(t, side < 0 ? 0 : 0.08, 0.3)))
    }
    return
  }
  // La marca; después sus letras ruedan y dejan paso al nombre del producto.
  const roll = expoInOut(phase(t, 2.1, 0.5))
  const [first, second = ''] = pair(b.title.text)
  const leave = expoIn(phase(t, 3.05, 0.6))
  g.translate(-420 * leave, 0)
  g.scale(1 + 3 * leave, 1 + 3 * leave)
  if (roll < 1) {
    g.save()
    g.globalAlpha = 1 - roll
    g.translate(0, -50 * roll)
    wordmark(p, first, b.ink, 0, 0.85, 520)
    g.restore()
  }
  if (roll > 0 && second) {
    const size = fit(p, second, 62, 600)
    const open = expoOut(phase(t, 2.35, 0.9))
    const wide = measure(p, second, size)
    const shown = second.slice(0, Math.ceil(second.length * open))
    g.globalAlpha = roll
    write(p, shown, -wide / 2, 50 * (1 - roll), size, b.ink, 500, 'left')
    if (open < 1) box(g, -wide / 2 + measure(p, shown, size) + 4, -size * 0.55, 3, size * 1.1, 1, b.ink)
  }
})

DRAW['se-ask'] = piece((p) => {
  const { g, t, b } = p
  const lines = wrap(p, b.title.text, 25, 420)
  const h = 76 + lines.length * 36
  const count = clamp(t / 1.7) * b.title.text.length
  const card = overshoot(phase(t, 0, 0.45))
  g.save()
  g.scale(card, card)
  const sw = expoOut(phase(t, 1.2, 0.4))
  if (sw > 0) {
    box(g, -180, h / 2 - 30 + 40 * (sw - 1) + 6, 360, 90, 22, '#e7e6e2')
    write(p, b.second, -158, h / 2 + 34 + 40 * (sw - 1), 21, '#161616', 500, 'left')
    box(g, 112, h / 2 + 20 + 40 * (sw - 1), 48, 28, 14, '#555555')
    circle(g, mixed(126, 146, phase(t, 1.7, 0.3)), h / 2 + 34 + 40 * (sw - 1), 10, '#ffffff')
  }
  soft(p, 30, 'rgba(0,0,0,0.35)')
  box(g, -250, -h / 2, 500, h, 26, '#fdfdfd')
  flat(g)
  let left = count
  lines.forEach((value, i) => {
    write(p, value.slice(0, Math.max(0, Math.floor(left))), -222, -h / 2 + 40 + i * 36, 25, '#7b7b7b', 400, 'left')
    left -= value.length + 1
  })
  icon(p.b, 'send', 216, h / 2 - 30, 24, '#9a9a9a', 1.8)
  g.restore()
  const call = overshoot(phase(t, 1.9, 0.4))
  if (call > 0) {
    circle(g, 292, -10, 34 * call, '#ffffff')
    icon(p.b, 'phone', 292, -10, 28 * call, '#111111', 2.2)
  }
})

DRAW['se-orb'] = piece((p) => {
  const { g, t, b } = p
  const come = expoOut(phase(t, 0, 0.9))
  const x = mixed(-190, 0, come)
  const y = mixed(40, -60, come)
  const r = mixed(60, 130, come) * (1 + 0.025 * Math.sin(t * 3.1))
  // El gris de fábrica se queda igual que siempre; con otros colores, la esfera se tiñe.
  const factory = b.accent === '#9a9a9a' && b.panel === '#1c1c1c'
  // El halo que respira detrás.
  glow(g, 0, -60, 330, factory ? '#8a8a8a' : b.accent, 0.18 * phase(t, 2.6, 1))
  if (factory) silver(p, x, y, r)
  else orb(p, x, y, r, b.accent, b.panel, 5)
  const all = b.title.text.trim() ? b.title.text.trim().split(/\s+/).length : 0
  if (all > 0) spoken(p, b.title.text, 168, 22, rgba(b.ink, 0.92), counted(b, all, () => clamp((t - 1) / 3) * all), 600)
})

DRAW['se-reply'] = piece((p) => {
  const { g, t, b } = p
  glow(g, -80, -300, 420, '#6a6a6a', 0.16)
  silver(p, 0, -105, 152 * mixed(0.9, 1, overshoot(phase(t, 0, 0.6))) * (1 + 0.02 * Math.sin(t * 5)), 7)
  const words = b.title.text.split(/\s+/).length
  const count = counted(b, words, () => clamp((t - 0.4) / 3.2) * words)
  const lines = wrap(p, b.title.text, 22, 440)
  const seen = Math.max(1, wrap(p, b.title.text.split(/\s+/).slice(0, Math.max(1, Math.ceil(count))).join(' '), 22, 440).length)
  const w = seen === 1 ? measure(p, b.title.text.split(/\s+/).slice(0, Math.max(1, Math.ceil(count))).join(' '), 22) + 50 : 490
  const h = 34 + seen * 31
  g.globalAlpha = phase(t, 0.3, 0.3)
  box(g, -w / 2, 105, w, h, 18, '#262626', 'rgba(255,255,255,0.14)')
  let n = 0
  lines.slice(0, seen).forEach((value, row) => {
    let x = -w / 2 + 25
    for (const word of value.split(' ')) {
      g.globalAlpha = clamp(count - n + 0.25)
      write(p, word, x, 105 + 33 + row * 31, 22, b.ink, 400, 'left')
      x += measure(p, `${word} `, 22, 400)
      n++
    }
  })
})

DRAW['se-pills'] = piece((p) => {
  const { g, t, b } = p
  const list = rows(b.second).slice(0, 6)
  const spread = expoInOut(phase(t, 0.8, 0.8))
  list.forEach((name, i) => {
    const appear = overshoot(phase(t, i * 0.09, 0.4))
    if (appear <= 0) return
    const wide = measure(p, name, 24, 400) + 56
    // Primero en fila apretada, como burbujas; luego se abren y se ensanchan.
    const y = mixed(-100 + i * 52, (i - (list.length - 1) / 2) * 92, spread)
    const w = mixed(Math.max(54, wide * (1 - i * 0.17)), wide, spread) * appear
    g.save()
    box(g, -w / 2, y - 31, w, 62, 31, '#2a2a2a', 'rgba(255,255,255,0.16)')
    g.beginPath()
    g.roundRect(-w / 2, y - 31, w, 62, 31)
    g.clip()
    g.globalAlpha = 0.35 + 0.65 * spread
    write(p, name, 0, y + 1, 24, b.ink, 400)
    g.restore()
  })
})

const BLOCKS: [x: number, y: number, w: number, h: number][] = [[-123, -216, 246, 90], [30, -90, 200, 130], [-190, -66, 160, 92], [-156, 32, 146, 96], [-190, 140, 360, 58]]

DRAW['se-blocks'] = piece((p) => {
  const { g, t, b } = p
  const list = rows(b.second).slice(0, 5)
  const form = expoInOut(phase(t, 0, 0.7))
  // Al final se agrandan hasta salirse: así enlaza con la siguiente escena.
  const grow = expoInOut(phase(t, 1.3, 0.7))
  g.scale(mixed(1, 1.45, grow), mixed(1, 1.45, grow))
  list.forEach((name, i) => {
    const [x, y, w, h] = BLOCKS[i]
    const wide = measure(p, name, 22, 400) + 56
    const from: [number, number, number, number] = [-wide / 2, (i - (list.length - 1) / 2) * 92 - 31, wide, 62]
    const at = (n: number) => mixed(from[n], [x, y, w, h][n], form)
    const edge = g.createLinearGradient(at(0), at(1), at(0) + at(2), at(1) + at(3))
    edge.addColorStop(0, 'rgba(255,255,255,0.5)')
    edge.addColorStop(0.4, 'rgba(255,255,255,0.06)')
    edge.addColorStop(1, 'rgba(255,255,255,0.28)')
    box(g, at(0), at(1), at(2), at(3), mixed(31, 18, form), '#222222')
    g.strokeStyle = edge
    g.lineWidth = 1.6
    g.stroke()
    g.globalAlpha = 1 - grow * (i < 4 ? 1 : 0)
    const parts = wrap(p, name, 20, at(2) - 30, 400)
    parts.forEach((value, n) => write(p, value, at(0) + at(2) / 2, at(1) + at(3) / 2 + (n - (parts.length - 1) / 2) * 26, 20, rgba(b.ink, 0.85), 400))
    g.globalAlpha = 1
  })
})

function tile(p: Space, x: number, y: number, side: number, label: string, ink: string): void {
  const { g } = p
  soft(p, 40, 'rgba(0,0,0,0.4)')
  box(g, x - side / 2, y - side / 2, side, side, side * 0.2, '#242424', 'rgba(255,255,255,0.2)')
  flat(g)
  glow(g, x, y, side * 0.38, '#6e6e6e', 0.5)
  silver(p, x, y, side * 0.23, 3)
  write(p, label, x, y + side / 2 + 28, 18, rgba(ink, 0.85), 500)
}

DRAW['se-engine'] = piece((p) => {
  const { g, t, b } = p
  const [agent = '', hint = ''] = rows(b.second)
  const slide = expoInOut(phase(t, 1.2, 0.8))
  const bigger = expoInOut(phase(t, 2.4, 0.9))
  const x = mixed(0, mixed(-150, -190, bigger), slide)
  const k = overshoot(phase(t, 0, 0.5))
  if (slide > 0) {
    const cw = mixed(240, 350, bigger)
    const ch = mixed(160, 220, bigger)
    const cx = mixed(330, mixed(70, -20, bigger), slide)
    line(g, [[x + 115, 0], [cx, 0]], rgba(b.ink, 0.25), 1.4)
    soft(p, 40, 'rgba(0,0,0,0.4)')
    box(g, cx, -ch / 2, cw, ch, 26, '#202020', 'rgba(255,255,255,0.16)')
    flat(g)
    circle(g, cx + 38, -ch / 2 + 40, 15, '#3fb0a0')
    glow(g, cx + 34, -ch / 2 + 36, 14, '#8fd0ff', 0.9)
    write(p, agent, cx + 64, -ch / 2 + 41, mixed(18, 23, bigger), b.ink, 500, 'left')
    box(g, cx + 20, ch / 2 - 62, cw - 40, 42, 21, undefined, 'rgba(255,255,255,0.2)')
    write(p, hint, cx + 40, ch / 2 - 41, 17, rgba(b.ink, 0.45), 400, 'left')
  }
  tile(p, x, 0, mixed(250, 165, bigger) * k, b.title.text, b.ink)
})

DRAW['se-stack'] = piece((p) => {
  const { g, t, b } = p
  const lines = rows(b.second)
  const cells = (lines[0] ?? '').split('|')
  const bands = lines.slice(1, 3)
  const [side = '', ...items] = (lines[3] ?? '').split('|')
  const aside = expoInOut(phase(t, 1.8, 0.6))
  g.translate(mixed(0, -118, aside), 0)
  g.scale(mixed(1, 0.82, aside), mixed(1, 0.82, aside))
  const w = 560
  const block = (x: number, y: number, bw: number, bh: number, label: string, at: number, fill: string, color = b.ink, size = 20) => {
    const k = expoOut(phase(t, at, 0.4))
    if (k <= 0) return
    g.globalAlpha = k
    box(g, x, y + 18 * (1 - k), bw, bh, 14, fill)
    write(p, label, x + bw / 2, y + bh / 2 + 18 * (1 - k), fit(p, label, size, bw - 24), color, 500)
    g.globalAlpha = 1
  }
  box(g, -w / 2, -175, w, 62, 16, b.panel)
  circle(g, -w / 2 + 34, -144, 14, '#3fb0a0')
  write(p, b.title.text, -w / 2 + 58, -143, 20, b.ink, 500, 'left')
  cells.forEach((label, i) => block(-w / 2 + (i * w) / cells.length + (i ? 4 : 0), -103, w / cells.length - 4, 76, label, 1.1 + i * 0.15, '#e9e8e5'))
  if (bands[0]) block(-w / 2, -17, w, 58, bands[0], 0.85, '#e9e8e5')
  if (bands[1]) block(-w / 2, 51, w, 112, bands[1], 0.35, '#e5e4e1')
  if (side && aside > 0) {
    g.globalAlpha = aside
    box(g, 320, -175, 230, 62, 16, b.panel)
    write(p, side, 435, -143, 19, b.ink, 600)
    items.forEach((label, i) => block(320, -103 + i * 68, 230, 60, label, 2.3 + i * 0.18, '#e9e8e5', b.ink, 18))
  }
})

DRAW['se-bubble'] = piece((p) => {
  const { g, t, b } = p
  const text = b.title.text
  const shown = text.slice(0, Math.floor(clamp(t / 1.3) * text.length))
  // Con pico es la burbuja grande de la referencia; la redonda de siempre no cambia.
  const big = (b.title.graphic?.style ?? '').startsWith('pico-')
  const away = expoInOut(phase(t, big ? 3.4 : 1.9, 0.5))
  const size = mixed(big ? 48 : 36, big ? 26 : 20, away)
  const w = measure(p, shown || ' ', size) + mixed(big ? 70 : 60, big ? 44 : 36, away)
  const h = size * 2.3
  const k = overshoot(phase(t, 0, 0.4))
  g.scale(k, k)
  soft(p, 20)
  // Como siempre. Con un pico, la píldora tiene una esquina recta en el lado elegido.
  const tail = (b.title.graphic?.style ?? 'redonda').replace('pico-', '')
  const corners: [number, number, number, number] = [h / 2, h / 2, h / 2, h / 2]
  if (tail === 'arriba-izquierda') corners[0] = 0
  else if (tail === 'arriba-derecha') corners[1] = 0
  else if (tail === 'abajo-derecha') corners[2] = 0
  else if (tail === 'abajo-izquierda') corners[3] = 0
  if (tail.startsWith('arriba') || tail.startsWith('abajo')) {
    g.beginPath()
    g.roundRect(-w / 2, -h / 2, w, h, corners)
    g.fillStyle = b.panel
    g.fill()
  } else box(g, -w / 2, -h / 2, w, h, h * 0.3, b.panel)
  flat(g)
  write(p, shown, 0, 1, size, b.ink)
})

const SPOTS: [number, number][] = [[-250, -420], [190, -300], [-190, -190], [210, 40], [-170, -330], [90, -130], [230, 210], [-250, 160], [70, 330], [-60, -500], [-100, 230], [180, 440]]

DRAW['se-languages'] = piece((p) => {
  const { g, t, b } = p
  const list = rows(b.second)
  const out = mixed(1.7, 1, expoOut(phase(t, 0, 1.4)))
  g.scale(out, out)
  const bubble = (text: string, x: number, y: number, at: number) => {
    const k = overshoot(phase(t, at, 0.4))
    if (k <= 0) return
    const lines = wrap(p, text, 19, 190)
    const w = Math.max(...lines.map((v) => measure(p, v, 19))) + 40
    const h = lines.length * 27 + 22
    g.save()
    g.translate(x, y + Math.sin(t * 1.2 + x) * 4)
    g.scale(k, k)
    soft(p, 14)
    box(g, -w / 2, -h / 2, w, h, 16, b.panel)
    flat(g)
    lines.forEach((value, n) => write(p, value, -w / 2 + 20, -h / 2 + 25 + n * 27, 19, b.ink, 500, 'left'))
    g.restore()
  }
  list.forEach((text, i) => bubble(text, ...SPOTS[i % SPOTS.length], 0.3 + i * 0.12))
  bubble(b.title.text, 0, 0, 0)
})

DRAW['se-waves'] = piece((p) => {
  const { g, t, b } = p
  const open = expoOut(phase(t, 0, 0.8))
  const flatten = expoInOut(phase(t, 2.1, 0.5))
  for (const [amp, speed, shift] of [[62, 1.7, 0], [48, -1.3, 2.2]]) {
    g.beginPath()
    for (let i = 0; i <= 100; i++) {
      const x = p.left + (i / 100) * p.W
      const y = Math.sin((x / 360) * TAU + t * speed + shift) * amp * (1 - flatten) * open
      if (i) g.lineTo(x, y)
      else g.moveTo(x, y)
    }
    g.strokeStyle = rgba(b.ink, 0.22)
    g.lineWidth = 1.4
    g.stroke()
  }
  g.globalAlpha = open * (1 - flatten)
  const size = fit(p, b.title.text, 38, 640)
  write(p, b.title.text, 0, 0, size, b.ink)
})

DRAW['se-orbit'] = piece((p) => {
  const { g, t, b } = p
  const list = rows(b.second).slice(0, 3).map(pair)
  const lift = expoInOut(phase(t, 1, 0.9))
  const gone = expoInOut(phase(t, 4.9, 0.5))
  // Empieza como un punto que corre por una línea y sube en arco hasta su sitio.
  if (lift < 1) {
    line(g, [[p.left, 0], [p.left + p.W, 0]], rgba(b.ink, 0.16 * (1 - lift)), 1.4)
    const [x, y] = curve([mixed(-60, 200, phase(t, 0, 1.1)), 0], [330, -20], [220, -320], [0, 0], lift)
    silver(p, x, y, mixed(36, 78, lift), 9)
    return
  }
  const r = 175 * (1 - gone * 0.6)
  for (const [far, alpha] of [[r, 0.14], [r * 1.62, 0.08]]) circle(g, 0, 0, far * expoOut(phase(t, 1.4, 0.7)), undefined, rgba(b.ink, alpha), 1.3)
  silver(p, 0, 0, 78 * (1 - 0.15 * gone), 9)
  list.forEach(([top, bottom = ''], i) => {
    const k = overshoot(phase(t, [1.55, 2.5, 3.7][i], 0.45)) * (1 - gone)
    if (k <= 0.01) return
    const a = -Math.PI / 2 + (i / list.length) * TAU + (t - 1.6) * 0.28
    const x = Math.cos(a) * r
    const y = Math.sin(a) * r
    const w = Math.max(measure(p, top, 19), measure(p, bottom, 19)) + 34
    g.save()
    g.translate(x, y)
    g.scale(k, k)
    soft(p, 22)
    box(g, -w / 2, -34, w, 68, 14, b.panel)
    flat(g)
    write(p, top, 0, bottom ? -11 : 0, 19, b.ink)
    write(p, bottom, 0, 14, 19, b.ink)
    g.restore()
  })
})

/** Un cuadrado de lados redondeados, de `n` 2 (círculo) a muchos (cuadrado). */
export function squircle(g: Space['g'], r: number, n: number, pinch = 0): void {
  g.beginPath()
  for (let i = 0; i <= 160; i++) {
    const a = (i / 160) * TAU
    const c = Math.cos(a)
    const s = Math.sin(a)
    const far = r * (1 - pinch * Math.cos(a * 4) ** 8 * 0.5)
    const x = Math.sign(c) * Math.abs(c) ** (2 / n) * far
    const y = Math.sign(s) * Math.abs(s) ** (2 / n) * far
    if (i) g.lineTo(x, y)
    else g.moveTo(x, y)
  }
}

DRAW['se-secured'] = piece((p) => {
  const { g, t, b } = p
  const grow = expoOut(phase(t, 0, 0.8))
  const away = expoIn(phase(t, 2.3, 0.45))
  for (const [i, [r, n, pinch]] of ([[198, 4.4, 0], [305, 3.2, 0.34], [440, 2.4, 0.3]] as const).entries()) {
    squircle(g, r * mixed(0.6, 1, expoOut(phase(t, i * 0.12, 0.9))) * (1 + away), n, pinch * (1 + 0.1 * Math.sin(t * 2 + i)))
    g.strokeStyle = rgba(b.ink, (0.2 - i * 0.05) * grow * (1 - away))
    g.lineWidth = 1.4
    g.stroke()
  }
  silver(p, 0, 0, 190 * mixed(0.5, 1, grow) * (1 - 0.45 * away), 12)
  g.globalAlpha = phase(t, 0.4, 0.3) * (1 - away)
  write(p, b.title.text, 0, 0, fit(p, b.title.text, 52, 320), 'rgba(255,255,255,0.82)', 400)
})

DRAW['se-signoff'] = piece((p) => {
  const { g, t, b } = p
  const [final = b.title.text, url = ''] = rows(b.second)
  const shrink = expoInOut(phase(t, 0, 0.5))
  const swap = expoInOut(phase(t, 2.85, 0.5))
  // La esfera se encoge hasta ser el punto donde nace la marca.
  const size = mixed(115, 16, shrink)
  // La bolita cruza escribiendo la marca.
  if (t < 1.8) silver(p, mixed(0, -150, shrink) + 330 * expoInOut(phase(t, 0.75, 0.85)), 0, size * (1 - phase(t, 1.5, 0.3)), 15)
  if (swap < 1) {
    g.save()
    g.globalAlpha = 1 - swap
    wordmark(p, b.title.text, b.ink, -40 * swap, 0.65, 440)
    g.restore()
  }
  if (swap > 0) {
    g.save()
    g.globalAlpha = swap
    wordmark(p, final, b.ink, 40 * (1 - swap), 3.45, 470)
    g.restore()
  }
  if (url) {
    g.globalAlpha = phase(t, 4.25, 0.4)
    write(p, url, 0, 392, 18, b.ink)
  }
})
