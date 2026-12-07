/**
 * Los textos del borrador: se leen con el OCR varios momentos por segundo y se enlazan, para saber
 * cuándo entra cada uno, cuándo se va, dónde está y de qué color es.
 */
import { ocrMany, type TextoLeido } from './ocr.ts'
import { colorDistance, frameDifference, inkOf, simplify, type Cuadros, type Fondo } from './rastreo.ts'
import { compact, same, worthChecking } from './textos.ts'

const round = (v: number, digits = 3) => Math.round(v * 10 ** digits) / 10 ** digits
const median = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor((values.length - 1) / 2)] ?? 0

/** Cada cuánto se lee: lo bastante a menudo para no perder un rótulo corto. */
const EVERY = 1 / 3
/** Un cuadro que apenas cambia respecto al último leído dice lo mismo. */
const STILL = 0.9
/** Si de una lectura a la siguiente cambia tanto (un barrido, un acercamiento), se leen también los cuadros de en medio. */
const FAST = 8

export interface PistaTexto {
  texto: string
  desde: number
  hasta: number
  /** El segundo en que mejor se lee. */
  en: number
  x: number
  y: number
  ancho: number
  alto: number
  color: string
  /** Cuánta tinta hay en su caja: sirve para elegir el grosor. */
  densidad: number
  veces: number
  /** Los segundos que tarda en escribirse, si aparece letra a letra. */
  escribe?: number
  /** Sus sitios y tamaños en el tiempo, si se mueve o crece (escala 1 = su «alto»). */
  recorrido?: { en: number; x: number; y: number; escala: number }[]
  /** La caja de cada lectura. */
  serie: { en: number; texto: string; x: number; y: number; ancho: number; alto: number }[]
}

export interface Lectura extends TextoLeido {
  en: number
  cuadro: number
}

export interface Rotulos {
  disponible: boolean
  nota: string
  pistas: PistaTexto[]
  /** Todo lo leído, para saber de qué marcas habla el video. */
  leido: string[]
}

const isNumber = (text: string) => /^\p{N}{1,6}[%+]?$/u.test(text.trim())

const TIME = /^\d{1,2}:\d{2}$/

/** Quita lo que el lector pone por un icono: el «&» de un enlace delante, las marcas de leído tras una hora. */
export const tidy = (text: string) => text.replace(/^[&@©®°•◦]\s+/u, '').replace(/^(\d{1,2}:\d{2})\s*[^\p{N}]{0,3}$/u, '$1')

/** La lectura ya limpia: una hora sin sus marcas de leído ocupa menos y queda más a la izquierda. */
function cleaned<T extends TextoLeido>(read: T, aspect: number): T {
  const texto = tidy(read.texto)
  if (!TIME.test(texto) || texto === read.texto.trim()) return { ...read, texto }
  const ancho = read.ancho * 0.66
  return { ...read, texto, ancho, x: read.x - (read.ancho - ancho) / 2 / aspect }
}

/** ¿La misma letra en el mismo sitio? */
function continues(last: Lectura, next: Lectura, aspect: number): boolean {
  const dx = Math.abs(next.x - last.x) * aspect
  const dy = Math.abs(next.y - last.y)
  // Dos horas parecidas son dos mensajes distintos.
  if (TIME.test(last.texto) || TIME.test(next.texto)) return last.texto === next.texto && dy < 0.05 && dx < 0.1
  // Un rótulo largo que sale disparado: dice justo lo mismo y se acaba de ver.
  if (compact(last.texto) === compact(next.texto) && compact(next.texto).length >= 8 && next.en - last.en < 0.5) return dy < 0.16 && dx < 0.35
  if (same(last.texto, next.texto)) return dy < 0.09 && dx < 0.3
  // Un contador: cifras que cambian sin moverse de su sitio.
  if (isNumber(last.texto) && isNumber(next.texto)) return dy < 0.03 && dx < 0.12
  // Un texto que se está escribiendo: mismo renglón y empieza igual.
  const [a, b] = [compact(last.texto), compact(next.texto)]
  return dy < 0.015 && Math.abs(next.alto - last.alto) < last.alto * 0.25 && a.length >= 2 && (b.startsWith(a) || a.startsWith(b))
}

/**
 * Lo que se mueve en bloque (una conversación que sube, una pantalla que se acerca): rótulos largos
 * que dicen justo lo mismo, recién vistos, y que han saltado a la vez hacia el mismo lado.
 */
function together(open: Lectura[][], lines: Lectura[]) {
  const jumps = open.flatMap((track, t) => {
    const last = track.at(-1)!
    return lines.flatMap((line, i) => {
      const alike = compact(line.texto) === compact(last.texto) && compact(line.texto).length >= 8 && line.en - last.en < 0.5
      return alike ? [{ t, i, exact: true, dx: line.x - last.x, dy: line.y - last.y, far: Math.abs(line.y - last.y) + Math.abs(line.x - last.x) }] : []
    })
  })
  return jumps.filter((a) => a.far < 0.45 && jumps.some((b) => b.t !== a.t && b.i !== a.i && Math.abs(a.dy - b.dy) < 0.09 && Math.abs(a.dx - b.dx) < 0.1))
}

/**
 * Enlaza cada lectura nueva con su rótulo abierto. Primero las que dicen exactamente lo mismo: al
 * desplazarse una lista, «Prompt» no debe pasarse al «System Prompt» que le queda más cerca.
 * Devuelve las lecturas ya colocadas.
 */
export function follow<T extends Lectura>(open: T[][], lines: T[], aspect: number): Set<number> {
  const pairs = open.flatMap((track, t) => {
    const last = track.at(-1)!
    return lines
      .map((line, i) => ({ t, i, exact: compact(line.texto) === compact(last.texto), far: Math.abs(line.y - last.y) + Math.abs(line.x - last.x) }))
      .filter((p) => continues(last, lines[p.i], aspect))
  })
  pairs.push(...together(open, lines).filter((p) => !pairs.some((q) => q.t === p.t && q.i === p.i)))
  const used = new Set<number>()
  const taken = new Set<number>()
  for (const pair of pairs.sort((a, b) => Number(b.exact) - Number(a.exact) || a.far - b.far)) {
    if (used.has(pair.t) || taken.has(pair.i)) continue
    used.add(pair.t)
    taken.add(pair.i)
    open[pair.t].push(lines[pair.i])
  }
  return taken
}

function readAll(reference: string, c: Cuadros, recorte: string | undefined): { moments: { en: number; cuadro: number; textos: TextoLeido[] }[]; nota: string; disponible: boolean } {
  const step = Math.max(1, Math.round(c.fps * EVERY))
  const indices: number[] = []
  for (let i = 0; i < c.count; i += step) {
    indices.push(i)
    const next = i + step
    if (next < c.count && frameDifference(c, i, next) > FAST) for (let between = i + 1; between < next; between++) indices.push(between)
  }
  const wanted: number[] = []
  const source = indices.map((index) => {
    const before = wanted.at(-1)
    if (before !== undefined && frameDifference(c, before, index) < STILL) return before
    wanted.push(index)
    return index
  })
  const times = wanted.map((i) => round(i / c.fps))
  const reads: ReturnType<typeof ocrMany> = []
  // Por tandas: una orden de PowerShell con cientos de rutas no cabe en la línea de órdenes.
  for (let start = 0; start < times.length; start += 40) reads.push(...ocrMany(reference, times.slice(start, start + 40), recorte))
  const bySource = new Map(wanted.map((index, i) => [index, reads[i]]))
  const disponible = reads.some((r) => r.disponible)
  return {
    moments: indices.map((index, i) => ({ en: round(index / c.fps), cuadro: index, textos: bySource.get(source[i])?.textos ?? [] })),
    disponible,
    nota: disponible ? '' : reads.find((r) => r.nota)?.nota ?? 'El OCR de Windows no está disponible.',
  }
}

/** Pega un extremo al cambio de fondo cercano: los rótulos suelen entrar y salir con la escena. */
function snap(at: number, edges: number[]): number {
  const near = edges.find((edge) => Math.abs(edge - at) <= 0.3)
  return near ?? at
}

/**
 * El rótulo entero entre sus lecturas: de las casi más largas, la que más se repite. Una sola mal
 * leída con una letra de más («YOLI» por «You») no puede mandar sobre muchas iguales.
 */
export function wholeText(read: string[]): string {
  const longest = Math.max(...read.map((text) => text.length))
  const near = read.filter((text) => text.length >= longest - Math.max(1, Math.floor(longest * 0.06)))
  const times = (text: string) => near.filter((other) => other === text).length
  return near.reduce((best, text) => (times(text) > times(best) || (times(text) === times(best) && text.length > best.length) ? text : best))
}

/**
 * Dónde estaba el rótulo en cada lectura, contando las del rótulo a medio escribir (o a medio entrar):
 * empiezan donde empieza entero, y su altura dice por dónde iba.
 */
export function whereWas<T extends { texto: string; x: number; ancho: number }>(readings: T[], best: T, typed: boolean, aspect: number): T[] {
  const entire = compact(best.texto)
  return readings.flatMap((r) => {
    const text = compact(r.texto)
    if (text === entire) return [r]
    const partial = text.length >= 4 && text.length < entire.length && entire.startsWith(text.slice(0, Math.max(4, text.length - 1)))
    return typed || partial ? [{ ...r, x: r.x - r.ancho / (2 * aspect) + best.ancho / (2 * aspect) }] : []
  })
}

function trackOf(readings: Lectura[], c: Cuadros, edges: number[], total: number, step: number, looked: number[]): PistaTexto {
  const counter = readings.every((r) => isNumber(r.texto))
  const complete = wholeText(readings.map((r) => compact(r.texto)))
  const longest = complete.length
  // De un contador vale la cifra en la que se queda.
  const full = counter ? readings.slice(-1) : readings.filter((r) => compact(r.texto) === complete)
  const typical = median(full.map((r) => r.alto))
  // De las lecturas de tamaño corriente, la que más contrasta: a medio fundido el color sale lavado.
  const usual = full.filter((r) => Math.abs(r.alto - typical) <= typical * 0.12)
  const contrast = (r: Lectura) => {
    const seen = inkOf(c, r.cuadro, r)
    return colorDistance(seen.color, seen.detras)
  }
  const strongest = Math.max(0, ...usual.map(contrast))
  const clear = usual.length ? usual.filter((r) => contrast(r) >= strongest * 0.9) : full
  // Mejor un momento en que está parado: a medio movimiento sale borroso y se mide mal su letra.
  const resting = clear.filter((r) => {
    const i = readings.indexOf(r)
    return [readings[i - 1], readings[i + 1]].some((o) => o && Math.abs(o.y - r.y) < 0.012 && Math.abs(o.x - r.x) < 0.012)
  })
  const best = [...(resting.length ? resting : clear)].sort((a, b) => Math.abs(a.alto - typical) - Math.abs(b.alto - typical))[0]
  const stable = counter ? readings : readings.filter((r) => compact(r.texto) === compact(best.texto))
  const ink = inkOf(c, best.cuadro, best)
  const desde = Math.max(0, snap(round(readings[0].en - step / 2, 2), edges))
  // En un movimiento rápido se leen todos los cuadros: si en el siguiente ya no está, se acabó ahí.
  const last = readings.at(-1)!.en
  const after = looked.find((en) => en > last + 0.001)
  const hasta = Math.min(total, snap(round(after !== undefined && after - last < step * 0.75 ? after : last + step, 2), edges))
  // Si al principio se lee solo el comienzo y va creciendo, se está escribiendo.
  const first = compact(readings[0].texto)
  const whole = readings.find((r) => compact(r.texto).length >= longest * 0.9)!
  const typed = longest >= 6 && first.length <= longest * 0.6 && compact(best.texto).startsWith(first.slice(0, Math.max(2, first.length - 1))) && whole.en - readings[0].en >= 0.3
  const placed = counter ? readings : whereWas(readings, best, typed, c.aspect)
  const [x, y] = [median(stable.map((r) => r.x)), median(stable.map((r) => r.y))]
  const xs = placed.map((r) => r.x)
  const ys = placed.map((r) => r.y)
  const hs = stable.map((r) => r.alto)
  const grows = Math.max(...hs) > Math.min(...hs) * 1.35
  const moves = placed.length >= 2 && (grows || Math.max(...ys) - Math.min(...ys) > 0.018 || (Math.max(...xs) - Math.min(...xs)) * c.aspect > 0.03)
  // El ancho se mide mejor que el alto cuando se lee el rótulo entero.
  const scale = (r: Lectura) => (grows ? (compact(r.texto) === compact(best.texto) && !counter ? r.ancho / best.ancho : r.alto / best.alto) : 1)
  return {
    texto: best.texto,
    desde: round(desde, 2),
    hasta: round(Math.max(desde + 0.25, hasta), 2),
    en: best.en,
    x: round(moves ? best.x : x),
    y: round(moves ? best.y : y),
    ancho: round(grows ? best.ancho : median(stable.map((r) => r.ancho))),
    alto: round(grows ? best.alto : median(stable.map((r) => r.alto))),
    color: ink.color,
    densidad: ink.densidad,
    veces: readings.length,
    ...(typed ? { escribe: round(whole.en - desde, 2) } : {}),
    ...(moves ? { recorrido: simplify(placed.map((r) => ({ en: r.en, v: [r.x, r.y, scale(r) * 0.1] })), 0.008).map((k) => ({ en: k.en, x: round(k.v[0]), y: round(k.v[1]), escala: round(k.v[2] * 10, 2) })) } : {}),
    serie: readings.map((r) => ({ en: r.en, texto: r.texto, x: r.x, y: r.y, ancho: r.ancho, alto: r.alto })),
  }
}

/** ¿Dos pistas que son el mismo rótulo leído dos veces? */
export function doubled(a: PistaTexto, b: PistaTexto, aspect: number): boolean {
  // Si se leyeron en los mismos momentos, manda dónde estaba cada una entonces: lo que se mueve
  // en bloque pasa por sitios donde antes estaba el renglón de al lado.
  const both = a.serie.flatMap((r) => b.serie.filter((o) => o.en === r.en).map((o) => Math.abs(r.y - o.y) < Math.min(r.alto, o.alto) * 0.6 && Math.abs(r.x - o.x) * aspect < Math.min(r.ancho, o.ancho) * 0.5))
  if (both.length) return both.filter(Boolean).length >= both.length * 0.5
  const shared = Math.min(a.hasta, b.hasta) - Math.max(a.desde, b.desde)
  if (shared < Math.min(a.hasta - a.desde, b.hasta - b.desde) * 0.5) return false
  return Math.abs(a.y - b.y) < Math.min(a.alto, b.alto) * 0.6 && Math.abs(a.x - b.x) * aspect < Math.min(a.ancho, b.ancho) * 0.5
}

/** La letra diminuta de un panel cuenta en un borrador si se leyó limpia varias veces. */
const smallPrint = (t: PistaTexto) =>
  // La hora de un mensaje, si se leyó igual varias veces.
  (t.veces >= 3 && t.alto >= 0.009 && TIME.test(t.texto)) ||
  /^[\p{L}\p{N}\s.,:;'"¿?¡!$€%+()/-]+$/u.test(t.texto) &&
  ((t.veces >= 3 && t.alto >= 0.007 && /\p{L}{4}/u.test(t.texto)) ||
    // Una etiqueta corta en mayúsculas («LLM») o una línea larga vista dos veces.
    (t.veces >= 3 && t.alto >= 0.011 && /^\p{Lu}{3,5}$/u.test(t.texto)) ||
    (t.veces >= 2 && t.alto >= 0.011 && t.texto.length >= 12 && /\p{L}{4}/u.test(t.texto)))

/** Una frase entera y limpia vista una sola vez: un globo que sale justo antes del corte. */
const brief = (t: PistaTexto) => t.alto >= 0.018 && t.texto.length >= 14 && worthChecking(t) && /^[\p{L}\p{N}\s.,:;'"¿?¡!$€%+()/-]+$/u.test(t.texto)

export function textTracks(reference: string, c: Cuadros, fondos: Fondo[], total: number, recorte?: string): Rotulos {
  const { moments, disponible, nota } = readAll(reference, c, recorte)
  const step = Math.max(1, Math.round(c.fps * EVERY)) / c.fps
  let open: Lectura[][] = []
  const done: Lectura[][] = []
  for (const moment of moments) {
    const lines = moment.textos.filter((t) => t.alto >= 0.007 && /[\p{L}\p{N}]{2}/u.test(t.texto)).map((t): Lectura => ({ ...cleaned(t, c.aspect), en: moment.en, cuadro: moment.cuadro }))
    const taken = follow(open, lines, c.aspect)
    lines.forEach((line, i) => {
      if (!taken.has(i)) open.push([line])
    })
    // Se perdona un par de lecturas sin verlo.
    done.push(...open.filter((t) => moment.en - t.at(-1)!.en > step * 2.5))
    open = open.filter((t) => moment.en - t.at(-1)!.en <= step * 2.5)
  }
  done.push(...open)
  const edges = [...new Set(fondos.flatMap((f) => [f.desde, f.hasta]))]
  const made = done
    .map((readings) => trackOf(readings, c, edges, total, step, moments.map((m) => m.en)))
    // Una cifra grande («31») es corta, pero se ve de sobra.
    .filter((t) => (worthChecking(t) && (t.veces >= 2 || t.alto >= 0.035)) || smallPrint(t) || brief(t) || (t.alto >= 0.05 && t.veces >= 2 && isNumber(t.texto)))
    // Un rótulo sin contraste es un reflejo o un dibujo mal leído.
    .filter((t) => colorDistance(t.color, inkOf(c, Math.round(t.en * c.fps), t).detras) > 35)
    .sort((a, b) => b.veces * compact(b.texto).length - a.veces * compact(a.texto).length)
  const kept: PistaTexto[] = []
  for (const track of made) if (!kept.some((other) => doubled(other, track, c.aspect))) kept.push(track)
  return { disponible, nota, pistas: kept.sort((a, b) => a.desde - b.desde || a.y - b.y), leido: [...new Set(moments.flatMap((m) => m.textos.map((t) => t.texto)))] }
}
