/** Las piezas de model/kit-architect.ts, en un cuadro de 1280×720 con el origen en su centro. */
import { unit } from './parts'
import { box, circle, fit, flat, glow, line, measure, pair, soft, wordmark, wordmarkBox, wrap, write, type Space } from './agents'
import { clamp, DRAW, hash, icon, rgba, TAU, type Brush } from './elements'
import { pictures, sized } from './pictures'
import { counted, expoInOut, expoOut, mixed, overshoot, phase, pointer, rows } from './stage'
import { sampleOf, picture } from './samples'
import { PEOPLE as SAMPLE, portrait, text as clipped } from './realui'

/** Como `piece`, pero para un diseño apaisado. */
export const wide = (draw: (p: Space) => void) => (b: Brush) => {
  const k = Math.min(b.frame.w / 1280, b.frame.h / 720)
  b.g.save()
  b.g.scale(k, k)
  const m = b.g.getTransform()
  draw({ g: b.g, b, t: b.t, s: Math.hypot(m.a, m.b), left: b.frame.x / k, top: b.frame.y / k, W: b.frame.w / k, H: b.frame.h / k })
  b.g.restore()
}

export const MONO = '"Cascadia Mono", Consolas, monospace'

export function card(p: Space, x: number, y: number, w: number, h: number, fill: string, r = 16, shadow = 22): void {
  soft(p, shadow, 'rgba(20,20,30,0.16)')
  box(p.g, x, y, w, h, r, fill)
  flat(p.g)
}

/** Una foto de la biblioteca recortada para llenar el hueco; sin fotos propias, una de ejemplo. */
export function photo(p: Space, i: number, x: number, y: number, w: number, h: number, r = 14): void {
  return unit(() => {
    const { g, b } = p
    const list = b.title.graphic?.images ?? []
    const image = list.length ? picture(list[i % list.length]) : sampleOf(b.title.graphic!.kind, i)
    g.save()
    g.beginPath()
    g.roundRect(x, y, w, h, r)
    g.clip()
    if (image) {
      const scale = Math.max(w / image.width, h / image.height)
      const m = g.getTransform()
      g.drawImage(sized(image, image.width * scale * Math.hypot(m.a, m.b)), x + (w - image.width * scale) / 2, y + (h - image.height * scale) / 2, image.width * scale, image.height * scale)
    } else {
      const tones = [['#c9a27e', '#6d4c3d'], ['#8fa3b8', '#2f3e52'], ['#b6b08f', '#4d4a36'], ['#c58f8f', '#5a2f38']][i % 4]
      const fill = g.createLinearGradient(x, y, x + w, y + h)
      fill.addColorStop(0, tones[0])
      fill.addColorStop(1, tones[1])
      g.fillStyle = fill
      g.fillRect(x, y, w, h)
      circle(g, x + w / 2, y + h * 0.4, Math.min(w, h) * 0.17, 'rgba(255,255,255,0.35)')
      box(g, x + w * 0.22, y + h * 0.62, w * 0.56, h * 0.6, w * 0.28, 'rgba(255,255,255,0.3)')
    }
    g.restore()
  })
}

/** Cuadro de degradado suave, como una muestra de pintura. */
export function swatch(p: Space, x: number, y: number, side: number, a: string, z: string): void {
  return unit(() => {
    const { g, t } = p
    g.save()
    g.beginPath()
    g.rect(x, y, side, side)
    g.clip()
    g.fillStyle = a
    g.fillRect(x, y, side, side)
    glow(g, x + side * (0.5 + 0.3 * Math.sin(t * 0.8 + x)), y + side * (0.5 + 0.3 * Math.cos(t * 0.6 + y)), side * 0.8, z, 0.95)
    glow(g, x + side * 0.2, y + side * 0.9, side * 0.5, '#ffffff', 0.35)
    g.restore()
  })
}

DRAW['ar-map'] = wide((p) => {
  const { g, t, b } = p
  const list = rows(b.second).slice(0, 10)
  const grow = expoInOut(phase(t, 1.85, 0.5))
  const labels = phase(t, 2.15, 0.4)
  // Primero las dos barras, que se separan y dejan paso al nombre.
  const bars = 1 - phase(t, 0.7, 0.25)
  if (bars > 0) for (const side of [-1, 1]) box(g, side * mixed(9, 60, expoInOut(phase(t, 0.55, 0.4))) - 4, -17, 8, 34, 1, rgba(b.ink, bars * phase(t, 0, 0.2)))
  g.globalAlpha = phase(t, 0.85, 0.25) * (1 - phase(t, 1.8, 0.25))
  write(p, b.title.text, 0, 0, 30, b.ink)
  for (const side of [-1, 1]) box(g, side * mixed(110, 420, expoOut(phase(t, 0.85, 0.8))) - 3, -3, 6, 6, 1, b.ink)
  g.globalAlpha = 1
  const away = expoInOut(phase(t, 3.75, 0.45))
  const size = mixed(8, 190, grow) + 1300 * away
  if (grow > 0) photo(p, 1, -size / 2, -size / 2, size, size, 0)
  list.forEach((name, i) => {
    const side = i % 2 ? 1 : -1
    const row = Math.floor(i / 2) - (Math.ceil(list.length / 2) - 1) / 2
    const k = expoOut(phase(t, 2.15 + i * 0.08, 0.4))
    if (k <= 0) return
    const x = side * (260 + 70 * hash(i + 2) + (1 - k) * 80)
    const y = row * 112 + (hash(i) - 0.5) * 40
    g.globalAlpha = k * labels * (1 - away)
    box(g, side < 0 ? x - 4 : x - 12, y - 4, 8, 8, 1, b.ink)
    g.font = `500 15px ${MONO}`
    g.textAlign = side < 0 ? 'right' : 'left'
    g.textBaseline = 'middle'
    g.fillStyle = b.ink
    g.fillText(name.toUpperCase(), x + side * 16, y)
  })
})

DRAW['ar-mark'] = wide((p) => {
  const { g, t, b } = p
  const [brand = '', product = '', extra = ''] = pair(b.title.text)
  const open = expoInOut(phase(t, 0.9, 0.6))
  if (open < 1) {
    const k = overshoot(phase(t, 0, 0.5))
    g.save()
    g.globalAlpha = 1 - open
    g.scale(k * (1 + open), k * (1 + open))
    card(p, -48, -48, 96, 96, b.panel, 22, 30)
    box(g, -13, -17, 8, 34, 1, b.ink)
    box(g, 5, -17, 8, 34, 1, b.ink)
    g.restore()
  }
  if (open <= 0) return
  g.globalAlpha = open
  const main = `${brand}|${product}`
  const move = expoInOut(phase(t, 1.9, 0.5))
  // La marca se aparta lo justo para que el nombre del producto quepa a su derecha.
  const made = wordmarkBox(p, main, 560)
  const gap = made.size * 0.32
  const extraWide = extra ? measure(p, extra, made.size, 300) : 0
  const aside = extra ? ((extraWide + gap) / 2) * move : 0
  g.save()
  g.translate(-aside, 0)
  wordmark(p, main, b.ink, 0, 1, 560)
  g.restore()
  if (extra && move > 0) {
    g.globalAlpha = move
    const shown = extra.slice(0, Math.ceil(extra.length * phase(t, 2, 0.8)))
    write(p, shown, -made.left - aside + gap, 0, made.size, b.accent, 300, 'left')
  }
})

DRAW['ar-chip'] = wide((p) => {
  const { g, t, b } = p
  const text = b.title.text
  const count = clamp((t - 0.8) / 1.35) * text.length
  const out = expoInOut(phase(t, 1.2, 0.4))
  // Empieza muy cerca de la etiqueta y se aleja hasta verse la caja entera.
  const zoom = mixed(2.3, 1, out)
  g.translate(mixed(560, 0, out), mixed(150, 0, out))
  g.scale(zoom, zoom)
  const k = overshoot(phase(t, 0, 0.45))
  if (k <= 0) return
  g.scale(mixed(0.9, 1, k), mixed(0.9, 1, k))
  card(p, -340, -105, 680, 210, b.panel, 26, 40)
  const chip = measure(p, b.second, 21) + 90
  box(g, -312, -80, chip, 44, 12, undefined, rgba(b.ink, 0.16))
  icon(p.b, 'circle-user-round', -290, -58, 22, b.ink, 1.8)
  write(p, b.second, -268, -57, 21, b.ink, 500, 'left')
  icon(p.b, 'x', -312 + chip - 22, -58, 16, rgba(b.ink, 0.5), 2)
  const size = fit(p, text, 28, 620)
  const shown = text.slice(0, Math.floor(count))
  write(p, shown, -308, 8, size, b.ink, 400, 'left')
  if (count < text.length) box(g, -304 + measure(p, shown, size, 400), -10, 2.5, 36, 1, b.accent)
  write(p, '@', -296, 68, 32, b.ink)
  circle(g, 298, 68, 24, '#0b0b0c')
  icon(p.b, 'arrow-up', 298, 68, 24, '#ffffff', 2.4)
  const go = phase(t, 1.5, 1)
  if (go > 0) pointer(p.b, 'flecha', mixed(430, 304, expoInOut(go)), mixed(190, 74, expoInOut(go)), 0.7, t > 2.65 ? 1 - phase(t, 2.65, 0.3) : 0)
})

DRAW['ar-board'] = wide((p) => {
  const { g, t, b } = p
  const list = rows(b.second)
  const drift = 1 + 0.06 * t
  g.scale(drift, drift)
  const panel = (x: number, y: number, w: number, h: number, at: number, draw: () => void, fill = b.panel) => {
    const k = expoOut(phase(t, at, 0.5))
    if (k <= 0) return
    g.save()
    g.globalAlpha = k
    g.translate(0, 50 * (1 - k))
    card(p, x, y, w, h, fill, 14, 30)
    draw()
    g.restore()
  }
  panel(-590, -300, 430, 250, 0, () => {
    // Un diagrama de nodos.
    for (const [x, y, i] of [[-560, -260, 0], [-420, -190, 1], [-300, -270, 2], [-300, -130, 3]] as const) {
      box(g, x, y, 110, 52, 8, '#26262b', 'rgba(255,255,255,0.14)')
      write(p, ['Saludo', 'Verificar', 'Agendar', 'Transferir'][i], x + 12, y + 18, 15, b.ink, 700, 'left')
      write(p, ['Inicio', 'Cuenta', 'Cita', 'Persona'][i], x + 12, y + 37, 12, rgba(b.ink, 0.55), 400, 'left')
    }
    for (const [a, z] of [[[-450, -234], [-420, -164]], [[-310, -164], [-300, -244]], [[-310, -164], [-300, -104]]]) line(g, [a as [number, number], z as [number, number]], rgba(b.accent, 0.7), 2)
  })
  panel(-590, -20, 430, 320, 0.15, () => {
    write(p, b.title.text, -560, 20, 28, b.ink, 700, 'left')
    list.forEach((name, i) => {
      const on = phase(t, 0.6 + i * 0.2, 0.2)
      box(g, -560, 62 + i * 44, 40, 22, 11, rgba(b.accent, 0.25 + 0.75 * on))
      circle(g, -549 + 18 * on, 73 + i * 44, 8, '#ffffff')
      write(p, name, -505, 74 + i * 44, 19, b.ink, 400, 'left')
    })
  })
  panel(-120, -200, 330, 200, 0.3, () => {
    icon(p.b, 'circle-user-round', -92, -168, 22, b.accent, 1.8)
    write(p, 'Resumen de la llamada', -58, -168, 15, b.ink, 700, 'left')
    ;['Pide cambiar la fecha de su cita', 'Prefiere el jueves por la tarde', 'Confirmó su número de contacto', 'Quedó agendada a las 4:00 p. m.', 'Satisfacción: 5 de 5'].forEach((value, i) => {
      g.globalAlpha = phase(t, 0.6 + i * 0.12, 0.4)
      write(p, value, -90, -132 + i * 25, 14, rgba(b.ink, 0.75), 400, 'left')
    })
    g.globalAlpha = 1
  })
  panel(250, -280, 360, 560, 0.2, () => {
    for (let i = 0; i < 5; i++) {
      const [name, message, time] = SAMPLE[i]
      portrait(g, i, 288, -232 + i * 100, 20)
      write(p, name, 318, -244 + i * 100, 16, b.ink, 700, 'left')
      clipped(g, message, 318, -220 + i * 100, 14, rgba(b.ink, 0.65), 400, 'left', 276)
      write(p, `Llamada de ${2 + i} min · ${time}`, 318, -198 + i * 100, 12, rgba(b.ink, 0.4), 400, 'left')
    }
  })
  panel(-120, 40, 320, 160, 0.5, () => {
    ;['Reuniendo datos', 'Leyendo transcripciones', 'Buscando patrones'].forEach((name, i) => {
      circle(g, -92, 74 + i * 42, 9, t > 1 + i * 0.35 ? '#111111' : '#d6d6d6')
      write(p, name, -70, 75 + i * 42, 18, '#141416', 500, 'left')
    })
  }, '#ffffff')
})

DRAW['ar-insight'] = wide((p) => {
  const { g, t, b } = p
  const [title = '', detail = '', reply = ''] = rows(b.second)
  g.translate(0, -90 * expoInOut(phase(t, 2, 0.8)))
  g.globalAlpha = phase(t, 0, 0.3)
  icon(p.b, 'clock', -360, -150, 20, rgba(b.ink, 0.5), 1.8)
  write(p, 'Pensó 1 s', -340, -149, 19, rgba(b.ink, 0.5), 500, 'left')
  const count = clamp((t - 0.2) / 1.2) * b.title.text.length
  let left = count
  wrap(p, b.title.text, 28, 640).forEach((value, i) => {
    write(p, value.slice(0, Math.max(0, Math.floor(left))), -370, -105 + i * 40, 28, b.ink, 500, 'left')
    left -= value.length + 1
  })
  const k = expoOut(phase(t, 1.4, 0.5))
  g.globalAlpha = k
  box(g, -370, -10 + 20 * (1 - k), 560, 100, 14, '#efeeec', rgba(b.ink, 0.1))
  write(p, title, -345, 22 + 20 * (1 - k), 22, b.ink, 700, 'left')
  write(p, detail, -345, 58 + 20 * (1 - k), fit(p, detail, 19, 510), rgba(b.ink, 0.65), 500, 'left')
  const answer = overshoot(phase(t, 2.4, 0.5))
  if (answer <= 0) return
  g.globalAlpha = clamp(answer)
  const lines = wrap(p, reply, 22, 500)
  const h = lines.length * 32 + 90
  card(p, -170, 120 + 30 * (1 - answer), 560, h, b.panel, 18, 36)
  lines.forEach((value, i) => write(p, value, -142, 152 + i * 32 + 30 * (1 - answer), 22, b.ink, 500, 'left'))
  ;['WhatsApp', 'CRM'].forEach((name, i) => {
    const x = -142 + i * 150
    const y = 120 + h - 50 + 30 * (1 - answer)
    box(g, x, y, 134, 34, 9, undefined, rgba(b.ink, 0.18))
    icon(p.b, i ? 'database' : 'message-circle', x + 22, y + 17, 17, b.ink, 1.8)
    write(p, name, x + 40, y + 18, 17, b.ink, 500, 'left')
  })
})

DRAW['ar-icongrid'] = wide((p) => {
  const { g, t, b } = p
  const names = rows(b.second)
  const every = Math.max(0.2, b.title.graphic?.interval ?? 0.45)
  const at = Math.floor(t / every)
  const grow = expoOut(phase(t, 0, 0.6))
  const side = 44
  for (const v of [-1, 1]) {
    line(g, [[p.left, v * side], [p.left + p.W * grow, v * side]], rgba(b.ink, 0.12))
    line(g, [[v * side, p.top], [v * side, p.top + p.H * grow]], rgba(b.ink, 0.12))
    for (const w of [-1, 1]) box(g, v * side - 3, w * side - 3, 6, 6, 1, b.ink)
  }
  const k = overshoot(phase(t - at * every, 0, 0.28))
  box(g, -side + 6, -side + 6, side * 2 - 12, side * 2 - 12, 14, rgba(b.accent, 0.14))
  g.save()
  g.scale(k, k)
  icon(p.b, names[at % Math.max(1, names.length)] ?? 'message-circle', 0, 0, 40, b.accent, 2)
  g.restore()
})

DRAW['ar-approve'] = wide((p) => {
  const { g, t, b } = p
  const k = overshoot(phase(t, 0, 0.4))
  g.scale(k, k)
  const press = t > 0.9 && t < 1.15 ? 1 - Math.abs(t - 1.02) / 0.13 : 0
  const w = measure(p, b.title.text, 34, 600) + 80
  write(p, b.second, -w / 2 - 20, 0, 34, b.ink, 500, 'right')
  g.save()
  g.translate(w / 2, 0)
  g.scale(1 - 0.07 * press, 1 - 0.07 * press)
  box(g, -w / 2, -42, w, 84, 18, '#18181a')
  write(p, b.title.text, 0, 1, 34, '#ffffff', 600)
  g.restore()
  const go = expoInOut(phase(t, 0.35, 0.6))
  pointer(p.b, 'flecha', mixed(460, w / 2 + 30, go), mixed(240, 14, go), 1.2, press)
})

const FRAMES: [x: number, y: number, w: number, h: number, kind: 'foto' | 'color' | 'trama'][] = [
  [-420, -150, 200, 300, 'foto'], [60, 0, 150, 150, 'color'], [-80, -330, 220, 140, 'trama'], [330, -230, 150, 210, 'color'], [250, 90, 200, 150, 'foto'],
  [-600, 130, 150, 190, 'color'], [-230, 190, 180, 130, 'foto'], [500, -60, 190, 240, 'foto'], [-620, -300, 220, 150, 'foto'], [20, 220, 200, 120, 'trama'],
]

DRAW['ar-gallery'] = wide((p) => {
  const { g, t, b } = p
  const talk = rows(b.second)
  const out = mixed(1.9, 0.92, expoInOut(phase(t, 0.2, 3.4)))
  g.translate(mixed(300, 0, expoInOut(phase(t, 0.2, 2.4))), 0)
  g.scale(out, out)
  let shot = 0
  FRAMES.forEach(([x, y, w, h, kind], i) => {
    const k = expoOut(phase(t, i * 0.18, 0.5))
    if (k <= 0) return
    g.save()
    g.globalAlpha = k
    g.translate(0, 40 * (1 - k))
    if (kind === 'foto') photo(p, shot++, x, y, w, h)
    else if (kind === 'color') {
      // Una llamada en curso: la cara y el teléfono.
      const side = Math.min(w, h)
      portrait(g, i, x + side / 2, y + side / 2, side / 2)
      circle(g, x + side * 0.82, y + side * 0.82, 20, '#2fbf5b')
      icon(p.b, 'phone', x + side * 0.82, y + side * 0.82, 18, '#ffffff', 2.4)
    } else photo(p, i + 3, x, y, w, h)
    g.restore()
  })
  talk.slice(0, 3).forEach((text, i) => {
    const k = overshoot(phase(t, 0.9 + i * 0.5, 0.4))
    if (k <= 0) return
    const [x, y] = [[-130, -90], [-120, 40], [170, -120]][i]
    const w = measure(p, text, 18) + 36
    g.save()
    g.translate(x, y)
    g.scale(k, k)
    card(p, -w / 2, -23, w, 46, b.panel, 14, 18)
    write(p, text, 0, 1, 18, b.ink)
    g.restore()
  })
})

DRAW['ar-scan'] = wide((p) => {
  const { g, t, b } = p
  const r = mixed(320, 210, expoOut(phase(t, 0, 1.4)))
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * TAU + t * (0.18 + (i % 3) * 0.07)
    const far = r * (0.85 + 0.4 * hash(i))
    circle(g, Math.cos(a) * far * 1.25, Math.sin(a) * far * 0.8, 2 + hash(i + 3) * 2, rgba(b.ink, 0.35 + 0.65 * Math.max(0, Math.sin(t * 3 + i))))
  }
  const w = measure(p, b.title.text, 26, 400)
  const light = ((t * 0.7) % 1.4) / 1.4
  const paint = g.createLinearGradient(-w / 2, 0, w / 2, 0)
  paint.addColorStop(0, rgba(b.ink, 0.35))
  paint.addColorStop(clamp(light), b.ink)
  paint.addColorStop(clamp(light + 0.2), rgba(b.ink, 0.35))
  g.globalAlpha = phase(t, 0.3, 0.4)
  write(p, b.title.text, 0, 0, 26, b.ink, 400)
  g.fillStyle = paint
  g.fillText(b.title.text, 0, 0)
})

DRAW['ar-doc'] = wide((p) => {
  const { g, t, b } = p
  const [summary = '', ...sections] = rows(b.second)
  g.translate(0, -60 * expoInOut(phase(t, 0.8, 1.4)))
  const k = expoOut(phase(t, 0, 0.5))
  g.globalAlpha = k
  card(p, -380, -280 + 40 * (1 - k), 760, 600, b.panel, 16, 30)
  write(p, b.title.text, -348, -240, 28, b.ink, 700, 'left')
  write(p, summary, -348, -198, fit(p, summary, 19, 690), rgba(b.ink, 0.65), 500, 'left')
  sections.slice(0, 4).forEach((row, i) => {
    const [name, change = '', tag = ''] = pair(row)
    const show = expoOut(phase(t, 0.4 + i * 0.3, 0.4))
    if (show <= 0) return
    g.globalAlpha = show
    const y = -150 + i * 112
    line(g, [[-348, y], [348, y]], rgba(b.ink, 0.1))
    icon(p.b, ['wrench', 'box', 'message-circle', 'shield-check'][i], -336, y + 32, 20, b.ink, 1.8)
    write(p, name, -314, y + 33, 21, b.ink, 700, 'left')
    const w = measure(p, change, 18) + 26
    box(g, -340, y + 58, w, 34, 8, rgba(i % 2 ? b.accent : '#444444', 0.12))
    write(p, change, -327, y + 76, 18, i % 2 ? b.accent : b.ink, 500, 'left')
    if (tag) write(p, tag, -340 + w + 18, y + 76, 18, b.accent, 600, 'left')
  })
})

DRAW['ar-proposals'] = wide((p) => {
  const { g, t, b } = p
  const list = rows(b.second).map(pair)
  const k = expoOut(phase(t, 0, 0.5))
  g.globalAlpha = k
  const h = 150 + list.length * 66
  card(p, -450, -h / 2 + 40 * (1 - k), 900, h, b.panel, 16, 30)
  write(p, b.title.text, -420, -h / 2 + 48, 36, b.ink, 600, 'left')
  line(g, [[-420, -h / 2 + 92], [420, -h / 2 + 92]], rgba(b.ink, 0.12))
  list.forEach(([name, kind = '', state = ''], i) => {
    const show = expoOut(phase(t, 0.5 + i * 0.3, 0.4))
    if (show <= 0) return
    g.globalAlpha = show
    const y = -h / 2 + 128 + i * 66 + 14 * (1 - show)
    write(p, name, -420, y, fit(p, name, 20, 520, 600), b.ink, 600, 'left')
    for (const [value, x, color] of [[kind, 150, '#6a6fd0'], [state, 300, '#c98a12']] as const) {
      if (!value) continue
      box(g, x, y - 16, measure(p, value, 17) + 24, 32, 8, rgba(color, 0.14))
      write(p, value, x + 12, y + 1, 17, color, 600, 'left')
    }
    line(g, [[-420, y + 33], [420, y + 33]], rgba(b.ink, 0.07))
  })
})

const TILES: [x: number, y: number, kind: 'color' | 'panel' | 'blanco'][] = [
  [-3, -1.5, 'panel'], [-2, -1.5, 'color'], [-1, -1.5, 'blanco'], [0, -1.5, 'color'], [1, -1.5, 'panel'], [2, -1.5, 'blanco'],
  [-3, -0.5, 'color'], [-2, -0.5, 'blanco'], [-1, -0.5, 'color'], [0, -0.5, 'panel'], [1, -0.5, 'color'], [2, -0.5, 'panel'],
  [-3, 0.5, 'blanco'], [-2, 0.5, 'color'], [-1, 0.5, 'panel'], [0, 0.5, 'color'], [1, 0.5, 'blanco'], [2, 0.5, 'color'],
]

DRAW['ar-mosaic'] = wide((p) => {
  const { g, t, b } = p
  const labels = rows(b.second)
  const side = 232
  const away = expoInOut(phase(t, 2.2, 0.8))
  let panels = 0
  TILES.forEach(([col, row, kind], i) => {
    const k = expoOut(phase(t, hash(i) * 0.7, 0.5))
    // Al final solo se queda el centro.
    const keep = Math.abs(col + 0.5) < 1 && Math.abs(row) < 1
    const alpha = k * (keep ? 1 : 1 - away)
    if (alpha <= 0.01) return
    g.save()
    g.globalAlpha = alpha
    const x = col * side + 3 - 30 * (t / 3)
    const y = row * side + 3 + 40 * (1 - k)
    if (kind === 'color') photo(p, i, x, y, side - 6, side - 6, 4)
    else if (kind === 'panel') {
      box(g, x, y, side - 6, side - 6, 4, '#18181b')
      write(p, labels[panels++ % Math.max(1, labels.length)] ?? '', x + 16, y + 30, 15, b.ink, 600, 'left')
      SAMPLE.slice(i % 3, (i % 3) + 4).forEach(([name, message], n) => {
        g.globalAlpha = alpha * phase(t, 0.5 + n * 0.12, 0.4)
        portrait(g, i + n, x + 30, y + 66 + n * 40, 13)
        clipped(g, name, x + 50, y + 59 + n * 40, 12, b.ink, 700, 'left', side - 70)
        clipped(g, message, x + 50, y + 75 + n * 40, 11, rgba(b.ink, 0.6), 400, 'left', side - 70)
      })
      g.globalAlpha = alpha
    } else photo(p, i + 5, x, y, side - 6, side - 6, 4)
    g.restore()
  })
})

/** Orbe de color con luz suave. */
export function bead(p: Space, x: number, y: number, r: number, a: string, z: string): void {
  return unit(() => {
    const { g, t } = p
    if (r <= 1) return
    g.save()
    g.beginPath()
    g.arc(x, y, r, 0, TAU)
    g.clip()
    g.fillStyle = z
    g.fillRect(x - r, y - r, r * 2, r * 2)
    glow(g, x + Math.cos(t * 0.9) * r * 0.4, y + r * 0.35 + Math.sin(t * 0.7) * r * 0.2, r * 1.2, a, 0.95)
    glow(g, x - r * 0.3, y - r * 0.4 + Math.sin(t) * r * 0.1, r * 0.8, '#ffffff', 0.7)
    g.restore()
  })
}

DRAW['ar-pill'] = wide((p) => {
  const { g, t, b } = p
  const open = expoInOut(phase(t, 0.7, 0.6))
  const size = 30
  const full = measure(p, b.title.text, size) + 104
  const r = mixed(70, 20, open) * overshoot(phase(t, 0, 0.45))
  if (open > 0) {
    const w = mixed(70, full, open)
    card(p, -w / 2, -34, w, 68, b.panel, 34, 30)
    g.save()
    g.beginPath()
    g.roundRect(-w / 2, -34, w, 68, 34)
    g.clip()
    g.globalAlpha = phase(t, 1, 0.3)
    write(p, b.title.text, -full / 2 + 74, 1, size, b.ink, 600, 'left')
    g.restore()
  }
  bead(p, mixed(0, -full / 2 + 40, open), 0, r, b.accent, '#f1d9e2')
})

DRAW['ar-attach'] = wide((p) => {
  const { g, t, b } = p
  const files = rows(b.second).slice(0, 4)
  const k = overshoot(phase(t, 0, 0.45))
  g.scale(mixed(0.9, 1, k), mixed(0.9, 1, k))
  const docked = (i: number) => expoInOut(phase(t, 4.5 + i * 0.4, 0.55))
  const attached = docked(0) > 0.9
  const text = b.title.text
  const lines = wrap(p, text, 22, 600, 400)
  const h = lines.length * 32 + (attached ? 168 : 104)
  card(p, -330, -h / 2, 660, h, b.panel, 22, 40)
  // Se escribe palabra a palabra, al ritmo de quien dicta.
  const said = text.split(/\s+/)
  const words = counted(b, said.length, () => clamp((t - 0.4) / 8) * said.length)
  let left = t < 0.4 ? 0 : said.slice(0, Math.ceil(words)).join(' ').length
  if (!words) write(p, 'Pide lo que necesites…', -300, -h / 2 + 40, 22, rgba(b.ink, 0.4), 400, 'left')
  lines.forEach((value, i) => {
    const shown = value.slice(0, Math.max(0, Math.floor(left)))
    // Lo que se está dictando se marca.
    if (left > 0 && left < value.length + 1) {
      const from = shown.lastIndexOf(' ') + 1
      box(g, -300 + measure(p, shown.slice(0, from), 22, 400), -h / 2 + 24 + i * 32 + (attached ? 70 : 0), measure(p, shown.slice(from), 22, 400) + 6, 30, 6, rgba(b.accent, 0.18))
    }
    write(p, shown, -300, -h / 2 + 40 + i * 32 + (attached ? 70 : 0), 22, b.ink, 400, 'left')
    left -= value.length + 1
  })
  write(p, '+', -296, h / 2 - 34, 34, b.ink, 300)
  write(p, 'Mantén para dictar', 168, h / 2 - 33, 16, rgba(b.ink, 0.45), 500, 'right')
  circle(g, 218, h / 2 - 34, 21, '#0b0b0c')
  box(g, 211, h / 2 - 41, 14, 14, 3, '#ffffff')
  circle(g, 270, h / 2 - 34, 21, '#0b0b0c')
  icon(p.b, 'arrow-up', 270, h / 2 - 34, 22, '#ffffff', 2.4)
  files.forEach((name, i) => {
    const start = 4 + i * 0.4
    if (t < start) return
    const to = docked(i)
    const x = mixed(-420 + i * 40, -300 + i * 66, to)
    const y = mixed(-260, -h / 2 + 18, to)
    card(p, x, y, 52, 62, name.toUpperCase().startsWith('D') ? '#1f6fd0' : b.accent, 8, 14)
    write(p, name.slice(0, 4).toUpperCase(), x + 26, y + 40, 15, '#ffffff', 700)
    if (to > 0 && to < 1) pointer(p.b, 'puno', x + 40, y + 48, 0.7)
  })
})

DRAW['ar-settings'] = wide((p) => {
  const { g, t, b } = p
  const [help = '', ...languages] = rows(b.second)
  const zoom = 1 + 0.1 * expoOut(phase(t, 0, 2))
  g.scale(zoom, zoom)
  g.globalAlpha = phase(t, 0, 0.3)
  write(p, b.title.text, -330, -170, 32, b.ink, 700, 'left')
  write(p, help, -330, -122, 22, rgba(b.ink, 0.55), 500, 'left')
  card(p, -330, -82, 660, languages.length * 70 + 10, b.panel, 14, 22)
  languages.forEach((row, i) => {
    const [name, tag = ''] = pair(row)
    const k = expoOut(phase(t, 0.3 + i * 0.2, 0.4))
    g.globalAlpha = k
    const y = -42 + i * 70
    circle(g, -294, y, 15, ['#d6455f', '#2b8fd6', '#2f9c6a', '#e0782a'][i % 4])
    const w = write(p, name, -264, y + 1, 23, b.ink, 500, 'left')
    if (tag) {
      box(g, -250 + w, y - 15, measure(p, tag, 16) + 22, 30, 8, '#efeeec')
      write(p, tag, -239 + w, y + 1, 16, rgba(b.ink, 0.6), 500, 'left')
    }
    icon(p.b, 'chevron-right', 300, y, 20, rgba(b.ink, 0.45), 2)
  })
})

DRAW['ar-prompt'] = wide((p) => {
  const { g, t, b } = p
  const out = expoInOut(phase(t, 1.6, 0.9))
  const zoom = mixed(1.35, 0.8, out)
  g.scale(zoom, zoom)
  g.globalAlpha = phase(t, 0, 0.3)
  write(p, b.title.text, -420, -220, 48, b.ink, 700, 'left')
  write(p, 'Instrucciones', -420, -156, 22, b.ink, 600, 'left')
  card(p, -420, -128, 840, 330, b.panel, 16, 24)
  let left = clamp((t - 0.2) / 2) * b.second.length
  wrap(p, b.second, 25, 780, 400).forEach((value, i) => {
    write(p, value.slice(0, Math.max(0, Math.floor(left))), -390, -88 + i * 40, 25, b.ink, 400, 'left')
    left -= value.length + 1
  })
  icon(p.b, 'sparkles', 388, -98, 24, rgba(b.ink, 0.55), 1.8)
})

DRAW['ar-standards'] = wide((p) => {
  const { g, t, b } = p
  const words = b.title.text.split(/\s+/).filter(Boolean)
  const size = fit(p, b.title.text, 54, 1000)
  let x = -measure(p, b.title.text, size) / 2
  words.forEach((word, i) => {
    // Cada palabra se enciende a su turno; las que faltan quedan apagadas.
    g.globalAlpha = mixed(0.25, 1, phase(t, 0.2 + i * 0.22, 0.3)) * phase(t, 0, 0.2) * (1 - 0.8 * phase(t, 1.8, 0.4))
    write(p, word, x, 0, size, b.ink, 500, 'left')
    x += measure(p, `${word} `, size)
  })
})

DRAW['ar-people'] = wide((p) => {
  const { g, t, b } = p
  const words = rows(b.second)
  const w = 372
  for (let i = 0; i < 3; i++) {
    const k = expoOut(phase(t, i * 0.14, 0.6))
    if (k <= 0) continue
    const x = (i - 1) * (w + 22) - w / 2
    const y = -330 + (1 - k) * (i % 2 ? -720 : 720)
    photo(p, i, x, y, w, 660, 12)
    const show = phase(t, 1.05 + i * 0.27, 0.2)
    g.globalAlpha = show
    write(p, words[i] ?? '', x + w / 2, 6 + 14 * (1 - show), 42, '#ffffff', 500)
    g.globalAlpha = 1
  }
})

DRAW['ar-wall'] = wide((p) => {
  const { g, t } = p
  const zoom = mixed(1.8, 0.86, expoOut(phase(t, 0, 1.6)))
  g.scale(zoom, zoom)
  let n = 0
  for (let col = -3; col <= 3; col++)
    for (let row = -2; row <= 2; row++) {
      const w = 190
      const h = 236
      photo(p, n++, col * (w + 18) - w / 2, row * (h + 18) - h / 2 + (col % 2 ? 110 : 0) - t * 30 * (col % 2 ? -1 : 1), w, h, 8)
    }
})

DRAW['ar-connect'] = wide((p) => {
  const { g, t, b } = p
  const list = rows(b.second)
  const every = Math.max(0.35, b.title.graphic?.interval ?? 1)
  const at = Math.floor(t / every)
  const move = expoOut(phase(t - at * every, 0, 0.35))
  const first = measure(p, b.title.text, 36, 400)
  const value = list[at % Math.max(1, list.length)] ?? ''
  const w = measure(p, value, 36, 600)
  const total = first + 110 + w
  g.globalAlpha = phase(t, 0, 0.3)
  write(p, b.title.text, -total / 2, 0, 36, b.ink, 400, 'left')
  line(g, [[-total / 2 + first + 26, 0], [-total / 2 + first + 26 + 58 * move, 0]], rgba(b.ink, 0.45), 1.6)
  g.beginPath()
  g.rect(-total / 2 + first + 100, -34, w + 20, 68)
  g.clip()
  g.globalAlpha = move
  write(p, value, -total / 2 + first + 110, 40 * (1 - move), 36, b.ink, 600, 'left')
})

DRAW['ar-improve'] = wide((p) => {
  const { g, t, b } = p
  const [left = '', right = ''] = pair(b.title.text)
  const grow = expoInOut(phase(t, 1, 1.2))
  const r = mixed(75, 150, grow) * overshoot(phase(t, 0, 0.5))
  const gap = r + 44
  const show = phase(t, 0.2, 0.4)
  g.globalAlpha = show
  write(p, left, -mixed(300, gap, show), 0, 34, b.ink, 500, 'right')
  write(p, right, mixed(300, gap, show), 0, 34, b.ink, 500, 'left')
  g.globalAlpha = 1
  bead(p, 0, 0, r, b.accent, b.panel)
})

DRAW['ar-dots'] = wide((p) => {
  const { g, t, b } = p
  const grow = expoOut(phase(t, 0, 1))
  const R = 380 * mixed(0.7, 1, grow)
  // Puntos repartidos sobre una esfera que gira despacio.
  for (let i = 0; i < 620; i++) {
    const y = 1 - (2 * (i + 0.5)) / 620
    const far = Math.sqrt(1 - y * y)
    const a = i * 2.39996 + t * 0.25
    const x = Math.cos(a) * far
    const z = Math.sin(a) * far
    circle(g, x * R, y * R * 0.92, 1.4 + (z + 1) * 0.8, rgba(b.ink, (0.04 + 0.14 * (z + 1)) * grow))
  }
  g.globalAlpha = phase(t, 0.3, 0.4)
  const size = fit(p, b.title.text, 38, 760)
  box(g, -measure(p, b.title.text, size) / 2 - 26, -34, measure(p, b.title.text, size) + 52, 68, 34, 'rgba(243,240,239,0.82)')
  write(p, b.title.text, 0, 1, size, b.ink)
})

