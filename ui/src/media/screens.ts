/**
 * Escenas completas de un anuncio de aplicación, como las de los videos de motion
 * graphics: arrastrar el producto y pedir, generar, elegir una opción, fotos en órbita,
 * lista que se escribe, cierre. Pensadas para encadenarse sobre un fondo.
 */
import { back, clamp, DRAW, hash, over, rgba, smooth, TAU, type Brush } from './elements'
import { photo, markGlass } from './kit'
import { burst, curve, expoIn, expoInOut, expoOut, fitted, glyph, ground, lift, mixed, overshoot, phase, pill, pointer, rows, springy, travel, wide, write } from './stage'

/** Las medidas de la escena: se encoge para caber en cuadros estrechos y se centra. */
function fit(b: Brush, design = 1500): number {
  const s = Math.min(1, (b.frame.w * 0.96) / design)
  b.g.scale(s, s)
  return s
}
const lines = (b: Brush, usual: string[]) => {
  const list = rows(b.title.text)
  return usual.map((fallback, i) => list[i] ?? fallback)
}
const typed = (value: string, p: number) => value.slice(0, Math.round(clamp(p) * value.length))

/** La cámara: se acerca a un punto. */
function camera(b: Brush, k: number, x: number, y: number, zoom: number): void {
  const z = mixed(1, zoom, k)
  b.g.translate(-x * k * z, -y * k * z)
  b.g.scale(z, z)
}

/** Un cursor de bloque con resplandor. */
function caret(b: Brush, x: number, y: number, h: number): void {
  if (Math.floor(b.t * 2.6) % 2) return
  lift(b, 30, rgba(b.accent, 0.95))
  pill(b, x, y, h * 0.2, h, b.accent, 5)
  ground(b)
}

DRAW['sc-chat'] = (b) => {
  const [head, prompt] = lines(b, ['HOLA, ¿QUÉ CREAMOS HOY?', 'Haz un anuncio corto y dinámico para mi producto'])
  fit(b, 1300)
  const t = b.t
  const send: [number, number] = [470, 150]
  // La cámara entra hacia el botón antes del clic y vuelve a abrirse.
  camera(b, expoInOut(phase(t, 3.2, 0.7)) * (1 - expoInOut(phase(t, 5.4, 0.6))), send[0] * 0.8, send[1] * 0.8, 1.9)

  const pop = (delay: number) => expoOut(phase(t, delay, 0.55))
  b.g.save()
  b.g.globalAlpha *= pop(0)
  const hw = wide(b, head, 40)
  pill(b, -hw / 2 - 46, -230 + (1 - pop(0)) * 40, 56, 56, b.accent, 14)
  glyph(b, 'sparkles', -hw / 2 - 46, -230 + (1 - pop(0)) * 40, 36, over(b.accent), 2.4)
  write(b, head, -hw / 2, -228, 40, '#ffffff', 800, 'left')
  const shine = expoInOut(phase(t, 0.2, 1.2))
  b.g.beginPath()
  b.g.rect(-hw / 2, -270, hw * shine, 80)
  b.g.clip()
  write(b, head, -hw / 2, -228, 40, b.accent, 800, 'left')
  b.g.restore()

  const chips = [190, 330]
  let x = -510
  chips.forEach((w, i) => {
    const k = overshoot(phase(t, 0.2 + i * 0.1, 0.5))
    pill(b, x + w / 2, -135, w * k, 56 * Math.min(1, k), 'rgba(110,125,140,0.55)', 16)
    if (k > 0.9) write(b, ['Anuncio', 'Para mis productos'][i], x + w / 2, -133, 28, '#ffffff', 600)
    x += w + 18
  })

  const box = pop(0.1)
  b.g.save()
  b.g.translate(0, (1 - box) * 120)
  b.g.globalAlpha *= box
  lift(b, 60)
  pill(b, 0, 55, 1040, 290, '#27343a', 44)
  ground(b)
  glyph(b, 'plus', -470, 150, 40, 'rgba(255,255,255,0.8)', 2.2)

  // El producto llega arrastrado con la mano.
  const drop = 1.5
  const move = expoInOut(phase(t, 0.5, drop - 0.5))
  const [px, py] = curve([-760, 460], [-700, -60], [-480, 160], [-420, 20], move)
  const landed = phase(t, drop, 0.35)
  burst(b, 'cuadros', -420, 20, phase(t, drop, 0.9), 0.75)
  if (t > 0.5) {
    const s = (t < drop ? 1.14 : 1 + 0.14 * (1 - expoOut(landed))) * 130
    lift(b, t < drop ? 50 : 12)
    b.g.save()
    b.g.translate(px, py)
    b.g.rotate(t < drop ? -0.16 * Math.sin(move * Math.PI) : 0)
    photo(b, 0, 0, 0, s, s * 1.12, 22)
    b.g.restore()
    ground(b)
  }
  const text = typed(prompt, phase(t, 1.75, 1.6))
  const size = fitted(b, prompt, 42, 760, 500)
  write(b, text, -310, 22, size, '#ffffff', 500, 'left')
  if (t > 1.7 && t < 3.4) pill(b, -306 + wide(b, text, size, 500), 22, 4, size * 1.1, b.accent, 2)

  const ready = overshoot(phase(t, 3.35, 0.4))
  const pressed = clamp(1 - Math.abs(t - 4.35) / 0.1)
  burst(b, 'anillos', ...send, phase(t, 4.35, 1.1), 0.9)
  if (ready > 0) {
    lift(b, 30, rgba(b.accent, 0.8))
    pill(b, ...send, 92 * ready * (1 - 0.14 * pressed), 92 * ready * (1 - 0.14 * pressed), b.accent)
    ground(b)
    glyph(b, 'arrow-up', ...send, 50 * ready, over(b.accent), 2.8)
  }
  b.g.restore()

  if (t < drop + 0.5) pointer(b, t < drop ? 'puno' : 'abierta', ...(t < drop ? ([px + 46, py + 40] as [number, number]) : travel([-374, 60], [-250, 330], phase(t, drop, 0.5))), 1.9)
  if (t > 3.5) {
    const [x2, y2] = travel([760, 470], [send[0] + 8, send[1] + 10], phase(t, 3.55, 0.75))
    pointer(b, 'flecha', x2, y2, 1.7, pressed)
  }
}

DRAW['sc-generate'] = (b) => {
  const [prompt, button, head] = lines(b, ['Crea un anuncio para mi producto', 'Generar', '¿Necesitas un presentador?'])
  fit(b, 1300)
  const t = b.t
  // Primero la pregunta; después la caja donde se escribe.
  if (t < 2.1) {
    const text = typed(head, phase(t, 0.15, 1.2))
    const size = fitted(b, head, 80, 1200)
    const w = wide(b, text, size)
    const leave = expoIn(phase(t, 1.75, 0.35))
    b.g.save()
    b.g.globalAlpha *= 1 - leave
    b.g.scale(1 + leave * 1.5, 1 + leave * 1.5)
    write(b, text, -w / 2 - 12, 0, size, b.panel, 800, 'left')
    caret(b, w / 2 + 10, 0, size)
    b.g.restore()
    return
  }
  const u = t - 2.1
  const enter = expoOut(phase(u, 0, 0.6))
  camera(b, expoInOut(phase(u, 1.7, 0.7)), 330, 40, 1.35)
  b.g.translate(0, (1 - enter) * 160)
  b.g.globalAlpha *= enter
  ;[220, 220].forEach((w, i) => {
    const k = overshoot(phase(u, 0.15 + i * 0.1, 0.5))
    pill(b, -420 + i * 240, -120, w * k, 62, 'rgba(120,120,130,0.45)', 18)
    if (k > 0.9) write(b, ['Presentador', 'Voz natural'][i], -420 + i * 240, -118, 28, '#ffffff', 600)
  })
  lift(b, 60)
  pill(b, 0, 40, 1120, 200, '#2c2d2f', 40)
  ground(b)
  const text = typed(prompt, phase(u, 0.5, 1.4))
  const size = fitted(b, prompt, 48, 720, 500)
  write(b, text, -520, 42, size, '#ffffff', 500, 'left')
  caret(b, -512 + wide(b, text, size, 500) + 10, 40, 70)
  const pressed = clamp(1 - Math.abs(u - 3) / 0.1)
  const beat = u > 2 ? ((u - 2) % 0.7) / 0.7 : 0
  if (u > 2 && u < 4) burst(b, 'cuadros', 430, 40, beat, 0.75)
  const s = (1 + 0.03 * Math.sin(u * 8)) * (1 - 0.12 * pressed) * back(phase(u, 0.3, 0.4))
  lift(b, 50, rgba(b.accent, 0.9))
  pill(b, 430, 40, 170 * s, 170 * s, b.accent, 40)
  ground(b)
  write(b, button, 430, 8, 32 * s, over(b.accent), 700)
  glyph(b, 'sparkles', 430, 66, 56 * s, over(b.accent), 2.2)
  burst(b, 'brillo', 430, 40, phase(u, 3, 0.7), 1.6)
  if (u > 2.2) {
    const [x, y] = travel([720, 420], [450, 70], phase(u, 2.2, 0.7))
    pointer(b, 'mano', x, y, 1.7, pressed)
  }
}

DRAW['sc-picker'] = (b) => {
  const names = rows(b.second)
  const list = names.length ? names : ['Persona', 'Robot', 'Animal', 'Avatar', 'Marca', 'Mascota', 'Dibujo', 'Voz', 'Producto']
  fit(b, 1000)
  const t = b.t
  const chosen = Math.max(1, Math.min(9, Math.round(b.value || 1))) - 1
  const select = expoInOut(phase(t, 2.2, 0.7))
  const rise = expoOut(phase(t, 0, 0.8))
  const cell = 250
  b.g.translate(0, (1 - rise) * 700)
  lift(b, 60)
  pill(b, 0, 0, cell * 3 + 70, cell * 3 + 70, '#1d1f22', 44)
  ground(b)
  const spot = (i: number): [number, number] => [((i % 3) - 1) * cell, (Math.floor(i / 3) - 1) * cell]
  const card = (i: number, x: number, y: number, s: number, dim: number) => {
    b.g.save()
    b.g.translate(x, y)
    b.g.scale(s, s)
    pill(b, 0, 0, cell - 18, cell - 18, '#f1f1ee', 28)
    photo(b, i, 0, 0, cell - 30, cell - 30, 22)
    pill(b, -50, 88, 120, 36, 'rgba(0,0,0,0.55)')
    write(b, list[i % list.length], -50, 90, 22, '#ffffff', 700)
    if (dim > 0) pill(b, 0, 0, cell - 18, cell - 18, `rgba(15,16,18,${dim * 0.82})`, 28)
    b.g.restore()
  }
  for (let i = 0; i < 9; i++) {
    if (i === chosen) continue
    card(i, ...spot(i), back(phase(t, 0.25 + i * 0.07, 0.4)), select)
  }
  const [cx, cy] = spot(chosen)
  const hover = smooth(phase(t, 1.5, 0.3))
  if (hover > 0 && select < 1) {
    lift(b, 40, rgba(b.accent, 0.9))
    pill(b, mixed(cx, 0, select), mixed(cy, 0, select), (cell - 4) * mixed(1, 1.55, select), (cell - 4) * mixed(1, 1.55, select), rgba(b.accent, hover * (1 - select)), 34)
    ground(b)
  }
  const pressed = clamp(1 - Math.abs(t - 2.15) / 0.1)
  card(chosen, mixed(cx, 0, select), mixed(cy, 0, select), mixed(1, 1.55, select) * back(phase(t, 0.25 + chosen * 0.07, 0.4)) * (1 - 0.08 * pressed), 0)
  burst(b, 'ondas', cx, cy, phase(t, 2.15, 0.6))
  if (t > 0.9 && t < 3.4) {
    const [x, y] = t < 2.4 ? travel([520, 480], [cx + 30, cy + 30], phase(t, 0.9, 0.9)) : travel([cx + 30, cy + 30], [420, -520], phase(t, 2.5, 0.8))
    pointer(b, 'acento', x, y, 1.6, pressed)
  }
}

DRAW['sc-generating'] = (b) => {
  const [text, done] = lines(b, ['Generando…', '¡Listo!'])
  fit(b, 900)
  const t = b.t
  const enter = expoOut(phase(t, 0, 0.7))
  const finish = phase(t, 2.8, 0.45)
  const s = mixed(1.5, 1, enter) + 0.02 * t
  b.g.scale(s, s)
  b.g.globalAlpha *= enter
  // Un cristal que se rellena de abajo arriba mientras trabaja.
  markGlass(b.g, -280, -310, 560, 620, 40)
  pill(b, 0, 0, 560, 620, 'rgba(255,255,255,0.1)', 40)
  b.g.save()
  b.g.beginPath()
  b.g.roundRect(-280, -310, 560, 620, 40)
  b.g.clip()
  const level = expoInOut(phase(t, 0.3, 2.5))
  b.g.beginPath()
  b.g.moveTo(-280, 320)
  for (let x = -280; x <= 280; x += 28) b.g.lineTo(x, 320 - 660 * level + Math.sin(x * 0.018 + t * 4) * 26 * (1 - level))
  b.g.lineTo(280, 320)
  b.g.fillStyle = rgba(b.accent, 0.5)
  b.g.fill()
  b.g.restore()
  b.g.lineWidth = 3
  b.g.strokeStyle = 'rgba(255,255,255,0.65)'
  b.g.beginPath()
  b.g.roundRect(-280, -310, 560, 620, 40)
  b.g.stroke()
  if (finish > 0) {
    const k = springy(finish)
    lift(b, 50, rgba(b.accent, 0.8))
    pill(b, 0, -40, 210 * k, 210 * k, b.accent)
    ground(b)
    glyph(b, 'check', 0, -40, 120 * k, over(b.accent), 3)
    write(b, done, 0, 140, 66, '#ffffff')
    return
  }
  const letters = Array.from(text)
  const size = fitted(b, text, 62, 460)
  let x = -wide(b, text, size) / 2
  letters.forEach((letter, i) => {
    const w = wide(b, letter, size)
    const seen = t > 0.2 + hash(i + 2) * 0.8
    b.g.globalAlpha = seen ? enter * (0.65 + 0.35 * Math.sin(t * 5 - i * 0.6)) : 0
    write(b, letter, x + w / 2, 0, size, '#ffffff')
    x += w
  })
}

DRAW['sc-ladder'] = (b) => {
  const [head] = lines(b, ['Un anuncio entero'])
  fit(b, 1600)
  const t = b.t
  const leave = expoIn(phase(t, 3.4, 0.5))
  // Las fotos suben en diagonal, una detrás de otra, giradas como en perspectiva.
  for (let i = 8; i >= 0; i--) {
    const slot = i - ((t * 0.85) % 9)
    const p = ((slot % 9) + 9) % 9
    const x = -640 + p * 118
    const y = 430 - p * 140
    const s = (1.25 - p * 0.075) * expoOut(phase(t, i * 0.05, 0.6))
    if (s <= 0.02) continue
    b.g.save()
    b.g.translate(x - leave * 1400, y + leave * 300)
    b.g.transform(s, -0.09 * s, 0.1 * s, s * 0.92, 0, 0)
    lift(b, 40)
    photo(b, i, 0, 0, 330, 220, 18)
    b.g.restore()
  }
  const words = head.split(/\s+/)
  const size = fitted(b, head, 90, 760)
  let x = 20
  words.forEach((word, i) => {
    const k = expoOut(phase(t, 0.35 + i * 0.18, 0.6))
    const w = wide(b, word, size)
    b.g.save()
    b.g.globalAlpha *= k * (1 - leave)
    b.g.filter = `blur(${((1 - k) * 20 + leave * 16) * b.u}px)`
    write(b, word, x + w / 2 + leave * 400, (1 - k) * 70, size, b.panel)
    b.g.restore()
    x += w + size * 0.28
  })
}

DRAW['sc-orbit'] = (b) => {
  const [head] = lines(b, ['Imágenes'])
  fit(b, 1400)
  const t = b.t
  const count = 11
  const items = Array.from({ length: count }, (_, i) => {
    const a = (i / count) * TAU + t * 0.9
    return { i, a, depth: (Math.sin(a) + 1) / 2 }
  }).sort((p, q) => p.depth - q.depth)
  const open = expoOut(phase(t, 0, 0.9))
  const card = ({ i, a, depth }: { i: number; a: number; depth: number }) => {
    const s = mixed(0.6, 1.25, depth) * open
    b.g.save()
    b.g.translate(Math.cos(a) * 520 * open, Math.sin(a) * 320 * open + Math.cos(a) * 90)
    b.g.scale(s, s)
    b.g.globalAlpha *= mixed(0.75, 1, depth)
    lift(b, 34)
    photo(b, i, 0, 0, i % 3 ? 190 : 150, i % 3 ? 130 : 200, 14)
    b.g.restore()
  }
  items.filter((p) => p.depth < 0.5).forEach(card)
  const k = overshoot(phase(t, 0.25, 0.6))
  b.g.save()
  b.g.scale(k, k)
  write(b, head, 0, 0, fitted(b, head, 130, 560), b.panel)
  b.g.restore()
  items.filter((p) => p.depth >= 0.5).forEach(card)
}

DRAW['sc-list'] = (b) => {
  const [head] = lines(b, ['Estilo visual'])
  const items = rows(b.second)
  const list = (items.length ? items : ['Retro', 'Cyberpunk', 'Brutalista', 'Anime', 'Hiperrealista']).slice(0, 7)
  fit(b, 900)
  const t = b.t
  const h = 190 + list.length * 82
  const enter = expoOut(phase(t, 0, 0.7))
  const float = Math.sin(t * 1.4) * 10
  b.g.translate(0, (1 - enter) * 260 + float)
  b.g.globalAlpha *= enter
  lift(b, 70)
  const card = b.g.createLinearGradient(0, -h / 2, 0, h / 2)
  card.addColorStop(0, '#ffffff')
  card.addColorStop(1, rgba('#ffffff', 0.55))
  pill(b, 0, 0, 560, h, card, 54)
  ground(b)
  const top = -h / 2
  const chip = overshoot(phase(t, 0.35, 0.5))
  pill(b, 0, top + 72, 470 * chip, 72 * Math.min(1, chip), b.accent)
  write(b, head, 0, top + 75, 36 * Math.min(1, chip), over(b.accent))
  list.forEach((name, i) => {
    const p = phase(t, 0.8 + i * 0.4, 0.38)
    write(b, typed(name, p), -230, top + 168 + i * 82, 52, '#111312', 800, 'left')
  })
  // La barra de al lado crece con lo que se va escribiendo.
  const grown = clamp((t - 0.8) / (list.length * 0.4))
  pill(b, -330, top + 140 + (list.length * 82 * grown) / 2, 26, list.length * 82 * grown, b.accent)
}

DRAW['sc-social'] = (b) => {
  const [head] = lines(b, ['Crea contenido para'])
  const words = head.split(/\s+/)
  const size = 150
  const gap = size * 0.3
  const widths = words.map((w) => wide(b, w, size))
  const total = widths.reduce((a, c) => a + c + gap, 0) + 230
  const t = b.t
  const every = 0.45
  // La cámara va siguiendo la frase y termina en los iconos.
  const stops: number[] = []
  let x = 0
  widths.forEach((w) => {
    stops.push(x + w / 2)
    x += w + gap
  })
  stops.push(Math.max(stops.at(-1)!, total - b.frame.w * 0.42))
  const at = Math.min(stops.length - 1, Math.floor(t / every))
  const camera2 = mixed(stops[Math.max(0, at - 1)], stops[at], expoOut(phase(t, at * every, every)))
  words.forEach((word, i) => {
    const k = expoOut(phase(t, i * every, 0.5))
    if (k <= 0) return
    b.g.save()
    b.g.globalAlpha *= k
    b.g.filter = `blur(${(1 - k) * 18 * b.u}px)`
    write(b, word, stops[i] - camera2, (1 - k) * 90, size, b.panel)
    b.g.restore()
  })
  const icons: [string, string][] = [['camera', '#d6336c'], ['play', '#e8362f'], ['eighth-notes', '#101114']]
  icons.forEach(([name, color], i) => {
    const k = springy(phase(t, words.length * every + i * 0.16, 0.8))
    if (k <= 0) return
    const cx = x + 80 + i * 74 - camera2
    const cy = i === 1 ? -6 : 0
    b.g.save()
    b.g.translate(cx, cy)
    b.g.scale(k, k)
    lift(b, 40, rgba(color, 0.6))
    pill(b, 0, 0, i === 1 ? 144 : 124, i === 1 ? 144 : 124, color)
    ground(b)
    glyph(b, name, 0, 0, i === 1 ? 70 : 58, '#ffffff', 2.4)
    b.g.restore()
  })
}

DRAW['sc-app'] = (b) => {
  const [head] = lines(b, [''])
  const t = b.t
  const w = Math.min(1500, b.frame.w * 0.86)
  const h = w * 0.6
  // Empieza metida en una esquina y se aleja hasta verse entera.
  const open = expoInOut(phase(t, 0, 1.2))
  const z = mixed(3.2, 1, open) - 0.05 * clamp((t - 1.2) / 4)
  b.g.translate(-w * 0.3 * (1 - open) * z, h * 0.12 * (1 - open) * z)
  b.g.scale(z, z)
  lift(b, 90, 'rgba(0,0,0,0.55)')
  pill(b, 0, 0, w + 24, h + 70, '#17191d', 34)
  ground(b)
  ;['#ff5f57', '#febc2e', '#28c840'].forEach((color, i) => pill(b, -w / 2 + 26 + i * 34, -h / 2 - 14, 18, 18, color))
  photo(b, 0, 0, 22, w, h, 18, 1 + 0.03 * Math.max(0, t - 1.2))
  if (head) {
    const k = expoOut(phase(t, 1.3, 0.7))
    b.g.globalAlpha *= k
    lift(b, 40)
    pill(b, 0, h / 2 + 10 + (1 - k) * 80, wide(b, head, 52) + 100, 104, b.accent)
    ground(b)
    write(b, head, 0, h / 2 + 13 + (1 - k) * 80, 52, over(b.accent))
  }
}

DRAW['sc-cta'] = (b) => {
  const [head, button, url] = lines(b, ['Tu marca', 'Pruébalo gratis', 'tumarca.com'])
  fit(b, 1400)
  const t = b.t
  const size = fitted(b, head, 150, 1200)
  const k = expoOut(phase(t, 0, 0.8))
  b.g.save()
  b.g.globalAlpha *= k
  b.g.filter = `blur(${(1 - k) * 30 * b.u}px)`
  const z = mixed(1.5, 1, k) + 0.01 * t
  b.g.scale(z, z)
  write(b, head, 0, -140, size, b.panel)
  b.g.restore()
  const bw = wide(b, button, 54) + 150
  const pressed = clamp(1 - Math.abs(t - 2.1) / 0.1)
  const pop = overshoot(phase(t, 0.55, 0.5)) * (1 - 0.1 * pressed) * (1 + 0.025 * Math.sin(Math.max(0, t - 2.6) * 5))
  burst(b, 'anillos', 0, 60, phase(t, 2.1, 1.1), 1.1)
  b.g.save()
  b.g.translate(0, 60)
  b.g.scale(pop, pop)
  lift(b, 55, rgba(b.accent, 0.7))
  pill(b, 0, 0, bw, 128, b.accent)
  ground(b)
  write(b, button, 0, 4, 54, over(b.accent))
  b.g.restore()
  b.g.globalAlpha *= expoOut(phase(t, 1, 0.7))
  write(b, url, 0, 210, 44, b.panel, 600)
  if (t > 1.2 && t < 3.6) {
    const [x, y] = t < 2.4 ? travel([560, 460], [60, 80], phase(t, 1.2, 0.8)) : travel([60, 80], [-100, 620], phase(t, 2.5, 0.9))
    pointer(b, 'flecha', x, y, 1.8, pressed)
  }
}
