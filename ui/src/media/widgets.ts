/**
 * Los widgets de iOS: el tiempo, próximos eventos, música, baterías y la pila que pasa de uno a
 * otro. Se dibujan con las medidas del video de referencia, en píxeles de un cuadro de 720 de alto:
 * a tamaño 1 salen como allí. No tienen entrada propia (se la da la capa, o «Aparece con»); el
 * tiempo que crece y la pila sí se mueven, y la estela la pone la cámara de las piezas.
 */
import { backless, clamp, dot, DRAW, icon, rgba, TAU, type Brush } from './elements'
import { appear, idle, photo, rounded } from './kit'
import { unit } from './parts'
import { phase, wide, write } from './stage'
import { isIconKind } from '../model/icons'
import { batteriesOf, dayBar, stackOf, STACK_USUAL, upNextOf, weatherOf, WEATHER_USUAL, WIDGET_KIT, type StackCard, type Weather, type WeatherDay } from '../model/kit-widgets'

/** Unidades de la pieza por píxel del video de referencia. */
const K = 1000 / 720
const WIDE = 354
const MEDIUM = 166
const LARGE = 355
const GREY = '#8e8e93'
/** La tarjeta sobresale un poco de donde se midió lo de dentro, como el borde suave del original. */
const OUT_X = 2
const OUT_Y = 1.5

/** Mezcla dos colores de seis cifras. */
function mix(a: string, c: string, k: number): string {
  const part = (hex: string, at: number) => parseInt(hex.slice(at, at + 2), 16)
  const value = (at: number) => Math.round(part(a, at) + (part(c, at) - part(a, at)) * k).toString(16).padStart(2, '0')
  return `#${value(1)}${value(3)}${value(5)}`
}

/** El desenfoque en píxeles de la referencia (el filtro va en píxeles del cuadro). */
const soft = (b: Brush, amount: number) => (amount > 0.2 ? `blur(${amount * K * b.u}px)` : 'none')

/** Pone la pieza (con «Aparece con» y «Mientras dura» si se eligieron) y dibuja en píxeles de la referencia. */
function widget(b: Brush, draw: () => void): void {
  b.g.save()
  if (b.title.graphic?.loop) idle(b, 0, 6)
  if (appear(b, 0, 0, 0.12, 'ninguno')) {
    b.g.scale(K, K)
    draw()
  }
  b.g.restore()
}

/**
 * La tarjeta con su sombra suave. Dentro de la pila va recta y sin sombra: las esquinas y la sombra
 * son del marco. Con el fondo quitado no se pinta.
 */
function slab(b: Brush, x: number, y: number, w: number, h: number, fill: string | CanvasGradient, stacked = false): void {
  if (backless(b, w * K, h * K)) return
  if (stacked) {
    b.g.fillStyle = fill
    b.g.fillRect(x - OUT_X, y - OUT_Y, w + OUT_X * 2, h + OUT_Y * 2)
    return
  }
  unit(() => {
    const g = b.g
    g.save()
    g.shadowColor = 'rgba(15, 30, 60, 0.16)'
    g.shadowBlur = 18 * K * b.u
    g.shadowOffsetY = 6 * K * b.u
    shape(b, x, y, w, h)
    g.fillStyle = fill
    g.fill()
    g.restore()
  })
}

function shape(b: Brush, x: number, y: number, w: number, h: number): void {
  b.g.beginPath()
  b.g.roundRect(x - OUT_X, y - OUT_Y, w + OUT_X * 2, h + OUT_Y * 2, Math.min(rounded(b, 22), w / 2, h / 2))
}

/** Lo de dentro de la tarjeta, recortado por ella y con el origen en su esquina de arriba a la izquierda. */
function inside(b: Brush, x: number, y: number, w: number, h: number, draw: () => void, stacked = false): void {
  const g = b.g
  g.save()
  if (stacked) {
    g.beginPath()
    g.rect(x - OUT_X, y - OUT_Y, w + OUT_X * 2, h + OUT_Y * 2)
  } else shape(b, x, y, w, h)
  g.clip()
  g.translate(x, y)
  draw()
  g.restore()
}

/** El texto entero si cabe en `max`; si no, cortado con «…». */
function fit(b: Brush, value: string, size: number, weight: number, max: number): string {
  if (wide(b, value, size, weight) <= max) return value
  let kept = Array.from(value)
  while (kept.length > 1 && wide(b, `${kept.join('').trimEnd()}…`, size, weight) > max) kept = kept.slice(0, -1)
  return `${kept.join('').trimEnd()}…`
}

/** Una barra redondeada de alto fijo. */
function bar(b: Brush, x: number, y: number, w: number, h: number, fill: string | CanvasGradient): void {
  if (w <= 0) return
  b.g.beginPath()
  b.g.roundRect(x, y, w, h, Math.min(h / 2, w / 2))
  b.g.fillStyle = fill
  b.g.fill()
}

// ---------- el tiempo ----------

/** El sol relleno de los widgets del tiempo: un círculo y ocho rayos. */
function sun(b: Brush, x: number, y: number, r: number): void {
  unit(() => {
    const g = b.g
    dot(b, x, y, r * 0.47, b.accent)
    g.strokeStyle = b.accent
    g.lineWidth = r * 0.17
    g.lineCap = 'round'
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8
      g.beginPath()
      g.moveTo(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7)
      g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r)
      g.stroke()
    }
  })
}

/** El cielo de una hora o un día: el sol propio o el icono del catálogo, en el color del texto. */
function sky(b: Brush, name: string, x: number, y: number, r: number): void {
  if (name === 'sol' || !isIconKind(`icon-${name}`)) return sun(b, x, y, r)
  icon(b, name, x, y, r * 2.2, b.ink, 1.8)
}

/** Ciudad, grados de ahora, cielo y máximas y mínimas: lo de arriba de los tres tamaños grandes. */
function header(b: Brush, data: Weather, w: number): void {
  if (b.title.text.trim()) write(b, fit(b, b.title.text, 12, 600, w - 110), 17, 20.5, 12, b.ink, 600, 'left')
  write(b, `${Math.round(b.value)}°`, 15, 52, 44, b.ink, 300, 'left')
  sky(b, data.icon, w - 27.5, 25.5, 9.5)
  write(b, fit(b, data.sky, 9.8, 700, 150), w - 18, 47, 9.8, b.ink, 700, 'right')
  write(b, fit(b, data.range, 9.8, 700, 150), w - 18, 63, 9.8, b.ink, 700, 'right')
}

function hours(b: Brush, data: Weather, w: number): void {
  data.hours.forEach((hour, i) => {
    const x = w / 2 + (i - (data.hours.length - 1) / 2) * 54.6
    write(b, fit(b, hour.label, 8.4, 700, 52), x, 106.5, 8.4, b.ink, 700)
    sky(b, hour.icon, x, 124, 6.6)
    write(b, `${Math.round(hour.temp)}°`, x, 140, 9.6, b.ink, 700)
  })
}

function day(b: Brush, row: WeatherDay, data: Weather, y: number): void {
  write(b, fit(b, row.label, 11, 700, 50), 18, y, 11, b.ink, 700, 'left')
  sky(b, row.icon, 79.5, y, 7)
  write(b, `${Math.round(row.low)}°`, 152, y, 11, rgba(b.ink, 0.55), 600, 'right')
  const [from, to] = dayBar(row, data.days)
  const [x, span] = [168, 130]
  bar(b, x, y - 2, span, 4, 'rgba(10, 30, 90, 0.45)')
  const warm = b.g.createLinearGradient(x, 0, x + span, 0)
  warm.addColorStop(0, b.accent)
  warm.addColorStop(1, '#ff9f0a')
  bar(b, x + span * from, y - 2, span * (to - from), 4, warm)
  write(b, `${Math.round(row.high)}°`, 313, y, 11, b.ink, 700, 'left')
}

function small(b: Brush, data: Weather): void {
  if (b.title.text.trim()) write(b, fit(b, b.title.text, 12, 600, MEDIUM - 30), 17, 20.5, 12, b.ink, 600, 'left')
  write(b, `${Math.round(b.value)}°`, 15, 52, 44, b.ink, 300, 'left')
  sky(b, data.icon, 26, 112, 8)
  write(b, fit(b, data.sky, 9.8, 700, MEDIUM - 34), 17, 129, 9.8, b.ink, 700, 'left')
  write(b, fit(b, data.range, 9.8, 700, MEDIUM - 34), 17, 145, 9.8, b.ink, 700, 'left')
}

/** El tiempo en su tamaño; «crece» pasa de mediano a grande a los «Cambia cada» segundos. */
function weather(b: Brush, style: string, stacked = false): void {
  const g = b.g
  const data = weatherOf(b.second.trim() ? b.second : WEATHER_USUAL)
  const at = Math.max(0.2, b.title.graphic?.interval ?? 1.6)
  // Crece deprisa y frena al final, como en la referencia; la estela la pone la cámara de las piezas.
  const move = style === 'crece' ? phase(b.t, at, 0.25) : 0
  const grow = style === 'grande' ? 1 : 1 - (1 - move) ** 2
  const w = style === 'pequeno' ? MEDIUM : WIDE
  const h = style === 'pequeno' ? MEDIUM : MEDIUM + (LARGE - MEDIUM) * grow
  const fill = g.createLinearGradient(0, -h / 2, 0, -h / 2 + LARGE)
  fill.addColorStop(0, b.panel)
  fill.addColorStop(1, mix(b.panel, '#00308f', 0.62))
  slab(b, -w / 2, -h / 2, w, h, fill, stacked)
  inside(b, -w / 2, -h / 2, w, h, () => {
    if (style === 'pequeno') return small(b, data)
    header(b, data, w)
    hours(b, data, w)
    data.days.forEach((row, i) => {
      // Los días aparecen uno detrás de otro, desenfocados, cuando ya ha crecido.
      const shown = style === 'crece' ? phase(b.t, at + 0.05 + i * 0.08, 0.18) : grow
      if (shown <= 0) return
      g.save()
      g.globalAlpha *= shown
      if (shown < 1) g.filter = soft(b, (1 - shown) * 4)
      day(b, row, data, 194.5 + i * 31.6)
      g.restore()
    })
  }, stacked)
}

// ---------- próximos eventos ----------

function upNext(b: Brush, stacked = false): void {
  const { events, footer } = upNextOf(b.second)
  slab(b, -WIDE / 2, -MEDIUM / 2, WIDE, MEDIUM, b.panel, stacked)
  inside(b, -WIDE / 2, -MEDIUM / 2, WIDE, MEDIUM, () => {
    write(b, fit(b, b.title.text, 9.8, 700, 110), 17, 21, 9.8, b.accent, 700, 'left')
    write(b, String(Math.round(b.value)), 15, 53, 47, b.ink, 300, 'left')
    if (footer) write(b, fit(b, footer, 9.6, 500, 112), 17, 135, 9.6, GREY, 500, 'left')
    events.forEach((event, i) => {
      const y = 20 + i * 45
      bar(b, 135, y, 3, 31, event.color)
      write(b, fit(b, event.title, 11.5, 600, WIDE - 160), 146, y + 8, 11.5, b.ink, 600, 'left')
      if (event.time) write(b, fit(b, event.time, 9.6, 400, WIDE - 160), 146, y + 23.5, 9.6, GREY, 400, 'left')
    })
  }, stacked)
}

// ---------- música ----------

function music(b: Brush, stacked = false): void {
  const g = b.g
  const [artist = '', caption = 'AHORA SUENA'] = b.second.split('\n').map((line) => line.trim())
  const fill = g.createLinearGradient(0, -MEDIUM / 2, 0, MEDIUM / 2)
  fill.addColorStop(0, b.panel)
  fill.addColorStop(1, mix(b.panel, '#000000', 0.28))
  slab(b, -WIDE / 2, -MEDIUM / 2, WIDE, MEDIUM, fill, stacked)
  inside(b, -WIDE / 2, -MEDIUM / 2, WIDE, MEDIUM, () => {
    photo(b, 0, 83, 83, 134, 134, 10)
    const x = 168
    const room = WIDE - x - 16
    if (caption) write(b, fit(b, caption, 7.6, 700, room), x, 26, 7.6, rgba(b.ink, 0.6), 700, 'left')
    write(b, fit(b, b.title.text, 11.5, 700, room), x, 45, 11.5, b.ink, 700, 'left')
    if (artist) write(b, fit(b, artist, 10.5, 500, room), x, 64, 10.5, rgba(b.ink, 0.72), 500, 'left')
    bar(b, x, 100, room, 3, rgba(b.accent, 0.3))
    bar(b, x, 100, Math.max(3, room * clamp(b.value / 100)), 3, b.accent)
    // Pausa: dos barras.
    bar(b, x + room / 2 - 4.6, 123, 2.4, 10, b.accent)
    bar(b, x + room / 2 + 2.2, 123, 2.4, 10, b.accent)
  }, stacked)
}

// ---------- baterías ----------

function batteries(b: Brush, stacked = false): void {
  const g = b.g
  const items = batteriesOf(b.second)
  slab(b, -WIDE / 2, -MEDIUM / 2, WIDE, MEDIUM, b.panel, stacked)
  inside(b, -WIDE / 2, -MEDIUM / 2, WIDE, MEDIUM, () => {
    items.forEach((item, i) => {
      const x = WIDE / 2 + (i - (items.length - 1) / 2) * 81
      g.lineWidth = 6
      g.strokeStyle = rgba(b.ink, 0.1)
      g.beginPath()
      g.arc(x, 56.5, 22, 0, TAU)
      g.stroke()
      if (item.level > 0) {
        g.strokeStyle = b.accent
        g.lineCap = 'round'
        g.beginPath()
        g.arc(x, 56.5, 22, -Math.PI / 2, -Math.PI / 2 + (TAU * item.level) / 100)
        g.stroke()
      }
      if (item.icon && isIconKind(`icon-${item.icon}`)) icon(b, item.icon, x, 56.5, 20, b.ink, 1.8)
      write(b, `${Math.round(item.level)}%`, x, 102, 11.5, b.ink, 700)
      write(b, fit(b, item.name, 8.6, 500, 76), x, 120, 8.6, GREY, 500)
    })
  }, stacked)
}

/** Lo que va en la pila: cada widget recto y sin sombra (el tiempo, mediano). */
const STACKED: Record<string, (b: Brush) => void> = {
  'wg-weather': (b) => weather(b, 'mediano', true),
  'wg-upnext': (b) => upNext(b, true),
  'wg-music': (b) => music(b, true),
  'wg-batteries': (b) => batteries(b, true),
}

DRAW['wg-weather'] = (b) => widget(b, () => weather(b, b.title.graphic?.style ?? 'mediano'))
DRAW['wg-upnext'] = (b) => widget(b, () => upNext(b))
DRAW['wg-music'] = (b) => widget(b, () => music(b))
DRAW['wg-batteries'] = (b) => widget(b, () => batteries(b))

// ---------- la pila que pasa ----------

/** El pincel de un widget de la pila: sus textos y sus colores (los de fábrica si no se dicen). */
function cardBrush(b: Brush, card: StackCard): Brush {
  const usual = WIDGET_KIT.find((k) => k.kind === card.kind)?.colors ?? []
  const [accent = b.accent, panel = b.panel, ink = b.ink] = card.colors ?? usual
  return { ...b, accent, panel, ink, second: card.second, value: card.value, title: { ...b.title, text: card.text } }
}

/**
 * Cuánto ha subido la pila en un paso (de 0 a 1): arranca suave, se pasa un poco de largo, como la de
 * Apple, y vuelve a su sitio. `main` es la parte del paso que tarda en llegar.
 */
function scrolled(p: number, main: number, over: number): number {
  const q = clamp(p)
  if (q < main) {
    const r = q / main
    return (1 + over) * (r < 0.5 ? 4 * r ** 3 : 1 - (-2 * r + 2) ** 3 / 2)
  }
  return 1 + (over * (1 + Math.cos((Math.PI * (q - main)) / (1 - main)))) / 2
}

DRAW['wg-stack'] = (b) => {
  const cards = stackOf(b.second.trim() ? b.second : STACK_USUAL)
  if (!cards.length) return
  const every = Math.max(0.3, b.title.graphic?.interval ?? 1.2)
  const travel = Math.min(0.3, every * 0.6)
  const settle = Math.min(0.2, every * 0.4)
  // El paso k (del widget k al siguiente) acaba de subir a los (k + 1) × «Cambia cada»; el último no se pasa.
  const k = Math.min(cards.length - 2, Math.floor((b.t + travel) / every) - 1)
  const at = k < 0 ? 0 : k + scrolled((b.t - (k + 1) * every + travel) / (travel + settle), travel / (travel + settle), k === cards.length - 2 ? 0 : 0.05)
  const step = MEDIUM + OUT_Y * 2
  widget(b, () => {
    const g = b.g
    // Un solo marco con su sombra y sus esquinas; dentro pasan los widgets hacia arriba, pegados.
    slab(b, -WIDE / 2, -MEDIUM / 2, WIDE, MEDIUM, cardBrush(b, cards[Math.min(cards.length - 1, Math.round(at))]).panel)
    g.save()
    shape(b, -WIDE / 2, -MEDIUM / 2, WIDE, MEDIUM)
    g.clip()
    for (let i = Math.floor(at); i <= Math.min(cards.length - 1, Math.ceil(at)); i++) {
      g.save()
      g.translate(0, (i - at) * step)
      STACKED[cards[i].kind](cardBrush(b, cards[i]))
      g.restore()
    }
    g.restore()
    if ((b.title.graphic?.style ?? 'puntos') === 'sin-puntos' || cards.length < 2) return
    // Los puntos de página, a la derecha: se oscurece el del widget que se ve, poco a poco al pasar.
    cards.forEach((_, i) => dot(b, WIDE / 2 + 14.5, (i - (cards.length - 1) / 2) * 15, 2.2, mix(b.panel, b.accent, clamp(1 - Math.abs(i - at)))))
  })
}
