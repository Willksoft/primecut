/**
 * Pantallas con contenido de verdad (nombres, mensajes, cifras, fotos) para las piezas que
 * enseñan teléfonos, bandejas o paneles. Nada de barras ni cuadros de relleno.
 */
import { FACES, sample } from './samples'
import { alVolverGrafica } from './grafica.ts'

type G = OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D

const FONT = '"Inter Variable", Inter, system-ui, sans-serif'

export const PEOPLE: [name: string, message: string, time: string][] = [
  ['Lucía Gómez', 'Ya revisé la propuesta, ¡quedó genial!', '10:24'],
  ['Mario Santos', 'Te mando las fotos del evento', '10:02'],
  ['Paula Ortiz', '¿Movemos la llamada al jueves?', '09:47'],
  ['Andrés Peña', 'El contrato está firmado', '09:15'],
  ['Elena Ruiz', 'Gracias por el video, se ve increíble', '08:56'],
  ['Iván Brito', 'Quedan 3 entradas para el sábado', 'Ayer'],
  ['Carla Mejía', '¿Me pasas la factura de noviembre?', 'Ayer'],
  ['Diego Lara', 'Voy saliendo para la oficina', 'Ayer'],
]

export const text = (g: G, value: string, x: number, y: number, size: number, color: string, weight = 500, align: CanvasTextAlign = 'left', max?: number) => {
  g.font = `${weight} ${size}px ${FONT}`
  g.textAlign = align
  g.textBaseline = 'middle'
  g.fillStyle = color
  let shown = value
  // Lo que no cabe se corta con puntos suspensivos.
  if (max && g.measureText(shown).width > max) {
    while (shown.length > 1 && g.measureText(`${shown}…`).width > max) shown = shown.slice(0, -1)
    shown = `${shown.trimEnd()}…`
  }
  g.fillText(shown, x, y)
}

const rect = (g: G, x: number, y: number, w: number, h: number, r: number, fill: string) => {
  g.beginPath()
  g.roundRect(x, y, w, h, r)
  g.fillStyle = fill
  g.fill()
}

/** Una cara redonda. Devuelve si la foto ya había llegado. */
export function portrait(g: G, i: number, x: number, y: number, r: number): boolean {
  if (r <= 0) return true
  const image = sample(`cara:${FACES[((i % FACES.length) + FACES.length) % FACES.length]}`)
  g.save()
  g.beginPath()
  g.arc(x, y, r, 0, Math.PI * 2)
  g.clip()
  g.fillStyle = '#c9b8a8'
  g.fillRect(x - r, y - r, r * 2, r * 2)
  if (image) g.drawImage(image, x - r, y - r, r * 2, r * 2)
  g.restore()
  return Boolean(image)
}

/** Una foto de ejemplo llenando el hueco. */
export function picture(g: G, name: string, x: number, y: number, w: number, h: number, r = 0): boolean {
  const image = sample(`muestra:${name}`)
  g.save()
  g.beginPath()
  g.roundRect(x, y, w, h, r)
  g.clip()
  g.fillStyle = '#9aa7a0'
  g.fillRect(x, y, w, h)
  if (image) {
    const k = Math.max(w / image.width, h / image.height)
    g.drawImage(image, x + (w - image.width * k) / 2, y + (h - image.height * k) / 2, image.width * k, image.height * k)
  }
  g.restore()
  return Boolean(image)
}

const made = new Map<string, OffscreenCanvas>()
alVolverGrafica(() => made.clear())

/** Se dibuja una vez; mientras falten fotos se vuelve a dibujar. */
function once(key: string, width: number, height: number, paint: (g: OffscreenCanvasRenderingContext2D) => boolean): OffscreenCanvas {
  const ready = made.get(key)
  if (ready) return ready
  const canvas = new OffscreenCanvas(width, height)
  const g = canvas.getContext('2d')!
  g.imageSmoothingQuality = 'high'
  if (paint(g)) made.set(key, canvas)
  return canvas
}

function statusBar(g: G, ink: string): void {
  text(g, '9:41', 34, 30, 22, ink, 700)
  rect(g, 143, 12, 114, 34, 17, '#000000')
  for (let i = 0; i < 4; i++) rect(g, 306 + i * 9, 36 - (i + 1) * 4, 6, (i + 1) * 4, 2, ink)
  rect(g, 348, 22, 30, 15, 4, ink)
}

export type Screen = 'correo' | 'calendario' | 'billetera' | 'fotos' | 'mensajes'

/** La pantalla de un teléfono (400×820) de una aplicación. */
export function phoneScreen(kind: Screen): OffscreenCanvas {
  return once(`tel:${kind}`, 400, 820, (g) => {
    let loaded = true
    const dark = kind === 'billetera'
    g.fillStyle = dark ? '#0e0f13' : '#ffffff'
    g.fillRect(0, 0, 400, 820)
    const ink = dark ? '#ffffff' : '#111216'
    statusBar(g, ink)
    const title = { correo: 'Correo', calendario: 'Diciembre', billetera: 'Billetera', fotos: 'Fotos', mensajes: 'Mensajes' }[kind]
    text(g, title, 28, 96, 38, ink, 800)
    if (kind === 'correo' || kind === 'mensajes') {
      rect(g, 24, 128, 352, 42, 12, '#f0f0f3')
      text(g, '🔍  Buscar', 40, 150, 18, '#8a8b93')
      PEOPLE.slice(0, 7).forEach(([name, message, time], i) => {
        const y = 188 + i * 86
        loaded = portrait(g, i + (kind === 'mensajes' ? 5 : 0), 56, y + 38, 30) && loaded
        text(g, name, 100, y + 22, 20, ink, 700, 'left', 200)
        text(g, time, 374, y + 22, 15, '#8a8b93', 500, 'right')
        text(g, message, 100, y + 52, 17, '#6b6c74', 400, 'left', 270)
        g.fillStyle = '#ececf0'
        g.fillRect(100, y + 80, 276, 1.5)
      })
    } else if (kind === 'calendario') {
      text(g, '2026', 372, 96, 24, '#ff3b30', 700, 'right')
      ;['L', 'M', 'X', 'J', 'V', 'S', 'D'].forEach((d, i) => text(g, d, 46 + i * 51, 148, 16, '#8a8b93', 700, 'center'))
      for (let day = 1; day <= 31; day++) {
        const col = (day - 1 + 1) % 7
        const row = Math.floor((day - 1 + 1) / 7)
        const x = 46 + col * 51
        const y = 196 + row * 52
        if (day === 18) {
          g.beginPath()
          g.arc(x, y, 20, 0, Math.PI * 2)
          g.fillStyle = '#ff3b30'
          g.fill()
        }
        text(g, String(day), x, y, 20, day === 18 ? '#ffffff' : ink, day === 18 ? 800 : 500, 'center')
        if ([3, 9, 18, 22].includes(day)) rect(g, x - 3, y + 17, 6, 6, 3, '#0a84ff')
      }
      const events: [string, string, string][] = [['09:00', 'Café con el equipo', '#0a84ff'], ['11:30', 'Grabación en estudio', '#ff9f0a'], ['16:00', 'Entrega del video', '#30d158'], ['19:00', 'Estreno en redes', '#bf5af2']]
      events.forEach(([time, name, color], i) => {
        const y = 520 + i * 68
        rect(g, 24, y, 352, 56, 14, '#f4f4f7')
        rect(g, 36, y + 10, 6, 36, 3, color)
        text(g, name, 56, y + 20, 19, ink, 700, 'left', 240)
        text(g, time, 56, y + 42, 15, '#8a8b93')
      })
    } else if (kind === 'billetera') {
      const cards: [string, string, string, string][] = [['Cuenta nómina', 'RD$ 84,250', '#4c3bff', '#8f6cff'], ['Ahorros', 'RD$ 212,900', '#0f9d76', '#34d399'], ['Tarjeta viajes', 'US$ 1,320', '#ff6a2a', '#ffb02a']]
      cards.forEach(([name, amount, a, z], i) => {
        const y = 134 + i * 118
        const paint = g.createLinearGradient(24, y, 376, y + 104)
        paint.addColorStop(0, a)
        paint.addColorStop(1, z)
        g.beginPath()
        g.roundRect(24, y, 352, 104, 20)
        g.fillStyle = paint
        g.fill()
        text(g, name, 44, y + 30, 18, '#ffffff', 600)
        text(g, amount, 44, y + 70, 30, '#ffffff', 800)
        text(g, `•••• ${['4821', '9034', '1177'][i]}`, 356, y + 70, 18, 'rgba(255,255,255,0.85)', 600, 'right')
      })
      text(g, 'Últimos movimientos', 28, 520, 22, ink, 700)
      const moves: [string, string, string, string][] = [['Supermercado', 'Hoy 12:40', '-RD$ 2,150', 'frutos-rojos'], ['Audífonos Studio', 'Ayer', '-RD$ 4,900', 'audifonos'], ['Floristería', 'Lun', '-RD$ 1,200', 'ramo-flores'], ['Pago recibido', 'Dom', '+RD$ 18,000', 'espacio-trabajo']]
      moves.forEach(([name, when, amount, photo], i) => {
        const y = 548 + i * 66
        loaded = picture(g, photo, 28, y + 6, 48, 48, 14) && loaded
        text(g, name, 90, y + 20, 18, ink, 600, 'left', 170)
        text(g, when, 90, y + 43, 14, '#8a8b93')
        text(g, amount, 374, y + 30, 18, amount.startsWith('+') ? '#30d158' : ink, 700, 'right')
      })
    } else {
      const shots = ['lago-montana', 'mujer-parque', 'ensalada', 'playa-tropical', 'amigos-cafeteria', 'perro-parque', 'ramo-flores', 'carretera-otono', 'calle-cafeterias', 'gato-sofa', 'frutos-rojos', 'sendero-bosque', 'sala-moderna', 'usuario-movil', 'naranjas-limones']
      text(g, '1,248 fotos', 372, 96, 18, '#0a84ff', 600, 'right')
      shots.forEach((name, i) => {
        loaded = picture(g, name, 4 + (i % 3) * 132, 128 + Math.floor(i / 3) * 132, 128, 128, 4) && loaded
      })
    }
    return loaded
  })
}

export type Point = [number, number]

/**
 * Pega una imagen sobre cuatro esquinas (izquierda arriba, derecha arriba, derecha abajo,
 * izquierda abajo), con perspectiva: en trozos pequeños, cada uno con su propia transformación.
 */
export function warp(g: G, image: OffscreenCanvas, [a, b, c, d]: [Point, Point, Point, Point], cells = 8): void {
  const at = (u: number, v: number): Point => {
    const top: Point = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]
    const bottom: Point = [d[0] + (c[0] - d[0]) * u, d[1] + (c[1] - d[1]) * u]
    return [top[0] + (bottom[0] - top[0]) * v, top[1] + (bottom[1] - top[1]) * v]
  }
  const W = image.width
  const H = image.height
  const triangle = (s: Point[], t: Point[]) => {
    const [s0, s1, s2] = s
    const [t0, t1, t2] = t
    const det = (s1[0] - s0[0]) * (s2[1] - s0[1]) - (s2[0] - s0[0]) * (s1[1] - s0[1])
    if (!det) return
    const m = (k: number) => ((t1[k] - t0[k]) * (s2[1] - s0[1]) - (t2[k] - t0[k]) * (s1[1] - s0[1])) / det
    const n = (k: number) => ((t2[k] - t0[k]) * (s1[0] - s0[0]) - (t1[k] - t0[k]) * (s2[0] - s0[0])) / det
    g.save()
    g.beginPath()
    // Un pelo más grande: así no se ven las costuras.
    const mid: Point = [(t0[0] + t1[0] + t2[0]) / 3, (t0[1] + t1[1] + t2[1]) / 3]
    t.forEach(([x, y], i) => {
      const far = Math.hypot(x - mid[0], y - mid[1]) || 1
      const px = x + ((x - mid[0]) / far) * 0.7
      const py = y + ((y - mid[1]) / far) * 0.7
      if (i) g.lineTo(px, py)
      else g.moveTo(px, py)
    })
    g.closePath()
    g.clip()
    g.transform(m(0), m(1), n(0), n(1), t0[0] - m(0) * s0[0] - n(0) * s0[1], t0[1] - m(1) * s0[0] - n(1) * s0[1])
    g.drawImage(image, 0, 0)
    g.restore()
  }
  for (let i = 0; i < cells; i++)
    for (let j = 0; j < cells; j++) {
      const u = i / cells
      const v = j / cells
      const du = 1 / cells
      const s: Point[] = [[u * W, v * H], [(u + du) * W, v * H], [(u + du) * W, (v + du) * H], [u * W, (v + du) * H]]
      const t = [at(u, v), at(u + du, v), at(u + du, v + du), at(u, v + du)]
      triangle([s[0], s[1], s[2]], [t[0], t[1], t[2]])
      triangle([s[0], s[2], s[3]], [t[0], t[2], t[3]])
    }
}

/** Un teléfono en perspectiva con su pantalla: el marco sigue las mismas esquinas. */
export function phoneAt(g: G, corners: [Point, Point, Point, Point], kind: Screen): void {
  const path = () => {
    g.beginPath()
    corners.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
    g.closePath()
  }
  g.save()
  g.lineJoin = 'round'
  path()
  g.strokeStyle = '#0b0b0d'
  g.lineWidth = 22
  g.stroke()
  g.fillStyle = '#0b0b0d'
  g.fill()
  warp(g, phoneScreen(kind), corners, 6)
  path()
  g.strokeStyle = 'rgba(255,255,255,0.28)'
  g.lineWidth = 1.5
  g.stroke()
  g.restore()
}

const BOARDS: { title: string; side: string[]; stats: [string, string][]; chart: string; photo: string; list: string }[] = [
  { title: 'Resumen de ventas', side: ['Inicio', 'Pedidos', 'Clientes', 'Productos', 'Informes'], stats: [['Ingresos', 'RD$ 482,900'], ['Pedidos', '1,284'], ['Clientes', '863']], chart: 'Ventas por mes', photo: 'audifonos', list: 'Pedidos recientes' },
  { title: 'Entrenamientos', side: ['Hoy', 'Rutinas', 'Clases', 'Comida', 'Progreso'], stats: [['Calorías', '950 kcal'], ['Minutos', '48'], ['Racha', '12 días']], chart: 'Actividad semanal', photo: 'mujer-parque', list: 'Clases de hoy' },
  { title: 'Reservas', side: ['Agenda', 'Mesas', 'Menú', 'Equipo', 'Pagos'], stats: [['Hoy', '36 mesas'], ['Ocupación', '82 %'], ['Propinas', 'RD$ 9,420']], chart: 'Reservas por hora', photo: 'ensalada', list: 'Próximas reservas' },
  { title: 'Estudio de contenido', side: ['Videos', 'Ideas', 'Calendario', 'Marca', 'Métricas'], stats: [['Vistas', '1.2 M'], ['Seguidores', '24,800'], ['Publicados', '38']], chart: 'Alcance', photo: 'calle-cafeterias', list: 'Últimos comentarios' },
]

/** Un panel de aplicación (800×500) con cifras, gráfica, foto y lista. */
export function board(variant: number): OffscreenCanvas {
  const v = ((variant % 8) + 8) % 8
  const data = BOARDS[v % 4]
  const dark = v >= 4
  return once(`panel:${v}`, 800, 500, (g) => {
    let loaded = true
    const paper = dark ? '#17181d' : '#ffffff'
    const soft = dark ? '#22232a' : '#f4f5f7'
    const ink = dark ? '#f2f2f5' : '#14151a'
    const muted = '#8a8c96'
    const accent = ['#c6f432', '#4f8bff', '#ff8a3d', '#b46bff'][v % 4]
    rect(g, 0, 0, 800, 500, 22, paper)
    rect(g, 0, 0, 148, 500, 22, soft)
    rect(g, 18, 18, 34, 34, 10, accent)
    data.side.forEach((name, i) => {
      if (!i) rect(g, 10, 72, 128, 36, 10, dark ? '#33343d' : '#e6e8ee')
      text(g, name, 24, 90 + i * 44, 16, i ? muted : ink, i ? 500 : 700)
    })
    text(g, data.title, 172, 38, 24, ink, 800)
    loaded = portrait(g, v + 2, 766, 36, 18) && loaded
    data.stats.forEach(([name, value], i) => {
      rect(g, 172 + i * 140, 66, 128, 78, 14, i ? soft : accent)
      text(g, name, 186 + i * 140, 88, 14, i ? muted : '#14151a', 600)
      text(g, value, 186 + i * 140, 119, 21, i ? ink : '#14151a', 800, 'left', 108)
    })
    rect(g, 172, 160, 408, 322, 16, soft)
    text(g, data.chart, 192, 188, 17, ink, 700)
    const months = ['Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
    ;[46, 62, 54, 78, 70, 92, 108].forEach((value, i) => {
      const h = ((value + ((v * 13 + i * 7) % 24)) / 134) * 180
      rect(g, 196 + i * 54, 440 - h, 32, h, 8, i === 6 ? accent : dark ? '#45475a' : '#cfd3de')
      text(g, months[i], 212 + i * 54, 460, 13, muted, 500, 'center')
    })
    loaded = picture(g, data.photo, 594, 66, 190, 138, 14) && loaded
    text(g, data.list, 596, 232, 16, ink, 700)
    PEOPLE.slice(v % 3, (v % 3) + 5).forEach(([name, message], i) => {
      const y = 254 + i * 46
      loaded = portrait(g, i + v, 614, y + 18, 17) && loaded
      text(g, name, 640, y + 10, 14, ink, 700, 'left', 142)
      text(g, message, 640, y + 29, 12, muted, 400, 'left', 142)
    })
    return loaded
  })
}
