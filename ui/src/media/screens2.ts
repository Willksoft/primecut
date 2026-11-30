/**
 * Más pantallas completas: inicio del teléfono, panel de cifras, tienda, perfil, música,
 * mapa, calendario, mensajes, pago, video, búsqueda, bienvenida, descarga, precios,
 * opiniones y tareas.
 */
import { clamp, DRAW, hash, over, rgba, TAU, type Brush } from './elements'
import { photo, photoCount, wrapIndex } from './kit'
import { burst, expoInOut, expoOut, fitted, glyph, ground, lift, mixed, overshoot, phase, pill, pointer, rows, springy, travel, wide, write } from './stage'

const fit = (b: Brush, design = 1300) => {
  const s = Math.min(1, (b.frame.w * 0.96) / design)
  b.g.scale(s, s)
}
const lines = (b: Brush, usual: string[]) => {
  const list = rows(b.title.text)
  return usual.map((fallback, i) => list[i] ?? fallback)
}
const items = (b: Brush, usual: string[]) => {
  const list = rows(b.second)
  return list.length ? list : usual
}
const typed = (value: string, p: number) => value.slice(0, Math.round(clamp(p) * value.length))
const soft = (b: Brush) => rgba(b.ink, 0.5)

/** Un teléfono con su pantalla; dentro, las coordenadas van de -210 a 210 y de -420 a 420. */
function phone(b: Brush, draw: () => void, dark = false): void {
  const k = expoOut(phase(b.t, 0, 0.8))
  b.g.save()
  b.g.translate(0, (1 - k) * 500)
  lift(b, 80, 'rgba(0,0,0,0.5)')
  pill(b, 0, 0, 470, 930, '#0b0c10', 82)
  ground(b)
  b.g.beginPath()
  b.g.roundRect(-218, -448, 436, 896, 64)
  b.g.clip()
  b.g.fillStyle = dark ? '#14161c' : '#f4f5f7'
  b.g.fillRect(-218, -448, 436, 896)
  draw()
  pill(b, 0, -418, 130, 36, '#0b0c10')
  b.g.restore()
}
/** Una ventana ancha. */
function board(b: Brush, w: number, h: number, draw: () => void): void {
  const k = expoOut(phase(b.t, 0, 0.8))
  b.g.save()
  b.g.translate(0, (1 - k) * 360)
  b.g.globalAlpha *= clamp(k * 1.4)
  lift(b, 80, 'rgba(0,0,0,0.45)')
  pill(b, 0, 0, w, h, '#f6f7f9', 44)
  ground(b)
  draw()
  b.g.restore()
}
const pop = (b: Brush, delay: number) => overshoot(phase(b.t, delay, 0.5))
const at = (b: Brush, delay: number, x: number, y: number, draw: () => void) => {
  const s = pop(b, delay)
  if (s <= 0) return
  b.g.save()
  b.g.translate(x, y)
  b.g.scale(s, s)
  draw()
  b.g.restore()
}

DRAW['sc-home'] = (b) => {
  const [time, head] = lines(b, ['9:41', 'Buenos días'])
  const notes = items(b, ['Tu video está listo', 'Nuevo seguidor', 'Reunión a las 4', 'Pago recibido'])
  fit(b, 700)
  phone(
    b,
    () => {
      photo(b, 0, 0, 0, 436, 896, 0, 1.05 + 0.02 * b.t)
      b.g.fillStyle = 'rgba(8,10,16,0.45)'
      b.g.fillRect(-218, -448, 436, 896)
      write(b, time, 0, -280, 130, '#ffffff')
      write(b, head, 0, -190, 34, 'rgba(255,255,255,0.85)', 600)
      notes.slice(0, 4).forEach((note, i) => {
        const k = springy(phase(b.t, 0.8 + i * 0.55, 0.9))
        if (k <= 0) return
        const y = -80 + i * 118
        b.g.save()
        b.g.translate((1 - k) * 460, 0)
        pill(b, 0, y, 396, 102, 'rgba(255,255,255,0.9)', 30)
        pill(b, -152, y, 62, 62, b.accent, 18)
        glyph(b, ['play', 'user', 'calendar', 'check'][i], -152, y, 36, over(b.accent), 2.4)
        write(b, note, -108, y - 12, fitted(b, note, 28, 280), '#14161c', 800, 'left')
        write(b, 'ahora', -108, y + 24, 22, 'rgba(20,22,28,0.55)', 600, 'left')
        b.g.restore()
      })
    },
    true,
  )
}

DRAW['sc-dashboard'] = (b) => {
  const [head] = lines(b, ['Tu resumen'])
  const cards = items(b, ['Ventas|$12480', 'Clientes|842', 'Visitas|31200'])
  fit(b, 1300)
  board(b, 1240, 760, () => {
    write(b, head, -560, -310, 54, b.ink, 800, 'left')
    cards.slice(0, 3).forEach((row, i) => {
      const [label, value = '0'] = row.split('|')
      const goal = Number(value.replace(/[^\d.]/g, '')) || 100
      const money = value.trim().startsWith('$') ? '$' : ''
      at(b, 0.4 + i * 0.15, -390 + i * 390, -180, () => {
        lift(b, 30, 'rgba(0,0,0,0.16)')
        pill(b, 0, 0, 360, 150, i === 0 ? b.accent : '#ffffff', 30)
        ground(b)
        const color = i === 0 ? over(b.accent) : b.ink
        write(b, label, -150, -36, 30, color, 600, 'left')
        write(b, money + Math.round(goal * expoOut(phase(b.t, 0.6, 1.8))).toLocaleString('es-ES'), -150, 26, 56, color, 800, 'left')
      })
    })
    for (let i = 0; i < 14; i++) {
      const h = (90 + 250 * (0.25 + 0.75 * hash(i + 3)) * (0.5 + i / 26)) * springy(phase(b.t, 0.9 + i * 0.05, 1))
      pill(b, -540 + i * 83, 322 - h / 2, 52, h, i === 13 ? b.accent : rgba(b.ink, 0.16), 14)
      write(b, String(i * 2 + 2), -540 + i * 83, 356, 22, rgba(b.ink, 0.55), 600)
    }
  })
}

DRAW['sc-shop'] = (b) => {
  const [name, price, action] = lines(b, ['Auriculares Pro', '$79', 'Añadir al carrito'])
  fit(b, 700)
  phone(b, () => {
    photo(b, Math.floor(b.t / 2.4) % photoCount(b, 3), 0, -190, 436, 500, 0, 1 + 0.03 * b.t)
    const up = expoOut(phase(b.t, 0.5, 0.7))
    pill(b, 0, 270 + (1 - up) * 300, 436, 430, '#ffffff', 40)
    write(b, name, -190, 110, fitted(b, name, 40, 370), b.ink, 800, 'left')
    for (let i = 0; i < 5; i++) glyph(b, 'star', -176 + i * 38, 162, 32 * pop(b, 0.9 + i * 0.08), '#ffb400', 2, '#ffb400')
    write(b, price, -190, 235, 66, b.ink, 800, 'left')
    const t = b.t % 4
    const press = 1 - 0.07 * clamp(1 - Math.abs(t - 2.6) / 0.12)
    pill(b, 0, 350, 380 * press, 100 * press, b.accent)
    write(b, t > 2.7 ? '¡Añadido!' : action, 0, 352, 34, over(b.accent))
    burst(b, 'ondas', 0, 350, phase(t, 2.6, 0.7))
    if (t > 1.7 && t < 3.4) {
      const [x, y] = travel([260, 560], [60, 366], phase(t, 1.7, 0.8))
      pointer(b, 'toque', x, y, 1.4, press < 1 ? 1 : 0)
    }
  })
}

DRAW['sc-profile'] = (b) => {
  const [handle, bio, action] = lines(b, ['@tumarca', 'Ideas que se mueven', 'Seguir'])
  fit(b, 700)
  const followers = Math.round((b.value || 24800) * expoOut(phase(b.t, 0.6, 2)))
  phone(b, () => {
    at(b, 0.3, 0, -250, () => {
      pill(b, 0, 0, 190, 190, b.accent)
      photo(b, 0, 0, 0, 170, 170, 85)
    })
    write(b, handle, 0, -112, 42, b.ink)
    write(b, bio, 0, -66, 28, soft(b), 600)
    write(b, followers.toLocaleString('es-ES'), 0, 6, 60, b.ink)
    write(b, 'seguidores', 0, 50, 24, soft(b), 600)
    const done = b.t % 5 > 2.4
    pill(b, 0, 118, 300, 78, done ? '#e4e6ea' : b.accent)
    write(b, done ? 'Siguiendo' : action, 0, 120, 30, done ? b.ink : over(b.accent))
    burst(b, 'chispas', 0, 118, phase(b.t % 5, 2.4, 0.6))
    for (let i = 0; i < 6; i++) at(b, 0.8 + i * 0.1, ((i % 3) - 1) * 142, 250 + Math.floor(i / 3) * 142, () => photo(b, i + 1, 0, 0, 134, 134, 12))
  })
}

DRAW['sc-music'] = (b) => {
  const [song, artist] = lines(b, ['Luz de noche', 'Tu Banda'])
  fit(b, 700)
  phone(
    b,
    () => {
      photo(b, 0, 0, 0, 436, 896, 0, 2.4)
      b.g.fillStyle = 'rgba(10,10,16,0.72)'
      b.g.fillRect(-218, -448, 436, 896)
      b.g.save()
      b.g.translate(0, -170)
      b.g.rotate(b.t * 0.6)
      lift(b, 50, rgba(b.accent, 0.5))
      pill(b, 0, 0, 330, 330, '#0b0b10')
      ground(b)
      photo(b, 0, 0, 0, 300, 300, 150)
      pill(b, 0, 0, 64, 64, '#0b0b10')
      b.g.restore()
      write(b, song, 0, 60, fitted(b, song, 46, 390), '#ffffff')
      write(b, artist, 0, 110, 28, 'rgba(255,255,255,0.65)', 600)
      for (let i = 0; i < 22; i++) {
        const h = 14 + 76 * Math.abs(Math.sin(b.t * (3 + hash(i) * 5) + i))
        pill(b, -189 + i * 18, 205, 10, h, i % 3 ? b.accent : '#ffffff')
      }
      const p = (b.t / 12) % 1
      pill(b, 0, 290, 380, 8, 'rgba(255,255,255,0.22)')
      pill(b, -190 + 190 * p, 290, 380 * p, 8, b.accent)
      glyph(b, 'skip-back', -110, 370, 46, '#ffffff', 2, '#ffffff')
      pill(b, 0, 370, 100, 100, '#ffffff')
      glyph(b, 'pause', 0, 370, 46, '#111312', 2, '#111312')
      glyph(b, 'skip-forward', 110, 370, 46, '#ffffff', 2, '#ffffff')
    },
    true,
  )
}

DRAW['sc-map'] = (b) => {
  const [place, detail] = lines(b, ['Nuestro local', 'A 5 minutos de ti'])
  fit(b, 1300)
  board(b, 1240, 760, () => {
    b.g.save()
    b.g.beginPath()
    b.g.roundRect(-620, -380, 1240, 760, 44)
    b.g.clip()
    b.g.fillStyle = '#e8ecef'
    b.g.fillRect(-620, -380, 1240, 760)
    for (let i = 0; i < 34; i++) pill(b, -560 + hash(i) * 1120, -330 + hash(i + 40) * 660, 70 + hash(i + 3) * 150, 50 + hash(i + 5) * 100, i % 6 ? '#dfe4e8' : '#cfe8cf', 16)
    b.g.strokeStyle = '#ffffff'
    b.g.lineWidth = 26
    for (const y of [-190, 40, 250]) {
      b.g.beginPath()
      b.g.moveTo(-640, y)
      b.g.lineTo(640, y + 50)
      b.g.stroke()
    }
    // Los nombres de las calles.
    write(b, 'Av. Winston Churchill', -250, -208, 24, '#8a939c', 600)
    write(b, 'Calle El Conde', 200, 66, 24, '#8a939c', 600)
    write(b, 'Av. 27 de Febrero', -60, 270, 24, '#8a939c', 600)
    write(b, 'Parque Mirador', 420, -300, 24, '#5f8f5f', 700)
    // La ruta se va dibujando hasta el sitio.
    const route: [number, number][] = [[-470, 270], [-300, 280], [-270, 60], [30, 80], [60, -160], [240, -150]]
    const p = expoInOut(phase(b.t, 0.8, 1.6)) * (route.length - 1)
    b.g.strokeStyle = b.accent
    b.g.lineWidth = 18
    b.g.lineCap = 'round'
    b.g.lineJoin = 'round'
    b.g.beginPath()
    b.g.moveTo(...route[0])
    for (let i = 1; i <= Math.floor(p); i++) b.g.lineTo(...route[i])
    const next = route[Math.floor(p) + 1]
    if (next) {
      const [x, y] = route[Math.floor(p)]
      b.g.lineTo(mixed(x, next[0], p % 1), mixed(y, next[1], p % 1))
    }
    b.g.stroke()
    b.g.restore()
    pill(b, -470, 270, 44, 44, '#2f80ed')
    const drop = springy(phase(b.t, 2.3, 1))
    if (drop > 0) {
      const wave = (b.t * 0.9) % 1
      b.g.beginPath()
      b.g.arc(240, -150, 20 + wave * 110, 0, TAU)
      b.g.strokeStyle = rgba(b.accent, 1 - wave)
      b.g.lineWidth = 8
      b.g.stroke()
      glyph(b, 'map-pin', 240, -210 - (1 - drop) * 260, 130, '#111312', 2, b.accent)
    }
    at(b, 2.8, 330, 220, () => {
      lift(b, 40)
      pill(b, 0, 0, 480, 170, '#ffffff', 32)
      ground(b)
      photo(b, 0, -160, 0, 130, 130, 22)
      write(b, place, -76, -26, fitted(b, place, 36, 290), b.ink, 800, 'left')
      write(b, detail, -76, 28, fitted(b, detail, 28, 290), soft(b), 600, 'left')
    })
  })
}

DRAW['sc-calendar'] = (b) => {
  const [month, action, done] = lines(b, ['Diciembre', 'Reservar este día', '¡Reservado!'])
  fit(b, 1000)
  board(b, 900, 820, () => {
    write(b, month, 0, -340, 56, b.ink)
    const chosen = Math.max(1, Math.min(31, Math.round(b.value || 18))) - 1
    const t = b.t % 5
    for (let i = 0; i < 31; i++) {
      const x = ((i % 7) - 3) * 112
      const y = -225 + Math.floor(i / 7) * 94
      at(b, 0.2 + i * 0.015, x, y, () => {
        const on = i === chosen && t > 1.9
        if (on) pill(b, 0, 0, 82 * overshoot(phase(t, 1.9, 0.4)), 82 * overshoot(phase(t, 1.9, 0.4)), b.accent)
        write(b, String(i + 1), 0, 2, 34, on ? over(b.accent) : b.ink, 700)
      })
    }
    pill(b, 0, 320, 620, 100, t > 3 ? b.ink : b.accent)
    write(b, t > 3 ? done : action, 0, 322, 38, t > 3 ? '#ffffff' : over(b.accent))
    const spot: [number, number] = [((chosen % 7) - 3) * 112, -225 + Math.floor(chosen / 7) * 94]
    burst(b, 'ondas', ...spot, phase(t, 1.9, 0.6), 0.8)
    burst(b, 'chispas', 0, 320, phase(t, 3, 0.6))
    if (t > 0.9 && t < 3.6) {
      const [x, y] = t < 2.3 ? travel([420, 420], [spot[0] + 20, spot[1] + 20], phase(t, 0.9, 0.95)) : travel([spot[0] + 20, spot[1] + 20], [40, 340], phase(t, 2.3, 0.65))
      pointer(b, 'mano', x, y, 1.5, Math.max(clamp(1 - Math.abs(t - 1.9) / 0.09), clamp(1 - Math.abs(t - 3) / 0.09)))
    }
  })
}

DRAW['sc-messages'] = (b) => {
  const [who] = lines(b, ['Soporte'])
  const talk = items(b, ['Hola, ¿tienen disponible?', '¡Sí! Quedan pocas unidades', '¿Hacen envíos?', 'Hoy mismo te llega'])
  fit(b, 700)
  phone(b, () => {
    pill(b, 0, -340, 440, 130, '#ffffff', 0)
    pill(b, -150, -330, 62, 62, b.accent)
    write(b, who, -104, -328, 34, b.ink, 800, 'left')
    let y = -220
    talk.slice(0, 6).forEach((text, i) => {
      const mine = i % 2 === 0
      const from = 0.6 + i * 0.9
      if (b.t < from - 0.45) return
      const w = Math.min(310, wide(b, text, 25, 600) + 50)
      const x = mine ? 195 - w / 2 : -195 + w / 2
      if (b.t < from) {
        pill(b, mine ? 150 : -150, y, 90, 56, mine ? b.accent : '#e4e6ea')
        for (let d = 0; d < 3; d++) pill(b, (mine ? 130 : -170) + d * 20, y - Math.max(0, Math.sin(b.t * 12 - d)) * 8, 12, 12, mine ? over(b.accent) : soft(b))
      } else {
        const s = overshoot(phase(b.t, from, 0.35))
        pill(b, x, y, w * s, 66 * s, mine ? b.accent : '#ffffff', 28)
        write(b, text, x, y + 1, fitted(b, text, 25, w - 36, 600) * s, mine ? over(b.accent) : b.ink, 600)
      }
      y += 94
    })
  })
}

DRAW['sc-payment'] = (b) => {
  const [amount, action, done] = lines(b, ['$49.00', 'Pagar ahora', '¡Pago recibido!'])
  fit(b, 900)
  board(b, 760, 800, () => {
    const t = b.t % 5
    const paid = phase(t, 2.5, 0.5)
    if (paid > 0) {
      const k = springy(paid)
      lift(b, 50, rgba(b.accent, 0.8))
      pill(b, 0, -110, 260 * k, 260 * k, b.accent)
      ground(b)
      glyph(b, 'check', 0, -110, 150 * k, over(b.accent), 3)
      write(b, done, 0, 120, 60, b.ink)
      write(b, amount, 0, 210, 50, soft(b), 700)
      burst(b, 'chispas', 0, -110, phase(t, 2.5, 0.8), 1.8)
      return
    }
    const turn = expoOut(phase(t, 0.3, 0.9))
    b.g.save()
    b.g.translate(0, -140)
    b.g.scale(Math.max(0.05, turn), 1)
    const card = b.g.createLinearGradient(-280, -170, 280, 170)
    card.addColorStop(0, '#2b2f3a')
    card.addColorStop(1, b.accent)
    lift(b, 50)
    pill(b, 0, 0, 560, 340, card, 36)
    ground(b)
    pill(b, -200, -70, 90, 68, '#ffd36b', 14)
    write(b, '••••  ••••  ••••  4821', 0, 30, 42, '#ffffff', 700)
    write(b, 'TU NOMBRE', -230, 112, 28, 'rgba(255,255,255,0.85)', 700, 'left')
    b.g.restore()
    write(b, amount, 0, 120, 80, b.ink)
    const press = 1 - 0.06 * clamp(1 - Math.abs(t - 2.2) / 0.12)
    pill(b, 0, 280, 560 * press, 106 * press, b.accent)
    write(b, action, 0, 282, 40, over(b.accent))
    if (t > 1.3) {
      const [x, y] = travel([340, 440], [60, 296], phase(t, 1.3, 0.8))
      pointer(b, 'mano', x, y, 1.6, press < 1 ? 1 : 0)
    }
  })
}

DRAW['sc-video'] = (b) => {
  const [title, channel] = lines(b, ['Así se hizo', 'Tu Canal'])
  fit(b, 1300)
  board(b, 1200, 840, () => {
    photo(b, Math.floor(b.t / 3) % photoCount(b, 3), 0, -80, 1160, 620, 30, 1 + 0.025 * (b.t % 3))
    const p = (b.t / 9) % 1
    pill(b, 0, 200, 1100, 10, 'rgba(255,255,255,0.4)')
    pill(b, -550 + 550 * p, 200, 1100 * p, 10, b.accent)
    pill(b, -550 + 1100 * p, 200, 28, 28, '#ffffff')
    if (b.t < 1.2) {
      at(b, 0.3, 0, -80, () => {
        pill(b, 0, 0, 170, 170, 'rgba(0,0,0,0.55)')
        glyph(b, 'play', 6, 0, 80, '#ffffff', 2, '#ffffff')
      })
    }
    write(b, title, -560, 290, fitted(b, title, 50, 720), b.ink, 800, 'left')
    write(b, channel, -560, 355, 30, soft(b), 600, 'left')
    const liked = b.t % 6 > 3
    pill(b, 420, 315, 240, 90, liked ? b.accent : '#e9ebee')
    glyph(b, 'heart', 350, 315, 46 * (1 + 0.4 * Math.max(0, Math.sin(phase(b.t % 6, 3, 0.4) * Math.PI))), liked ? over(b.accent) : b.ink, 2.2, liked ? over(b.accent) : undefined)
    write(b, (1200 + (liked ? 1 : 0)).toLocaleString('es-ES'), 450, 318, 36, liked ? over(b.accent) : b.ink)
  })
}

DRAW['sc-search'] = (b) => {
  const [query] = lines(b, ['zapatillas'])
  const results = items(b, ['Zapatillas urbanas|$59', 'Zapatillas de correr|$74', 'Zapatillas clásicas|$45'])
  fit(b, 1100)
  const up = expoInOut(phase(b.t, 2, 0.6))
  b.g.save()
  b.g.translate(0, mixed(0, -300, up))
  const k = overshoot(phase(b.t, 0, 0.5))
  lift(b, 60)
  pill(b, 0, 0, 900 * k, 130 * k, '#ffffff')
  ground(b)
  glyph(b, 'search', -385, 0, 60 * k, '#111312', 2.4)
  const text = typed(query, phase(b.t, 0.5, 1.2))
  write(b, text, -325, 3, 50, '#111312', 600, 'left')
  if (Math.floor(b.t * 2.5) % 2 === 0 && b.t < 2.2) pill(b, -320 + wide(b, text, 50, 600), 0, 5, 60, b.accent, 2)
  b.g.restore()
  results.slice(0, 3).forEach((row, i) => {
    const [name, price = ''] = row.split('|')
    const p = expoOut(phase(b.t, 2.3 + i * 0.18, 0.6))
    if (p <= 0) return
    const y = -120 + i * 180 + (1 - p) * 200
    b.g.save()
    b.g.globalAlpha *= p
    lift(b, 40)
    pill(b, 0, y, 900, 156, '#ffffff', 32)
    ground(b)
    photo(b, i, -360, y, 130, 130, 22)
    write(b, name, -270, y - 4, fitted(b, name, 42, 520), '#111312', 800, 'left')
    write(b, price, 410, y, 46, '#111312', 800, 'right')
    b.g.restore()
  })
}

DRAW['sc-onboarding'] = (b) => {
  const slides = lines(b, ['Escribe tu idea', 'Elige el estilo', 'Publica en un clic'])
  fit(b, 700)
  phone(b, () => {
    const span = 1.9
    const index = Math.floor(b.t / span) % 3
    const move = expoInOut(phase(b.t % span, span - 0.55, 0.55))
    for (let i = 0; i < 3; i++) {
      let offset = i - index - move
      if (offset < -1.5) offset += 3
      if (offset > 1.5) offset -= 3
      const x = offset * 436
      photo(b, i, x, -130, 360, 440, 40)
      write(b, slides[i], x, 160, fitted(b, slides[i], 40, 380), b.ink)
    }
    for (let i = 0; i < 3; i++) pill(b, -40 + i * 40, 240, i === index ? 40 : 16, 16, i === index ? b.accent : '#cfd3da')
    pill(b, 0, 345, 340, 94, b.accent)
    write(b, index === 2 ? 'Empezar' : 'Siguiente', 0, 347, 34, over(b.accent))
  })
}

DRAW['sc-install'] = (b) => {
  const [name, action, done] = lines(b, ['Tu Aplicación', 'Instalar', 'Abrir'])
  fit(b, 1000)
  board(b, 900, 520, () => {
    at(b, 0.3, -260, -60, () => {
      pill(b, 0, 0, 240, 240, b.accent, 56)
      glyph(b, 'sparkles', 0, 0, 140, over(b.accent), 2.2)
    })
    write(b, name, -90, -110, fitted(b, name, 60, 480), b.ink, 800, 'left')
    for (let i = 0; i < 5; i++) glyph(b, 'star', -66 + i * 52, -36, 44 * pop(b, 0.5 + i * 0.07), '#ffb400', 2, '#ffb400')
    const t = b.t % 5.5
    const p = expoInOut(phase(t, 1.4, 2.2))
    if (p > 0 && p < 1) {
      b.g.beginPath()
      b.g.arc(0, 140, 74, -Math.PI / 2, -Math.PI / 2 + p * TAU)
      b.g.strokeStyle = b.accent
      b.g.lineWidth = 18
      b.g.lineCap = 'round'
      b.g.stroke()
      write(b, `${Math.round(p * 100)}%`, 0, 142, 36, b.ink)
    } else {
      pill(b, 0, 140, 420, 106, p >= 1 ? b.ink : b.accent)
      write(b, p >= 1 ? done : action, 0, 142, 42, p >= 1 ? '#ffffff' : over(b.accent))
    }
    burst(b, 'ondas', 0, 140, phase(t, 1.35, 0.6))
    if (t < 1.8) {
      const [x, y] = travel([420, 330], [50, 156], phase(t, 0.5, 0.75))
      pointer(b, 'flecha', x, y, 1.6, clamp(1 - Math.abs(t - 1.35) / 0.09))
    }
  })
}

DRAW['sc-pricing'] = (b) => {
  const [head] = lines(b, ['Elige tu plan'])
  const plans = items(b, ['Básico|$0', 'Pro|$12', 'Equipo|$29'])
  fit(b, 1400)
  write(b, head, 0, -380, 74 * pop(b, 0), b.panel)
  plans.slice(0, 3).forEach((row, i) => {
    const [name, price = ''] = row.split('|')
    const star = i === 1
    const k = expoOut(phase(b.t, 0.25 + i * 0.16, 0.7))
    const raise = star ? expoInOut(phase(b.t, 1.5, 0.6)) : 0
    b.g.save()
    b.g.translate((i - 1) * 440, (1 - k) * 500 - raise * 40 + 40)
    b.g.scale(1 + raise * 0.08, 1 + raise * 0.08)
    b.g.globalAlpha *= k
    lift(b, star ? 80 : 40, star ? rgba(b.accent, 0.6) : undefined)
    pill(b, 0, 0, 390, 620, star ? b.accent : '#ffffff', 44)
    ground(b)
    const color = star ? over(b.accent) : '#111312'
    write(b, name, 0, -230, 44, color)
    write(b, price, 0, -130, 100, color)
    write(b, 'al mes', 0, -56, 28, rgba(color, 0.6), 600)
    const included = [['3 videos al mes', 'Exporta en 720p', 'Soporte por correo', '1 persona'], ['Videos sin límite', 'Exporta en 4K', 'Sin marca de agua', 'Todas las plantillas'], ['5 personas', 'Biblioteca compartida', 'Soporte prioritario', 'Marca de equipo']]
    for (let r = 0; r < 3; r++) {
      glyph(b, 'check', -150, 30 + r * 66, 34 * pop(b, 1 + r * 0.1 + i * 0.1), color, 3)
      write(b, included[i][r], -118, 31 + r * 66, 26, rgba(color, 0.82), 500, 'left')
    }
    pill(b, 0, 250, 300, 76, star ? color : b.accent)
    write(b, 'Elegir', 0, 252, 30, star ? b.accent : over(b.accent))
    b.g.restore()
  })
}

DRAW['sc-testimonials'] = (b) => {
  const quotes = items(b, ['Me ahorró horas|Ana', 'Facilísimo de usar|Luis', 'Se ve profesional|Marta', 'Lo recomiendo|José', 'Mis ventas subieron|Eva', 'Excelente apoyo|Raúl'])
  fit(b, 1400)
  for (let col = 0; col < 3; col++) {
    const dir = col % 2 ? 1 : -1
    const k = expoOut(phase(b.t, col * 0.15, 0.9))
    for (let i = -1; i < 5; i++) {
      const [text, who = ''] = quotes[wrapIndex(i + col * 2, quotes.length)].split('|')
      const span = 260
      const y = (((i * span + b.t * 70 * dir) % (span * 5)) + span * 5) % (span * 5) - span * 2.5 + (1 - k) * 500 * -dir
      const x = (col - 1) * 450
      lift(b, 30)
      pill(b, x, y, 420, 230, '#ffffff', 34)
      ground(b)
      for (let s = 0; s < 5; s++) glyph(b, 'star', x - 150 + s * 40, y - 70, 32, '#ffb400', 2, '#ffb400')
      write(b, text, x - 170, y, fitted(b, text, 36, 350), '#111312', 800, 'left')
      photo(b, i + col, x - 140, y + 68, 60, 60, 30)
      write(b, who, x - 96, y + 70, 28, '#5b606b', 600, 'left')
    }
  }
}

DRAW['sc-tasks'] = (b) => {
  const names = lines(b, ['Por hacer', 'En marcha', 'Listo'])
  const tasks = items(b, ['Guion', 'Imágenes', 'Montaje', 'Publicar'])
  fit(b, 1400)
  const t = b.t % 6
  const move = expoInOut(phase(t, 2, 1))
  const finish = expoInOut(phase(t, 3.8, 1))
  names.forEach((name, c) => {
    const x = (c - 1) * 440
    at(b, c * 0.12, x, 30, () => {
      pill(b, 0, 0, 400, 700, 'rgba(255,255,255,0.86)', 40)
      write(b, name, 0, -295, 38, '#111312')
    })
  })
  const place = (col: number, row: number): [number, number] => [(col - 1) * 440, -180 + row * 140]
  tasks.slice(0, 4).forEach((task, i) => {
    let [x, y] = place(0, i)
    let tilt = 0
    if (i === 0) {
      const a = place(0, 0)
      const mid = place(1, 0)
      const end = place(2, 0)
      x = mixed(mixed(a[0], mid[0], move), end[0], finish)
      y = a[1]
      tilt = 0.08 * (Math.sin(move * Math.PI) + Math.sin(finish * Math.PI))
    } else y = place(0, i - (move > 0.5 ? 1 : 0))[1]
    const s = pop(b, 0.4 + i * 0.12)
    if (s <= 0) return
    b.g.save()
    b.g.translate(x, y)
    b.g.rotate(tilt)
    b.g.scale(s, s)
    lift(b, tilt > 0.01 ? 60 : 24)
    pill(b, 0, 0, 360, 118, i === 0 && finish > 0.95 ? b.accent : '#ffffff', 28)
    ground(b)
    glyph(b, i === 0 && finish > 0.95 ? 'check' : 'list', -135, 0, 44, '#111312', 2.4)
    write(b, task, -90, 3, 36, '#111312', 800, 'left')
    b.g.restore()
  })
  const [x] = place(0, 0)
  const hand = t < 1.9 ? travel([-200, 420], [x + 40, -150], phase(t, 1, 0.85)) : ([mixed(mixed(x, 0, move), 440, finish) + 40, -150] as [number, number])
  if (t > 1 && t < 5.2) pointer(b, move > 0 && finish < 1 ? 'puno' : 'mano', hand[0], hand[1], 1.6)
}
