/** Más piezas para motion graphics: palabras, cifras, ventanas, avisos y decoración animada. */
import { back, card, clamp, dot, DRAW, hash, icon, line, out, over, partial, plain, rect, rgba, shadow, smooth, TAU, text, wrap, type Brush } from './elements'
import { appear, bounce, elastic, face, idle, lines, photo, photoCount, rounded, slide, spaced, spring, wrapIndex } from './kit'

const room = (b: Brush) => Math.min(b.frame.w * 0.92, 1500)
const words = (b: Brush) => b.title.text.trim().split(/\s+/).filter(Boolean)
const font = (b: Brush, size: number, weight = 800) => {
  b.g.font = `${weight} ${size}px "DM Sans Variable", "DM Sans", "Segoe UI", sans-serif`
}
/** El tamaño con el que un texto cabe en `max`. */
const fit = (b: Brush, value: string, size: number, max: number) => {
  font(b, size)
  const wide = b.g.measureText(value).width
  return wide > max ? (size * max) / wide : size
}
const soft = (b: Brush, draw: () => void) => {
  shadow(b, 22, 'rgba(0,0,0,0.5)', 8)
  draw()
  plain(b)
}

// ---------- palabras ----------

DRAW['mo-slam'] = (b) => {
  const all = words(b)
  const each = Math.max(0.25, b.title.graphic?.interval ?? 0.55)
  const i = Math.min(all.length - 1, Math.floor(b.t / each))
  const value = (all[i] ?? '').toUpperCase()
  const age = b.t - i * each
  const size = fit(b, value, 260, room(b))
  const p = out(age / 0.22)
  const s = 2.6 - 1.6 * p
  b.g.save()
  const shake = age < 0.35 ? (0.35 - age) * 40 : 0
  b.g.translate(Math.sin(age * 90) * shake, Math.cos(age * 70) * shake)
  b.g.scale(s, s)
  b.g.globalAlpha *= clamp(age * 8)
  soft(b, () => text(b, value, 0, 0, size, i % 2 ? b.accent : b.panel, 800))
  b.g.restore()
}

DRAW['mo-stackwords'] = (b) => {
  const all = words(b).slice(0, 6)
  const size = Math.min(170, 760 / Math.max(1, all.length))
  all.forEach((word, i) => {
    b.g.save()
    b.g.translate(0, (i - (all.length - 1) / 2) * size * 1.08)
    if (appear(b, i, 0, 0.22, i % 2 ? 'derecha' : 'izquierda')) {
      const value = word.toUpperCase()
      const used = fit(b, value, size, room(b) - 60)
      const wide = b.g.measureText(value).width
      const box = i === all.length - 1
      if (box) rect(b, -wide / 2 - 30, -used * 0.56, wide + 60, used * 1.1, rounded(b, 24), b.accent)
      soft(b, () => text(b, value, 0, 4, used, box ? over(b.accent) : b.panel, 800))
    }
    b.g.restore()
  })
}

DRAW['mo-bouncy'] = (b) => {
  const letters = Array.from(b.title.text)
  const size = fit(b, b.title.text, 160, room(b))
  font(b, size)
  let x = -b.g.measureText(b.title.text).width / 2
  letters.forEach((letter, i) => {
    font(b, size)
    const wide = b.g.measureText(letter).width
    const p = (b.t - i * 0.05) / 0.8
    if (p > 0) {
      b.g.save()
      b.g.translate(x + wide / 2, -(1 - bounce(p)) * 420 + (p > 1 ? Math.sin(b.t * 4 - i * 0.5) * 9 : 0))
      // Se aplasta al tocar el suelo.
      const squash = p > 0.36 && p < 0.5 ? 1 - Math.sin(((p - 0.36) / 0.14) * Math.PI) * 0.22 : 1
      b.g.scale(2 - squash, squash)
      soft(b, () => text(b, letter, 0, 0, size, i % 3 === 1 ? b.accent : b.panel, 800))
      b.g.restore()
    }
    x += wide
  })
}

DRAW['mo-elasticword'] = (b) => {
  const size = fit(b, b.title.text, 190, room(b) - 80)
  const p = elastic(b.t / 1.2)
  font(b, size)
  const wide = b.g.measureText(b.title.text).width
  b.g.save()
  b.g.scale(Math.max(0.01, p), Math.max(0.01, 2 - p))
  soft(b, () => text(b, b.title.text, 0, 0, size, b.panel, 800))
  b.g.restore()
  const sweep = out((b.t - 0.7) / 0.5)
  if (sweep > 0) {
    line(b, Array.from({ length: Math.max(2, Math.round(40 * sweep)) }, (_, i): [number, number] => [-wide / 2 + (i * wide) / 39, size * 0.68 + Math.sin(i * 0.55 + b.t * 5) * 11]), b.accent, 14)
  }
  if (b.second) {
    b.g.save()
    b.g.translate(0, size * 0.68 + 80)
    if (appear(b, 0, 1, 0, 'subir')) soft(b, () => text(b, b.second, 0, 0, 52, b.panel, 600))
    b.g.restore()
  }
}

DRAW['mo-wipe'] = (b) => {
  const size = fit(b, b.title.text, 150, room(b) - 140)
  font(b, size)
  const w = b.g.measureText(b.title.text).width + 80
  const h = size * 1.4
  const cover = smooth(b.t / 0.45)
  const leave = smooth((b.t - 0.5) / 0.45)
  if (b.t > 0.48) soft(b, () => text(b, b.title.text, 0, 4, size, b.panel, 800))
  rect(b, -w / 2 + w * leave, -h / 2, w * (cover - leave), h, rounded(b, 14), b.accent)
  if (b.second && b.t > 0.9) {
    b.g.save()
    b.g.globalAlpha *= out((b.t - 0.9) / 0.5)
    soft(b, () => text(b, b.second, 0, h / 2 + 52, 48, b.panel, 600))
    b.g.restore()
  }
}

DRAW['mo-rotator'] = (b) => {
  const options = lines(b.second)
  if (!options.length) options.push('rápido', 'fácil', 'bonito')
  const size = 104
  const { index, progress } = slide(b, 1.2, 0.4)
  font(b, size)
  const widths = options.map((o) => b.g.measureText(o).width)
  const widest = Math.max(...widths)
  const head = b.g.measureText(`${b.title.text} `).width
  const scale = Math.min(1, room(b) / (head + widest + 70))
  b.g.scale(scale, scale)
  const left = -(head + widest + 60) / 2
  b.g.save()
  if (appear(b, 0, 0, 0, 'subir')) soft(b, () => text(b, b.title.text, left, 0, size, b.panel, 800, 'left'))
  b.g.restore()
  const here = widths[wrapIndex(index, options.length)]
  const next = widths[wrapIndex(index + 1, options.length)]
  const w = here + (next - here) * progress + 60
  rect(b, left + head - 8, -size * 0.66, w, size * 1.28, rounded(b, 28), b.accent)
  b.g.save()
  b.g.beginPath()
  b.g.rect(left + head - 8, -size * 0.66, w, size * 1.28)
  b.g.clip()
  ;[0, 1].forEach((k) => text(b, options[wrapIndex(index + k, options.length)], left + head + 22, 4 + (k - progress) * size * 1.4, size, over(b.accent), 800, 'left'))
  b.g.restore()
}

DRAW['mo-karaoke'] = (b) => {
  const all = words(b)
  const each = Math.max(0.15, b.title.graphic?.interval ?? 0.38)
  const size = 78
  font(b, size)
  const space = b.g.measureText(' ').width + 8
  const rows: { word: string; w: number; i: number }[][] = [[]]
  let used = 0
  all.forEach((word, i) => {
    const w = b.g.measureText(word).width
    if (used + w > room(b) - 60 && rows.at(-1)!.length) {
      rows.push([])
      used = 0
    }
    rows.at(-1)!.push({ word, w, i })
    used += w + space
  })
  const now = Math.floor(b.t / each)
  rows.forEach((row, r) => {
    let x = -(row.reduce((s, c) => s + c.w + space, -space)) / 2
    const y = (r - (rows.length - 1) / 2) * size * 1.35
    for (const { word, w, i } of row) {
      const current = i === Math.min(now, all.length - 1)
      if (current) {
        const pop = back((b.t - i * each) / 0.2)
        rect(b, x - 14, y - size * 0.62, (w + 28) * Math.min(1.05, pop), size * 1.22, 18, b.accent)
      }
      font(b, size)
      soft(b, () => text(b, word, x, y + 3, size, current ? over(b.accent) : i < now ? b.panel : rgba(b.panel, 0.5), 800, 'left'))
      x += w + space
    }
  })
}

DRAW['mo-glitch'] = (b) => {
  const size = fit(b, b.title.text, 190, room(b))
  const burst = b.t % 1.6 < 0.28 || b.t < 0.4
  const jump = burst ? (hash(Math.floor(b.t * 24)) - 0.5) * 46 : 0
  b.g.save()
  b.g.globalCompositeOperation = 'lighter'
  text(b, b.title.text, -6 - jump, 0, size, '#ff003c', 800)
  text(b, b.title.text, jump * 0.4, 0, size, '#00ff85', 800)
  text(b, b.title.text, 6 + jump, 0, size, '#0066ff', 800)
  b.g.restore()
  if (!burst) return
  for (let i = 0; i < 6; i++) {
    const y = (hash(i + Math.floor(b.t * 18)) - 0.5) * size
    rect(b, -room(b) / 2 + hash(i * 3 + Math.floor(b.t * 12)) * room(b) * 0.5, y, room(b) * 0.4, 4 + hash(i) * 12, 0, rgba(b.accent, 0.65))
  }
}

// ---------- cifras y progreso ----------

DRAW['mo-odometer'] = (b) => {
  const value = Math.round(b.value || 125000)
  const digits = String(value).split('')
  const size = Math.min(210, room(b) / (digits.length + 1.6))
  const cell = size * 0.68
  const dots = Math.floor((digits.length - 1) / 3)
  let x = -(digits.length * cell + dots * cell * 0.4) / 2
  digits.forEach((digit, i) => {
    if (i && (digits.length - i) % 3 === 0) {
      text(b, '.', x + cell * 0.2, 0, size, b.panel, 800)
      x += cell * 0.4
    }
    const p = out((b.t - i * 0.09) / 1.5)
    const turns = Number(digit) + 10 * (1 + (i % 2))
    const position = turns * p
    b.g.save()
    b.g.beginPath()
    b.g.rect(x, -size * 0.56, cell, size * 1.12)
    b.g.clip()
    for (let k = Math.floor(position) - 1; k <= Math.floor(position) + 1; k++)
      if (k >= 0) soft(b, () => text(b, String(k % 10), x + cell / 2, (k - position) * size * 1.1, size, b.panel, 800))
    b.g.restore()
    x += cell
  })
  if (b.title.text) {
    b.g.save()
    b.g.translate(0, size * 0.86)
    if (appear(b, 0, 0.8, 0, 'subir')) soft(b, () => text(b, b.title.text, 0, 0, 52, b.accent, 700))
    b.g.restore()
  }
}

DRAW['mo-countring'] = (b) => {
  const from = Math.max(1, Math.round(b.value || 5))
  const left = Math.max(0, from - b.t)
  const whole = Math.ceil(left)
  const beat = 1 - (left % 1 || (left ? 1 : 0))
  b.g.lineWidth = 30
  b.g.lineCap = 'round'
  b.g.beginPath()
  b.g.arc(0, 0, 220, 0, TAU)
  b.g.strokeStyle = rgba(b.panel, 0.25)
  b.g.stroke()
  if (left > 0) {
    b.g.beginPath()
    b.g.arc(0, 0, 220, -Math.PI / 2, -Math.PI / 2 + (left / from) * TAU)
    b.g.strokeStyle = b.accent
    b.g.stroke()
  }
  b.g.save()
  const s = left > 0 ? 1 + 0.35 * (1 - out(beat * 2.5)) : back((b.t - from) / 0.4)
  b.g.scale(s, s)
  soft(b, () => (left > 0 ? text(b, String(whole), 0, 6, 220, b.panel, 800) : text(b, b.title.text || '¡Ya!', 0, 6, 110, b.accent, 800)))
  b.g.restore()
}

DRAW['mo-activity'] = (b) => {
  const values = lines(b.second).map((l) => l.split('|'))
  if (!values.length) values.push(['Ventas', '82'], ['Visitas', '64'], ['Clientes', '45'])
  const colors = [b.accent, '#37e8de', '#ff3d81']
  values.slice(0, 3).forEach(([name, amount = '50'], i) => {
    const r = 250 - i * spaced(b, 62)
    const p = smooth((b.t - i * 0.2) / 1.5) * clamp(Number(amount) / 100)
    b.g.lineWidth = 46
    b.g.lineCap = 'round'
    b.g.beginPath()
    b.g.arc(0, -60, r, 0, TAU)
    b.g.strokeStyle = rgba(colors[i], 0.22)
    b.g.stroke()
    if (p > 0.004) {
      b.g.beginPath()
      b.g.arc(0, -60, r, -Math.PI / 2, -Math.PI / 2 + p * TAU)
      b.g.strokeStyle = colors[i]
      b.g.stroke()
    }
    dot(b, -170, 250 + i * 52, 15, colors[i])
    soft(b, () => text(b, `${name}  ${Math.round(p * 100)} %`, -135, 252 + i * 52, 34, b.panel, 700, 'left'))
  })
  if (b.title.text) soft(b, () => text(b, b.title.text, 0, -58, 44, b.panel, 800))
}

DRAW['mo-roadmap'] = (b) => {
  const steps = lines(b.second).map((l) => l.split('|')).slice(0, 5)
  if (!steps.length) steps.push(['Idea', 'Semana 1'], ['Diseño', 'Semana 2'], ['Prueba', 'Semana 3'], ['Lanzamiento', 'Semana 4'])
  const vertical = b.frame.w < b.frame.h
  const length = vertical ? 700 : room(b) * 0.86
  const gap = length / Math.max(1, steps.length - 1)
  const at = (i: number): [number, number] => (vertical ? [-170, -length / 2 + i * gap] : [-length / 2 + i * gap, 0])
  const p = smooth((b.t - 0.2) / (steps.length * 0.55))
  line(b, [at(0), at(steps.length - 1)], rgba(b.panel, 0.3), 12)
  if (p > 0) line(b, partial([at(0), at(steps.length - 1)], p), b.accent, 12)
  steps.forEach(([name, when = ''], i) => {
    const [x, y] = at(i)
    b.g.save()
    b.g.translate(x, y)
    if (appear(b, i, 0.2, 0.5, 'elastico')) {
      shadow(b, 20)
      dot(b, 0, 0, 38, b.accent)
      plain(b)
      text(b, String(i + 1), 0, 3, 34, over(b.accent), 800)
      soft(b, () => {
        if (vertical) {
          text(b, name, 66, -18, 40, b.panel, 800, 'left')
          text(b, when, 66, 28, 28, b.panel, 500, 'left')
        } else {
          const up = i % 2 === 0 ? -1 : 1
          text(b, name, 0, up * 92, 36, b.panel, 800)
          text(b, when, 0, up * 134, 24, b.panel, 500)
        }
      })
    }
    b.g.restore()
  })
  if (b.title.text) soft(b, () => text(b, b.title.text, 0, vertical ? -length / 2 - 96 : -240, 54, b.panel, 800))
}

DRAW['mo-checklist'] = (b) => {
  const items = lines(b.second).slice(0, 6)
  if (!items.length) items.push('Grabar el video', 'Editar en minutos', 'Añadir música', 'Publicar')
  const w = Math.min(room(b) * 0.82, 780)
  const h = items.length * 108 + 150
  b.g.save()
  if (appear(b, 0, 0, 0, 'subir')) {
    card(b, w, h, rounded(b, 48))
    text(b, b.title.text, -w / 2 + 48, -h / 2 + 72, 46, b.ink, 800, 'left')
    items.forEach((value, i) => {
      const y = -h / 2 + 172 + i * 108
      const done = b.t - 0.8 - i * 0.55
      const pop = done > 0 ? 1 + 0.3 * Math.sin(clamp(done / 0.35) * Math.PI) : 1
      b.g.save()
      b.g.translate(-w / 2 + 78, y)
      b.g.scale(pop, pop)
      dot(b, 0, 0, 30, done > 0 ? b.accent : rgba(b.ink, 0.12))
      if (done > 0) line(b, partial([[-13, 1], [-4, 11], [14, -10]], done / 0.3), over(b.accent), 8)
      b.g.restore()
      const width = text(b, value, -w / 2 + 130, y + 2, 34, done > 0 ? rgba(b.ink, 0.6) : b.ink, 600, 'left')
      if (done > 0.15) line(b, [[-w / 2 + 128, y + 3], [-w / 2 + 128 + (width + 6) * out((done - 0.15) / 0.3), y + 3]], rgba(b.ink, 0.45), 4)
    })
  }
  b.g.restore()
}

// ---------- ventanas y pantallas ----------

DRAW['mo-browser'] = (b) => {
  const [url = 'www.tumarca.com'] = lines(b.second)
  const w = Math.min(room(b) * 0.92, 1200)
  const h = Math.min(w * 0.68, 760)
  b.g.save()
  idle(b, 0, 7)
  if (appear(b, 0, 0, 0, 'resorte')) {
    card(b, w, h, rounded(b, 30))
    ;['#ff5f57', '#febc2e', '#28c840'].forEach((color, i) => dot(b, -w / 2 + 42 + i * 38, -h / 2 + 42, 12, color))
    rect(b, -w / 2 + 170, -h / 2 + 18, w - 220, 50, 25, rgba(b.ink, 0.08))
    const typed = Array.from(url).slice(0, Math.max(0, Math.floor((b.t - 0.5) * 20))).join('')
    text(b, typed, -w / 2 + 196, -h / 2 + 45, 26, b.ink, 600, 'left')
    const loaded = (b.t - 0.5 - url.length / 20) / 0.5
    rect(b, -w / 2, -h / 2 + 82, w * clamp(loaded), 6, 3, b.accent)
    if (loaded > 0.6) {
      b.g.save()
      b.g.globalAlpha *= out((loaded - 0.6) / 0.6)
      const scroll = Math.max(0, b.t - 2.8) * 60
      b.g.beginPath()
      b.g.rect(-w / 2, -h / 2 + 90, w, h - 90)
      b.g.clip()
      b.g.translate(0, -Math.min(scroll, h * 0.5))
      photo(b, 0, 0, -h / 2 + 90 + h * 0.3, w - 60, h * 0.54, rounded(b, 22))
      text(b, b.title.text, -w / 2 + 34, -h / 2 + 90 + h * 0.57 + 48, 52, b.ink, 800, 'left')
      for (let i = 0; i < 3; i++) {
        const cw = (w - 110) / 3
        photo(b, i + 1, -w / 2 + 30 + cw / 2 + i * (cw + 25), -h / 2 + 90 + h * 0.57 + 100 + cw * 0.36, cw, cw * 0.72, rounded(b, 18))
      }
      b.g.restore()
    }
  }
  b.g.restore()
}

DRAW['mo-phonescroll'] = (b) => {
  const w = 430
  const h = 880
  b.g.save()
  idle(b)
  if (appear(b, 0, 0, 0, 'subir')) {
    shadow(b, 60, 'rgba(0,0,0,0.45)', 24)
    rect(b, -w / 2 - 14, -h / 2 - 14, w + 28, h + 28, 82, '#1b1c20')
    plain(b)
    rect(b, -w / 2, -h / 2, w, h, 70, b.panel)
    b.g.save()
    b.g.beginPath()
    b.g.roundRect(-w / 2, -h / 2, w, h, 70)
    b.g.clip()
    const scroll = smooth((b.t - 0.6) / 3.2) * 900
    for (let i = 0; i < 6; i++) {
      const y = -h / 2 + 110 + i * 430 - scroll
      face(b, i, -w / 2 + 56, y, 30)
      text(b, lines(b.second)[wrapIndex(i, Math.max(1, lines(b.second).length))] ?? b.title.text, -w / 2 + 100, y + 2, 26, b.ink, 800, 'left')
      photo(b, i, 0, y + 200, w - 30, 310, rounded(b, 26))
      ;['heart', 'message-circle', 'send'].forEach((name, k) => icon(b, name, -w / 2 + 46 + k * 62, y + 386, 34, b.ink, 2))
    }
    b.g.restore()
    rect(b, -66, -h / 2 + 16, 132, 36, 18, '#000000')
  }
  b.g.restore()
}

DRAW['mo-appgrid'] = (b) => {
  const names = lines(b.second)
  if (!names.length) names.push('camera', 'list-music', 'message-circle', 'map-pin', 'calendar', 'mail', 'shopping-bag', 'heart', 'settings')
  const shown = names.slice(0, 12)
  const columns = shown.length > 9 ? 4 : 3
  const side = 170
  const gap = spaced(b, 52)
  const colors = ['#ff5f6d', '#0a84ff', '#34c759', '#ff9f0a', '#af52de', '#ff2d55', '#5ac8fa', '#ffcc00', '#8e8e93']
  shown.forEach((name, i) => {
    const rows = Math.ceil(shown.length / columns)
    b.g.save()
    b.g.translate(((i % columns) - (columns - 1) / 2) * (side + gap), (Math.floor(i / columns) - (rows - 1) / 2) * (side + gap))
    if (appear(b, i, 0, 0.07, 'elastico')) {
      idle(b, i, 5)
      shadow(b, 30, 'rgba(0,0,0,0.35)', 12)
      rect(b, -side / 2, -side / 2, side, side, rounded(b, 46), colors[i % colors.length])
      plain(b)
      icon(b, name.trim(), 0, 0, side * 0.52, '#ffffff', 2)
    }
    b.g.restore()
  })
  if (b.title.text) soft(b, () => text(b, b.title.text, 0, -(Math.ceil(shown.length / columns) * (side + gap)) / 2 - 46, 52, b.panel, 800))
}

DRAW['mo-codewindow'] = (b) => {
  const code = (b.second || 'const video = crear()\nvideo.anadir(titulo)\nvideo.animar("rebote")\nawait video.exportar()').split('\n').slice(0, 9)
  const w = Math.min(room(b) * 0.9, 900)
  const h = code.length * 58 + 140
  b.g.save()
  if (appear(b, 0, 0, 0, 'resorte')) {
    shadow(b, 50, 'rgba(0,0,0,0.5)', 20)
    rect(b, -w / 2, -h / 2, w, h, rounded(b, 30), '#16181f')
    plain(b)
    ;['#ff5f57', '#febc2e', '#28c840'].forEach((color, i) => dot(b, -w / 2 + 40 + i * 36, -h / 2 + 40, 11, color))
    text(b, b.title.text, 0, -h / 2 + 42, 24, 'rgba(255,255,255,0.55)', 600)
    let budget = Math.max(0, Math.floor((b.t - 0.4) * 34))
    code.forEach((row, i) => {
      const shown = row.slice(0, budget)
      budget -= row.length
      b.g.font = '600 30px "Cascadia Code", Consolas, monospace'
      b.g.textAlign = 'left'
      b.g.textBaseline = 'middle'
      let x = -w / 2 + 90
      const y = -h / 2 + 112 + i * 58
      b.g.fillStyle = 'rgba(255,255,255,0.3)'
      b.g.fillText(String(i + 1), -w / 2 + 34, y)
      for (const part of shown.split(/(\s+|\(|\)|\.|"[^"]*"?)/).filter(Boolean)) {
        b.g.fillStyle = /^"/.test(part) ? '#9ece6a' : /^(const|let|await|return|function|if)$/.test(part) ? '#bb9af7' : /^[().]$/.test(part) ? '#7dcfff' : '#e6e9f2'
        b.g.fillText(part, x, y)
        x += b.g.measureText(part).width
      }
      if (budget <= 0 && budget > -row.length && Math.floor(b.t * 3) % 2 === 0) rect(b, x + 3, y - 20, 14, 40, 2, b.accent)
    })
  }
  b.g.restore()
}

// ---------- redes y avisos ----------

DRAW['mo-subscribebell'] = (b) => {
  const [button = 'Suscribirse', done = 'Suscrito'] = lines(b.second)
  const subscribed = b.t > 1.5
  const ringing = b.t > 2.4
  b.g.save()
  if (appear(b, 0, 0, 0, 'subir')) {
    card(b, 820, 190, 95)
    face(b, 0, -310, 0, 68, b.title.text)
    text(b, b.title.text, -220, -22, 36, b.ink, 800, 'left')
    text(b, `${(b.value || 12000).toLocaleString('es-ES')} suscriptores`, -220, 28, 25, rgba(b.ink, 0.6), 600, 'left')
    const press = b.t > 1.5 && b.t < 1.68 ? 0.9 : 1
    b.g.save()
    b.g.translate(180, 0)
    b.g.scale(press, press)
    rect(b, -120, -46, 240, 92, 46, subscribed ? rgba(b.ink, 0.1) : '#ff0033')
    text(b, subscribed ? done : button, 0, 3, 32, subscribed ? b.ink : '#ffffff', 800)
    b.g.restore()
    b.g.save()
    b.g.translate(348, 0)
    if (ringing) b.g.rotate(Math.sin(b.t * 28) * 0.4 * Math.max(0, 1 - (b.t - 2.4) / 1.2))
    dot(b, 0, 0, 42, ringing ? b.accent : rgba(b.ink, 0.1))
    icon(b, ringing ? 'bell-ring' : 'bell', 0, 0, 46, ringing ? over(b.accent) : b.ink, 2.2)
    b.g.restore()
  }
  b.g.restore()
  if (subscribed && b.t < 2.6) {
    for (let i = 0; i < 22; i++) {
      const p = (b.t - 1.5) / 1.1
      const angle = (i / 22) * TAU
      dot(b, 180 + Math.cos(angle) * 260 * out(p), Math.sin(angle) * 190 * out(p), 11 * (1 - p), [b.accent, '#ff0033', '#ffc247'][i % 3])
    }
  }
}

DRAW['mo-reactions'] = (b) => {
  const set = lines(b.second)
  const emojis = set.length ? set : ['❤️', '🔥', '👏', '😍', '🎉']
  const height = Math.min(900, b.frame.h * 0.9)
  for (let i = 0; i < 40; i++) {
    const born = i * 0.12
    const age = (b.t - born) / 2.2
    if (age <= 0 || age >= 1) continue
    const x = (hash(i) - 0.5) * 360 + Math.sin(age * 7 + i) * 55
    const y = height * 0.45 - age * height * 0.9
    const size = (60 + hash(i + 7) * 60) * elastic(age * 4)
    b.g.save()
    b.g.globalAlpha *= 1 - smooth((age - 0.65) / 0.35)
    b.g.font = `${Math.max(1, size)}px "Segoe UI Emoji", sans-serif`
    b.g.textAlign = 'center'
    b.g.textBaseline = 'middle'
    b.g.fillStyle = '#ffffff'
    b.g.fillText(emojis[i % emojis.length].trim(), x, y)
    b.g.restore()
  }
}

DRAW['mo-swipeup'] = (b) => {
  for (let i = 0; i < 3; i++) {
    const p = (b.t * 0.9 + i / 3) % 1
    b.g.save()
    b.g.globalAlpha *= Math.sin(p * Math.PI)
    line(b, [[-80, 40 - p * 220], [0, -40 - p * 220], [80, 40 - p * 220]], b.accent, 26)
    b.g.restore()
  }
  b.g.save()
  b.g.translate(0, 140)
  if (appear(b, 0, 0.2, 0, 'rebote')) {
    const value = b.title.text
    font(b, 46)
    const w = b.g.measureText(value).width + 100
    shadow(b, 30)
    rect(b, -w / 2, -54, w, 108, 54, b.panel)
    plain(b)
    text(b, value, 0, 3, 46, b.ink, 800)
  }
  b.g.restore()
}

DRAW['mo-comments'] = (b) => {
  const items = lines(b.second).map((l) => l.split('|')).slice(0, 5)
  if (!items.length) items.push(['@maria', '¡Qué bueno quedó!'], ['@jose', 'Necesito el tutorial'], ['@caro', 'Me lo guardo 🔥'], ['@dani', '¿Qué app usas?'])
  const w = Math.min(room(b) * 0.86, 760)
  items.forEach(([who, what = ''], i) => {
    const dir = i % 2 ? 1 : -1
    b.g.save()
    b.g.translate(dir * 40, (i - (items.length - 1) / 2) * spaced(b, 164))
    if (appear(b, i, 0.2, 0.45, dir > 0 ? 'derecha' : 'izquierda')) {
      idle(b, i, 6)
      card(b, w, 138, rounded(b, 40))
      face(b, i, -w / 2 + 74, 0, 42, who.replace('@', ''))
      text(b, who, -w / 2 + 138, -22, 26, rgba(b.ink, 0.6), 700, 'left')
      text(b, what, -w / 2 + 138, 24, 32, b.ink, 700, 'left')
      icon(b, 'heart', w / 2 - 52, 0, 34, '#ff3d6e', 2.2, b.t > 1 + i * 0.45 ? '#ff3d6e' : undefined)
    }
    b.g.restore()
  })
}

DRAW['mo-testimonial'] = (b) => {
  const quotes = lines(b.second).map((l) => l.split('|'))
  if (!quotes.length) quotes.push(['Me ahorra horas cada semana.', 'Laura M.'], ['Fácil y muy rápido.', 'Pedro S.'], ['El mejor cambio del año.', 'Inés R.'])
  const { index, progress } = slide(b, 2.4, 0.5)
  const w = Math.min(room(b) * 0.84, 840)
  b.g.save()
  if (appear(b, 0, 0, 0, 'resorte')) {
    card(b, w, 520, rounded(b, 56))
    b.g.save()
    b.g.beginPath()
    b.g.roundRect(-w / 2, -260, w, 520, rounded(b, 56))
    b.g.clip()
    ;[0, 1].forEach((k) => {
      const [quote, who = ''] = quotes[wrapIndex(index + k, quotes.length)]
      b.g.save()
      b.g.translate((k - progress) * w, 0)
      face(b, index + k, 0, -150, 62, who)
      for (let s = 0; s < 5; s++) icon(b, 'star', -100 + s * 50, -44, 38, '#ffb800', 2, '#ffb800')
      wrap(b, `“${quote}”`, 42, w - 110, 700).slice(0, 3).forEach((row, r) => text(b, row, 0, 36 + r * 54, 42, b.ink, 700))
      text(b, who, 0, 208, 28, rgba(b.ink, 0.6), 600)
      b.g.restore()
    })
    b.g.restore()
  }
  b.g.restore()
  if (b.title.text) soft(b, () => text(b, b.title.text, 0, -320, 52, b.panel, 800))
}

DRAW['mo-logoburst'] = (b) => {
  const p = elastic((b.t - 0.15) / 1.1)
  const ring = clamp((b.t - 0.15) / 0.8)
  if (ring > 0 && ring < 1)
    for (let i = 0; i < 18; i++) {
      const angle = (i / 18) * TAU
      const near = 170 + 250 * out(ring)
      line(b, [[Math.cos(angle) * near, Math.sin(angle) * near], [Math.cos(angle) * (near + 90 * (1 - ring)), Math.sin(angle) * (near + 90 * (1 - ring))]], i % 2 ? b.accent : b.panel, 14)
    }
  b.g.save()
  b.g.scale(Math.max(0.01, p), Math.max(0.01, p))
  shadow(b, 60, rgba(b.accent, 0.7), 0)
  dot(b, 0, 0, 170, b.accent)
  plain(b)
  face(b, 0, 0, 0, 155, b.title.text)
  b.g.restore()
  b.g.save()
  b.g.translate(0, 270)
  if (appear(b, 0, 0.8, 0, 'subir')) soft(b, () => text(b, b.title.text, 0, 0, 84, b.panel, 800))
  b.g.restore()
  if (b.second) {
    b.g.save()
    b.g.translate(0, 350)
    if (appear(b, 0, 1.15, 0, 'fundido')) soft(b, () => text(b, b.second, 0, 0, 40, b.panel, 500))
    b.g.restore()
  }
}

DRAW['mo-pin'] = (b) => {
  const fall = bounce((b.t - 0.3) / 0.9)
  const landed = (b.t - 0.64) / 0.8
  if (landed > 0 && landed < 1) {
    b.g.save()
    b.g.scale(1, 0.4)
    b.g.beginPath()
    b.g.arc(0, 0, 40 + 220 * out(landed), 0, TAU)
    b.g.strokeStyle = rgba(b.accent, 1 - landed)
    b.g.lineWidth = 12
    b.g.stroke()
    b.g.restore()
  }
  if (b.t > 0.3) {
    b.g.save()
    b.g.scale(1, 0.35)
    dot(b, 0, 0, 55 * fall, 'rgba(0,0,0,0.3)')
    b.g.restore()
    const y = -(1 - fall) * 600
    shadow(b, 26)
    b.g.beginPath()
    b.g.moveTo(0, y)
    b.g.bezierCurveTo(-130, y - 150, -110, y - 300, 0, y - 300)
    b.g.bezierCurveTo(110, y - 300, 130, y - 150, 0, y)
    b.g.fillStyle = b.accent
    b.g.fill()
    plain(b)
    dot(b, 0, y - 190, 52, b.panel)
  }
  b.g.save()
  b.g.translate(0, 110)
  if (appear(b, 0, 1.2, 0, 'zoom')) {
    font(b, 44)
    const w = Math.max(b.g.measureText(b.title.text).width, 200) + 90
    card(b, w, b.second ? 140 : 100, rounded(b, 40), b.panel, -50)
    text(b, b.title.text, 0, 0, 44, b.ink, 800)
    if (b.second) text(b, b.second, 0, 52, 28, rgba(b.ink, 0.65), 600)
  }
  b.g.restore()
}

DRAW['mo-pricing'] = (b) => {
  const plans = lines(b.second).map((l) => l.split('|')).slice(0, 3)
  if (!plans.length) plans.push(['Básico', '$0', '3 videos', 'Con marca'], ['Pro', '$12', 'Sin límite', '4K'], ['Equipo', '$29', '5 personas', 'Soporte'])
  const vertical = b.frame.w < b.frame.h
  const w = vertical ? 560 : Math.min(420, room(b) / plans.length - 30)
  const h = vertical ? 270 : 620
  plans.forEach(([name, price = '', ...features], i) => {
    const middle = i === Math.floor(plans.length / 2)
    const offset = (i - (plans.length - 1) / 2) * ((vertical ? h : w) + spaced(b, 30))
    b.g.save()
    b.g.translate(vertical ? 0 : offset, vertical ? offset : 0)
    if (appear(b, i, 0.1, 0.2, 'rebote')) {
      const lift = middle ? 1 + 0.07 * spring((b.t - 1.3) / 0.8) : 1
      b.g.scale(lift, lift)
      card(b, w, h, rounded(b, 42), middle ? b.accent : b.panel)
      const color = middle ? over(b.accent) : b.ink
      if (vertical) {
        text(b, name, -w / 2 + 40, -60, 40, color, 700, 'left')
        text(b, price, -w / 2 + 40, 30, 86, color, 800, 'left')
        features.slice(0, 3).forEach((value, k) => text(b, `✓ ${value}`, 30, -50 + k * 56, 30, color, 600, 'left'))
      } else {
        text(b, name, 0, -h / 2 + 74, 40, color, 700)
        text(b, price, 0, -h / 2 + 190, 108, color, 800)
        features.slice(0, 5).forEach((value, k) => text(b, `✓ ${value}`, -w / 2 + 44, -20 + k * 60, 30, color, 600, 'left'))
        rect(b, -w / 2 + 40, h / 2 - 110, w - 80, 76, 38, middle ? b.panel : rgba(b.ink, 0.1))
        text(b, 'Elegir', 0, h / 2 - 71, 30, b.ink, 800)
      }
    }
    b.g.restore()
  })
  if (b.title.text) soft(b, () => text(b, b.title.text, 0, -(vertical ? plans.length * (h + 30) : h) / 2 - 62, 54, b.panel, 800))
}

DRAW['mo-photoframe'] = (b) => {
  const w = Math.min(room(b) * 0.76, 760)
  const h = w * 1.1
  const grow = out(b.t / 0.7)
  b.g.save()
  idle(b)
  if (appear(b, 0, 0, 0, 'zoom')) {
    photo(b, 0, 0, 0, w, h, rounded(b, 34), 1 + 0.1 * smooth(b.t / 4))
    // El marco se dibuja alrededor.
    const around: [number, number][] = [[-w / 2 - 24, -h / 2 - 24], [w / 2 + 24, -h / 2 - 24], [w / 2 + 24, h / 2 + 24], [-w / 2 - 24, h / 2 + 24], [-w / 2 - 24, -h / 2 - 24]]
    line(b, partial(around, grow), b.accent, 12)
    if (b.title.text) {
      b.g.save()
      b.g.translate(0, h / 2 + 24)
      if (appear(b, 0, 0.6, 0, 'elastico')) {
        font(b, 46)
        const wide = b.g.measureText(b.title.text).width + 80
        rect(b, -wide / 2, -46, wide, 92, rounded(b, 46), b.accent)
        text(b, b.title.text, 0, 3, 46, over(b.accent), 800)
      }
      b.g.restore()
    }
  }
  b.g.restore()
}

DRAW['mo-collage'] = (b) => {
  const n = Math.min(6, photoCount(b, 5))
  const spots: [number, number, number, number, number][] = [
    [-270, -190, 400, 300, -0.08], [220, -240, 340, 420, 0.07], [-220, 190, 360, 380, 0.06],
    [240, 220, 420, 300, -0.05], [0, 0, 380, 300, 0.02], [-40, -380, 280, 220, -0.1],
  ]
  const scale = Math.min(1, room(b) / 1000)
  b.g.scale(scale, scale)
  spots.slice(0, n).forEach(([x, y, w, h, turn], i) => {
    b.g.save()
    b.g.translate(x * (b.title.graphic?.gap ?? 1), y * (b.title.graphic?.gap ?? 1))
    b.g.rotate(turn)
    if (appear(b, i, 0.05, 0.16, 'giro')) {
      idle(b, i, 9)
      shadow(b, 36, 'rgba(0,0,0,0.45)', 14)
      rect(b, -w / 2 - 12, -h / 2 - 12, w + 24, h + 24, rounded(b, 18), '#ffffff')
      plain(b)
      photo(b, i, 0, 0, w, h, rounded(b, 10))
    }
    b.g.restore()
  })
  if (b.title.text) {
    b.g.save()
    if (appear(b, 0, 1.1, 0, 'elastico')) {
      const size = fit(b, b.title.text, 100, 760)
      const wide = b.g.measureText(b.title.text).width + 90
      shadow(b, 40, 'rgba(0,0,0,0.5)')
      rect(b, -wide / 2, -size * 0.8, wide, size * 1.6, rounded(b, 30), b.accent)
      plain(b)
      text(b, b.title.text, 0, 6, size, over(b.accent), 800)
    }
    b.g.restore()
  }
}
