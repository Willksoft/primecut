/**
 * El anuncio de la aplicación (piezas «pc-» de model/kit-promo.ts). La interfaz son fotos de la
 * aplicación de verdad; lo que se mueve dentro (visor, fichas, transiciones, efectos, LUTs y
 * piezas) se dibuja con el mismo código que usa el editor.
 */
import { ANIMATED_ENTRIES } from '../model/animfx'
import { defaultAmount, filterGrade, FILTERS, TRANSITIONS } from '../model/fx'
import { graphicKind } from '../model/graphics'
import type { Title } from '../model/title'
import { kitKind } from '../model/kit'
import { tableOf } from '../model/luts'
import { smartInbox } from '../model/motionplans'
import { box, circle, flat, glow, line, measure, pair, soft, write, type Space } from './agents'
import { wide } from './architect'
import { ownLogo } from './brand'
import { clamp, DRAW } from './elements'
import { process, transition } from './gl'
import { mock, shot, warm } from './promoassets'
import {
  appWindow, BLUE, camera, caption, cover, cursor, INK, kindNamed, letters, live, MUTED, opening, paper, PAPER, piece, pieceTitle,
  WHOLE, windowScale, type Cam, type Rect,
} from './promokit'
import { expoInOut, expoOut, mixed, overshoot, phase, rows } from './stage'

type C = OffscreenCanvasRenderingContext2D

const LOGO =
  'M 107.00 89.01 L 107.00 34.00 A 13.00 13.00 0 0 1 126.50 22.74 L 200.64 65.55 A 31.00 31.00 0 0 1 216.14 92.39 L 216.14 178.00 A 13.00 13.00 0 0 1 196.64 189.26 L 49.86 104.52 L 49.86 167.61 A 5.00 5.00 0 0 0 52.36 171.94 L 107.00 203.48 L 107.00 155.98 L 133.00 170.99 L 133.00 226.00 A 13.00 13.00 0 0 1 113.50 237.26 L 39.36 194.45 A 31.00 31.00 0 0 1 23.86 167.61 L 23.86 82.00 A 13.00 13.00 0 0 1 43.36 70.74 L 190.14 155.48 L 190.14 92.39 A 5.00 5.00 0 0 0 187.64 88.06 L 133.00 56.52 L 133.00 104.02 Z'

function logo(p: Space, x: number, y: number, side: number): void {
  const { g } = p
  if (side <= 1) return
  if (ownLogo(g, p.b.title.graphic, x, y, side, 1.2)) return
  g.save()
  g.translate(x - side / 2, y - side / 2)
  g.scale(side / 260, side / 260)
  soft(p, side * 0.3, 'rgba(10,12,30,0.32)', side * 0.1)
  box(g, 0, 0, 260, 260, 58, '#000000')
  flat(g)
  g.translate(51.6, 44.2)
  g.scale(0.66, 0.66)
  g.fillStyle = '#ffffff'
  g.fill(new Path2D(LOGO))
  g.restore()
}

const font = (g: Space['g'], size: number, weight: number, face = 'DM Sans Variable') => {
  g.font = `${weight} ${size}px "${face}", "DM Sans", system-ui`
}

/** Cada escena entra con un golpe de zoom: empieza justo en un compás de la música. */
const scene = (draw: (p: Space) => void) =>
  wide((p) => {
    const k = 1 + 0.07 * (1 - expoOut(clamp(p.t / 0.4)))
    p.g.save()
    p.g.scale(k, k)
    draw(p)
    p.g.restore()
  })

const FLICKER = ['mujer-telefono', 'audifonos', 'lago-montana', 'amigos-cafeteria', 'ensalada', 'playa-tropical', 'hombre-telefono', 'ramo-flores', 'carretera-otono', 'cuidado-piel']

// ---------- 1. Apertura ----------
DRAW['pc-open'] = scene((p) => {
  const { t, b } = p
  paper(p)
  const words = rows(b.second).slice(0, 3)
  // Con la tercera palabra, la música corre: las fotos pasan detrás a cada golpe.
  const flicker = words.length > 2 && t >= 4 && t < 5.25
  if (flicker) {
    const step = Math.floor((t - 4) / 0.125)
    live(p, 'destello', FULL, 1, (c, w, h) => cover(c, mock(FLICKER[step % FLICKER.length]), w, h, 1.06 + ((t - 4) % 0.125)), 0)
    p.g.fillStyle = 'rgba(8,8,14,0.36)'
    p.g.fillRect(p.left, p.top, p.W, p.H)
  }
  words.forEach((word, i) => letters(p, word, 0, 0, 96, flicker ? '#ffffff' : INK, i * 2, { out: 1.68 + i * 2, step: 0.035 }))
  const end = words.length * 2
  const k = overshoot(phase(t, end, 0.6))
  if (k <= 0) return
  const w = measure(p, b.title.text, 54, 700)
  const left = -(68 + 22 + w) / 2
  logo(p, mixed(0, left + 34, expoInOut(phase(t, end + 0.25, 0.55))), 0, 68 * k)
  letters(p, b.title.text, left + 90, 2, 54, INK, end + 0.5, { weight: 700, align: 'left' })
})

// ---------- Contenido vivo del visor ----------

/** Un subtítulo que se va diciendo palabra a palabra. */
function spoken(c: C, w: number, h: number, text: string, t: number, from: number, big = false): void {
  const words = text.split(' ')
  const size = h * (big ? 0.085 : 0.052)
  c.font = `700 ${size}px "DM Sans Variable", "DM Sans", system-ui`
  c.textBaseline = 'middle'
  c.textAlign = 'left'
  const space = c.measureText(' ').width
  const widths = words.map((word) => c.measureText(word).width)
  const total = widths.reduce((a, v) => a + v, 0) + space * (words.length - 1)
  const now = Math.floor((t - from) * 4)
  if (now < 0) return
  let x = (w - total) / 2
  const y = h * (big ? 0.82 : 0.87)
  c.fillStyle = 'rgba(0,0,0,0.62)'
  c.beginPath()
  c.roundRect(x - size * 0.5, y - size * 0.85, total + size, size * 1.7, size * 0.35)
  c.fill()
  words.forEach((word, i) => {
    if (i === Math.min(now, words.length - 1)) {
      c.fillStyle = BLUE
      c.beginPath()
      c.roundRect(x - size * 0.18, y - size * 0.68, widths[i] + size * 0.36, size * 1.36, size * 0.24)
      c.fill()
    }
    c.fillStyle = i <= now ? '#ffffff' : 'rgba(255,255,255,0.42)'
    c.fillText(word, x, y + size * 0.04)
    x += widths[i] + space
  })
}

function interview(c: C, w: number, h: number, t: number): void {
  cover(c, mock('mujer-telefono'), w, h, 1.02 + t * 0.012)
  piece(c, pieceTitle('low-bar', { text: 'Valeria Ríos', second: 'Diseñadora de producto', x: 0.24, y: 0.66 }), w, h, t)
  spoken(c, w, h, 'Hoy te enseño cómo lo hacemos', t, 0.5)
}

function cafe(c: C, w: number, h: number, t: number): void {
  cover(c, mock('amigos-cafeteria'), w, h, 1.04 + t * 0.012)
  spoken(c, w, h, 'con el equipo en la cafetería', t % 3, 0)
}

const VIEWER: Rect = [703, 73, 409, 230]
/** Con el panel de la derecha abierto, el visor se corre. */
const VIEWER_INSPECTOR: Rect = [537, 73, 409, 230]

// ---------- 2. La aplicación ----------
DRAW['pc-app'] = scene((p) => {
  const { t, b } = p
  paper(p)
  const { lift, alpha } = opening(p, b.title.text, 0.8)
  const cam = camera(t, [[2, ...WHOLE], [3, 1.72, 907, 230], [6, 1.72, 907, 230], [7, ...WHOLE]])
  appWindow(p, 'medios', cam, () => {
    // Al dar a reproducir, el visor cobra vida.
    live(p, 'visor', VIEWER, windowScale(cam), (c, w, h) => interview(c, w, h, Math.max(0, t - 3)))
    cursor(p, cam, [[1.5, 1230, 620], [2.9, 907, 338], [6, 907, 338], [7, 1180, 520]], [3])
  }, lift, alpha)
  caption(p, b.second, 4, 7.4)
})

// ---------- 3. Cortar ----------
DRAW['pc-cut'] = scene((p) => {
  const { g, t, b } = p
  paper(p)
  const { lift, alpha } = opening(p, b.title.text, 0.8)
  const cam = camera(t, [[1, ...WHOLE], [2, 1.95, 420, 515], [3.2, 1.95, 420, 515], [3.9, 2.05, 590, 545], [4.2, 2.05, 590, 545], [4.8, 1.95, 460, 515], [5.4, 1.95, 460, 515], [6, 1.8, 640, 555], [7, 1.8, 640, 555], [7.6, ...WHOLE]])
  const CUT = 3
  const PICK = 4
  const GONE = 5
  const name = t < CUT ? 'antes' : t < PICK ? 'cortado' : t < GONE ? 'elegido' : 'quitado'
  appWindow(p, name, cam, () => {
    live(p, 'visor', name === 'elegido' ? VIEWER_INSPECTOR : VIEWER, windowScale(cam), (c, w, h) =>
      name === 'quitado' && t > GONE + 0.1 ? cover(c, mock('audifonos'), w, h, 1.04 + (t - GONE) * 0.015) : cafe(c, w, h, t),
    )
    // El destello del corte, en la pista principal.
    const flash = phase(t, CUT, 0.45)
    if (flash > 0 && flash < 1) {
      g.globalAlpha = 1 - flash
      glow(g, 596, 588, 60 * (0.4 + flash), '#ffffff', 1)
      line(g, [[596, 553], [596, 625]], '#ffffff', 3)
      g.globalAlpha = 1
    }
    cursor(p, cam, [[1.2, 780, 700], [2.8, 219, 385], [3.15, 219, 385], [3.9, 640, 580], [4.2, 640, 580], [4.9, 312, 385], [5.4, 312, 385], [6.5, 720, 650]], [CUT, PICK, GONE])
  }, lift, alpha)
  caption(p, b.second, 5.5, 7.7)
})

// ---------- Fichas vivas sobre los paneles ----------

/** Las fichas que se ven en cada panel: [nombre, x, y] en medidas de la página. */
const WALLS: Record<string, [string, number, number][]> = {
  'p-productos': [['Antes y después con cursor', 16, 188], ['Tarjeta de producto', 110, 194], ['Oferta con sello', 205, 194], ['Tres productos', 299, 201], ['Características señaladas', 394, 194], ['Añadido al carrito', 488, 194], ['Comparar dos', 583, 201], ['Colores disponibles', 16, 328], ['Lanzamiento', 110, 334], ['Cupón con reloj', 205, 328], ['Cinta de oferta relámpago', 299, 328], ['Etiqueta que cuelga', 394, 328], ['Carta de comida', 488, 328], ['Lleva tres', 583, 334]],
  'p-carruseles': [['Lupa que recorre', 16, 188], ['Deslizante con puntos', 110, 188], ['Portadas en 3D', 205, 194], ['Baraja que vuela', 299, 188], ['Cinta continua', 394, 194], ['Tres cintas cruzadas', 488, 188], ['Videos cortos en vertical', 583, 188], ['Cilindro giratorio', 16, 321], ['Polaroids que caen', 110, 321], ['Cuadrícula que destaca', 205, 321], ['Pantalla completa con fundido', 299, 315], ['Tarjeta que se voltea', 394, 321], ['Persianas', 488, 328], ['Con miniaturas', 583, 328]],
  'p-cristal': [['Dock con ola', 16, 194], ['Buscador con resultados', 110, 188], ['Buscador que sugiere', 205, 188], ['Inicio de sesión', 299, 194], ['Notificación de cristal', 394, 188], ['Avisos que se apilan', 488, 188], ['Tarjeta con texto', 583, 188], ['Tres ventajas', 16, 321], ['Título en cristal', 110, 321], ['Cifra destacada', 205, 315], ['Perfil con seguir', 299, 315], ['Conversación', 394, 321], ['Reproductor de música', 488, 315], ['Centro de control', 583, 315]],
  'p-datos': [['Mapa de calor', 16, 194], ['Hoja de ruta', 110, 194], ['Antes y ahora', 205, 194], ['Carrera de barras', 299, 188], ['Columnas', 394, 194], ['Líneas comparadas', 488, 188], ['Dona con leyenda', 583, 188], ['Personas de cada cien', 16, 315], ['Cifra que sube', 110, 321], ['Meta de recaudo', 205, 315], ['Embudo', 299, 321], ['Tabla comparativa', 394, 315], ['Radar', 488, 321], ['Columnas apiladas', 583, 315]],
}

const PRODUCTS = ['audifonos', 'cuidado-piel', 'ensalada', 'ramo-flores', 'frutos-rojos', 'naranjas-limones']
const PLACES = ['lago-montana', 'playa-tropical', 'carretera-otono', 'sendero-bosque', 'calle-cafeterias', 'sala-moderna', 'perro-parque', 'gato-sofa']
const PEOPLE = ['mujer-parque', 'hombre-telefono', 'agente-atencion-mujer', 'usuario-movil', 'agente-atencion-hombre', 'profesional-portatil', 'mujer-comprando', 'usuario-portatil']

const some = (list: string[], n: number, count = 6) => Array.from({ length: count }, (_, i) => list[(n + i) % list.length])

function photosFor(group: string, n: number): string[] {
  if (group === 'Productos') return some(PRODUCTS, n)
  if (group === 'Carruseles' || group === 'Motion' || group === 'Pantallas' || group === 'Escenas') return some(PLACES, n)
  return some(PEOPLE, n)
}

function liveTiles(p: Space, name: string, cam: Cam, t: number): void {
  const tiles = WALLS[name]
  if (!tiles) return
  tiles.forEach(([label, x, y], i) => {
    const kind = kindNamed(label)
    if (!kind) return
    const title = pieceTitle(kind, { photos: photosFor(graphicKind(kind).group, i), size: kitKind(kind)?.zoom ?? 1.1 })
    // Diez veces por segundo y cada una a su turno.
    const step = Math.floor(t * 10 + i * 0.37)
    live(p, `ficha${i}`, [x - 0.5, y - 0.5, 81, 81], windowScale(cam), (c, w, h) => {
      // El cristal se enseña sobre color, como en el panel.
      let paint: string | CanvasGradient = '#17161a'
      if (name === 'p-cristal') {
        paint = c.createLinearGradient(0, 0, w, h)
        paint.addColorStop(0, '#ff7a45')
        paint.addColorStop(0.5, '#a24bff')
        paint.addColorStop(1, '#0aa3ff')
      }
      c.fillStyle = paint
      c.fillRect(0, 0, w, h)
      piece(c, title, w, h, 0.7 + ((step / 10) % 3.4))
    }, 8, `${name}:${step}`)
  })
}

// ---------- 4. Arrastrar una pieza ----------
const card = () => pieceTitle('prod-card', { text: 'Auriculares Studio', photos: ['audifonos'], size: 0.95 })

/** Una ficha del panel que se arrastra hasta el visor y cobra vida encima del video. */
export interface Dragged {
  panel: string
  /** Esquina de la ficha en la foto del panel. */
  tile: [number, number]
  title: () => Title
  /** Foto del visor. */
  behind: string
}

export function dragScene(p: Space, { panel, tile, title: card, behind }: Dragged): void {
  const { g, t, b } = p
  paper(p)
  const { lift, alpha } = opening(p, b.title.text, 0.8)
  const cam = camera(t, [[1, ...WHOLE], [2, 1.7, 420, 290], [3, 1.7, 420, 290], [4, 1.34, 800, 300], [4.5, 1.34, 800, 300], [5, 1.74, 1065, 265], [7, 1.74, 1065, 265], [7.7, ...WHOLE]])
  const DROP = 4
  const viewer: Rect = [723, 73, 684, 385]
  appWindow(p, panel, cam, () => {
    liveTiles(p, panel, cam, t)
    live(p, 'visor', viewer, windowScale(cam), (c, w, h) => {
      cover(c, mock(behind), w, h, 1.03 + t * 0.008)
      if (t >= DROP) piece(c, card(), w, h, t - DROP)
    })
    // El menú de proporción va por encima del visor.
    box(g, 1359, 66, 74, 29, 8, '#161618', 'rgba(255,255,255,0.14)', 1)
    write(p, 'Original  ▾', 1396, 81, 13, '#ffffff', 500)
    const at = cursor(p, cam, [[1.2, 640, 640], [2.4, tile[0] + 40, tile[1] + 42], [3, tile[0] + 40, tile[1] + 42], [4, 1065, 265], [4.6, 1065, 265], [5.5, 1300, 430]], [2.5, DROP])
    // La ficha viaja pegada al cursor.
    if (t > 3 && t < DROP) {
      const side = 96 * overshoot(phase(t, 3, 0.3))
      const r: Rect = [at[0] - side * 0.4, at[1] - side * 0.4, side, side]
      soft(p, 22, 'rgba(0,0,0,0.5)', 8)
      box(g, r[0], r[1], r[2], r[3], 12, '#17161a', BLUE, 1.6)
      flat(g)
      live(p, 'arrastre', r, windowScale(cam), (c, w, h) => piece(c, card(), w, h, 1.4), 12)
    }
  }, lift, alpha)
  caption(p, b.second, 5, 7.6)
}

DRAW['pc-drag'] = scene((p) => dragScene(p, { panel: 'p-productos', tile: [110, 194], title: card, behind: 'sala-moderna' }))

// ---------- 5. El catálogo, panel a panel ----------
const PANELS = ['p-productos', 'p-carruseles', 'p-cristal', 'p-datos', 'p-formas', 'p-transiciones', 'p-efectos', 'p-luts', 'p-textos']

/** Qué panel enseña cada letrero. */
const BY_NAME: Record<string, string> = {
  Productos: 'p-productos', Carruseles: 'p-carruseles', Cristal: 'p-cristal', Datos: 'p-datos', Formas: 'p-formas',
  Transiciones: 'p-transiciones', Efectos: 'p-efectos', LUTs: 'p-luts', Texto: 'p-textos',
}

DRAW['pc-walls'] = scene((p) => {
  const { g, t, b } = p
  paper(p)
  const { lift, alpha } = opening(p, b.title.text, 0.6)
  const each = 0.5
  const index = Math.min(PANELS.length - 1, Math.max(0, Math.floor((t - 1) / each)))
  const into = Math.max(0, t - 1 - index * each)
  const cam = camera(t, [[1, 1.6, 500, 300], [1.5, 1.86, 380, 292], [6, 2.02, 380, 300]])
  const shown = BY_NAME[rows(b.second)[index] ?? ''] ?? PANELS[index]
  appWindow(p, shown, cam, () => liveTiles(p, shown, cam, t), lift, alpha)
  const name = rows(b.second)[index] ?? ''
  if (t < 1 || !name) return
  // El letrero de cada familia, con un golpe al cambiar.
  const k = overshoot(phase(into, 0, 0.3))
  const w = measure(p, name, 40, 700) + 64
  g.save()
  g.translate(600 - w / 2, 270)
  g.scale(k, k)
  soft(p, 34, 'rgba(10,10,24,0.35)', 12)
  box(g, -w / 2, -38, w, 76, 38, '#ffffff')
  flat(g)
  write(p, name, 0, 2, 40, INK, 700)
  g.restore()
})

// ---------- 6. Transiciones, efectos y LUTs ----------
interface Look {
  name: string
  /** Ficha del panel que se marca. */
  tile: [number, number]
}

const CUTS: Look[] = [
  { name: 'Zoom adentro', tile: [16, 68] }, { name: 'Zoom desenfocado', tile: [205, 61] }, { name: 'Golpe de zoom', tile: [299, 68] },
  { name: 'Latigazo ←', tile: [16, 372] }, { name: 'Zoom girando ↻', tile: [488, 61] }, { name: 'Latigazo ↑', tile: [205, 372] },
]
const FX: Look[] = [
  { name: 'Glitch', tile: [16, 365] }, { name: 'VHS', tile: [299, 365] }, { name: 'Colores separados', tile: [205, 358] },
  { name: 'Zoom al ritmo', tile: [205, 68] }, { name: 'Píxeles al ritmo', tile: [488, 365] }, { name: 'Tele vieja', tile: [394, 365] },
]
const LUTS: Look[] = [
  { name: 'Noir', tile: [110, 265] }, { name: 'Sepia', tile: [299, 265] }, { name: 'Carbón', tile: [394, 265] },
  { name: 'Niebla', tile: [488, 265] }, { name: 'Selenio', tile: [583, 265] }, { name: 'Cobre', tile: [16, 378] },
]

const spare = new Map<string, OffscreenCanvas>()

/** Una foto ya a la medida, en un lienzo propio: es lo que reciben transiciones y efectos. */
function framed(name: string, image: ImageBitmap | undefined, w: number, h: number, zoom: number): OffscreenCanvas {
  let canvas = spare.get(name)
  if (!canvas || canvas.width !== w || canvas.height !== h) {
    canvas = new OffscreenCanvas(w, h)
    spare.set(name, canvas)
  }
  const g = canvas.getContext('2d')!
  g.reset()
  cover(g, image, w, h, zoom)
  return canvas
}

/** El trozo de un panel de verdad, dentro de una tarjeta. */
function panel(p: Space, name: string, x: number, y: number, width: number, scroll: number, mark?: [number, number]): number {
  const { g } = p
  const crop: Rect = [0, 57, 690, 461]
  const k = width / crop[2]
  const high = crop[3] * k
  soft(p, 40, 'rgba(16,18,40,0.25)', 14)
  box(g, x, y, width, high, 14, '#17161a')
  flat(g)
  g.save()
  g.beginPath()
  g.roundRect(x, y, width, high, 14)
  g.clip()
  const image = shot(name)
  g.imageSmoothingQuality = 'high'
  if (image) g.drawImage(image, crop[0] * 2, crop[1] * 2, crop[2] * 2, crop[3] * 2, x, y - scroll, width, high)
  if (mark) box(g, x + mark[0] * k - 3, y + (mark[1] - crop[1]) * k - 3 - scroll, 80 * k + 6, 80 * k + 6, 7, undefined, BLUE, 3.5)
  g.restore()
  return high
}

DRAW['pc-fx'] = scene((p) => {
  const { g, t, b } = p
  paper(p)
  letters(p, b.title.text, 0, 0, 50, INK, 0, { out: 0.55, step: 0.012 })
  const rise = expoOut(phase(t, 1, 0.6))
  if (rise <= 0) return
  const phaseAt = t < 4 ? 0 : t < 6.5 ? 1 : 2
  const start = [1, 4, 6.5][phaseAt]
  const list = [CUTS, FX, LUTS][phaseAt]
  const each = 0.5
  const index = Math.min(list.length - 1, Math.max(0, Math.floor((t - start) / each)))
  const into = clamp((t - start - index * each) / each)
  const look = list[index]
  const frame: Rect = [-590, -232, 800, 450]
  g.save()
  g.translate(0, (1 - rise) * 320)
  g.globalAlpha = rise
  soft(p, 60, 'rgba(16,18,40,0.28)', 22)
  box(g, frame[0], frame[1], frame[2], frame[3], 18, '#000000')
  flat(g)
  live(p, 'grande', frame, 1, (c, w, h) => {
    if (phaseAt === 0) {
      const a = framed('a', mock(PLACES[index % PLACES.length]), w, h, 1.02)
      const z = framed('z', mock(PLACES[(index + 1) % PLACES.length]), w, h, 1.02)
      const id = TRANSITIONS.find((e) => e.name === look.name)?.id ?? 'fade'
      c.drawImage(transition(a, z, w, h, id, expoInOut(into)), 0, 0, w, h)
    } else if (phaseAt === 1) {
      const a = framed('a', mock('mujer-parque'), w, h, 1.05)
      const id = ANIMATED_ENTRIES.find((e) => e.name === look.name)?.id
      c.drawImage(id ? process(a, w, h, null, [{ id, amount: defaultAmount(id) }], t) : a, 0, 0, w, h)
    } else {
      const a = framed('a', mock('carretera-otono'), w, h, 1.04)
      c.drawImage(a, 0, 0, w, h)
      const id = FILTERS.find((e) => e.name === look.name)?.id
      if (!id) return
      // El LUT entra barriendo: se compara con la foto sin color.
      const applied = { id, amount: 1 }
      const graded = process(a, w, h, filterGrade(applied), [], 0, tableOf(undefined, applied))
      const split = w * expoOut(into)
      c.save()
      c.beginPath()
      c.rect(0, 0, split, h)
      c.clip()
      c.drawImage(graded, 0, 0, w, h)
      c.restore()
      c.fillStyle = '#ffffff'
      c.fillRect(split - 1.5, 0, 3, h)
    }
  }, 18)
  // El nombre de lo que se está viendo.
  const w = measure(p, look.name, 24, 600) + 44
  soft(p, 20, 'rgba(0,0,0,0.3)', 6)
  box(g, frame[0] + 22, frame[1] + frame[3] - 68, w, 46, 23, 'rgba(255,255,255,0.96)')
  flat(g)
  write(p, look.name, frame[0] + 22 + w / 2, frame[1] + frame[3] - 44, 24, INK, 600)
  panel(p, ['p-transiciones', 'p-efectos', 'p-luts'][phaseAt], 245, -232, 355, 0, look.tile)
  g.restore()
  const [value = '', label = ''] = rows(b.second).map(pair)[phaseAt] ?? []
  const out = [3.75, 6.25, 99][phaseAt]
  letters(p, value, 422, 108, 84, INK, start + 0.05, { weight: 700, out })
  letters(p, label, 422, 176, 30, MUTED, start + 0.2, { weight: 500, out })
})

// ---------- 7. Texto y subtítulos ----------
const FACES = ['Georgia', 'Impact', 'Courier New', 'Segoe Print', 'Bahnschrift', 'Gabriola', 'Trebuchet MS', 'Times New Roman', 'Consolas', 'Comic Sans MS', 'Candara', 'Verdana']
const LINES = ['Escribe lo que dices', 'palabra por palabra', 'a tu propia manera']

DRAW['pc-text'] = scene((p) => {
  const { g, t, b } = p
  paper(p)
  letters(p, b.title.text, 0, 0, 50, INK, 0, { out: 0.55, step: 0.012 })
  const rise = expoOut(phase(t, 0.75, 0.5))
  if (rise <= 0) return
  const frame: Rect = [-590, -232, 760, 428]
  g.save()
  g.translate(0, (1 - rise) * 320)
  g.globalAlpha = rise
  soft(p, 60, 'rgba(16,18,40,0.28)', 22)
  box(g, frame[0], frame[1], frame[2], frame[3], 18, '#000000')
  flat(g)
  const said = Math.min(2, Math.floor(Math.max(0, t - 1)))
  live(p, 'grande', frame, 1, (c, w, h) => {
    cover(c, mock('hombre-telefono'), w, h, 1.04 + t * 0.012)
    spoken(c, w, h, LINES[said], t, 1 + said, true)
  }, 18)
  panel(p, 'p-textos', 205, -232, 390, (t * 5) % 24)
  // La misma palabra, letra tras letra.
  const face = FACES[Math.floor(Math.max(0, t - 1) / 0.25) % FACES.length]
  box(g, 205, 50, 390, 146, 14, '#ffffff')
  font(g, 74, 600, face)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillStyle = INK
  g.fillText('Abecé', 400, 112)
  write(p, face, 400, 172, 17, MUTED, 500)
  g.restore()
  const [first = '', second = ''] = rows(b.second)
  letters(p, first, -210, 262, 34, INK, 2)
  letters(p, second, 400, 262, 34, INK, 3)
})

// ---------- 8. La ráfaga ----------
/** Piezas con contenido de verdad: personas, productos, mensajes, cifras y fotos. */
export const SHOWN = [
  'prod-card', 'call-incoming', 'ms-chat', 'data-gauge', 'soc-post', 'car-coverflow', 'nt-lock', 'sc-dashboard', 'cal-month', 'sc-shop',
  'lg-player', 'car-grid', 'call-video', 'prod-sale', 'gw-pricing', 'soc-videocard', 'mo-testimonial', 'lg-weather', 'data-race', 'car-thumbs',
  'sc-testimonials', 'ms-comments', 'prod-menu', 'nt-center', 'sc-map', 'soc-profilegrid', 'call-group', 'data-donutlegend', 'car-hexa', 'lg-ticket',
  'prod-bundle', 'mo-pricing', 'sc-calendar', 'car-stories', 'ms-email', 'prod-lookbook', 'lg-profile', 'nt-group', 'data-columns', 'car-full',
]
/** Escenas completas de los proyectos listos: [pieza, su fondo, segundo en que está llena]. */
const SCENES: [string, string, number][] = [
  ['wf-phones', 'bg-flames', 0.9], ['ib-inbox', 'bg-warmcool', 2.6], ['bd-screens', '', 2.4], ['cd-prompts', 'bg-watercolor', 2.2],
  ['bd-editsite', 'bg-mountains', 3.2], ['ar-gallery', 'bg-papel', 2.4], ['cd-device', 'bg-watercolor', 1.6], ['ar-board', 'bg-papel', 2.6],
]

/** En qué segundo cambia: al principio cada pulso, luego cada medio. */
const SWITCH = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.25, 4.5, 4.75, 5, 5.25, 5.5, 5.75]
const BURST = 6
const WALL = 8

const BEHIND = ['sala-moderna', 'calle-cafeterias', 'lago-montana', 'espacio-trabajo', 'amigos-cafeteria', 'playa-tropical', 'sendero-bosque', 'carretera-otono']

export function stagePiece(c: C, w: number, h: number, kind: string, n: number, t: number): void {
  const entire = SCENES.find(([k]) => k === kind)
  if (entire) {
    const [, back, full] = entire
    c.fillStyle = '#101012'
    c.fillRect(0, 0, w, h)
    if (back) piece(c, pieceTitle(back), w, h, t)
    piece(c, pieceTitle(kind), w, h, full + (t - 1.15) * 0.5)
    return
  }
  // Detrás, una foto desenfocada: la pieza se ve como encima de un video.
  c.filter = `blur(${Math.max(2, w * 0.012)}px)`
  cover(c, mock(BEHIND[n % BEHIND.length]), w, h, 1.12)
  c.filter = 'none'
  c.fillStyle = 'rgba(8,8,14,0.46)'
  c.fillRect(0, 0, w, h)
  piece(c, pieceTitle(kind, { size: Math.min(1.2, (kitKind(kind)?.zoom ?? 1) * 1.2) }), w, h, t)
}

const FULL: Rect = [-640, -360, 1280, 720]

DRAW['pc-burst'] = wide((p) => {
  const { g, t, b } = p
  warm()
  g.fillStyle = '#0b0b0e'
  g.fillRect(p.left, p.top, p.W, p.H)
  if (t < BURST) {
    let i = 0
    while (i < SWITCH.length - 1 && t >= SWITCH[i + 1]) i++
    // Cada tres, una escena entera.
    const kind = i % 3 === 0 ? SCENES[(i / 3) % SCENES.length][0] : SHOWN[i % SHOWN.length]
    const age = t - SWITCH[i]
    const punch = 1 + 0.09 * (1 - expoOut(clamp(age / 0.22)))
    g.save()
    g.scale(punch, punch)
    live(p, 'rafaga', FULL, 1, (c, w, h) => stagePiece(c, w, h, kind, i, 1.5 + age * 1.6), 0)
    g.restore()
    // Su nombre, como en el catálogo.
    const info = graphicKind(kind)
    const w = measure(p, info.name, 22, 600) + 40
    box(g, -600, 290, w, 44, 22, 'rgba(255,255,255,0.96)')
    write(p, info.name, -600 + w / 2, 313, 22, INK, 600)
  } else {
    // El muro: de una pieza a treinta y seis, alejándose.
    const out = expoInOut(phase(t, BURST, 1.5))
    const z = mixed(6, 1, out) * (1 + 0.02 * Math.max(0, 1 - (t % 0.5) / 0.2))
    const cols = 6
    const cw = 1280 / cols
    const ch = 720 / cols
    const dx = mixed(cw / 2, 0, out)
    const dy = mixed(ch / 2, 0, out)
    g.save()
    g.scale(z, z)
    g.translate(dx, dy)
    for (let n = 0; n < cols * cols; n++) {
      const x = -640 + (n % cols) * cw
      const y = -360 + Math.floor(n / cols) * ch
      // Lo que no se ve no se dibuja.
      if ((x + dx) * z > 660 || (y + dy) * z > 380 || (x + dx + cw) * z < -660 || (y + dy + ch) * z < -380) continue
      const kind = n % 5 === 2 ? SCENES[Math.floor(n / 5) % SCENES.length][0] : SHOWN[(n * 7 + 5) % SHOWN.length]
      const step = Math.floor(t * 8 + n * 0.29)
      live(p, `muro${n}`, [x + 3, y + 3, cw - 6, ch - 6], z, (c, w, h) => stagePiece(c, w, h, kind, n, 1.4 + ((step / 8 + n * 0.29) % 2)), 10, `${kind}:${step}`)
    }
    g.restore()
  }
  const numbers = rows(b.second).map(pair)
  if (t < WALL) return
  // Con las cifras casi tapado; con la frase final, el muro vuelve a verse.
  const closing = phase(t, WALL + numbers.length * 0.5, 0.4)
  g.globalAlpha = mixed(0.87, 0.66, closing) * expoOut(phase(t, WALL, 0.2)) - 0.08 * closing * Math.max(0, 1 - (t % 0.5) / 0.2)
  g.fillStyle = '#08080b'
  g.fillRect(p.left, p.top, p.W, p.H)
  g.globalAlpha = 1
  // Una cifra por pulso.
  const each = 0.5
  const index = Math.floor((t - WALL) / each)
  if (index < numbers.length) {
    const [value = '', label = ''] = numbers[index]
    const at = WALL + index * each
    const punch = 1 + 0.1 * (1 - expoOut(clamp((t - at) / 0.25)))
    g.save()
    g.scale(punch, punch)
    letters(p, value, 0, -34, 170, '#ffffff', at - 0.12, { weight: 800, step: 0.01 })
    letters(p, label, 0, 92, 44, '#b9b9c4', at - 0.06, { weight: 500, step: 0.006 })
    g.restore()
  } else letters(p, b.title.text, 0, 0, 62, '#ffffff', WALL + numbers.length * each, { step: 0.02 })
})

// ---------- 9. Proyectos listos ----------
let ready: ReturnType<typeof smartInbox> | null = null

/** El proyecto de verdad, reproduciéndose. */
function project(c: C, w: number, h: number, at: number): void {
  ready ??= smartInbox()
  c.fillStyle = '#000'
  c.fillRect(0, 0, w, h)
  for (const item of [...ready.items].sort((a, z) => a.lane - z.lane)) {
    if (at < item.at || at >= item.at + item.to || !item.title) continue
    piece(c, item.title, w, h, at - item.at)
  }
}

DRAW['pc-ready'] = scene((p) => {
  const { g, t, b } = p
  paper(p)
  const { lift, alpha } = opening(p, b.title.text, 0.8)
  const OPEN = 3
  if (t < OPEN) {
    const cam = camera(t, [[1, ...WHOLE], [2.5, 1.5, 560, 560]])
    appWindow(p, 'inicio', cam, () => {
      cursor(p, cam, [[1.2, 1000, 300], [2.8, 950, 690]], [2.9])
    }, lift, alpha)
  } else {
    const cam = camera(t, [[OPEN, 1.06, 720, 405], [4, 1.7, 520, 540], [5, 1.7, 880, 540], [6, 1.62, 907, 230], [7, ...WHOLE]])
    appWindow(p, 'plantilla', cam, () => live(p, 'visor', VIEWER, windowScale(cam), (c, w, h) => project(c, w, h, 18.6 + (t - OPEN))))
  }
  caption(p, b.second, 4, 7.6)
})

// ---------- 10. Exportar ----------
DRAW['pc-export'] = scene((p) => {
  const { g, t, b } = p
  paper(p)
  const { lift, alpha } = opening(p, b.title.text, 0.8)
  const cam = camera(t, [[1, ...WHOLE], [1.6, 1.8, 1130, 230], [1.95, 1.8, 1130, 230], [2.4, 1.12, 720, 420], [2.9, 1.12, 720, 420], [3.4, 1.5, 860, 560], [4.5, 1.5, 860, 560], [5.2, 1.12, 720, 420]])
  const OPEN = 2
  const GO = 3.5
  appWindow(p, t < OPEN ? 'medios' : 'exportar', cam, () => {
    if (t >= GO) {
      // La barra avanza donde estaban los botones.
      const at = expoInOut(phase(t, GO, 1.5))
      const done = at > 0.995
      box(g, 332, 672, 776, 50, 8, '#1d2224')
      box(g, 346, 693, 640, 8, 4, 'rgba(255,255,255,0.14)')
      box(g, 346, 693, Math.max(8, 640 * at), 8, 4, done ? '#32d74b' : BLUE)
      write(p, done ? 'Listo' : `${Math.round(at * 100)} %`, 1092, 698, 15, done ? '#32d74b' : '#ffffff', 700, 'right')
    }
    cursor(p, cam, [[1.1, 900, 420], [1.8, 1377, 29], [2.4, 1377, 29], [3.35, 1049, 695], [3.9, 1049, 695], [4.7, 1180, 760]], [OPEN, GO])
  }, lift, alpha)
  rows(b.second).slice(0, 6).forEach((name, i, list) => {
    const k = overshoot(phase(t, 4.5 + i * 0.25, 0.3))
    if (k <= 0) return
    g.save()
    g.translate((i - (list.length - 1) / 2) * 132, 308)
    g.scale(k, k)
    soft(p, 24, 'rgba(10,10,24,0.3)', 8)
    box(g, -58, -24, 116, 48, 24, '#ffffff')
    flat(g)
    write(p, name, 0, 1, 22, INK, 700)
    g.restore()
  })
})

// ---------- 11. Cierre ----------
DRAW['pc-end'] = scene((p) => {
  const { g, t, b } = p
  paper(p)
  const [claim = '', detail = ''] = rows(b.second)
  logo(p, 0, -112, 108 * overshoot(phase(t, 0, 0.5)))
  letters(p, b.title.text, 0, 12, 72, INK, 0.5, { weight: 700, step: 0.035 })
  // Una palabra del lema por pulso.
  claim.split(' ').forEach((word, i, all) => {
    const width = measure(p, claim, 32, 500)
    const before = all.slice(0, i).join(' ')
    letters(p, word, -width / 2 + (before ? measure(p, `${before} `, 32, 500) : 0), 92, 32, MUTED, 1 + i * 0.5, { weight: 500, step: 0.016, align: 'left' })
  })
  const k = expoOut(phase(t, 2.5, 0.6))
  if (k <= 0) return
  g.globalAlpha = k
  g.translate(0, (1 - k) * 20)
  const w = measure(p, detail, 22, 600) + 56
  box(g, -w / 2, 150, w, 48, 24, INK)
  write(p, detail, 0, 175, 22, '#ffffff', 600)
  g.globalAlpha = 1
})

// ---------- 12. Destellos: donde la música corre ----------
/** Cada cuarto de segundo y, en el segundo tramo, cada octavo. */
const FLASH = [0, 0.25, 0.5, 0.75, 1, 1.125, 1.25, 1.375, 1.5, 1.625, 1.75, 1.875]
/** Los golpes sueltos de la caída (segundo 48 de la canción). */
const HITS = [0, 0.16, 0.52, 1.02, 1.52, 1.62]
const GRADES = ['Noir', 'Sepia', 'Cobre', 'Niebla', 'Selenio', 'Carbón']
/** Recorrido rápido por la interfaz: [foto, acercamiento, x, y]. */
const TOUR: [string, number, number, number][] = [
  ['medios', 1.5, 720, 500], ['p-productos', 1.7, 360, 300], ['color', 2, 1200, 300], ['p-transiciones', 1.7, 360, 300],
  ['p-sonidos', 1.8, 340, 280], ['p-formas', 1.7, 360, 300], ['animar', 2, 1180, 260], ['p-efectos', 1.7, 360, 300],
  ['p-luts', 1.7, 360, 300], ['p-textos', 1.7, 360, 300], ['p-datos', 1.7, 360, 300], ['medios', 1, 720, 405],
]

/** Los LUTs con esos nombres y, si falta alguno, otros repartidos por la lista. */
const grades = () =>
  Array.from({ length: FLASH.length }, (_, i) => FILTERS.find((f) => f.name === GRADES[i]) ?? FILTERS[(i * 7 + 3) % FILTERS.length])

function graded(c: C, w: number, h: number, name: string, id: string, zoom: number, amount = 1): void {
  const a = framed('g', mock(name), w, h, zoom)
  if (amount <= 0) {
    c.drawImage(a, 0, 0, w, h)
    return
  }
  const applied = { id, amount }
  c.drawImage(process(a, w, h, filterGrade(applied), [], 0, tableOf(undefined, applied)), 0, 0, w, h)
}

/** Una píldora blanca con el nombre de lo que se está viendo. */
export function chip(p: Space, text: string, x: number, y: number, size = 22): void {
  const w = measure(p, text, size, 600) + size * 1.8
  box(p.g, x, y, w, size * 2, size, 'rgba(255,255,255,0.96)')
  write(p, text, x + w / 2, y + size + 1, size, INK, 600)
}

DRAW['pc-flash'] = wide((p) => {
  const { g, t, b } = p
  warm()
  const [mode = 'piezas', ...words] = rows(b.second)
  const marks = mode === 'palabras' ? HITS : FLASH
  let i = 0
  while (i < marks.length - 1 && t >= marks[i + 1]) i++
  const age = Math.max(0, t - marks[i])
  const punch = 1 + 0.1 * (1 - expoOut(clamp(age / 0.18)))
  if (mode === 'interfaz') {
    paper(p)
    const [name, z, x, y] = TOUR[i % TOUR.length]
    // Con acercamiento, la ventana llena el cuadro: la cámara no se sale por los bordes.
    const near = z * punch
    const halfW = 640 / windowScale({ z: near, x, y })
    const halfH = 360 / windowScale({ z: near, x, y })
    const keep = (v: number, half: number, size: number) => (half * 2 >= size ? size / 2 : Math.max(half, Math.min(size - half, v)))
    appWindow(p, name, { z: near, x: keep(x, halfW, 1440), y: keep(y, halfH, 810) })
    return
  }
  g.fillStyle = '#0b0b0e'
  g.fillRect(p.left, p.top, p.W, p.H)
  g.save()
  g.scale(punch, punch)
  if (mode === 'palabras' || mode === 'letras') {
    const grounds = [INK, BLUE, PAPER, '#ff5a36']
    const ground = grounds[i % grounds.length]
    const color = ground === PAPER ? INK : '#ffffff'
    g.fillStyle = ground
    g.fillRect(p.left - 80, p.top - 80, p.W + 160, p.H + 160)
    if (mode === 'palabras') {
      write(p, words[i % Math.max(1, words.length)] ?? '', 0, 0, 210, color, 800)
    } else {
      const face = FACES[i % FACES.length]
      font(g, 190, 700, face)
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillStyle = color
      g.fillText(words[0] ?? 'Tu texto', 0, -10, 1180)
      write(p, face, 0, 170, 30, color, 500)
    }
  } else if (mode === 'colores') {
    const look = grades()[i]
    live(p, 'rafaga', FULL, 1, (c, w, h) => graded(c, w, h, 'carretera-otono', look.id, 1.04), 0)
    chip(p, look.name, -600, 286)
  } else if (mode === 'fotos') {
    live(p, 'rafaga', FULL, 1, (c, w, h) => cover(c, mock(FLICKER[(i * 3 + 1) % FLICKER.length]), w, h, 1.02 + age * 0.3), 0)
  } else {
    const kind = SHOWN[(i * 5 + 3) % SHOWN.length]
    live(p, 'rafaga', FULL, 1, (c, w, h) => stagePiece(c, w, h, kind, i + 3, 1.6 + age * 2), 0)
    chip(p, graphicKind(kind).name, -600, 286)
  }
  g.restore()
})

// ---------- 13. Animar ----------
const MOVES: [string, string][] = [
  ['tf-bounce-up', 'Rebote suave'], ['tf-grad-flow', 'Color en marcha'], ['tf-flick-neon', 'ABIERTO'], ['tf-grow-words', 'Más y más grande'], ['tf-bounce-spin', 'Gira y entra'],
]

DRAW['pc-animate'] = scene((p) => {
  const { t, b } = p
  paper(p)
  const { lift, alpha } = opening(p, b.title.text, 0.6)
  const cam = camera(t, [[1, ...WHOLE], [1.7, 1.75, 1150, 300], [2.8, 1.75, 1150, 300], [3.4, 1.95, 742, 200], [5, 1.95, 742, 200], [5.7, ...WHOLE]])
  const IN = 2
  const OUT = 2.5
  const move = Math.min(MOVES.length - 1, Math.max(0, Math.floor((t - 3) / 0.5)))
  appWindow(p, 'animar', cam, () => {
    live(p, 'visor', VIEWER_INSPECTOR, windowScale(cam), (c, w, h) => {
      c.fillStyle = '#000'
      c.fillRect(0, 0, w, h)
      // El clip obedece: entra al pulsar «Entrada» y se va y vuelve con «Salida».
      const come = t < IN ? 1 : overshoot(phase(t, IN, 0.45))
      const go = t < OUT ? 0 : Math.sin(clamp((t - OUT) / 0.5) * Math.PI)
      c.save()
      c.translate(w / 2 + go * w * 0.9, h / 2)
      c.scale(0.35 + 0.65 * come, 0.35 + 0.65 * come)
      c.translate(-w / 2, -h / 2)
      cover(c, mock('mujer-parque'), w, h, 1.05)
      c.restore()
      if (t < 3) return
      const [kind, text] = MOVES[move]
      c.fillStyle = 'rgba(6,6,12,0.45)'
      c.fillRect(0, 0, w, h)
      piece(c, pieceTitle(kind, { text }), w, h, 0.25 + (t - 3 - move * 0.5) * 2.2)
    })
    cursor(p, cam, [[1.2, 900, 560], [1.9, 1168, 320], [2.2, 1168, 320], [2.45, 1269, 320], [2.8, 1269, 320], [3.4, 960, 400]], [IN, OUT])
  }, lift, alpha)
  if (t >= 3 && t < 5.5) chip(p, graphicKind(MOVES[move][0]).name, -600, 210)
  caption(p, b.second, 3.6, 5.6)
})

// ---------- 14. Color ----------
DRAW['pc-color'] = scene((p) => {
  const { g, t, b } = p
  paper(p)
  const { lift, alpha } = opening(p, b.title.text, 0.6)
  const cam = camera(t, [[1, ...WHOLE], [1.7, 1.9, 1190, 330], [2.9, 1.9, 1190, 330], [3.5, 1.9, 742, 200], [5.1, 1.9, 742, 200], [5.7, ...WHOLE]])
  /** [centro x, centro y, hasta dónde en x, en y, cuándo]. */
  const wheels: [number, number, number, number, number][] = [[1191, 330, 26, -20, 1.9], [1345, 330, -22, 18, 2.4]]
  const list = grades()
  const n = Math.min(list.length - 1, Math.max(0, Math.floor((t - 3.25) / 0.375)))
  appWindow(p, 'color', cam, () => {
    // Mientras se arrastra la rueda, el color cambia con ella; después, un LUT tras otro.
    live(p, 'visor', VIEWER_INSPECTOR, windowScale(cam), (c, w, h) =>
      graded(c, w, h, 'mujer-telefono', list[t < 3.25 ? 2 : n].id, 1.03, t < 3.25 ? expoOut(phase(t, 1.9, 0.9)) : 1),
    )
    for (const [x, y, dx, dy, from] of wheels) {
      const k = expoInOut(phase(t, from, 0.4))
      if (k <= 0) continue
      line(g, [[x, y], [x + dx * k, y + dy * k]], 'rgba(255,255,255,0.7)', 1.5)
      circle(g, x + dx * k, y + dy * k, 5, '#ffffff')
    }
    cursor(p, cam, [[1.2, 900, 560], [1.8, 1191, 330], [1.9, 1191, 330], [2.3, 1217, 310], [2.4, 1345, 330], [2.8, 1323, 348], [3.5, 960, 420]], [1.9, 2.4])
  }, lift, alpha)
  if (t >= 3.25 && t < 5.5) chip(p, list[n].name, -600, 210)
  caption(p, b.second, 3.8, 5.6)
})

// ---------- 15. Formatos ----------
/** Tres videos verticales: foto de verdad y, encima, subtítulos o piezas del catálogo. */
const VERTICALS: [photo: string, overlay: (c: C, w: number, h: number, t: number) => void][] = [
  ['mujer-telefono', (c, w, h, t) => spoken(c, w, h, 'Hoy te lo enseño', t % 2.5, 0.2)],
  ['sala-moderna', (c, w, h, t) => piece(c, pieceTitle('prod-card', { text: 'Auriculares Studio', photos: ['audifonos'], size: 0.8, y: 0.6 }), w, h, t)],
  ['calle-cafeterias', (c, w, h, t) => piece(c, pieceTitle('call-incoming', { size: 0.8 }), w, h, t)],
]

const RATIOS: Record<string, [number, number]> = { '16:9': [800, 450], '9:16': [270, 480], '1:1': [460, 460], '4:5': [384, 480] }

DRAW['pc-formats'] = scene((p) => {
  const { g, t, b } = p
  paper(p)
  letters(p, b.title.text, 0, 0, 54, INK, 0.05, { out: 0.55, step: 0.016 })
  const SOLO = 3
  const frame = (x: number, y: number, w: number, h: number) => {
    soft(p, 46, 'rgba(16,18,40,0.28)', 18)
    box(g, x - 7, y - 7, w + 14, h + 14, 30, '#101012')
    flat(g)
  }
  if (t < SOLO) {
    letters(p, 'Vertical para redes', 0, -308, 34, INK, 0.9)
    const glass = rows(b.second).includes('cristal')
    VERTICALS.forEach(([photo, usual], i) => {
      const overlay: (c: C, w: number, h: number, at: number) => void =
        glass && i === 1 ? (c, w, h, at) => piece(c, pieceTitle('lg-stackednotes', { size: 0.9, y: 0.6 }), w, h, at) : usual
      const rise = expoOut(phase(t, 0.6 + i * 0.25, 0.6))
      if (rise <= 0) return
      const x = -135 + (i - 1) * 330
      const y = -240 + (1 - rise) * 600
      frame(x, y, 270, 480)
      live(p, `movil${i}`, [x, y, 270, 480], 1, (c, w, h) => {
        cover(c, mock(photo), w, h, 1.03 + t * 0.012)
        overlay(c, w, h, Math.max(0, t - 0.8 - i * 0.25))
      }, 24)
    })
    return
  }
  // Un solo cuadro que cambia de proporción a cada pulso.
  const names = rows(b.second).filter((r) => RATIOS[r])
  if (!names.length) return
  const each = 0.5
  const n = Math.floor((t - SOLO) / each)
  const now = names[n % names.length]
  const before = n === 0 ? '9:16' : names[(n - 1) % names.length]
  const k = expoOut(clamp((t - SOLO - n * each) / 0.3))
  const w = mixed(RATIOS[before]?.[0] ?? 270, RATIOS[now][0], k)
  const h = mixed(RATIOS[before]?.[1] ?? 480, RATIOS[now][1], k)
  frame(-w / 2, -h / 2 - 40, w, h)
  live(p, 'formato', [-w / 2, -h / 2 - 40, w, h], 1, (c, cw, ch) => {
    cover(c, mock('amigos-cafeteria'), cw, ch, 1.04 + (t - SOLO) * 0.02)
    piece(c, pieceTitle('low-bar', { text: 'Valeria Ríos', second: 'Diseñadora de producto', x: cw > ch ? 0.26 : 0.46, y: 0.78 }), cw, ch, 0.6 + (t - SOLO))
  }, 22)
  names.forEach((name, i) => {
    const on = name === now
    const x = (i - (names.length - 1) / 2) * 138
    soft(p, 18, 'rgba(10,10,24,0.2)', 6)
    box(g, x - 58, 258, 116, 46, 23, on ? INK : '#ffffff')
    flat(g)
    write(p, name, x, 282, 22, on ? '#ffffff' : INK, 700)
  })
})

// ---------- 16. Sonido ----------
/** Los efectos de la carpeta nueva, tal como se ven en la foto del panel: [x, y] de cada ficha. */
const SOUND_TILES: [number, number][] = [[15, 283], [148, 283], [281, 283], [413, 283], [545, 283]]

DRAW['pc-audio'] = scene((p) => {
  const { g, t, b } = p
  paper(p)
  const { lift, alpha } = opening(p, b.title.text, 0.6)
  const [first = '', second = ''] = rows(b.second)
  const PIECE = 3.5
  if (t < PIECE) {
    const cam = camera(t, [[1, ...WHOLE], [1.7, 1.85, 360, 300], [3.4, 1.95, 370, 300]])
    appWindow(p, 'p-sonidos', cam, () => {
      const clicks = [1.75, 2.25, 2.75, 3.25]
      const order = [0, 2, 3, 4]
      let playing = -1
      for (let i = 0; i < clicks.length; i++) if (t >= clicks[i]) playing = i
      if (playing >= 0) {
        const [x, y] = SOUND_TILES[order[playing]]
        const k = clamp((t - clicks[playing]) / 0.5)
        box(g, x - 3, y - 3, 125, 73, 10, undefined, BLUE, 2.5)
        line(g, [[x + 4 + 111 * k, y + 4], [x + 4 + 111 * k, y + 63]], '#ffffff', 2)
      }
      const at = (i: number): [number, number] => [SOUND_TILES[i][0] + 60, SOUND_TILES[i][1] + 36]
      cursor(p, cam, [[1.2, 500, 520], [1.7, ...at(0)], [2, ...at(0)], [2.2, ...at(2)], [2.5, ...at(2)], [2.7, ...at(3)], [3, ...at(3)], [3.2, ...at(4)]], clicks)
    }, lift, alpha)
    caption(p, first, 1.6, 3.2)
  } else {
    const cam = camera(t, [[PIECE, 1.2, 900, 380], [4.2, 1.9, 1060, 260], [5.3, 1.9, 1060, 260], [5.8, ...WHOLE]])
    appWindow(p, 'sonido', cam, () => {
      live(p, 'visor', VIEWER_INSPECTOR, windowScale(cam), (c, w, h) => {
        cover(c, mock('audifonos'), w, h, 1.03)
        piece(c, card(), w, h, t - PIECE + 0.4)
      })
      // El apartado «Sonido» de la pieza: se señala, se abre la lista y se escucha.
      if (t > 4.1) box(g, 1113, 243, 314, 86, 10, undefined, BLUE, 2.5)
      cursor(p, cam, [[3.8, 900, 420], [4.4, 1385, 277], [4.7, 1385, 277], [5.1, 1173, 307]], [4.5, 5.2])
    })
    caption(p, second, 3.7, 5.8)
  }
})
