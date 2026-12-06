/**
 * Pasar un proyecto de Prime Cut Pro a Lottie (.json). Lo que Lottie no puede llevar se apunta
 * en `problemas` para enseñarlo ANTES de guardar: nunca se pierde nada en silencio. No exporta
 * video: solo escribe el archivo de animación que entienden las webs y las apps.
 */
import { innerDuration, isCompound } from './compound.ts'
import { fullPose, type FullPose } from './channels.ts'
import { isBase, isGap } from './gaps.ts'
import { curveOf, type Bezier } from './lottie-curves.ts'
import type { LottieAnimation, LottieAsset, LottieColor, LottieFont, LottieKeyframe, LottieLayer, LottieMask, LottiePath, LottieShapeItem, LottieValue } from './lottie-types.ts'
import { offsetOf, sourceAt, length, type Clip } from './timeline.ts'
import { pathBounds } from './svg-path.ts'
import type { Item } from './connected.ts'
import { shapeName, type Shape, type ShapeContour } from './shapes.ts'
import type { Title } from './title.ts'
import type { Size } from './compose.ts'
import type { KeyEase } from './keyframes.ts'
import { fontName } from './title.ts'

export interface LottieImage {
  /** PNG, JPEG, WebP o GIF en base64, sin la cabecera `data:`. */
  data: string
  mime: string
  width: number
  height: number
}

export interface LottieMedia {
  size: (mediaId: string) => Size | undefined
  /** Los archivos de imagen que se incrustan en base64. */
  image: (mediaId: string) => LottieImage | undefined
}

export interface LottieExportOptions {
  clips: Clip[]
  items: Item[]
  canvas: Size
  fps?: number
  name?: string
  media: LottieMedia
  /** Solo estas capas conectadas y clips (por id). Sin nada, todo. */
  only?: ReadonlySet<number>
}

export interface LottieExport {
  json: LottieAnimation
  problems: string[]
  layers: number
  shapes: number
  texts: number
  images: number
  precomps: number
}

const round = (v: number) => Math.round(v * 1e4) / 1e4
const unique = (list: string[]) => [...new Set(list)]

/** #rgb, #rrggbb o #rrggbbaa a los cuatro números de Lottie (0 a 1). */
export function lottieColor(value: string | undefined, fallback: LottieColor = [0, 0, 0, 1]): LottieColor {
  const raw = (value ?? '').replace('#', '')
  if (!/^([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(raw)) return fallback
  const full = raw.length === 3 ? [...raw].map((c) => c + c).join('') : raw
  const part = (at: number) => (parseInt(full.slice(at, at + 2), 16) || 0) / 255
  return [part(0), part(2), part(4), full.length === 8 ? part(6) : 1]
}

const alphaOf = (color: string | undefined): number => lottieColor(color)[3] ?? 1

const solid = (value: number[]): LottieValue => ({ a: 0, k: value })

interface Tangent {
  out: [number, number]
  into: [number, number]
  curve?: Bezier
  /** «Mantener»: el valor se queda hasta la clave siguiente (h = 1 en Lottie). */
  hold?: boolean
}

/** La curva de un tramo, o null si hay que muestrear (muelles, rebotes…). */
function tangentOf(ease: KeyEase | undefined, curve: Bezier | undefined): Tangent | null {
  if (curve) {
    const [x1, y1, x2, y2] = curve
    return { out: [x1, y1], into: [x2, y2], curve }
  }
  if (ease === 'hold') return { out: [0, 0], into: [1, 1], hold: true }
  const found = curveOf(ease)
  if (!found) return null
  const [x1, y1, x2, y2] = found
  return { out: [x1, y1], into: [x2, y2] }
}

const unsupportedEase = (ease: KeyEase | undefined): boolean => Boolean(ease && ease !== 'hold' && !curveOf(ease))

function keyframesOf(times: number[], values: number[][], tangents: (Tangent | null)[], fr: number, spatial?: ([number, number, number, number] | null)[]): LottieValue {
  const keys: LottieKeyframe[] = times.map((time, i) => {
    const key: LottieKeyframe = { t: round(time * fr), s: values[i] }
    const tangent = tangents[i]
    if (tangent?.hold) key.h = 1
    else if (tangent) {
      key.o = { x: [tangent.out[0]], y: [tangent.out[1]] }
      key.i = { x: [tangent.into[0]], y: [tangent.into[1]] }
    }
    if (spatial?.[i]) key.to = spatial[i]!.slice(0, 2)
    if (i > 0 && spatial?.[i - 1]) key.ti = spatial[i - 1]!.slice(2, 4)
    return key
  })
  return { a: 1, k: keys }
}

function staticOrKeyed(times: number[], values: number[][], tangents: (Tangent | null)[], animated: boolean, fr: number, spatial?: ([number, number, number, number] | null)[]): LottieValue {
  if (!animated) return solid(values[0])
  return keyframesOf(times, values, tangents, fr, spatial)
}

/** El tramo que empieza en ese instante del original: su curva y su ease. */
function segmentOf(clip: Clip, prop: 'x' | 'y' | 'zoom' | 'rotate' | 'opacity' | 'scaleX' | 'scaleY', source: number): Tangent | null {
  const track = clip.channels?.[prop]
  if (track?.keys.length) {
    const next = track.keys.findIndex(([at]) => at > source)
    const index = next < 0 ? track.keys.length - 1 : Math.max(0, next - 1)
    const [, , curve] = track.keys[index] ?? []
    return tangentOf(track.ease, curve)
  }
  const keys = clip.keys
  if (keys?.length) {
    const next = keys.findIndex((k) => k.at > source)
    const index = next < 0 ? keys.length - 1 : Math.max(0, next - 1)
    return tangentOf(clip.keyEase, keys[index]?.curve)
  }
  return tangentOf(clip.keyEase, undefined)
}

const needsSampling = (clip: Clip): boolean =>
  unsupportedEase(clip.keyEase) || Object.values(clip.channels ?? {}).some((track) => track?.keys.length && unsupportedEase(track.ease))

const hasChannels = (clip: Clip) => Object.values(clip.channels ?? {}).some((track) => track?.keys.length)

/** Todos los instantes del original que llevan clave en esta capa. */
function keySourceTimes(clip: Clip, names: ('x' | 'y' | 'zoom' | 'rotate' | 'opacity' | 'scaleX' | 'scaleY')[]): number[] {
  const out = new Set<number>()
  for (const key of clip.keys ?? []) out.add(key.at)
  for (const name of names) for (const [at] of clip.channels?.[name]?.keys ?? []) out.add(at)
  return [...out].sort((a, b) => a - b)
}

/** Los segundos del timeline en que empieza y acaba la capa. */
const boundsOf = (clip: Clip, start: number): [number, number] => [start, start + length(clip)]

interface Transform {
  times: number[]
  position: LottieValue
  anchor: LottieValue
  scale: LottieValue
  rotation: LottieValue
  opacity: LottieValue
}

/**
 * La transformación de una capa, con sus claves y curvas. `base` es el centro de su contenido
 * (0,5,0,5 salvo textos y formas, que llevan el suyo).
 */
function transformOf(clip: Clip, start: number, canvas: Size, fr: number, base: { x: number; y: number }): Transform {
  const [from, to] = boundsOf(clip, start)
  const animated = Boolean(clip.keys?.length) || hasChannels(clip)
  const pose = fullPose(clip, sourceAt(clip, 0))
  if (!animated) {
    const x = (base.x + pose.x) * canvas.width
    const y = (base.y + pose.y) * canvas.height
    return {
      times: [from, to],
      position: solid([x, y, 0]),
      anchor: solid([0, 0, 0]),
      scale: solid([pose.zoom * pose.scaleX * 100, pose.zoom * pose.scaleY * 100, 100]),
      rotation: solid([pose.rotate]),
      opacity: solid([pose.opacity * 100]),
    }
  }
  const sample = needsSampling(clip)
  const times = sample
    ? Array.from({ length: Math.max(2, Math.round((to - from) * fr) + 1) }, (_, i) => from + ((to - from) * i) / Math.max(1, Math.round((to - from) * fr)))
    : [...new Set([from, ...keySourceTimes(clip, ['x', 'y', 'zoom', 'rotate', 'opacity', 'scaleX', 'scaleY']).map((at) => start + offsetOf(clip, at)).filter((t) => t >= from - 1e-6 && t <= to + 1e-6), to])].sort((a, b) => a - b)
  const poses: FullPose[] = times.map((time) => fullPose(clip, sourceAt(clip, Math.max(0, Math.min(length(clip), time - from)))))
  const anchorX = poses[0].anchorX * canvas.width
  const anchorY = poses[0].anchorY * canvas.height
  const position = times.map((time, i) => [(base.x + poses[i].x + poses[i].anchorX) * canvas.width, (base.y + poses[i].y + poses[i].anchorY) * canvas.height, 0])
  const scale = times.map((_, i) => [poses[i].zoom * poses[i].scaleX * 100, poses[i].zoom * poses[i].scaleY * 100, 100])
  const rotation = times.map((_, i) => [poses[i].rotate])
  const opacity = times.map((_, i) => [Math.max(0, Math.min(1, poses[i].opacity)) * 100])
  const posSpans: ([number, number, number, number] | null)[] = times.map((_, i) => {
    const key = clip.keys?.[i]
    return key?.path ? [key.path[0] * canvas.width, key.path[1] * canvas.height, key.path[2] * canvas.width, key.path[3] * canvas.height] : null
  })
  const tangentFor = (i: number, prop: 'x' | 'y' | 'zoom' | 'rotate' | 'opacity' | 'scaleX' | 'scaleY'): Tangent | null => {
    if (sample || i >= times.length - 1) return null
    const source = sourceAt(clip, Math.max(0, Math.min(length(clip), times[i] - from)))
    return segmentOf(clip, prop, source)
  }
  return {
    times,
    position: staticOrKeyed(times, position, times.map((_, i) => tangentFor(i, 'x')), true, fr, sample ? undefined : posSpans),
    anchor: solid([anchorX, anchorY, 0]),
    scale: staticOrKeyed(times, scale, times.map((_, i) => tangentFor(i, 'zoom')), true, fr),
    rotation: staticOrKeyed(times, rotation, times.map((_, i) => tangentFor(i, 'rotate')), true, fr),
    opacity: staticOrKeyed(times, opacity, times.map((_, i) => tangentFor(i, 'opacity')), true, fr),
  }
}

// ---------- figuras ----------

const KAPPA = 0.5522847498

function roundedRect(w: number, h: number, radius: number): ShapeContour {
  const r = Math.max(0, Math.min(Math.abs(radius), Math.abs(w) / 2, Math.abs(h) / 2))
  if (!r) return { points: [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], handles: [null, null, null, null], closed: true }
  const k = r * KAPPA
  return {
    points: [[-w / 2 + r, -h / 2], [w / 2 - r, -h / 2], [w / 2, -h / 2 + r], [w / 2, h / 2 - r], [w / 2 - r, h / 2], [-w / 2 + r, h / 2], [-w / 2, h / 2 - r], [-w / 2, -h / 2 + r]],
    handles: [[-k, 0, 0, 0], [0, 0, k, 0], [0, -k, 0, 0], [0, 0, 0, k], [k, 0, 0, 0], [0, 0, -k, 0], [0, k, 0, 0], [0, 0, 0, -k]],
    closed: true,
  }
}

function ellipse(w: number, h: number): ShapeContour {
  const [kx, ky] = [(w / 2) * KAPPA, (h / 2) * KAPPA]
  return {
    points: [[0, -h / 2], [w / 2, 0], [0, h / 2], [-w / 2, 0]],
    handles: [[-kx, 0, kx, 0], [0, -ky, 0, ky], [kx, 0, -kx, 0], [0, ky, 0, -ky]],
    closed: true,
  }
}

const polygon = (points: [number, number][], w: number, h: number): ShapeContour => ({
  points: points.map(([x, y]) => [x * w, y * h]),
  handles: points.map(() => null),
  closed: true,
})

function around(count: number, inner = 1, turn = -Math.PI / 2): [number, number][] {
  return Array.from({ length: count }, (_, i) => {
    const angle = turn + (i / count) * Math.PI * 2
    const radius = i % 2 && inner < 1 ? inner : 1
    return [Math.cos(angle) * radius * 0.5, Math.sin(angle) * radius * 0.5] as [number, number]
  })
}

/** Las figuras que se pueden escribir tal cual, ya en píxeles de su caja (centrada). */
function staticContour(kind: string, w: number, h: number, corner: number | undefined): ShapeContour[] | null {
  if (kind === 'rect' || kind === 'round' || kind === 'pill' || kind === 'line' || kind === 'frame') {
    const short = Math.min(Math.abs(w), Math.abs(h))
    const auto = kind === 'round' ? short * 0.18 : kind === 'pill' || kind === 'line' ? short / 2 : kind === 'frame' ? short * 0.04 : 0
    // Como en el visor: el redondeo puesto a mano es un radio en píxeles, no una fracción de la caja.
    const radius = corner !== undefined && (kind === 'rect' || kind === 'round' || kind === 'pill') ? (corner * short) / 2 : auto
    return [roundedRect(w, h, radius)]
  }
  if (kind === 'circle' || kind === 'ring') return [ellipse(w, h)]
  if (kind === 'triangle') return [polygon([[0, -0.5], [0.5, 0.5], [-0.5, 0.5]], w, h)]
  if (kind === 'diamond') return [polygon(around(4), w, h)]
  if (kind === 'pentagon') return [polygon(around(5), w, h)]
  if (kind === 'hexagon') return [polygon([[-0.25, -0.5], [0.25, -0.5], [0.5, 0], [0.25, 0.5], [-0.25, 0.5], [-0.5, 0]], w, h)]
  if (kind === 'star') return [polygon(around(10, 0.45), w, h)]
  if (kind === 'burst') return [polygon(around(24, 0.72), w, h)]
  if (kind === 'cross') return [polygon([[-0.17, -0.5], [0.17, -0.5], [0.17, -0.17], [0.5, -0.17], [0.5, 0.17], [0.17, 0.17], [0.17, 0.5], [-0.17, 0.5], [-0.17, 0.17], [-0.5, 0.17], [-0.5, -0.17], [-0.17, -0.17]], w, h)]
  if (kind === 'arrow') return [polygon([[-0.5, -0.2], [0.08, -0.2], [0.08, -0.5], [0.5, 0], [0.08, 0.5], [0.08, 0.2], [-0.5, 0.2]], w, h)]
  if (kind === 'arrows') return [polygon([[-0.5, 0], [-0.2, -0.5], [-0.2, -0.2], [0.2, -0.2], [0.2, -0.5], [0.5, 0], [0.2, 0.5], [0.2, 0.2], [-0.2, 0.2], [-0.2, 0.5]], w, h)]
  if (kind === 'corner') return [polygon([[-0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]], w, h)]
  const family = /^p-poly-(\d+)-(\d+)$/.exec(kind)
  if (family) return [polygon(around(Number(family[1])), w, h)]
  const star = /^p-star-(\d+)-(\d+)-(\d+)$/.exec(kind)
  if (star) return [polygon(around(Number(star[1]) * 2, Number(star[2]) / 100), w, h)]
  return null
}

function contourToPath(contour: ShapeContour, w: number, h: number, smooth = false): LottiePath {
  const n = contour.points.length
  const vertices = contour.points.map(([x, y]) => [x * w, y * h])
  const incoming = vertices.map(() => [0, 0])
  const outgoing = vertices.map(() => [0, 0])
  const closed = contour.closed && n > 2
  const last = closed ? n : n - 1
  for (let i = 0; i < last; i++) {
    const next = (i + 1) % n
    const a = contour.points[i]
    const b = contour.points[next]
    const out = contour.handles[i]
    const into = contour.handles[next]
    if (out || into) {
      outgoing[i] = [(out?.[2] ?? 0) * w, (out?.[3] ?? 0) * h]
      incoming[next] = [(into?.[0] ?? 0) * w, (into?.[1] ?? 0) * h]
      continue
    }
    // Suave sin tiradores: la curva pasa por los puntos, como en el editor. Una figura cerrada
    // con esquinas (estrella, polígono, rectángulo) NO se suaviza: sus lados son rectos.
    if (smooth) {
      const before = contour.points[(i - 1 + n) % n] ?? a
      const after = contour.points[(i + 2) % n] ?? b
      outgoing[i] = [((b[0] - before[0]) / 6) * w, ((b[1] - before[1]) / 6) * h]
      incoming[next] = [(-(after[0] - a[0]) / 6) * w, (-(after[1] - a[1]) / 6) * h]
    }
  }
  return { c: closed, v: vertices, i: incoming, o: outgoing }
}

/** Lleva un subtrazado normalizado (de −0,5 a 0,5) a los píxeles de su caja. */
function scaleContour(contour: ShapeContour, w: number, h: number): ShapeContour {
  const handled = (handle: [number, number, number, number] | null): [number, number, number, number] | null =>
    handle ? [handle[0] * w, handle[1] * h, handle[2] * w, handle[3] * h] : null
  return {
    points: contour.points.map(([x, y]) => [x * w, y * h] as [number, number]),
    handles: contour.handles.map(handled),
    closed: contour.closed,
  }
}

/** Los subtrazados de una forma, ya en píxeles (el visor los estira igual). */
function shapeContour(shape: Shape, w: number, h: number): ShapeContour[] | null {
  if (shape.contours?.length) return shape.contours.map((contour) => scaleContour(contour, w, h))
  if (shape.kind === 'custom' || shape.kind === 'free') {
    const points = (shape.points?.length ? shape.points : [[-0.5, 0.3], [0, -0.3], [0.5, 0.3]]) as [number, number][]
    return [scaleContour({ points, handles: points.map((_, i) => shape.handles?.[i] ?? null), closed: Boolean(shape.closed) }, w, h)]
  }
  return staticContour(shape.kind, w, h, shape.corner)
}

function maskPath(mask: { shape: string; x: number; y: number; width: number; height: number; turn: number; points?: [number, number][]; smooth?: boolean }, w: number, h: number): LottiePath | null {
  const boxW = mask.width * w
  const boxH = mask.height * h
  const contour = mask.shape === 'rect' ? roundedRect(1, 1, 0)
    : mask.shape === 'ellipse' ? ellipse(1, 1)
      : mask.shape === 'free' && mask.points?.length ? { points: mask.points, handles: mask.points.map(() => null), closed: true } as ShapeContour
        : null
  if (!contour) return null
  const angle = (mask.turn * Math.PI) / 180
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
  const ox = (mask.x - 0.5) * w
  const oy = (mask.y - 0.5) * h
  const moved: ShapeContour = {
    points: contour.points.map(([x, y]) => [x * boxW * cos - y * boxH * sin + ox, x * boxW * sin + y * boxH * cos + oy]),
    handles: contour.handles.map((handle) => (handle ? [handle[0] * boxW * cos - handle[1] * boxH * sin, handle[0] * boxW * sin + handle[1] * boxH * cos, handle[2] * boxW * cos - handle[3] * boxH * sin, handle[2] * boxW * sin + handle[3] * boxH * cos] : null)),
    closed: contour.closed,
  }
  return contourToPath(moved, 1, 1, Boolean(mask.smooth))
}

// ---------- capas ----------

interface Context {
  canvas: Size
  fr: number
  media: LottieMedia
  problems: string[]
  assets: LottieAsset[]
  imageIds: Map<string, string>
  fonts: Map<string, LottieFont>
  counters: { layers: number; shapes: number; texts: number; images: number; precomps: number }
  precomps: Map<number, string>
}

const nameOf = (clip: Clip): string => {
  const own = clip.name?.trim()
  if (own && own !== 'Capa' && own !== 'Layer') return own
  const text = clip.title?.text.split('\n')[0].trim().slice(0, 40)
  if (text) return text
  if (clip.title?.shape) return `${shapeName(clip.title.shape.kind)} ${clip.id}`
  const file = clip.mediaId.split(/[\\/]/).pop()
  return file ? `${file} ${clip.id}` : `Capa ${clip.id}`
}

function addProblem(ctx: Context, text: string): void {
  if (!ctx.problems.includes(text)) ctx.problems.push(text)
}

/**
 * El peso y la cursiva van en `fonts.list`: el texto de Lottie solo apunta a una entrada
 * (`f` = `fName`), y la entrada dice su familia y su estilo (Bold, Italic…). Así lo entienden
 * After Effects, LottieFiles y los navegadores.
 */
function registerFont(ctx: Context, title: Title): string {
  const family = fontName(title.font)
  const weight = title.weight ? Math.max(100, Math.min(900, Math.round(title.weight / 100) * 100)) : title.bold ? 700 : 500
  const bold = weight >= 600
  const style = `${bold ? 'Bold' : 'Regular'}${title.italic ? ' Italic' : ''}`
  const fName = `${family.replace(/[^\w]+/g, '-')}-${style.replace(/\s+/g, '')}`
  if (!ctx.fonts.has(fName)) ctx.fonts.set(fName, { fName, fFamily: family, fStyle: style, fWeight: weight, ascent: 75 })
  return fName
}

function titleBase(title: Title): { x: number; y: number } {
  return { x: title.x, y: title.y }
}

function transformJson(transform: Transform): LottieLayer['ks'] {
  return { a: transform.anchor, p: transform.position, s: transform.scale, r: transform.rotation, o: transform.opacity }
}

function fillItems(title: Title, shape: Shape, w: number, h: number, ctx: Context, name: string): LottieShapeItem[] {
  const items: LottieShapeItem[] = []
  const filled = shape.fill !== false
  if (filled) {
    const alpha = alphaOf(title.color)
    if (shape.color2) {
      const radial = shape.paint === 'radial'
      // Los puntos s/e son el principio y el final del degradado, en el espacio de la figura.
      // El ángulo 0 va de izquierda a derecha (como en el visor), no de arriba abajo.
      let start: [number, number]
      let end: [number, number]
      if (radial) {
        start = [0, 0]
        end = [Math.max(Math.abs(w), Math.abs(h)) / 2, 0]
      } else if (shape.paint === 'angulo') {
        const angle = ((shape.angle ?? 90) * Math.PI) / 180
        const reach = (Math.abs(Math.cos(angle)) * Math.abs(w) + Math.abs(Math.sin(angle)) * Math.abs(h)) / 2
        start = [-Math.cos(angle) * reach, -Math.sin(angle) * reach]
        end = [Math.cos(angle) * reach, Math.sin(angle) * reach]
      } else {
        // El degradado normal del visor va en diagonal de la esquina a la esquina.
        const half = h / 2
        start = [-half, -half]
        end = [half, half]
      }
      items.push({
        ty: 'gf',
        nm: 'Relleno',
        o: { a: 0, k: Math.round(alpha * 100) },
        t: radial ? 2 : 1,
        g: { p: 2, k: { a: 0, k: [0, ...lottieColor(title.color).slice(0, 3), 1, ...lottieColor(shape.color2).slice(0, 3)] } },
        s: { a: 0, k: start },
        e: { a: 0, k: end },
      })
      if (shape.paint && shape.paint !== 'radial' && shape.paint !== 'angulo') addProblem(ctx, `El relleno especial de «${name}» no viaja a Lottie: se usa el degradado normal.`)
    } else {
      items.push({ ty: 'fl', nm: 'Relleno', c: { a: 0, k: lottieColor(title.color) }, o: { a: 0, k: Math.round(alpha * 100) }, r: shape.fillRule === 'evenodd' ? 2 : 1 })
    }
  }
  if (shape.stroke || title.outline || !filled) {
    const color = shape.fill === false ? title.color : title.outline ?? title.color
    const line = Math.max(1, (shape.stroke ?? 0.008) * 1000)
    // Las rayas van en veces el grosor: las propias (largo, hueco y desplazamiento) o las de siempre.
    const dash = (n: string, k: number) => ({ n, v: { a: 0, k: line * k } })
    const dashes = (shape.dashGap ?? 0) > 0 ? [dash('d', Math.max(0.01, shape.dashLength ?? 0)), dash('g', shape.dashGap!), dash('o', shape.dashOffset ?? 0)] : shape.dash ? [dash('d', 2.4), dash('g', 2.2)] : undefined
    items.push({
      ty: 'st',
      nm: 'Trazo',
      c: { a: 0, k: lottieColor(color) },
      o: { a: 0, k: 100 },
      w: { a: 0, k: line },
      lc: 2,
      lj: 2,
      ...(dashes ? { d: dashes } : {}),
    })
  }
  if (shape.trimStart !== undefined || shape.trimEnd !== undefined) {
    items.push({ ty: 'tm', nm: 'Recorte', s: { a: 0, k: (shape.trimStart ?? 0) * 100 }, e: { a: 0, k: (shape.trimEnd ?? 1) * 100 }, o: { a: 0, k: (shape.trimOffset ?? 0) * 360 }, m: 1 })
  }
  return items
}

function shapeLayer(clip: Clip, title: Title, start: number, ctx: Context): LottieLayer | null {
  const shape = title.shape!
  const w = shape.width * ctx.canvas.height
  const h = shape.height * ctx.canvas.height
  const contours = shapeContour(shape, w, h)
  if (!contours?.length) {
    addProblem(ctx, `La forma «${nameOf(clip)}» (${shape.kind}) no se puede escribir en Lottie: se omite.`)
    return null
  }
  if (contours.length > 1) addProblem(ctx, `La forma «${nameOf(clip)}» tiene varios subtrazados: Lottie solo lleva el primero.`)
  if (shape.anim) addProblem(ctx, `El movimiento propio de la forma «${nameOf(clip)}» no viaja a Lottie.`)
  if (shape.shadow || title.glow) addProblem(ctx, `La sombra o el resplandor de «${nameOf(clip)}» no viaja a Lottie.`)
  if (shape.repeatCount) addProblem(ctx, `El repetidor de «${nameOf(clip)}» no viaja a Lottie.`)
  if (title.material) addProblem(ctx, `El material de «${nameOf(clip)}» no viaja a Lottie.`)
  if (shape.photo) {
    if (shape.kind !== 'rect') {
      addProblem(ctx, `La foto dentro de la forma «${nameOf(clip)}» no viaja a Lottie: solo se incrusta en un rectángulo.`)
    } else {
      const layer = imageLayer(clip, start, ctx, shape.photo, { width: w, height: h }, titleBase(title))
      if (layer) return layer
    }
  }
  const box = pathBounds([contours[0]])
  const cw = box ? box.maxX - box.minX : w
  const ch = box ? box.maxY - box.minY : h
  const path = contourToPath(contours[0], 1, 1, Boolean(shape.smooth))
  const items = fillItems(title, shape, w, h, ctx, nameOf(clip))
  const transform = transformOf(clip, start, ctx.canvas, ctx.fr, titleBase(title))
  const group: LottieShapeItem = { ty: 'gr', nm: 'Grupo', it: [{ ty: 'sh', nm: 'Trazado', ks: { a: 0, k: path } }, ...items, { ty: 'tr', p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 }, sk: { a: 0, k: 0 }, sa: { a: 0, k: 0 } }] }
  ctx.counters.shapes++
  return layerBase(clip, start, ctx, {
    ty: 4,
    nm: nameOf(clip),
    ks: transformJson(transform),
    shapes: [group],
    masksProperties: masksOf(clip, Math.max(1, cw), Math.max(1, ch), ctx),
  })
}

function masksOf(clip: Clip, w: number, h: number, ctx: Context): LottieMask[] | undefined {
  const mask = clip.mask
  if (!mask) return undefined
  if (clip.maskKeys) addProblem(ctx, `La máscara animada de «${nameOf(clip)}» no viaja a Lottie.`)
  if (mask.more?.length) addProblem(ctx, `Las máscaras de más de «${nameOf(clip)}» no viajan a Lottie.`)
  if (mask.feather) addProblem(ctx, `El borde difuminado de la máscara de «${nameOf(clip)}» no viaja a Lottie.`)
  if (mask.shape === 'text' || mask.shape === 'half' || mask.shape === 'band' || mask.shape === 'star' || mask.shape === 'heart') {
    addProblem(ctx, `La máscara «${mask.shape}» de «${nameOf(clip)}» no viaja a Lottie.`)
    return undefined
  }
  const path = maskPath(mask, w, h)
  if (!path) {
    addProblem(ctx, `La máscara de «${nameOf(clip)}» no se pudo escribir en Lottie.`)
    return undefined
  }
  return [{ inv: Boolean(mask.invert), mode: mask.invert ? 's' : 'a', pt: { a: 0, k: path }, o: { a: 0, k: 100 }, x: { a: 0, k: 0 } }]
}

function textLayer(clip: Clip, title: Title, start: number, ctx: Context): LottieLayer {
  if (title.animIn || title.animOut || title.animLoop || title.animEmphasis || title.animators?.length) addProblem(ctx, `La animación de texto de «${nameOf(clip)}» no viaja a Lottie: el texto va quieto.`)
  if (title.gradient?.length) addProblem(ctx, `El degradado del texto «${nameOf(clip)}» no viaja a Lottie: se usa un color.`)
  if (title.extrude || title.echo || title.mark || title.perspective) addProblem(ctx, `El efecto 3D o la franja del texto «${nameOf(clip)}» no viajan a Lottie.`)
  if (title.propKeys) addProblem(ctx, `Los números animados del texto «${nameOf(clip)}» no viajan a Lottie.`)
  if (title.pathKeys) addProblem(ctx, `El trazado animado de «${nameOf(clip)}» no viaja a Lottie.`)
  const transform = transformOf(clip, start, ctx.canvas, ctx.fr, titleBase(title))
  const size = Math.max(1, title.size * ctx.canvas.height)
  const color = lottieColor(title.color)
  // En Lottie la justificación dice también dónde cae la posición: un texto sujeto por un borde va con ese borde.
  const justify = title.pin ? (title.pin === 'left' ? 0 : 1) : title.align === 'center' ? 2 : title.align === 'right' ? 1 : 0
  const document = {
    t: title.text,
    f: registerFont(ctx, title),
    s: size,
    fc: [color[0], color[1], color[2]],
    sc: [color[0], color[1], color[2]],
    sw: 0,
    j: justify,
    lh: size * (title.leading ?? 1.25),
    ls: (title.spacing ?? 0) * size,
    tr: 0,
  }
  ctx.counters.texts++
  return layerBase(clip, start, ctx, {
    ty: 5,
    nm: nameOf(clip),
    ks: transformJson(transform),
    t: { d: { k: [{ s: document, t: 0 }] }, a: [], p: {}, m: { g: 1, a: { a: 0, k: [0, 0] } } },
    masksProperties: masksOf(clip, ctx.canvas.width, ctx.canvas.height, ctx),
  })
}

function imageLayer(clip: Clip, start: number, ctx: Context, mediaId = clip.mediaId, display?: { width: number; height: number }, base = { x: 0.5, y: 0.5 }): LottieLayer | null {
  const image = ctx.media.image(mediaId)
  const size = ctx.media.size(mediaId)
  if (!image || !size) {
    addProblem(ctx, `La foto «${nameOf(clip)}» no se pudo leer para incrustarla: se omite.`)
    return null
  }
  if (clip.look?.crop?.some((v) => v > 0)) addProblem(ctx, `El recorte de la foto «${nameOf(clip)}» no viaja a Lottie: se ve entera.`)
  let assetId = ctx.imageIds.get(mediaId)
  if (!assetId) {
    assetId = `image_${ctx.imageIds.size}`
    ctx.imageIds.set(mediaId, assetId)
    ctx.assets.push({ id: assetId, w: image.width, h: image.height, p: `data:${image.mime};base64,${image.data}`, e: 1 })
  }
  const fitX = display ? display.width / image.width : clip.look?.fill ? Math.max(ctx.canvas.width / image.width, ctx.canvas.height / image.height) : Math.min(ctx.canvas.width / image.width, ctx.canvas.height / image.height)
  const fitY = display ? display.height / image.height : fitX
  const [from, to] = boundsOf(clip, start)
  const animated = Boolean(clip.keys?.length) || hasChannels(clip)
  const times = animated ? transformOf(clip, start, ctx.canvas, ctx.fr, base).times : [from, to]
  const poses = times.map((time) => fullPose(clip, sourceAt(clip, Math.max(0, Math.min(length(clip), time - start)))))
  const position = times.map((_, i) => [(base.x + poses[i].x) * ctx.canvas.width, (base.y + poses[i].y) * ctx.canvas.height, 0])
  const scale = times.map((_, i) => [fitX * poses[i].zoom * poses[i].scaleX * 100, fitY * poses[i].zoom * poses[i].scaleY * 100, 100])
  const rotation = times.map((_, i) => [poses[i].rotate])
  const opacity = times.map((_, i) => [Math.max(0, Math.min(1, poses[i].opacity)) * 100])
  const tangents = times.map((_, i) => (animated && i < times.length - 1 ? segmentOf(clip, 'x', sourceAt(clip, Math.max(0, Math.min(length(clip), times[i] - start)))) : null))
  ctx.counters.images++
  return layerBase(clip, start, ctx, {
    ty: 2,
    nm: nameOf(clip),
    refId: assetId,
    w: image.width,
    h: image.height,
    ks: {
      a: solid([image.width / 2, image.height / 2, 0]),
      p: staticOrKeyed(times, position, tangents, animated, ctx.fr),
      s: staticOrKeyed(times, scale, times.map((_, i) => (animated && i < times.length - 1 ? segmentOf(clip, 'zoom', sourceAt(clip, Math.max(0, Math.min(length(clip), times[i] - start)))) : null)), animated, ctx.fr),
      r: staticOrKeyed(times, rotation, times.map((_, i) => (animated && i < times.length - 1 ? segmentOf(clip, 'rotate', sourceAt(clip, Math.max(0, Math.min(length(clip), times[i] - start)))) : null)), animated, ctx.fr),
      o: staticOrKeyed(times, opacity, times.map((_, i) => (animated && i < times.length - 1 ? segmentOf(clip, 'opacity', sourceAt(clip, Math.max(0, Math.min(length(clip), times[i] - start)))) : null)), animated, ctx.fr),
    },
    masksProperties: masksOf(clip, image.width, image.height, ctx),
  })
}

function solidLayer(clip: Clip, start: number, ctx: Context): LottieLayer {
  const height = ctx.canvas.height
  const title: Title = { text: '', size: 0.1, color: '#000000', box: false, bold: false, align: 'center', x: 0.5, y: 0.5, flat: true, shape: { kind: 'rect', width: ctx.canvas.width / height, height: 1 } }
  return shapeLayer(clip, title, start, ctx) ?? (null as unknown as LottieLayer)
}

function layerBase(clip: Clip, start: number, ctx: Context, layer: Partial<LottieLayer> & Pick<LottieLayer, 'ty'>): LottieLayer {
  const [from, to] = boundsOf(clip, start)
  ctx.counters.layers++
  return {
    ...layer,
    ty: layer.ty,
    ind: ctx.counters.layers,
    nm: layer.nm ?? nameOf(clip),
    ip: round(from * ctx.fr),
    op: round(to * ctx.fr),
    st: 0,
    ...(clip.opacity !== undefined && clip.opacity < 1 ? { ks: { ...(layer.ks ?? {}), o: solid([Math.max(0, Math.min(1, clip.opacity)) * 100]) } } : {}),
  }
}

function reportFeatures(clip: Clip, start: number, ctx: Context): void {
  const name = nameOf(clip)
  if (clip.transition) addProblem(ctx, `La transición de «${name}» no viaja a Lottie.`)
  if (clip.filter) addProblem(ctx, `El filtro de «${name}» no viaja a Lottie.`)
  if (clip.effects?.length) addProblem(ctx, `Los efectos de «${name}» no viajan a Lottie.`)
  if (clip.color) addProblem(ctx, `La corrección de color de «${name}» no viaja a Lottie.`)
  if (clip.chroma) addProblem(ctx, `El croma de «${name}» no viaja a Lottie.`)
  if (clip.cutout?.on) addProblem(ctx, `El fondo quitado de «${name}» no viaja a Lottie.`)
  if (clip.behind) addProblem(ctx, `Pasar por detrás de una persona («${name}») no viaja a Lottie.`)
  if (clip.follow) addProblem(ctx, `La capa «${name}» sigue a otra: en Lottie irá en su sitio, sin seguirla.`)
  if (clip.matte) addProblem(ctx, `El recorte entre capas de «${name}» no viaja a Lottie.`)
  if (clip.motion) addProblem(ctx, `Las animaciones de clip de «${name}» no viajan a Lottie.`)
  // `motionBlur` lo enciende la aplicación sola en las capas con claves: solo cambia lo que se ve
  // cuando de verdad hay movimiento que difuminar. Si es una capa quieta, no se avisa.
  const blurAmount = clip.estela !== undefined ? Math.max(0, Math.min(6, clip.estela)) : clip.motionBlur ? 1 : 0
  if (blurAmount > 0 && (clip.keys?.length || hasChannels(clip))) addProblem(ctx, `El desenfoque de movimiento de «${name}» no viaja a Lottie.`)
  if (clip.blend) addProblem(ctx, `El modo de fusión de «${name}» no viaja a Lottie.`)
  if (clip.fx) addProblem(ctx, `Las propiedades añadidas de «${name}» no viajan a Lottie.`)
  if (clip.curve || (clip.speed ?? 1) !== 1) addProblem(ctx, `La velocidad cambiada de «${name}» no viaja a Lottie: se usa el tiempo normal.`)
  if (clip.corners) addProblem(ctx, `Las esquinas movidas de «${name}» no viajan a Lottie.`)
  if ('hidden' in clip && (clip as { hidden?: boolean }).hidden) addProblem(ctx, `La capa oculta «${name}» no se exporta.`)
  if (clip.orient) addProblem(ctx, `El giro automático de «${name}» no viaja a Lottie.`)
  if (clip.cam) addProblem(ctx, `La cámara de «${name}» no viaja a Lottie.`)
  void start
}

function compoundLayer(clip: Clip, start: number, ctx: Context): LottieLayer | null {
  if (!isCompound(clip) || !clip.inner) return null
  let id = ctx.precomps.get(clip.id)
  if (!id) {
    id = `precomp_${ctx.precomps.size}`
    ctx.precomps.set(clip.id, id)
    const inner = clip.inner
    const total = Math.max(0.05, innerDuration(inner))
    const asset: LottieAsset = { id, layers: buildLayers(inner.clips, inner.items, ctx, total, true) }
    ctx.assets.push(asset)
    ctx.counters.precomps++
  }
  const transform = transformOf(clip, start, ctx.canvas, ctx.fr, { x: 0.5, y: 0.5 })
  return layerBase(clip, start, ctx, {
    ty: 0,
    nm: nameOf(clip),
    refId: id,
    w: ctx.canvas.width,
    h: ctx.canvas.height,
    ks: transformJson(transform),
  })
}

/** Las capas de un compuesto, con su propio tiempo empezando en cero. */
function buildLayers(clips: Clip[], items: Item[], ctx: Context, total: number, nested: boolean): LottieLayer[] {
  const out: LottieLayer[] = []
  let start = 0
  for (const clip of clips) {
    const found = start
    start += length(clip)
    if (isGap(clip) || isBase(clip)) {
      out.push(solidLayer(clip, found, ctx))
      continue
    }
    if (clip.inner) {
      const layer = compoundLayer(clip, found, ctx)
      if (layer) out.push(layer)
      continue
    }
    if (clip.title) {
      reportFeatures(clip, found, ctx)
      if (clip.title.graphic) {
        addProblem(ctx, `La pieza «${nameOf(clip)}» está dibujada por código y no viaja a Lottie: se omite.`)
        continue
      }
      const made = clip.title.shape ? shapeLayer(clip, clip.title, found, ctx) : textLayer(clip, clip.title, found, ctx)
      if (made) out.push(made)
      continue
    }
    if (ctx.media.size(clip.mediaId)?.width && ctx.media.image(clip.mediaId) && !nested) {
      reportFeatures(clip, found, ctx)
      const layer = imageLayer(clip, found, ctx)
      if (layer) out.push(layer)
      continue
    }
    if (isBase(clip) || isGap(clip)) out.push(solidLayer(clip, found, ctx))
    else addProblem(ctx, `El video o sonido «${nameOf(clip)}» no lo puede reproducir Lottie: se omite.`)
  }
  // Lo conectado va encima de la principal, de abajo arriba.
  for (const item of [...items].sort((a, b) => a.lane - b.lane || a.at - b.at)) {
    if (item.lane < 0) {
      addProblem(ctx, `El sonido «${nameOf(item)}» no viaja a Lottie.`)
      continue
    }
    if (item.hidden) continue
    if (item.at >= total - 0.001) continue
    if (item.inner) {
      const layer = compoundLayer(item, item.at, ctx)
      if (layer) out.push(layer)
      continue
    }
    if (item.title) {
      reportFeatures(item, item.at, ctx)
      if (item.title.graphic) {
        addProblem(ctx, `La pieza «${nameOf(item)}» está dibujada por código y no viaja a Lottie: se omite.`)
        continue
      }
      const made = item.title.shape ? shapeLayer(item, item.title, item.at, ctx) : textLayer(item, item.title, item.at, ctx)
      if (made) out.push(made)
      continue
    }
    if (ctx.media.size(item.mediaId)?.width && ctx.media.image(item.mediaId)) {
      reportFeatures(item, item.at, ctx)
      const layer = imageLayer(item, item.at, ctx)
      if (layer) out.push(layer)
      continue
    }
    addProblem(ctx, `El video o sonido «${nameOf(item)}» no lo puede reproducir Lottie: se omite.`)
  }
  return out.reverse()
}

/** Convierte el proyecto o las capas elegidas en un Lottie. */
export function exportLottie(options: LottieExportOptions): LottieExport {
  const fr = options.fps && options.fps > 0 ? options.fps : 30
  const ctx: Context = {
    canvas: options.canvas,
    fr,
    media: options.media,
    problems: [],
    assets: [],
    imageIds: new Map(),
    fonts: new Map(),
    counters: { layers: 0, shapes: 0, texts: 0, images: 0, precomps: 0 },
    precomps: new Map(),
  }
  const only = options.only
  const clips = only ? options.clips.filter((c) => only.has(c.id)) : options.clips
  const items = only ? options.items.filter((i) => only.has(i.id)) : options.items
  const total = Math.max(0.05, ...clips.map((c) => length(c)), ...items.filter((i) => i.lane > 0).map((i) => i.at + length(i)))
  const layers = buildLayers(clips, items, ctx, total, false)
  const json: LottieAnimation = {
    v: '5.12.2',
    fr,
    ip: 0,
    op: Math.max(1, Math.round(total * fr)),
    w: Math.round(options.canvas.width),
    h: Math.round(options.canvas.height),
    nm: options.name ?? 'Prime Cut Pro',
    ddd: 0,
    assets: ctx.assets,
    fonts: { list: [...ctx.fonts.values()] },
    layers,
    markers: [],
  }
  return {
    json,
    problems: unique(ctx.problems),
    layers: layers.length,
    shapes: ctx.counters.shapes,
    texts: ctx.counters.texts,
    images: ctx.counters.images,
    precomps: ctx.counters.precomps,
  }
}

export const LOTTIE_EXPORT_LIMITS = { maxLayers: 2000 } as const
