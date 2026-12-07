/**
 * Las figuras del borrador: de cada pista medida sale una forma, una esfera o un icono de
 * aplicación, con su momento, su sitio, su tamaño y sus fundidos.
 */
import { APPS, type App } from '../ui/src/model/apps.ts'
import type { Spec } from './layers-common.ts'
import { blobs, type Found } from './measure.ts'
import { colorDistance, followShapes, frameBytes, hexOf, luminance, rgbOf, simplify, tones, type Cuadros, type Muestra, type Pista, type Punto } from './rastreo.ts'
import type { PistaTexto } from './borrador-textos.ts'

const round = (v: number, digits = 3) => Math.round(v * 10 ** digits) / 10 ** digits
const median = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor((values.length - 1) / 2)] ?? 0

export type Clase = 'forma' | 'esfera' | 'icono' | 'mancha'

/** Una pista ya resumida: lo que mide cuando se ve del todo y cómo llega hasta ahí. */
export interface Figura {
  clase: Clase
  desde: number
  hasta: number
  x: number
  y: number
  ancho: number
  alto: number
  color: string
  color2?: string
  /** El destello de una esfera: blanco si en el video lo tiene; si no, la mezcla de sus dos colores. */
  brillo?: string
  esquinas: number
  lleno: number
  redonda: boolean
  app?: App
  puntos: Punto[]
}

const roundish = (p: Punto, aspect: number) => {
  const ratio = p.ancho / Math.max(0.001, p.alto)
  return aspect > 0 && ratio >= 0.78 && ratio <= 1.28 && (p.tipo === 'circulo' || p.esquinas >= 0.55 || (p.lleno >= 0.55 && p.lleno <= 0.88))
}

/** Qué parte de la caja va de un solo color: poco es un degradado, una foto o una esfera. */
function plainness(c: Cuadros, index: number, p: Punto): number {
  const all = tones(c, index, p, p.esquinas >= 0.55)
  const total = all.reduce((sum, t) => sum + t.n, 0)
  if (!total) return 1
  return all.filter((t) => colorDistance(t.color, all[0].color) < 45).reduce((sum, t) => sum + t.n, 0) / total
}

/** Los dos colores de un degradado vertical: la mitad de arriba y la de abajo, si son distintas. */
function gradientOf(c: Cuadros, index: number, p: Punto): { arriba: string; abajo: string } | undefined {
  const half = (side: number) => tones(c, index, { x: p.x, y: p.y + (side * p.alto) / 4, ancho: p.ancho * 0.8, alto: p.alto * 0.42 })[0]?.color
  const [top, bottom] = [half(-1), half(1)]
  return top && bottom && colorDistance(top, bottom) > 40 ? { arriba: top, abajo: bottom } : undefined
}

const saturation = (color: string) => {
  const rgb = rgbOf(color)
  return Math.max(...rgb) - Math.min(...rgb)
}

/** El tono de un color, en grados de la rueda. */
function hueOf(color: string): number {
  const [r, g, b] = rgbOf(color)
  return (Math.atan2(Math.sqrt(3) * (g - b), 2 * r - g - b) * 180) / Math.PI
}

const hueGap = (a: string, b: string) => Math.abs(((hueOf(a) - hueOf(b) + 540) % 360) - 180)

/** El destello de una esfera: solo es blanco si dentro de ella se llega a ver algo casi blanco. */
export function sphereShine(c: Cuadros, points: Punto[], [main, other]: [string, string]): string {
  let [white, total] = [0, 0]
  for (const k of [0.15, 0.35, 0.5, 0.65, 0.85]) {
    const p = points[Math.floor((points.length - 1) * k)]
    // Solo el interior: en el borde se cuela el fondo, que suele ser claro.
    for (const tone of tones(c, Math.round(p.en * c.fps), { ...p, ancho: p.ancho * 0.8, alto: p.alto * 0.8 }, true)) {
      total += tone.n
      if (luminance(tone.color) > 205) white += tone.n
    }
  }
  if (white > total * 0.02) return '#ffffff'
  const [a, b] = [rgbOf(main), rgbOf(other)]
  return hexOf(...(a.map((v, i) => (v + b[i]) / 2) as [number, number, number]))
}

/**
 * Los dos colores de una esfera, mirando varios momentos (los colores fluyen): el vivo que más pesa
 * y, si lo hay, otro vivo de un tono bien distinto.
 */
function sphereColors(c: Cuadros, points: Punto[]): [string, string] {
  const moments = [0.15, 0.35, 0.5, 0.65, 0.85].map((k) => points[Math.floor((points.length - 1) * k)])
  const all = moments.flatMap((p) => tones(c, Math.round(p.en * c.fps), p, true))
  const weight = (t: { color: string; n: number }) => t.n * saturation(t.color) ** 2
  const ranked = all.filter((t) => saturation(t.color) > 40).sort((a, b) => weight(b) - weight(a))
  const main = ranked[0]?.color ?? points[0].color
  const other = ranked.find((t) => hueGap(t.color, main) > 80)?.color ?? '#ffffff'
  return [main, other]
}

/**
 * El rectángulo macizo de un color dentro de una caja medio vacía: el cuadro azul de una tarjeta
 * cuando se midió junto con el enlace de color parecido que tiene debajo. Los huecos pequeños (unas
 * letras dentro) no lo parten.
 */
export function solidCore(c: Cuadros, index: number, box: { x: number; y: number; ancho: number; alto: number }, color: string): { x: number; y: number; ancho: number; alto: number } | undefined {
  const data = frameBytes(c, index)
  const wide = (box.ancho / c.aspect) * c.width
  const tall = box.alto * c.height
  const [left, right] = [Math.max(0, Math.round(box.x * c.width - wide / 2)), Math.min(c.width, Math.round(box.x * c.width + wide / 2))]
  const [top, bottom] = [Math.max(0, Math.round(box.y * c.height - tall / 2)), Math.min(c.height, Math.round(box.y * c.height + tall / 2))]
  const [w, h] = [right - left, bottom - top]
  if (w < 6 || h < 6) return undefined
  const [r, g, b] = rgbOf(color)
  // Cada píxel del color suma uno y cada uno que no lo es resta tres: gana el rectángulo que más suma.
  const worth = new Int8Array(w * h)
  let matching = 0
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const at = ((top + y) * c.width + left + x) * 3
      const near = Math.hypot(data[at] - r, data[at + 1] - g, data[at + 2] - b) < 48
      worth[y * w + x] = near ? 1 : -3
      if (near) matching++
    }
  }
  let found = { sum: 0, x0: 0, x1: 0, y0: 0, y1: 0 }
  const rows = new Int32Array(h)
  for (let x0 = 0; x0 < w; x0++) {
    rows.fill(0)
    for (let x1 = x0; x1 < w; x1++) {
      let [run, from] = [0, 0]
      for (let y = 0; y < h; y++) {
        rows[y] += worth[y * w + x1]
        if (run <= 0) [run, from] = [0, y]
        run += rows[y]
        if (run > found.sum) found = { sum: run, x0, x1: x1 + 1, y0: from, y1: y + 1 }
      }
    }
  }
  const [cw, ch] = [found.x1 - found.x0, found.y1 - found.y0]
  if (found.sum < matching * 0.35 || cw * ch > w * h * 0.8 || cw < 6 || ch < 6) return undefined
  return { x: (left + found.x0 + cw / 2) / c.width, y: (top + found.y0 + ch / 2) / c.height, ancho: (cw / c.width) * c.aspect, alto: ch / c.height }
}

export function figureOf(track: Pista, c: Cuadros, list: Muestra[]): Figura {
  const points = track.puntos
  const strongest = Math.max(...points.map((p) => p.fuerza))
  const clear = points.filter((p) => p.fuerza >= strongest * 0.85)
  const ancho = median(clear.map((p) => p.ancho))
  const alto = median(clear.map((p) => p.alto))
  const best = [...clear].sort((a, b) => Math.abs(a.ancho - ancho) + Math.abs(a.alto - alto) - Math.abs(b.ancho - ancho) - Math.abs(b.alto - alto))[0]
  const index = Math.round(best.en * c.fps)
  const behind = list[Math.min(list.length - 1, index)].fondo
  const round_ = roundish(best, c.aspect)
  const big = ancho * alto >= 0.015
  const mixed = big && colorDistance(best.color, behind) > 0 && plainness(c, index, best) < 0.5
  const sphere = mixed && round_ && alto >= 0.12
  const gradient = !sphere && big ? gradientOf(c, index, best) : undefined
  const hues = sphere ? sphereColors(c, points) : undefined
  const [first, second] = hues ?? [gradient?.arriba ?? best.color, gradient?.abajo]
  const fill = median(clear.map((p) => p.lleno))
  const solid = !sphere && !round_ && fill < 0.55 && ancho * alto >= 0.02 && saturation(best.color) > 60 ? solidCore(c, index, best, best.color) : undefined
  const made: Figura = {
    clase: sphere ? 'esfera' : mixed ? 'mancha' : 'forma',
    // Entra y sale a medio camino entre el cuadro en que no estaba y el primero en que sí.
    desde: Math.max(0, points[0].en - 0.5 / c.fps),
    hasta: points.at(-1)!.en + 0.5 / c.fps,
    x: best.x,
    y: best.y,
    ancho: round(ancho),
    alto: round(alto),
    color: first,
    ...(second ? { color2: second } : {}),
    ...(hues ? { brillo: sphereShine(c, points, hues) } : {}),
    esquinas: round(median(clear.map((p) => p.esquinas)), 2),
    lleno: round(median(clear.map((p) => p.lleno)), 2),
    redonda: round_,
    puntos: points,
  }
  if (!solid) return made
  // Lo macizo sigue el mismo recorrido, con su desfase y su proporción respecto a la caja entera.
  const [dx, dy, kw, kh] = [solid.x - best.x, solid.y - best.y, solid.ancho / best.ancho, solid.alto / best.alto]
  return { ...made, clase: 'forma', color: best.color, color2: undefined, ...solid, ancho: round(solid.ancho), alto: round(solid.alto), esquinas: 0.08, lleno: 1, puntos: points.map((p) => ({ ...p, x: p.x + dx, y: p.y + dy, ancho: p.ancho * kw, alto: p.alto * kh })) }
}

/** Una medida por momento: de las repetidas, la de caja más cuadrada (una mancha pegada la alarga). */
function onePerMoment(points: Punto[]): Punto[] {
  const skew = (p: Punto) => Math.abs(Math.log(Math.max(0.001, p.ancho) / Math.max(0.001, p.alto)))
  const out: Punto[] = []
  for (const point of [...points].sort((a, b) => a.en - b.en || skew(a) - skew(b))) if (!out.length || point.en - out.at(-1)!.en > 0.01) out.push(point)
  return out
}

/** Las esferas de colores cambian de tono al fluir y se cortan en varias pistas: se vuelven a unir. */
export function joinSpheres(figures: Figura[], aspect: number): Figura[] {
  const out: Figura[] = []
  for (const figure of [...figures].sort((a, b) => a.desde - b.desde)) {
    const before = figure.clase === 'esfera' ? out.find((f) => f.clase === 'esfera' && figure.desde - f.hasta <= 0.8 && Math.hypot((figure.x - f.x) * aspect, figure.y - f.y) < 0.12 && Math.abs(Math.log(figure.alto / f.alto)) < 0.45) : undefined
    if (!before) {
      out.push({ ...figure })
      continue
    }
    const longer = figure.puntos.length > before.puntos.length
    before.hasta = Math.max(before.hasta, figure.hasta)
    // Si dos pistas coinciden en un momento, vale la medida más redonda: con las dos, la esfera tiembla.
    before.puntos = onePerMoment([...before.puntos, ...figure.puntos])
    if (longer) Object.assign(before, { x: figure.x, y: figure.y, ancho: figure.ancho, alto: figure.alto, color: figure.color, color2: figure.color2, brillo: figure.brillo })
  }
  return out
}

/** Las marcas de aplicaciones que el video nombra (las de nombre corriente no cuentan). */
export function brandsIn(texts: string[]): App[] {
  const common = new Set(['x', 'mensajes', 'telefono', 'correo', 'calendario', 'banco', 'tienda', 'entrega', 'salud', 'clima', 'fotos', 'juego', 'threads'])
  const all = texts.join(' ').toLowerCase()
  return APPS.filter((app) => !common.has(app.id) && new RegExp(`(^|[^\\p{L}])${app.name.toLowerCase()}([^\\p{L}]|$)`, 'u').test(all))
}

/**
 * Los iconos de marca que van pegados a su nombre: se buscan por el color, porque la medida general
 * los junta con las letras. Casi cuadrados, sueltos y fuera de los rótulos leídos.
 */
export function brandIcons(c: Cuadros, list: Muestra[], brands: App[], texts: PistaTexto[]): Figura[] {
  const out: Figura[] = []
  for (const app of brands) {
    const wanted = app.colors.slice(0, 2).map(rgbOf).filter((rgb) => luminance(`#${rgb.map((v) => v.toString(16).padStart(2, '0')).join('')}`) < 225)
    if (!wanted.length) continue
    // Del color de la marca y vivo: un gris oscuro no es el verde de nadie.
    const near = (r: number, g: number, b: number) => wanted.some((w) => Math.hypot(r - w[0], g - w[1], b - w[2]) < 95 && Math.max(r, g, b) - Math.min(r, g, b) >= (Math.max(...w) - Math.min(...w)) * 0.55)
    const seen = list.map((sample, i): Muestra => {
      const found = blobs(frameBytes(c, i), c.width, c.height, c.frame, near, 0.0008)
      const keep = found.elementos.map((e) => alone(e, found.elementos, c.aspect) && !texts.some((t) => sample.en >= t.desde - 0.1 && sample.en <= t.hasta && overlapOf(e, t, c.aspect) >= 0.75))
      return { ...sample, elementos: found.elementos.filter((_, k) => keep[k]), llenos: found.llenos.filter((_, k) => keep[k]) }
    })
    // Un icono de marca vuela de un sitio a otro y a veces se ve solo un instante.
    for (const track of followShapes(seen, c.aspect, { alcance: 0.2, breves: true })) {
      const figure = figureOf(track, c, list)
      if (track.puntos.length >= 2) out.push({ ...figure, clase: 'icono', app, color: track.puntos[Math.floor(track.puntos.length / 2)].color, color2: undefined })
    }
  }
  return out
}

/** Casi cuadrado, de buen tamaño y sin un vecino pegado a su altura (eso sería una letra). */
function alone(e: Found, all: Found[], aspect: number): boolean {
  const ratio = e.ancho / Math.max(0.001, e.alto)
  if (ratio < 0.82 || ratio > 1.22 || e.alto < 0.05 || e.alto > 0.5) return false
  return !all.some((o) => {
    if (o === e || Math.abs(o.y - e.y) > e.alto * 0.6 || o.alto < e.alto * 0.35) return false
    const gap = Math.abs(o.x - e.x) * aspect - (o.ancho + e.ancho) / 2
    return gap > 0 && gap < e.alto * 0.2
  })
}

/** Una figura casi cuadrada del color de una marca que el video nombra es su icono. */
export function asIcon(figure: Figura, brands: App[]): Figura {
  const ratio = figure.ancho / Math.max(0.001, figure.alto)
  if (ratio < 0.75 || ratio > 1.33 || figure.alto < 0.045 || figure.alto > 0.65) return figure
  const app = brands.find((b) => b.colors.slice(0, 2).some((color) => luminance(color) < 235 && colorDistance(color, figure.color) < 85))
  return app ? { ...figure, clase: 'icono', app } : figure
}

const overlapOf = (a: { x: number; y: number; ancho: number; alto: number }, b: { x: number; y: number; ancho: number; alto: number }, aspect: number) => {
  const w = Math.min(a.x * aspect + a.ancho / 2, b.x * aspect + b.ancho / 2) - Math.max(a.x * aspect - a.ancho / 2, b.x * aspect - b.ancho / 2)
  const h = Math.min(a.y + a.alto / 2, b.y + b.alto / 2) - Math.max(a.y - a.alto / 2, b.y - b.alto / 2)
  return (Math.max(0, w) * Math.max(0, h)) / Math.max(1e-6, a.ancho * a.alto)
}

const timeShare = (a: { desde: number; hasta: number }, b: { desde: number; hasta: number }) => Math.max(0, Math.min(a.hasta, b.hasta) - Math.max(a.desde, b.desde)) / Math.max(0.01, a.hasta - a.desde)

/** ¿Es el dibujo de las letras de un rótulo? Cae encima de él, con su color y poco más alto. */
function isLetters(figure: Figura, texts: PistaTexto[], aspect: number): boolean {
  const hits = figure.puntos.filter((p) =>
    texts.some((t) => {
      // Letras: de su color, o huecas y apenas más altas que ellas.
      const hollow = p.lleno < 0.6 && p.alto <= t.alto * 1.8
      if (colorDistance(p.color, t.color) > 90 && !hollow) return false
      const read = t.serie.find((r) => Math.abs(r.en - p.en) <= 0.25)
      return read !== undefined && p.alto <= read.alto * 2.2 && overlapOf(p, read, aspect) >= 0.5
    }),
  )
  return hits.length >= figure.puntos.length * 0.4
}

/** Fuera lo que ya sale de otra capa: trozos de letras y dibujos de dentro de un icono o una esfera. */
export function withoutRepeats(figures: Figura[], texts: PistaTexto[], aspect: number): Figura[] {
  const owners = figures.filter((f) => f.clase === 'icono' || f.clase === 'esfera')
  return figures.filter((figure) => {
    if (figure.clase !== 'icono' && isLetters(figure, texts, aspect)) return false
    return !owners.some((owner) => owner !== figure && figure.ancho * figure.alto < owner.ancho * owner.alto && timeShare(figure, owner) >= 0.6 && overlapOf(figure, owner, aspect) >= 0.8)
  })
}

/** Las que caben, primero las que más se ven (grandes y largas). */
export function mostSeen(figures: Figura[], most: number): Figura[] {
  return [...figures].sort((a, b) => Math.sqrt(b.ancho * b.alto) * (b.hasta - b.desde) - Math.sqrt(a.ancho * a.alto) * (a.hasta - a.desde)).slice(0, most)
}

/** ¿Cae `child` entero dentro de la caja de `card`? */
const within = (child: Found, card: Punto, aspect: number) =>
  Math.abs(child.x - card.x) * aspect + child.ancho / 2 <= card.ancho / 2 - 0.004 && Math.abs(child.y - card.y) + child.alto / 2 <= card.alto / 2 - 0.004

/**
 * Los botones y campos de dentro de una tarjeta clara: son de un gris casi igual al de la tarjeta
 * y la medida general no los distingue. Van pegados a ella y se mueven como ella.
 */
export function innerBoxes(c: Cuadros, figures: Figura[]): Figura[] {
  const out: Figura[] = []
  const cards = figures.filter((f) => f.clase === 'forma' && !f.color2 && f.alto >= 0.05 && f.ancho * f.alto >= 0.01 && f.ancho < c.aspect * 0.9 && luminance(f.color) > 240)
  for (const card of cards) {
    const strongest = Math.max(...card.puntos.map((p) => p.fuerza))
    // El momento en que se ve del todo y ya lleva puesto lo de dentro: de los claros, el último.
    const clear = card.puntos.filter((p) => p.fuerza >= strongest * 0.85 && Math.abs(Math.log(p.alto / card.alto)) < 0.12)
    const at = clear[Math.floor((clear.length - 1) * 0.75)]
    if (!at) continue
    const base = rgbOf(card.color)
    const shade = (r: number, g: number, b: number) => {
      const far = Math.hypot(r - base[0], g - base[1], b - base[2])
      return far >= 7 && far <= 48 && Math.min(r, g, b) > 205
    }
    const found = blobs(frameBytes(c, Math.round(at.en * c.fps)), c.width, c.height, c.frame, shade, 0.0006)
    found.elementos.forEach((e, i) => {
      if (!within(e, at, c.aspect) || found.llenos[i] < 0.72 || e.ancho < 0.035 || e.alto < 0.018 || e.ancho * e.alto > at.ancho * at.alto * 0.8) return
      const [dx, dy] = [e.x - at.x, e.y - at.y]
      const move = (p: Punto): Punto => ({ ...p, x: p.x + dx, y: p.y + dy, ancho: e.ancho, alto: e.alto })
      out.push({
        ...card,
        x: card.x + dx,
        y: card.y + dy,
        ancho: e.ancho,
        alto: e.alto,
        color: e.colorDominante,
        esquinas: e.esquinas,
        lleno: found.llenos[i],
        redonda: false,
        puntos: card.puntos.map(move),
      })
    })
  }
  return out
}

/** Una mancha que acompaña a una esfera es su halo: ya lo pone la pieza o la que la sustituya. */
export function withoutHalos(figures: Figura[], aspect: number): Figura[] {
  const spheres = figures.filter((f) => f.clase === 'esfera')
  return figures.filter((f) => f.clase !== 'mancha' || !spheres.some((s) => timeShare(f, s) >= 0.5 && overlapOf(s, f, aspect) >= 0.5))
}

/** Las claves de sitio, tamaño y fundido de una figura (solo las que hacen falta). */
export function movementOf(figure: Figura, options: { escala: boolean; fundido?: boolean }): { claves?: Spec[]; animar?: Record<string, [number, number][]> } {
  const points = figure.puntos
  // El contraste normal de la figura: el máximo lo disparan las letras que lleva encima.
  const strong = [...points.map((p) => p.fuerza)].sort((a, b) => a - b)[Math.floor((points.length - 1) * 0.6)]
  const full = points.map((p) => p.fuerza >= strong * 0.75)
  const [firstFull, lastFull] = [full.indexOf(true), full.lastIndexOf(true)]
  // Solo funde al entrar y al salir.
  const alpha = (p: Punto) => {
    const i = points.indexOf(p)
    if (options.fundido === false || (i >= firstFull && i <= lastFull)) return 1
    return Math.max(0.1, Math.min(1, round(p.fuerza / Math.max(1, strong), 2)))
  }
  const moves = Math.max(...points.map((p) => p.x)) - Math.min(...points.map((p) => p.x)) > 0.015 || Math.max(...points.map((p) => p.y)) - Math.min(...points.map((p) => p.y)) > 0.015
  const grows = (value: (p: Punto) => number) => Math.max(...points.map(value)) - Math.min(...points.map(value)) > Math.max(0.012, value(points[0]) * 0.1)
  const resizes = grows((p) => p.ancho) || grows((p) => p.alto)
  const fades = points.some((p) => alpha(p) < 0.8)
  const out: { claves?: Spec[]; animar?: Record<string, [number, number][]> } = {}
  if (moves || fades || (options.escala && resizes)) {
    const series = points.map((p) => ({ en: p.en, v: [p.x, p.y, options.escala ? (p.alto / Math.max(0.001, figure.alto)) * 0.2 : 0, alpha(p) * 0.08] }))
    out.claves = simplify(series, 0.01).map((k) => ({
      en: round(k.en, 2),
      x: round(Math.max(0, Math.min(1, k.v[0]))),
      y: round(Math.max(0, Math.min(1, k.v[1]))),
      ...(options.escala ? { escala: round(k.v[2] / 0.2) } : {}),
      opacidad: round(k.v[3] / 0.08, 2),
    }))
  }
  if (!options.escala && resizes) {
    const series = simplify(points.map((p) => ({ en: p.en, v: [p.ancho, p.alto] })), 0.012)
    out.animar = { ancho: series.map((k) => [round(k.en, 2), round(k.v[0])]), alto: series.map((k) => [round(k.en, 2), round(k.v[1])]) }
  }
  return out
}

/** El lado que dibuja cada pieza, en las unidades de su cuadro de 720×900. */
const ORB_SIDE = 440
const ICON_SIDE = 260
const GLYPH_SIDE = 232

/** El «tamano» con el que una pieza que se encuadra sola mide `alto` (fracción del alto del video). */
const pieceSize = (alto: number, side: number, aspect: number) => round(Math.max(0.05, Math.min(4, alto / (side * Math.min(aspect / 720, 1 / 900)))))

/** Sin la llegada ni la despedida de fábrica de las piezas: su momento ya está medido. */
export const STILL_PIECE = { entrada: 'ninguna', salida: 'ninguna' }

export function layerOf(figure: Figura, name: string, aspect: number): Spec {
  const base = { nombre: name, en: round(figure.desde, 2), hasta: round(figure.hasta, 2), x: round(Math.max(0, Math.min(1, figure.x))), y: round(Math.max(0, Math.min(1, figure.y))) }
  if (figure.clase === 'esfera') {
    const second = figure.color2 ?? '#ffffff'
    return { tipo: 'pieza', pieza: 'nv-orb', ...STILL_PIECE, ...base, tamano: pieceSize(figure.alto, ORB_SIDE, aspect), colores: [figure.color, second, figure.brillo ?? '#ffffff'], ...movementOf(figure, { escala: true, fundido: false }), curva: 'constante', desenfoqueDeClaves: false }
  }
  if (figure.clase === 'icono' && figure.app) {
    const loose = figure.lleno < 0.72
    return {
      // Ya viene con su movimiento medido: sin el salto de entrada de la pieza.
      tipo: 'pieza', pieza: 'nv-appicon', diseno: 'quieto', ...STILL_PIECE, ...base, app: figure.app.id, tamano: pieceSize(figure.alto, loose ? GLYPH_SIDE : ICON_SIDE, aspect),
      ...(loose ? { fondoDeLaPieza: false, colores: [figure.color, '#ffffff', '#111111'] } : {}), ...movementOf(figure, { escala: true, fundido: false }), curva: 'constante',
    }
  }
  const circle = figure.redonda && figure.esquinas >= 0.8 && figure.lleno <= 0.88
  return {
    tipo: 'forma', forma: circle ? 'circle' : 'rect', ...base, ancho: figure.ancho, alto: figure.alto, color: figure.color,
    ...(circle ? {} : { esquinas: Math.max(0, Math.min(1, figure.esquinas)) }),
    // Lo que no es de un color liso se acerca con un degradado entre sus dos tonos.
    ...(figure.color2 ? { relleno: 'degradado', color2: figure.color2, angulo: 90 } : {}),
    ...movementOf(figure, { escala: false }), curva: 'constante',
  }
}
