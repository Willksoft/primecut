/**
 * Los dos videos oscuros de brillos (piezas «gl-» de model/kit-reels.ts): saludo y petición con
 * luz naranja, y «Preguntas sin fin» con puntos amarillos y luz azul. Tiempos medidos cuadro a
 * cuadro; marcas y nombres son genéricos.
 */
import { box, circle, line, type Space } from './agents'
import { wide as stage } from './architect'
import { ownLogo } from './brand'
import { clamp, DRAW, hash } from './elements'
import { arrive, face, ground, H, hand, haze, lit, MONOF, SANS, say, SERIF, torn, typed, W, wide } from './reelkit'
import { expoIn, expoInOut, expoOut, mixed, overshoot, phase, rows } from './stage'

const NIGHT = '#0a0609'

const colorsOf = (p: Space) => p.b.title.graphic?.colors ?? ['#e8825a', '#ffffff', NIGHT]

/** La marca: una estrella de cuatro puntas. */
function spark(p: Space, x: number, y: number, size: number, color: string, glow = 0, turn = 0): void {
  const { g } = p
  if (size <= 0.5) return
  if (ownLogo(g, p.b.title.graphic, x, y, size, 1.2)) return
  g.save()
  g.translate(x, y)
  g.rotate(turn)
  const r = size / 2
  const k = r * 0.16
  g.beginPath()
  g.moveTo(0, -r)
  g.quadraticCurveTo(k, -k, r, 0)
  g.quadraticCurveTo(k, k, 0, r)
  g.quadraticCurveTo(-k, k, -r, 0)
  g.quadraticCurveTo(-k, -k, 0, -r)
  g.closePath()
  g.fillStyle = color
  if (glow > 0) lit(p, color, glow, () => g.fill())
  else g.fill()
  g.restore()
}

/** El fondo casi negro con el calor que sube por abajo. */
function warmth(p: Space, color: string, amount = 1): void {
  ground(p, NIGHT)
  haze(p, Math.sin(p.t * 0.8) * 60, 330, 520, 340, color, 0.13 * amount)
}

/** Una estela de luz que se afila por las puntas. */
function streak(p: Space, x0: number, y0: number, x1: number, y1: number, bend: number, width: number, color: string): void {
  const { g } = p
  const mx = (x0 + x1) / 2 - ((y1 - y0) * bend) / 2
  const my = (y0 + y1) / 2 + ((x1 - x0) * bend) / 2
  const nx = -(y1 - y0)
  const ny = x1 - x0
  const len = Math.hypot(nx, ny) || 1
  g.beginPath()
  g.moveTo(x0, y0)
  g.quadraticCurveTo(mx + (nx / len) * width, my + (ny / len) * width, x1, y1)
  g.quadraticCurveTo(mx - (nx / len) * width, my - (ny / len) * width, x0, y0)
  const paint = g.createLinearGradient(x0, y0, x1, y1)
  paint.addColorStop(0, 'rgba(255,120,40,0)')
  paint.addColorStop(0.65, color)
  paint.addColorStop(1, '#fff3c8')
  g.fillStyle = paint
  lit(p, color, 34, () => g.fill())
}

// ---------- 1. La marca llega como un cometa ----------
DRAW['gl-logo'] = stage((p) => {
  const { g, t, b } = p
  const [accent] = colorsOf(p)
  warmth(p, accent, t < 0.5 ? 2.2 : 1)
  if (t < 0.22) {
    const k = expoOut(t / 0.22)
    const x = mixed(-700, 40, k)
    const y = mixed(430, -40, k)
    haze(p, x, y, 330, 260, '#ff6a1f', 0.5)
    streak(p, x - mixed(260, 130, k), y + mixed(190, 90, k), x, y, 0.03, 26, '#ff9a3a')
    return
  }
  // Un punto, un destello y la estrella.
  const born = overshoot(phase(t, 0.28, 0.25))
  const slide = expoInOut(phase(t, 0.88, 0.4))
  const name = b.title.text
  const size = 74
  const w = wide(p, name, size, 500, SERIF)
  const total = 66 + 14 + w
  const x = mixed(8, -total / 2 + 33, slide)
  const flare = Math.max(0, 1 - Math.abs(t - 0.32) / 0.18) + Math.max(0, 1 - Math.abs(t - 1.6) / 0.12)
  const leave = expoIn(phase(t, 1.64, 0.1))
  haze(p, x, 0, 220 + flare * 120, 220 + flare * 120, accent, 0.18 + flare * 0.45)
  g.save()
  g.globalAlpha = 1 - leave * 0.5
  spark(p, x, 0, mixed(92, 68, phase(t, 0.35, 0.5)) * born, flare > 0.3 ? '#ffd2ae' : accent, 8 + flare * 40)
  if (t >= 0.9) {
    haze(p, -total / 2 + 80 + w / 2, 0, 190, 130, '#cfd3e0', 0.07 + flare * 0.12)
    if (leave > 0) g.filter = `blur(${leave * 12 * p.s}px)`
    arrive(p, name, -total / 2 + 80 + w / 2, 2, size, '#e9e6e4', t, 0.92, 500, SERIF, 0.05, flare > 0.3 ? '#ffffff' : '')
  }
  g.restore()
})

// ---------- 2. Remolino de estelas ----------
DRAW['gl-swirl'] = stage((p) => {
  const { t } = p
  warmth(p, colorsOf(p)[0], 1.6)
  const arcs: [number, number, number, number, number][] = [
    [-300, -60, -210, 90, 0.9], [120, 40, 250, 200, -0.5], [250, -150, 420, 190, -0.9], [-190, -240, -90, -130, -0.45], [-260, 60, -235, 20, 0.2],
  ]
  arcs.forEach(([x0, y0, x1, y1, bend], i) => {
    const k = phase(t, i * 0.025, 0.3)
    if (k <= 0 || k >= 1) return
    const turn = (k - 0.5) * 2.2 + i
    const cx = (x0 + x1) / 2
    const cy = (y0 + y1) / 2
    const rot = (x: number, y: number): [number, number] => [cx + (x - cx) * Math.cos(turn * 0.6) - (y - cy) * Math.sin(turn * 0.6), cy + (x - cx) * Math.sin(turn * 0.6) + (y - cy) * Math.cos(turn * 0.6)]
    const [a0, b0] = rot(x0, y0)
    const [a1, b1] = rot(x1, y1)
    p.g.globalAlpha = Math.sin(k * Math.PI)
    streak(p, a0, b0, a1, b1, bend, 9, '#ff8a4a')
    p.g.globalAlpha = 1
  })
})

// ---------- 3. El saludo se junta ----------
DRAW['gl-greet'] = stage((p) => {
  const { g, t, b } = p
  const [accent] = colorsOf(p)
  warmth(p, accent)
  const words = b.title.text.split(' ')
  const size = 70
  const widths = words.map((word) => wide(p, word, size, 500, SERIF))
  const space = wide(p, ' ', size, 500, SERIF)
  const total = 62 + widths.reduce((a, v) => a + v, 0) + space * (words.length - 1)
  const join = expoInOut(phase(t, 0.05, 0.32))
  const glow = Math.max(0, 1 - t / 0.3)
  let x = -total / 2 + 62
  haze(p, 0, -6, 420, 190, '#d9c6c0', glow * 0.2)
  spark(p, mixed(-340, -total / 2 + 24, join), -10, 48 * overshoot(phase(t, 0, 0.2)), glow > 0.3 ? '#ffd2ae' : accent, 8 + glow * 30)
  words.forEach((word, i) => {
    // Cada palabra viene de más lejos y de más pequeña.
    const k = expoOut(phase(t, i * 0.05, 0.3))
    if (k > 0) {
      const far = (i - (words.length - 1) / 2) * 130
      g.save()
      g.translate(x + widths[i] / 2 + far * (1 - join), -10)
      g.scale(mixed(0.45, 1, join), mixed(0.45, 1, join))
      g.globalAlpha = k
      if (k < 0.98) g.filter = `blur(${(1 - k) * 10 * p.s}px)`
      if (glow > 0) {
        g.shadowColor = '#ffffff'
        g.shadowBlur = 20 * glow * p.s
      }
      say(p, word, 0, 0, size, '#f4efec', 500, SERIF)
      g.restore()
    }
    x += widths[i] + space
  })
})

// ---------- 4. La caja de escribir ----------
function sendButton(p: Space, x: number, y: number, side: number, color: string, glow: number, mark = true): void {
  const { g } = p
  if (glow > 0) haze(p, x, y, side * 2.4, side * 2.4, color, glow)
  box(g, x - side / 2, y - side / 2, side, side, side * 0.22, color)
  if (!mark) return
  const k = side * 0.22
  line(g, [[x, y + k], [x, y - k]], '#20100a', side * 0.06)
  line(g, [[x - k * 0.75, y - k * 0.25], [x, y - k], [x + k * 0.75, y - k * 0.25]], '#20100a', side * 0.06)
}

DRAW['gl-input'] = stage((p) => {
  const { g, t, b } = p
  const [accent] = colorsOf(p)
  // «Empezar en» permite entrar con la frase ya a medio escribir.
  const at = t + (b.title.graphic?.value ?? 0) / 10
  warmth(p, accent)
  const [greeting = '', model = '', mode = ''] = rows(b.second)
  const text = b.title.text
  const reveal = expoOut(phase(at, 0, 0.45))
  const gone = phase(at, 2.72, 0.2)
  face(p, 30, 400)
  const said = typed(text, at, 0.95, 2.8)
  const caret = -360 + g.measureText(said).width
  // La cámara se acerca y sigue lo que se escribe.
  const z = mixed(1, 1.5, expoInOut(phase(at, 0.65, 0.4)))
  const follow = expoInOut(phase(at, 0.65, 0.45))
  const cx = mixed(0, Math.max(-250, Math.min(330, caret + 90)), follow)
  const cy = mixed(0, 20, follow)
  g.save()
  g.globalAlpha = 1 - gone
  g.scale(z, z)
  g.translate(-cx, -cy)
  haze(p, 0, 26, 640, 250, '#e08a5c', 0.3 * reveal)
  // El saludo, encima.
  const w = wide(p, greeting, 46, 500, SERIF)
  spark(p, -w / 2 - 12, -96, 34, accent, 10)
  say(p, greeting, 18, -94, 46, '#f4efec', 500, SERIF)
  const bw = 840 * (0.9 + 0.1 * reveal)
  box(g, -bw / 2, -48, bw, 152, 22, '#231c1b', 'rgba(255,220,200,0.08)', 1.5)
  // La luz que barre la caja al aparecer.
  const sweep = phase(at, 0, 0.55)
  if (sweep < 1) {
    g.save()
    g.beginPath()
    g.roundRect(-bw / 2, -48, bw, 152, 22)
    g.clip()
    const paint = g.createLinearGradient(-bw / 2, 0, bw / 2, 0)
    const edge = 0.5 * (1 - sweep)
    paint.addColorStop(0, 'rgba(255,205,170,1)')
    paint.addColorStop(clamp(0.06 + edge * 0.1), 'rgba(255,180,140,0.5)')
    paint.addColorStop(0.5, 'rgba(90,40,25,0.05)')
    paint.addColorStop(clamp(0.94 - edge * 0.1), 'rgba(255,180,140,0.5)')
    paint.addColorStop(1, 'rgba(255,205,170,1)')
    g.globalAlpha = 1 - sweep
    g.fillStyle = paint
    g.fillRect(-bw / 2, -48, bw, 152)
    g.restore()
  }
  line(g, [[-391, 68], [-371, 68]], '#d9d2ce', 2)
  line(g, [[-381, 58], [-381, 78]], '#d9d2ce', 2)
  face(p, 20, 400)
  const label = `${model}  ${mode}`
  const lw = g.measureText(label).width
  say(p, label, 330 - lw, 70, 20, '#cfc6c1', 400, SANS, 'left')
  line(g, [[338, 67], [343, 73], [348, 67]], '#cfc6c1', 1.8)
  sendButton(p, 386, 69, 40, accent, 0.1)
  if (said) say(p, said, -380, -6, 30, '#f2ecea', 400, SANS, 'left')
  if (at > 0.7 && (said.length < text.length || Math.floor(at * 3) % 2 === 0)) line(g, [[caret - 372 + (said ? 0 : -6), -24], [caret - 372 + (said ? 0 : -6), 12]], '#e8a583', 2.5)
  g.restore()
})

// ---------- 5. Enviar ----------
DRAW['gl-send'] = stage((p) => {
  const { g, t } = p
  const [accent] = colorsOf(p)
  ground(p, NIGHT)
  const flash = Math.max(0, 1 - Math.abs(t - 0.9) / 0.13)
  // El destello abre desde los lados.
  if (flash > 0) {
    const paint = g.createLinearGradient(-W / 2, 0, W / 2, 0)
    paint.addColorStop(0, `rgba(255,208,166,${flash})`)
    paint.addColorStop(0.16, `rgba(214,128,80,${flash * 0.8})`)
    paint.addColorStop(0.42, 'rgba(20,10,10,0)')
    paint.addColorStop(0.58, 'rgba(20,10,10,0)')
    paint.addColorStop(0.84, `rgba(214,128,80,${flash * 0.8})`)
    paint.addColorStop(1, `rgba(255,208,166,${flash})`)
    g.fillStyle = paint
    g.fillRect(p.left, p.top, p.W, p.H)
  }
  const pop = overshoot(phase(t, 0.06, 0.3))
  const side = mixed(150, 96, expoInOut(phase(t, 0.35, 0.4))) * pop
  const after = t > 1.05 ? 0.62 : 1
  g.globalAlpha = after
  sendButton(p, 0, -8, side, flash > 0.4 ? '#ffd6b0' : t > 0.55 && t < 0.8 ? '#ee9a72' : accent, 0.1 + flash * 0.5 + (t > 0.55 ? 0.12 : 0), t < 1.05)
  g.globalAlpha = 1
  const press = t > 0.62 && t < 0.8 ? 6 : 0
  hand(p, mixed(90, 12, expoOut(phase(t, 0.1, 0.35))), mixed(120, 6 + press, expoOut(phase(t, 0.1, 0.35))), 66)
})

// ---------- 6. El código que brilla ----------
DRAW['gl-code'] = stage((p) => {
  const { g, t, b } = p
  const [accent] = colorsOf(p)
  warmth(p, accent, 1.4)
  const lines = (b.second ?? '').split('\n')
  const shown = typed(lines.join('\n'), t, 0.05, 1.95).split('\n')
  // Se aleja mientras se escribe: de letra grande a toda la pantalla.
  const z = mixed(1.9, 0.9, expoOut(phase(t, 0, 2.1)))
  const cy = mixed(-190, -6, expoOut(phase(t, 0, 2)))
  g.save()
  g.scale(z, z)
  g.translate(0, -cy)
  const hot = 1 - phase(t, 0.3, 0.45)
  const color = hot > 0.5 ? '#ffb184' : '#f4ecea'
  g.shadowColor = hot > 0.05 ? '#ff7a3d' : '#ffd9cc'
  g.shadowBlur = (8 + hot * 8) * p.s
  face(p, 21, 400)
  g.fillStyle = color
  shown.forEach((row, i) => g.fillText(row, -235, -252 + i * 26))
  g.restore()
})

// ---------- 7. Dos palabras grandes ----------
DRAW['gl-words'] = stage((p) => {
  const { g, t, b } = p
  const [accent] = colorsOf(p)
  ground(p, '#080403')
  const [first = '', second = ''] = rows(b.second)
  haze(p, mixed(-520, -300, phase(t, 0, 1.3)), 260, 520, 330, '#c24a12', 0.38)
  const SECOND = 0.75
  if (t < SECOND) {
    const word = typed(first, t, 0, 0.5) || first.slice(0, 1)
    haze(p, 0, 0, 240, 150, accent, 0.28)
    g.shadowColor = t < 0.25 ? '#ff9a6a' : '#fff2ea'
    g.shadowBlur = 24 * p.s
    say(p, word, 0, 0, 104, t < 0.2 ? '#f2a67c' : '#f6ece6', 500, SERIF)
    return
  }
  haze(p, 0, 0, 260, 150, '#f0b8a0', 0.22)
  const k = expoOut(phase(t, SECOND, 0.25))
  g.globalAlpha = k
  g.scale(1.12 - 0.12 * k, 1.12 - 0.12 * k)
  g.shadowColor = '#ffd8c4'
  g.shadowBlur = (30 - 20 * phase(t, 1, 0.2)) * p.s
  say(p, second, 0, 0, 104, '#fbf1ea', 500, SERIF)
})

DRAW['gl-mark'] = stage((p) => {
  const [accent] = colorsOf(p)
  ground(p, '#0b0402')
  haze(p, -240, 220, 560, 360, '#7a2a08', 0.34)
  spark(p, 0, 0, 108 * overshoot(phase(p.t, 0, 0.3)), accent, 10, (1 - expoOut(phase(p.t, 0, 0.5))) * 1.6)
})

// ====================  Preguntas sin fin  ====================

DRAW['gl-terms'] = stage((p) => {
  const { g, t, b } = p
  ground(p, '#070405')
  haze(p, 0, -20, 340, 220, '#a08070', 0.12)
  const dot = (x: number, y: number) => {
    haze(p, x, y, 70, 70, '#ff4a5a', 0.3)
    box(g, x - 4, y - 4, 8, 8, 1, '#ffb8be')
  }
  if (t < 0.18) {
    const terms = rows(b.second)
    const spots: [number, number, string][] = [[-135, -62, '#fff0dc'], [100, -62, '#e8a08a'], [-55, 70, '#8a8286'], [10, 36, '#f2dcc0']]
    dot(-330, 22)
    spots.forEach(([x, y, color], i) => {
      if (t < i * 0.03) return
      g.shadowColor = color
      g.shadowBlur = 14 * p.s
      say(p, terms[i] ?? '', x, y, 34, color, 600, MONOF)
      g.shadowBlur = 0
    })
    return
  }
  const word = b.title.text
  const left = 'ABXZ@#%&'
  const settled = clamp((t - 0.2) / 0.18)
  const shown = [...word].map((c, i) => (i < settled * word.length ? c : left[Math.floor(hash(i * 7 + Math.floor(t * 24)) * left.length)])).join('')
  g.shadowColor = '#d8d0ff'
  g.shadowBlur = 18 * p.s
  say(p, shown, 0, -6, 52, '#f4f1f6', 500, MONOF)
  g.shadowBlur = 0
  const w = wide(p, word, 52, 500, MONOF)
  dot(w / 2 + 18, -34)
  if (t > 0.4) dot(-w / 2 - 14, 22)
})

/** Los puntos encendidos que rodean la pregunta. */
function dots(p: Space, t: number, alpha: number, color: string): void {
  const { g } = p
  if (alpha <= 0) return
  const step = 36
  const open = mixed(0.55, 1.15, phase(t, 0, 0.7))
  for (let x = -W / 2 + 14; x < W / 2; x += step)
    for (let y = -H / 2 + 14; y < H / 2; y += step) {
      const far = Math.hypot(x / (W / 2), y / (H / 2))
      const ring = clamp((far - open + 0.35) * 2)
      const n = hash(Math.round(x * 7 + y * 13) + Math.floor(t * 9) * 3)
      const a = alpha * ring * (n > 0.45 ? n : 0.1)
      if (a < 0.04) continue
      g.globalAlpha = a
      g.fillStyle = color
      g.fillRect(x - 3, y - 3, 6, 6)
    }
  g.globalAlpha = 1
}

DRAW['gl-whatif'] = stage((p) => {
  const { g, t, b } = p
  const glowColor = '#d8f21f'
  ground(p, '#030300')
  if (t < 0.2) {
    // Franjas rotas antes de que se lea nada.
    if (t > 0.06) {
      for (let i = 0; i < 16; i++) {
        const n = hash(i * 17 + Math.floor(t * 30))
        g.globalAlpha = 0.25 + n * 0.6
        g.fillStyle = i % 4 === 0 ? '#2a3cff' : glowColor
        g.fillRect(-220 + hash(i) * 300 + n * 60, -200 + i * 26, 40 + n * 130, 6 + n * 12)
      }
      g.globalAlpha = 1
    }
    return
  }
  const [first = '', second = ''] = rows(b.second)
  const fade = 1 - phase(t, 0.52, 0.25)
  dots(p, t - 0.2, fade, glowColor)
  haze(p, 0, 0, 360, 240, glowColor, 0.5 * fade)
  const size = 88
  const w1 = wide(p, first, size, 500)
  const rest = t < 0.42 ? '' : t < 0.52 ? '$' : second
  const w2 = rest ? wide(p, ` ${second}`, size, 500) : 0
  const x = -(w1 + w2) / 2
  const draw = () => {
    g.shadowColor = glowColor
    g.shadowBlur = 60 * fade * p.s
    say(p, first, x, 0, size, t < 0.34 ? '#eaff3a' : '#fbffe8', 500, SANS, 'left')
    if (rest) say(p, ` ${rest}`, x + w1, 0, size, rest === '$' ? '#eaff3a' : '#f6ffd0', rest === '$' ? 700 : 500, SANS, 'left')
    g.shadowBlur = 0
  }
  if (t < 0.32) torn(p, draw, 60, Math.floor(t * 30), -60, 120)
  else draw()
})

DRAW['gl-money'] = stage((p) => {
  const { g, t, b } = p
  ground(p, '#000000')
  const [label = '', amount = '', day = '', note = '', action = ''] = rows(b.second)
  const k = expoOut(phase(t, 0, 0.35))
  const glitch = t > 0.55
  const draw = () => {
    g.save()
    g.scale(1.14 - 0.14 * k, 1.14 - 0.14 * k)
    if (k < 0.98) g.filter = `blur(${(1 - k) * 14 * p.s}px)`
    haze(p, 0, 0, 420, 340, '#0f7a22', 0.4)
    const paint = g.createLinearGradient(-190, -190, 190, 190)
    paint.addColorStop(0, '#0d5a16')
    paint.addColorStop(0.45, '#073a0d')
    paint.addColorStop(1, '#020c04')
    g.beginPath()
    g.roundRect(-185, -190, 370, 370, 46)
    g.fillStyle = paint
    g.fill()
    haze(p, 90, -40, 200, 220, '#1ea82e', 0.34)
    say(p, label, 0, -138, 24, '#cfe8d2', 400)
    const aw = wide(p, amount, 138, 600)
    say(p, '$', -aw / 2 - 20, -86, 56, '#ffffff', 600)
    say(p, amount, 14, -56, 138, '#ffffff', 600)
    say(p, day, 0, 40, 24, '#cfe8d2', 400)
    say(p, note, 0, 96, 20, '#d4e6d6', 400)
    haze(p, 0, 172, 170, 40, '#35d655', 0.7)
    box(g, -152, 122, 304, 48, 24, '#f4f6f4')
    say(p, typed(action, t, 0.1, 0.45), 0, 147, 22, '#10180f', 600)
    g.restore()
  }
  if (glitch) torn(p, draw, 70 * phase(t, 0.55, 0.1), Math.floor(t * 30), -200, 400)
  else draw()
})

// ---------- La caja azul ----------
function mic(p: Space, x: number, y: number, s: number, color: string): void {
  const { g } = p
  box(g, x - s * 0.2, y - s * 0.55, s * 0.4, s * 0.72, s * 0.2, color)
  g.strokeStyle = color
  g.lineWidth = s * 0.11
  g.beginPath()
  g.arc(x, y - s * 0.12, s * 0.36, 0.1, Math.PI - 0.1)
  g.stroke()
  line(g, [[x, y + s * 0.24], [x, y + s * 0.5]], color, s * 0.11)
}

DRAW['gl-blue'] = stage((p) => {
  const { g, t, b } = p
  ground(p, '#000206')
  const [mode = ''] = rows(b.second)
  const text = b.title.text
  if (t < 0.12) {
    for (let i = 0; i < 12; i++) {
      const n = hash(i * 31 + Math.floor(t * 30))
      g.globalAlpha = 0.2 + n * 0.5
      g.fillStyle = '#0b2c9a'
      g.fillRect(-330 + n * 90, -70 + i * 12, 420 + n * 200, 10)
    }
    g.globalAlpha = 1
    haze(p, 0, 0, 520, 220, '#0a3ac0', 0.4)
    return
  }
  const said = typed(text, t, 0.85, 1.7)
  const tw = wide(p, said, 28, 400)
  const z = mixed(1, 1.5, expoInOut(phase(t, 0.45, 0.35))) * mixed(1, 0.84, expoInOut(phase(t, 1.62, 0.2)))
  const follow = expoInOut(phase(t, 0.45, 0.4))
  const cx = mixed(0, Math.max(-260, Math.min(150, -350 + tw + 60)), follow)
  g.save()
  g.scale(z, z)
  g.translate(-cx, -follow * 10)
  haze(p, 0, 0, 660, 270, '#0a52f0', 0.62)
  g.save()
  g.shadowColor = 'rgba(30,100,255,0.9)'
  g.shadowBlur = 70 * p.s
  box(g, -400, -68, 800, 136, 24, '#02030a')
  g.restore()
  box(g, -400, -68, 800, 136, 24, '#02030a', 'rgba(60,110,255,0.16)', 1.5)
  line(g, [[-372, 36], [-354, 36]], '#e8ecf6', 2.4)
  line(g, [[-363, 27], [-363, 45]], '#e8ecf6', 2.4)
  for (let i = 0; i < 2; i++) {
    const y = 31 + i * 11
    line(g, [[-334, y], [-312, y]], '#c9d0e0', 2)
    circle(g, i ? -318 : -328, y, 3.4, '#02030a', '#c9d0e0', 1.8)
  }
  const press = phase(t, 1.68, 0.2)
  box(g, 256, 20, 72, 32, 10, undefined, 'rgba(200,215,255,0.35)', 1.4)
  say(p, mode, 292, 37, 18, '#e4e9f5', 400)
  mic(p, 366, 34, 24, '#e8ecf6')
  if (said) say(p, said, -372, -22, 28, '#f1f3fa', 400, SANS, 'left')
  if (t > 0.3 && (said.length < text.length || Math.floor(t * 3) % 2 === 0)) {
    const x = -370 + tw
    lit(p, '#2f7bff', 14, () => line(g, [[x + 4, -42], [x + 4, -2]], '#3d86ff', 3.5))
  }
  // El dedo de luz que pulsa «Rápido».
  if (press > 0) {
    haze(p, mixed(230, 292, press), mixed(62, 38, press), 52, 36, '#4a8cff', 0.9)
    box(g, mixed(212, 274, press), mixed(54, 30, press), 34, 15, 8, 'rgba(140,190,255,0.9)')
  }
  g.restore()
})

DRAW['gl-sleep'] = stage((p) => {
  const { g, t, b } = p
  const flash = Math.max(0, 1 - Math.abs(t - 0.1) / 0.14)
  ground(p, '#05031a')
  haze(p, 0, 40, 560, 330, '#2a1670', 0.34)
  if (flash > 0) {
    g.globalAlpha = flash * 0.75
    ground(p, '#8b87a8')
    g.globalAlpha = 1
  }
  const k = overshoot(phase(t, 0, 0.35))
  g.save()
  g.scale(0.85 + 0.15 * k, 0.85 + 0.15 * k)
  haze(p, -30, 0, 330, 120, '#5a1cff', 0.75)
  haze(p, 52, 0, 160, 86, '#c41cff', 0.8)
  box(g, -190, -52, 380, 104, 52, 'rgba(30,18,80,0.42)', 'rgba(255,255,255,0.16)', 1.5)
  say(p, b.title.text, -78, 2, 62, '#ffffff', 500)
  // La perilla con la luna.
  const x = mixed(70, 140, expoInOut(phase(t, 0.05, 0.3)))
  circle(g, x, 0, 66, 'rgba(255,255,255,0.03)', 'rgba(255,255,255,0.28)', 1.4)
  circle(g, x, 0, 46, 'rgba(120,110,200,0.16)', 'rgba(255,255,255,0.12)', 1)
  g.save()
  g.translate(x, 0)
  g.rotate(-0.35)
  g.beginPath()
  g.arc(0, 0, 24, -Math.PI / 2, Math.PI / 2)
  g.quadraticCurveTo(30, 0, 0, -24)
  g.fillStyle = '#ffffff'
  lit(p, '#cfd6ff', 16, () => g.fill())
  g.restore()
  g.restore()
})

DRAW['gl-sell'] = stage((p) => {
  const { g, t, b } = p
  ground(p, '#000000')
  const [first = '', second = ''] = rows(b.second)
  const size = mixed(66, 58, phase(t, 0, 0.5))
  const w1 = wide(p, `${first} `, size, 500)
  const w2 = wide(p, second, size, 700)
  const x = -(w1 + w2) / 2
  const red = expoOut(phase(t, 0.2, 0.2))
  haze(p, x + w1 + w2 / 2, 0, 190, 110, red > 0.5 ? '#d00000' : '#d8d0e0', 0.16)
  g.shadowColor = '#ffffff'
  g.shadowBlur = 12 * (1 - red) * p.s
  say(p, `${first} `, x, 0, size, '#e8e6ea', 500, SANS, 'left')
  g.shadowColor = '#ff1a1a'
  g.shadowBlur = 20 * red * p.s
  say(p, second, x + w1, 0, size, red > 0.5 ? '#e81010' : '#ffffff', 700, SANS, 'left')
})

DRAW['gl-questions'] = stage((p) => {
  const { g, t, b } = p
  ground(p, '#010208')
  const blue = expoOut(phase(t, 0.15, 0.5))
  haze(p, 120, 220, 760, 420, '#0a2a8a', 0.42 * blue)
  const size = mixed(76, 58, expoOut(phase(t, 0, 0.6)))
  g.globalAlpha = clamp(0.4 + t * 3)
  say(p, b.title.text, 0, -6, size, '#eef0f6', 500)
  g.globalAlpha = 1
  const bubbles: [number, number, number, number, number][] = [
    // [centro x, centro y, letra, desde x, cuándo]
    [-350, -150, 31, -760, 0.15], [350, 94, 31, 780, 0.22], [-330, 266, 52, -900, 0.18],
  ]
  const texts = rows(b.second)
  bubbles.forEach(([x, y, fs, from, at], i) => {
    const k = expoOut(phase(t, at, 0.5))
    if (k <= 0) return
    const px = mixed(from, x + t * 14 * (i === 1 ? -1 : 1), k)
    const text = texts[i] ?? ''
    const w = wide(p, text, fs, 500) + fs * 1.6
    haze(p, px, y, w * 0.75, fs * 2.6, '#0a50ff', 0.3)
    box(g, px - w / 2, y - fs * 1.02, w, fs * 2.04, fs * 1.02, '#0a55f5')
    say(p, text, px, y + 2, fs, '#ffffff', 500)
  })
})

/** El cierre: un anillo con punto, sobre negro y después sobre claro. */
DRAW['gl-endmark'] = stage((p) => {
  const { g, t } = p
  const light = t >= 2.3
  ground(p, light ? '#f2f0f2' : '#000000')
  const side = mixed(150, 100, expoOut(phase(t, 0, 2.2))) * (light ? 0.9 : 1)
  if (!light) box(g, -side * 0.72, -side * 0.72, side * 1.44, side * 1.44, 4, '#070607')
  const color = light ? '#12002a' : '#f6f4f8'
  if (ownLogo(g, p.b.title.graphic, 0, 0, side * 0.82)) return
  circle(g, 0, 0, side * 0.33, undefined, color, side * 0.1)
  circle(g, 0, 0, side * 0.1, color)
})
