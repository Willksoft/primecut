/** Las piezas «cd-» de model/kit-launches.ts: un asistente que crea tu app. */
import { box, circle, flat, glow, line, measure, pair, soft, wrap, write, type Space } from './agents'
import { card, photo, wide } from './architect'
import { clamp, DRAW, rgba, TAU } from './elements'
import { arrow, burstRing, gradient, mark, pop, typed } from './launchkit'
import { unit } from './parts'
import { expoIn, expoInOut, expoOut, mixed, overshoot, phase, rows } from './stage'

const POINTER = ['#0b0b0f', '#0b0b0f']

/** La nube azul con cara de terminal. `face` cambia el gesto. */
function blob(p: Space, x: number, y: number, r: number, face = 0): void {
  return unit(() => {
    const { g } = p
    if (r <= 1) return
    const shape = new Path2D()
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 + (i * TAU) / 7
      shape.moveTo(x + Math.cos(a) * r * 0.58 + r * 0.46, y + Math.sin(a) * r * 0.58)
      shape.arc(x + Math.cos(a) * r * 0.58, y + Math.sin(a) * r * 0.58, r * 0.46, 0, TAU)
    }
    shape.moveTo(x + r * 0.7, y)
    shape.arc(x, y, r * 0.7, 0, TAU)
    g.fillStyle = gradient(p, x, y - r, x, y + r, ['#b59cff', '#7aa0ff', '#2a1cf0'])
    g.fill(shape)
    const u = r * 0.2
    const stroke = (points: [number, number][]) => line(g, points.map(([a, b]) => [x + a * u, y + b * u] as [number, number]), '#ffffff', r * 0.13)
    g.lineCap = 'round'
    g.lineJoin = 'round'
    const prompt = () => stroke([[-2.2, -1.1], [-1.1, 0], [-2.2, 1.1]])
    const dash = () => stroke([[0.5, 1], [2.2, 1]])
    if (face === 0) {
      prompt()
      dash()
    } else if (face === 1) prompt()
    else if (face === 2) {
      stroke([[-2.2, -0.5], [-0.6, -0.5]])
      stroke([[-2.2, 0.6], [-0.6, 0.6]])
      stroke([[1.9, -1.1], [0.8, 0], [1.9, 1.1]])
    } else if (face === 3) {
      stroke([[-2.3, 0.5], [-1.3, -0.5], [-0.3, 0.5]])
      stroke([[1.4, -0.9], [1.4, 0.9]])
    } else {
      stroke([[-1.4, -0.9], [-1.4, 0.9]])
      stroke([[0.3, 0.5], [1.3, -0.5], [2.3, 0.5]])
    }
    g.lineCap = 'butt'
  })
}

/** Los iconos del dock: carpeta, notas, chispa, calendario y correo (todos genéricos). */
function dockIcon(p: Space, which: number, x: number, y: number, s: number): void {
  return unit(() => {
    const { g } = p
    if (s <= 1) return
    const h = s / 2
    if (which === 0) {
      box(g, x - h, y - h * 0.7, s * 0.5, s * 0.2, s * 0.06, '#2f9cf0')
      box(g, x - h, y - h * 0.55, s, s * 0.78, s * 0.12, gradient(p, x, y - h, x, y + h, ['#6fd0ff', '#1f7fe0']))
    } else if (which === 1) {
      box(g, x - h, y - h, s, s, s * 0.22, '#ffffff', 'rgba(0,0,0,0.08)', 1)
      box(g, x - h, y - h, s, s * 0.3, s * 0.14, '#ffd43a')
      for (let i = 0; i < 3; i++) box(g, x - h * 0.7, y - h * 0.1 + i * s * 0.17, s * 0.7, s * 0.04, 1, '#c8c8ce')
    } else if (which === 2) {
      box(g, x - h, y - h, s, s, s * 0.26, '#101014')
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 4
        line(g, [[x - Math.cos(a) * s * 0.27, y - Math.sin(a) * s * 0.27], [x + Math.cos(a) * s * 0.27, y + Math.sin(a) * s * 0.27]], '#ffffff', s * 0.06)
      }
    } else if (which === 3) {
      box(g, x - h, y - h, s, s, s * 0.22, '#ffffff', 'rgba(0,0,0,0.08)', 1)
      write(p, 'mar', x, y - s * 0.22, s * 0.2, '#ff3b30', 700)
      write(p, '1', x, y + s * 0.14, s * 0.48, '#222228', 400)
    } else {
      box(g, x - h, y - h, s, s, s * 0.22, gradient(p, x, y - h, x, y + h, ['#5ac8fa', '#1a6ff0']))
      box(g, x - s * 0.34, y - s * 0.23, s * 0.68, s * 0.46, s * 0.05, '#ffffff')
      line(g, [[x - s * 0.34, y - s * 0.2], [x, y + s * 0.06], [x + s * 0.34, y - s * 0.2]], '#7aa8e8', s * 0.045)
    }
  })
}

DRAW['cd-dock'] = wide((p) => {
  const { g, t } = p
  const join = expoOut(phase(t, 0.75, 0.4))
  // Los demás se van de fuera hacia dentro y queda la nube.
  const gone = [phase(t, 1.75, 0.2), phase(t, 1.85, 0.2), phase(t, 2, 0.2), phase(t, 1.85, 0.2), phase(t, 1.75, 0.2)]
  const slots = [0, 1, 2, -1, 3, 4]
  const widths = slots.map((i) => (i < 0 ? join : 1 - expoInOut(gone[i])))
  const step = 94
  const total = widths.reduce((a, b) => a + b, 0) * step
  const alone = expoInOut(phase(t, 1.9, 0.35))
  if (alone < 1) {
    g.globalAlpha = 1 - alone
    card(p, -total / 2 - 14, -62, total + 28, 124, 'rgba(255,255,255,0.97)', 40, 40)
    g.globalAlpha = 1
  }
  let x = -total / 2
  slots.forEach((icon, n) => {
    const w = widths[n] * step
    if (w > 4) {
      if (icon < 0) blob(p, x + w / 2, 0, 32 * overshoot(phase(t, 0.75, 0.45)) * mixed(1, 1.05, alone))
      else dockIcon(p, icon, x + w / 2, 0, 74 * widths[n])
    }
    x += w
  })
})

DRAW['cd-meet'] = wide((p) => {
  const { g, t, b } = p
  const [meet = '', name = ''] = pair(b.title.text)
  const size = 52
  const first = meet.slice(0, Math.max(0, Math.floor(t * 14)))
  const second = name.slice(0, Math.max(0, Math.floor((t - 0.45) * 8)))
  const gap = t < 0.45 ? 0 : 84
  const mw = measure(p, first, size, 700)
  const nw = measure(p, second, size, 700)
  const x = -(mw + gap + nw) / 2
  const grow = mixed(1, 1.05, phase(t, 0, 2))
  g.scale(grow, grow)
  write(p, first, x, 0, size, b.ink, 700, 'left')
  if (gap) blob(p, x + mw + gap / 2, 0, 30 * overshoot(phase(t, 0.45, 0.35)))
  write(p, second, x + mw + gap, 0, size, b.ink, 700, 'left')
})

/** La caja de petición vacía, con el más, el modelo y el botón. */
function composer(p: Space, x: number, y: number, w: number, h: number, hint: string): void {
  return unit(() => {
    const { g } = p
    box(g, x, y, w, h, 20, '#f3f3f4', 'rgba(0,0,0,0.08)', 1)
    write(p, hint, x + 22, y + 28, 15, '#9a9aa2', 400, 'left')
    write(p, '+', x + 30, y + h - 24, 22, '#4a4a52', 400)
    write(p, 'Modelo 5 ▾', x + 56, y + h - 24, 13, '#4a4a52', 500, 'left')
    circle(g, x + w - 28, y + h - 24, 14, '#101014')
    line(g, [[x + w - 28, y + h - 18], [x + w - 28, y + h - 30]], '#ffffff', 2)
    line(g, [[x + w - 33, y + h - 25], [x + w - 28, y + h - 30], [x + w - 23, y + h - 25]], '#ffffff', 2)
  })
}

DRAW['cd-home'] = wide((p) => {
  const { g, t, b } = p
  // Primero todo es blanco; luego la ventana se queda en medio y asoma el fondo.
  const out = expoInOut(phase(t, 2, 0.8))
  const w = mixed(p.W + 80, 960, out)
  const h = mixed(p.H + 80, 580, out)
  card(p, -w / 2, -h / 2, w, h, '#ffffff', mixed(0, 18, out), 50)
  const rise = expoOut(phase(t, 0, 0.45))
  g.globalAlpha = rise
  g.translate(0, (1 - rise) * 34)
  const grow = mixed(1, 1.08, phase(t, 0.5, 3.7)) * mixed(1, 0.86, out)
  g.scale(grow, grow)
  blob(p, 0, -150, 30)
  write(p, b.title.text, 0, -86, 30, b.ink, 700)
  box(g, -52, -62, 104, 28, 14, '#ffffff', 'rgba(0,0,0,0.14)', 1)
  write(p, '▭ Proyecto ▾', 0, -48, 13, b.ink, 500)
  composer(p, -300, 40, 600, 96, b.second)
  g.globalAlpha = 1
  if (out > 0.4) {
    g.globalAlpha = phase(t, 2.5, 0.4)
    write(p, '▭ Terminal    ▭ Cambios', 300, -250, 12, '#4a4a52', 500)
    write(p, 'Local    Árbol de trabajo    Nube', -170, 164, 11, '#7a7a82', 500)
  }
  g.globalAlpha = 1
})

DRAW['cd-typing'] = wide((p) => {
  const { g, t, b } = p
  const toSend = expoInOut(phase(t, 2.05, 0.3))
  const chipAt = 0.5
  const text = b.title.text
  const count = Math.max(0, Math.floor((t - 0.75) * (text.length / 1.25)))
  const shown = text.slice(0, count)
  const size = 24
  const lines = shown ? wrap(p, shown, size, 640, 400) : []
  const rowsShown = Math.max(1, lines.length + (t >= chipAt ? 0 : 0))
  const zoom = mixed(1.25, 1.35, phase(t, 0, 2)) * mixed(1, 1.9, toSend)
  g.scale(zoom, zoom)
  g.translate(mixed(70, -285, toSend), mixed(0, -34, toSend))
  const h = 130 + Math.max(0, rowsShown - 1) * 34
  const y = -h / 2
  card(p, -380, y, 760, h, '#f4f4f5', 30, 40)
  if (t < 0.25) typed(p, '', -350, y + 38, size, b.ink, 0, 1, 400, b.ink)
  if (t < 0.25) write(p, b.second ? 'Pregunta lo que quieras' : '', -344, y + 38, size, '#9a9aa2', 400, 'left')
  else if (t < chipAt) write(p, '@', -344, y + 38, size, b.ink, 500, 'left')
  else {
    const cw = measure(p, b.second, 21, 600)
    box(g, -352, y + 20, cw + 18, 36, 9, rgba(b.accent, 0.16))
    write(p, b.second, -343, y + 39, 21, b.accent, 600, 'left')
    // El texto sigue a la etiqueta en la primera línea y baja solo al llenarse.
    const room = 700 - cw - 40
    const first = wrap(p, shown, 21, room, 400)[0] ?? ''
    write(p, first, -343 + cw + 30, y + 39, 21, b.ink, 400, 'left')
    wrap(p, shown.slice(first.length).trim(), 21, 700, 400).forEach((value, i) => write(p, value, -343, y + 76 + i * 32, 21, b.ink, 400, 'left'))
  }
  write(p, '+', -340, y + h - 30, 30, '#4a4a52', 400)
  write(p, 'Modelo 5 ▾', -308, y + h - 30, 18, '#4a4a52', 500, 'left')
  // El botón: una píldora larga que se encoge en un círculo.
  const morph = expoInOut(phase(t, 2.35, 0.3))
  const click = phase(t, 2.7, 0.08) * (1 - phase(t, 2.86, 0.15))
  const lit = phase(t, 3.35, 0.2)
  if (t > 1.9) {
    const bw = mixed(150, 52, morph)
    const bh = mixed(36, 52, morph)
    const cx = 330
    const cy = y + h - 34
    unit(() => {
      box(g, cx + 26 - bw, cy - bh / 2, bw, bh, bh / 2, lit > 0.5 ? '#8f6cf0' : '#0b0b0f')
      const mid = cx + 26 - bw / 2
      if (morph < 0.5) {
        line(g, [[mid - bw * 0.38, cy], [mid + bw * 0.36, cy]], '#ffffff', 3)
        line(g, [[mid + bw * 0.28, cy - 8], [mid + bw * 0.38, cy], [mid + bw * 0.28, cy + 8]], '#ffffff', 3)
      } else {
        line(g, [[mid, cy + 11], [mid, cy - 11]], '#ffffff', 3)
        line(g, [[mid - 9, cy - 3], [mid, cy - 12], [mid + 9, cy - 3]], '#ffffff', 3)
      }
    })
    arrow(p, mixed(cx - 120, cx + 6, expoOut(phase(t, 2.05, 0.6))), mixed(cy + 46, cy + 6, expoOut(phase(t, 2.05, 0.6))), 0.6, POINTER, click)
    burstRing(p, cx, cy, 2.75, b.accent, 50)
  } else arrow(p, mixed(-420, -240, expoOut(phase(t, 0, 0.8))), mixed(h, h / 2 + 18, expoOut(phase(t, 0, 0.8))), 0.5, POINTER)
})

/** El teléfono con la app dentro. `w` es el ancho; el alto es el doble largo. */
function phone(p: Space, x: number, y: number, w: number, title: string, tint = 0, offer = ''): void {
  const { g } = p
  const h = w * 2.08
  const r = w * 0.15
  soft(p, w * 0.1, 'rgba(20,10,60,0.35)')
  box(g, x - w / 2, y - h / 2, w, h, r, '#0d0d10')
  flat(g)
  box(g, x - w / 2 + w * 0.025, y - h / 2 + w * 0.025, w * 0.95, h - w * 0.05, r * 0.86, '#19191e')
  box(g, x - w * 0.15, y - h / 2 + w * 0.06, w * 0.3, w * 0.085, w * 0.043, '#000000')
  write(p, '9:41', x - w * 0.34, y - h / 2 + w * 0.1, w * 0.05, '#ffffff', 700)
  circle(g, x - w * 0.36, y - h / 2 + w * 0.24, w * 0.058, 'rgba(255,255,255,0.12)')
  write(p, title, x, y - h / 2 + w * 0.24, w * 0.062, '#ffffff', 700)
  photo(p, 1, x + w * 0.3, y - h / 2 + w * 0.182, w * 0.116, w * 0.116, w * 0.058)
  const top = y - h / 2 + w * 0.36
  photo(p, 0, x - w * 0.42, top, w * 0.84, w * 0.82, w * 0.07)
  unit(() => {
    g.fillStyle = gradient(p, 0, top + w * 0.4, 0, top + w * 0.82, ['rgba(0,0,0,0)', 'rgba(0,0,0,0.7)'])
    g.beginPath()
    g.roundRect(x - w * 0.42, top, w * 0.84, w * 0.82, w * 0.07)
    g.fill()
  })
  write(p, offer || 'Saludo al sol', x - w * 0.36, top + w * 0.6, w * 0.07, '#ffffff', 700, 'left')
  box(g, x - w * 0.36, top + w * 0.68, w * 0.72, w * 0.09, w * 0.045, 'rgba(255,255,255,0.28)')
  write(p, 'Reservar', x, top + w * 0.727, w * 0.046, '#ffffff', 700)
  for (let i = 0; i < 4; i++) photo(p, i + 2, x - w * 0.42 + (i % 2) * w * 0.43, top + w * 0.85 + Math.floor(i / 2) * w * 0.32, w * 0.41, w * 0.3, w * 0.05)
  if (tint > 0)
    unit(() => {
      g.globalAlpha = tint * 0.62
      box(g, x - w / 2 + w * 0.025, y - h / 2 + w * 0.025, w * 0.95, h - w * 0.05, r * 0.86, '#6c4cf0')
      g.globalAlpha = 1
    })
}

DRAW['cd-phone'] = wide((p) => {
  const { g, t, b } = p
  const k = mixed(2.6, 1, expoOut(phase(t, 0, 0.65)))
  g.translate(0, mixed(420, 10, expoOut(phase(t, 0, 0.6))))
  g.scale(k, k)
  phone(p, 0, 0, 270, b.title.text, 1 - phase(t, 0.5, 0.7))
})

DRAW['cd-device'] = wide((p) => {
  const { g, t, b } = p
  const come = expoOut(phase(t, 0, 0.5))
  g.translate(0, (1 - come) * 90)
  const tint = expoInOut(phase(t, 2.15, 0.5))
  const w = 420
  phone(p, 0, -110 + w * 1.04, w, b.title.text, tint)
  card(p, -215, -262, 430, 78, '#26262b', 30, 30)
  write(p, b.second, -188, -232, 18, '#ffffff', 700, 'left')
  write(p, 'Versión 26', -188, -207, 13, '#9a9aa2', 500, 'left')
  const picked = t > 1.45
  if (picked) box(g, 98, -244, 44, 44, 12, 'rgba(255,255,255,0.16)')
  unit(() => {
    // Casa, selector y recorte.
    line(g, [[66, -214], [66, -226], [76, -235], [86, -226], [86, -214], [66, -214]], '#ffffff', 2.2)
    box(g, 110, -232, 20, 18, 4, undefined, '#ffffff', 2.2)
    line(g, [[118, -226], [130, -214]], '#ffffff', 2.6)
    box(g, 160, -231, 18, 18, 3, undefined, '#ffffff', 2.2)
    line(g, [[164, -235], [182, -235], [182, -217]], '#ffffff', 2.2)
  })
  const go = expoInOut(phase(t, 0.35, 1.1))
  arrow(p, mixed(-460, 122, go), mixed(40, -216, go), 0.6, POINTER, phase(t, 1.45, 0.08) * (1 - phase(t, 1.6, 0.12)))
})

/** La píldora con una petición y su marca de listo. */
function chip(p: Space, x: number, y: number, text: string, size: number, from: number, cps: number): void {
  const { g, b } = p
  const w = measure(p, text, size, 500) + size * 3.6
  card(p, x - w / 2, y - size * 1.35, w, size * 2.7, 'rgba(255,255,255,0.93)', size * 1.35, size)
  typed(p, text, x - w / 2 + size, y + 1, size, b.ink, from, cps, 500, p.t < from + text.length / cps ? b.ink : null)
  unit(() => {
    const cx = x + w / 2 - size * 1.35
    circle(g, cx, y, size * 0.78, '#101014')
    line(g, [[cx - size * 0.32, y], [cx - size * 0.08, y + size * 0.26], [cx + size * 0.36, y - size * 0.24]], '#ffffff', size * 0.16)
  })
}

const SPOTS: [number, number, number, number][] = [
  [470, -300, 230, 150],
  [-560, 40, 200, 220],
  [120, -330, 190, 190],
  [-330, -300, 220, 120],
  [540, 190, 180, 250],
  [-130, 300, 240, 130],
  [330, 40, 220, 140],
  [-620, -230, 210, 140],
]

DRAW['cd-prompts'] = wide((p) => {
  const { g, t, b } = p
  const others = rows(b.second)
  const out = expoInOut(phase(t, 1.2, 0.5))
  const pan = expoInOut(phase(t, 3.15, 0.55))
  g.save()
  g.scale(mixed(1.35, 0.9, out), mixed(1.35, 0.9, out))
  g.translate(pan * -250 + Math.sin(t * 0.5) * 8 * out, pan * -150)
  SPOTS.forEach(([x, y, w, h], i) => {
    const k = overshoot(phase(t, 0.45 + i * 0.17, 0.4))
    if (k <= 0) return
    g.save()
    g.translate(x, y)
    g.scale(k, k)
    photo(p, i + 1, -w / 2, -h / 2, w, h, 14)
    chip(p, 20, h / 2, others[i % Math.max(1, others.length)] ?? '', 11, -9, 99)
    g.restore()
  })
  // La del centro: la que se acaba de pedir.
  const first = pop(p, 0.6, 0.5)
  if (first > 0) photo(p, 0, -190 - 90 * out, -110 * first, 250 * first, 200 * first, 14)
  chip(p, 0, 0, b.title.text, mixed(19, 14, out), 0.2, 70)
  // La elegida, con su marco.
  const chosen = pop(p, 3.15, 0.45)
  if (chosen > 0) {
    g.save()
    g.translate(250, 150)
    g.scale(chosen, chosen)
    photo(p, 2, -130, -130, 260, 260, 6)
    box(g, -133, -133, 266, 266, 6, undefined, '#3b82f6', 2.5)
    for (const x of [-133, 133]) for (const y of [-133, 133]) box(g, x - 5, y - 5, 10, 10, 2, '#ffffff', '#3b82f6', 2)
    g.restore()
  }
  g.restore()
  arrow(p, mixed(60, 130, out), mixed(200, 60, expoOut(phase(t, 0.1, 0.8))), 0.6, POINTER)
})

DRAW['cd-generate'] = wide((p) => {
  const { g, t, b } = p
  const k = mixed(0.45, 1, expoOut(phase(t, 0, 0.45)))
  const away = expoInOut(phase(t, 2, 0.25))
  g.scale(k * mixed(1, 0.72, away), k * mixed(1, 0.72, away))
  const change = phase(t, 1.45, 0.45)
  photo(p, 2, -330, -220, 660, 440, 6)
  if (change > 0) {
    g.save()
    g.beginPath()
    g.rect(-330, -220, 660 * change, 440)
    g.clip()
    photo(p, 3, -330, -220, 660, 440, 6)
    g.restore()
    glow(g, -330 + 660 * change, 0, 220 * Math.sin(change * Math.PI), '#c4b0ff', 0.9)
  }
  box(g, -330, -220, 660, 440, 6, undefined, '#3b82f6', 2.5)
  for (const x of [-330, 330]) for (const y of [-220, 220]) box(g, x - 6, y - 6, 12, 12, 2, '#ffffff', '#3b82f6', 2)
  box(g, -390, -88, 780, 176, 44, 'rgba(255,255,255,0.28)')
  card(p, -368, -66, 736, 132, 'rgba(255,255,255,0.9)', 28, 24)
  const size = 25
  let left = Math.floor((t - 0.1) * (b.title.text.length / 0.9))
  const lines = wrap(p, b.title.text, size, 600, 500)
  lines.forEach((value, i) => {
    const shown = value.slice(0, Math.max(0, left))
    const y = (i - (lines.length - 1) / 2) * 32
    const w = write(p, shown, -338, y, size, b.ink, 500, 'left')
    if (left >= 0 && left < value.length) box(g, -338 + (shown ? w : 0) + 3, y - 14, 2.5, 28, 1, b.ink)
    left -= value.length + 1
  })
  circle(g, 324, 0, 27, '#101014')
  line(g, [[313, 0], [321, 9], [336, -8]], '#ffffff', 4)
  arrow(p, 336, mixed(90, 14, expoOut(phase(t, 0.6, 0.45))), 0.7, POINTER, phase(t, 1.2, 0.08) * (1 - phase(t, 1.36, 0.12)))
})

DRAW['cd-publish'] = wide((p) => {
  const { g, t, b } = p
  const [price = '', ask = ''] = rows(b.second)
  const asPhone = expoInOut(phase(t, 1.75, 0.45))
  const sink = expoIn(phase(t, 4.2, 0.3))
  g.translate(0, sink * 520)
  if (asPhone < 1) {
    g.save()
    g.globalAlpha = 1 - asPhone
    const k = overshoot(phase(t, 0, 0.45)) * mixed(1, 1.35, asPhone)
    g.scale(k, k)
    photo(p, 3, -170, -210, 340, 340, 24)
    unit(() => {
      g.fillStyle = gradient(p, 0, -10, 0, 130, ['rgba(0,0,0,0)', 'rgba(0,0,0,0.65)'])
      g.beginPath()
      g.roundRect(-170, -210, 340, 340, 24)
      g.fill()
    })
    typed(p, b.title.text, -146, 62, 23, '#ffffff', 0.25, 40, 700, null)
    typed(p, price, -146, 94, 18, '#ffffff', 0.55, 30, 500, null)
    card(p, -160, 142, 320, 66, 'rgba(255,255,255,0.95)', 22, 20)
    typed(p, ask, -138, 175, 18, b.ink, 1, 30, 500, b.ink)
    const click = phase(t, 1.55, 0.08) * (1 - phase(t, 1.7, 0.12))
    sendTick(p, 128, 175, 18 - click * 3)
    arrow(p, mixed(300, 130, expoOut(phase(t, 0.8, 0.7))), mixed(260, 178, expoOut(phase(t, 0.8, 0.7))), 0.6, POINTER, click)
    g.restore()
  }
  if (asPhone > 0) {
    g.globalAlpha = asPhone
    const w = mixed(380, 340, asPhone)
    phone(p, 0, mixed(40, 90, expoInOut(phase(t, 2, 0.5))) + (1 - asPhone) * 60, w, 'Mercado Activo', 0, b.title.text)
    g.globalAlpha = 1
  }
})

function sendTick(p: Space, x: number, y: number, r: number): void {
  return unit(() => {
    circle(p.g, x, y, r, '#101014')
    line(p.g, [[x - r * 0.4, y], [x - r * 0.1, y + r * 0.34], [x + r * 0.45, y - r * 0.3]], '#ffffff', r * 0.2)
  })
}

DRAW['cd-mascot'] = wide((p) => {
  const { t } = p
  const grow = expoInOut(phase(t, 0.5, 0.45))
  const shrink = expoInOut(phase(t, 2.15, 0.3))
  const r = mixed(mixed(46, 130, grow), 34, shrink) * overshoot(phase(t, 0, 0.35))
  const faces: [number, number][] = [[0, 0], [0.9, 1], [1.2, 2], [1.45, 3], [1.7, 4], [1.95, 0]]
  const face = faces.reduce((now, [from, which]) => (t >= from ? which : now), 0)
  blob(p, 0, Math.sin(t * 7) * 5 * grow, r, face)
})

DRAW['cd-sign'] = wide((p) => {
  const { g, t, b } = p
  const text = b.title.text
  const count = t < 1.5 ? Math.floor(t * (text.length / 0.35)) : Math.ceil(text.length * (1 - clamp((t - 1.5) / 0.25)))
  const size = 56
  if (t < 1.75) write(p, text.slice(0, Math.max(0, count)), 0, 0, size, b.ink, 700)
  else {
    const k = overshoot(phase(t, 1.75, 0.5))
    mark(p, 0, 0, 96 * k, ['#101014', '#101014'], (1 - k) * -1.2)
  }
})
