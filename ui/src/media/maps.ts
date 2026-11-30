/**
 * Mapas animados. Los geográficos usan contornos reales (país, globo, rutas, cifras); los de
 * calles son planos inventados. Colores: acento (lo señalado), tierra y mar.
 */
import { countryName, countryCode, findLand, spot, type Land, type Spot } from '../model/geo'
import { clamp, DRAW, hash, over, rgba, TAU, type Brush } from './elements'
import { lands, mapProblem, type Detail } from './geo'
import { expoInOut, expoOut, fitted, glyph, ground, lift, mixed, overshoot, phase, pill, rows, springy, write } from './stage'

interface Frame {
  x: number
  y: number
  w: number
  h: number
  cx: number
  cy: number
}
const frameOf = (b: Brush): Frame => {
  const { x, y, w, h } = b.frame
  return { x: x - 4, y: y - 4, w: w + 8, h: h + 8, cx: x + w / 2, cy: y + h / 2 }
}
function sea(b: Brush, color = b.ink): Frame {
  const f = frameOf(b)
  // Sin fondo el mapa flota sobre el video.
  if (b.title.graphic?.bare) return f
  b.g.fillStyle = color
  b.g.fillRect(f.x, f.y, f.w, f.h)
  return f
}

/** Los contornos, o el aviso mientras llegan. */
function world(b: Brush, detail: Detail = '50m'): Land[] | null {
  const found = lands(detail)
  if (!found) {
    const f = sea(b)
    write(b, mapProblem || 'Cargando mapa…', f.cx, f.cy, mapProblem ? 30 : 46, over(b.ink), 700)
  }
  return found
}

/** Centro del cuadro en grados y cuántas unidades mide un grado. */
interface View {
  lon: number
  lat: number
  k: number
}

const paths = new WeakMap<Land, Path2D>()
function pathOf(land: Land): Path2D {
  let path = paths.get(land)
  if (!path) {
    path = new Path2D()
    for (const ring of land.rings) {
      let turn = 0
      for (let i = 0; i < ring.length; i += 2) {
        // Al cruzar el meridiano 180 se sigue de largo en vez de saltar al otro lado del mapa.
        if (i && ring[i + 1] > -85 && Math.abs(ring[i] - ring[i - 2]) > 180) turn += ring[i] > ring[i - 2] ? -360 : 360
        if (i) path.lineTo(ring[i] + turn, -ring[i + 1])
        else path.moveTo(ring[i], -ring[i + 1])
      }
      path.closePath()
    }
    paths.set(land, path)
  }
  return path
}

const styleOf = (b: Brush) => b.title.graphic?.style || 'plano'

const tiles = new Map<string, CanvasPattern>()
/** Una trama del color pedido, en píxeles de pantalla. */
function weave(b: Brush, style: string, color: string): CanvasPattern {
  const side = Math.max(8, Math.round((style === 'circuito' ? 46 : style === 'hexagonos' ? 24 : 14) * b.u))
  const key = `${style}:${color}:${side}`
  let made = tiles.get(key)
  if (!made) {
    const canvas = new OffscreenCanvas(side, side)
    const g = canvas.getContext('2d')!
    g.strokeStyle = g.fillStyle = color
    g.lineWidth = Math.max(1, side * 0.09)
    const line = (x1: number, y1: number, x2: number, y2: number) => {
      g.beginPath()
      g.moveTo(x1 * side, y1 * side)
      g.lineTo(x2 * side, y2 * side)
      g.stroke()
    }
    const dot = (x: number, y: number, r: number) => {
      g.beginPath()
      g.arc(x * side, y * side, r * side, 0, TAU)
      g.fill()
    }
    if (style === 'puntos') dot(0.5, 0.5, 0.3)
    else if (style === 'hexagonos') {
      g.beginPath()
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU
        g.lineTo(side / 2 + Math.cos(a) * side * 0.42, side / 2 + Math.sin(a) * side * 0.42)
      }
      g.closePath()
      g.stroke()
    } else if (style === 'rayas') {
      line(0, 1, 1, 0)
      line(-0.5, 0.5, 0.5, -0.5)
      line(0.5, 1.5, 1.5, 0.5)
    } else if (style === 'cuadricula') {
      line(0, 0.5, 1, 0.5)
      line(0.5, 0, 0.5, 1)
    } else if (style === 'circuito') {
      line(0, 0.25, 0.45, 0.25)
      line(0.45, 0.25, 0.65, 0.45)
      line(0.65, 0.45, 0.65, 1)
      line(0.2, 0.7, 0.2, 1)
      line(0.2, 0.7, 0, 0.7)
      dot(0.65, 0.45, 0.08)
      dot(0.2, 0.7, 0.08)
    } else line(0, 0.5, 1, 0.5)
    made = b.g.createPattern(canvas, 'repeat')!
    tiles.set(key, made)
  }
  // Se fija a la pantalla: así no se agranda con el zoom del mapa.
  made.setTransform(b.g.getTransform().inverse())
  return made
}

/** Pinta un contorno ya puesto en coordenadas del mapa. `unit`: cuánto es un píxel ahí. */
function ground2(b: Brush, path: Path2D, color: string, lit: boolean, unit: number): void {
  const g = b.g
  const style = styleOf(b)
  const edge = lit || style !== 'plano' ? b.accent : b.ink
  g.lineJoin = 'round'
  g.lineWidth = 2 * unit
  if (style === 'plano') {
    g.fillStyle = color
    g.fill(path)
    g.strokeStyle = b.ink
    g.stroke(path)
    return
  }
  if (style === 'digital' || style === 'holograma') {
    const holo = style === 'holograma'
    g.save()
    g.globalAlpha *= lit ? 0.75 : holo ? 0.2 : 0.14
    g.fillStyle = lit ? color : b.accent
    g.fill(path)
    g.restore()
    if (holo) {
      g.save()
      g.globalAlpha *= lit ? 0.5 : 0.28
      g.fillStyle = weave(b, 'lineas', '#ffffff')
      g.fill(path)
      g.restore()
    }
    g.save()
    g.shadowColor = b.accent
    g.shadowBlur = (lit ? 26 : 9) * b.u
    g.strokeStyle = holo && !lit ? '#bff6ff' : edge
    g.lineWidth = (lit ? 3.5 : 1.6) * unit
    g.stroke(path)
    g.restore()
    return
  }
  if (style !== 'contornos') {
    g.save()
    g.globalAlpha *= 0.35
    g.fillStyle = color
    g.fill(path)
    g.restore()
    g.fillStyle = weave(b, style, lit ? b.accent : '#ffffff')
    g.save()
    g.globalAlpha *= lit ? 1 : 0.34
    g.fill(path)
    g.restore()
  }
  g.strokeStyle = lit ? b.accent : rgba('#ffffff', 0.45)
  g.lineWidth = (lit ? 4 : 1.4) * unit
  g.stroke(path)
}

/** Lo que va encima de todo el mapa: rejilla, barrido y líneas del holograma. */
function overlay(b: Brush): void {
  const style = styleOf(b)
  if (style !== 'digital' && style !== 'holograma') return
  const f = frameOf(b)
  const g = b.g
  g.save()
  g.globalCompositeOperation = 'lighter'
  if (style === 'digital') {
    g.strokeStyle = rgba(b.accent, 0.12)
    g.lineWidth = 1.5
    g.beginPath()
    for (let x = f.x; x < f.x + f.w; x += 90) {
      g.moveTo(x, f.y)
      g.lineTo(x, f.y + f.h)
    }
    for (let y = f.y; y < f.y + f.h; y += 90) {
      g.moveTo(f.x, y)
      g.lineTo(f.x + f.w, y)
    }
    g.stroke()
    // Mira y datos de las esquinas, como una pantalla de control.
    g.strokeStyle = rgba(b.accent, 0.8)
    g.lineWidth = 5
    for (const [x, y, dx, dy] of [[f.x + 30, f.y + 30, 1, 1], [f.x + f.w - 30, f.y + 30, -1, 1], [f.x + 30, f.y + f.h - 30, 1, -1], [f.x + f.w - 30, f.y + f.h - 30, -1, -1]]) {
      g.beginPath()
      g.moveTo(x + dx * 70, y)
      g.lineTo(x, y)
      g.lineTo(x, y + dy * 70)
      g.stroke()
    }
    const code = (n: number) => (hash(n + Math.floor(b.t * 4)) * 90).toFixed(4)
    write(b, `LAT ${code(1)}  LON -${code(2)}`, f.x + 56, f.y + f.h - 56, 24, rgba(b.accent, 0.9), 600, 'left')
  } else {
    g.fillStyle = rgba(b.accent, 0.07)
    for (let y = f.y; y < f.y + f.h; y += 9) g.fillRect(f.x, y + ((b.t * 26) % 9), f.w, 3)
  }
  const sweep = f.y + ((b.t * 0.32) % 1.3) * f.h - f.h * 0.15
  const light = g.createLinearGradient(0, sweep - 90, 0, sweep + 10)
  light.addColorStop(0, rgba(b.accent, 0))
  light.addColorStop(1, rgba(b.accent, style === 'digital' ? 0.18 : 0.3))
  g.fillStyle = light
  g.fillRect(f.x, sweep - 90, f.w, 100)
  g.restore()
}

/** Todos los países en plano; `fill` decide el color de cada uno. */
function flat(b: Brush, list: Land[], view: View, fill: (land: Land) => string | null = () => null): void {
  const f = frameOf(b)
  const g = b.g
  g.save()
  g.translate(f.cx, f.cy)
  g.scale(view.k, view.k)
  g.translate(-view.lon, view.lat)
  for (const land of list) {
    const own = fill(land)
    ground2(b, pathOf(land), own ?? b.panel, Boolean(own), 1 / view.k)
  }
  g.restore()
}

const xy = (b: Brush, view: View, lon: number, lat: number): [number, number] => {
  const f = frameOf(b)
  return [f.cx + (lon - view.lon) * view.k, f.cy - (lat - view.lat) * view.k]
}

/** El mundo entero, llenando también en vertical. */
function whole(b: Brush): View {
  const f = frameOf(b)
  return { lon: 8, lat: 14, k: Math.max(f.w / 345, f.h / 170) }
}

/** Para que un marco (oeste, sur, este, norte) ocupe esa parte del cuadro. */
function framed(b: Brush, [w, s, e, n]: [number, number, number, number], share: number): View {
  const f = frameOf(b)
  const k = Math.min((f.w * share) / Math.max(0.4, e - w), (f.h * share) / Math.max(0.4, n - s))
  return { lon: (w + e) / 2, lat: (s + n) / 2, k: Math.min(k, 400) }
}

/** El marco que envuelve unos puntos. */
function around(b: Brush, spots: Spot[], share: number, least = 4): View {
  if (!spots.length) return whole(b)
  const lons = spots.map((s) => s.lon)
  const lats = spots.map((s) => s.lat)
  const [w, e] = [Math.min(...lons), Math.max(...lons)]
  const [s, n] = [Math.min(...lats), Math.max(...lats)]
  const dx = Math.max(0, least - (e - w)) / 2
  const dy = Math.max(0, least * 0.6 - (n - s)) / 2
  return framed(b, [w - dx, s - dy, e + dx, n + dy], share)
}

/** Entre dos vistas, acercando a ritmo constante y sin perder de vista el destino. */
function between(a: View, z: View, p: number): View {
  const k = Math.exp(mixed(Math.log(a.k), Math.log(z.k), p))
  // El centro avanza según lo que ya se ha acercado: así el destino no se sale del cuadro.
  const u = Math.abs(a.k - z.k) < 1e-6 ? p : (1 / a.k - 1 / k) / (1 / a.k - 1 / z.k)
  return { lon: mixed(a.lon, z.lon, u), lat: mixed(a.lat, z.lat, u), k }
}

/** Los lugares escritos: «nombre|dato», uno por línea. */
function places(b: Brush, list: Land[], usual: string[]): (Spot & { data: string })[] {
  const typed = rows(b.second)
  return (typed.length ? typed : usual).slice(0, 12).flatMap((line) => {
    const [name = '', data = ''] = line.split('|').map((v) => v.trim())
    const found = spot(name, data, list)
    return found ? [{ ...found, name: found.name || name, data }] : []
  })
}

/** Etiqueta flotante con una o dos líneas. */
function tag(b: Brush, x: number, y: number, title: string, under = '', scale = 1): void {
  if (scale <= 0.01 || (!title && !under)) return
  const g = b.g
  g.save()
  g.translate(x, y)
  g.scale(scale, scale)
  const size = fitted(b, title, 46, 520)
  const small = under ? fitted(b, under, 28, 520, 600) : 0
  g.font = `800 ${size}px "DM Sans Variable", "Segoe UI", sans-serif`
  const w = Math.max(g.measureText(title).width, under.length * small * 0.52) + 56
  const h = under ? 128 : 84
  lift(b, 30)
  pill(b, 0, -h / 2, w, h, '#ffffff', 26)
  ground(b)
  write(b, title, 0, under ? -h / 2 - 22 : -h / 2, size, '#111312')
  if (under) write(b, under, 0, -h / 2 + 30, small, 'rgba(17,19,18,0.6)', 600)
  g.restore()
}

function pin(b: Brush, x: number, y: number, scale = 1, color = b.accent): void {
  if (scale <= 0.01) return
  const g = b.g
  g.save()
  g.translate(x, y)
  g.scale(scale, scale)
  lift(b, 18)
  g.beginPath()
  g.moveTo(0, 0)
  g.bezierCurveTo(-12, -26, -34, -42, -34, -66)
  g.arc(0, -66, 34, Math.PI, 0)
  g.bezierCurveTo(34, -42, 12, -26, 0, 0)
  g.fillStyle = color
  g.fill()
  ground(b)
  g.beginPath()
  g.arc(0, -66, 13, 0, TAU)
  g.fillStyle = over(color)
  g.fill()
  g.restore()
}

/** Punto con una onda que se abre. */
function beacon(b: Brush, x: number, y: number, t: number, radius = 14): void {
  const g = b.g
  const wave = (t % 1.4) / 1.4
  g.beginPath()
  g.arc(x, y, radius + wave * radius * 4, 0, TAU)
  g.strokeStyle = rgba(b.accent, 1 - wave)
  g.lineWidth = 4
  g.stroke()
  g.beginPath()
  g.arc(x, y, radius, 0, TAU)
  g.fillStyle = b.accent
  g.fill()
  g.lineWidth = 5
  g.strokeStyle = '#ffffff'
  g.stroke()
}

/** Cabecera arriba del mapa. */
function heading(b: Brush, text: string): void {
  if (!text.trim()) return
  const f = frameOf(b)
  const k = expoOut(phase(b.t, 0.1, 0.7))
  const size = fitted(b, text, 62, f.w * 0.84)
  b.g.save()
  b.g.globalAlpha *= k
  lift(b, 24, 'rgba(0,0,0,0.55)')
  write(b, text, f.cx, f.y + 110 - (1 - k) * 40, size, over(b.ink))
  ground(b)
  b.g.restore()
}

const usualCountry = 'República Dominicana'

// ---------- Geográficos ----------

DRAW['map-country'] = (b) => {
  const list = world(b)
  if (!list) return
  sea(b)
  const name = rows(b.title.text)[0] ?? usualCountry
  const target = findLand(list, name)
  const zoom = expoInOut(phase(b.t, 0.4, 2))
  const view = target ? between(whole(b), framed(b, target.box, 0.5), zoom) : whole(b)
  const lit = phase(b.t, 0.9, 0.8)
  flat(b, list, view, (land) => (land === target ? rgba(b.accent, 0.25 + 0.75 * lit) : null))
  if (!target) return write(b, `No encuentro «${name}»`, frameOf(b).cx, frameOf(b).cy, 44, over(b.ink))
  const [x, y] = xy(b, view, (target.box[0] + target.box[2]) / 2, (target.box[1] + target.box[3]) / 2)
  const shown = springy(phase(b.t, 2.1, 0.9))
  pin(b, x, y, shown)
  tag(b, x, y - 120, name, rows(b.second)[0] ?? '', shown)
}

DRAW['map-shape'] = (b) => {
  const list = world(b)
  if (!list) return
  const f = sea(b)
  const name = rows(b.title.text)[0] ?? usualCountry
  const target = findLand(list, name)
  if (!target) return write(b, `No encuentro «${name}»`, f.cx, f.cy, 44, over(b.ink))
  const view = framed(b, target.box, 0.6)
  view.k *= 1 + 0.03 * Math.min(6, b.t)
  view.lat -= (f.h * 0.04) / view.k
  const g = b.g
  g.save()
  g.translate(f.cx, f.cy)
  g.scale(view.k, view.k)
  g.translate(-view.lon, view.lat)
  const path = pathOf(target)
  // El borde se descubre como una aguja de reloj y luego se rellena.
  const drawn = expoInOut(phase(b.t, 0.2, 1.6))
  g.save()
  g.beginPath()
  const [mx, my] = [view.lon, -view.lat]
  g.moveTo(mx, my)
  g.arc(mx, my, 720, -Math.PI / 2, -Math.PI / 2 + drawn * TAU + 0.001)
  g.closePath()
  g.clip()
  g.lineJoin = 'round'
  g.lineWidth = 9 / view.k
  g.strokeStyle = b.accent
  g.stroke(path)
  g.restore()
  const filled = phase(b.t, 1.5, 0.7)
  if (filled > 0) {
    g.shadowColor = rgba(b.accent, 0.5)
    g.shadowBlur = 60 * b.u
    if (styleOf(b) === 'plano') {
      g.fillStyle = rgba(b.accent, filled)
      g.fill(path)
    } else {
      g.shadowBlur = 0
      g.globalAlpha *= filled
      ground2(b, path, b.accent, true, 1 / view.k)
    }
  }
  g.restore()
  const shown = overshoot(phase(b.t, 2, 0.7))
  g.save()
  g.translate(f.cx, f.y + f.h - 170)
  g.scale(Math.max(0.001, shown), Math.max(0.001, shown))
  write(b, name, 0, 0, fitted(b, name, 78, f.w * 0.8), over(b.ink))
  write(b, rows(b.second)[0] ?? '', 0, 70, 34, rgba(over(b.ink), 0.7), 600)
  g.restore()
}

DRAW['map-globe'] = (b) => {
  const list = world(b, '110m')
  const fine = lands('50m')
  if (!list || !fine) return void world(b, '50m')
  const f = sea(b)
  const name = rows(b.title.text)[0] ?? usualCountry
  const target = findLand(fine, name)
  const goal = target ? [(target.box[0] + target.box[2]) / 2, (target.box[1] + target.box[3]) / 2] : [-70, 19]
  const turn = expoInOut(phase(b.t, 0.2, 2.4))
  const lon0 = ((mixed(goal[0] - 170, goal[0], turn) + 3 * Math.max(0, b.t - 2.6)) * Math.PI) / 180
  const lat0 = (mixed(5, goal[1] * 0.75, turn) * Math.PI) / 180
  const radius = Math.min(f.w, f.h) * 0.34 * mixed(0.85, 1.12, expoInOut(phase(b.t, 1.6, 1.6)))
  const g = b.g
  const [sin0, cos0] = [Math.sin(lat0), Math.cos(lat0)]
  const project = (lon: number, lat: number): [number, number, number] => {
    const la = (lat * Math.PI) / 180
    const dl = (lon * Math.PI) / 180 - lon0
    const front = sin0 * Math.sin(la) + cos0 * Math.cos(la) * Math.cos(dl)
    let x = Math.cos(la) * Math.sin(dl)
    let y = cos0 * Math.sin(la) - sin0 * Math.cos(la) * Math.cos(dl)
    if (front < 0) {
      // Lo de detrás se queda pegado al borde de la esfera.
      const d = Math.hypot(x, y) || 1
      x /= d
      y /= d
    }
    return [f.cx + x * radius, f.cy - y * radius, front]
  }
  const glow = g.createRadialGradient(f.cx, f.cy, radius * 0.9, f.cx, f.cy, radius * 1.35)
  glow.addColorStop(0, rgba(b.accent, 0.35))
  glow.addColorStop(1, rgba(b.accent, 0))
  g.fillStyle = glow
  g.fillRect(f.cx - radius * 1.4, f.cy - radius * 1.4, radius * 2.8, radius * 2.8)
  const ball = g.createRadialGradient(f.cx - radius * 0.35, f.cy - radius * 0.4, radius * 0.1, f.cx, f.cy, radius)
  ball.addColorStop(0, rgba(b.panel, 0.75))
  ball.addColorStop(1, b.ink)
  g.beginPath()
  g.arc(f.cx, f.cy, radius, 0, TAU)
  g.fillStyle = ball
  g.fill()
  const draw = (land: Land, color: string) => {
    g.beginPath()
    for (const ring of land.rings) {
      let seen = false
      const points: [number, number, number][] = []
      for (let i = 0; i < ring.length; i += 2) {
        const p = project(ring[i], ring[i + 1])
        points.push(p)
        seen ||= p[2] > 0
      }
      if (!seen) continue
      points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
      g.closePath()
    }
    const style = styleOf(b)
    if (style === 'plano') {
      g.fillStyle = color
      g.fill()
      g.lineWidth = 1.5
      g.strokeStyle = b.ink
      g.stroke()
      return
    }
    const lit = color === b.accent
    g.save()
    g.globalAlpha *= lit ? 0.85 : style === 'contornos' ? 0 : 0.5
    g.fillStyle = lit ? b.accent : style === 'digital' || style === 'holograma' ? rgba(b.accent, 0.35) : weave(b, style, '#ffffff')
    g.fill()
    g.restore()
    g.lineWidth = lit ? 3 : 1.2
    g.strokeStyle = lit ? b.accent : style === 'holograma' ? '#bff6ff' : rgba(b.accent, 0.8)
    g.stroke()
  }
  for (const land of list) if (land.name !== target?.name) draw(land, b.panel)
  if (target) draw(target, b.accent)
  const shade = g.createRadialGradient(f.cx - radius * 0.3, f.cy - radius * 0.35, radius * 0.5, f.cx, f.cy, radius)
  shade.addColorStop(0, 'rgba(255,255,255,0.16)')
  shade.addColorStop(1, 'rgba(0,0,0,0.34)')
  g.beginPath()
  g.arc(f.cx, f.cy, radius, 0, TAU)
  g.fillStyle = shade
  g.fill()
  const [x, y, front] = project(goal[0], goal[1])
  const shown = springy(phase(b.t, 2.3, 0.9))
  if (front > 0) {
    pin(b, x, y, shown)
    tag(b, x, y - 120, name, rows(b.second)[0] ?? '', shown)
  }
}

/** Los puntos de tierra firme, sacados una vez de los contornos. */
const dotted = new WeakMap<Land[], [number, number][]>()
function dotsOf(list: Land[]): [number, number][] {
  let dots = dotted.get(list)
  if (!dots) {
    const canvas = new OffscreenCanvas(360, 180)
    const g = canvas.getContext('2d', { willReadFrequently: true })!
    g.translate(180, 90)
    for (const land of list) g.fill(pathOf(land))
    const data = g.getImageData(0, 0, 360, 180).data
    dots = []
    for (let y = 1; y < 180; y += 3) for (let x = 1; x < 360; x += 3) if (data[(y * 360 + x) * 4 + 3] > 100) dots.push([x - 180, 90 - y])
    dotted.set(list, dots)
  }
  return dots
}

const SOME = ['Santo Domingo', 'Nueva York', 'Madrid', 'Bogota', 'Tokio']

DRAW['map-dots'] = (b) => {
  const list = world(b)
  if (!list) return
  sea(b)
  const view = whole(b)
  view.k *= 1 + 0.015 * Math.min(8, b.t)
  const g = b.g
  for (const [lon, lat] of dotsOf(list)) {
    const [x, y] = xy(b, view, lon, lat)
    // Se encienden como una ola de izquierda a derecha.
    const k = clamp((b.t * 260 - (lon + 180)) / 40)
    if (k <= 0) continue
    g.beginPath()
    g.arc(x, y, view.k * 0.95 * k, 0, TAU)
    g.fillStyle = b.panel
    g.fill()
  }
  heading(b, b.title.text)
  places(b, list, SOME).forEach((p, i) => {
    const age = b.t - 1.2 - i * 0.45
    if (age < 0) return
    const [x, y] = xy(b, view, p.lon, p.lat)
    beacon(b, x, y, age, 11)
    tag(b, x, y - 26, p.name, '', 0.62 * springy(age / 0.8))
  })
}

DRAW['map-pins'] = (b) => {
  const list = world(b)
  if (!list) return
  sea(b)
  const found = places(b, list, SOME)
  const view = between(whole(b), around(b, found, 0.62, 8), expoInOut(phase(b.t, 0.2, 1.8)))
  flat(b, list, view)
  heading(b, b.title.text)
  found.forEach((p, i) => {
    const age = b.t - 1.4 - i * 0.4
    if (age < 0) return
    const [x, y] = xy(b, view, p.lon, p.lat)
    const drop = springy(age / 0.9)
    pin(b, x, y - (1 - expoOut(age / 0.35)) * 220, Math.min(1, age * 6) * (0.6 + 0.4 * drop))
    tag(b, x, y - 84, p.name, p.data.includes(',') ? '' : p.data, 0.66 * drop)
  })
}

const ROUTE = ['Santo Domingo', 'La Romana', 'Punta Cana', 'Samana', 'Puerto Plata']

/** Un punto de la ruta: `p` de 0 al número de tramos. */
const along = (stops: Spot[], p: number): [number, number] => {
  const i = Math.min(stops.length - 2, Math.floor(p))
  const k = clamp(p - i)
  return [mixed(stops[i].lon, stops[i + 1].lon, k), mixed(stops[i].lat, stops[i + 1].lat, k)]
}

function route(b: Brush, view: View, stops: Spot[], head: number): void {
  const g = b.g
  g.save()
  g.lineCap = 'round'
  g.lineJoin = 'round'
  for (const [width, color, dash] of [[16, 'rgba(0,0,0,0.35)', 0], [10, b.accent, 0], [3, '#ffffff', 18]] as const) {
    g.beginPath()
    for (let i = 0; i <= Math.floor(head); i++) {
      const [x, y] = xy(b, view, stops[i].lon, stops[i].lat)
      if (i) g.lineTo(x, y)
      else g.moveTo(x, y)
    }
    if (head < stops.length - 1) g.lineTo(...xy(b, view, ...along(stops, head)))
    g.setLineDash(dash ? [dash, dash * 1.4] : [])
    g.lineDashOffset = -b.t * 60
    g.lineWidth = width
    g.strokeStyle = color
    g.stroke()
  }
  g.restore()
}

DRAW['map-route'] = (b) => {
  const list = world(b)
  if (!list) return
  sea(b)
  const stops = places(b, list, ROUTE)
  if (stops.length < 2) return write(b, 'Escribe al menos dos lugares', frameOf(b).cx, frameOf(b).cy, 44, over(b.ink))
  const every = Math.max(0.4, b.title.graphic?.interval ?? 1.3)
  const legs = stops.length - 1
  const done = Math.max(0, b.t - 0.8) / every
  const i = Math.min(legs - 1, Math.floor(done))
  const head = Math.min(legs, i + expoInOut(clamp(done - i)))
  const all = around(b, stops, 0.62, 1.5)
  const near = { lon: along(stops, head)[0], lat: along(stops, head)[1], k: all.k * 1.35 }
  // La cámara persigue la cabeza de la ruta y al final se aparta para verla entera.
  const view = between(between(all, near, expoInOut(phase(b.t, 0.3, 1.2))), all, expoInOut(clamp((done - legs) / 1.2)))
  flat(b, list, view)
  route(b, view, stops, head)
  stops.forEach((p, n) => {
    if (head < n - 0.02) return
    const [x, y] = xy(b, view, p.lon, p.lat)
    const age = n ? (done - n + 1) * every : b.t
    beacon(b, x, y, b.t + n, 12)
    tag(b, x, y - 28, p.name, '', 0.62 * springy(clamp(age / 0.8)))
  })
  if (head < legs) beacon(b, ...xy(b, view, ...along(stops, head)), b.t, 18)
  heading(b, b.title.text)
}

DRAW['map-flight'] = (b) => {
  const list = world(b)
  if (!list) return
  sea(b)
  const found = places(b, list, ['Santo Domingo', 'Nueva York', 'Miami', 'Madrid', 'Bogota', 'Toronto'])
  const view = around(b, found, 0.68, 20)
  view.k *= 1 + 0.02 * Math.min(8, b.t)
  flat(b, list, view)
  heading(b, b.title.text)
  const [hub, ...others] = found
  if (!hub) return
  const g = b.g
  const from = xy(b, view, hub.lon, hub.lat)
  others.forEach((p, i) => {
    const k = expoInOut(phase(b.t, 0.8 + i * 0.5, 1.4))
    if (k <= 0) return
    const to = xy(b, view, p.lon, p.lat)
    const bend: [number, number] = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 - Math.hypot(to[0] - from[0], to[1] - from[1]) * 0.3]
    const at = (t: number): [number, number] => [
      (1 - t) ** 2 * from[0] + 2 * (1 - t) * t * bend[0] + t * t * to[0],
      (1 - t) ** 2 * from[1] + 2 * (1 - t) * t * bend[1] + t * t * to[1],
    ]
    g.beginPath()
    for (let s = 0; s <= 40; s++) {
      const [x, y] = at((s / 40) * k)
      if (s) g.lineTo(x, y)
      else g.moveTo(x, y)
    }
    g.lineWidth = 6
    g.lineCap = 'round'
    g.strokeStyle = b.accent
    g.setLineDash([16, 14])
    g.stroke()
    g.setLineDash([])
    const [px, py] = at(k < 1 ? k : (b.t * 0.35 + i * 0.2) % 1)
    const [qx, qy] = at(Math.min(1, (k < 1 ? k : (b.t * 0.35 + i * 0.2) % 1) + 0.02))
    g.save()
    g.translate(px, py)
    g.rotate(Math.atan2(qy - py, qx - px) + Math.PI / 4)
    glyph(b, 'send', 0, 0, 46, '#ffffff', 2.4)
    g.restore()
    if (k >= 1) {
      beacon(b, to[0], to[1], b.t + i, 10)
      tag(b, to[0], to[1] - 24, p.name, p.data, 0.6 * springy(phase(b.t, 2.2 + i * 0.5, 0.8)))
    }
  })
  beacon(b, from[0], from[1], b.t, 16)
  tag(b, from[0], from[1] + 150, hub.name, hub.data, 0.8 * springy(phase(b.t, 0.4, 0.9)))
}

/** Los países escritos, con su dato. */
function countries(b: Brush, list: Land[], usual: string[]): { land: Land; name: string; data: string }[] {
  const typed = rows(b.second)
  return (typed.length ? typed : usual).slice(0, 12).flatMap((line) => {
    const [name = '', data = ''] = line.split('|').map((v) => v.trim())
    const land = findLand(list, name)
    const code = countryCode(name)
    return land ? [{ land, name: code ? countryName(code) : name, data }] : []
  })
}

const spread = (found: { land: Land }[]): Spot[] =>
  found.flatMap(({ land }) => [
    { name: '', lon: land.box[0], lat: land.box[1] },
    { name: '', lon: land.box[2], lat: land.box[3] },
  ])

DRAW['map-colors'] = (b) => {
  const list = world(b)
  if (!list) return
  sea(b)
  const found = countries(b, list, ['República Dominicana', 'Colombia', 'México', 'España', 'Argentina'])
  const view = between(whole(b), around(b, spread(found), 0.8, 20), expoInOut(phase(b.t, 0.2, 1.8)))
  const every = Math.max(0.3, b.title.graphic?.interval ?? 0.7)
  const lit = new Map(found.map((c, i) => [c.land, phase(b.t, 1 + i * every, 0.5)]))
  flat(b, list, view, (land) => {
    const k = lit.get(land)
    return k ? rgba(b.accent, 0.2 + 0.8 * k) : null
  })
  heading(b, b.title.text)
  found.forEach((c, i) => {
    const age = b.t - 1.1 - i * every
    if (age < 0) return
    const [x, y] = xy(b, view, (c.land.box[0] + c.land.box[2]) / 2, (c.land.box[1] + c.land.box[3]) / 2)
    tag(b, x, y, c.name, c.data, 0.6 * springy(age / 0.8))
  })
}

DRAW['map-values'] = (b) => {
  const list = world(b)
  if (!list) return
  const f = sea(b)
  const found = countries(b, list, ['México|820', 'Colombia|610', 'República Dominicana|540', 'Argentina|330', 'Perú|210'])
  const most = Math.max(1, ...found.map((c) => Number(c.data.replace(/[^\d.-]/g, '')) || 0))
  const share = (c: { data: string }) => clamp((Number(c.data.replace(/[^\d.-]/g, '')) || 0) / most)
  const wide = f.w > f.h
  const view = between(whole(b), around(b, spread(found), wide ? 0.6 : 0.8, 16), expoInOut(phase(b.t, 0.2, 1.6)))
  // La leyenda va a la derecha, o debajo en vertical: el mapa se aparta.
  if (wide) view.lon += (f.w * 0.17) / view.k
  else view.lat -= (f.h * 0.14) / view.k
  const lit = new Map(found.map((c, i) => [c.land, { level: share(c), k: phase(b.t, 1 + i * 0.25, 0.6) }]))
  flat(b, list, view, (land) => {
    const c = lit.get(land)
    return c && c.k > 0 ? rgba(b.accent, (0.25 + 0.75 * c.level) * c.k) : null
  })
  heading(b, b.title.text)
  const w = wide ? Math.min(560, f.w * 0.36) : f.w * 0.86
  const h = found.length * 78 + 44
  const x = wide ? f.x + f.w - w / 2 - 50 : f.cx
  const y = wide ? f.cy : f.y + f.h - h / 2 - 70
  const open = expoOut(phase(b.t, 0.7, 0.8))
  b.g.save()
  b.g.globalAlpha *= open
  lift(b, 40)
  pill(b, x + (1 - open) * 200, y, w, h, 'rgba(255,255,255,0.94)', 34)
  ground(b)
  found.forEach((c, i) => {
    const line = y - h / 2 + 52 + i * 78
    const k = expoOut(phase(b.t, 1 + i * 0.25, 0.9))
    const left = x - w / 2 + 34
    const value = Number(c.data.replace(/[^\d.-]/g, '')) || 0
    write(b, c.name, left, line - 12, fitted(b, c.name, 30, w - 220, 700), '#111312', 700, 'left')
    write(b, Math.round(value * k).toLocaleString('es'), left + w - 68, line - 12, 30, '#111312', 800, 'right')
    pill(b, left + (w - 68) / 2, line + 20, w - 68, 12, 'rgba(17,19,18,0.1)')
    const bar = (w - 68) * share(c) * k
    pill(b, left + bar / 2, line + 20, bar, 12, b.accent)
  })
  b.g.restore()
}

DRAW['map-bubbles'] = (b) => {
  const list = world(b)
  if (!list) return
  sea(b)
  const found = places(b, list, ['Santo Domingo|920', 'Madrid|640', 'Buenos Aires|430', 'Tokio|300', 'Mumbai|520'])
  const view = between(whole(b), around(b, found, 0.66, 20), expoInOut(phase(b.t, 0.2, 1.6)))
  flat(b, list, view)
  heading(b, b.title.text)
  const value = (data: string) => Number(data.replace(/[^\d.-]/g, '')) || 0
  const most = Math.max(1, ...found.map((p) => value(p.data)))
  found.forEach((p, i) => {
    const age = b.t - 1.2 - i * 0.3
    if (age < 0) return
    const [x, y] = xy(b, view, p.lon, p.lat)
    const r = (34 + 80 * Math.sqrt(value(p.data) / most)) * springy(age / 1)
    b.g.beginPath()
    b.g.arc(x, y, r, 0, TAU)
    b.g.fillStyle = rgba(b.accent, 0.75)
    b.g.fill()
    b.g.lineWidth = 4
    b.g.strokeStyle = '#ffffff'
    b.g.stroke()
    write(b, Math.round(value(p.data) * expoOut(age / 1.2)).toLocaleString('es'), x, y, Math.max(18, r * 0.5), over(b.accent))
    write(b, p.name, x, y + r + 26, 28, over(b.ink), 700)
  })
}

DRAW['map-compare'] = (b) => {
  const list = world(b)
  if (!list) return
  const f = sea(b)
  const found = countries(b, list, ['República Dominicana|11 millones', 'España|48 millones']).slice(0, 2)
  heading(b, b.title.text)
  const wide = f.w > f.h
  found.forEach((c, i) => {
    const cx = wide ? f.x + f.w * (0.27 + 0.46 * i) : f.cx
    const cy = wide ? f.cy : f.y + f.h * (0.33 + 0.36 * i)
    const [w, s, e, n] = c.land.box
    const side = wide ? Math.min(f.w * 0.36, f.h * 0.5) : Math.min(f.w * 0.7, f.h * 0.22)
    const k = side / Math.max(e - w, n - s, 0.4)
    const shown = overshoot(phase(b.t, 0.3 + i * 0.5, 0.8))
    if (shown <= 0) return
    const g = b.g
    g.save()
    g.translate(cx, cy)
    g.scale(k * shown, k * shown)
    g.translate(-(w + e) / 2, (s + n) / 2)
    ground2(b, pathOf(c.land), i ? b.panel : b.accent, !i, 1 / (k * shown))
    g.restore()
    const under = cy + side / 2 + 50
    write(b, c.name, cx, under, fitted(b, c.name, 46, wide ? f.w * 0.4 : f.w * 0.8), over(b.ink))
    write(b, c.data, cx, under + 56, 38, i ? rgba(over(b.ink), 0.75) : b.accent, 700)
  })
}

DRAW['map-tour'] = (b) => {
  const list = world(b)
  if (!list) return
  const f = sea(b)
  const stops = places(b, list, ['Santo Domingo|Zona Colonial', 'Punta Cana|Playa Bávaro', 'Samana|Cayo Levantado', 'Jarabacoa|Montaña y ríos'])
  if (!stops.length) return
  const every = Math.max(1, b.title.graphic?.interval ?? 2.4)
  const turn = Math.floor(b.t / every)
  const age = b.t - turn * every
  const at = stops[turn % stops.length]
  const before = turn ? stops[(turn - 1) % stops.length] : at
  const near = around(b, stops, 0.62, 1.5).k * 2.2
  const move = expoInOut(clamp(age / 1))
  const view: View = turn
    ? { lon: mixed(before.lon, at.lon, move), lat: mixed(before.lat, at.lat, move), k: near * (1 - 0.35 * Math.sin(move * Math.PI)) }
    : between(whole(b), { lon: at.lon, lat: at.lat, k: near }, expoInOut(clamp(b.t / 1.6)))
  flat(b, list, view)
  if (stops.length > 1) route(b, view, stops, stops.length - 1)
  stops.forEach((p) => beacon(b, ...xy(b, view, p.lon, p.lat), b.t, 10))
  heading(b, b.title.text)
  const card = springy(phase(age, turn ? 0.5 : 1.4, 0.9))
  const [x, y] = xy(b, view, at.lon, at.lat)
  pin(b, x, y, card)
  const w = Math.min(760, f.w * 0.84)
  b.g.save()
  b.g.translate(f.cx, f.y + f.h - 150 + (1 - card) * 320)
  lift(b, 40)
  pill(b, 0, 0, w, 170, '#ffffff', 40)
  ground(b)
  pill(b, -w / 2 + 90, 0, 104, 104, b.accent, 30)
  write(b, String((turn % stops.length) + 1), -w / 2 + 90, 0, 54, over(b.accent))
  write(b, at.name, -w / 2 + 170, -24, fitted(b, at.name, 48, w - 210), '#111312', 800, 'left')
  write(b, at.data, -w / 2 + 170, 34, fitted(b, at.data, 30, w - 210, 600), 'rgba(17,19,18,0.6)', 600, 'left')
  b.g.restore()
}

// ---------- Planos de calles ----------

const COLS = 14
const LINES = 11

/** Un barrio inventado: el mismo número da siempre el mismo plano. */
function town(b: Brush, seed: number) {
  const f = frameOf(b)
  if (!b.title.graphic?.bare) {
    b.g.fillStyle = b.ink
    b.g.fillRect(f.x - f.w, f.y - f.h, f.w * 3, f.h * 3)
  }
  const stepX = Math.max(f.w, f.h * 1.2) / (COLS - 3)
  const tall = f.h > f.w
  const stepY = stepX * 0.8
  const x = (i: number) => f.cx + (i - (COLS - 1) / 2) * stepX + (hash(seed + i * 3) - 0.5) * stepX * 0.35
  const y = (j: number) => f.cy + (j - (LINES - 1) / 2) * stepY + (hash(seed * 7 + j * 5) - 0.5) * stepY * 0.35
  const g = b.g
  g.save()
  g.translate(f.cx, f.cy)
  g.rotate((hash(seed + 91) - 0.5) * 0.5)
  g.translate(-f.cx, -f.cy)
  for (let i = -1; i < COLS; i++) {
    for (let j = -1; j < LINES; j++) {
      const pick = hash(seed * 13 + i * 31 + j * 57)
      const [left, top, right, bottom] = [x(i) + 9, y(j) + 9, x(i + 1) - 9, y(j + 1) - 9]
      g.beginPath()
      g.roundRect(left, top, Math.max(0, right - left), Math.max(0, bottom - top), 14)
      g.fillStyle = pick > 0.9 ? 'rgba(76,175,110,0.55)' : rgba(b.panel, 0.55 + 0.45 * hash(pick * 99))
      g.fill()
    }
  }
  // Un río y dos avenidas cruzan el plano.
  g.lineCap = 'round'
  g.beginPath()
  const river = y(2 + Math.floor(hash(seed + 4) * 6))
  g.moveTo(f.x - stepX * 2, river)
  g.bezierCurveTo(f.cx - f.w * 0.2, river - stepY * 2, f.cx + f.w * 0.2, river + stepY * 2.4, f.x + f.w + stepX * 2, river - stepY * 0.4)
  g.strokeStyle = '#3d7dd8'
  g.lineWidth = stepY * 0.5
  g.stroke()
  g.strokeStyle = rgba(over(b.ink), 0.3)
  g.lineWidth = 22
  for (const [a, z] of [[1, 8], [9, 2]]) {
    g.beginPath()
    g.moveTo(x(-1), y((a + seed) % LINES))
    g.lineTo(x(COLS), y((z + seed) % LINES))
    g.stroke()
  }
  g.restore()
  const angle = (hash(seed + 91) - 0.5) * 0.5
  /** Un cruce de calles, ya girado. En vertical, los de los lados se recogen hacia el centro. */
  return (i: number, j: number): [number, number] => {
    const [dx, dy] = [(x(i) - f.cx) * (tall ? f.w / f.h : 1), y(j) - f.cy]
    return [f.cx + dx * Math.cos(angle) - dy * Math.sin(angle), f.cy + dx * Math.sin(angle) + dy * Math.cos(angle)]
  }
}

const seedOf = (b: Brush) => Math.max(1, Math.round(b.value || 1))

/** Un camino por las calles, de izquierda abajo a derecha arriba. */
function walk(seed: number, node: (i: number, j: number) => [number, number]): [number, number][] {
  let i = 4 + (seed % 2)
  let j = 7
  const path: [number, number][] = [node(i, j)]
  for (let n = 0; n < 7 && (i < 9 || j > 3); n++) {
    const sideways = j <= 3 || (i < 9 && (n % 2 === 0) === hash(seed + 3) > 0.5)
    const hop = 1 + Math.floor(hash(seed * 5 + n) * 2)
    if (sideways) i = Math.min(9, i + hop)
    else j = Math.max(3, j - hop)
    path.push(node(i, j))
  }
  return path
}

/** Un punto del camino según lo recorrido, de 0 a 1, y la línea hasta ahí. */
function trail(b: Brush, points: [number, number][], p: number): [number, number] {
  const lengths = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]))
  let left = lengths.reduce((sum, l) => sum + l, 0) * clamp(p)
  const shown: [number, number][] = [points[0]]
  for (let i = 0; i < lengths.length && left > 0; i++) {
    const k = Math.min(1, left / lengths[i])
    shown.push([mixed(points[i][0], points[i + 1][0], k), mixed(points[i][1], points[i + 1][1], k)])
    left -= lengths[i]
  }
  const g = b.g
  g.lineCap = 'round'
  g.lineJoin = 'round'
  for (const [width, color] of [[26, 'rgba(0,0,0,0.3)'], [16, b.accent]] as const) {
    g.beginPath()
    shown.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
    g.lineWidth = width
    g.strokeStyle = color
    g.stroke()
  }
  return shown.at(-1)!
}

/** La cámara se acerca un poco mientras dura. */
function dolly(b: Brush, from = 1.18, to = 1): void {
  const f = frameOf(b)
  const s = mixed(from, to, expoOut(phase(b.t, 0, 3)))
  b.g.translate(f.cx, f.cy)
  b.g.scale(s, s)
  b.g.translate(-f.cx, -f.cy)
}

DRAW['map-city'] = (b) => {
  const seed = seedOf(b)
  b.g.save()
  sea(b)
  dolly(b)
  const node = town(b, seed)
  const path = walk(seed, node)
  const p = expoInOut(phase(b.t, 0.5, 2.2))
  trail(b, path, p)
  beacon(b, path[0][0], path[0][1], b.t, 15)
  const end = path.at(-1)!
  const shown = springy(phase(b.t, 2.5, 0.9))
  pin(b, end[0], end[1], shown * 1.3)
  tag(b, end[0], end[1] - 140, rows(b.title.text)[0] ?? 'Nuestro local', rows(b.second)[0] ?? 'A 5 minutos de ti', shown)
  b.g.restore()
}

DRAW['map-nearby'] = (b) => {
  const seed = seedOf(b)
  b.g.save()
  const f = sea(b)
  dolly(b)
  town(b, seed)
  const list = rows(b.second)
  const names = (list.length ? list : ['Cafetería|2 min', 'Farmacia|4 min', 'Parque|6 min', 'Banco|8 min', 'Gimnasio|10 min']).slice(0, 7)
  const radius = Math.min(f.w, f.h) * 0.3
  const middle = f.cy + 60
  const open = expoOut(phase(b.t, 0.4, 1))
  b.g.beginPath()
  b.g.arc(f.cx, middle, radius * open, 0, TAU)
  b.g.fillStyle = rgba(b.accent, 0.14)
  b.g.fill()
  b.g.setLineDash([18, 14])
  b.g.lineWidth = 4
  b.g.strokeStyle = b.accent
  b.g.stroke()
  b.g.setLineDash([])
  beacon(b, f.cx, middle, b.t, 20)
  names.forEach((line, i) => {
    const [name, time = ''] = line.split('|')
    const angle = (i / names.length) * TAU - Math.PI / 2 + 0.5
    const far = radius * (0.65 + 0.3 * hash(seed + i * 11))
    const [x, y] = [f.cx + Math.cos(angle) * far * (f.w > f.h ? 1.35 : 0.9), middle + Math.sin(angle) * far]
    const shown = springy(phase(b.t, 1.1 + i * 0.3, 0.9))
    pin(b, x, y, shown * 0.8)
    tag(b, x, y - 70, name, time, shown * 0.62)
  })
  b.g.restore()
  heading(b, b.title.text)
}

DRAW['map-delivery'] = (b) => {
  const seed = seedOf(b)
  b.g.save()
  const f = sea(b)
  dolly(b, 1.25, 1.05)
  // El camino queda por encima de la tarjeta.
  b.g.translate(0, -90)
  const node = town(b, seed)
  const path = walk(seed, node)
  const p = phase(b.t, 0.6, 4.5)
  const here = trail(b, path, p)
  beacon(b, path[0][0], path[0][1], b.t, 14)
  pin(b, path.at(-1)![0], path.at(-1)![1], springy(phase(b.t, 0.3, 0.9)))
  lift(b, 24)
  pill(b, here[0], here[1], 92, 92, '#ffffff')
  ground(b)
  glyph(b, 'package', here[0], here[1], 52, '#111312', 2.2)
  b.g.restore()
  const open = expoOut(phase(b.t, 0.3, 0.8))
  const w = Math.min(760, f.w * 0.84)
  b.g.save()
  b.g.translate(f.cx, f.y + f.h - 160 + (1 - open) * 340)
  lift(b, 40)
  pill(b, 0, 0, w, 190, '#ffffff', 44)
  ground(b)
  const minutes = Math.max(0, Math.ceil(12 * (1 - p)))
  const title = p >= 1 ? '¡Pedido entregado!' : (rows(b.title.text)[0] ?? 'Tu pedido va en camino')
  write(b, title, -w / 2 + 44, -40, fitted(b, title, 42, w - 260), '#111312', 800, 'left')
  write(b, p >= 1 ? 'Gracias por tu compra' : `Llega en ${minutes} min`, -w / 2 + 44, 10, 32, 'rgba(17,19,18,0.6)', 600, 'left')
  pill(b, 0, 58, w - 88, 14, 'rgba(17,19,18,0.12)')
  pill(b, -(w - 88) / 2 + ((w - 88) * p) / 2, 58, (w - 88) * p, 14, b.accent)
  pill(b, w / 2 - 90, -24, 92, 92, b.accent)
  glyph(b, p >= 1 ? 'check' : 'clock', w / 2 - 90, -24, 52, over(b.accent), 2.6)
  b.g.restore()
}

DRAW['map-radar'] = (b) => {
  const seed = seedOf(b)
  b.g.save()
  const f = sea(b)
  dolly(b)
  town(b, seed)
  b.g.fillStyle = rgba(b.ink, 0.45)
  b.g.fillRect(f.x - f.w, f.y - f.h, f.w * 3, f.h * 3)
  const radius = Math.min(f.w, f.h) * 0.38
  const angle = b.t * 2.4
  const g = b.g
  const sweep = g.createConicGradient(angle - 1.2, f.cx, f.cy)
  sweep.addColorStop(0, rgba(b.accent, 0))
  sweep.addColorStop(1.2 / TAU, rgba(b.accent, 0.55))
  sweep.addColorStop(1.21 / TAU, rgba(b.accent, 0))
  g.beginPath()
  g.arc(f.cx, f.cy, radius, 0, TAU)
  g.fillStyle = sweep
  g.fill()
  g.strokeStyle = rgba(b.accent, 0.6)
  g.lineWidth = 3
  for (const share of [0.33, 0.66, 1]) {
    g.beginPath()
    g.arc(f.cx, f.cy, radius * share, 0, TAU)
    g.stroke()
  }
  for (let i = 0; i < 6; i++) {
    const a = hash(seed + i * 7) * TAU
    const far = radius * (0.25 + 0.7 * hash(seed + i * 13))
    // Cada punto se enciende al pasar el barrido y se va apagando.
    const since = (((angle - a) % TAU) + TAU) % TAU
    if (angle < a) continue
    g.beginPath()
    g.arc(f.cx + Math.cos(a) * far, f.cy + Math.sin(a) * far, 14, 0, TAU)
    g.fillStyle = rgba(b.accent, Math.max(0.15, 1 - since / 4))
    g.fill()
  }
  beacon(b, f.cx, f.cy, b.t, 18)
  g.restore()
  heading(b, rows(b.title.text)[0] ?? 'Buscando cerca de ti…')
  tag(b, f.cx, f.y + f.h - 90, rows(b.second)[0] ?? '6 lugares encontrados', '', springy(phase(b.t, 2.6, 0.9)))
}

DRAW['map-store'] = (b) => {
  const seed = seedOf(b)
  b.g.save()
  const f = sea(b)
  dolly(b, 1.6, 1)
  town(b, seed)
  b.g.restore()
  const drop = springy(phase(b.t, 0.9, 1))
  const fall = expoOut(phase(b.t, 0.8, 0.4))
  for (let i = 0; i < 3; i++) {
    const wave = (b.t * 0.7 + i / 3) % 1
    b.g.beginPath()
    b.g.ellipse(f.cx, f.cy, 220 * wave, 110 * wave, 0, 0, TAU)
    b.g.strokeStyle = rgba(b.accent, (1 - wave) * phase(b.t, 1.2, 0.4))
    b.g.lineWidth = 5
    b.g.stroke()
  }
  pin(b, f.cx, f.cy - (1 - fall) * 600, phase(b.t, 0.8, 0.1) * (2.2 + 0.4 * (drop - 1)))
  const lines = rows(b.title.text)
  const open = springy(phase(b.t, 1.6, 0.9))
  const address = rows(b.second)
  tag(b, f.cx, f.cy - 230, lines[0] ?? 'Estamos aquí', address[0] ?? 'Calle Principal 12', open * 1.15)
  if (address[1]) tag(b, f.cx, f.cy + 190, address[1], '', open * 0.8)
}

// Las pantallas de control y los hologramas llevan lo suyo encima de cualquier mapa.
for (const kind of Object.keys(DRAW).filter((k) => k.startsWith('map-'))) {
  const base = DRAW[kind]
  DRAW[kind] = (b) => {
    base(b)
    overlay(b)
  }
}
