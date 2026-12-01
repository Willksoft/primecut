/** Las piezas «bd-» de model/kit-launches.ts: de la idea a la app. */
import { materialOf, type Material } from '../model/material'
import { box, circle, fit, glow, line, measure, pair, write, type Space } from './agents'
import { card, photo, wide } from './architect'
import { clamp, DRAW, hash, rgba, TAU } from './elements'
import { arrow, burstRing, gradient, lockup, mark, pop, typed } from './launchkit'
import { unit } from './parts'
import { expoIn, expoInOut, expoOut, mixed, overshoot, phase, rows } from './stage'
import { applyMaterial } from './material'
import { board } from './realui'

const CURSOR = ['#2a2a3c', '#9a5cff', '#ff5fa2']
const NIGHT = '#101014'

/** Lo que dibuje `draw` sale con ese material: se pinta aparte para tener su silueta. */
function dressed(p: Space, material: Material, draw: () => void): void {
  const keep = p.g
  const apart = new OffscreenCanvas(keep.canvas.width, keep.canvas.height)
  const own = apart.getContext('2d')!
  own.setTransform(keep.getTransform())
  // La letra se pone en el pincel: tiene que apuntar al mismo lienzo.
  const brush = p.b.g
  p.g = own
  p.b.g = own
  try {
    draw()
  } finally {
    p.g = keep
    p.b.g = brush
  }
  const made = applyMaterial(apart, material, p.t)
  keep.save()
  keep.setTransform(1, 0, 0, 1, 0, 0)
  keep.drawImage(made, 0, 0)
  keep.restore()
}

/** El puntero de cristal oscuro con el canto de colores. */
function glassArrow(p: Space, x: number, y: number, scale: number, press = 0): void {
  return unit(() => {
    const k = scale * (1 - 0.14 * clamp(press))
    const shape = new Path2D('M0 0 L58 34 L33 40 L22 64 Z')
    const place = () => {
      p.g.translate(x, y)
      p.g.scale(k, k)
      p.g.lineJoin = 'round'
      p.g.lineWidth = 7
    }
    p.g.save()
    place()
    p.g.shadowColor = 'rgba(0,0,0,0.3)'
    p.g.shadowBlur = 16 * p.s
    p.g.shadowOffsetY = 6 * p.s
    p.g.fillStyle = '#14141f'
    p.g.fill(shape)
    p.g.restore()
    dressed(p, { ...materialOf('iridescent'), tint: '#5a7cff', tint2: CURSOR[1], tint3: CURSOR[2], inside: 0.12, depth: 0.009, speed: 0.6 }, () => {
      p.g.save()
      place()
      p.g.fillStyle = p.g.strokeStyle = '#ffffff'
      p.g.fill(shape)
      p.g.stroke(shape)
      p.g.restore()
    })
  })
}

/** El contorno de una flor de `petals` pétalos redondos. */
function bloomPath(x: number, y: number, r: number, petals: number, turn = 0): Path2D {
  const path = new Path2D()
  for (let i = 0; i < petals; i++) {
    const a = turn + (i * TAU) / petals
    path.moveTo(x + Math.cos(a) * r * 0.62 + r * 0.38, y + Math.sin(a) * r * 0.62)
    path.arc(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.38, 0, TAU)
  }
  path.moveTo(x + r * 0.62, y)
  path.arc(x, y, r * 0.62, 0, TAU)
  return path
}

/** Una flor pequeña en degradado, con un destello blanco en el centro. */
function flower(p: Space, x: number, y: number, r: number, a: string, z: string, turn = 0): void {
  return unit(() => {
    const { g } = p
    if (r <= 1) return
    g.fillStyle = gradient(p, x - r, y - r, x + r, y + r, [a, z])
    g.fill(bloomPath(x, y, r, 8, turn), 'nonzero')
    g.beginPath()
    g.moveTo(x, y - r * 0.4)
    g.quadraticCurveTo(x, y, x + r * 0.4, y)
    g.quadraticCurveTo(x, y, x, y + r * 0.4)
    g.quadraticCurveTo(x, y, x - r * 0.4, y)
    g.quadraticCurveTo(x, y, x, y - r * 0.4)
    g.fillStyle = '#fdf7f2'
    g.fill()
  })
}

DRAW['bd-idea'] = wide((p) => {
  const { g, t, b } = p
  const open = expoOut(phase(t, 0.35, 0.6))
  if (open > 0) {
    // Flores una dentro de otra, de la más grande a la más pequeña.
    unit(() => {
      for (let i = 0; i < 5; i++) {
        const r = mixed(40, 760 - i * 135, open) * (1 + 0.03 * Math.sin(t * 3 + i))
        const path = bloomPath(0, 0, r, 8, t * 0.12)
        g.save()
        // Oscura por dentro y encendida hacia el borde de sus pétalos.
        const edge = g.createRadialGradient(0, 0, r * 0.34, 0, 0, r)
        edge.addColorStop(0, '#07070c')
        edge.addColorStop(0.45, '#07070c')
        edge.addColorStop(0.78, rgba(i % 2 ? b.panel : b.accent, 0.85))
        edge.addColorStop(1, '#0b0914')
        g.fillStyle = edge
        g.fill(path)
        g.clip(path)
        glow(g, r * 0.7, r * 0.15, r * 0.55, b.panel, 0.6)
        g.restore()
      }
    })
  }
  const list = b.title.text.split(/\s+/)
  const lastWord = list.pop() ?? ''
  const lead = list.join(' ')
  const size = 44
  const lw = measure(p, lead, size, 700)
  const rw = measure(p, lastWord, size, 700)
  const gap = 62
  const full = lw + gap + rw
  const one = measure(p, list[0] ?? lead, size, 700)
  // Primero la primera palabra sola, luego el resto empuja desde la izquierda.
  const grow = expoOut(phase(t, 0.2, 0.3))
  const x = mixed(-one / 2, -full / 2, grow)
  const ink = open > 0.5 ? '#ffffff' : b.ink
  write(p, t < 0.2 ? (list[0] ?? lead) : lead, x, 0, size, ink, 700, 'left')
  if (t >= 0.2) flower(p, x + lw + gap / 2, 0, 20 * overshoot(phase(t, 0.2, 0.35)), open > 0.5 ? b.accent : b.ink, open > 0.5 ? b.panel : b.ink, t)
  g.globalAlpha = phase(t, 0.45, 0.15)
  write(p, lastWord, x + lw + gap, 0, size, ink, 700, 'left')
  g.globalAlpha = 1
})

DRAW['bd-easy'] = wide((p) => {
  const { g, t, b } = p
  const [before = '', after = ''] = pair(b.title.text)
  const size = 46
  const open = expoOut(phase(t, 0.22, 0.28)) * (1 - expoIn(phase(t, 0.75, 0.2)))
  const bw = measure(p, before, size, 700)
  const aw = measure(p, after, size, 700)
  const gap = 34
  const full = gap * 2 + (bw + aw) * open
  const paint = gradient(p, -full / 2, 0, full / 2, 0, [b.ink, b.accent]) as unknown as string
  flower(p, mixed(0, -full / 2 + bw + gap, open), 0, mixed(54, 24, expoOut(phase(t, 0, 0.3))), b.panel, b.accent, t * 2)
  if (open <= 0.02) return
  g.globalAlpha = open
  write(p, before, -full / 2, 0, size, paint, 700, 'left')
  write(p, after, -full / 2 + bw + gap * 2, 0, size, paint, 700, 'left')
  g.globalAlpha = 1
})

DRAW['bd-question'] = wide((p) => {
  const { g, t, b } = p
  const full = b.title.text.replace(/^¿/, '¿')
  const erase = phase(t, 1.2, 0.35)
  const k = overshoot(phase(t, 0, 0.5))
  // El signo de cristal por detrás.
  unit(() => {
    g.save()
    g.globalAlpha = (1 - erase) * phase(t, 0, 0.3)
    g.translate(0, Math.sin(t * 2) * 6)
    g.scale(k, k)
    dressed(p, { ...materialOf('glass'), tint: b.accent, tint2: b.panel, depth: 0.024 }, () => {
      p.g.font = '700 540px "DM Sans Variable", "Segoe UI", system-ui'
      p.g.textAlign = 'center'
      p.g.textBaseline = 'middle'
      p.g.fillStyle = '#ffffff'
      p.g.fillText('?', 0, 12)
    })
    g.restore()
  })
  const size = fit(p, full, 46, 900, 700)
  const whole = measure(p, full, size, 700)
  const shown = full.slice(0, Math.ceil(full.length * (1 - erase) - 0.001))
  const typedIn = Math.floor(clamp(t / 0.35) * full.length)
  const value = t < 0.4 ? full.slice(0, Math.max(1, typedIn)) : shown
  const w = measure(p, value, size, 700)
  const x = erase > 0 ? -w / 2 : -whole / 2
  write(p, value, x, 0, size, b.ink, 700, 'left')
  if (t > 0.7) box(g, x + w + 6, -size * 0.55, 3, size * 1.1, 1, b.panel)
})

DRAW['bd-quit'] = wide((p) => {
  const { g, t, b } = p
  const list = b.title.text.split(/\s+/)
  const lastWord = list[list.length - 1] ?? ''
  const lead = list.slice(0, -1).join(' ')
  const size = fit(p, b.title.text, 40, 1000, 700)
  const lw = measure(p, lead, size, 700)
  const space = measure(p, ' ', size, 700)
  const rw = measure(p, lastWord, size, 700)
  const left = -(lw + space + rw) / 2
  const apart = expoOut(phase(t, 0.9, 0.3))
  const alone = expoInOut(phase(t, 1.15, 0.3))
  const count = Math.floor(clamp(t / 0.8) * b.title.text.length)
  g.globalAlpha = 1 - alone
  write(p, b.title.text.slice(0, Math.min(count, lead.length)), left, 0, size, b.ink, 700, 'left')
  g.globalAlpha = 1
  const shown = count > lead.length + 1 ? lastWord.slice(0, count - lead.length - 1) : ''
  const scale = mixed(1, 1.7, alone)
  const wx = mixed(left + lw + space + apart * 24, -rw / 2, alone)
  g.save()
  g.translate(wx + rw / 2, 0)
  g.scale(scale, scale)
  write(p, shown, -rw / 2, 0, size, alone > 0.1 ? (gradient(p, -rw / 2, 0, rw / 2, 0, [b.panel, b.accent]) as unknown as string) : b.ink, 700, 'left')
  g.restore()
  if (alone <= 0) {
    const at = count <= lead.length ? left + measure(p, b.title.text.slice(0, count), size, 700) : wx + measure(p, shown, size, 700)
    box(g, at + 5, -size * 0.55, 3, size * 1.1, 1, b.panel)
  }
})

DRAW['bd-brand'] = wide((p) => {
  const { g, t, b } = p
  g.fillStyle = '#050508'
  g.fillRect(p.left, p.top, p.W, p.H)
  glow(g, -180, 460, 520, b.accent, 0.9)
  glow(g, 320, 480, 440, b.accent, 0.6)
  const shrink = expoInOut(phase(t, 0.45, 0.35))
  const name = b.title.text
  const size = fit(p, name, 156, 820, 800)
  const nw = measure(p, name, size, 800)
  const side = mixed(270, 168, shrink)
  const total = side + 36 + nw
  const mx = mixed(0, -total / 2 + side / 2, shrink)
  if (t < 0.3) glow(g, 0, 0, 420 * (1 - t), b.accent, 0.9)
  const shine: Material = { ...materialOf('iridescent'), tint: b.accent, tint2: b.panel, tint3: b.ink, depth: 0.011, speed: 0.7 }
  const grown = side * overshoot(phase(t, 0.05, 0.45))
  if (b.title.graphic?.logo) mark(p, mx, 0, grown, [b.accent, b.panel, b.ink])
  else if (grown > 1)
    unit(() =>
      dressed(p, shine, () => {
        // La marca genérica, calada: del hueco sale también su canto de luz.
        const path = new Path2D()
        path.roundRect(mx - grown / 2, -grown / 2, grown, grown, grown * 0.28)
        const hole = grown * 0.2
        path.moveTo(mx, -hole)
        path.lineTo(mx - hole, 0)
        path.lineTo(mx, hole)
        path.lineTo(mx + hole, 0)
        path.closePath()
        p.g.fillStyle = '#ffffff'
        p.g.fill(path, 'evenodd')
      }),
    )
  const count = Math.floor(clamp((t - 0.55) / 0.4) * name.length)
  if (count > 0) {
    const x = -total / 2 + side + 36
    // Un instante casi vacías, solo con el canto, como en el original.
    const hollow = phase(t, 0.95, 0.2) * (1 - phase(t, 1.35, 0.25))
    dressed(p, { ...shine, inside: 1 - hollow * 0.85 }, () => write(p, name.slice(0, count), x, 4, size, '#ffffff', 800, 'left'))
  }
  const wipe = expoIn(phase(t, 1.42, 0.38))
  if (wipe > 0) {
    g.fillStyle = '#f4efe9'
    g.fill(bloomPath(mixed(-900, 0, wipe), 0, wipe * 1300, 6, wipe))
  }
})

function sendButton(p: Space, x: number, y: number, r: number, color: string): void {
  return unit(() => {
    circle(p.g, x, y, r, color)
    line(p.g, [[x, y + r * 0.42], [x, y - r * 0.42]], '#ffffff', r * 0.13)
    line(p.g, [[x - r * 0.34, y - r * 0.1], [x, y - r * 0.44], [x + r * 0.34, y - r * 0.1]], '#ffffff', r * 0.13)
  })
}

DRAW['bd-prompt'] = wide((p) => {
  const { g, t, b } = p
  const [brand = '', attach = '', themes = ''] = rows(b.second)
  const zoom = expoInOut(phase(t, 0.35, 0.4))
  const toSend = expoInOut(phase(t, 1.7, 0.3))
  const away = expoIn(phase(t, 2.25, 0.4))
  g.save()
  g.scale(mixed(1, 1.7, zoom), mixed(1, 1.7, zoom))
  g.translate(mixed(0, -90, zoom), 0)
  const bs = fit(p, brand, 330, 1060, 800)
  const bw = measure(p, brand, bs, 800)
  write(p, brand, 0, -30, bs, gradient(p, -bw / 2, 0, bw / 2, 0, ['#4f7bff', '#ff7ad0', b.accent, '#ff2a3a']) as unknown as string, 800)
  g.restore()
  g.save()
  g.translate(0, mixed(110, 30, zoom))
  const k = mixed(1, 2.15, zoom)
  g.scale(k, k)
  g.translate(mixed(0, 65, zoom) - toSend * 270, 0)
  // Al irse se riza hacia arriba.
  g.rotate(-away * 0.35)
  g.translate(-away * 220, -away * 330)
  card(p, -190, -62, 380, 124, '#fbf8f5', 20, 34)
  if (t < 0.5) write(p, 'Creemos algo nuevo', -168, -30, 15, '#9a9aa2', 400, 'left')
  typed(p, b.title.text, -168, -30, fit(p, b.title.text, 16, 336), b.ink, 0.5, 38, 500, '#8f5cff')
  write(p, '+', -162, 30, 22, b.ink, 400)
  write(p, `📎 ${attach}`, -136, 30, 13, b.ink, 600, 'left')
  write(p, `▥ ${themes}`, -58, 30, 13, b.ink, 600, 'left')
  for (let i = 0; i < 4; i++) line(g, [[118 + i * 6, 30 - [5, 9, 7, 4][i]], [118 + i * 6, 30 + [5, 9, 7, 4][i]]], b.ink, 2.4)
  const click = phase(t, 2.05, 0.1) * (1 - phase(t, 2.2, 0.15))
  sendButton(p, 164, 30, 17 - click * 2, NIGHT)
  if (t > 1.8) glassArrow(p, mixed(230, 170, expoOut(phase(t, 1.8, 0.25))), mixed(110, 36, expoOut(phase(t, 1.8, 0.25))), 0.7, click)
  g.restore()
  const fill = expoIn(phase(t, 2.6, 0.4))
  if (fill > 0) {
    g.globalAlpha = fill
    g.fillStyle = gradient(p, 0, p.top, 0, p.top + p.H, ['#ff8a4a', b.accent])
    g.fillRect(p.left, p.top, p.W, p.H)
    g.globalAlpha = 1
  }
})

/** Una pantalla de panel con sus cifras, su gráfica y su lista. */
function screen(p: Space, x: number, y: number, w: number, h: number, v: number): void {
  return unit(() => {
    const { g } = p
    g.save()
    g.beginPath()
    g.roundRect(x, y, w, h, w * 0.028)
    g.clip()
    g.drawImage(board(v), x, y, w, h)
    g.restore()
  })
}

DRAW['bd-screens'] = wide((p) => {
  const { g, t, b } = p
  g.fillStyle = '#0a0a0d'
  g.fillRect(p.left, p.top, p.W, p.H)
  const intro = 1 - phase(t, 0.15, 0.35)
  if (intro > 0) {
    g.globalAlpha = intro
    g.fillStyle = gradient(p, 0, p.top, 0, p.top + p.H, ['#ff8a4a', '#ff3d81'])
    g.fillRect(p.left, p.top, p.W, p.H)
    g.globalAlpha = 1
  }
  const shots = (b.title.graphic?.images ?? []).length
  const one = (x: number, y: number, w: number, v: number) => {
    if (shots && v % 3 === 1) photo(p, v, x - w / 2, y - w * 0.31, w, w * 0.62, 10)
    else screen(p, x - w / 2, y - w * 0.31, w, w * 0.62, v)
  }
  const many = expoInOut(phase(t, 1.4, 0.45))
  if (many < 1) {
    const k = overshoot(phase(t, 0.2, 0.5))
    g.save()
    g.scale(k * mixed(1, 0.25, many), k * mixed(1, 0.25, many))
    g.globalAlpha = 1 - many
    one(0, 0, 640, 0)
    const chip = pop(p, 0.9)
    if (chip > 0) {
      g.translate(250, 130)
      g.scale(chip, chip)
      box(g, -140, -28, 280, 56, 16, gradient(p, -140, 0, 140, 0, ['#5a63d8', '#a86ad0']))
      write(p, 'Hazme una app de ejercicio', -122, 0, 17, '#ffffff', 600, 'left')
      sendButton(p, 116, 0, 15, '#ffffff22')
    }
    g.restore()
  }
  if (many > 0) {
    // Una nube de pantallas que gira despacio, las de atrás más pequeñas.
    const spin = (t - 1.4) * 0.34
    const list = Array.from({ length: 26 }, (_, i) => {
      const a = i * 2.39996 + spin
      const radius = 120 + 62 * Math.sqrt(i) * (1 + 0.15 * hash(i))
      return { i, x: Math.cos(a) * radius * 1.55, z: Math.sin(a), y: (hash(i * 7) - 0.5) * 470 }
    }).sort((u, v) => u.z - v.z)
    g.globalAlpha = many
    const swell = mixed(2.2, 1, many) * mixed(1, 1.3, phase(t, 2.4, 1.8))
    for (const s of list) {
      const depth = 0.65 + 0.35 * s.z
      const x = s.x * depth * swell
      const y = s.y * depth * swell
      g.save()
      g.translate(x, y)
      g.transform(1, -0.07, 0, 1, 0, 0)
      g.globalAlpha = many * (0.45 + 0.55 * clamp(depth))
      one(0, 0, 230 * depth * swell, s.i)
      g.restore()
      if (s.i % 7 === 3) arrow(p, x + 60, y - 70, 0.55 * depth, ['#4f63c8', '#8f6ad8'])
    }
    g.globalAlpha = 1
  }
  const leave = phase(t, 3.75, 0.5)
  if (leave > 0) {
    glow(g, p.left + p.W, 0, p.W * leave, b.panel === '#ffffff' ? '#6a8cff' : b.panel, leave)
    glow(g, p.left, p.top + p.H, p.W * 0.8 * leave, '#ff3d81', leave)
  }
})

DRAW['bd-ask'] = wide((p) => {
  const { g, t, b } = p
  const k = overshoot(phase(t, 0, 0.45))
  const lit = phase(t, 0.95, 0.15) * (1 - phase(t, 1.5, 0.2))
  g.scale(k, k)
  const w = 520
  const h = 170
  card(p, -w / 2, -h / 2, w, h, b.panel, 26, 50)
  if (lit > 0) {
    g.globalAlpha = lit
    box(g, -w / 2, -h / 2, w, h, 26, gradient(p, -w / 2, 0, w / 2, 0, ['#3a3f78', b.accent, '#ff6ab0']), b.accent, 3)
    g.globalAlpha = 1
  }
  typed(p, b.title.text, -w / 2 + 30, -h / 2 + 44, fit(p, b.title.text, 24, w - 60), b.ink, 0.25, 62, 500, '#ff6ab0')
  mark(p, -w / 2 + 42, h / 2 - 40, 26, ['#ff3d81', b.accent])
  box(g, w / 2 - 190, h / 2 - 56, 90, 32, 16, 'rgba(255,255,255,0.1)')
  write(p, 'Crear ▾', w / 2 - 145, h / 2 - 39, 14, b.ink, 600)
  circle(g, w / 2 - 78, h / 2 - 40, 16, 'rgba(255,255,255,0.1)')
  const click = phase(t, 0.85, 0.08) * (1 - phase(t, 1, 0.12))
  sendButton(p, w / 2 - 38, h / 2 - 40, 17 - click * 3, '#ffffff')
  line(g, [[w / 2 - 38, h / 2 - 33], [w / 2 - 38, h / 2 - 47]], '#111111', 2.4)
  line(g, [[w / 2 - 44, h / 2 - 41], [w / 2 - 38, h / 2 - 47], [w / 2 - 32, h / 2 - 41]], '#111111', 2.4)
  glassArrow(p, mixed(w / 2 + 40, w / 2 - 36, expoOut(phase(t, 0.2, 0.6))), mixed(h / 2 + 70, h / 2 - 34, expoOut(phase(t, 0.2, 0.6))), 0.75, click)
})

DRAW['bd-signin'] = wide((p) => {
  const { g, t, b } = p
  const [mail = '', enter = ''] = rows(b.second)
  const rise = expoOut(phase(t, 0, 0.45))
  const zoom = expoInOut(phase(t, 0.6, 0.35))
  const k = mixed(1, 1.75, zoom) * mixed(1, 1.1, phase(t, 1.75, 0.45))
  g.scale(k, k)
  g.translate(0, (1 - rise) * 420 - zoom * 62)
  g.globalAlpha = rise
  card(p, -210, -245, 420, 490, 'rgba(255,255,255,0.86)', 28, 50)
  write(p, b.title.text, 0, -196, 34, b.ink, 800)
  ;['Con tu móvil', 'Con tu correo'].forEach((label, i) => {
    box(g, -180 + i * 186, -150, 174, 40, 12, '#ffffff', 'rgba(0,0,0,0.08)', 1)
    write(p, label, -93 + i * 186, -130, 13, b.ink, 600)
  })
  write(p, 'o sigue con correo y contraseña', 0, -82, 14, '#77777f')
  box(g, -180, -54, 360, 48, 12, '#f1eee9')
  typed(p, mail, -162, -30, 16, b.ink, 0.7, 40, 500, t < 1.15 ? b.ink : null)
  if (t < 0.7) write(p, 'Tu correo', -162, -30, 15, '#9a9aa2', 500, 'left')
  box(g, -180, 6, 360, 48, 12, '#f1eee9')
  const dots = Math.min(10, Math.max(0, Math.floor((t - 1.15) * 28)))
  if (!dots) write(p, 'Contraseña', -162, 30, 15, '#9a9aa2', 500, 'left')
  for (let i = 0; i < dots; i++) circle(g, -156 + i * 16, 30, 4.5, b.ink)
  const done = phase(t, 1.65, 0.2)
  box(g, -180, 78, 360, 50, 25, gradient(p, -180, 0, 180, 0, ['#7fa8ff', b.accent, '#ff7a4a', '#7fa8ff']))
  if (done < 0.5) write(p, enter, 0, 103, 17, '#ffffff', 700)
  else {
    circle(g, 0, 103, 14, undefined, '#ffffff', 2.5)
    line(g, [[-6, 103], [-2, 108], [7, 98]], '#ffffff', 2.5)
  }
  write(p, '¿No tienes cuenta?  Regístrate', 0, 165, 13, '#77777f')
  g.globalAlpha = 1
  const go = expoOut(phase(t, 0.2, 0.8))
  const click = phase(t, 1.55, 0.08) * (1 - phase(t, 1.72, 0.15))
  glassArrow(p, mixed(240, 86, go), mixed(260, 112, go), 0.8, click)
})

/** Los iconos de la barra: seleccionar, texto, lápiz y comentario. */
function tool(p: Space, which: number, x: number, y: number, color: string): void {
  return unit(() => {
    const { g } = p
    if (which === 0) {
      g.beginPath()
      g.arc(x, y, 13, 0.5, TAU - 0.2)
      g.lineWidth = 2.6
      g.strokeStyle = color
      g.stroke()
      line(g, [[x, y], [x + 14, y + 5], [x + 6, y + 7], [x + 4, y + 14], [x, y]], color, 2.4)
    } else if (which === 1) write(p, 'T', x, y + 1, 30, color, 500)
    else if (which === 2) line(g, [[x - 12, y + 12], [x - 9, y + 3], [x + 7, y - 13], [x + 13, y - 7], [x - 3, y + 9], [x - 12, y + 12]], color, 2.4)
    else {
      box(g, x - 13, y - 12, 26, 21, 6, undefined, color, 2.6)
      line(g, [[x - 6, y + 9], [x - 10, y + 15], [x + 1, y + 9]], color, 2.6)
    }
  })
}

DRAW['bd-toolbar'] = wide((p) => {
  const { g, t, b } = p
  g.fillStyle = '#17181c'
  g.fillRect(p.left, p.top, p.W, p.H)
  glow(g, p.left + p.W, p.top + p.H * 0.8, 520, '#4f6bff', 0.45)
  glow(g, p.left + p.W * 0.9, p.top + p.H, 400, '#ff3d81', 0.4)
  const open = expoOut(phase(t, 0.45, 0.35)) * (1 - expoInOut(phase(t, 1.6, 0.25)))
  const k = overshoot(phase(t, 0, 0.45))
  const gap = 92
  g.scale(k, k)
  const w = 92 + gap * 3 * open
  card(p, -w / 2, -46, w, 92, b.panel, 46, 36)
  const chosen = t < 0.7 ? -1 : t < 1.2 ? 3 : t < 1.45 ? 1 : 0
  const at = (i: number) => mixed(0, (i - 1.5) * gap, open)
  if (chosen >= 0) circle(g, at(chosen), 0, 32, b.accent)
  if (open < 0.05) tool(p, t > 1.5 ? 0 : 3, 0, 0, b.ink)
  else for (let i = 0; i < 4; i++) tool(p, i, at(i), 0, b.ink)
  const burst = phase(t, 1.7, 0.3)
  if (burst > 0) {
    glow(g, -30, 20, 220 * burst, '#ff3d81', 0.7 * burst)
    glow(g, 50, 50, 180 * burst, '#ffb23a', 0.6 * burst)
    circle(g, 0, 0, 32, b.accent)
    tool(p, 0, 0, 0, b.ink)
  }
})

const FACES = ['Segoe UI', 'Times New Roman', 'Verdana', 'Trebuchet MS', 'Georgia']
const SWATCHES = ['#ff4d4d', '#ff7a1a', '#101014', '#35d07f', '#22b8a8', '#101014', '#5a63ff', '#ff3d81', '#ff4fb0', '#b04fff', '#6a5cff', '#2f8cff', '#1ac8d8', '#8fd12a']

DRAW['bd-editsite'] = wide((p) => {
  const { g, t, b } = p
  const [head = '', tail = ''] = pair(b.title.text)
  const [fresh = '', sub = '', cta = ''] = rows(b.second)
  photo(p, 0, p.left, p.top, p.W, p.H, 0)
  const rise = expoOut(phase(t, 0.15, 0.5))
  const zoom = expoInOut(phase(t, 0.35, 0.5))
  const side = expoInOut(phase(t, 2.15, 0.45))
  const down = expoInOut(phase(t, 3.9, 0.45))
  g.save()
  const k = mixed(1, 1.4, zoom) * mixed(1, 1.06, side)
  g.scale(k, k)
  g.translate(side * 70 + down * 40, mixed(10, 18, zoom) - down * 175)
  g.globalAlpha = rise
  if (zoom < 1) {
    g.globalAlpha = rise * (1 - zoom)
    box(g, -330, -262, 660, 40, 20, 'rgba(255,255,255,0.65)')
    ;['Producto', 'Soluciones', 'Recursos', 'Precios', 'Empresa'].forEach((v, i) => write(p, v, -230 + i * 96, -242, 13, b.ink, 500))
    box(g, 234, -255, 82, 26, 13, b.ink)
    write(p, 'Empezar', 275, -242, 12, '#ffffff', 600)
    g.globalAlpha = rise
  }
  box(g, -125, -178, 250, 30, 15, 'rgba(255,255,255,0.72)')
  write(p, '✦ Más de 10.000 equipos nos eligen', 0, -162, 12, b.ink, 500)
  // La primera línea: se selecciona, se borra la primera palabra y se escribe otra.
  const list = head.split(' ')
  const old = list[0] ?? ''
  const rest = list.slice(1).join(' ')
  const erase = phase(t, 1.35, 0.5)
  const write2 = Math.floor(clamp((t - 1.9) / 0.4) * fresh.length)
  const word = t < 1.9 ? old.slice(0, Math.round(old.length * (1 - erase))) : fresh.slice(0, write2)
  const serif = t >= 2.95
  const size = 58
  const set = (value: string, x: number, y: number, face: string, italic: boolean) => {
    g.font = `${italic ? 'italic ' : ''}500 ${size}px "${face}", "Segoe UI", system-ui`
    g.textAlign = 'left'
    g.textBaseline = 'middle'
    g.fillStyle = b.ink
    g.fillText(value, x, y)
    return g.measureText(value).width
  }
  g.font = `${serif ? 'italic ' : ''}500 ${size}px "${serif ? 'Georgia' : 'Segoe UI'}"`
  const ww = g.measureText(`${word} `).width
  g.font = `500 ${size}px "Segoe UI"`
  const rw = g.measureText(rest).width
  const x0 = -(ww + rw) / 2
  set(word, x0, -96, serif ? 'Georgia' : 'Segoe UI', serif)
  set(rest, x0 + ww, -96, 'Segoe UI', false)
  g.font = `italic 500 ${size}px "Georgia"`
  const [first = '', ...others] = tail.split(' ')
  const fw = g.measureText(`${first} `).width
  g.font = `500 ${size}px "Segoe UI"`
  const ow = g.measureText(others.join(' ')).width
  set(first, -(fw + ow) / 2, -30, 'Georgia', true)
  set(others.join(' '), -(fw + ow) / 2 + fw, -30, 'Segoe UI', false)
  if (t > 0.9 && t < 3.9) {
    box(g, x0 - 8, -128, ww + rw + 16, 64, 3, undefined, b.accent, 1.5)
    box(g, x0 - 8, -150, 74, 20, 4, b.accent)
    write(p, 'Cabecera', x0 + 29, -140, 11, '#ffffff', 700)
    if (t > 1.35 && t < 2.35 && Math.floor(t * 4) % 2 === 0) box(g, x0 + measure(p, word, size, 500) + 2, -124, 3, 56, 1, b.accent)
  }
  write(p, fit(p, sub, 17, 560) < 17 ? sub : sub, 0, 28, fit(p, sub, 17, 560), '#5a5a64', 500)
  write(p, 'para decidir mejor y más deprisa.', 0, 52, 17, '#5a5a64', 500)
  // El botón: al final le cambia el color.
  const hue = expoInOut(phase(t, 5.35, 0.4))
  box(g, -150, 88, 180, 44, 22, b.ink)
  if (hue > 0) {
    g.globalAlpha = rise * hue
    box(g, -150, 88, 180, 44, 22, '#8a2f2a')
    g.globalAlpha = rise
  }
  write(p, `${cta}  →`, -60, 110, 15, '#ffffff', 600)
  write(p, '▶   Ver demostración', 118, 110, 14, b.ink, 600)
  if (t > 4.4) {
    box(g, -154, 84, 188, 52, 4, undefined, b.accent, 1.5)
    box(g, -154, 64, 52, 18, 4, b.accent)
    write(p, 'Botón', -128, 73, 10, '#ffffff', 700)
  }
  g.globalAlpha = 1
  g.restore()

  // El menú de letras, a la izquierda.
  const menu = pop(p, 2.25, 0.35) * (1 - phase(t, 3.85, 0.2))
  if (menu > 0) {
    g.save()
    g.translate(-440, 40)
    g.scale(menu, menu)
    card(p, -105, -118, 220, 236, 'rgba(18,18,22,0.96)', 14, 30)
    const on = Math.min(4, Math.floor(Math.max(0, t - 2.45) / 0.16))
    FACES.forEach((face, i) => {
      const y = -88 + i * 44
      if (i === on) box(g, -95, y - 19, 200, 38, 8, 'rgba(255,255,255,0.12)')
      g.font = `${i === 4 ? 'italic ' : ''}500 19px "${face}"`
      g.textAlign = 'left'
      g.textBaseline = 'middle'
      g.fillStyle = '#f1f1f4'
      g.fillText(i === 0 ? 'Sin remates' : face, -82, y)
    })
    g.restore()
    glassArrow(p, -350, 40 + Math.min(4, Math.floor(Math.max(0, t - 2.45) / 0.16)) * 40 - 80, 0.7)
  }
  // El selector de color.
  const picker = pop(p, 4.4, 0.4)
  if (picker > 0) {
    g.save()
    g.translate(-330, 10)
    g.scale(picker, picker)
    card(p, -130, -230, 260, 460, 'rgba(20,20,26,0.97)', 18, 36)
    const warm = hue > 0.5
    g.fillStyle = gradient(p, -110, 0, 110, 0, ['#ffffff', warm ? '#c8453a' : '#4f4fe0'])
    g.fillRect(-110, -212, 220, 170)
    g.fillStyle = gradient(p, 0, -212, 0, -42, ['rgba(0,0,0,0)', 'rgba(0,0,0,0.92)'])
    g.fillRect(-110, -212, 220, 170)
    circle(g, 40, -76, 7, undefined, '#ffffff', 2.5)
    box(g, -110, -22, 220, 10, 5, gradient(p, -110, 0, 110, 0, ['#ff2a2a', '#ffd02a', '#2ad05a', '#2ac8ff', '#4a4aff', '#d02aff', '#ff2a6a']))
    circle(g, mixed(40, -92, hue), -17, 8, undefined, '#ffffff', 2.5)
    box(g, -110, 14, 220, 10, 5, gradient(p, -110, 0, 110, 0, ['rgba(255,255,255,0.1)', warm ? '#c8453a' : '#4f4fe0']))
    circle(g, 104, 19, 8, undefined, '#ffffff', 2.5)
    write(p, `Hex   ${warm ? '#8A2F2A' : '#4F4FE0'}   100 %`, -110, 56, 13, '#b9b9c2', 500, 'left')
    write(p, 'Colores guardados', -110, 100, 13, '#b9b9c2', 500, 'left')
    SWATCHES.forEach((c, i) => circle(g, -100 + (i % 7) * 33, 134 + Math.floor(i / 7) * 33, 11, c, i === 5 ? '#ffffff' : undefined, 1.5))
    g.restore()
    const go = expoInOut(phase(t, 5, 0.35))
    glassArrow(p, mixed(-150, -420, go), mixed(180, -6, go), 0.8, phase(t, 5.35, 0.1) * (1 - phase(t, 5.6, 0.1)))
  }
  // El cursor mientras se trabaja sobre el titular.
  if (t > 0.45 && t < 2.2) {
    const go = expoOut(phase(t, 0.45, 0.5))
    glassArrow(p, mixed(240, -90, go), mixed(260, -100, go), 0.8, phase(t, 0.95, 0.08) * (1 - phase(t, 1.1, 0.1)))
  }
})

DRAW['bd-publish'] = wide((p) => {
  const { g, t, b } = p
  g.fillStyle = '#000000'
  g.fillRect(p.left, p.top, p.W, p.H)
  const k = overshoot(phase(t, 0, 0.4)) * mixed(1, 0.7, expoInOut(phase(t, 0.5, 0.9)))
  const click = phase(t, 0.85, 0.08) * (1 - phase(t, 1.02, 0.15))
  g.save()
  g.scale(k * (1 - click * 0.06), k * (1 - click * 0.06))
  g.globalAlpha = 1 - phase(t, 1.2, 0.2)
  const size = 52
  const w = measure(p, b.title.text, size, 700) + 120
  box(g, -w / 2, -56, w, 112, 56, gradient(p, -w / 2, 40, w / 4, -50, [b.panel, b.accent, b.accent]))
  write(p, b.title.text, 0, 3, size, b.ink, 700)
  // La chispa que baila encima.
  unit(() => {
    const y = -112 - Math.abs(Math.sin(t * 7)) * 26
    const x = -30
    const r = 30
    g.beginPath()
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * TAU + Math.sin(t * 6) * 0.3
      const radius = i % 2 ? r * 0.38 : r
      if (i) g.lineTo(x + Math.cos(a) * radius, y + Math.sin(a) * radius)
      else g.moveTo(x + Math.cos(a) * radius, y + Math.sin(a) * radius)
    }
    g.fillStyle = '#ffc46a'
    g.fill()
  })
  const go = expoOut(phase(t, 0.15, 0.55))
  glassArrow(p, mixed(-80, w * 0.18, go), mixed(190, 20, go), 1.5, click)
  g.restore()
  g.globalAlpha = 1
  burstRing(p, w * 0.12, 14, 0.9, b.panel, 120)
})

DRAW['bd-sign'] = wide((p) => {
  const { g, t, b } = p
  g.fillStyle = '#000000'
  g.fillRect(p.left, p.top, p.W, p.H)
  const lit = phase(t, 0.2, 1)
  glow(g, p.left + p.W * 1.02, p.top + p.H * 1.05, 560 * lit, b.accent, 0.95)
  glow(g, p.left + p.W * 0.86, p.top + p.H * 1.08, 480 * lit, '#3a5cff', 0.7)
  g.globalAlpha = phase(t, 0, 0.35)
  lockup(p, b.title.text, 0, 74, [b.accent, b.panel, b.ink], [b.accent, b.panel], expoOut(phase(t, 0.05, 0.5)))
  g.globalAlpha = 1
})
