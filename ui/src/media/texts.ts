/**
 * Textos dinámicos: cada línea escrita es un paso. Uno entra y otro sale, empujan,
 * rebotan, hacen zoom o la cámara los persigue. Se repiten mientras la capa dura.
 */
import { back, clamp, DRAW, hash, over, rgba, smooth, TAU, type Brush } from './elements'
import { blur, expoIn, expoInOut, expoOut, fitted, font, layout, lift, mixed, overshoot, phase, pill, room, rows, springy, step, wide, write } from './stage'

const lines = (b: Brush) => {
  const list = rows(b.title.text)
  return list.length ? list : ['Texto']
}
const words = (b: Brush) => b.title.text.trim().split(/\s+/).filter(Boolean)
/** El último renglón se queda; los de antes salen al llegar su relevo. */
const leaving = (age: number, every: number, span = 0.34) => phase(age, every - span, span)

DRAW['tx-wordrise'] = (b) => {
  const all = lines(b)
  const { index, age, every } = step(b, all.length, 2.2)
  const size = 120
  const placed = layout(b, all[index], size, room(b))
  const out = all.length > 1 ? leaving(age, every) : 0
  for (const p of placed) {
    const k = expoOut(phase(age, p.i * 0.11, 0.65))
    if (k <= 0) continue
    b.g.save()
    b.g.globalAlpha *= clamp(k * 1.4) * (1 - out)
    blur(b, (1 - k) * 22 + out * 18)
    // Cada palabra llega desde abajo y a su altura, y se alinea al final.
    write(b, p.word, p.x, p.y + (1 - k) * 90 + (p.i % 2 ? 14 : -4) * (1 - phase(age, 0.4, 0.9)) - out * 60, size, p.i === placed.length - 1 ? b.accent : b.panel)
    b.g.restore()
  }
}

function push(b: Brush, sideways: boolean): void {
  const all = lines(b)
  const { index, age, every } = step(b, all.length, 1.5)
  const max = room(b)
  const size = (value: string) => fitted(b, value, 150, max)
  const move = expoInOut(phase(age, 0, Math.min(0.7, every * 0.6)))
  const before = all[(index - 1 + all.length) % all.length]
  const first = b.t < every
  b.g.save()
  b.g.beginPath()
  b.g.rect(-max / 2 - 40, -115, max + 80, 230)
  b.g.clip()
  const place = (value: string, at: number, color: string) => {
    const x = sideways ? at * (max + 80) : 0
    const y = sideways ? 0 : at * 230
    blur(b, Math.sin(move * Math.PI) * 9)
    write(b, value, x, y, size(value), color)
  }
  if (!first && all.length > 1) place(before, -move, index % 2 ? b.panel : b.accent)
  place(all[index], 1 - move, index % 2 ? b.accent : b.panel)
  b.g.restore()
}
DRAW['tx-pushup'] = (b) => push(b, false)
DRAW['tx-pushside'] = (b) => push(b, true)

DRAW['tx-rotator'] = (b) => {
  const [lead = 'Crea', ...rest] = lines(b)
  const options = rest.length ? rest : ['videos', 'anuncios', 'historias']
  const { index, age } = step(b, options.length, 1.4)
  const size = fitted(b, `${lead} ${options.reduce((a, c) => (c.length > a.length ? c : a))}`, 130, room(b) - 120)
  const gap = size * 0.3
  const move = expoInOut(phase(age, 0, 0.55))
  const now = wide(b, options[index], size)
  const before = wide(b, options[(index - 1 + options.length) % options.length], size)
  // La caja cambia de ancho a la vez que cambia la palabra.
  const box = mixed(b.t < age + 0.01 ? now : before, now, move) + size * 0.55
  const head = wide(b, lead, size)
  const total = head + gap + box
  write(b, lead, -total / 2 + head / 2, 0, size, b.panel)
  const cx = total / 2 - box / 2
  lift(b, 30)
  pill(b, cx, 0, box, size * 1.34, b.accent, size * 0.34)
  b.g.save()
  b.g.shadowColor = 'transparent'
  b.g.beginPath()
  b.g.rect(cx - box / 2, -size * 0.66, box, size * 1.32)
  b.g.clip()
  if (b.t >= age + 0.01) write(b, options[(index - 1 + options.length) % options.length], cx, -move * size * 1.4, size, over(b.accent))
  write(b, options[index], cx, (1 - move) * size * 1.4, size, over(b.accent))
  b.g.restore()
}

DRAW['tx-through'] = (b) => {
  const all = lines(b)
  const { index, age, every } = step(b, all.length, 1.3)
  const value = all[index]
  const size = fitted(b, value, 190, room(b) - 100)
  const into = expoOut(phase(age, 0, 0.6))
  const away = expoIn(phase(age, every - 0.45, 0.45))
  const scale = mixed(0.12, 1, into) * (1 + 0.04 * age) * (1 + 11 * away)
  b.g.save()
  b.g.globalAlpha *= clamp(into * 2) * (1 - smooth((away - 0.5) / 0.5))
  blur(b, (1 - into) * 18 + away * 16)
  b.g.scale(scale, scale)
  write(b, value, 0, 0, size, index % 2 ? b.accent : b.panel)
  b.g.restore()
}

DRAW['tx-pan'] = (b) => {
  const all = words(b)
  if (!all.length) return
  const every = Math.max(0.25, b.title.graphic?.interval ?? 0.55)
  const size = 170
  const gap = size * 0.3
  let x = 0
  const placed = all.map((word) => {
    const w = wide(b, word, size)
    const at = { word, x: x + w / 2, w }
    x += w + gap
    return at
  })
  const total = every * all.length + 1.4
  const t = b.t % total
  const index = Math.min(all.length - 1, Math.floor(t / every))
  const move = expoOut(phase(t, index * every, every * 0.9))
  const from = placed[Math.max(0, index - 1)].x
  const camera = mixed(from, placed[index].x, move)
  const speed = (1 - move) * Math.abs(placed[index].x - from)
  placed.forEach((p, i) => {
    const k = expoOut(phase(t, i * every, 0.45))
    if (k <= 0) return
    b.g.save()
    b.g.globalAlpha *= k * (1 - phase(t, total - 0.35, 0.35))
    blur(b, Math.min(16, speed * 0.035) + (1 - k) * 16)
    write(b, p.word, p.x - camera, (1 - k) * 80, size, i === index ? b.panel : rgba(b.panel, 0.55))
    b.g.restore()
  })
}

DRAW['tx-typedelete'] = (b) => {
  const all = lines(b)
  const speed = 0.06
  const spans = all.map((l) => l.length * speed + 1.1 + l.length * 0.03 + 0.2)
  const total = spans.reduce((a, c) => a + c, 0)
  let t = b.t % total
  let i = 0
  while (t > spans[i]) t -= spans[i++]
  const value = all[i]
  const typing = Math.min(value.length, Math.floor(t / speed))
  const erasing = Math.max(0, Math.floor((t - value.length * speed - 1.1) / 0.03))
  const shown = value.slice(0, Math.max(0, typing - erasing))
  const size = fitted(b, value, 100, room(b) - 90)
  const w = wide(b, shown, size)
  write(b, shown, -w / 2 - 14, 0, size, b.panel, 800, 'left')
  // El cursor de bloque parpadea cuando no se escribe.
  const busy = typing < value.length || erasing > 0
  if (busy || Math.floor(b.t * 2.4) % 2 === 0) {
    lift(b, 34, rgba(b.accent, 0.9))
    pill(b, w / 2 + 16, 0, size * 0.22, size * 0.98, b.accent, 6)
  }
}

DRAW['tx-scramble'] = (b) => {
  const all = lines(b)
  const { index, age } = step(b, all.length, 2.4)
  const value = all[index]
  const letters = Array.from(value)
  const size = fitted(b, value, 120, room(b))
  const glyphs = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&?<>/'
  let x = -wide(b, value, size) / 2
  letters.forEach((letter, i) => {
    const w = wide(b, letter, size)
    const done = age > 0.25 + (i / letters.length) * 0.9 + hash(i) * 0.2
    const flick = glyphs[Math.floor(hash(i + Math.floor(b.t * 18)) * glyphs.length)]
    write(b, letter === ' ' || done ? letter : flick, x + w / 2, 0, size, done ? b.panel : b.accent)
    x += w
  })
}

DRAW['tx-sweep'] = (b) => {
  const all = lines(b)
  const { index, age, every } = step(b, all.length, 2.4)
  const value = all[index]
  const size = fitted(b, value, 120, room(b))
  const w = wide(b, value, size)
  const p = expoInOut(phase(age, 0.1, Math.min(1.5, every * 0.7)))
  b.g.save()
  b.g.globalAlpha *= 1 - leaving(age, every, 0.25)
  write(b, value, 0, 0, size, rgba(b.panel, 0.18))
  b.g.beginPath()
  b.g.rect(-w / 2, -size, w * p, size * 2)
  b.g.clip()
  write(b, value, 0, 0, size, b.panel)
  b.g.restore()
  if (p > 0 && p < 1) {
    lift(b, 30, b.accent)
    pill(b, -w / 2 + w * p, 0, 10, size * 1.1, b.accent)
  }
}

DRAW['tx-stackbounce'] = (b) => {
  const all = lines(b).slice(0, 5)
  const every = 0.28
  const total = all.length * every + 2.2
  const t = b.t % total
  const size = Math.min(160, 700 / all.length)
  all.forEach((value, i) => {
    const k = springy(phase(t, i * every, 1.1))
    if (t < i * every) return
    const out = expoIn(phase(t, total - 0.5 + i * 0.05, 0.35))
    const used = fitted(b, value, size, room(b))
    b.g.save()
    b.g.globalAlpha *= 1 - out
    b.g.translate(out * 500, (i - (all.length - 1) / 2) * size * 1.1 - (1 - k) * 420)
    // Al llegar se aplasta un poco.
    const squash = 1 + Math.max(0, 0.18 - Math.abs(t - i * every - 0.22)) * 0.9
    b.g.scale(squash, 1 / squash)
    write(b, value, 0, 0, used, i % 2 ? b.accent : b.panel)
    b.g.restore()
  })
}

DRAW['tx-split'] = (b) => {
  const all = lines(b)
  const { index, age, every } = step(b, all.length, 1.8)
  const value = all[index]
  const size = fitted(b, value, 190, room(b))
  const k = expoOut(phase(age, 0, 0.6))
  const out = expoIn(phase(age, every - 0.35, 0.35))
  for (const half of [-1, 1]) {
    b.g.save()
    b.g.translate(half * ((1 - k) * 700 - out * 700), 0)
    b.g.beginPath()
    b.g.rect(-b.frame.w, half < 0 ? -size : 0, b.frame.w * 2, size)
    b.g.clip()
    write(b, value, 0, 0, size, index % 2 ? b.accent : b.panel)
    b.g.restore()
  }
}

DRAW['tx-linereveal'] = (b) => {
  const all = lines(b)
  const { index, age, every } = step(b, all.length, 2)
  const value = all[index]
  const size = fitted(b, value, 140, room(b))
  const w = wide(b, value, size)
  const out = expoIn(phase(age, every - 0.4, 0.4))
  const draw = expoOut(phase(age, 0, 0.35)) * (1 - out)
  const open = expoInOut(phase(age, 0.2, 0.55)) * (1 - out)
  pill(b, 0, size * 0.66, (w + 60) * draw, 10, b.accent)
  b.g.save()
  b.g.beginPath()
  b.g.rect(-w, size * 0.6 - size * 1.5, w * 2, size * 1.5)
  b.g.clip()
  write(b, value, 0, (1 - open) * size * 1.2, size, b.panel)
  b.g.restore()
}

DRAW['tx-outlinefill'] = (b) => {
  const all = lines(b)
  const { index, age, every } = step(b, all.length, 2)
  const value = all[index].toUpperCase()
  const size = fitted(b, value, 200, room(b))
  const w = wide(b, value, size)
  font(b, size)
  b.g.textAlign = 'center'
  b.g.textBaseline = 'middle'
  const s = 1.12 - 0.12 * expoOut(phase(age, 0, 0.7))
  b.g.save()
  b.g.globalAlpha *= 1 - leaving(age, every, 0.25)
  b.g.scale(s, s)
  b.g.lineWidth = 4
  b.g.strokeStyle = b.panel
  b.g.setLineDash([size * 6])
  b.g.lineDashOffset = size * 6 * (1 - phase(age, 0, 0.8))
  b.g.strokeText(value, 0, 0)
  const fill = expoInOut(phase(age, 0.65, 0.7))
  b.g.beginPath()
  b.g.rect(-w / 2 - 10, size * 0.6 - size * 1.2 * fill, w + 20, size * 1.2 * fill)
  b.g.clip()
  b.g.fillStyle = b.accent
  b.g.fillText(value, 0, 0)
  b.g.restore()
}

/** Letra a letra: cada una con su desplazamiento. */
function letters(b: Brush, value: string, size: number, move: (i: number, n: number) => { x?: number; y?: number; s?: number; sy?: number; angle?: number; alpha?: number; color?: string }): void {
  const list = Array.from(value)
  let x = -wide(b, value, size) / 2
  list.forEach((letter, i) => {
    const w = wide(b, letter, size)
    const m = move(i, list.length)
    b.g.save()
    b.g.translate(x + w / 2 + (m.x ?? 0), m.y ?? 0)
    if (m.angle) b.g.rotate(m.angle)
    const s = m.s ?? 1
    b.g.scale(Math.max(0.001, s), Math.max(0.001, s * (m.sy ?? 1)))
    b.g.globalAlpha *= clamp(m.alpha ?? 1)
    write(b, letter, 0, 0, size, m.color ?? b.panel)
    b.g.restore()
    x += w
  })
}

DRAW['tx-elastic'] = (b) => {
  const all = lines(b)
  const { index, age, every } = step(b, all.length, 2)
  const value = all[index]
  const size = fitted(b, value, 170, room(b))
  const out = leaving(age, every, 0.3)
  letters(b, value, size, (i) => {
    const k = springy(phase(age, i * 0.045, 0.9))
    return { s: k * (1 - expoIn(out)), y: (1 - k) * 60, color: i % 3 === 1 ? b.accent : b.panel }
  })
}

DRAW['tx-wave'] = (b) => {
  const value = lines(b)[0]
  const size = fitted(b, value, 160, room(b))
  letters(b, value, size, (i) => ({
    y: Math.sin(b.t * 5 - i * 0.55) * 28,
    angle: Math.cos(b.t * 5 - i * 0.55) * 0.08,
    s: back(phase(b.t, i * 0.04, 0.5)),
    color: Math.sin(b.t * 5 - i * 0.55) > 0.55 ? b.accent : b.panel,
  }))
}

DRAW['tx-flip'] = (b) => {
  const all = lines(b)
  const { index, age, every } = step(b, all.length, 1.5)
  const value = all[index]
  const size = fitted(b, value, 170, room(b))
  letters(b, value, size, (i) => {
    const into = overshoot(phase(age, i * 0.035, 0.45))
    const out = expoIn(phase(age, every - 0.3 + i * 0.01, 0.24))
    return { sy: Math.max(0.001, into * (1 - out)), y: out * -50 + (1 - into) * 50, color: index % 2 ? b.accent : b.panel }
  })
}

DRAW['tx-marquee'] = (b) => {
  const all = lines(b)
  const count = 4
  const size = 170
  const half = b.frame.w / 2 + 600
  b.g.save()
  b.g.rotate(-0.07)
  for (let row = 0; row < count; row++) {
    const value = `${all[row % all.length].toUpperCase()}  •  `
    const w = wide(b, value, size)
    const dir = row % 2 ? 1 : -1
    const shift = ((b.t * 220 * dir) % w) - w
    const y = (row - (count - 1) / 2) * size * 1.12
    const k = expoOut(phase(b.t, row * 0.1, 0.8))
    for (let x = -half + shift; x < half; x += w) {
      font(b, size)
      b.g.textAlign = 'left'
      b.g.textBaseline = 'middle'
      if (row % 2) {
        b.g.lineWidth = 3
        b.g.strokeStyle = b.panel
        b.g.strokeText(value, x + (1 - k) * dir * 900, y)
      } else {
        b.g.fillStyle = row ? b.panel : b.accent
        b.g.fillText(value, x + (1 - k) * dir * 900, y)
      }
    }
  }
  b.g.restore()
}

/** Entra y sale con ritmos distintos: la gracia está en el contraste. */
function sling(b: Brush, into: (p: number) => number, out: (p: number) => number, enter: number, exit: number): void {
  const all = lines(b)
  const { index, age, every } = step(b, all.length, 1.8)
  const value = all[index]
  const size = fitted(b, value, 160, room(b))
  const a = into(phase(age, 0, enter))
  const z = out(phase(age, every - exit, exit))
  const reach = b.frame.w * 0.75
  const x = (1 - a) * reach - z * reach
  const speed = Math.abs(into(phase(age + 0.03, 0, enter)) - a) + Math.abs(out(phase(age + 0.03, every - exit, exit)) - z)
  b.g.save()
  b.g.translate(x, 0)
  b.g.transform(1, 0, -Math.min(0.35, speed * 1.4), 1, 0, 0)
  blur(b, Math.min(22, speed * 90))
  write(b, value, 0, 0, size, index % 2 ? b.accent : b.panel)
  b.g.restore()
}
DRAW['tx-fastslow'] = (b) => sling(b, expoOut, expoIn, 0.9, 0.75)
DRAW['tx-slowfast'] = (b) => sling(b, (p) => p * p * p, expoIn, 0.85, 0.3)

DRAW['tx-grow'] = (b) => {
  const all = lines(b)
  const { index, age, every } = step(b, all.length, 1.6)
  const value = all[index]
  const size = fitted(b, value, 140, room(b))
  const full = (b.frame.w * 1.05) / Math.max(1, wide(b, value, size))
  const k = expoInOut(phase(age, 0.45, 0.6)) * (1 - expoInOut(phase(age, every - 0.4, 0.4)))
  const s = back(phase(age, 0, 0.4)) * mixed(1, full, k)
  b.g.save()
  b.g.scale(Math.max(0.01, s), Math.max(0.01, s))
  write(b, value, 0, 0, size, k > 0.5 ? b.accent : b.panel)
  b.g.restore()
}

DRAW['tx-circled'] = (b) => {
  const [value = 'Esto es', key = 'importante'] = lines(b)
  const size = fitted(b, value, 100, room(b))
  const big = fitted(b, key, 170, room(b) - 160)
  const k = expoOut(phase(b.t, 0, 0.6))
  b.g.save()
  b.g.globalAlpha *= k
  write(b, value, 0, -big * 0.72 + (1 - k) * 50, size, b.panel)
  b.g.restore()
  const s = back(phase(b.t, 0.35, 0.5))
  b.g.save()
  b.g.translate(0, big * 0.34)
  b.g.scale(s, s)
  write(b, key, 0, 0, big, b.panel)
  b.g.restore()
  const draw = smooth((b.t - 0.8) / 0.7)
  if (draw <= 0) return
  const rx = wide(b, key, big) / 2 + 70
  b.g.beginPath()
  b.g.ellipse(0, big * 0.34, rx, big * 0.78, -0.035, -2.6, -2.6 + (TAU + 0.5) * draw)
  b.g.strokeStyle = b.accent
  b.g.lineWidth = 12
  b.g.lineCap = 'round'
  b.g.stroke()
}

DRAW['tx-underline'] = (b) => {
  const value = lines(b)[0]
  const size = 120
  const placed = layout(b, value, size, room(b))
  for (const p of placed) {
    const k = expoOut(phase(b.t, p.i * 0.14, 0.5))
    if (k <= 0) continue
    b.g.save()
    b.g.globalAlpha *= k
    write(b, p.word, p.x, p.y + (1 - k) * 40, size, b.panel)
    b.g.restore()
    const mark = expoInOut(phase(b.t, 0.35 + p.i * 0.22, 0.4))
    if (mark > 0) {
      b.g.beginPath()
      b.g.moveTo(p.x - p.w / 2, p.y + size * 0.55)
      b.g.quadraticCurveTo(p.x, p.y + size * 0.68, p.x - p.w / 2 + p.w * mark, p.y + size * 0.52)
      b.g.strokeStyle = b.accent
      b.g.lineWidth = 11
      b.g.lineCap = 'round'
      b.g.stroke()
    }
  }
}

DRAW['tx-strike'] = (b) => {
  const [wrong = 'Editar durante horas', right = 'Listo en minutos'] = lines(b)
  const t = b.t % 4.2
  const a = fitted(b, wrong, 110, room(b))
  const z = fitted(b, right, 150, room(b))
  const move = expoInOut(phase(t, 1.5, 0.55))
  b.g.save()
  b.g.globalAlpha *= expoOut(phase(t, 0, 0.4)) * (1 - 0.6 * move)
  b.g.translate(0, -move * 130)
  write(b, wrong, 0, 0, a, b.panel)
  const cut = expoInOut(phase(t, 0.9, 0.45))
  const w = wide(b, wrong, a)
  pill(b, -w / 2 + (w * cut) / 2, 0, w * cut, 12, b.accent)
  b.g.restore()
  const k = springy(phase(t, 1.75, 0.9))
  if (t > 1.75) {
    b.g.save()
    b.g.translate(0, 60)
    b.g.scale(k, k)
    write(b, right, 0, 0, z, b.accent)
    b.g.restore()
  }
}

DRAW['tx-karaoke'] = (b) => {
  const all = words(b)
  if (!all.length) return
  const every = Math.max(0.2, b.title.graphic?.interval ?? 0.42)
  const size = 110
  const placed = layout(b, b.title.text, size, room(b))
  const index = Math.floor(b.t / every) % placed.length
  const k = expoOut(phase(b.t % every, 0, 0.2))
  const now = placed[index]
  const before = placed[Math.max(0, index - 1)]
  const same = before.y === now.y
  // La caja viaja de una palabra a la siguiente cambiando de ancho.
  pill(b, same ? mixed(before.x, now.x, k) : now.x, now.y, mixed(same ? before.w : now.w, now.w, k) + 44, size * 1.2, b.accent, 24)
  for (const p of placed) {
    const grow = p.i === index ? 1 + 0.1 * Math.sin(k * Math.PI) : 1
    b.g.save()
    b.g.translate(p.x, p.y)
    b.g.scale(grow, grow)
    write(b, p.word, 0, 0, size, p.i === index ? over(b.accent) : b.panel)
    b.g.restore()
  }
}

DRAW['tx-focus'] = (b) => {
  const all = lines(b)
  const { index, age, every } = step(b, all.length, 1.8)
  const value = all[index]
  const size = fitted(b, value, 160, room(b))
  const into = expoOut(phase(age, 0, 0.7))
  const out = expoIn(phase(age, every - 0.4, 0.4))
  b.g.save()
  b.g.globalAlpha *= clamp(into * 1.6) * (1 - out)
  blur(b, (1 - into) * 40 + out * 40)
  const s = mixed(1.35, 1, into) + out * 0.25 + age * 0.02
  b.g.scale(s, s)
  write(b, value, 0, 0, size, b.panel)
  b.g.restore()
}

DRAW['tx-bigsmall'] = (b) => {
  const all = lines(b)
  const { index, age } = step(b, all.length, 0.9)
  const value = all[index]
  const big = index % 2 === 0
  const size = fitted(b, big ? value.toUpperCase() : value, big ? 260 : 90, room(b))
  const k = expoOut(phase(age, 0, 0.3))
  const s = big ? mixed(1.7, 1, k) : mixed(0.7, 1, k)
  b.g.save()
  if (big) b.g.translate(Math.sin(age * 80) * Math.max(0, 0.25 - age) * 60, 0)
  b.g.scale(s, s)
  b.g.globalAlpha *= clamp(k * 2)
  write(b, big ? value.toUpperCase() : value, 0, 0, size, big ? b.accent : b.panel)
  b.g.restore()
}

DRAW['tx-spin'] = (b) => {
  const all = lines(b)
  const { index, age, every } = step(b, all.length, 1.7)
  const value = all[index]
  const size = fitted(b, value, 160, room(b))
  const into = expoOut(phase(age, 0, 0.7))
  const out = expoIn(phase(age, every - 0.4, 0.4))
  b.g.save()
  b.g.globalAlpha *= clamp(into * 1.5) * (1 - out)
  b.g.rotate((1 - into) * -1.9 + out * 1.9)
  const s = into * (1 - out * 0.8)
  b.g.scale(Math.max(0.01, s), Math.max(0.01, s))
  write(b, value, 0, 0, size, index % 2 ? b.accent : b.panel)
  b.g.restore()
}

DRAW['tx-number'] = (b) => {
  const [label = 'videos creados'] = lines(b)
  const goal = b.value || 12500
  const k = expoOut(phase(b.t, 0.1, 1.8))
  const shown = Math.round(goal * k).toLocaleString('es-ES')
  const size = fitted(b, `${Math.round(goal).toLocaleString('es-ES')}+`, 260, room(b))
  const s = 1 + 0.08 * Math.max(0, Math.sin(phase(b.t, 1.7, 0.5) * Math.PI))
  b.g.save()
  b.g.translate(0, -50)
  b.g.scale(s, s)
  write(b, k >= 1 ? `${shown}+` : shown, 0, 0, size, b.accent)
  b.g.restore()
  b.g.globalAlpha *= expoOut(phase(b.t, 0.6, 0.6))
  write(b, label, 0, size * 0.52, 74, b.panel, 700)
}
