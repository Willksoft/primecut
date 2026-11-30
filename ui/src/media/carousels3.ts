/** Más carruseles y fichas de producto. El título va arriba; las fotos, en su orden. */
import { back, card, clamp, DRAW, hash, over, rect, rgba, smooth, TAU, type Brush } from './elements'
import { photo, photoCount, wrapIndex } from './kit'
import { expoInOut, expoOut, fitted, glyph, ground, lift, mixed, overshoot, phase, pill, rows, springy, write } from './stage'

const every = (b: Brush, usual: number) => Math.max(0.4, b.title.graphic?.interval ?? usual)
/** En qué foto va y cuánto ha avanzado hacia la siguiente. */
const turn = (b: Brush, usual: number, move = 0.6) => {
  const span = every(b, usual)
  const index = Math.floor(b.t / span)
  return { index, age: b.t - index * span, span, k: expoInOut(phase(b.t - index * span, span - move, move)) }
}
const count = (b: Brush) => Math.max(2, photoCount(b, 5))
const head = (b: Brush, y = -390) => {
  if (!b.title.text.trim()) return
  const k = expoOut(phase(b.t, 0, 0.6))
  b.g.save()
  b.g.globalAlpha *= k
  write(b, b.title.text, 0, y + (1 - k) * 40, fitted(b, b.title.text, 72, Math.min(b.frame.w * 0.9, 1200)), b.panel)
  b.g.restore()
}
const shaded = (b: Brush, i: number, x: number, y: number, w: number, h: number, r = 26) => {
  lift(b, 40)
  photo(b, i, x, y, w, h, r)
  ground(b)
}
/** Encoge en los cuadros estrechos. */
const fit = (b: Brush, design = 1500) => {
  const s = Math.min(1, (b.frame.w * 0.96) / design)
  b.g.scale(s, s)
}

// ---------- carruseles ----------

DRAW['car-slot'] = (b) => {
  head(b)
  fit(b, 1100)
  const n = count(b)
  const t = b.t % 5
  for (let col = 0; col < 3; col++) {
    // Giran como en una tragaperras y se paran una detrás de otra.
    const stop = 1.4 + col * 0.5
    const spun = t < stop ? t * 9 + col * 2 : stop * 9 + col * 2 + (1 - Math.exp(-(t - stop) * 8)) * (Math.ceil(stop * 9 + col * 2) - (stop * 9 + col * 2))
    const x = (col - 1) * 330
    b.g.save()
    b.g.beginPath()
    b.g.roundRect(x - 150, -270, 300, 540, 34)
    b.g.clip()
    for (let row = -1; row <= 2; row++) {
      const i = Math.floor(spun) + row
      const y = (row - (spun % 1)) * 380
      photo(b, wrapIndex(i + col, n), x, y, 300, 370, 24)
    }
    b.g.restore()
    b.g.lineWidth = 8
    b.g.strokeStyle = t > stop ? b.accent : rgba(b.panel, 0.4)
    b.g.beginPath()
    b.g.roundRect(x - 150, -270, 300, 540, 34)
    b.g.stroke()
  }
}

DRAW['car-zoomwall'] = (b) => {
  head(b, -430)
  fit(b, 1300)
  const n = count(b)
  const { index, age, span } = turn(b, 2.2)
  const chosen = (index * 4) % 9
  const before = ((index - 1) * 4 + 90) % 9
  const spot = (i: number): [number, number] => [((i % 3) - 1) * 300, (Math.floor(i / 3) - 1) * 210]
  const into = index ? expoInOut(phase(age, 0, 0.6)) : 1
  const zoom = expoInOut(phase(age, 0.5, 0.55)) * (1 - expoInOut(phase(age, span - 0.5, 0.45)))
  const [ax, ay] = spot(before)
  const [bx, by] = spot(chosen)
  const fx = mixed(ax, bx, into)
  const fy = mixed(ay, by, into)
  b.g.save()
  const z = 1 + zoom * 1.9
  b.g.translate(-fx * zoom * z, -fy * zoom * z + 20)
  b.g.scale(z, z)
  for (let i = 0; i < 9; i++) {
    const k = back(phase(b.t, i * 0.06, 0.5))
    if (k <= 0) continue
    const [x, y] = spot(i)
    b.g.save()
    b.g.translate(x, y)
    b.g.scale(k, k)
    b.g.globalAlpha *= i === chosen ? 1 : 1 - zoom * 0.7
    photo(b, i % n, 0, 0, 280, 190, 18)
    b.g.restore()
  }
  b.g.restore()
}

DRAW['car-feed'] = (b) => {
  head(b, -440)
  const n = count(b)
  const span = every(b, 1.6)
  const at = Math.floor(b.t / span) + expoInOut(phase(b.t % span, span - 0.6, 0.6))
  lift(b, 60)
  pill(b, 0, 40, 520, 840, '#111216', 70)
  ground(b)
  b.g.save()
  b.g.beginPath()
  b.g.roundRect(-244, -364, 488, 808, 52)
  b.g.clip()
  for (let i = Math.floor(at) - 1; i <= Math.floor(at) + 2; i++) {
    const y = (i - at) * 600 + 20
    photo(b, wrapIndex(i, n), 0, y, 488, 460, 0)
    rect(b, -244, y + 230, 488, 130, 0, b.panel)
    pill(b, -190, y + 292, 70, 70, b.accent)
    const caption = rows(b.second)[wrapIndex(i, n) % Math.max(1, rows(b.second).length)] ?? `Publicación ${wrapIndex(i, n) + 1}`
    write(b, caption, -135, y + 282, 34, b.ink, 800, 'left')
    glyph(b, 'heart', 150, y + 292, 44, b.ink, 2)
    glyph(b, 'share-2', 205, y + 292, 40, b.ink, 2)
  }
  b.g.restore()
}

DRAW['car-domino'] = (b) => {
  head(b)
  fit(b, 1500)
  const n = Math.min(count(b), 7)
  const t = b.t % (n * 0.25 + 3.4)
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * Math.min(250, 1350 / n)
    const up = springy(phase(t, i * 0.18, 1))
    const fall = expoInOut(phase(t, n * 0.25 + 2.2 + i * 0.09, 0.6))
    b.g.save()
    b.g.translate(x, 190)
    // Se levantan desde el suelo y al irse caen como fichas.
    b.g.rotate(fall * 1.45)
    b.g.scale(1, Math.max(0.001, up))
    b.g.globalAlpha *= 1 - smooth((fall - 0.7) / 0.3)
    shaded(b, i, 0, -220, Math.min(230, 1250 / n), 440, 24)
    b.g.restore()
  }
}

DRAW['car-explode'] = (b) => {
  const n = Math.min(count(b), 9)
  fit(b, 1200)
  const span = 4
  const t = b.t % span
  const out = expoInOut(phase(t, 1.2, 0.7)) * (1 - expoInOut(phase(t, 3.1, 0.8)))
  const side = Math.ceil(Math.sqrt(n))
  const lines = Math.ceil(n / side)
  for (let i = 0; i < n; i++) {
    const hx = ((i % side) - (side - 1) / 2) * (760 / side)
    const hy = (Math.floor(i / side) - (lines - 1) / 2) * (560 / lines)
    const angle = (i / n) * TAU + hash(i)
    const x = mixed(hx, Math.cos(angle) * 640, out)
    const y = mixed(hy, Math.sin(angle) * 390, out)
    b.g.save()
    b.g.translate(x, y)
    b.g.rotate(out * (hash(i + 4) - 0.5) * 1.4)
    const s = back(phase(b.t, i * 0.05, 0.5)) * (1 + out * 0.15)
    b.g.scale(s, s)
    shaded(b, i, 0, 0, 760 / side - 12, 560 / lines - 12, mixed(8, 30, out))
    b.g.restore()
  }
  b.g.globalAlpha *= out
  write(b, b.title.text, 0, 0, fitted(b, b.title.text, 110, 640), b.panel)
}

DRAW['car-dial'] = (b) => {
  head(b, -430)
  fit(b, 1300)
  const n = count(b)
  const { index, k } = turn(b, 1.5)
  const at = index + k
  for (let i = Math.floor(at) - 3; i <= Math.floor(at) + 3; i++) {
    const a = (i - at) * 0.5 - Math.PI / 2
    const near = clamp(1 - Math.abs(i - at))
    b.g.save()
    b.g.translate(Math.cos(a) * 760, 840 + Math.sin(a) * 760)
    b.g.rotate(a + Math.PI / 2)
    b.g.scale(0.8 + near * 0.45, 0.8 + near * 0.45)
    b.g.globalAlpha *= clamp(1.2 - Math.abs(i - at) * 0.35)
    shaded(b, wrapIndex(i, n), 0, 0, 300, 380, 28)
    b.g.restore()
  }
  const label = rows(b.second)[wrapIndex(Math.round(at), n)]
  if (label) write(b, label, 0, 390, 52, b.panel)
}

DRAW['car-folder'] = (b) => {
  fit(b, 1300)
  const n = Math.min(count(b), 6)
  const t = b.t % 5
  const open = expoInOut(phase(t, 0.5, 0.8)) * (1 - expoInOut(phase(t, 4.1, 0.7)))
  rect(b, -250, -50, 200, 80, 24, rgba(b.accent, 0.75))
  rect(b, -250, -10, 500, 330, 34, rgba(b.accent, 0.75))
  for (let i = 0; i < n; i++) {
    const spread = i - (n - 1) / 2
    const k = clamp(open * 1.4 - i * 0.07)
    b.g.save()
    b.g.translate(spread * 215 * k, 100 - (320 - Math.abs(spread) * 34) * overshoot(k))
    b.g.rotate(spread * 0.11 * k)
    shaded(b, i, 0, 0, 230, 290, 20)
    b.g.restore()
  }
  lift(b, 50)
  rect(b, -270, 80 + open * 20, 540, 260, 34, b.accent)
  ground(b)
  write(b, b.title.text, 0, 215, fitted(b, b.title.text, 64, 470), over(b.accent))
}

DRAW['car-magnify'] = (b) => {
  head(b)
  fit(b, 1500)
  const n = Math.min(count(b), 6)
  const w = Math.min(250, 1350 / n)
  const span = every(b, 1) * n
  const sweep = (b.t % span) / span
  const lens = -((n - 1) / 2) * w + (n - 1) * w * (0.5 - 0.5 * Math.cos(sweep * TAU))
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * w
    const near = clamp(1 - Math.abs(x - lens) / (w * 1.3))
    b.g.save()
    b.g.translate(x + (x - lens) * near * 0.25, 40)
    const s = (1 + near * 0.55) * back(phase(b.t, i * 0.08, 0.5))
    b.g.scale(s, s)
    shaded(b, i, 0, 0, w - 22, 320, 22)
    b.g.restore()
  }
}

// ---------- productos ----------

const info = (b: Brush) => rows(b.second)
const stars = (b: Brush, x: number, y: number, amount: number, size = 38) => {
  for (let i = 0; i < 5; i++) glyph(b, 'star', x + i * size * 1.15, y, size, b.accent, 2, i < amount ? b.accent : undefined)
}
const buy = (b: Brush, label: string, x: number, y: number, w = 340) => {
  const t = b.t % 3.2
  const press = 1 - 0.07 * clamp(1 - Math.abs(t - 2) / 0.12)
  b.g.save()
  b.g.translate(x, y)
  b.g.scale(press, press)
  lift(b, 36, rgba(b.accent, 0.7))
  pill(b, 0, 0, w, 96, b.accent)
  ground(b)
  write(b, label, 0, 3, 40, over(b.accent))
  b.g.restore()
}

DRAW['prod-turntable'] = (b) => {
  const [price = '$79', action = 'Comprar'] = info(b)
  fit(b, 900)
  const n = count(b)
  const spin = b.t / every(b, 1.1)
  b.g.beginPath()
  b.g.ellipse(0, 190, 330, 80, 0, 0, TAU)
  b.g.fillStyle = rgba(b.accent, 0.35)
  b.g.fill()
  // Gira sobre la peana: se estrecha de canto y vuelve con la siguiente vista.
  const phase2 = spin % 1
  const sx = Math.max(0.04, Math.abs(Math.cos(phase2 * Math.PI)))
  b.g.save()
  b.g.translate(0, -80)
  b.g.scale(sx, 1)
  shaded(b, wrapIndex(Math.floor(spin + 0.5), n), 0, 0, 440, 480, 40)
  b.g.restore()
  write(b, b.title.text, 0, 300, fitted(b, b.title.text, 62, 760), b.panel)
  write(b, price, -190, 390, 66, b.accent)
  buy(b, action, 130, 390, 320)
}

DRAW['prod-hotspots'] = (b) => {
  const points = info(b).slice(0, 4)
  const list = points.length ? points : ['Material premium', 'Batería 20 h', 'Resiste agua']
  fit(b, 1400)
  head(b, -400)
  const k = overshoot(phase(b.t, 0, 0.7))
  b.g.save()
  b.g.scale(k, k)
  shaded(b, 0, 0, 40, 560, 620, 40)
  b.g.restore()
  const spots: [number, number, number][] = [[-150, -130, -1], [160, -40, 1], [-110, 190, -1], [140, 260, 1]]
  list.forEach((name, i) => {
    const [x, y, side] = spots[i]
    const p = phase(b.t, 0.8 + i * 0.5, 0.45)
    if (p <= 0) return
    const beat = (b.t * 1.4 + i * 0.3) % 1
    b.g.beginPath()
    b.g.arc(x, y, 20 + beat * 34, 0, TAU)
    b.g.strokeStyle = rgba(b.accent, 1 - beat)
    b.g.lineWidth = 5
    b.g.stroke()
    pill(b, x, y, 30 * overshoot(p), 30 * overshoot(p), b.accent)
    const end = x + side * (300 + Math.abs(x) * -0.2) * expoOut(p)
    b.g.beginPath()
    b.g.moveTo(x, y)
    b.g.lineTo(end, y)
    b.g.strokeStyle = b.panel
    b.g.lineWidth = 4
    b.g.stroke()
    b.g.save()
    b.g.globalAlpha *= smooth(p * 2 - 1)
    const w = Math.min(380, name.length * 19 + 60)
    lift(b, 28)
    pill(b, end + (side * w) / 2, y, w, 82, b.panel, 24)
    ground(b)
    write(b, name, end + (side * w) / 2, y + 2, fitted(b, name, 34, w - 36), b.ink)
    b.g.restore()
  })
}

DRAW['prod-countdown'] = (b) => {
  const [price = '$39', old = '$69', note = 'La oferta termina en'] = info(b)
  fit(b, 1400)
  const k = expoOut(phase(b.t, 0, 0.7))
  b.g.save()
  b.g.translate(-(1 - k) * 700, 0)
  shaded(b, Math.floor(b.t / 2) % count(b), -340, 0, 520, 640, 40)
  b.g.restore()
  b.g.globalAlpha *= k
  write(b, b.title.text, 0, -220, fitted(b, b.title.text, 70, 640), b.panel, 800, 'left')
  write(b, price, 0, -100, 130, b.accent, 800, 'left')
  write(b, old, 360, -95, 56, rgba(b.panel, 0.6), 600, 'left')
  pill(b, 430, -95, 160, 7, rgba(b.panel, 0.8))
  write(b, note, 0, 40, 38, b.panel, 600, 'left')
  const left = Math.max(0, (b.value || 3600) - Math.floor(b.t))
  const parts = [Math.floor(left / 3600), Math.floor(left / 60) % 60, left % 60]
  parts.forEach((v, i) => {
    const x = 75 + i * 180
    pill(b, x, 140, 150, 130, b.panel, 26)
    write(b, String(v).padStart(2, '0'), x, 144, 74, b.ink)
  })
  buy(b, 'Aprovechar', 200, 300, 400)
}

DRAW['prod-gift'] = (b) => {
  const [price = '$25', note = '¡Es para ti!'] = info(b)
  fit(b, 900)
  const t = b.t % 5
  const open = expoInOut(phase(t, 1.2, 0.5))
  const shake = t < 1.2 ? Math.sin(t * 38) * Math.max(0, t - 0.5) * 0.09 : 0
  const rise = springy(phase(t, 1.4, 1))
  if (rise > 0) {
    b.g.save()
    b.g.translate(0, 120 - 350 * rise)
    b.g.scale(0.4 + 0.6 * rise, 0.4 + 0.6 * rise)
    shaded(b, 0, 0, 0, 400, 400, 36)
    b.g.restore()
    for (let i = 0; i < 26; i++) {
      const p = phase(t, 1.3, 1.4)
      if (p >= 1) break
      const a = -Math.PI * hash(i)
      const d = 160 + 420 * hash(i + 7)
      rect(b, Math.cos(a) * d * expoOut(p), Math.sin(a) * d * expoOut(p) + p * p * 380, 18, 10, 4, i % 2 ? b.accent : b.panel)
    }
  }
  b.g.save()
  b.g.rotate(shake)
  lift(b, 40)
  rect(b, -210, 80, 420, 270, 24, b.accent)
  ground(b)
  rect(b, -35, 80, 70, 270, 0, b.panel)
  b.g.save()
  b.g.translate(open * 330, 60 - open * 260)
  b.g.rotate(open * 0.9)
  rect(b, -240, -40, 480, 90, 22, b.accent)
  rect(b, -40, -40, 80, 90, 0, b.panel)
  b.g.restore()
  b.g.restore()
  b.g.globalAlpha *= smooth(phase(t, 2.1, 0.4))
  write(b, `${b.title.text} · ${price}`, 0, 420, fitted(b, `${b.title.text} · ${price}`, 52, 800), b.panel)
  write(b, note, 0, -420, 56, b.accent)
}

DRAW['prod-rating'] = (b) => {
  const [quote = '«Superó lo que esperaba»', who = 'Cliente verificado'] = info(b)
  fit(b, 1300)
  const k = expoOut(phase(b.t, 0, 0.7))
  b.g.translate(0, (1 - k) * 300)
  b.g.globalAlpha *= k
  card(b, 1180, 520, 52)
  shaded(b, 0, -350, 0, 420, 460, 34)
  write(b, b.title.text, -90, -170, fitted(b, b.title.text, 56, 640), b.ink, 800, 'left')
  const rating = Math.max(1, Math.min(5, b.value || 5))
  for (let i = 0; i < 5; i++) {
    const p = overshoot(phase(b.t, 0.5 + i * 0.12, 0.4))
    if (p > 0) glyph(b, 'star', -60 + i * 78, -70, 62 * p, b.accent, 2, i < rating ? b.accent : undefined)
  }
  const typed = quote.slice(0, Math.round(phase(b.t, 1.1, 1.4) * quote.length))
  write(b, typed, -90, 40, fitted(b, quote, 44, 640), b.ink, 600, 'left')
  write(b, who, -90, 150, 34, rgba(b.ink, 0.55), 600, 'left')
}

DRAW['prod-lookbook'] = (b) => {
  const names = info(b)
  fit(b, 1500)
  const n = count(b)
  const { index, age } = turn(b, 2)
  const k = expoOut(phase(age, 0, 0.7))
  shaded(b, wrapIndex(index, n), -260 + (1 - k) * -120, 0, 760, 820, 30)
  shaded(b, wrapIndex(index + 1, n), 390, -170 + (1 - k) * 160, 420, 480, 30)
  b.g.globalAlpha *= k
  const [name = b.title.text, price = ''] = (names[wrapIndex(index, n) % Math.max(1, names.length)] ?? '').split('|')
  write(b, name || b.title.text, 180, 180, fitted(b, name || b.title.text, 66, 520), b.panel, 800, 'left')
  if (price) write(b, price, 180, 265, 58, b.accent, 800, 'left')
  write(b, `${String(wrapIndex(index, n) + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}`, 180, 350, 34, rgba(b.panel, 0.6), 700, 'left')
}

DRAW['prod-banner'] = (b) => {
  const [price = '-40%', action = 'Ver ofertas'] = info(b)
  fit(b, 1500)
  const k = expoOut(phase(b.t, 0, 0.8))
  b.g.save()
  b.g.translate(0, (1 - k) * -260)
  b.g.globalAlpha *= k
  lift(b, 60)
  pill(b, 0, 0, 1420, 480, b.accent, 56)
  ground(b)
  write(b, b.title.text, -640, -110, fitted(b, b.title.text, 74, 720), over(b.accent), 800, 'left')
  write(b, price, -640, 30, 160, over(b.accent), 800, 'left')
  pill(b, -480, 160, 320, 90, over(b.accent))
  write(b, action, -480, 163, 36, b.accent)
  const n = count(b)
  for (let i = Math.min(2, n - 1); i >= 0; i--) {
    const float = Math.sin(b.t * 1.6 + i * 2) * 16
    b.g.save()
    b.g.translate(250 + i * 190, float - 20 + i * 26)
    b.g.rotate((i - 1) * 0.12)
    const p = overshoot(phase(b.t, 0.3 + i * 0.14, 0.6))
    b.g.scale(p, p)
    shaded(b, i, 0, 0, 270, 340, 30)
    b.g.restore()
  }
  b.g.restore()
}

DRAW['prod-slider'] = (b) => {
  const [before = 'Antes', after = 'Después'] = info(b)
  fit(b, 1300)
  head(b, -430)
  const x = Math.sin(b.t * 1.3) * 420
  shaded(b, 0, 0, 30, 1100, 720, 40)
  b.g.save()
  b.g.beginPath()
  b.g.rect(x, -360, 560 - x, 780)
  b.g.clip()
  photo(b, 1, 0, 30, 1100, 720, 40)
  b.g.restore()
  rect(b, x - 4, -330, 8, 720, 4, b.panel)
  pill(b, x, 30, 96, 96, b.panel)
  glyph(b, 'chevrons-left-right', x, 30, 56, b.ink, 2.4)
  pill(b, -420, 320, 220, 74, rgba('#000000', 0.55))
  write(b, before, -420, 322, 34, '#ffffff')
  pill(b, 420, 320, 220, 74, b.accent)
  write(b, after, 420, 322, 34, over(b.accent))
  stars(b, -92, 440, Math.max(1, Math.min(5, b.value || 5)))
}
