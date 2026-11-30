/**
 * Tarjetas de producto. El texto es el nombre; el segundo, una cosa por línea (precio,
 * precio anterior, botón…, según la tarjeta).
 */
import { back, card, clamp, dot, DRAW, icon, line, out, over, plain, rect, rgba, shadow, smooth, TAU, text, wrap, type Brush } from './elements'
import { appear, idle, lines, photo, photoCount, rounded, slide, spaced, wrapIndex } from './kit'

const room = (b: Brush) => Math.min(b.frame.w * 0.92, 1500)

function stars(b: Brush, x: number, y: number, value: number, size: number, from: number): void {
  for (let i = 0; i < 5; i++) {
    const pop = back((b.t - from - i * 0.08) / 0.35)
    if (pop <= 0) continue
    const filled = i < Math.round(value)
    icon(b, 'star', x + i * size * 1.15, y, size * pop, filled ? '#ffb800' : rgba(b.ink, 0.25), 2, filled ? '#ffb800' : undefined)
  }
}

/** Botón que recibe un clic: se hunde y cambia a «hecho». */
function buy(b: Brush, label: string, done: string, x: number, y: number, w: number, at: number): void {
  const pressed = b.t > at
  const press = b.t > at && b.t < at + 0.18 ? 0.93 : 1
  b.g.save()
  b.g.translate(x, y)
  b.g.scale(press, press)
  shadow(b, 24, rgba(b.accent, 0.5), 8)
  rect(b, -w / 2, -38, w, 76, 38, b.accent)
  plain(b)
  if (pressed) {
    icon(b, 'check', -w / 2 + 48, 0, 34, over(b.accent), 3)
    text(b, done, 18, 2, 30, over(b.accent), 800)
  } else text(b, label, 0, 2, 30, over(b.accent), 800)
  b.g.restore()
  const ring = (b.t - at) / 0.55
  if (ring > 0 && ring < 1) {
    b.g.beginPath()
    b.g.roundRect(x - w / 2 - ring * 30, y - 38 - ring * 30, w + ring * 60, 76 + ring * 60, 38 + ring * 30)
    b.g.strokeStyle = rgba(b.accent, 1 - ring)
    b.g.lineWidth = 6
    b.g.stroke()
  }
}

DRAW['prod-card'] = (b) => {
  const [price = '$49', button = 'Añadir', added = 'Añadido'] = lines(b.second)
  const w = 540
  const h = 780
  b.g.save()
  idle(b)
  if (appear(b, 0, 0, 0, 'subir')) {
    card(b, w, h, rounded(b, 44))
    photo(b, 0, 0, -h / 2 + 240, w - 40, 440, rounded(b, 30), 1 + 0.05 * smooth(b.t / 3))
    dot(b, w / 2 - 66, -h / 2 + 66, 32, b.panel)
    icon(b, 'heart', w / 2 - 66, -h / 2 + 68, 34, b.t > 1.9 ? '#ff3d6e' : b.ink, 2.2, b.t > 1.9 ? '#ff3d6e' : undefined)
    const name = wrap(b, b.title.text, 40, w - 70, 800).slice(0, 2)
    name.forEach((value, i) => text(b, value, -w / 2 + 34, 118 + i * 46, 40, b.ink, 800, 'left'))
    stars(b, -w / 2 + 48, 130 + name.length * 46, b.value || 5, 30, 0.6)
    b.g.save()
    b.g.translate(-w / 2 + 34, h / 2 - 66)
    const pop = back((b.t - 0.9) / 0.5)
    if (pop > 0) {
      b.g.scale(pop, pop)
      text(b, price, 0, 0, 56, b.ink, 800, 'left')
    }
    b.g.restore()
    buy(b, button, added, w / 2 - 134, h / 2 - 66, 210, 2.2)
  }
  b.g.restore()
}

DRAW['prod-sale'] = (b) => {
  const [price = '$29', before = '$59', badge = '-50%'] = lines(b.second)
  const w = Math.min(room(b) * 0.76, 720)
  const h = w * 0.92
  b.g.save()
  if (appear(b, 0, 0, 0, 'zoom')) {
    shadow(b, 50, 'rgba(0,0,0,0.45)', 20)
    rect(b, -w / 2, -h / 2 - 70, w, h, rounded(b, 40), '#000000')
    plain(b)
    photo(b, 0, 0, -70, w, h, rounded(b, 40), 1 + 0.08 * smooth(b.t / 4))
  }
  b.g.restore()
  b.g.save()
  b.g.translate(w / 2 - 40, -h / 2 - 40)
  if (appear(b, 0, 0.55, 0, 'elastico')) {
    b.g.rotate(Math.sin(b.t * 3) * 0.12)
    shadow(b, 24)
    dot(b, 0, 0, 104, b.accent)
    plain(b)
    b.g.setLineDash([10, 12])
    b.g.beginPath()
    b.g.arc(0, 0, 88, b.t, b.t + TAU)
    b.g.strokeStyle = rgba(over(b.accent), 0.7)
    b.g.lineWidth = 4
    b.g.stroke()
    b.g.setLineDash([])
    text(b, badge, 0, 4, 56, over(b.accent), 800)
  }
  b.g.restore()
  b.g.save()
  b.g.translate(0, h / 2 - 30)
  if (appear(b, 1, 0.35, 0.2, 'subir')) {
    card(b, w * 0.86, 170, rounded(b, 34))
    text(b, b.title.text, 0, -40, 36, b.ink, 700)
    text(b, price, -30, 34, 64, b.ink, 800, 'right')
    const wide = text(b, before, 30, 38, 42, rgba(b.ink, 0.45), 600, 'left')
    const strike = out((b.t - 1.1) / 0.4)
    line(b, [[24, 40], [24 + (wide + 12) * strike, 32]], '#ff453a', 6)
  }
  b.g.restore()
}

DRAW['prod-row'] = (b) => {
  const items = lines(b.second).map((l) => l.split('|')).slice(0, 4)
  if (!items.length) items.push(['Producto', '$19'], ['Producto', '$29'], ['Producto', '$39'])
  const gap = spaced(b, 30)
  const vertical = b.frame.w < b.frame.h
  const w = vertical ? Math.min(room(b) * 0.74, 560) : Math.min((room(b) - gap * (items.length - 1)) / items.length, 380)
  const h = vertical ? 250 : w * 1.45
  const { index } = slide(b, 1.4)
  const total = items.length * (vertical ? h + gap : w + gap) - gap
  items.forEach(([name, price = ''], i) => {
    b.g.save()
    const here = -total / 2 + (vertical ? h : w) / 2 + i * ((vertical ? h : w) + gap)
    b.g.translate(vertical ? 0 : here, vertical ? here : 0)
    if (appear(b, i, 0.1, 0.18)) {
      const active = b.t > 1.4 && wrapIndex(index, items.length) === i
      if (active) b.g.scale(1.05, 1.05)
      card(b, w, h, rounded(b, 30))
      if (vertical) {
        photo(b, i, -w / 2 + h / 2, 0, h - 30, h - 30, rounded(b, 22))
        text(b, name, -w / 2 + h + 6, -30, 34, b.ink, 700, 'left')
        text(b, price, -w / 2 + h + 6, 36, 48, b.ink, 800, 'left')
      } else {
        photo(b, i, 0, -h * 0.14, w - 30, h * 0.66, rounded(b, 22))
        text(b, name, 0, h * 0.28, 30, b.ink, 700)
        text(b, price, 0, h * 0.4, 42, b.ink, 800)
      }
      if (active) {
        b.g.beginPath()
        b.g.roundRect(-w / 2, -h / 2, w, h, rounded(b, 30))
        b.g.strokeStyle = b.accent
        b.g.lineWidth = 7
        b.g.stroke()
      }
    }
    b.g.restore()
  })
  if (b.title.text.trim()) {
    shadow(b, 16, 'rgba(0,0,0,0.5)')
    text(b, b.title.text, 0, -(vertical ? total : h) / 2 - 62, 54, b.panel, 800)
    plain(b)
  }
}

DRAW['prod-spec'] = (b) => {
  const features = lines(b.second).slice(0, 4)
  if (!features.length) features.push('Característica uno', 'Característica dos', 'Característica tres')
  const wide = Math.min(room(b), 1300)
  const side = Math.min(wide * 0.34, 430)
  b.g.save()
  idle(b, 0, 12)
  if (appear(b, 0, 0, 0, 'elastico')) {
    shadow(b, 60, 'rgba(0,0,0,0.4)', 20)
    dot(b, 0, 0, side / 2 + 10, b.panel)
    plain(b)
    photo(b, 0, 0, 0, side, side, side / 2)
  }
  b.g.restore()
  const spots: [number, number][] = [[-1, -0.62], [1, -0.4], [-1, 0.42], [1, 0.66]]
  features.forEach((value, i) => {
    const [dir, height] = spots[i]
    const p = smooth((b.t - 0.7 - i * 0.35) / 0.45)
    if (p <= 0) return
    const fromX = dir * side * 0.38
    const fromY = height * side * 0.55
    const toX = dir * (side / 2 + 60)
    const toY = height * side * 0.75
    line(b, [[fromX, fromY], [fromX + (toX - fromX) * p, fromY + (toY - fromY) * p]], b.accent, 5)
    dot(b, fromX, fromY, 11, b.accent)
    if (p < 1) return
    b.g.save()
    b.g.translate(toX, toY)
    if (appear(b, 0, 1.15 + i * 0.35, 0, 'zoom')) {
      b.g.font = `700 32px "DM Sans Variable", sans-serif`
      const w = Math.min(b.g.measureText(value).width + 48, wide / 2 - side / 2 - 50)
      shadow(b, 20)
      rect(b, dir > 0 ? 0 : -w, -34, w, 68, 34, b.panel)
      plain(b)
      b.g.fillStyle = b.ink
      b.g.textAlign = 'center'
      b.g.fillText(value, (dir * w) / 2, 2, w - 30)
    }
    b.g.restore()
  })
  if (b.title.text.trim()) {
    shadow(b, 16, 'rgba(0,0,0,0.5)')
    text(b, b.title.text, 0, side * 0.75 + 90, 52, b.panel, 800)
    plain(b)
  }
}

DRAW['prod-cart'] = (b) => {
  const [message = 'Añadido al carrito', price = '$49'] = lines(b.second)
  const w = 680
  const h = 190
  b.g.save()
  if (appear(b, 0, 0, 0, 'bajar')) {
    card(b, w, h, rounded(b, 48))
    photo(b, 0, -w / 2 + 95, 0, 140, 140, rounded(b, 30))
    text(b, b.title.text, -w / 2 + 190, -34, 34, b.ink, 800, 'left')
    text(b, message, -w / 2 + 190, 12, 27, rgba(b.ink, 0.6), 600, 'left')
    text(b, price, -w / 2 + 190, 56, 34, b.ink, 800, 'left')
    // La miniatura salta al carrito y el contador sube.
    const fly = clamp((b.t - 1) / 0.7)
    const cx = w / 2 - 80
    const bump = b.t > 1.7 && b.t < 2 ? 1.18 : 1
    b.g.save()
    b.g.translate(cx, 0)
    b.g.scale(bump, bump)
    dot(b, 0, 0, 50, b.accent)
    icon(b, 'shopping-cart', 0, 2, 52, over(b.accent), 2.2)
    if (b.t > 1.7) {
      dot(b, 38, -38, 22, '#ff3d4f')
      text(b, String((b.value || 0) + 1), 38, -36, 26, '#ffffff', 800)
    }
    b.g.restore()
    if (fly > 0 && fly < 1) {
      const x = -w / 2 + 95 + (cx + w / 2 - 95) * smooth(fly)
      const y = -Math.sin(fly * Math.PI) * 190
      photo(b, 0, x, y, 140 * (1 - fly * 0.7), 140 * (1 - fly * 0.7), 70)
    }
  }
  b.g.restore()
}

DRAW['prod-versus'] = (b) => {
  const items = lines(b.second).map((l) => l.split('|'))
  const names = [items[0]?.[0] ?? 'Antes', items[1]?.[0] ?? 'Ahora']
  const prices = [items[0]?.[1] ?? '', items[1]?.[1] ?? '']
  const vertical = b.frame.w < b.frame.h
  const w = Math.min(room(b) * (vertical ? 0.74 : 0.4), 480)
  const h = vertical ? w * 0.82 : w * 1.25
  const offset = (vertical ? h : w) / 2 + spaced(b, 36)
  ;[-1, 1].forEach((dir, i) => {
    b.g.save()
    b.g.translate(vertical ? 0 : dir * offset, vertical ? dir * offset : 0)
    if (appear(b, i, 0, 0.25, dir < 0 ? 'izquierda' : 'derecha')) {
      card(b, w, h, rounded(b, 36))
      photo(b, i, 0, -h * 0.1, w - 36, h * 0.72, rounded(b, 26))
      text(b, names[i], 0, h * 0.34, 34, b.ink, 800)
      if (prices[i]) text(b, prices[i], 0, h * 0.43, 30, rgba(b.ink, 0.65), 700)
    }
    b.g.restore()
  })
  b.g.save()
  if (appear(b, 0, 0.7, 0, 'elastico')) {
    shadow(b, 30)
    dot(b, 0, 0, 62, b.accent)
    plain(b)
    text(b, 'VS', 0, 3, 46, over(b.accent), 800)
  }
  b.g.restore()
}

DRAW['prod-colors'] = (b) => {
  const [price = '$89', ...names] = lines(b.second)
  const n = Math.min(6, photoCount(b, 4))
  const { index, progress } = slide(b, 1.8)
  const here = wrapIndex(index, n)
  const w = Math.min(room(b) * 0.7, 620)
  b.g.save()
  if (appear(b, 0, 0, 0, 'zoom')) {
    card(b, w, w * 1.3, rounded(b, 48))
    photo(b, here, 0, -w * 0.18, w - 40, w * 0.86, rounded(b, 34))
    if (progress > 0) {
      b.g.save()
      b.g.globalAlpha *= progress
      photo(b, wrapIndex(here + 1, n), 0, -w * 0.18, w - 40, w * 0.86, rounded(b, 34), 1.12 - 0.12 * progress)
      b.g.restore()
    }
    text(b, b.title.text, -w / 2 + 40, w * 0.33, 40, b.ink, 800, 'left')
    text(b, price, w / 2 - 40, w * 0.33, 44, b.ink, 800, 'right')
    const name = names[progress > 0.5 ? wrapIndex(here + 1, n) : here]
    if (name) text(b, name, -w / 2 + 40, w * 0.42, 28, rgba(b.ink, 0.6), 600, 'left')
    const colors = [b.accent, '#ff5a5f', '#4a7dff', '#222428', '#f5b942', '#9b59ff']
    const gap = 78
    for (let i = 0; i < n; i++) {
      const x = (-(n - 1) * gap) / 2 + i * gap
      const chosen = wrapIndex(progress > 0.5 ? here + 1 : here, n) === i
      dot(b, x, w * 0.54, chosen ? 28 : 22, colors[i])
      if (chosen) {
        b.g.beginPath()
        b.g.arc(x, w * 0.54, 37, 0, TAU)
        b.g.strokeStyle = b.ink
        b.g.lineWidth = 4
        b.g.stroke()
      }
    }
  }
  b.g.restore()
}

DRAW['prod-hero'] = (b) => {
  const [kicker = 'Nuevo', price = '$199', button = 'Comprar'] = lines(b.second)
  const vertical = b.frame.w < b.frame.h
  const side = Math.min(vertical ? room(b) * 0.82 : room(b) * 0.42, 620)
  const px = vertical ? 0 : room(b) * 0.24
  const py = vertical ? -230 : 0
  b.g.save()
  b.g.translate(px, py)
  idle(b, 0, 14)
  if (appear(b, 0, 0.1, 0, 'zoom')) {
    shadow(b, 80, rgba(b.accent, 0.55), 0)
    rect(b, -side / 2, -side / 2, side, side, rounded(b, 70), b.accent)
    plain(b)
    photo(b, 0, 0, 0, side - 24, side - 24, rounded(b, 60))
  }
  b.g.restore()
  const x = vertical ? 0 : -room(b) * 0.46
  const y = vertical ? 190 : -150
  const align: CanvasTextAlign = vertical ? 'center' : 'left'
  const row = (i: number, draw: () => void) => {
    b.g.save()
    if (appear(b, i, 0.3, 0.18, 'subir')) {
      shadow(b, 16, 'rgba(0,0,0,0.5)')
      draw()
    }
    b.g.restore()
  }
  row(0, () => text(b, kicker.toUpperCase(), x, y, 34, b.accent, 800, align))
  const name = wrap(b, b.title.text, 76, vertical ? room(b) : room(b) * 0.46, 800).slice(0, 2)
  name.forEach((value, i) => row(1 + i, () => text(b, value, x, y + 80 + i * 88, 76, b.panel, 800, align)))
  row(3, () => text(b, price, x, y + 90 + name.length * 88, 58, b.panel, 800, align))
  b.g.save()
  b.g.translate(vertical ? 0 : x + 130, y + 200 + name.length * 88)
  if (appear(b, 0, 1.1, 0)) buy(b, button, '¡Listo!', 0, 0, 260, 2.4)
  b.g.restore()
}

DRAW['prod-deal'] = (b) => {
  const [price = '$15', code = 'AHORRA20'] = lines(b.second)
  const w = 760
  const h = 300
  b.g.save()
  idle(b)
  if (appear(b, 0, 0, 0, 'voltear')) {
    card(b, w, h, rounded(b, 36))
    photo(b, 0, -w / 2 + h / 2, 0, h - 40, h - 40, rounded(b, 26))
    // Perforado como un cupón.
    b.g.setLineDash([12, 14])
    line(b, [[w / 2 - 200, -h / 2 + 24], [w / 2 - 200, h / 2 - 24]], rgba(b.ink, 0.35), 4)
    b.g.setLineDash([])
    text(b, b.title.text, -w / 2 + h + 4, -58, 36, b.ink, 800, 'left')
    text(b, price, -w / 2 + h + 4, 22, 76, b.ink, 800, 'left')
    // Cuenta atrás que corre.
    const left = Math.max(0, (b.value || 3600) - Math.floor(b.t))
    const clock = [Math.floor(left / 3600), Math.floor(left / 60) % 60, left % 60].map((v) => String(v).padStart(2, '0')).join(':')
    icon(b, 'clock', -w / 2 + h + 22, 100, 36, '#ff453a', 2.4)
    text(b, clock, -w / 2 + h + 52, 102, 34, '#ff453a', 800, 'left')
    const pulse = 1 + 0.05 * Math.sin(b.t * 6)
    b.g.translate(w / 2 - 100, 0)
    b.g.scale(pulse, pulse)
    b.g.rotate(-Math.PI / 2)
    rect(b, -110, -42, 220, 84, 20, b.accent)
    text(b, code, 0, 2, 34, over(b.accent), 800)
  }
  b.g.restore()
}
