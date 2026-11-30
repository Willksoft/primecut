/** Datos y cifras animados. Los valores van en el segundo texto, normalmente «nombre|número». */
import { back, card, clamp, dot, DRAW, hash, icon, line, out, over, partial, plain, rect, rgba, shadow, smooth, TAU, text, type Brush } from './elements'
import { appear, rounded, spaced, spring, wrapIndex } from './kit'

const COLORS = (b: Brush) => [b.accent, '#37e8de', '#ff3d81', '#ffc247', '#8b5cf6', '#30d158']
const room = (b: Brush) => Math.min(b.frame.w * 0.92, 1400)

function rows(b: Brush, usual: [string, number][]): [string, number][] {
  const found = (b.second || '')
    .split('\n')
    .map((l) => l.split('|'))
    .filter((p) => p[0]?.trim())
    .map(([name, value]): [string, number] => [name.trim(), Number(String(value ?? '').replace(/[^\d.-]/g, '')) || 0])
  return found.length ? found.slice(0, 8) : usual
}

/** La tarjeta con su título; devuelve el borde de arriba del hueco para el dibujo. */
function panel(b: Brush, w: number, h: number, draw: (top: number) => void): void {
  b.g.save()
  if (appear(b, 0, 0, 0, 'subir')) {
    card(b, w, h, rounded(b, 48))
    text(b, b.title.text, -w / 2 + 48, -h / 2 + 66, 42, b.ink, 800, 'left')
    draw(-h / 2 + 128)
  }
  b.g.restore()
}

const grow = (b: Brush, i: number, from = 0.4, each = 0.12, span = 0.9) => smooth((b.t - from - i * each) / span)
const number = (v: number) => Math.round(v).toLocaleString('es-ES')

DRAW['data-race'] = (b) => {
  const data = rows(b, [['Videos', 92], ['Fotos', 74], ['Música', 58], ['Textos', 41], ['Efectos', 33]])
  const most = Math.max(1, ...data.map((d) => d[1]))
  const w = Math.min(room(b), 940)
  const h = data.length * 96 + 170
  // Cada fila sube hasta su puesto según va creciendo.
  const now = data.map(([, value], i) => value * smooth((b.t - 0.4 - (i % 3) * 0.2) / 1.8))
  const order = data.map((_, i) => i).sort((a, c) => now[c] - now[a] || a - c)
  panel(b, w, h, (top) => {
    data.forEach(([name], i) => {
      const place = order.indexOf(i)
      const target = data.map((_, k) => k).sort((a, c) => data[c][1] - data[a][1]).indexOf(i)
      const y = top + 20 + (place + (target - place) * smooth((b.t - 2) / 0.6)) * 96
      text(b, name, -w / 2 + 48, y + 22, 28, b.ink, 700, 'left')
      const wide = (w - 400) * (now[i] / most)
      rect(b, -w / 2 + 230, y, Math.max(8, wide), 46, 14, COLORS(b)[i % 6])
      text(b, number(now[i]), -w / 2 + 250 + Math.max(8, wide), y + 24, 28, b.ink, 800, 'left')
    })
  })
}

DRAW['data-columns'] = (b) => {
  const data = rows(b, [['Ene', 32], ['Feb', 45], ['Mar', 38], ['Abr', 62], ['May', 74], ['Jun', 95]])
  const most = Math.max(1, ...data.map((d) => d[1]))
  const w = Math.min(room(b), 980)
  panel(b, w, 620, (top) => {
    const cell = (w - 96) / data.length
    for (let k = 0; k < 4; k++) line(b, [[-w / 2 + 48, top + 40 + k * 100], [w / 2 - 48, top + 40 + k * 100]], rgba(b.ink, 0.08), 3)
    data.forEach(([name, value], i) => {
      const p = back((b.t - 0.4 - i * 0.12) / 0.8)
      const tall = Math.max(0, (value / most) * 330 * p)
      const x = -w / 2 + 48 + i * cell + cell / 2
      const best = value === most
      rect(b, x - cell * 0.3, 220 - tall, cell * 0.6, tall, 14, best ? b.accent : rgba(b.ink, 0.18))
      if (p > 0.5) text(b, number(value * Math.min(1, p)), x, 220 - tall - 26, 28, b.ink, 800)
      text(b, name, x, 260, 26, rgba(b.ink, 0.6), 700)
    })
  })
}

DRAW['data-lines'] = (b) => {
  const data = (b.second || 'Este año|20,34,30,52,61,80\nAño pasado|15,22,27,31,36,44').split('\n').map((l) => l.split('|')).filter((p) => p[1]).slice(0, 3)
  const series = data.map(([name, values]) => ({ name, values: values.split(',').map(Number).filter((v) => Number.isFinite(v)) }))
  const most = Math.max(1, ...series.flatMap((s) => s.values))
  const w = Math.min(room(b), 980)
  panel(b, w, 620, (top) => {
    for (let k = 0; k < 4; k++) line(b, [[-w / 2 + 48, top + 30 + k * 96], [w / 2 - 48, top + 30 + k * 96]], rgba(b.ink, 0.08), 3)
    series.forEach(({ name, values }, s) => {
      const color = COLORS(b)[s % 6]
      const points = values.map((v, i): [number, number] => [-w / 2 + 60 + (i / Math.max(1, values.length - 1)) * (w - 120), top + 318 - (v / most) * 280])
      const shown = partial(points, smooth((b.t - 0.4 - s * 0.35) / 1.6))
      if (shown.length > 1) {
        line(b, shown, color, 9)
        dot(b, ...shown.at(-1)!, 13, color)
      }
      dot(b, -w / 2 + 66 + s * 270, 262, 11, color)
      text(b, name, -w / 2 + 86 + s * 270, 264, 26, b.ink, 700, 'left')
    })
  })
}

DRAW['data-donutlegend'] = (b) => {
  const data = rows(b, [['Videos', 45], ['Fotos', 28], ['Directos', 17], ['Otros', 10]])
  const total = data.reduce((s, d) => s + d[1], 0) || 1
  const w = Math.min(room(b), 960)
  panel(b, w, 560, () => {
    const p = smooth((b.t - 0.4) / 1.4)
    let from = -Math.PI / 2
    data.forEach(([, value], i) => {
      const span = (value / total) * TAU * p
      b.g.beginPath()
      b.g.arc(-w / 2 + 260, 50, 150, from, from + Math.max(0, span - 0.03))
      b.g.strokeStyle = COLORS(b)[i % 6]
      b.g.lineWidth = 74
      b.g.stroke()
      from += span
    })
    text(b, number(total * p), -w / 2 + 260, 52, 60, b.ink, 800)
    data.slice(0, 6).forEach(([name, value], i) => {
      const y = -90 + i * 70
      b.g.save()
      b.g.translate(0, y)
      if (appear(b, i, 0.7, 0.15, 'derecha')) {
        dot(b, 40, 0, 14, COLORS(b)[i % 6])
        text(b, name, 72, 2, 32, b.ink, 700, 'left')
        text(b, `${Math.round((value / total) * 100)} %`, w / 2 - 48, 2, 32, b.ink, 800, 'right')
      }
      b.g.restore()
    })
  })
}

DRAW['data-people'] = (b) => {
  const value = clamp((b.value || 73) / 100)
  panel(b, 780, 700, (top) => {
    for (let i = 0; i < 50; i++) {
      const filled = i < Math.round(value * 50) && b.t > 0.5 + i * 0.03
      const pop = filled ? 1 + 0.3 * Math.sin(clamp((b.t - 0.5 - i * 0.03) / 0.3) * Math.PI) : 1
      icon(b, 'user', -315 + (i % 10) * 70, top + 20 + Math.floor(i / 10) * 70, 50 * pop, filled ? b.accent : rgba(b.ink, 0.18), 2.6, filled ? b.accent : undefined)
    }
    text(b, `${Math.round(value * 100 * smooth((b.t - 0.5) / 1.5))} %`, 0, 226, 100, b.ink, 800)
    text(b, b.second || 'de las personas', 0, 296, 32, rgba(b.ink, 0.65), 700)
  })
}

DRAW['data-delta'] = (b) => {
  const [change = '+24,5 %', since = 'frente al mes pasado'] = (b.second || '').split('\n').filter(Boolean)
  const up = !change.trim().startsWith('-')
  panel(b, 720, 380, () => {
    const total = b.value || 48250
    text(b, number(total * out((b.t - 0.3) / 1.5)), -312, 4, 108, b.ink, 800, 'left')
    const pop = back((b.t - 1.4) / 0.5)
    if (pop > 0) {
      b.g.save()
      b.g.translate(-212, 112)
      b.g.scale(pop, pop)
      rect(b, -100, -34, 200, 68, 34, up ? '#d9f8e3' : '#ffe0de')
      icon(b, up ? 'trending-up' : 'trending-down', -62, 0, 36, up ? '#12873d' : '#c5221f', 2.6)
      text(b, change, 22, 2, 28, up ? '#12873d' : '#c5221f', 800)
      b.g.restore()
    }
    text(b, since, -96, 114, 24, rgba(b.ink, 0.55), 600, 'left')
  })
}

DRAW['data-goal'] = (b) => {
  const [goal = '10000', unit = 'RD$'] = (b.second || '').split('\n').filter(Boolean)
  const target = Number(goal.replace(/[^\d.]/g, '')) || 10000
  const have = b.value || 7400
  const part = clamp(have / target)
  const w = Math.min(room(b), 920)
  panel(b, w, 380, () => {
    const p = smooth((b.t - 0.4) / 1.8)
    rect(b, -w / 2 + 48, -4, w - 96, 70, 35, rgba(b.ink, 0.09))
    const wide = (w - 96) * part * p
    rect(b, -w / 2 + 48, -4, Math.max(0, wide), 70, 35, b.accent)
    // Franjas que corren por dentro.
    b.g.save()
    b.g.beginPath()
    b.g.roundRect(-w / 2 + 48, -4, Math.max(1, wide), 70, 35)
    b.g.clip()
    for (let x = -w; x < w; x += 54) line(b, [[x + ((b.t * 60) % 54), 80], [x + 40 + ((b.t * 60) % 54), -20]], 'rgba(255,255,255,0.28)', 18)
    b.g.restore()
    text(b, `${unit} ${number(have * p)}`, -w / 2 + 48, 128, 44, b.ink, 800, 'left')
    text(b, `Meta: ${unit} ${number(target)}`, w / 2 - 48, 128, 32, rgba(b.ink, 0.6), 700, 'right')
    if (p >= 0.99) text(b, `${Math.round(part * 100)} %`, w / 2 - 48, -60, 52, b.ink, 800, 'right')
  })
}

DRAW['data-funnel'] = (b) => {
  const data = rows(b, [['Visitas', 12000], ['Interesados', 4800], ['Carrito', 1900], ['Compras', 760]])
  const most = Math.max(1, data[0][1])
  const w = Math.min(room(b), 860)
  const h = data.length * 112 + 170
  panel(b, w, h, (top) => {
    data.forEach(([name, value], i) => {
      const p = spring((b.t - 0.4 - i * 0.3) / 0.8)
      const wide = Math.max(250, (w - 96) * Math.sqrt(value / most)) * clamp(p)
      const y = top + 10 + i * 112
      if (p <= 0.02) return
      b.g.globalAlpha = 1 - i * 0.12
      rect(b, -wide / 2, y, wide, 96, 22, b.accent)
      b.g.globalAlpha = 1
      text(b, `${name} · ${number(value * clamp(p))}`, 0, y + 50, 32, over(b.accent), 800)
    })
  })
}

DRAW['data-table'] = (b) => {
  const data = (b.second || 'Plan|Precio|Videos\nBásico|$0|3\nPro|$12|Sin límite\nEquipo|$29|Sin límite').split('\n').filter((l) => l.trim()).map((l) => l.split('|')).slice(0, 7)
  const columns = Math.min(4, Math.max(...data.map((r) => r.length)))
  const w = Math.min(room(b), 980)
  const h = data.length * 90 + 170
  const lit = b.t > 2 ? 2 : -1
  panel(b, w, h, (top) => {
    data.forEach((row, i) => {
      const y = top + 30 + i * 90
      b.g.save()
      b.g.translate(0, y)
      if (appear(b, i, 0.3, 0.18, 'izquierda')) {
        if (i === 0) rect(b, -w / 2 + 28, -38, w - 56, 76, 20, rgba(b.ink, 0.08))
        if (i === lit) rect(b, -w / 2 + 28, -38, w - 56, 76, 20, rgba(b.accent, 0.5))
        row.slice(0, columns).forEach((value, k) => text(b, value, -w / 2 + 60 + k * ((w - 90) / columns), 2, i ? 30 : 26, i ? b.ink : rgba(b.ink, 0.6), i ? 700 : 800, 'left'))
      }
      b.g.restore()
    })
  })
}

DRAW['data-radar'] = (b) => {
  const data = rows(b, [['Calidad', 90], ['Precio', 65], ['Rapidez', 85], ['Diseño', 95], ['Soporte', 70], ['Batería', 60]])
  const n = data.length
  panel(b, 780, 720, () => {
    const at = (i: number, r: number): [number, number] => [Math.cos((i / n) * TAU - Math.PI / 2) * r, 66 + Math.sin((i / n) * TAU - Math.PI / 2) * r]
    for (let ring = 1; ring <= 4; ring++) line(b, Array.from({ length: n + 1 }, (_, i) => at(i % n, ring * 54)), rgba(b.ink, 0.12), 3)
    for (let i = 0; i < n; i++) line(b, [at(0, 0), at(i, 216)], rgba(b.ink, 0.12), 3)
    const p = back((b.t - 0.5) / 1.1)
    const shape = data.map(([, v], i) => at(i, clamp(v / 100) * 216 * p))
    b.g.beginPath()
    shape.forEach((point, i) => (i ? b.g.lineTo(...point) : b.g.moveTo(...point)))
    b.g.closePath()
    b.g.fillStyle = rgba(b.accent, 0.45)
    b.g.fill()
    line(b, [...shape, shape[0]], b.accent, 8)
    shape.forEach((point) => dot(b, ...point, 10, b.accent))
    data.forEach(([name], i) => {
      const [x, y] = at(i, 262)
      text(b, name, x, y, 26, b.ink, 700, Math.abs(x) < 40 ? 'center' : x > 0 ? 'left' : 'right')
    })
  })
}

DRAW['data-stacked'] = (b) => {
  const data = (b.second || 'T1|40,30,20\nT2|45,35,25\nT3|38,48,30\nT4|60,52,34').split('\n').map((l) => l.split('|')).filter((p) => p[1]).slice(0, 6)
  const series = data.map(([name, v]) => ({ name, values: v.split(',').map(Number).filter((x) => Number.isFinite(x)) }))
  const most = Math.max(1, ...series.map((s) => s.values.reduce((a, c) => a + c, 0)))
  const w = Math.min(room(b), 920)
  panel(b, w, 620, () => {
    const cell = (w - 96) / series.length
    series.forEach(({ name, values }, i) => {
      let y = 224
      const x = -w / 2 + 48 + i * cell + cell / 2
      values.forEach((value, k) => {
        const tall = (value / most) * 340 * grow(b, i * 3 + k, 0.4, 0.09, 0.6)
        rect(b, x - cell * 0.3, y - tall, cell * 0.6, Math.max(0, tall - 5), 10, COLORS(b)[k % 6])
        y -= tall
      })
      text(b, name, x, 262, 28, rgba(b.ink, 0.65), 700)
    })
  })
}

DRAW['data-ranking'] = (b) => {
  const data = rows(b, [['Camila', 9820], ['Rafael', 8740], ['Yesenia', 7610], ['Marcos', 6400], ['Paola', 5210]])
  const w = Math.min(room(b), 800)
  const h = data.length * 112 + 150
  panel(b, w, h, (top) => {
    data.forEach(([name, value], i) => {
      b.g.save()
      b.g.translate(0, top + 40 + i * spaced(b, 112))
      if (appear(b, data.length - 1 - i, 0.3, 0.28, 'derecha')) {
        rect(b, -w / 2 + 28, -50, w - 56, 100, 30, i === 0 ? rgba(b.accent, 0.55) : rgba(b.ink, 0.06))
        dot(b, -w / 2 + 86, 0, 30, ['#ffc247', '#c3c8d2', '#d99a66'][i] ?? rgba(b.ink, 0.15))
        text(b, String(i + 1), -w / 2 + 86, 2, 30, '#111312', 800)
        text(b, name, -w / 2 + 140, 2, 34, b.ink, 800, 'left')
        text(b, number(value * grow(b, data.length - 1 - i, 0.5, 0.28)), w / 2 - 60, 2, 34, b.ink, 800, 'right')
        if (i === 0) icon(b, 'trophy', w / 2 - 230, 0, 42, b.ink, 2.2)
      }
      b.g.restore()
    })
  })
}

DRAW['data-bigstats'] = (b) => {
  const data = (b.second || '98 %|clientes felices\n24 h|de soporte\n120|países').split('\n').filter((l) => l.trim()).map((l) => l.split('|')).slice(0, 4)
  const vertical = b.frame.w < b.frame.h
  const gap = vertical ? spaced(b, 250) : Math.min(spaced(b, 420), room(b) / data.length)
  data.forEach(([value, caption = ''], i) => {
    const offset = (i - (data.length - 1) / 2) * gap
    b.g.save()
    b.g.translate(vertical ? 0 : offset, vertical ? offset : 0)
    if (appear(b, i, 0.1, 0.3, 'rebote')) {
      // La cifra cuenta hasta su valor, conservando lo que la acompaña.
      const found = value.match(/^(\D*)([\d.,]+)(.*)$/)
      const p = grow(b, i, 0.3, 0.3, 1.2)
      const shown = found ? `${found[1]}${number(Number(found[2].replace(/\./g, '').replace(',', '.')) * p)}${found[3]}` : value
      shadow(b, 20, 'rgba(0,0,0,0.5)')
      text(b, shown, 0, -20, 124, b.accent, 800)
      text(b, caption, 0, 76, 36, b.panel, 700)
      plain(b)
    }
    b.g.restore()
  })
  if (b.title.text) {
    shadow(b, 18, 'rgba(0,0,0,0.5)')
    text(b, b.title.text, 0, vertical ? -(data.length * gap) / 2 - 40 : -190, 56, b.panel, 800)
    plain(b)
  }
}

DRAW['data-dotmap'] = (b) => {
  const places = (b.second || 'Santo Domingo\nMadrid\nBogotá\nNueva York').split('\n').filter((l) => l.trim()).slice(0, 6)
  const w = Math.min(room(b), 1150)
  const h = w * 0.56
  b.g.save()
  if (appear(b, 0, 0, 0, 'zoom')) {
    // Un mapa de puntos inventado: manchas de tierra, no un mapa de verdad.
    const step = w / 52
    for (let y = -h / 2; y < h / 2; y += step)
      for (let x = -w / 2; x < w / 2; x += step) {
        const land = Math.sin((x / w) * 11) * Math.cos((y / h) * 7) + Math.sin((x / w) * 23 + (y / h) * 13) * 0.5
        if (land > 0.25) dot(b, x, y, step * 0.24, rgba(b.panel, 0.35 + 0.35 * clamp((x / w + 0.5) * 0.6 + b.t * 0.5 - 0.3)))
      }
    const spots = places.map((_, i): [number, number] => [(hash(i * 7 + 3) - 0.5) * w * 0.8, (hash(i * 13 + 5) - 0.5) * h * 0.65])
    spots.forEach(([x, y], i) => {
      const age = b.t - 0.5 - i * 0.55
      if (age <= 0) return
      if (i) {
        const [px, py] = spots[i - 1]
        const arc = Array.from({ length: 24 }, (_, k): [number, number] => {
          const q = k / 23
          return [px + (x - px) * q, py + (y - py) * q - Math.sin(q * Math.PI) * 90]
        })
        line(b, partial(arc, smooth(age / 0.5)), b.accent, 5)
      }
      const ring = (age * 0.9) % 1
      dot(b, x, y, 14 + 40 * ring, rgba(b.accent, 0.4 * (1 - ring)))
      dot(b, x, y, 14 * back(age / 0.4), b.accent)
      b.g.font = '800 26px "DM Sans Variable", sans-serif'
      const wide = b.g.measureText(places[i]).width + 32
      rect(b, x - wide / 2, y - 70, wide, 44, 22, b.panel)
      text(b, places[i], x, y - 47, 26, b.ink, 800)
    })
  }
  b.g.restore()
  if (b.title.text) {
    shadow(b, 18, 'rgba(0,0,0,0.5)')
    text(b, b.title.text, 0, -h / 2 - 50, 52, b.panel, 800)
    plain(b)
  }
}

DRAW['data-steps'] = (b) => {
  const data = (b.second || '1|Sube tu video\n2|Elige un estilo\n3|Comparte').split('\n').filter((l) => l.trim()).map((l) => l.split('|')).slice(0, 5)
  const vertical = b.frame.w < b.frame.h
  const gap = vertical ? 260 : Math.min(420, room(b) / data.length)
  const { length } = data
  data.forEach(([mark, caption = ''], i) => {
    const offset = (i - (length - 1) / 2) * gap
    if (i) {
      const p = smooth((b.t - 0.2 - i * 0.6 + 0.4) / 0.4)
      const from = (i - 1 - (length - 1) / 2) * gap + 80
      const to = offset - 80
      if (p > 0) line(b, vertical ? [[0, from], [0, from + (to - from) * p]] : [[from, 0], [from + (to - from) * p, 0]], b.accent, 10)
    }
    b.g.save()
    b.g.translate(vertical ? 0 : offset, vertical ? offset : 0)
    if (appear(b, i, 0.2, 0.6, 'elastico')) {
      shadow(b, 30)
      dot(b, 0, 0, 68, b.accent)
      plain(b)
      text(b, mark, 0, 4, 60, over(b.accent), 800)
      shadow(b, 16, 'rgba(0,0,0,0.55)')
      if (vertical) text(b, caption, 100, 4, 36, b.panel, 800, 'left')
      else text(b, caption, 0, 130, 34, b.panel, 800)
      plain(b)
    }
    b.g.restore()
  })
  if (b.title.text) {
    shadow(b, 18, 'rgba(0,0,0,0.5)')
    text(b, b.title.text, 0, vertical ? -(length * gap) / 2 - 30 : -170, 56, b.panel, 800)
    plain(b)
  }
}

DRAW['data-calendarmark'] = (b) => {
  const day = Math.max(1, Math.min(31, Math.round(b.value || 18)))
  panel(b, 720, 700, (top) => {
    ;['L', 'M', 'X', 'J', 'V', 'S', 'D'].forEach((d, i) => text(b, d, -270 + i * 90, top, 28, rgba(b.ink, 0.5), 800))
    for (let n = 1; n <= 31; n++) {
      const x = -270 + (wrapIndex(n - 1, 7)) * 90
      const y = top + 76 + Math.floor((n - 1) / 7) * 84
      const chosen = n === day
      if (chosen && b.t > 1.2) {
        const s = back((b.t - 1.2) / 0.5)
        dot(b, x, y, 40 * s, b.accent)
        b.g.beginPath()
        b.g.arc(x, y, 56, -Math.PI / 2, -Math.PI / 2 + TAU * smooth((b.t - 1.5) / 0.6))
        b.g.strokeStyle = b.accent
        b.g.lineWidth = 6
        b.g.stroke()
      }
      if (b.t > 0.2 + n * 0.015) text(b, String(n), x, y + 2, 30, chosen && b.t > 1.2 ? over(b.accent) : b.ink, 700)
    }
    text(b, b.second || 'Gran lanzamiento', 0, top + 500, 36, b.ink, 800)
  })
}
