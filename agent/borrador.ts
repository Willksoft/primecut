/**
 * El primer borrador de una recreación, armado por la aplicación con lo medido en el video: fondos,
 * figuras con su movimiento, esferas, iconos, campos de puntos, textos con su momento y el sonido.
 * Todo queda en capas editables (nada de recortes del video); los textos se ajustan después
 * dibujando el proyecto y leyéndolo con el mismo OCR. La IA solo tiene que afinar.
 */
import { existsSync, rmSync } from 'node:fs'
import { basename, dirname, extname, join, resolve } from 'node:path'
import { reachBack } from './borrador-esferas.ts'
import { fluidSpans, meshLayer, paintedByMesh } from './borrador-degradado.ts'
import { asIcon, brandIcons, brandsIn, figureOf, innerBoxes, joinSpheres, layerOf, mostSeen, STILL_PIECE, withoutHalos, withoutRepeats, type Figura } from './borrador-figuras.ts'
import { latticeTrack } from './borrador-puntos.ts'
import { textTracks, type PistaTexto } from './borrador-textos.ts'
import * as core from './core.ts'
import type { Spec } from './layers-common.ts'
import { applyLayers } from './layers.ts'
import { ocrImages, type TextoLeido } from './ocr.ts'
import { filmedScreen, NOTA_PANTALLA, type PantallaGrabada, type ZonaQueCambia } from './pantalla.ts'
import { decorPieces, stillFrame, textHole, type Trozo } from './borrador-pantalla.ts'
import { backgrounds, boxBehind, dotSpans, endAt, followShapes, inkOf, readFrames, readImage, samples, sharpenCuts, simplify, strokeOf, type Cuadros, type Fondo, type Puntos } from './rastreo.ts'
import { frames } from './render.ts'
import { compact, textScore } from './textos.ts'
import { extractAudio, videoInfo } from './video.ts'

const round = (v: number, digits = 3) => Math.round(v * 10 ** digits) / 10 ** digits
const clamp = (v: number, from: number, to: number) => Math.max(from, Math.min(to, v))

const MOST_SHAPES = 90
const MOST_TEXTS = 80
const MOST_LANES = 64

export interface DraftOptions {
  recorte?: string
  sobrescribir?: boolean
  sonido?: boolean
  ajustar?: boolean
  formato?: string
}

/** El formato de proyecto que más se parece a la forma del video. */
export function formatFor(aspect: number): string {
  return Object.entries(core.SIZES).sort((a, b) => Math.abs(Math.log(a[1][0] / a[1][1] / aspect)) - Math.abs(Math.log(b[1][0] / b[1][1] / aspect)))[0][0]
}

interface Placed {
  spec: Spec
  from: number
  to: number
  box: { x: number; y: number; ancho: number; alto: number }
}

/**
 * La pista de cada capa: por encima de las anteriores con las que coincide en el tiempo y en el
 * sitio, y aprovechando las pistas libres para que no se agoten.
 */
export function lanes(list: Placed[], aspect: number): Spec[] {
  const done: (Placed & { lane: number })[] = []
  const out: Spec[] = []
  for (const item of list) {
    const together = done.filter((other) => other.from < item.to - 0.001 && item.from < other.to - 0.001)
    const under = together.filter(
      (other) => Math.abs(other.box.x - item.box.x) * aspect < (other.box.ancho + item.box.ancho) / 2 + 0.03 && Math.abs(other.box.y - item.box.y) < (other.box.alto + item.box.alto) / 2 + 0.03,
    )
    const used = new Set(together.map((other) => other.lane))
    let lane = Math.max(0, ...under.map((other) => other.lane)) + 1
    while (used.has(lane)) lane++
    // Si no caben, es que sobran trozos: se deja fuera.
    if (lane > MOST_LANES) continue
    done.push({ ...item, lane })
    out.push({ ...item.spec, pista: lane })
  }
  return out
}

const wholeBox = (aspect: number) => ({ x: 0.5, y: 0.5, ancho: aspect, alto: 1 })

function backgroundLayer(f: Fondo, n: number, aspect: number): Placed {
  return {
    spec: {
      tipo: 'forma', forma: 'rect', nombre: `Fondo ${n}`, en: f.desde, hasta: f.hasta, x: 0.5, y: 0.5, ancho: round(aspect * 1.01), alto: 1.01, esquinas: 0, color: f.color,
      ...(f.color2 ? { relleno: 'degradado', color2: f.color2, angulo: f.angulo ?? 90 } : {}),
    },
    from: f.desde, to: f.hasta, box: wholeBox(aspect),
  }
}

/** El fondo de dentro de una pantalla grabada en un tramo: una forma justo en su zona. */
function screenLayer(f: Fondo, n: number, z: ZonaQueCambia, aspect: number): Placed {
  const box = { x: round(z.x + z.ancho / 2), y: round(z.y + z.alto / 2), ancho: round(z.ancho * aspect), alto: round(z.alto) }
  return {
    spec: {
      tipo: 'forma', forma: 'rect', nombre: `Pantalla ${n}`, en: f.desde, hasta: f.hasta, ...box, esquinas: 0, color: f.color,
      ...(f.color2 ? { relleno: 'degradado', color2: f.color2, angulo: f.angulo ?? 90 } : {}),
    },
    from: f.desde, to: f.hasta, box,
  }
}

/** Un trozo del decorado de una pantalla grabada, quieto todo el video. */
function pieceLayer(p: Trozo, name: string, aspect: number, total: number): Placed {
  // Un poco más grande: entre trozos vecinos no asoma el fondo por el borde suavizado.
  const box = { x: round((p.x0 + p.x1) / 2), y: round((p.y0 + p.y1) / 2), ancho: round((p.x1 - p.x0) * aspect + 0.004), alto: round(p.y1 - p.y0 + 0.004) }
  return {
    spec: { tipo: 'forma', forma: 'rect', nombre: name, en: 0, hasta: total, ...box, esquinas: 0, color: p.color, ...(p.color2 ? { relleno: 'degradado', color2: p.color2, angulo: 90 } : {}) },
    from: 0, to: total, box,
  }
}

/** Los fondos de dentro de la pantalla, medidos en su recorte y afinados al cuadro. */
function screenBackgrounds(source: string, p: PantallaGrabada, total: number): { fondos: Fondo[]; movidos: { antes: number; ahora: number }[] } {
  const inside = readFrames(source, { recorte: p.recorte })
  const fondos = backgrounds(samples(inside), inside, total)
  return { fondos, movidos: sharpenCuts(source, fondos, p.recorte) }
}

/**
 * En una pantalla grabada solo valen las figuras enteras dentro de la zona: ni manchas (salen del
 * ruido de la cámara) ni lo que cruza su borde ni lo de fuera, que es la luz de la pantalla sobre el
 * decorado (el decorado se mide aparte, quieto).
 */
export function fitsScreen(f: Pick<Figura, 'clase' | 'x' | 'y' | 'ancho' | 'alto'>, z: Pick<ZonaQueCambia, 'x' | 'y' | 'ancho' | 'alto'>, aspect: number): boolean {
  if (f.clase === 'mancha') return false
  const half = f.ancho / aspect / 2
  const m = 0.02
  return f.x - half >= z.x - m && f.x + half <= z.x + z.ancho + m && f.y - f.alto / 2 >= z.y - m && f.y + f.alto / 2 <= z.y + z.alto + m
}

/**
 * ¿Se lee como palabra? Fuera de una pantalla grabada el OCR saca «Aeaaa» de los iconos del dock o
 * de las teclas: con menos de tres letras distintas no es un rótulo.
 */
export const wordLike = (text: string) => new Set(text.toLowerCase().replace(/[^\p{L}]/gu, '')).size >= 3

/** ¿Cae el centro del rótulo dentro de la zona de la pantalla? */
const inZone = (t: { x: number; y: number }, z: ZonaQueCambia) => t.x >= z.x && t.x <= z.x + z.ancho && t.y >= z.y && t.y <= z.y + z.alto

/** El campo de puntos, que se enciende y se apaga como la luz medida en el video. */
function dotLayer(video: Cuadros, d: Puntos, name: string, total: number): Spec {
  const until = Math.min(total, d.hasta)
  const brightest = Math.max(30, ...d.luz.map((l) => l.luz))
  const keys = simplify(d.luz.filter((l) => l.en >= d.desde && l.en < until).map((l) => ({ en: l.en, v: [clamp(0.25 + (0.75 * l.luz) / (brightest * 0.6), 0.25, 1)] })), 0.1)
  const base = { tipo: 'pieza', pieza: 'nv-dotfield', ...STILL_PIECE, nombre: name, en: d.desde, hasta: until }
  // Si los puntos forman una rejilla, van donde se midieron; su luz ya la lleva la propia malla.
  const grid = latticeTrack(video, d.desde, until, d.luz)
  // Sin desenfoque de movimiento: en el video los puntos se ven nítidos.
  if (grid) return { ...base, diseno: 'malla', estela: 0, segundoTexto: grid }
  return {
    ...base, segundoTexto: d.nube ? '0.8|0' : '0.04|0',
    ...(keys.length > 1 ? { claves: keys.map((k) => ({ en: k.en, opacidad: round(k.v[0], 2) })), curva: 'constante' } : {}),
  }
}

const weightFor = (density: number) => (density > 0.36 ? 800 : density > 0.24 ? 600 : 400)
const WEIGHTS = [300, 400, 500, 600, 700, 800]

/**
 * El grosor que corresponde cuando el trazo dibujado es más fino o más grueso que el del video:
 * cada paso de peso engorda el trazo alrededor de un 15 %.
 */
export function weightAfter(weight: number, wanted: number, got: number): number {
  if (wanted <= 0 || got <= 0) return weight
  const steps = clamp(Math.round(Math.log(wanted / got) / Math.log(1.15)), -3, 3)
  const at = WEIGHTS.reduce((best, w, i) => (Math.abs(w - weight) < Math.abs(WEIGHTS[best] - weight) ? i : best), 0)
  return WEIGHTS[Math.max(0, Math.min(WEIGHTS.length - 1, at + steps))]
}

/** ¿Es un enlace (o la línea en que sigue)? Se ve subrayado y en letra corriente. */
const isLink = (text: string) => /^(https?:\/\/|www\.)|\p{L}\/[\p{L}\p{N}]{8,}/u.test(text)

export function textLayer(t: PistaTexto, name: string, edges: number[]): Spec {
  // Si no entra con la escena ni se escribe, entra fundiendo: es lo que hacen casi todos.
  const fades = !t.escribe && !edges.some((edge) => Math.abs(edge - t.desde) < 0.05) && t.hasta - t.desde > 0.5
  const path = t.recorrido?.filter((k) => k.en > t.desde && k.en < t.hasta) ?? []
  const keys: Spec[] = path.map((k) => ({ en: k.en, x: clamp(k.x, 0, 1), y: clamp(k.y, 0, 1), escala: k.escala, opacidad: 1 }))
  if (fades) {
    // Corto: en la primera lectura (unos 0,17 s después) el rótulo ya se ve entero.
    const until = round(t.desde + 0.16, 2)
    const first = keys[0] ?? { x: t.x, y: t.y, escala: 1 }
    const at = { x: first.x, y: first.y, escala: first.escala }
    keys.splice(0, 0, { en: t.desde, ...at, opacidad: 0.15 })
    if (!keys.some((k, i) => i > 0 && (k.en as number) <= until)) keys.splice(1, 0, { en: until, ...at, opacidad: 1 })
    keys.sort((a, b) => (a.en as number) - (b.en as number))
  }
  return {
    tipo: 'texto', nombre: name, texto: t.texto, en: t.desde, hasta: t.hasta, x: clamp(t.x, 0, 1), y: clamp(t.y, 0, 1),
    letra: round(t.alto * 1.15), color: t.color, ...(isLink(t.texto) ? { peso: 400, subrayado: true } : { peso: weightFor(t.densidad) }),
    ...(t.escribe ? { entrada: { efecto: 'step', por: 'letra' }, tiempoAnim: round(clamp(t.escribe, 0.2, Math.max(0.2, t.hasta - t.desde)), 2) } : {}),
    // Sin estela: las claves son sitios medidos y el desenfoque emborrona la letra.
    ...(keys.length ? { claves: keys, curva: 'constante', desenfoqueDeClaves: false } : {}),
  }
}

interface Rotulo {
  name: string
  track: PistaTexto
  peso: number
  letra: number
  x: number
  y: number
  /** Las claves de la capa, si se mueve (sitios del cuadro). */
  claves?: Spec[]
}

/** Lo leído en tu cuadro que mejor corresponde a un rótulo del video. */
function matching(track: PistaTexto, seen: TextoLeido[]): TextoLeido | undefined {
  return seen
    .map((line) => ({ line, score: textScore(track.texto, [line.texto]), far: Math.abs(line.y - track.y) + Math.abs(line.x - track.x) * 0.5 }))
    .filter((f) => f.score >= 0.6 && Math.abs(f.line.y - track.y) < Math.max(0.05, track.alto * 1.1) && Math.abs(f.line.x - track.x) < 0.35)
    .sort((a, b) => a.far - a.score * 0.2 - (b.far - b.score * 0.2))[0]?.line
}

/** El cambio de letra y de sitio para que el rótulo mida y caiga como en el video. */
export function correction(track: PistaTexto, line: TextoLeido): { factor: number; dx: number; dy: number } {
  const [wanted, got] = [compact(track.texto).length, compact(line.texto).length]
  const tall = track.alto / Math.max(0.001, line.alto)
  const wide = track.ancho / Math.max(0.001, line.ancho)
  // El ancho se mide mucho mejor que el alto, pero solo vale si se leyó el rótulo entero.
  const whole = wanted >= 4 && got / wanted > 0.85 && got / wanted < 1.18
  return { factor: clamp(whole ? clamp(wide, tall * 0.75, tall * 1.35) : tall, 0.5, 2), dx: whole ? track.x - line.x : 0, dy: track.y - line.y }
}

/** De dónde salen los cuadros del video para comparar el grosor de la letra. */
interface Original {
  archivo: string
  recorte?: string
  cuadros: Cuadros
}

/**
 * El rótulo mirado al tamaño del original: su color de verdad (en los cuadros reducidos la letra
 * pequeña sale lavada) y el grosor de su trazo frente al de lo dibujado.
 */
function detail(video: Original, track: PistaTexto, image: string, line: TextoLeido, seen: Map<number, Cuadros>): { color: string; wanted: number; got: number } {
  const like = { ...video.cuadros, width: video.cuadros.frame.cropWidth, height: video.cuadros.frame.cropHeight }
  const original = seen.get(track.en) ?? readImage(video.archivo, like, track.en, video.recorte)
  seen.set(track.en, original)
  const box = [...track.serie].sort((a, b) => Math.abs(a.en - track.en) - Math.abs(b.en - track.en))[0] ?? track
  return { color: inkOf(original, 0, box).color, wanted: strokeOf(original, 0, box), got: strokeOf(readImage(image, like), 0, line) }
}

/** Dibuja el proyecto, lee sus textos y corrige letra, grosor y sitio; dos vueltas. */
function adjustTexts(file: string, titles: Rotulo[], video: Original): { ajustados: number; sinLeer: string[] } {
  const changed = new Set<string>()
  const unread = new Set<string>()
  const seen = new Map<number, Cuadros>()
  let pending = titles
  for (let round_ = 0; round_ < 2 && pending.length; round_++) {
    const end = core.seconds(core.load(file)) - 0.05
    const edits: Spec[] = []
    const again: Rotulo[] = []
    const looks = new Map<Rotulo, { peso: number; color: string }>()
    const read = readMine(file, [...new Set(pending.map((t) => Math.min(end, t.track.en)))].sort((a, b) => a - b), (at, image, lines) => {
      // Color y grosor se miran una sola vez, mientras la imagen existe, y solo si se leyó el rótulo entero.
      if (round_ > 0) return
      for (const title of pending.filter((t) => Math.min(end, t.track.en) === at)) {
        const line = matching(title.track, lines)
        if (!line || compact(line.texto).length < compact(title.track.texto).length * 0.85) continue
        const found = detail(video, title.track, image, line, seen)
        // En un enlace el subrayado engaña a la medida del trazo.
        looks.set(title, { peso: isLink(title.track.texto) ? title.peso : weightAfter(title.peso, found.wanted, found.got), color: found.color })
      }
    })
    for (const title of pending) {
      const line = matching(title.track, read.get(Math.min(end, title.track.en)) ?? [])
      if (!line) {
        unread.add(title.name)
        continue
      }
      unread.delete(title.name)
      const { factor, dx, dy } = correction(title.track, line)
      const look = looks.get(title)
      if (Math.abs(factor - 1) < 0.04 && Math.abs(dx) < 0.006 && Math.abs(dy) < 0.006 && !look) continue
      title.peso = look?.peso ?? title.peso
      title.letra = round(title.letra * factor, 4)
      const [x, y] = [round(clamp(title.x + dx, 0, 1), 4), round(clamp(title.y + dy, 0, 1), 4)]
      // Las claves se mueven con el sitio de la capa.
      title.claves = title.claves?.map((k) => ({ ...k, x: round(clamp((k.x as number) + x - title.x, 0, 1), 4), y: round(clamp((k.y as number) + y - title.y, 0, 1), 4) }))
      title.x = x
      title.y = y
      edits.push({ editar: title.name, letra: title.letra, peso: title.peso, x: title.x, y: title.y, ...(look ? { color: look.color } : {}) })
      changed.add(title.name)
      if (Math.abs(factor - 1) > 0.1) again.push(title)
    }
    if (edits.length) {
      const next = core.load(file)
      applyLayers(next, edits)
      core.save(next)
    }
    pending = again
  }
  for (const name of adjustMotion(file, titles)) changed.add(name)
  return { ajustados: changed.size, sinLeer: [...unread] }
}

/** Los cuadros del proyecto en esos segundos, leídos con el OCR. `keep` recibe cada imagen antes de borrarla. */
function readMine(file: string, wanted: number[], keep?: (at: number, image: string, lines: TextoLeido[]) => void): Map<number, TextoLeido[]> {
  const session = core.load(file)
  const [width] = core.SIZES[session.format] ?? [1080, 1080]
  const read = new Map<number, TextoLeido[]>()
  for (let start = 0; start < wanted.length; start += 40) {
    const part = wanted.slice(start, start + 40)
    const made = frames(file, { times: part }, Math.min(1080, width))
    try {
      ocrImages(made.files).forEach((result, i) => read.set(part[i], result.textos ?? []))
      if (keep) made.files.forEach((image, i) => keep(part[i], image, read.get(part[i]) ?? []))
    } finally {
      rmSync(made.folder, { recursive: true, force: true })
    }
  }
  return read
}

/** La lectura del video de ese momento: la más cercana, y solo si lo está. */
export function readingAt<T extends { en: number }>(serie: T[], at: number): T | undefined {
  // En un movimiento rápido se lee cada cuadro: con la lectura de antes, el rótulo se queda atrás.
  const nearest = serie.reduce<T | undefined>((best, r) => (!best || Math.abs(r.en - at) < Math.abs(best.en - at) ? r : best), undefined)
  return nearest && Math.abs(nearest.en - at) <= 0.06 ? nearest : undefined
}

/** Los textos que se mueven se corrigen además clave por clave. */
function adjustMotion(file: string, titles: Rotulo[]): string[] {
  const aspect = (([w, h]) => w / h)(core.SIZES[core.load(file).format] ?? [1080, 1080])
  const end = core.seconds(core.load(file)) - 0.05
  const spots = titles
    .filter((t) => t.track.recorrido && t.claves)
    .flatMap((title) => title.claves!.map((key, i) => ({ title, i, at: Math.min(end, key.en as number), seen: readingAt(title.track.serie, key.en as number) })))
    .filter((s) => s.seen !== undefined && s.at < s.title.track.hasta - 0.02)
    .slice(0, 160)
  if (!spots.length) return []
  const read = readMine(file, [...new Set(spots.map((s) => s.at))].sort((a, b) => a - b))
  const moved = new Set<Rotulo>()
  const shifts = new Map<Rotulo, { en: number; i: number; dx: number; dy: number }[]>()
  for (const { title, i, at, seen } of spots) {
    const key = title.claves![i]
    const wanted = seen!
    const line = (read.get(at) ?? [])
      .filter((l) => textScore(wanted.texto, [l.texto]) >= 0.6 && Math.abs(l.y - wanted.y) < 0.12)
      .sort((a, b) => Math.abs(a.y - wanted.y) + Math.abs(a.x - wanted.x) - Math.abs(b.y - wanted.y) - Math.abs(b.x - wanted.x))[0]
    if (!line) continue
    // A medio escribir se comparan los comienzos; entero, los centros.
    const whole = Math.abs(compact(line.texto).length - compact(wanted.texto).length) <= 1
    const dx = whole ? wanted.x - line.x : wanted.x - wanted.ancho / (2 * aspect) - (line.x - line.ancho / (2 * aspect))
    const dy = wanted.y - line.y
    const small = Math.abs(dx) < 0.006 && Math.abs(dy) < 0.006
    shifts.set(title, [...(shifts.get(title) ?? []), { en: key.en as number, i, dx: small ? 0 : dx, dy: small ? 0 : dy }])
  }
  for (const [title, found] of shifts) {
    if (found.every((f) => !f.dx && !f.dy)) continue
    // Una clave sin lectura propia (la del fundido de entrada) se corrige como su vecina: si no, daría un salto.
    title.claves = title.claves!.map((key, i) => {
      const own = found.find((f) => f.i === i) ?? found.reduce((best, f) => (Math.abs(f.en - (key.en as number)) < Math.abs(best.en - (key.en as number)) ? f : best))
      return { ...key, x: round(clamp((key.x as number) + own.dx, 0, 1), 4), y: round(clamp((key.y as number) + own.dy, 0, 1), 4) }
    })
    moved.add(title)
  }
  if (moved.size) {
    const next = core.load(file)
    applyLayers(next, [...moved].map((t) => ({ editar: t.name, claves: t.claves, curva: 'constante', desenfoqueDeClaves: false })))
    core.save(next)
  }
  return [...moved].map((t) => t.name)
}

const where = (f: Figura) => `${round(f.desde, 1)}–${round(f.hasta, 1)} s: x ${round(f.x, 2)} y ${round(f.y, 2)}, ${round(f.ancho, 2)}×${round(f.alto, 2)}, ${f.color}${f.color2 ? ` y ${f.color2}` : ''}`

export function draft(reference: string, project: string, options: DraftOptions = {}) {
  const source = resolve(reference)
  const info = videoInfo(source)
  const target = core.projectPath(project)
  if (existsSync(target) && !options.sobrescribir) throw new core.UsageError(`Ya existe ${target}. El borrador crea un proyecto nuevo: elige otro nombre o pasa «sobrescribir».`)
  const total = round(info.segundos, 2)
  const cuadros = readFrames(source, { recorte: options.recorte })
  const aspect = cuadros.aspect
  const list = samples(cuadros)
  const fondos = backgrounds(list, cuadros, total)
  const sharpened = sharpenCuts(source, fondos, options.recorte)
  // Una pantalla grabada: el decorado no cambia y cada escena pasa dentro de su zona.
  const pantalla = options.recorte ? undefined : filmedScreen(source)
  const screen = pantalla ? screenBackgrounds(source, pantalla, total) : undefined
  const cuts = [...sharpened, ...(screen?.movidos ?? [])]
  const words = textTracks(source, cuadros, fondos, total, options.recorte)
  const texts = words.pistas.filter((t) => !pantalla || wordLike(t.texto) || inZone(t, pantalla.zona)).slice(0, MOST_TEXTS)
  const brands = brandsIn(words.leido)
  // Lo que parece un campo de puntos en una pantalla filmada es el grano de la cámara.
  const dots = pantalla ? [] : dotSpans(list, cuadros).map((d) => ({ ...d, hasta: endAt(d.hasta, cuts) }))
  const raw = [...followShapes(list, aspect).map((track) => asIcon(figureOf(track, cuadros, list), brands)), ...brandIcons(cuadros, list, brands, texts)]
  const main = withoutRepeats(joinSpheres(raw, aspect).map((f) => reachBack(cuadros, f)), texts, aspect)
    // Los puntos de un campo de puntos ya los pone su pieza.
    .filter((f) => !(f.ancho * f.alto < 0.004 && dots.some((d) => f.desde >= d.desde - 0.2 && f.hasta <= d.hasta + 0.2)))
  // Los campos y botones de las tarjetas, salvo los que ya se hubieran medido.
  const fields = innerBoxes(cuadros, main).filter((f) => !main.some((m) => Math.abs(m.x - f.x) * aspect < 0.03 && Math.abs(m.y - f.y) < 0.02 && Math.abs(m.ancho - f.ancho) < 0.05))
  const fluid = fluidSpans(cuadros, fondos, dots)
  const usable = [...main, ...fields].filter((f) => !paintedByMesh(cuadros, f, fluid) && (!pantalla || fitsScreen(f, pantalla.zona, aspect)))
  const stains = withoutHalos(usable, aspect).filter((f) => f.clase === 'mancha')
  // Las nubes de luz de un campo de puntos las dibuja su pieza: no son figuras aparte.
  const cloud = (f: Figura) => f.ancho * f.alto >= 0.03 && dots.some((d) => Math.min(f.hasta, d.hasta) - Math.max(f.desde, d.desde) >= (f.hasta - f.desde) * 0.4)
  const figures = mostSeen(withoutHalos(usable, aspect).filter((f) => !cloud(f)), MOST_SHAPES)
  const order: Record<Figura['clase'], number> = { mancha: 0, forma: 0, esfera: 1, icono: 2 }
  figures.sort((a, b) => order[a.clase] - order[b.clase] || b.ancho * b.alto - a.ancho * a.alto || a.desde - b.desde)

  const names: Record<Figura['clase'], string> = { forma: 'Figura', mancha: 'Mancha', esfera: 'Esfera', icono: 'Icono' }
  const counts: Record<string, number> = {}
  // El decorado de una pantalla grabada no cambia: se mide una vez, en la imagen quieta, sin la
  // pantalla ni los rótulos fijos (su caja la pone el propio texto). El trozo mayor es el fondo.
  const fixed = texts.filter((t) => t.hasta - t.desde >= total * 0.9)
  const pieces = pantalla ? decorPieces(stillFrame(cuadros), [{ x0: pantalla.zona.x, y0: pantalla.zona.y, x1: pantalla.zona.x + pantalla.zona.ancho, y1: pantalla.zona.y + pantalla.zona.alto }, ...fixed.map((t) => textHole(t, aspect))]) : []
  const longest = fondos.reduce((a, b) => (b.hasta - b.desde > a.hasta - a.desde ? b : a), fondos[0])
  const biggest = pieces[0] ? { desde: 0, hasta: total, color: pieces[0].color } : { ...longest, desde: 0, hasta: total }
  const decor = pantalla ? [biggest] : fondos
  // Un trozo en degradado no vale de fondo entero (el degradado se estiraría a todo el alto): va aparte.
  const decorPieceLayers = pieces[0]?.color2 ? pieces : pieces.slice(1)
  const placed: Placed[] = [
    ...decor.map((f, i): Placed => {
      const flat = backgroundLayer(f, i + 1, aspect)
      return fluid.includes(f) ? { ...flat, spec: meshLayer(cuadros, f, `Fondo ${i + 1}`, figures) } : flat
    }),
    ...decorPieceLayers.map((p, i) => pieceLayer(p, `Decorado ${i + 1}`, aspect, total)),
    ...(screen?.fondos ?? []).map((f, i) => screenLayer(f, i + 1, pantalla!.zona, aspect)),
    ...dots.map((d, i): Placed => ({ spec: dotLayer(cuadros, d, `Puntos ${i + 1}`, total), from: d.desde, to: d.hasta, box: wholeBox(aspect) })),
    ...figures.map((f): Placed => {
      counts[f.clase] = (counts[f.clase] ?? 0) + 1
      const spec = layerOf(f, `${names[f.clase]} ${counts[f.clase]}`, aspect)
      spec.hasta = endAt(Math.min(total, spec.hasta as number), cuts)
      return { spec, from: f.desde, to: f.hasta, box: f }
    }),
  ]
  const edges = pantalla ? [0, ...pantalla.cortes, total] : [...new Set(fondos.flatMap((f) => [f.desde, f.hasta]))]
  const titles: Rotulo[] = texts.map((track, i) => ({ name: `T${String(i + 1).padStart(2, '0')} «${track.texto.slice(0, 24)}»`, track, peso: 400, letra: 0, x: 0, y: 0 }))
  for (const title of titles) {
    const spec = textLayer(title.track, title.name, edges)
    // Un rótulo con su caja detrás (el estilo de Instagram): la caja va en el propio texto.
    const box = boxBehind(cuadros, Math.round(title.track.en * cuadros.fps), title.track)
    if (box) spec.caja = box
    Object.assign(title, { peso: spec.peso, letra: spec.letra, x: spec.x, y: spec.y, claves: spec.claves })
    placed.push({ spec, from: title.track.desde, to: title.track.hasta, box: title.track })
  }

  const format = options.formato ?? formatFor(aspect)
  const session = core.newProject(target, { format, seconds: total, overwrite: options.sobrescribir })
  const specs = lanes(placed, aspect)
  let sound: string | undefined
  if (info.audio && options.sonido !== false) {
    const wanted = join(dirname(target), `${basename(target, extname(target))}-audio.m4a`)
    sound = existsSync(wanted) ? wanted : extractAudio(source, wanted).audio
    specs.push({ tipo: 'sonido', nombre: 'Sonido del video', archivo: sound, en: 0 })
  }
  applyLayers(session, specs)
  core.save(session)

  let adjusted = { ajustados: 0, sinLeer: [] as string[] }
  let problem = ''
  if (options.ajustar !== false && words.disponible) {
    try {
      adjusted = adjustTexts(target, titles.filter((t) => specs.some((s) => s.nombre === t.name)), { archivo: source, recorte: options.recorte, cuadros })
    } catch (error) {
      // Sin la aplicación no hay cómo dibujar: el borrador queda hecho, solo sin afinar la letra.
      problem = `No se pudieron ajustar los textos: ${(error as Error).message}`
    }
  }
  const z = pantalla?.zona
  const todo = [
    ...(pantalla && z
      ? [`Pantalla grabada: zona x ${z.x} y ${z.y}, ${z.ancho}×${z.alto} del cuadro (recorte «${pantalla.recorte}»), cortes de dentro en ${pantalla.cortes.join(', ')} s. ${NOTA_PANTALLA} El decorado («Fondo 1» y los «Decorado N») ya está medido en lo que no cambia en todo el video; lo que se mueva fuera de la pantalla (pegatinas, flechas) añádelo tú. Cada «Pantalla N» es el fondo de dentro en su tramo: pon encima lo de cada escena (piezas, fotos del catálogo o piezas propias) y anímalo como en el video.`]
      : []),
    ...stains.slice(0, 10).map((f) => `Mancha de colores en ${where(f)}: mira ese momento (primecut_ver_cuadros) y cámbiala por lo que sea: una pieza, una foto del catálogo o una pieza propia (quita la mancha con primecut_quitar).`),
    ...(stains.length ? ['Esfera con meridianos = nv-globe: su «texto» es el rótulo del centro (quita los textos del borrador que lo repitan) y los nombres del anillo van en «segundoTexto»; con «tamano» 1 la esfera mide 0.62 del alto y el anillo 0.97. Solo palabras en anillo = nv-ringwords.'] : []),
    ...(dots.length ? ['Los campos de puntos ya van medidos al cuadro (en su «segundoTexto»): no lo vacíes ni muevas su «en»; compáralos antes de tocarlos.'] : []),
    'Mira también lo que el medidor no ve: rótulos en anillo o curvos, contadores, logos que no sean de una app y textos en alfabetos que el OCR lee mal (griego, cirílico…).',
    ...(adjusted.sinLeer.length ? [`Textos que en tu cuadro no se leen (tapados o sin contraste): ${adjusted.sinLeer.slice(0, 8).join(' · ')}.`] : []),
    ...(words.disponible ? [] : [`Sin textos: ${words.nota}`]),
    ...(problem ? [problem] : []),
  ]
  return {
    proyecto: target,
    formato: format,
    segundos: total,
    capas: specs.length,
    fondos: fondos.length,
    figuras: (counts.forma ?? 0) + (counts.mancha ?? 0),
    esferas: counts.esfera ?? 0,
    iconos: counts.icono ?? 0,
    camposDePuntos: dots.length,
    ...(pantalla ? { pantallaGrabada: { zona: { x: pantalla.zona.x, y: pantalla.zona.y, ancho: pantalla.zona.ancho, alto: pantalla.zona.alto }, recorte: pantalla.recorte, cortesDentro: pantalla.cortes, escenasDentro: screen?.fondos.length ?? 0, trozosDelDecorado: pieces.length } } : {}),
    textos: titles.length,
    textosAjustados: adjusted.ajustados,
    ...(sound ? { sonido: sound } : {}),
    porHacer: todo,
    siguiente: 'Es un BORRADOR medido, no el trabajo acabado. No lo rehagas ni uses «reemplazar»: compáralo escena a escena (primecut_comparar), corrige con «editar» lo que no se parezca (logos, piezas, entradas, letra), añade lo que falte y quita lo que sobre; luego primecut_revisar con «referencia» hasta que apruebe.',
  }
}
