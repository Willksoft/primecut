/** Las piezas «ib-» de model/kit-launches.ts: el anuncio de una bandeja de mensajes. */
import { box, circle, fit, flat, glow, line, measure, pair, soft, wrap, write, type Space } from './agents'
import { appIcon } from './appicons'
import { card, wide } from './architect'
import { clamp, DRAW, hash, rgba, TAU } from './elements'
import { gradient, pop, typed, words } from './launchkit'
import { expoIn, expoInOut, expoOut, mixed, overshoot, phase, rows } from './stage'
import { PEOPLE as SAMPLE, portrait, text as clipped } from './realui'

const TEAL = '#4f9f99'

DRAW['ib-headline'] = wide((p) => {
  const { g, t, b } = p
  const [first = '', second = '', last = ''] = pair(b.title.text)
  const switchOver = phase(t, 1.1, 0.12)
  if (switchOver < 1) {
    const small = mixed(1, 0.72, expoInOut(phase(t, 0.45, 0.6)))
    g.save()
    g.scale(small, small)
    words(p, first, 0, fit(p, first, 56, 900, 700), b.ink, 0, 0.22, 700)
    g.restore()
  }
  if (switchOver <= 0) return
  const grow = expoIn(phase(t, 1.5, 0.35))
  g.scale(1 + 3.2 * grow, 1 + 3.2 * grow)
  g.globalAlpha = 1 - phase(t, 1.7, 0.2)
  const full = `${second} ${last}`
  words(p, full, 0, fit(p, full, 84, 900, 800), b.ink, 1.15, 0.09, 800, [TEAL, b.accent])
})

DRAW['ib-dock'] = wide((p) => {
  const { g, t, b } = p
  const apps = rows(b.second).slice(0, 5)
  // La palabra enorme y borrosa que queda detrás.
  const shift = expoInOut(phase(t, 0.9, 0.5))
  g.save()
  g.filter = `blur(${5 * p.s}px)`
  g.globalAlpha = 0.75 * phase(t, 0, 0.3)
  // Antes de «|» la palabra del principio; después, la que llega.
  const [early = '', late = early] = pair(b.title.text)
  const word = t < 1.5 ? early : late
  write(p, word, 0, mixed(0, 30, shift), fit(p, word, 200, 1240, 400), '#3b3b42', 400)
  g.restore()
  const turn = expoInOut(phase(t, 3.75, 0.45))
  g.rotate(-1.1 * turn)
  const h = apps.length * 108 + 36
  const rise = expoOut(phase(t, 0, 0.55))
  g.translate(0, (1 - rise) * 560)
  soft(p, 40, 'rgba(20,20,30,0.18)')
  box(g, -66, -h / 2, 132, h, 34, 'rgba(255,255,255,0.88)')
  flat(g)
  apps.forEach((app, i) => {
    const y = -h / 2 + 72 + i * 108
    const k = pop(p, 0.35 + i * 0.16)
    if (k <= 0) return
    appIcon(b, app, 0, y, 76 * k)
    circle(g, 30 * k, y - 30 * k, 15 * k, '#ff2f3f')
    write(p, String([12, 8, 24, 5, 3][i % 5]), 30 * k, y - 29 * k, 14 * k, '#ffffff', 700)
  })
  box(g, 100, -220, 7, 440, 4, 'rgba(255,255,255,0.7)')
  box(g, 100, mixed(120, -60, expoOut(phase(t, 0.6, 2.6))), 7, 70, 4, b.accent)
})

DRAW['ib-stretch'] = wide((p) => {
  const { g, t, b } = p
  const [left = '', right = ''] = pair(b.title.text)
  const k = overshoot(phase(t, 0, 0.45))
  // La trama de puntos que estalla al llegar.
  const wave = phase(t, 0, 0.6)
  if (wave < 1) {
    for (let i = 0; i < 260; i++) {
      const a = i * 2.4
      const r = Math.sqrt(i) * 17 * (0.6 + wave)
      circle(g, Math.cos(a) * r, Math.sin(a) * r, 4 * (1 - wave) + 1, rgba(b.accent, 0.5 * (1 - wave)))
    }
  }
  g.rotate(-0.28 * (1 - expoOut(phase(t, 0.1, 0.55))))
  const shrink = expoInOut(phase(t, 1.45, 0.3))
  const scale = k * mixed(1, 0.62, shrink)
  g.scale(scale, scale)
  const gap = mixed(18, 190, expoOut(phase(t, 0.4, 0.5))) * (1 - shrink)
  const lw = measure(p, left, 74, 800)
  const rw = measure(p, right, 74, 800)
  const w = lw + rw + gap + 96
  card(p, -w / 2, -75, w, 150, b.panel, 22, 46)
  write(p, left, -w / 2 + 48, 2, 74, b.ink, 800, 'left')
  write(p, right, w / 2 - 48 - rw, 2, 74, b.ink, 800, 'left')
  if (gap > 30) {
    const mid = -w / 2 + 48 + lw + gap / 2
    const pinch = Math.max(4, 26 - gap * 0.12)
    g.beginPath()
    g.moveTo(mid - gap / 2 + 8, -24)
    g.quadraticCurveTo(mid, -pinch / 3, mid + gap / 2 - 8, -24)
    g.arc(mid + gap / 2 - 8, 0, 24, -Math.PI / 2, Math.PI / 2)
    g.quadraticCurveTo(mid, pinch / 3, mid - gap / 2 + 8, 24)
    g.arc(mid - gap / 2 + 8, 0, 24, Math.PI / 2, -Math.PI / 2)
    g.fillStyle = b.accent
    g.fill()
  }
})

DRAW['ib-busy'] = wide((p) => {
  const { g, t, b } = p
  const list = b.title.text.split(/\s+/)
  const strong = list.slice(-2).join(' ')
  const lead = list.slice(0, -2).join(' ')
  const size = fit(p, b.title.text, 40, 1000, 500)
  const full = measure(p, b.title.text, size)
  const left = -full / 2
  const count = Math.floor(clamp(t / 1.1) * b.title.text.length)
  write(p, lead.slice(0, count), left, 0, size, b.ink, 500, 'left')
  const at = left + measure(p, `${lead} `, size)
  const w = measure(p, strong, size, 800)
  const glowIn = phase(t, 0.3, 0.4) * (1 - phase(t, 2, 0.3))
  g.fillStyle = gradient(p, 0, -26, 0, 44, [rgba('#3f9a95', 0.55 * glowIn), rgba('#3f9a95', 0)])
  g.fillRect(at - 6, -26, w + 12, 70)
  const said = Math.floor(clamp((t - 0.6) / 0.6) * strong.length)
  write(p, strong.slice(0, said), at, 0, size, gradient(p, at, 0, at + w, 0, [b.ink, b.accent]) as unknown as string, 800, 'left')
  // La bolita salta hasta posarse encima.
  const hop = phase(t, 0, 1.4)
  const x = mixed(-60, at + w * 0.6, expoInOut(hop))
  const y = mixed(70, -92, expoInOut(hop)) - Math.abs(Math.sin(hop * Math.PI * 3)) * 40 * (1 - hop)
  glow(g, x, y, 42, '#ffd9b0', 0.5)
  circle(g, x, y, 17, gradient(p, x - 17, y - 17, x + 17, y + 17, ['#ffffff', '#ffb27a']) as unknown as string)
})

DRAW['ib-banner'] = wide((p) => {
  const { g, t, b } = p
  const open = expoOut(phase(t, 0, 0.55))
  const out = expoIn(phase(t, 1.55, 0.25))
  const w = mixed(110, p.W + 40, open)
  const x = mixed(p.left - 110, p.left - 20, open)
  g.globalAlpha = 1 - out
  const paint = gradient(p, x, 0, x + w, 0, [mixed(0, 1, phase(t, 0.2, 0.7)) > 0.9 ? b.accent : b.panel, b.accent])
  box(g, x, -54, w, 108, mixed(54, 0, open), paint)
  const size = fit(p, b.title.text, 54, 1100, 800)
  words(p, b.title.text, 2, size, b.ink, 0.12, 0.16, 800, undefined, 0)
})

/** El símbolo genérico: dos marcos que se cruzan. */
function frames(p: Space, x: number, y: number, side: number, a: string, z: string, width: number): void {
  const { g } = p
  g.lineWidth = width
  g.lineJoin = 'round'
  g.strokeStyle = gradient(p, x - side / 2, y - side / 2, x + side / 2, y + side / 2, [a, z])
  g.beginPath()
  g.roundRect(x - side * 0.5, y - side * 0.5, side * 0.68, side * 0.84, side * 0.12)
  g.roundRect(x - side * 0.18, y - side * 0.34, side * 0.68, side * 0.84, side * 0.12)
  g.stroke()
}

DRAW['ib-meet'] = wide((p) => {
  const { g, t, b } = p
  const [meet = '', name = ''] = pair(b.title.text)
  const land = expoOut(phase(t, 0, 0.55))
  const named = expoInOut(phase(t, 1.05, 0.3))
  const side = mixed(560, 76, land)
  const label = named < 0.5 ? meet : name
  const size = named < 0.5 ? 40 : 46
  const w = measure(p, label, size, named < 0.5 ? 500 : 800)
  const x = -(76 + 24 + w) / 2 + 38
  frames(p, mixed(0, x, expoOut(phase(t, 0.25, 0.45))), 0, side, b.accent, b.panel, mixed(30, 6, land))
  const show = phase(t, named < 0.5 ? 0.35 : 1.15, 0.25)
  g.globalAlpha = show * (1 - phase(t, 2.15, 0.25))
  write(p, label, x + 62 + (1 - show) * 24, 2, size, b.ink, named < 0.5 ? 500 : 800, 'left')
})

DRAW['ib-big'] = wide((p) => {
  const { g, t, b } = p
  const size = fit(p, b.title.text, 70, 1000, 800)
  const zoom = mixed(1.8, 1, expoOut(phase(t, 0, 0.4))) * mixed(1, 0.8, phase(t, 0.4, 1))
  g.scale(zoom, zoom)
  const spread = 40 * (1 - expoOut(phase(t, 0, 0.45))) + 40 * expoIn(phase(t, 1.15, 0.25))
  if (spread > 1) {
    g.globalAlpha = 0.35
    write(p, b.title.text, -spread, 0, size, b.accent, 800)
    write(p, b.title.text, spread, 0, size, TEAL, 800)
    g.globalAlpha = 1
  }
  write(p, b.title.text, 0, 0, size, b.ink, 800)
})

DRAW['ib-pan'] = wide((p) => {
  const { g, t, b } = p
  const near = phase(t, 0.75, 0.18)
  if (near < 1) {
    // De cerca: la frase pasa de largo.
    g.globalAlpha = 1 - near
    write(p, b.title.text, mixed(300, -420, phase(t, 0, 0.9)), 0, 170, b.ink, 400, 'left')
    line(g, [[p.left, mixed(180, 60, t)], [p.left + p.W, mixed(-120, -240, t)]], 'rgba(255,255,255,0.8)', 4)
  }
  if (near > 0) {
    g.globalAlpha = near
    words(p, b.title.text, 0, fit(p, b.title.text, 40, 1000, 500), b.ink, 0.85, 0.2, 500, undefined, 0)
  }
})


/** La ventana de la bandeja con sus filas; `lit` es la fila resaltada. */
function inbox(p: Space, x: number, y: number, w: number, h: number, names: string[], appear: number, lit: number, shuffle: number): void {
  const { g, b } = p
  card(p, x, y, w, h, b.panel, 18, 40)
  circle(g, x + 34, y + 32, 14, '#101014')
  box(g, x + 60, y + 18, w - 90, 28, 14, 'rgba(0,0,0,0.05)')
  write(p, `Bandeja · ${names.length * 2} sin leer`, x + 76, y + 33, 13, b.ink, 700, 'left')
  ;['gmail', 'slack', 'whatsapp', 'instagram', 'telegram'].forEach((app, i) => appIcon(b, app, x + 28, y + 92 + i * 40, 24))
  const gap = (h - 80) / Math.max(1, names.length)
  names.forEach((name, i) => {
    const k = expoOut(phase(p.t, appear + i * 0.09, 0.35))
    if (k <= 0) return
    // Al ordenar, las filas cambian de sitio.
    // Una permutación: ninguna fila cae sobre otra.
    const order = (names.length - i + 1) % names.length
    const row = mixed(i, order, shuffle)
    const ry = y + 62 + row * gap + (1 - k) * 30
    g.globalAlpha = k
    if (i === lit) box(g, x + 52, ry + 2, w - 66, gap - 4, 8, 'rgba(120,205,215,0.3)')
    portrait(g, i, x + 76, ry + gap / 2, Math.min(17, gap * 0.38))
    const [, message, time] = SAMPLE[i % SAMPLE.length]
    write(p, name, x + 102, ry + gap / 2 - 9, 14, b.ink, 700, 'left')
    clipped(g, message, x + 102, ry + gap / 2 + 10, 12.5, '#6b6c74', 400, 'left', w - 190)
    write(p, time, x + w - 20, ry + gap / 2 - 9, 11, '#8a8b93', 500, 'right')
    circle(g, x + w - 24, ry + gap / 2 + 10, 3.5, '#ff5a1f')
    g.globalAlpha = 1
  })
}

/** Las palabras apiladas a un lado, con la última en color, junto a un orbe. */
function stacked(p: Space, lines: string[], x: number, from: number, step: number, align: CanvasTextAlign): void {
  const { g, t, b } = p
  const size = 40
  const shown = lines.filter((_, i) => t >= from + i * step)
  if (!shown.length) return
  const widest = Math.max(...shown.map((l) => measure(p, l, size, 800)))
  const top = -((shown.length - 1) * 46) / 2
  shown.forEach((value, i) => {
    const fresh = i === shown.length - 1 && t - (from + i * step) < step
    write(p, value, x, top + i * 46, size, fresh ? b.accent : b.ink, 800, align)
  })
  const left = align === 'left' ? x : align === 'right' ? x - widest : x - widest / 2
  circle(g, left - 14, top - 26, 6, b.accent)
  circle(g, left - 14, -top + 26, 6, b.accent)
}

function bead(p: Space, x: number, y: number, r: number, a: string, z: string): void {
  const { g, t } = p
  if (r <= 1) return
  g.save()
  g.beginPath()
  g.arc(x, y, r, 0, TAU)
  g.clip()
  g.fillStyle = '#f7ede4'
  g.fillRect(x - r, y - r, r * 2, r * 2)
  glow(g, x - r * 0.2 + Math.sin(t * 1.3) * r * 0.2, y - r * 0.45, r * 1.3, a, 1)
  glow(g, x + r * 0.65, y + r * 0.25 + Math.cos(t) * r * 0.2, r * 0.9, z, 0.85)
  g.restore()
}

DRAW['ib-inbox'] = wide((p) => {
  const { g, t, b } = p
  const names = rows(b.second).slice(0, 7)
  const k = expoOut(phase(t, 0, 0.6))
  const aside = expoInOut(phase(t, 1.9, 0.5))
  const w = 620
  const x = mixed(-w / 2, -590, aside)
  g.translate(0, (1 - k) * 420)
  g.globalAlpha = k
  inbox(p, x, -220, w, 440, names, 0.55, Math.floor(phase(t, 0.9, 1.4) * 5), 0)
  g.globalAlpha = 1
  if (aside <= 0) return
  bead(p, 150, 0, 34 * overshoot(aside), b.accent, TEAL)
  stacked(p, pair(b.title.text), 230, 2.15, 0.3, 'left')
})

DRAW['ib-rank'] = wide((p) => {
  const { g, t, b } = p
  const names = ['Elena Ruiz', 'Andrés Peña', 'Lucía Gómez', 'Mario Santos', 'Paula Ortiz', 'Iván Brito']
  const come = expoInOut(phase(t, 0, 0.55))
  const away = expoIn(phase(t, 2.55, 0.45))
  g.save()
  g.translate(0, away * 700)
  inbox(p, mixed(-590, 40, come), -220, 560, 440, names, -1, -1, expoInOut(phase(t, 0.6, 0.8)))
  g.restore()
  bead(p, -130, 0, 34, b.accent, TEAL)
  stacked(p, pair(b.title.text), -230, 0.3, 0.32, 'right')
})

DRAW['ib-phone'] = wide((p) => {
  const { g, t, b } = p
  const [first = '', second = ''] = pair(b.title.text)
  const rise = expoOut(phase(t, 0, 0.55))
  g.save()
  g.translate(120, (1 - rise) * 640)
  card(p, -135, -255, 270, 510, 'rgba(255,255,255,0.72)', 40, 40)
  write(p, '9:41', -108, -222, 12, b.ink, 700, 'left')
  write(p, 'Buenos días, Marcos', -105, -188, 17, b.ink, 800, 'left')
  SAMPLE.slice(0, 3).forEach(([name, message], i) => {
    portrait(g, i, -92, -146 + i * 42, 15)
    write(p, name, -70, -154 + i * 42, 12, b.ink, 700, 'left')
    clipped(g, message, -70, -138 + i * 42, 11, '#6b6c74', 400, 'left', 175)
  })
  write(p, 'Respuesta rápida', -105, -40, 11, '#8a8b93', 600, 'left')
  ;['Sí, ya va', 'Te llamo', 'Mañana'].forEach((reply, i) => {
    box(g, -108 + i * 74, 40, 68, 28, 14, 'rgba(255,90,31,0.12)')
    write(p, reply, -74 + i * 74, 55, 11, b.ink, 600)
  })
  box(g, -110, -20, 220, 42, 12, 'rgba(0,0,0,0.05)')
  typed(p, 'Enviar contrato', -96, 1, 14, b.ink, 1.6, 14)
  for (let i = 0; i < 4; i++) circle(g, -84 + i * 56, 212, 9, i === Math.floor(t * 1.4) % 4 ? '#ff5a1f' : 'rgba(0,0,0,0.2)')
  circle(g, 0, 175, 22 * overshoot(phase(t, 0.35, 0.4)), '#ff8a52')
  g.restore()
  const question = phase(t, 1.55, 0.15)
  g.globalAlpha = 1 - question
  words(p, first.replace(/^¿/, '¿'), 0, 1, 'rgba(0,0,0,0)', 99, 0.1)
  g.globalAlpha = 1
  const size = 34
  if (question < 1) typed(p, first, -560, 0, size, b.ink, 0.35, 22, 800, b.accent)
  else {
    typed(p, second.split(' ')[0] ?? '', -330, -24, size, b.ink, 1.65, 16, 800, null)
    const rest = second.split(' ').slice(1).join(' ')
    const w = typed(p, rest, -430, 24, size, b.accent, 1.9, 18, 800, b.accent)
    if (w > 0 && t > 2.4) appIcon(b, 'whatsapp', -430 + w + 36, 22, 34)
  }
})

DRAW['ib-found'] = wide((p) => {
  const { g, t, b } = p
  const [first = '', second = '', claim = ''] = rows(b.second)
  const grow = expoOut(phase(t, 0, 0.55))
  const settle = expoInOut(phase(t, 0.85, 0.45))
  bead(p, 0, 0, mixed(30, 250, grow) * mixed(1, 0.46, settle), b.accent, b.panel)
  const k = overshoot(phase(t, 1.15, 0.45))
  // El final es un agujero oscuro que se lo traga.
  const dark = expoIn(phase(t, 3.15, 0.45))
  if (k > 0) {
    g.save()
    g.scale(k, k)
    card(p, -255, -60, 510, 128, 'rgba(255,255,255,0.9)', 18, 34)
    write(p, `✉  ${b.title.text}`, -228, -30, 20, b.ink, 800, 'left')
    write(p, first, -228, 4, fit(p, first, 18, 450), b.ink, 500, 'left')
    write(p, second, -228, 32, fit(p, second, 18, 450), b.ink, 500, 'left')
    g.restore()
    g.globalAlpha = phase(t, 1.7, 0.4)
    const [brand, ...rest] = claim.split(' ')
    write(p, brand ?? '', 0, 150, 50, 'rgba(60,60,66,0.75)', 800)
    write(p, rest.join(' '), 0, 196, 28, 'rgba(60,60,66,0.55)', 500)
    g.globalAlpha = 1
  }
  if (dark > 0) circle(g, 0, 0, dark * 900, '#161618')
})

DRAW['ib-draft'] = wide((p) => {
  const { g, t, b } = p
  const open = expoInOut(phase(t, 2.05, 0.5))
  const w = mixed(520, 480, open)
  const h = mixed(64, 440, open)
  const k = overshoot(phase(t, 0, 0.45))
  g.scale(k, k)
  g.save()
  // Al abrirse se ladea un instante, como una hoja.
  g.transform(1, Math.sin(open * Math.PI) * 0.06, -Math.sin(open * Math.PI) * 0.08, 1, 0, 0)
  card(p, -w / 2, -h / 2, w, h, b.panel, mixed(18, 22, open), 46)
  const size = fit(p, b.title.text, 22, 440)
  if (open < 0.5) {
    typed(p, b.title.text, -w / 2 + 26, 1, size, b.ink, 0.25, 30, 500, b.accent)
    box(g, w / 2 - 54, -20, 40, 40, 11, '#101014')
    arrowUp(p, w / 2 - 34, 0)
  } else {
    g.beginPath()
    g.rect(-w / 2, -h / 2, w, h)
    g.clip()
    write(p, b.title.text, -w / 2 + 30, -h / 2 + 40, fit(p, b.title.text, 18, 420), b.ink, 700, 'left')
    let left = (t - 2.35) * 260
    wrap(p, b.second, 18, 420, 400).forEach((value, i) => {
      write(p, value.slice(0, Math.max(0, Math.floor(left))), -w / 2 + 30, -h / 2 + 80 + i * 30, 18, left < value.length + 20 ? b.accent : '#4a4a52', 400, 'left')
      left -= value.length + 1
    })
    box(g, w / 2 - 62, h / 2 - 62, 40, 40, 11, '#101014')
    arrowUp(p, w / 2 - 42, h / 2 - 42)
  }
  g.restore()
  const select = phase(t, 1.75, 0.15) * (1 - phase(t, 2.1, 0.15))
  if (select > 0)
    for (const x of [-w / 2 - 10, w / 2 + 10]) for (const y of [-h / 2 - 10, h / 2 + 10]) box(g, x - 6, y - 6, 12, 12, 3, rgba(b.accent, select))
})

function arrowUp(p: Space, x: number, y: number): void {
  line(p.g, [[x, y + 9], [x, y - 9]], '#ffffff', 2.6)
  line(p.g, [[x - 7, y - 2], [x, y - 9], [x + 7, y - 2]], '#ffffff', 2.6)
}

DRAW['ib-count'] = wide((p) => {
  const { g, t, b } = p
  const [before = '', after = ''] = pair(b.title.text)
  const now = Math.round((b.title.graphic?.value ?? b.value) * expoOut(phase(t, 0, 1.2)))
  const number = now.toLocaleString('es-ES')
  const size = 34
  const a = measure(p, `${before} `, size)
  const n = measure(p, number, size, 800)
  const z = measure(p, ` ${after}`, size)
  const left = -(a + n + z) / 2
  g.globalAlpha = phase(t, 0, 0.25)
  write(p, before, left, 0, size, b.ink, 500, 'left')
  write(p, number, left + a, 0, size, b.accent, 800, 'left')
  write(p, after, left + a + n + measure(p, ' ', size), 0, size, b.ink, 500, 'left')
})

DRAW['ib-waitlist'] = wide((p) => {
  const { g, t, b } = p
  const size = 150
  const w = measure(p, b.title.text, size, 600)
  const x = mixed(p.left + p.W * 0.35, -w + p.left + p.W - 100, expoInOut(phase(t, 0.2, 1.9)))
  const close = expoInOut(phase(t, 2, 0.5))
  g.save()
  if (close > 0) {
    g.beginPath()
    g.arc(0, 0, mixed(900, 20, close), 0, TAU)
    g.clip()
  }
  write(p, b.title.text, x, 0, size, b.ink, 600, 'left')
  circle(g, x + w + 24, 44, 16, b.accent)
  g.restore()
})

DRAW['ib-sign'] = wide((p) => {
  const { g, t, b } = p
  const orb = 1 - phase(t, 0.2, 0.25)
  if (orb > 0) bead(p, 0, 0, 60 * orb, b.accent, b.panel)
  const open = expoInOut(phase(t, 1.2, 0.5))
  const w = measure(p, b.title.text, 40, 700)
  const x = mixed(0, -(w + 100) / 2 + 40, open)
  const k = pop(p, 0.3)
  if (k > 0) frames(p, x, 0, 92 * k, b.accent, b.panel, 7)
  if (open <= 0) return
  typed(p, b.title.text, x + 66, 2, 40, b.ink, 1.35, 11, 700, null)
})
