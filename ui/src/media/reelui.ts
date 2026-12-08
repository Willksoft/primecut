/**
 * Las piezas del reel de efectos de interfaz (un paquete de After Effects): letras que caen con estela, tecleo con
 * un cursor fino de color, un cursor que recorre la pantalla (de Mac, de Windows, moderno o la mano que agarra) y un
 * carrusel sobre una curva en el que crece lo que pasa por el medio. Hechas aquí, sin copiar el paquete; el barrido de
 * píxeles va aparte, como animación de capa y transición (model/pixelwipe.ts).
 */
import { clamp, DRAW, hash, rgba, TAU, type Brush } from './elements'
import { photo, photoCount, rounded } from './kit'
import { blur, burst, expoInOut, expoOut, fitted, phase, pointer, room, rows, step, travel, wide, write } from './stage'

const linesOf = (b: Brush, usual: string) => {
  const list = rows(b.title.text)
  return list.length ? list : [usual]
}

// ---------- Letras que caen con estela ----------

/** Cae acelerando hasta 0,62 y bota un poco al tocar el suelo: 0 arriba, 1 en su sitio. */
function fall(p: number): number {
  if (p <= 0) return 0
  if (p < 0.62) return (p / 0.62) ** 2
  const q = (p - 0.62) / 0.38
  return 1 - 0.09 * Math.sin(Math.min(1, q) * Math.PI) * (1 - q)
}

DRAW['tx-caen'] = (b) => {
  const all = linesOf(b, 'Tu texto')
  const { index, age, every } = step(b, all.length, 2.8)
  const value = all[index]
  const weight = 700
  const size = fitted(b, value, 130, room(b), weight)
  const letters = Array.from(value)
  const gap = Math.min(0.07, 0.9 / Math.max(1, letters.length))
  // Con varias frases, la que se va cae hacia abajo y se apaga.
  const out = all.length > 1 ? phase(age, every - 0.4, 0.4) : 0
  let x = -wide(b, value, size, weight) / 2
  letters.forEach((letter, i) => {
    const w = wide(b, letter, size, weight)
    const p = phase(age, 0.05 + i * gap, 0.6)
    if (p > 0 && letter.trim()) {
      const k = fall(p)
      // Mientras cae se estira a lo alto (como con desenfoque de movimiento) y al llegar se aplasta un momento.
      const falling = p < 0.62 ? p / 0.62 : 0
      const squash = p >= 0.62 ? 0.12 * Math.sin(clamp((p - 0.62) / 0.2) * Math.PI) : 0
      const tall = 1 + 1.3 * falling - squash
      const y = -(1 - k) * size * 1.5 + out * out * size * 1.6
      const g = b.g
      // La estela: dos copias más arriba y más tenues mientras cae.
      for (let ghost = 2; ghost >= 0; ghost--) {
        if (ghost > 0 && falling <= 0) continue
        g.save()
        g.globalAlpha *= clamp(p * 4) * (1 - out) * (ghost === 0 ? 1 : 0.22 / ghost)
        blur(b, falling * 6 + ghost * 3)
        g.translate(x + w / 2, y - ghost * size * 0.35 * falling)
        g.scale(1, tall)
        write(b, letter, 0, 0, size, b.panel, weight)
        g.restore()
      }
    }
    x += w
  })
}

// ---------- Tecleo con cursor de color ----------

DRAW['tx-teclea'] = (b) => {
  const all = linesOf(b, 'Tu texto')
  const speed = 0.085
  const hold = 1.3
  const spans = all.map((l) => Array.from(l).length * speed + hold + 0.4)
  const total = spans.reduce((a, c) => a + c, 0)
  let t = b.t % total
  let i = 0
  while (i < spans.length - 1 && t > spans[i]) t -= spans[i++]
  const value = all[i]
  const letters = Array.from(value)
  const weight = 700
  const size = fitted(b, value, 110, room(b) - 60, weight)
  const typed = Math.min(letters.length, Math.floor(t / speed))
  const shown = letters.slice(0, typed).join('')
  const leave = phase(t, letters.length * speed + hold, 0.4)
  // Se centra con la frase entera: así no se corre mientras se escribe.
  const left = -wide(b, value, size, weight) / 2
  const g = b.g
  g.save()
  g.globalAlpha *= 1 - leave
  write(b, shown, left, 0, size, b.panel, weight, 'left')
  // El cursor fino va justo detrás de la última letra y parpadea cuando no se escribe.
  const caretX = left + wide(b, shown, size, weight) + size * 0.06
  const busy = typed < letters.length
  if (busy || Math.floor(t * 2.2) % 2 === 0) {
    g.shadowColor = rgba(b.accent, 0.8)
    g.shadowBlur = size * 0.25 * b.u
    g.fillStyle = b.accent
    g.beginPath()
    g.roundRect(caretX, -size * 0.52, Math.max(3, size * 0.065), size * 1.04, size * 0.03)
    g.fill()
  }
  g.restore()
}

// ---------- Cursor que recorre la pantalla ----------

/** Qué dibujo de pointer() lleva cada cursor de los ajustes (ver CURSOR_STYLES en model/kit-reelui.ts). */
const POINTER_OF: Record<string, string> = { mac: 'flecha', windows: 'blanca', moderna: 'moderna' }

DRAW['cl-cursor'] = (b) => {
  const style = b.title.graphic?.style ?? 'mac'
  const hand = style === 'mano'
  const W = Math.min(b.frame.w, b.frame.h * 1.6)
  const stops: [number, number][] = [
    [-0.3 * W, -0.16 * W],
    [0.26 * W, -0.05 * W],
    [-0.08 * W, 0.18 * W],
  ]
  const every = Math.max(0.8, b.title.graphic?.interval ?? 1.3)
  const n = stops.length
  const t = b.t % (every * n)
  const i = Math.floor(t / every)
  const local = t - i * every
  const from = stops[(i + n - 1) % n]
  const to = stops[i]
  const go = phase(local, 0, every * 0.55)
  const move = expoInOut(go)
  const at = every * 0.68
  const press = clamp(1 - Math.abs(local - at) / 0.09)
  // La mano arrastra: cerrada mientras viaja, abierta al soltar.
  const kind = hand ? (go > 0 && go < 1 ? 'agarrando' : 'abierta') : (POINTER_OF[style] ?? 'flecha')
  if (!hand) burst(b, 'ondas', to[0], to[1], phase(local, at, 0.6), 1)
  const g = b.g
  g.save()
  g.globalAlpha *= clamp(b.t * 5)
  // Desenfoque de movimiento: copias tenues por detrás mientras corre.
  if (go > 0 && go < 1) {
    for (let k = 4; k >= 1; k--) {
      const [gx, gy] = travel(from, to, expoInOut(Math.max(0, go - k * 0.035)), 0.22)
      g.save()
      g.globalAlpha *= 0.12
      pointer(b, kind, gx, gy, 1.8, 0)
      g.restore()
    }
  }
  const [x, y] = travel(from, to, move, 0.22)
  pointer(b, kind, x, y, 1.8, press)
  g.restore()
}

// ---------- Carrusel en curva ----------

/** Un punto de la curva que pasa por los tres puntos (izquierda, medio y derecha), con u de 0 a 1. */
function along(left: [number, number], mid: [number, number], right: [number, number], u: number): [number, number] {
  const c: [number, number] = [2 * mid[0] - (left[0] + right[0]) / 2, 2 * mid[1] - (left[1] + right[1]) / 2]
  const a = (1 - u) * (1 - u)
  const m = 2 * (1 - u) * u
  const z = u * u
  return [a * left[0] + m * c[0] + z * right[0], a * left[1] + m * c[1] + z * right[1]]
}

DRAW['car-curva'] = (b) => {
  const g = b.g
  const W = room(b)
  const left: [number, number] = [-W * 0.48, W * 0.035]
  const mid: [number, number] = [0, -W * 0.012]
  const right: [number, number] = [W * 0.48, W * 0.05]
  // En vertical caben menos y más grandes.
  const slots = W < b.frame.h ? 7 : 9
  const side = (W / slots) * 0.48
  // La línea de puntos por la que pasan, con un punto más grande en cada punta.
  const line = phase(b.t, 0, 0.7)
  for (let s = 0; s <= 90; s++) {
    const u = s / 90
    if (u > line) break
    const [x, y] = along(left, mid, right, u)
    g.beginPath()
    g.arc(x, y, W * 0.0018, 0, TAU)
    g.fillStyle = rgba(b.accent, 0.55)
    g.fill()
  }
  for (const end of [left, right]) {
    g.save()
    g.globalAlpha *= phase(b.t, 0.4, 0.3)
    g.shadowColor = rgba(b.accent, 0.9)
    g.shadowBlur = 14 * b.u
    g.beginPath()
    g.arc(end[0], end[1], W * 0.006, 0, TAU)
    g.fillStyle = '#ffffff'
    g.fill()
    g.restore()
  }
  // Avanza sin parar: un hueco cada «Cada» segundos.
  const every = Math.max(0.4, b.title.graphic?.interval ?? 1.4)
  const offset = b.t / every
  const shift = offset - Math.floor(offset)
  const count = photoCount(b, 7)
  const cards: { x: number; y: number; w: number; h: number; near: number; index: number; alpha: number }[] = []
  for (let k = -1; k <= slots; k++) {
    const u = (k + shift) / (slots - 1)
    if (u < -0.08 || u > 1.08) continue
    const near = Math.exp(-(((u - 0.5) / 0.14) ** 2))
    const h = side * (1 + 1.6 * near)
    const w = h * (1 + 0.32 * near)
    let [x, y] = along(left, mid, right, Math.max(0, Math.min(1, u)))
    // Al empezar salen todas juntas del centro, como un montón, y se reparten por la línea.
    const spread = expoOut(phase(b.t, 0.15 + hash(k + 3) * 0.25, 0.9))
    x = (hash(k + 11) - 0.5) * side * 2.4 * (1 - spread) + x * spread
    y = (hash(k + 29) - 0.5) * side * 2.4 * (1 - spread) + y * spread
    const edge = clamp(Math.min(u + 0.08, 1.08 - u) / 0.12)
    cards.push({ x, y, w: w * (0.6 + 0.4 * spread), h: h * (0.6 + 0.4 * spread), near, index: k - Math.floor(offset), alpha: edge * clamp(b.t * 4) })
  }
  // Las del medio, encima.
  cards.sort((a, c) => a.near - c.near)
  for (const card of cards) {
    g.save()
    g.globalAlpha *= card.alpha
    g.shadowColor = 'rgba(0,0,0,0.45)'
    g.shadowBlur = 24 * b.u * (0.4 + card.near)
    g.shadowOffsetY = 8 * b.u
    photo(b, ((card.index % count) + count) % count, card.x, card.y, card.w, card.h, rounded(b, card.h * 0.26))
    g.restore()
  }
}

// ---------- Contador que rueda ----------

// El símbolo va delante o detrás según el estilo (COUNTER_SIDES en model/kit-reelui.ts); sin él, %, k y + van detrás.
DRAW['num-contador'] = (b) => {
  const graphic = b.title.graphic
  const target = Math.max(0, Math.round(graphic?.value ?? 1000))
  const symbol = (graphic?.second ?? '').trim().slice(0, 4)
  const after = (graphic?.style ?? (/^[%k+]/i.test(symbol) ? 'despues' : 'antes')) === 'despues'
  // «Cada» es lo que tarda en llegar: frena al final, como los de los paquetes de motion.
  const span = Math.max(0.3, graphic?.interval ?? 2)
  const p = phase(b.t, 0.1, span)
  // Normalizada para llegar justo al número: sin ella se queda a medio rodar la última cifra y salta al final.
  const k = (1 - 2 ** (-10 * p)) / (1 - 2 ** -10)
  const current = target * k
  // La velocidad (números por segundo) decide cuánto se emborrona cada cifra al rodar.
  const speed = p > 0 && p < 1 ? (target * 10 * Math.log(2) * 2 ** (-10 * p)) / span : 0
  const shown = Math.floor(current).toLocaleString('es-ES')
  const label = `${after ? '' : symbol}${Math.max(target, 1).toLocaleString('es-ES')}${after ? symbol : ''}`
  const weight = 800
  const size = fitted(b, label, 190, room(b), weight)
  const text = `${after ? '' : symbol}${shown}${after ? symbol : ''}`
  const g = b.g
  g.save()
  g.globalAlpha *= clamp(b.t * 6)
  let x = -wide(b, text, size, weight) / 2
  // Cifras desde la derecha: la de las unidades rueda sin parar; las demás, al llevarse una.
  const chars = Array.from(text)
  let place = chars.filter((c) => /\d/.test(c)).length - 1
  for (const c of chars) {
    const w = wide(b, c, size, weight)
    if (/\d/.test(c) && p < 1) {
      const scaled = current / 10 ** place
      // Una cifra de las decenas o más solo gira en la última unidad antes de llevarse una (de …99 a …00), como un cuentakilómetros.
      const roll = place === 0 ? scaled - Math.floor(scaled) : clamp((current % 10 ** place) - (10 ** place - 1))
      const smear = Math.min(1, speed / 10 ** place / 40)
      const digit = Math.floor(scaled) % 10
      // La que se va sube y se apaga; la siguiente llega de abajo encendiéndose (sin recorte: se ve rodar).
      for (const [value, dy] of [[digit, -roll], [(digit + 1) % 10, 1 - roll]] as const) {
        // Rápido, las dos se ven a la vez como una estela; despacio, cada una se enciende al llegar al centro.
        const alpha = clamp(1.1 - Math.abs(dy) * (1.3 - smear * 0.8))
        if (alpha <= 0) continue
        g.save()
        g.globalAlpha *= alpha
        blur(b, smear * 5)
        g.translate(x + w / 2, dy * size * 0.85)
        g.scale(1, 1 + smear * 0.35)
        write(b, String(value), 0, 0, size, b.panel, weight)
        g.restore()
      }
      place--
    } else {
      if (/\d/.test(c)) place--
      write(b, c, x + w / 2, 0, size, b.panel, weight)
    }
    x += w
  }
  g.restore()
  const caption = b.title.text.trim()
  if (caption) {
    g.save()
    g.globalAlpha *= phase(b.t, 0.4, 0.5)
    write(b, caption, 0, size * 0.85, size * 0.28, b.accent, 700)
    g.restore()
  }
}