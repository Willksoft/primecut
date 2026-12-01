/** Tarjetas y carruseles con brillo. Colores: acento, segundo y letra. */
import { backless, clamp, DRAW, hash, over, rgba, TAU, type Brush } from './elements'
import { face, markGlass, photo, photoCount, wrapIndex } from './kit'
import { expoInOut, expoOut, fitted, glyph, overshoot, phase, pill, rows, springy, step, write } from './stage'

const fit = (b: Brush, design = 1200) => {
  const s = Math.min(1, (b.frame.w * 0.94) / design)
  b.g.scale(s, s)
}
const pairs = (b: Brush, usual: string[]) => {
  const typed = rows(b.second)
  return (typed.length ? typed : usual).map((r) => r.split('|').map((v) => v.trim()))
}

/** El borde de luz que da vueltas, con su halo. */
function halo(b: Brush, x: number, y: number, w: number, h: number, r: number, strength = 1, turn = b.t * 1.8): void {
  if (strength <= 0.01) return
  const g = b.g
  const light = g.createConicGradient(turn, x, y)
  light.addColorStop(0, b.accent)
  light.addColorStop(0.25, rgba(b.accent, 0.08))
  light.addColorStop(0.5, b.panel)
  light.addColorStop(0.75, rgba(b.panel, 0.08))
  light.addColorStop(1, b.accent)
  g.save()
  g.globalAlpha *= strength
  g.beginPath()
  g.roundRect(x - w / 2, y - h / 2, w, h, r)
  g.strokeStyle = light
  g.filter = `blur(${26 * b.u}px)`
  g.lineWidth = 22
  g.stroke()
  g.filter = 'none'
  g.lineWidth = 6
  g.stroke()
  g.restore()
}

/** Una tarjeta oscura con su luz. */
function glowCard(b: Brush, x: number, y: number, w: number, h: number, lit = 1, r = 40): void {
  // Sin fondo queda solo el borde de luz.
  if (backless(b, w, h)) return halo(b, x, y, w, h, r, lit)
  const g = b.g
  g.save()
  g.shadowColor = rgba(b.accent, 0.45 * lit)
  g.shadowBlur = 70 * b.u
  const body = g.createLinearGradient(x, y - h / 2, x, y + h / 2)
  body.addColorStop(0, '#1b1e29')
  body.addColorStop(1, '#0b0d13')
  pill(b, x, y, w, h, body, r)
  g.restore()
  // Un reflejo de color en la esquina de arriba.
  g.save()
  g.beginPath()
  g.roundRect(x - w / 2, y - h / 2, w, h, r)
  g.clip()
  const spill = g.createRadialGradient(x - w / 2, y - h / 2, 0, x - w / 2, y - h / 2, Math.max(w, h) * 0.8)
  spill.addColorStop(0, rgba(b.accent, 0.22 * lit))
  spill.addColorStop(1, rgba(b.accent, 0))
  g.fillStyle = spill
  g.fillRect(x - w / 2, y - h / 2, w, h)
  g.restore()
  halo(b, x, y, w, h, r, lit)
  g.beginPath()
  g.roundRect(x - w / 2, y - h / 2, w, h, r)
  g.lineWidth = 2
  g.strokeStyle = 'rgba(255,255,255,0.14)'
  g.stroke()
}

const button = (b: Brush, x: number, y: number, w: number, label: string) => {
  const fill = b.g.createLinearGradient(x - w / 2, y, x + w / 2, y)
  fill.addColorStop(0, b.accent)
  fill.addColorStop(1, b.panel)
  pill(b, x, y, w, 84, fill)
  write(b, label, x, y + 2, fitted(b, label, 34, w - 50), over(b.accent))
}

DRAW['gw-card'] = (b) => {
  fit(b, 760)
  const [title = 'Plan Pro', sub = ''] = rows(b.title.text)
  const k = springy(phase(b.t, 0.1, 1))
  b.g.scale(k, k)
  glowCard(b, 0, 0, 680, 520)
  pill(b, 0, -150, 120, 120, rgba(b.accent, 0.16), 34)
  glyph(b, b.title.graphic?.icon ?? 'sparkles', 0, -150, 68, b.accent, 2.4)
  write(b, title, 0, -30, fitted(b, title, 76, 600), b.ink)
  write(b, sub, 0, 50, fitted(b, sub, 36, 600, 600), rgba(b.ink, 0.65), 600)
  button(b, 0, 160, 440, rows(b.second)[0] ?? 'Empezar ahora')
}

DRAW['gw-stack'] = (b) => {
  fit(b, 860)
  const cards = pairs(b, ['Rápido|Edita en minutos', 'Bonito|Plantillas listas', 'Fácil|Sin ser experto'])
  const n = cards.length
  const { index, age } = step(b, n, 1.6)
  const move = expoInOut(clamp(age / 0.6))
  write(b, b.title.text, 0, -320, fitted(b, b.title.text, 58, 760), b.ink)
  // De atrás hacia delante; la de delante sale volando y vuelve al fondo.
  for (let depth = Math.min(3, n) - 1; depth >= 0; depth--) {
    const i = wrapIndex(index + depth, n)
    const place = depth - (depth ? 0 : 0)
    const leaving = depth === 0 && index > 0
    const at = leaving ? 0 : place
    b.g.save()
    b.g.translate(0, 30 - at * 52)
    b.g.scale(1 - at * 0.08, 1 - at * 0.08)
    glowCard(b, 0, 0, 660, 360, depth ? 0.25 : 1)
    const [title = '', sub = ''] = cards[i]
    write(b, title, 0, -30, fitted(b, title, 80, 580), b.ink)
    write(b, sub, 0, 60, fitted(b, sub, 36, 580, 600), rgba(b.ink, 0.65), 600)
    b.g.restore()
  }
  if (index > 0 && move < 1) {
    const [title = '', sub = ''] = cards[wrapIndex(index - 1, n)]
    b.g.save()
    b.g.translate(move * 900, 30 - move * 120)
    b.g.rotate(move * 0.4)
    b.g.globalAlpha = 1 - move
    glowCard(b, 0, 0, 660, 360)
    write(b, title, 0, -30, fitted(b, title, 80, 580), b.ink)
    write(b, sub, 0, 60, fitted(b, sub, 36, 580, 600), rgba(b.ink, 0.65), 600)
    b.g.restore()
  }
}

/** Una foto dentro de una tarjeta encendida. */
function shot(b: Brush, i: number, w: number, h: number, lit: number): void {
  glowCard(b, 0, 0, w + 20, h + 20, lit, 38)
  b.g.save()
  b.g.beginPath()
  b.g.roundRect(-w / 2, -h / 2, w, h, 30)
  b.g.clip()
  photo(b, i, 0, 0, w, h, 0, 1.04)
  b.g.restore()
}

DRAW['gw-carousel'] = (b) => {
  fit(b, 1300)
  const n = Math.max(3, photoCount(b, 5))
  const every = Math.max(0.5, b.title.graphic?.interval ?? 1.8)
  const turn = Math.floor(b.t / every)
  const pos = turn + expoInOut(clamp((b.t - turn * every) / 0.7))
  const enter = expoOut(phase(b.t, 0, 0.8))
  const order = Array.from({ length: n }, (_, i) => {
    let off = (((i - pos) % n) + n) % n
    if (off > n / 2) off -= n
    return { i, off }
  }).sort((a, z) => Math.abs(z.off) - Math.abs(a.off))
  for (const { i, off } of order) {
    const far = Math.abs(off)
    if (far > 2.4) continue
    b.g.save()
    b.g.translate(off * 330 * enter, 0)
    const s = 1 - Math.min(2, far) * 0.18
    // Las de los lados se ven de canto: es lo que da la sensación de fondo.
    b.g.scale(s * (1 - Math.min(1, far) * 0.22), s)
    b.g.globalAlpha = clamp(2.4 - far)
    shot(b, i, 460, 600, Math.max(0.12, 1 - far))
    b.g.restore()
  }
  write(b, b.title.text, 0, 390, fitted(b, b.title.text, 60, 900), b.ink)
}

DRAW['gw-ring'] = (b) => {
  fit(b, 1300)
  const n = Math.max(6, photoCount(b, 7))
  const open = expoOut(phase(b.t, 0, 1.2))
  const cards = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU + b.t * 0.55
    return { i, x: Math.sin(a) * 520 * open, z: Math.cos(a) }
  }).sort((a, z) => a.z - z.z)
  for (const card of cards) {
    const s = 0.62 + 0.38 * ((card.z + 1) / 2)
    b.g.save()
    b.g.translate(card.x, card.z * 70)
    b.g.scale(s * (0.45 + 0.55 * Math.max(0.2, Math.abs(card.z))), s)
    b.g.globalAlpha = 0.45 + 0.55 * ((card.z + 1) / 2)
    shot(b, card.i, 300, 400, Math.max(0.1, card.z))
    b.g.restore()
  }
  write(b, b.title.text, 0, 360, fitted(b, b.title.text, 60, 900), b.ink)
}

DRAW['gw-fan'] = (b) => {
  fit(b, 1200)
  const n = Math.min(5, Math.max(3, photoCount(b, 5)))
  const open = Math.max(0, overshoot(phase(b.t, 0.3, 1)))
  for (let i = 0; i < n; i++) {
    const off = i - (n - 1) / 2
    const lift = Math.floor(b.t / 1.1) % n === i ? Math.sin(clamp((b.t % 1.1) / 1.1) * Math.PI) : 0
    b.g.save()
    b.g.translate(0, 420)
    b.g.rotate(off * 0.26 * open)
    b.g.translate(0, -420 - lift * 60)
    shot(b, i, 320, 460, 0.25 + 0.75 * lift)
    b.g.restore()
  }
  write(b, b.title.text, 0, 380, fitted(b, b.title.text, 60, 900), b.ink)
}

DRAW['gw-flip'] = (b) => {
  fit(b, 760)
  const [front = '', price = ''] = rows(b.title.text)
  const p = expoInOut(phase(b.t, 1.8, 0.9))
  const k = springy(phase(b.t, 0.1, 1))
  const side = Math.cos(p * Math.PI)
  b.g.scale(Math.max(0.02, Math.abs(side)) * k, k * (1 + 0.06 * Math.sin(p * Math.PI)))
  glowCard(b, 0, 0, 620, 620)
  if (side >= 0) {
    glyph(b, 'gift', 0, -100, 150, b.accent, 2)
    write(b, front, 0, 110, fitted(b, front, 70, 540), b.ink)
  } else {
    write(b, price, 0, -50, fitted(b, price, 170, 540), b.accent)
    const back = rows(b.second)[0] ?? ''
    write(b, back, 0, 130, fitted(b, back, 38, 540, 600), rgba(b.ink, 0.75), 600)
  }
}

DRAW['gw-pricing'] = (b) => {
  fit(b, 1320)
  const plans = pairs(b, ['Básico|$0', 'Pro|$12', 'Equipo|$29']).slice(0, 3)
  write(b, b.title.text, 0, -380, fitted(b, b.title.text, 64, 1000), b.ink)
  plans.forEach(([name = '', price = ''], i) => {
    const main = i === 1
    const k = springy(phase(b.t, 0.2 + i * 0.2, 1))
    const lit = main ? phase(b.t, 1.2, 0.6) : 0
    b.g.save()
    b.g.translate((i - (plans.length - 1) / 2) * 430, 40 + (1 - k) * 400 - lit * 34)
    b.g.scale(1 + 0.07 * lit, 1 + 0.07 * lit)
    glowCard(b, 0, 0, 390, 580, lit)
    write(b, name, 0, -210, fitted(b, name, 44, 330), main ? b.accent : b.ink)
    write(b, price, 0, -100, fitted(b, price, 110, 330), b.ink)
    // Lo que incluye cada plan.
    const included = [['3 videos al mes', 'Exporta en 720p', 'Soporte por correo', '1 persona'], ['Videos sin límite', 'Exporta en 4K', 'Sin marca de agua', 'Todas las plantillas'], ['5 personas', 'Biblioteca compartida', 'Soporte prioritario', 'Marca de equipo']]
    for (let line = 0; line < 3; line++) {
      glyph(b, 'check', -155, 20 + line * 60, 28, b.accent, 3)
      const feature = included[i][line]
      write(b, feature, -122, 21 + line * 60, fitted(b, feature, 28, 290), rgba(b.ink, 0.85), 500, 'left')
    }
    if (main) button(b, 0, 225, 300, 'Elegir')
    else pill(b, 0, 225, 300, 84, 'rgba(255,255,255,0.08)')
    if (!main) write(b, 'Elegir', 0, 227, 34, rgba(b.ink, 0.8))
    b.g.restore()
  })
}

DRAW['gw-feature'] = (b) => {
  fit(b, 1000)
  const features = pairs(b, ['zap|Rápido', 'shield|Seguro', 'heart|Fácil', 'star|Premium']).slice(0, 4)
  write(b, b.title.text, 0, -360, fitted(b, b.title.text, 62, 900), b.ink)
  const lit = Math.floor(Math.max(0, b.t - 1.2) / 0.9) % features.length
  features.forEach(([name = 'star', label = ''], i) => {
    const k = Math.max(0, overshoot(phase(b.t, 0.2 + i * 0.18, 0.6)))
    b.g.save()
    b.g.translate((i % 2 ? 1 : -1) * 225, (i < 2 ? -1 : 1) * 165 + 40)
    b.g.scale(k, k)
    const on = b.t > 1.2 && lit === i
    glowCard(b, 0, 0, 410, 300, on ? 1 : 0.1)
    glyph(b, name, 0, -45, 110, on ? b.accent : b.ink, 2.2)
    write(b, label, 0, 80, fitted(b, label, 42, 360), b.ink)
    b.g.restore()
  })
}

DRAW['gw-profile'] = (b) => {
  fit(b, 760)
  const [name = '', role = ''] = rows(b.title.text)
  const data = pairs(b, ['Seguidores|24 k', 'Videos|182', 'Me gusta|1 M']).slice(0, 3)
  const k = springy(phase(b.t, 0.1, 1))
  b.g.translate(0, (1 - k) * 300)
  b.g.globalAlpha *= clamp(k * 2)
  glowCard(b, 0, 40, 660, 620)
  halo(b, 0, -270, 240, 240, 120, 1, -b.t * 2.4)
  face(b, 0, 0, -270, 112, name)
  write(b, name, 0, -100, fitted(b, name, 66, 580), b.ink)
  write(b, role, 0, -34, fitted(b, role, 34, 580, 600), rgba(b.ink, 0.65), 600)
  data.forEach(([label = '', value = ''], i) => {
    const x = (i - (data.length - 1) / 2) * 200
    const into = expoOut(phase(b.t, 0.8 + i * 0.15, 0.6))
    write(b, value, x, 70 + (1 - into) * 40, 54, b.accent)
    write(b, label, x, 126, fitted(b, label, 28, 180, 600), rgba(b.ink, 0.6), 600)
  })
  button(b, 0, 250, 460, 'Seguir')
}

DRAW['gw-marquee'] = (b) => {
  const n = Math.max(4, photoCount(b, 6))
  const w = 380
  const gap = 60
  const strip = n * (w + gap)
  for (const [row, dir] of [[-1, 1], [1, -1]] as const) {
    const shift = (((b.t * 150 * dir) % strip) + strip) % strip
    for (let i = -n; i < n * 2; i++) {
      const x = b.frame.x + i * (w + gap) + shift
      if (x < b.frame.x - w || x > b.frame.x + b.frame.w + w) continue
      const centre = Math.max(0, 1 - Math.abs(x) / 600)
      b.g.save()
      b.g.translate(x, row * 230)
      b.g.scale(0.94 + 0.12 * centre, 0.94 + 0.12 * centre)
      shot(b, wrapIndex(i + (row > 0 ? 2 : 0), n), w, 390, 0.1 + 0.9 * centre)
      b.g.restore()
    }
  }
  write(b, b.title.text, 0, 0, fitted(b, b.title.text, 60, 900), b.ink)
}

DRAW['gw-spotlight'] = (b) => {
  fit(b, 1300)
  const cards = pairs(b, ['Diseño', 'Montaje', 'Sonido', 'Color']).slice(0, 5)
  const n = cards.length
  const { index, age } = step(b, n, 1.2)
  const before = wrapIndex(index - 1, n)
  const move = index || b.t > 1.2 ? expoInOut(clamp(age / 0.5)) : 1
  const width = Math.min(300, 1200 / n - 24)
  const at = (i: number) => (i - (n - 1) / 2) * (width + 24)
  write(b, b.title.text, 0, -300, fitted(b, b.title.text, 60, 1000), b.ink)
  const x = at(before) + (at(index) - at(before)) * move
  halo(b, x, 0, width + 6, 386, 40, 1)
  cards.forEach(([label = ''], i) => {
    const on = i === index ? move : i === before ? 1 - move : 0
    const k = springy(phase(b.t, 0.15 + i * 0.12, 0.9))
    b.g.save()
    b.g.translate(at(i), (1 - k) * 400 - on * 30)
    glowCard(b, 0, 0, width, 380, on * 0.6)
    glyph(b, ['sparkles', 'zap', 'mic', 'star', 'camera'][i % 5], 0, -50, 100, on > 0.5 ? b.accent : rgba(b.ink, 0.6), 2.2)
    write(b, label, 0, 100, fitted(b, label, 38, width - 30), b.ink)
    b.g.restore()
  })
}

DRAW['gw-hologram'] = (b) => {
  fit(b, 960)
  const [title = '', name = ''] = rows(b.title.text)
  const k = Math.max(0, overshoot(phase(b.t, 0.15, 0.8)))
  const tilt = Math.sin(b.t * 1.3) * 0.08
  b.g.scale(k * (1 - Math.abs(tilt) * 0.6), k)
  b.g.rotate(tilt * 0.4)
  markGlass(b.g, -410, -250, 820, 500, 40)
  glowCard(b, 0, 0, 820, 500, 0.7)
  const g = b.g
  g.save()
  g.beginPath()
  g.roundRect(-410, -250, 820, 500, 40)
  g.clip()
  // Los colores del holograma cambian al moverse la tarjeta.
  const shift = tilt * 3000 + b.t * 120
  const rainbow = g.createLinearGradient(-600 + (shift % 600), -250, 200 + (shift % 600), 250)
  ;[b.accent, '#37e8de', '#8b5cf6', b.panel, '#ffd76a', b.accent].forEach((color, i) => rainbow.addColorStop(i / 5, rgba(color.length === 7 ? color : '#ffffff', 0.34)))
  g.globalCompositeOperation = 'lighter'
  g.fillStyle = rainbow
  g.fillRect(-410, -250, 820, 500)
  for (let i = 0; i < 40; i++) {
    const twinkle = Math.max(0, Math.sin(b.t * 3 + i * 2.4))
    g.fillStyle = `rgba(255,255,255,${twinkle * 0.7})`
    g.fillRect(-400 + hash(i) * 800, -240 + hash(i + 50) * 480, 4, 4)
  }
  g.fillStyle = 'rgba(255,255,255,0.07)'
  for (let y = -250; y < 250; y += 12) g.fillRect(-410, y + ((b.t * 30) % 12), 820, 3)
  g.restore()
  write(b, title, -350, -150, fitted(b, title, 66, 600), b.ink, 800, 'left')
  pill(b, -290, -10, 130, 96, rgba('#ffd76a', 0.85), 20)
  write(b, name, -350, 150, fitted(b, name, 48, 500), b.ink, 800, 'left')
  write(b, rows(b.second)[0] ?? '', 350, 150, 40, rgba(b.ink, 0.75), 700, 'right')
}
