/**
 * Estudiar un video de referencia ENTERO en una llamada: escenas (por cortes y cambios grandes) y por
 * cada una el fondo, los elementos con su caja y color, cómo se mueve el principal y los textos
 * (con el OCR de Windows, si está). Cada dato va en una línea corta para que quepa todo el video.
 */
import { UsageError } from './core.ts'
import { filmedScreen, NOTA_PANTALLA, type ZonaQueCambia } from './pantalla.ts'
import { measure, type Found } from './measure.ts'
import { readScenes, type TextosEscena } from './textos.ts'
import { follow } from './track.ts'
import * as video from './video.ts'

const round = (v: number, digits = 3) => Math.round(v * 10 ** digits) / 10 ** digits
const MAX_SCENES = 24

export interface SceneRange {
  n: number
  desde: number
  hasta: number
}

/** Cada elemento, movimiento y texto es una línea corta (la leyenda va en `nota`). */
export interface StudyScene extends SceneRange {
  fondo: string
  elementos: string[]
  movimiento?: string
  textos?: string[]
}

export interface Study {
  archivo: string
  duracion: number
  ancho: number
  alto: number
  fotogramasPorSegundo: number
  escenas: StudyScene[]
  golpesDeSonido: number[]
  cuadros: { imagenes: string[]; segundos: number[] }
  ocr: { disponible: boolean; nota: string }
  nota: string
  recortado?: boolean
  /** Si el video graba una pantalla: la zona que cambia y sus cortes (las escenas van por ellos). */
  pantallaGrabada?: { zona: Omit<ZonaQueCambia, 'dentro' | 'fuera'>; recorte: string; cortesDentro: number[]; nota: string }
}

type Span = { desde: number; hasta: number }

/** Una escena de más de esto se parte por su cambio más fuerte (o por la mitad): se recrea mejor. */
const MAX_SCENE_SECONDS = 4.5
/** Una escena más corta no se recrea: se pega a la de al lado. */
const MIN_SCENE_SECONDS = 0.4

/** Los puntos de cambio muy seguidos son el mismo cambio (un fundido ocupa varios cuadros). */
function mergePoints(points: video.ChangePoint[], gap: number): video.ChangePoint[] {
  const out: video.ChangePoint[] = []
  for (const point of [...points].sort((a, b) => a.at - b.at)) {
    const last = out.at(-1)
    if (last && point.at - last.at < gap) {
      if (point.fuerza > last.fuerza) out[out.length - 1] = point
    } else out.push(point)
  }
  return out
}

function spansFrom(edges: number[]): Span[] {
  return edges.slice(1).map((hasta, i) => ({ desde: edges[i], hasta })).filter((span) => span.hasta - span.desde > 0.02)
}

/** Las escenas cortas se pegan a la vecina más corta para no dejar trozos que no se recrean. */
function mergeShort(spans: Span[]): Span[] {
  const out = spans.map((span) => ({ ...span }))
  for (let i = 0; i < out.length && out.length > 1; i++) {
    if (out[i].hasta - out[i].desde >= MIN_SCENE_SECONDS) continue
    const before = i > 0 ? out[i].hasta - out[i].desde + (out[i].desde - out[i - 1].desde) : Infinity
    const after = i + 1 < out.length ? out[i].hasta - out[i].desde + (out[i + 1].hasta - out[i].hasta) : Infinity
    if (after <= before && i + 1 < out.length) {
      out[i + 1].desde = out[i].desde
      out.splice(i, 1)
    } else if (i > 0) {
      out[i - 1].hasta = out[i].hasta
      out.splice(i, 1)
    }
    i--
  }
  return out
}

/** El punto donde más cambia la imagen dentro de una escena, sin pegarse a sus bordes. */
function strongestInside(span: Span, signal: video.ChangePoint[]): number | undefined {
  const margin = Math.max(MIN_SCENE_SECONDS, Math.min(0.9, (span.hasta - span.desde) * 0.15))
  const from = span.desde + margin
  const to = span.hasta - margin
  if (to <= from) return undefined
  let best: video.ChangePoint | undefined
  for (const point of signal) {
    if (point.at < from || point.at > to) continue
    if (!best || point.fuerza > best.fuerza) best = point
  }
  return best?.at
}

/** Parte las escenas largas por su mayor cambio: así no queda ninguna de más de 4,5 s. */
function splitLong(spans: Span[], signal: video.ChangePoint[]): Span[] {
  const out = spans.map((span) => ({ ...span }))
  let guard = 0
  for (;;) {
    let index = -1
    for (let i = 0; i < out.length; i++) if (out[i].hasta - out[i].desde > MAX_SCENE_SECONDS && (index < 0 || out[i].hasta - out[i].desde > out[index].hasta - out[index].desde)) index = i
    if (index < 0 || guard++ > 400) return out
    const span = out[index]
    const at = strongestInside(span, signal) ?? (span.desde + span.hasta) / 2
    out.splice(index, 1, { desde: span.desde, hasta: round(at, 3) }, { desde: round(at, 3), hasta: span.hasta })
  }
}

/**
 * Las escenas del video: cortes duros y también cambios suaves (fundidos, barridos, contenido que
 * cambia sobre el mismo fondo). Las que pasan de 4,5 s se parten por su mayor cambio y las
 * demasiado cortas se pegan a la vecina. Si hay más que `max`, se juntan las más pequeñas.
 */
export function sceneRanges(reference: string, recorte?: string, max = MAX_SCENES): SceneRange[] {
  const info = video.videoInfo(reference)
  const duration = info.segundos
  // En una pantalla grabada solo cambia una zona: las escenas se buscan dentro de ella.
  const where = recorte ?? filmedScreen(reference)?.recorte
  const signal = video.changeSignal(reference, where)
  const hard = video.cuts(reference, where, 0.1)
  const peaks = video.changePeaks(signal)
  const points = mergePoints(
    [
      ...hard.filter((t) => t > 0.15 && t < duration - 0.15).map((at) => ({ at, fuerza: 255 })),
      ...peaks.filter((p) => p.at > 0.15 && p.at < duration - 0.15),
    ],
    0.55,
  )
  let spans = mergeShort(spansFrom([0, ...points.map((p) => p.at), duration]))
  if (!spans.length) return [{ n: 1, desde: 0, hasta: round(duration, 2) }]
  spans = mergeShort(splitLong(spans, signal))
  while (spans.length > max) {
    let shortest = 0
    for (let i = 1; i < spans.length; i++) if (spans[i].hasta - spans[i].desde < spans[shortest].hasta - spans[shortest].desde) shortest = i
    const other = shortest === 0 ? 1 : shortest - 1
    const from = Math.min(spans[shortest].desde, spans[other].desde)
    const to = Math.max(spans[shortest].hasta, spans[other].hasta)
    spans.splice(Math.min(shortest, other), 2, { desde: from, hasta: to })
  }
  return spans.map((s, i) => ({ n: i + 1, desde: round(s.desde, 2), hasta: round(s.hasta, 2) }))
}

/** Lo medido de una escena, antes de escribirlo en líneas. */
interface Measured extends SceneRange {
  fondo: string
  elementos: Found[]
  movimiento?: Tracked & { capa: number }
  textos: TextosEscena
}

type Tracked = ReturnType<typeof follow>

const rounded = (e: Found): string => ((e.tipo === 'tarjeta' || e.tipo === 'forma') && e.esquinas >= 0.05 ? ` esquinas ${round(e.esquinas, 2)}` : '')

const elementLine = (e: Found): string =>
  `${e.n} ${e.tipo} x${round(e.x)} y${round(e.y)} ${round(e.ancho)}×${round(e.alto)} ${e.colorDominante}${rounded(e)}${e.suave ? ' suave' : ''}${e.dentroDe !== undefined ? ` en ${e.dentroDe}` : ''}`

/** `most` claves repartidas, con la primera y la última. */
function spread<T>(keys: T[], most: number): T[] {
  if (keys.length <= most) return keys
  return Array.from({ length: most }, (_, i) => keys[Math.round((i * (keys.length - 1)) / (most - 1))])
}

function movementLine(moved: NonNullable<Measured['movimiento']>, most: number): string {
  const keys = spread(moved.claves, most).map((k) => `${round(k.en, 2)} ${round(k.x)} ${round(k.y)} ${round(k.escala, 2)} ${round(k.opacidad, 2)}`)
  const lost = moved.perdidoEn !== undefined ? ` (se pierde en ${round(moved.perdidoEn, 2)})` : ''
  return `elemento ${moved.capa}${lost}: ${keys.join('; ')}`
}

/** Un elemento que no sea el fondo entero, un resplandor ni un texto suelto: es el que suele moverse. */
function movingCandidate(found: Found[]): Found | undefined {
  return found.find((e) => !e.suave && e.tipo !== 'texto' && e.tipo !== 'linea' && e.ancho * e.alto >= 0.006 && e.ancho * e.alto <= 0.75)
}

function movementOf(reference: string, scene: SceneRange, element: Found): Measured['movimiento'] {
  const until = Math.min(scene.hasta, scene.desde + 10)
  try {
    return { capa: element.n, ...follow(reference, { desde: scene.desde, hasta: until, recuadro: { x: element.x, y: element.y, ancho: element.ancho, alto: element.alto } }) }
  } catch {
    // Un recuadro liso o un cambio de plano no se pueden seguir; el estudio vale igual sin su movimiento.
    return undefined
  }
}

function midOf(scene: SceneRange): number {
  return Math.min(scene.hasta - 0.02, scene.desde + Math.max(0.04, (scene.hasta - scene.desde) / 2))
}

const NO_TEXTS: TextosEscena = { disponible: false, nota: 'No se pidieron los textos.', momentos: [], lineas: [] }

function measureScenes(reference: string, scenes: SceneRange[], options: { recorte?: string; maxElementos: number; seguir: boolean; ocr: boolean }): Measured[] {
  // Un solo arranque del OCR de Windows para todas las escenas: antes tardaba una eternidad.
  const texts = options.ocr ? readScenes(reference, scenes, options.recorte) : scenes.map(() => NO_TEXTS)
  return scenes.map((scene, i) => {
    const measured = measure(reference, { en: midOf(scene), recorte: options.recorte, maximo: Math.max(options.maxElementos, 8), sinHoja: true })
    const candidate = movingCandidate(measured.elementos)
    const movimiento = options.seguir && candidate && scene.hasta - scene.desde >= 0.6 ? movementOf(reference, scene, candidate) : undefined
    return { ...scene, fondo: measured.fondo, elementos: measured.elementos.slice(0, options.maxElementos), ...(movimiento ? { movimiento } : {}), textos: texts[i] }
  })
}

interface Budget {
  elementos: number
  claves: number
  textos: number
}

function written(scene: Measured, budget: Budget): StudyScene {
  const texts = scene.textos.lineas.slice(0, budget.textos).map((t) => `${t.en} «${t.texto}» x${round(t.x, 2)} y${round(t.y, 2)} ${round(t.ancho, 2)}×${round(t.alto)}`)
  return {
    n: scene.n,
    desde: scene.desde,
    hasta: scene.hasta,
    fondo: scene.fondo,
    elementos: scene.elementos.slice(0, budget.elementos).map(elementLine),
    ...(scene.movimiento && budget.claves ? { movimiento: movementLine(scene.movimiento, budget.claves) } : {}),
    ...(texts.length ? { textos: texts } : {}),
  }
}

/** Lo que cabe en una respuesta sin llenar el contexto: unos 8.000 «tokens». */
export const STUDY_LIMIT = 24_000

/** De más detalle a menos. Los textos son lo último que se toca y nunca desaparecen. */
const BUDGETS: Budget[] = [
  { elementos: 16, claves: 12, textos: 20 },
  { elementos: 8, claves: 6, textos: 16 },
  { elementos: 5, claves: 4, textos: 12 },
  { elementos: 3, claves: 0, textos: 8 },
]

const LEGEND =
  'Elementos: «n tipo x y ancho×alto color» (x, y: centro de 0 a 1; ancho y alto: fracción del ALTO, como en una capa; «esquinas»: cópialo tal cual en la forma, 0 recto y 1 píldora; «suave»: sin filo, un resplandor (forma con desenfoque grande); «en N»: dentro del elemento N). Movimiento: «segundo x y escala opacidad» por clave. Textos: «segundo «texto» x y ancho×alto»: tienen que salir TODOS en tu proyecto (primecut_revisar con «referencia» lo comprueba).'

/** Varios cuadros por escena (principio, medio y final) para ver cómo empieza y cómo acaba. */
function framesOfScene(scene: SceneRange): number[] {
  const length = scene.hasta - scene.desde
  const middle = scene.desde + length / 2
  if (length < 0.6) return [round(middle, 2)]
  const margin = Math.min(0.15, length * 0.12)
  if (length < 1.2) return [round(scene.desde + margin, 2), round(scene.hasta - margin, 2)]
  return [round(scene.desde + margin, 2), round(middle, 2), round(scene.hasta - margin, 2)]
}

export interface StudyOptions {
  recorte?: string
  escena?: number
  maxElementos?: number
  seguir?: boolean
  ocr?: boolean
}

/** El estudio completo, en una llamada. Con `escena`, solo esa escena con cuadros más grandes. */
export function study(reference: string, options: StudyOptions = {}): Study {
  const info = video.videoInfo(reference)
  const ranges = sceneRanges(reference, options.recorte)
  const wanted = options.escena === undefined ? undefined : ranges.find((s) => s.n === options.escena)
  if (options.escena !== undefined && !wanted) throw new UsageError(`No existe la escena ${options.escena}: hay ${ranges.length}.`)
  const scenes = wanted ? [wanted] : ranges
  const sheet = video.sheet(reference, { times: scenes.flatMap(framesOfScene), crop: options.recorte, width: wanted ? 300 : 260, columns: wanted ? 3 : 6 })
  const maxElementos = wanted ? 20 : Math.max(2, Math.min(16, Math.round(options.maxElementos ?? 10)))
  const made = measureScenes(reference, scenes, { recorte: options.recorte, maxElementos, seguir: wanted !== undefined || options.seguir !== false, ocr: options.ocr !== false })
  const available = made.some((m) => m.textos.disponible)
  const result: Study = {
    archivo: info.archivo,
    duracion: info.segundos,
    ancho: info.ancho,
    alto: info.alto,
    fotogramasPorSegundo: info.fotogramasPorSegundo,
    escenas: [],
    golpesDeSonido: info.audio ? video.hits(reference) : [],
    cuadros: { imagenes: sheet.imagenes, segundos: sheet.segundos },
    ocr: { disponible: available, nota: available ? '' : made.find((m) => m.textos.nota)?.textos.nota || 'El OCR de Windows no está disponible: no se pudieron leer los textos.' },
    nota: wanted ? `Detalle de una escena. ${LEGEND}` : `Está el video ENTERO con su detalle: no lo pidas escena por escena («escena: N» solo para ver más grande una duda). ${LEGEND}`,
  }
  const screen = options.recorte ? undefined : filmedScreen(reference)
  if (screen) result.pantallaGrabada = { zona: { x: screen.zona.x, y: screen.zona.y, ancho: screen.zona.ancho, alto: screen.zona.alto }, recorte: screen.recorte, cortesDentro: screen.cortes, nota: NOTA_PANTALLA }
  const budgets = wanted ? [{ elementos: 20, claves: 24, textos: 30 }] : BUDGETS
  for (let i = 0; i < budgets.length; i++) {
    result.escenas = made.map((scene) => written(scene, budgets[i]))
    if (i) {
      result.recortado = true
      result.nota = `Recortado por tamaño (menos elementos y claves; los textos siguen): pide «escena: N» si falta algo. ${LEGEND}`
    }
    if (JSON.stringify(result).length <= STUDY_LIMIT) break
  }
  return result
}
