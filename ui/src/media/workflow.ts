/** Las piezas «wf-» de model/kit-launches.ts: un flujo de trabajo sobre llamas. */
import { box, circle, flat, glow, measure, pair, soft, write, type Space } from './agents'
import { wide } from './architect'
import { DRAW, hash, rgba, TAU } from './elements'
import { markGlass } from './kit'
import { arrow, mark, pop, words } from './launchkit'
import { unit } from './parts'
import { expoIn, expoInOut, expoOut, mixed, overshoot, phase } from './stage'
import { phoneAt, portrait, type Point } from './realui'

/** La ficha de cristal con un nudo de anillos: el símbolo del asistente. */
function knot(p: Space, x: number, y: number, side: number, color: string, turn = 0): void {
  return unit(() => {
    const { g } = p
    if (side <= 1) return
    soft(p, side * 0.3, 'rgba(0,0,0,0.3)')
    box(g, x - side / 2, y - side / 2, side, side, side * 0.26, 'rgba(255,255,255,0.22)')
    flat(g)
    box(g, x - side / 2, y - side / 2, side, side, side * 0.26, undefined, 'rgba(255,255,255,0.8)', side * 0.03)
    for (let i = 0; i < 6; i++) {
      const a = turn + (i * TAU) / 6
      circle(g, x + Math.cos(a) * side * 0.16, y + Math.sin(a) * side * 0.16, side * 0.14, undefined, color, side * 0.035)
    }
  })
}

const cursor = (p: Space, x: number, y: number) => arrow(p, x, y, 0.55, ['rgba(255,255,255,0.12)', 'rgba(255,255,255,0.3)'])

DRAW['wf-title'] = wide((p) => {
  const { g, t, b } = p
  const [lead = '', name = ''] = pair(b.title.text)
  const size = 52
  const k = pop(p, 1, 0.45)
  const side = 96 * k
  const gap = mixed(14, 122, expoOut(phase(t, 1, 0.4)))
  const lw = measure(p, lead, size, 600)
  const nw = measure(p, name, size, 600)
  const zoom = mixed(0.8, 1.08, expoOut(phase(t, 0, 2.3)))
  g.scale(zoom, zoom)
  const x = -(lw + gap + nw) / 2
  g.globalAlpha = phase(t, 0, 0.25)
  write(p, lead, x, 0, size, b.ink, 600, 'left')
  g.globalAlpha = phase(t, 0.12, 0.3)
  write(p, name, x + lw + gap, 0, size, b.accent, 600, 'left')
  g.globalAlpha = 1
  knot(p, x + lw + gap / 2, 0, side, '#dff0ff', t)
  if (t > 1.5) cursor(p, x + lw + gap / 2 + 24, mixed(80, 28, expoOut(phase(t, 1.5, 0.4))))
})

DRAW['wf-tray'] = wide((p) => {
  const { g, t, b } = p
  const rise = expoOut(phase(t, 0, 0.55))
  g.translate(0, (1 - rise) * -430)
  const tilt = 0.16 + 0.03 * Math.sin(t * 1.4)
  // La bandeja: un trapecio de cristal.
  unit(() => {
    const top = 470 - tilt * 300
    const corners: [number, number][] = [
      [-top, -150],
      [top, -150],
      [520, 190],
      [-520, 190],
    ]
    g.beginPath()
    corners.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
    g.closePath()
    g.lineJoin = 'round'
    g.fillStyle = 'rgba(255,255,255,0.12)'
    g.fill()
    g.strokeStyle = 'rgba(255,255,255,0.75)'
    g.lineWidth = 4
    g.stroke()
    markGlass(g, -520, -150, 1040, 340, 0, corners)
  })
  const float = Math.sin(t * 2.4) * 5
  glow(g, 0, -80, 110, '#b06aff', 0.6)
  unit(() => {
    portrait(g, 0, 0, -80 + float, 54)
    circle(g, 0, -80 + float, 54, undefined, '#a95cff', 6)
  })
  portrait(g, 3, -150, -92 - float, 26)
  portrait(g, 7, 115, -130 + float, 18)
  knot(p, 0, 40, 130 * overshoot(phase(t, 0.1, 0.45)), '#dff0ff', t)
  for (let i = 0; i < 6; i++) {
    const x = [-330, -220, -125, 125, 225, 330][i]
    portrait(g, i + 1, x, 112, 27 * overshoot(phase(t, 0.25 + i * 0.05, 0.35)))
    write(p, ['Lucía', 'Mario', 'Paula', 'Elena', 'Iván', 'Carla'][i], x, 154, 15, '#ffffff', 600)
  }
  cursor(p, 70 + Math.sin(t * 1.7) * 18, 76 + Math.cos(t * 2.1) * 10)
})

DRAW['wf-ask'] = wide((p) => {
  const { g, t, b } = p
  const list = b.title.text.split(/\s+/)
  const size = 56
  const full = b.title.text
  const w = measure(p, full, size, 500)
  const first = list[0] ?? ''
  const fw = measure(p, first, size, 500)
  const open = expoOut(phase(t, 0.2, 0.3))
  const x = mixed(-fw / 2, -w / 2, open)
  const swell = mixed(0.7, 1.05, expoOut(phase(t, 0, 1.2)))
  g.scale(swell, swell)
  glow(g, 0, 10, 240, '#ffb04a', 0.55 * phase(t, 0, 0.3) * (1 - phase(t, 0.8, 0.4)))
  g.shadowColor = '#ffffff'
  g.shadowBlur = 26 * p.s * (1 - phase(t, 0.5, 0.5))
  write(p, first, x, mixed(24, 0, expoOut(phase(t, 0, 0.3))), size, b.ink, 500, 'left')
  g.globalAlpha = open
  write(p, list.slice(1).join(' '), x + fw + measure(p, ' ', size, 500), 0, size, b.ink, 500, 'left')
  g.globalAlpha = 1
  g.shadowBlur = 0
  g.shadowColor = 'transparent'
})

DRAW['wf-phones'] = wide((p) => {
  const { g, t, b } = p
  const magic = t >= 0.75
  const size = 40
  const leave = expoIn(phase(t, 1.75, 0.5))
  g.globalAlpha = 1 - leave
  if (!magic) write(p, b.second || 'Solo pide', 0, 0, size, b.ink, 500)
  else words(p, b.title.text, 0, size, b.ink, 0.75, 0.05, 500, undefined, 8)
  g.globalAlpha = 1
  const come = 1 - expoOut(phase(t, 0, 0.55))
  const far = 1 + come * 1.3 + leave * 1.8
  const s = (x: number, y: number): Point => [x * far, y * far]
  g.save()
  g.rotate(leave * 0.5)
  // Cada teléfono con su aplicación: correo, mensajes, billetera y calendario.
  phoneAt(g, [s(-590, -330), s(-380, -265), s(-380, 265), s(-590, 330)], 'correo')
  phoneAt(g, [s(380, -265), s(590, -330), s(590, 330), s(380, 265)], 'mensajes')
  phoneAt(g, [s(-185, -700), s(185, -700), s(150, -150), s(-150, -150)], 'billetera')
  if (t < 1.75) phoneAt(g, [s(-150, 150), s(150, 150), s(190, 720), s(-190, 720)], 'calendario')
  g.restore()
  // El calendario se levanta enorme y pasa de largo.
  const pass = phase(t, 1.75, 1.2)
  if (pass > 0) {
    g.save()
    g.translate(mixed(0, -900, expoIn(pass)), mixed(330, -20, expoOut(pass)))
    g.rotate(mixed(0, 0.45, pass))
    const k = mixed(1, 1.5, expoOut(pass))
    phoneAt(g, [[-150 * k, -200 * k], [170 * k, -230 * k], [190 * k, 440 * k], [-170 * k, 420 * k]], 'calendario')
    g.restore()
  }
})

const STEPS: [number, number][] = [[0, 0.18], [0.25, 0.72], [0.5, 0.88], [0.75, 0.96], [1, 0.99], [1.25, 1]]

DRAW['wf-progress'] = wide((p) => {
  const { g, t, b } = p
  let at = STEPS[0][1]
  for (let i = 0; i < STEPS.length - 1; i++) {
    const [from, v] = STEPS[i]
    const [to, w] = STEPS[i + 1]
    if (t >= from) at = mixed(v, w, expoOut(phase(t, from, to - from)))
  }
  // Las estelas amarillas.
  const streak = phase(t, 0.5, 0.4)
  if (streak > 0)
    unit(() => {
      for (let i = 0; i < 9; i++) {
        g.beginPath()
        g.moveTo(-320 + i * 22, 430)
        g.bezierCurveTo(-60 + i * 14, 130 + i * 26, 270, 90 + i * 24, mixed(-100, p.left + p.W + 60, streak), 40 + i * 22 + Math.sin(t * 5 + i) * 6)
        g.strokeStyle = rgba(i % 3 === 0 ? '#ffffff' : b.accent, 0.35 + 0.45 * hash(i))
        g.lineWidth = 4 + 8 * hash(i + 3)
        g.stroke()
      }
    })
  const end = mixed(-190, 350, at)
  const h = 150
  const left = p.left - 120
  unit(() => {
    markGlass(g, left, -h / 2, end - left, h, h / 2)
    box(g, left, -h / 2, end - left, h, h / 2, 'rgba(255,255,255,0.16)')
    box(g, left, -h / 2, end - left, h, h / 2, undefined, 'rgba(255,255,255,0.7)', 3)
    box(g, left, -h / 2 + 8, end - left - 40, h * 0.28, h * 0.14, 'rgba(255,255,255,0.12)')
  })
  const total = b.title.graphic?.value ?? 100
  write(p, `${Math.round(at * total)}%`, end - 105, 2, 64, b.ink, 500)
})

DRAW['wf-unleash'] = wide((p) => {
  const { g, t, b } = p
  const list = b.title.text.split(/\s+/)
  const tail = list.length > 2 ? list.pop()! : ''
  const lead = list.join(' ')
  const size = 44
  const full = `${lead} ${tail}`.trim()
  const w = measure(p, full, size, 500)
  const lw = measure(p, lead, size, 500)
  const open = expoInOut(phase(t, 0.7, 0.3))
  const x = mixed(-lw / 2, -w / 2, open)
  const zoom = mixed(0.92, 1.06, phase(t, 0, 1.5))
  g.scale(zoom, zoom)
  g.globalAlpha = phase(t, 0.2, 0.2)
  write(p, list[0] ?? '', x, 0, size, b.ink, 500, 'left')
  g.globalAlpha = phase(t, 0.32, 0.22)
  write(p, list.slice(1).join(' '), x + measure(p, `${list[0] ?? ''} `, size, 500), 0, size, b.ink, 500, 'left')
  g.globalAlpha = open
  write(p, tail, x + lw + measure(p, ' ', size, 500), 0, size, b.ink, 500, 'left')
  g.globalAlpha = 1
})

DRAW['wf-logo'] = wide((p) => {
  const { g, t, b } = p
  const flip = phase(t, 0.45, 0.08)
  if (flip > 0) {
    g.globalAlpha = flip
    g.fillStyle = '#d6ecf7'
    g.fillRect(p.left, p.top, p.W, p.H)
    g.globalAlpha = 1
  }
  const k = overshoot(phase(t, 0, 0.4))
  mark(p, 0, 0, 110 * k, flip > 0.5 ? [b.panel, b.panel] : [b.accent, '#e8e8ee'])
  if (flip > 0.5)
    unit(() => {
      g.save()
      g.rotate(Math.PI / 4)
      box(g, -22, -22, 44, 44, 11, '#d6ecf7')
      g.restore()
    })
})
