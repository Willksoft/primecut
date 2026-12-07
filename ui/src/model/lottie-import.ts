/**
 * Leer un Lottie (.json o .lottie) como capas editables. Es un archivo de fuera: no se ejecuta
 * nada, no se cargan direcciones externas, y el tamaño y el número de capas tienen tope. Lo que
 * no se puede convertir se dice en `avisos`; nunca se pierde en silencio.
 */
import type { Item } from './connected.ts'
import { COMPOUND } from './compound.ts'
import { bezierAt, type Bezier, type Pose } from './keyframes.ts'
import type { LottieAnimation, LottieAsset, LottieLayer, LottieTextDocument } from './lottie-types.ts'
import type { Mask } from './mask.ts'
import { newClip } from './timeline.ts'
import { TITLE, type Title } from './title.ts'
import type { SvgContour, SvgHandle, SvgPoint } from './svg-path.ts'
import { normalizeContours, pathBounds } from './svg-path.ts'

export interface LottieImportOptions {
  /** Ancho entre alto del cuadro de destino (16/9 si no se dice). */
  aspect?: number
  /** Cuánto del cuadro ocupa como mucho (0,98 si no se dice). */
  margin?: number
  maxLayers?: number
  maxImages?: number
  maxImageBytes?: number
}

export interface LottieImage {
  id: string
  name: string
  mime: string
  base64: string
}

export interface LottieImport {
  width: number
  height: number
  duration: number
  fps: number
  items: Item[]
  images: LottieImage[]
  warnings: string[]
}

type Obj = Record<string, unknown>
type Contour = SvgContour

const MAX_LAYERS = 2000
const MAX_IMAGES = 120
const MAX_IMAGE_BYTES = 4_000_000
const MAX_DEPTH = 8
const K = 0.5522847498

const isObj = (value: unknown): value is Obj => typeof value === 'object' && value !== null && !Array.isArray(value)
const obj = (value: unknown): Obj | undefined => (isObj(value) ? value : undefined)
const arr = (value: unknown): unknown[] => (Array.isArray(value) ? value : [])
const n = (value: unknown, fallback = 0): number => (typeof value === 'number' && Number.isFinite(value) ? value : fallback)
const txt = (value: unknown, fallback = ''): string => (typeof value === 'string' ? value : fallback)
const bool = (value: unknown): boolean => value === true || value === 1
const round = (value: number) => Math.round(value * 1e4) / 1e4

/** ¿Este JSON es un Lottie? */
export function looksLikeLottie(value: unknown): boolean {
  const root = obj(value)
  if (!root) return false
  return n(root.fr) > 0 && n(root.w) > 0 && n(root.h) > 0 && Array.isArray(root.layers) && (typeof root.v === 'string' || typeof root.ip === 'number')
}

// ---------- valores y curvas ----------

interface Key {
  t: number
  s: number[]
  e?: number[]
  curve?: Bezier
  to?: [number, number]
  ti?: [number, number]
  hold: boolean
}

interface Prop {
  animated: boolean
  value: number[]
  keys: Key[]
}

const numbers = (value: unknown): number[] => (typeof value === 'number' ? [value] : Array.isArray(value) && value.every((v) => typeof v === 'number') ? value : [])
const handle = (value: unknown): [number, number] | undefined => {
  const found = obj(value)
  if (!found) return undefined
  const x = Array.isArray(found.x) ? n(found.x[0]) : n(found.x)
  const y = Array.isArray(found.y) ? n(found.y[0]) : n(found.y)
  return [x, y]
}

function propOf(value: unknown, fr: number): Prop {
  const found = obj(value)
  if (!found) return { animated: false, value: [], keys: [] }
  const raw = found.k
  if (!Array.isArray(raw) || !raw.some((entry) => isObj(entry) && typeof (entry as Obj).t === 'number')) {
    const list = numbers(raw)
    return { animated: false, value: list.length ? list : numbers(found), keys: [] }
  }
  const keys: Key[] = raw.flatMap((entry): Key[] => {
    const key = obj(entry)
    if (!key) return []
    const s = numbers(key.s)
    const e = numbers(key.e)
    const o = handle(key.o)
    const i = handle(key.i)
    return [{
      t: n(key.t) / Math.max(1, fr),
      s,
      ...(e.length ? { e } : {}),
      ...(o && i ? { curve: [o[0], o[1], i[0], i[1]] as Bezier } : {}),
      ...(Array.isArray(key.to) && numbers(key.to).length >= 2 ? { to: [n((key.to as unknown[])[0]), n((key.to as unknown[])[1])] as [number, number] } : {}),
      ...(Array.isArray(key.ti) && numbers(key.ti).length >= 2 ? { ti: [n((key.ti as unknown[])[0]), n((key.ti as unknown[])[1])] as [number, number] } : {}),
      hold: bool(key.h),
    }]
  }).sort((a, b) => a.t - b.t)
  return { animated: keys.length > 1, value: keys[0]?.s ?? [], keys }
}

const atKey = (keys: Key[], index: number): number[] => (keys[index]?.s.length ? keys[index].s : keys[index]?.e ?? keys[Math.max(0, index - 1)]?.s ?? [])

/** El valor de una propiedad en un segundo de la composición. */
function propAt(prop: Prop | undefined, time: number): number[] {
  if (!prop) return []
  if (!prop.animated || !prop.keys.length) return prop.value
  const keys = prop.keys
  const next = keys.findIndex((key) => key.t > time)
  if (next === 0) return keys[0].s
  if (next < 0) return atKey(keys, keys.length - 1)
  const [a, b] = [keys[next - 1], keys[next]]
  if (a.hold) return a.s
  const raw = Math.max(0, Math.min(1, (time - a.t) / Math.max(1e-6, b.t - a.t)))
  const eased = a.curve ? bezierAt(a.curve, raw) : raw
  const left = a.s
  const right = (a.e ?? b.s).length ? (a.e ?? b.s) : b.s
  return left.map((from, i) => {
    const end = right[i] ?? from
    return from + (end - from) * eased
  })
}

interface Side {
  prop: Prop
}

const windowLike = (found: Obj): boolean => found.s === true || (obj(found.x) !== undefined && obj(found.y) !== undefined)

function pointProp(value: unknown, fr: number): { x: Side; y: Side } {
  const found = obj(value)
  if (found && windowLike(found)) return { x: { prop: propOf(found.x, fr) }, y: { prop: propOf(found.y, fr) } }
  const one = propOf(value, fr)
  const axis = (index: number): Prop => ({
    animated: one.animated,
    value: [index === 0 ? one.value[0] ?? 0 : one.value[1] ?? one.value[0] ?? 0],
    keys: one.keys.map((key) => ({ ...key, s: [key.s[index] ?? 0], e: key.e ? [key.e[index] ?? 0] : undefined })),
  })
  return { x: { prop: axis(0) }, y: { prop: axis(1) } }
}

interface Transform {
  anchor: { x: Side; y: Side }
  position: { x: Side; y: Side }
  scale: { x: Side; y: Side }
  rotation: Side
  opacity: Side
}

function transformOf(value: unknown, fr: number): Transform {
  const ks = obj(value) ?? {}
  const anchor = pointProp(ks.a, fr)
  const position = pointProp(ks.p, fr)
  const scale = pointProp(ks.s, fr)
  for (const side of [scale.x, scale.y]) {
    side.prop = {
      animated: side.prop.animated,
      value: side.prop.value.map((v) => v / 100),
      keys: side.prop.keys.map((key) => ({ ...key, s: key.s.map((v) => v / 100), e: key.e?.map((v) => v / 100) })),
    }
  }
  return { anchor, position, scale, rotation: { prop: propOf(ks.r, fr) }, opacity: { prop: propOf(ks.o, fr) } }
}

// ---------- matrices ----------

type Matrix = [number, number, number, number, number, number]
const identity: Matrix = [1, 0, 0, 1, 0, 0]
const mul = (a: Matrix, b: Matrix): Matrix => [
  a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1],
  a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3],
  a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5],
]
const applyMatrix = (m: Matrix, point: [number, number]): [number, number] => [m[0] * point[0] + m[2] * point[1] + m[4], m[1] * point[0] + m[3] * point[1] + m[5]]
const rotationMatrix = (degrees: number): Matrix => {
  const a = (degrees * Math.PI) / 180
  return [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]
}

function ownMatrix(transform: Transform, time: number): Matrix {
  const [ax, ay] = [propAt(transform.anchor.x.prop, time)[0] ?? 0, propAt(transform.anchor.y.prop, time)[0] ?? 0]
  const [px, py] = [propAt(transform.position.x.prop, time)[0] ?? 0, propAt(transform.position.y.prop, time)[0] ?? 0]
  const [sx, sy] = [propAt(transform.scale.x.prop, time)[0] ?? 1, propAt(transform.scale.y.prop, time)[0] ?? 1]
  const rotation = propAt(transform.rotation.prop, time)[0] ?? 0
  return mul(mul(mul([1, 0, 0, 1, px, py], rotationMatrix(rotation)), [sx, 0, 0, sy, 0, 0]), [1, 0, 0, 1, -ax, -ay])
}

// ---------- figuras ----------

function rectContour(cx: number, cy: number, w: number, h: number, radius = 0): Contour {
  const r = Math.max(0, Math.min(radius, Math.abs(w) / 2, Math.abs(h) / 2))
  if (!r) return { points: [[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]], handles: [null, null, null, null], closed: true }
  const k = r * K
  return {
    points: [[cx - w / 2 + r, cy - h / 2], [cx + w / 2 - r, cy - h / 2], [cx + w / 2, cy - h / 2 + r], [cx + w / 2, cy + h / 2 - r], [cx + w / 2 - r, cy + h / 2], [cx - w / 2 + r, cy + h / 2], [cx - w / 2, cy + h / 2 - r], [cx - w / 2, cy - h / 2 + r]],
    handles: [[-k, 0, 0, 0], [0, 0, k, 0], [0, -k, 0, 0], [0, 0, 0, k], [k, 0, 0, 0], [0, 0, -k, 0], [0, k, 0, 0], [0, 0, 0, -k]],
    closed: true,
  }
}

function ellipseContour(cx: number, cy: number, rx: number, ry: number): Contour {
  const [kx, ky] = [Math.abs(rx) * K, Math.abs(ry) * K]
  return { points: [[cx, cy - ry], [cx + rx, cy], [cx, cy + ry], [cx - rx, cy]], handles: [[-kx, 0, kx, 0], [0, -ky, 0, ky], [kx, 0, -kx, 0], [0, ky, 0, -ky]], closed: true }
}

function starContour(cx: number, cy: number, points: number, outer: number, inner: number, rotation: number, star = true): Contour {
  const count = Math.max(3, Math.min(100, Math.round(points)))
  const total = star ? count * 2 : count
  const out: SvgPoint[] = []
  for (let i = 0; i < total; i++) {
    const angle = ((rotation - 90) * Math.PI) / 180 + (i / total) * Math.PI * 2
    const r = star && i % 2 ? inner : outer
    out.push([cx + Math.cos(angle) * r, cy + Math.sin(angle) * r])
  }
  return { points: out, handles: out.map(() => null), closed: true }
}

function lottiePath(value: unknown): Contour[] {
  const path = obj(obj(value)?.k)
  if (!path) return []
  const vertices = arr(path.v)
  const incoming = arr(path.i)
  const outgoing = arr(path.o)
  const points: SvgPoint[] = vertices.flatMap((v) => (Array.isArray(v) && v.length >= 2 ? [[n(v[0]), n(v[1])] as SvgPoint] : []))
  if (!points.length) return []
  const handles: SvgHandle[] = points.map((_, i) => {
    const into = arr(incoming[i])
    const out = arr(outgoing[i])
    return [n(into[0]), n(into[1]), n(out[0]), n(out[1])]
  })
  return [{ points, handles, closed: bool(path.c) }]
}

function transformContour(contour: Contour, m: Matrix): Contour {
  const p = (v: SvgPoint): SvgPoint => { const [x, y] = applyMatrix(m, v); return [round(x), round(y)] }
  const h = (v: SvgHandle): SvgHandle => (v ? [m[0] * v[0] + m[2] * v[1], m[1] * v[0] + m[3] * v[1], m[0] * v[2] + m[2] * v[3], m[1] * v[2] + m[3] * v[3]] : null)
  return { points: contour.points.map(p), handles: contour.handles.map(h), closed: contour.closed }
}

interface ShapeRead {
  contours: Contour[]
  fill?: string
  color2?: string
  gradient?: 'linear' | 'radial'
  /** Grados del degradado lineal, sacados de sus puntos s/e. */
  angle?: number
  stroke?: string
  strokeWidth: number
  fillRule: 'nonzero' | 'evenodd'
  warnings: string[]
}

const hex = (color: number[]): string => {
  const part = (i: number) => Math.max(0, Math.min(255, Math.round((color[i] ?? 0) * 255))).toString(16).padStart(2, '0')
  return `#${part(0)}${part(1)}${part(2)}${color.length > 3 && color[3] < 0.999 ? part(3) : ''}`
}

function colorOf(value: unknown): number[] {
  const found = obj(value)
  const raw = Array.isArray(found?.k) ? found.k : numbers(found?.k ?? value)
  return raw.map((v) => n(v))
}

function readShapes(items: unknown[], fr: number): ShapeRead {
  const warnings: string[] = []
  const contours: Contour[] = []
  let fill: string | undefined
  let color2: string | undefined
  let gradient: 'linear' | 'radial' | undefined
  let angle: number | undefined
  let stroke: string | undefined
  let strokeWidth = 0
  let fillRule: 'nonzero' | 'evenodd' = 'nonzero'
  const pointAt = (value: unknown): [number, number] => {
    const one = pointProp(value, fr)
    return [propAt(one.x.prop, 0)[0] ?? 0, propAt(one.y.prop, 0)[0] ?? 0]
  }
  const walk = (list: unknown[], parent: Matrix, depth = 0): void => {
    if (depth > 12) return
    for (const entry of list) {
      const item = obj(entry)
      if (!item) continue
      const ty = txt(item.ty)
      if (ty === 'gr') {
        // La transformación del grupo es el último `tr` de dentro, no una propiedad del grupo.
        const items = arr(item.it).map((one) => obj(one)).filter((one): one is Obj => Boolean(one))
        const transform = items.find((one) => txt(one.ty) === 'tr')
        const local = transform ? ownMatrix(transformOf(transform, fr), 0) : identity
        walk(arr(item.it), mul(parent, local), depth + 1)
        continue
      }
      // El `tr` ya se aplicó con su grupo: no es una forma que no se sepa convertir.
      if (ty === 'tr') continue
      const world = parent
      if (ty === 'sh') {
        for (const contour of lottiePath(item.ks)) contours.push(transformContour(contour, world))
        continue
      }
      if (ty === 'rc') {
        const p = pointProp(item.p, fr)
        const size = propOf(item.s, fr)
        const x = propAt(p.x.prop, 0)[0] ?? 0
        const y = propAt(p.y.prop, 0)[0] ?? 0
        const w = propAt(size, 0)[0] ?? n(item.w)
        const h = propAt(size, 0)[1] ?? n(item.h)
        const r = propAt(propOf(item.r, fr), 0)[0] ?? 0
        if (w && h) contours.push(transformContour(rectContour(x, y, w, h, r), world))
        continue
      }
      if (ty === 'el') {
        const p = pointProp(item.p, fr)
        const size = propOf(item.s, fr)
        const x = propAt(p.x.prop, 0)[0] ?? 0
        const y = propAt(p.y.prop, 0)[0] ?? 0
        const w = propAt(size, 0)[0] ?? n(item.w)
        const h = propAt(size, 0)[1] ?? n(item.h)
        if (w && h) contours.push(transformContour(ellipseContour(x, y, w / 2, h / 2), world))
        continue
      }
      if (ty === 'sr') {
        const p = pointProp(item.p, fr)
        const x = propAt(p.x.prop, 0)[0] ?? 0
        const y = propAt(p.y.prop, 0)[0] ?? 0
        const count = propAt(propOf(item.pt, fr), 0)[0] ?? 5
        const outer = propAt(propOf(item.or, fr), 0)[0] ?? 0
        const star = n(item.sy) !== 2
        const inner = star ? (propAt(propOf(item.ir, fr), 0)[0] ?? outer) : outer
        const rotation = propAt(propOf(item.r, fr), 0)[0] ?? 0
        contours.push(transformContour(starContour(x, y, count, Math.max(outer, inner), Math.min(outer, inner), rotation, star), world))
        continue
      }
      if (ty === 'fl') {
        if (fill === undefined) fill = hex(colorOf(item.c))
        fillRule = n(item.r) === 2 ? 'evenodd' : 'nonzero'
        continue
      }
      if (ty === 'gf') {
        const stops = obj(obj(item.g)?.k)?.k
        const list = Array.isArray(stops) ? stops.map((v) => n(v)) : []
        const step = list.length >= 10 && list.length % 5 === 0 ? 5 : 4
        if (list.length >= step * 2) {
          fill = hex(list.slice(1, step))
          color2 = hex(list.slice(list.length - step + 1))
          gradient = n(item.t) === 2 ? 'radial' : 'linear'
          if (gradient === 'linear') {
            const [sx, sy] = pointAt(item.s)
            const [ex, ey] = pointAt(item.e)
            // La dirección se gira como el grupo; el ángulo se cuenta desde +x.
            const dx = world[0] * (ex - sx) + world[2] * (ey - sy)
            const dy = world[1] * (ex - sx) + world[3] * (ey - sy)
            if (Math.hypot(dx, dy) > 1e-6) angle = Math.round((((Math.atan2(dy, dx) * 180) / Math.PI) % 360 + 360) % 360 * 1e4) / 1e4
          }
        } else warnings.push('Un degradado de la forma no se pudo leer; se usa un color.')
        continue
      }
      if (ty === 'st') {
        stroke = hex(colorOf(item.c))
        strokeWidth = (propAt(propOf(item.w, fr), 0)[0] ?? n(item.w))
        continue
      }
      if (ty === 'tm') warnings.push('El recorte de un trazado (trim) no se convierte; la forma se ve entera.')
      else if (ty === 'rp') warnings.push('El repetidor de una forma no se convierte.')
      else if (!['gr', 'sh', 'rc', 'el', 'sr'].includes(ty)) warnings.push(`La forma «${ty}» no se convierte.`)
    }
  }
  walk(items, identity)
  return { contours, fill, color2, gradient, angle, stroke, strokeWidth: Math.max(0.0005, strokeWidth), fillRule, warnings }
}

// ---------- textos ----------

function textDocument(layer: LottieLayer): LottieTextDocument | undefined {
  const found = obj(layer.t)
  const list = obj(found?.d)?.k
  const first = arr(list)[0]
  return obj(obj(first)?.s) as LottieTextDocument | undefined
}

const FONT_IDS: Record<string, string> = {
  inter: 'inter', 'dm sans': 'dm', arial: 'arial', helvetica: 'arial', georgia: 'georgia', times: 'georgia', impact: 'impact',
  bahnschrift: 'bahnschrift', consolas: 'consolas', courier: 'consolas', segoe: 'segoe',
}

function fontFor(family: string | undefined): string | undefined {
  const wanted = (family ?? '').toLowerCase()
  for (const [name, id] of Object.entries(FONT_IDS)) if (wanted.includes(name)) return id
  return family?.trim() ? `sys:${family.trim()}` : undefined
}

// ---------- la conversión ----------

interface Scope {
  layers: Map<number, LottieLayer>
  fr: number
  ip: number
}

interface FontInfo {
  family: string
  style: string
  weight?: number
}

class Reader {
  readonly warnings: string[] = []
  readonly images: LottieImage[] = []
  private readonly imageAssets = new Map<string, { image: LottieImage; width: number; height: number }>()
  private readonly assets = new Map<string, LottieAsset>()
  private readonly fonts = new Map<string, FontInfo>()
  private readonly opts: Required<Pick<LottieImportOptions, 'aspect' | 'margin' | 'maxLayers' | 'maxImages' | 'maxImageBytes'>>
  private count = 0
  private canvas = { width: 1920, height: 1080 }
  private scale = 1
  private scope: Scope = { layers: new Map(), fr: 30, ip: 0 }
  private imageIndex = 0

  constructor(root: LottieAnimation, options: LottieImportOptions) {
    this.opts = {
      aspect: options.aspect && options.aspect > 0 ? options.aspect : 16 / 9,
      margin: Math.max(0.1, Math.min(1, options.margin ?? 1)),
      maxLayers: Math.min(options.maxLayers ?? MAX_LAYERS, MAX_LAYERS),
      maxImages: Math.min(options.maxImages ?? MAX_IMAGES, MAX_IMAGES),
      maxImageBytes: Math.min(options.maxImageBytes ?? MAX_IMAGE_BYTES, MAX_IMAGE_BYTES),
    }
    const fr = Math.max(1, n(root.fr, 30))
    this.canvas = { width: Math.max(1, n(root.w, 1920)), height: Math.max(1, n(root.h, 1080)) }
    this.scale = this.opts.margin * Math.min(1, this.canvas.width / this.canvas.height / this.opts.aspect)
    this.scope = { layers: new Map(), fr, ip: n(root.ip) }
    for (const layer of root.layers) if (isObj(layer)) this.scope.layers.set(n(layer.ind), layer as LottieLayer)
    for (const font of arr(obj(root.fonts)?.list)) {
      const found = obj(font)
      if (!found) continue
      const key = txt(found.fName) || txt(found.fFamily)
      if (!key) continue
      const weight = n(found.fWeight, 0)
      this.fonts.set(key, { family: txt(found.fFamily) || key, style: txt(found.fStyle), ...(weight ? { weight } : {}) })
    }
    for (const asset of arr(root.assets)) {
      const found = obj(asset)
      if (!found) continue
      const id = txt(found.id)
      if (!id) continue
      if (Array.isArray(found.layers)) this.assets.set(id, found as unknown as LottieAsset)
      else if (found.p !== undefined) this.readImage(found as unknown as LottieAsset)
    }
  }

  private warn(message: string): void {
    if (!this.warnings.includes(message)) this.warnings.push(message)
  }

  private readImage(asset: LottieAsset): void {
    const id = txt(asset.id)
    const data = txt(asset.p)
    const ref = /^data:(image\/(?:png|jpe?g|webp|gif));base64,([A-Za-z0-9+/=\s]+)$/i.exec(data)
    if (!ref) {
      this.warn(`La imagen «${id}» viene de fuera; por seguridad no se carga.`)
      return
    }
    if (this.images.length >= this.opts.maxImages) {
      this.warn('El Lottie trae más imágenes de las que se admiten; el resto se omite.')
      return
    }
    const clean = ref[2].replace(/\s+/g, '')
    if (clean.length * 0.75 > this.opts.maxImageBytes) {
      this.warn(`La imagen «${id}» es demasiado grande; se omite.`)
      return
    }
    const image: LottieImage = { id: `lottie-img:${this.imageIndex++}`, name: id || 'imagen', mime: ref[1].toLowerCase().replace('jpg', 'jpeg'), base64: clean }
    this.images.push(image)
    this.imageAssets.set(id, { image, width: n(asset.w, 1), height: n(asset.h, 1) })
  }

  private matrix(layer: LottieLayer, time: number, depth = 0): Matrix {
    const own = ownMatrix(transformOf(layer.ks, this.scope.fr), time)
    const parent = layer.parent !== undefined ? this.scope.layers.get(layer.parent) : undefined
    return parent && depth < 12 ? mul(this.matrix(parent, time, depth + 1), own) : own
  }

  private opacity(layer: LottieLayer, time: number, depth = 0): number {
    const own = (propAt(transformOf(layer.ks, this.scope.fr).opacity.prop, time)[0] ?? 100) / 100
    const parent = layer.parent !== undefined ? this.scope.layers.get(layer.parent) : undefined
    return parent && depth < 12 ? own * this.opacity(parent, time, depth + 1) : own
  }

  private at(layer: LottieLayer, time: number, localCenter: [number, number]): { center: [number, number]; scale: number; rotation: number; opacity: number; scaleX: number; scaleY: number } {
    const matrix = this.matrix(layer, time)
    const center = applyMatrix(matrix, localCenter)
    const scaleX = Math.hypot(matrix[0], matrix[1])
    const scaleY = Math.hypot(matrix[2], matrix[3])
    return { center, scale: (scaleX + scaleY) / 2, rotation: (Math.atan2(matrix[1], matrix[0]) * 180) / Math.PI, opacity: this.opacity(layer, time), scaleX, scaleY }
  }

  private poseAt(layer: LottieLayer, time: number, localCenter: [number, number]): Pose & { scaleX: number; scaleY: number; center: [number, number] } {
    const at = this.at(layer, time, localCenter)
    return { x: 0, y: 0, zoom: at.scale, rotate: at.rotation, opacity: at.opacity, scaleX: at.scaleX, scaleY: at.scaleY, center: at.center }
  }

  private keyTimes(layer: LottieLayer): number[] {
    const transform = transformOf(layer.ks, this.scope.fr)
    const times = new Set<number>()
    for (const side of [transform.position.x, transform.position.y, transform.scale.x, transform.scale.y, transform.rotation, transform.opacity, transform.anchor.x, transform.anchor.y])
      for (const key of side.prop.keys) times.add(key.t)
    return [...times].sort((a, b) => a - b)
  }

  private layerItem(layer: LottieLayer, start: number, duration: number, title: Title, extra: Partial<Item> = {}): Item {
    return { ...newClip(TITLE, 3600), from: 0, to: Math.max(0.02, round(duration)), muted: true, at: Math.max(0, round(start)), lane: 1, name: txt(layer.nm) || undefined, title, ...extra }
  }

  private fx(center: [number, number]): number {
    return 0.5 + (center[0] - this.canvas.width / 2) * this.scale / this.canvas.width
  }
  private fy(center: [number, number]): number {
    return 0.5 + (center[1] - this.canvas.height / 2) * this.scale / this.canvas.height
  }

  /** La curva del tramo que empieza en ese instante (la del movimiento manda). */
  private curveAt(layer: LottieLayer, time: number): Bezier | undefined {
    const transform = transformOf(layer.ks, this.scope.fr)
    for (const side of [transform.position.x, transform.position.y, transform.scale.x, transform.scale.y, transform.rotation, transform.opacity]) {
      const keys = side.prop.keys
      const next = keys.findIndex((key) => key.t > time + 1e-6)
      const index = next < 0 ? keys.length - 1 : Math.max(0, next - 1)
      if (keys[index]?.curve) return keys[index].curve
    }
    return undefined
  }

  /** Todas las claves de su colocación se quedan quietas hasta la siguiente (h = 1): es «mantener». */
  private allHeld(layer: LottieLayer): boolean {
    const transform = transformOf(layer.ks, this.scope.fr)
    const keys = [transform.position.x, transform.position.y, transform.scale.x, transform.scale.y, transform.rotation, transform.opacity].flatMap((side) => side.prop.keys.slice(0, -1))
    return keys.length > 0 && keys.every((key) => key.hold)
  }

  /** La curva espacial del movimiento, si la trae. */
  private spatialAt(layer: LottieLayer, time: number): [number, number, number, number] | undefined {
    const keys = transformOf(layer.ks, this.scope.fr).position.x.prop.keys
    const next = keys.findIndex((key) => key.t > time + 1e-6)
    const index = next < 0 ? keys.length - 1 : Math.max(0, next - 1)
    const key = keys[index]
    if (!key?.to && !key?.ti) return undefined
    return [(key.to?.[0] ?? 0) / this.canvas.width, (key.to?.[1] ?? 0) / this.canvas.height, (key.ti?.[0] ?? 0) / this.canvas.width, (key.ti?.[1] ?? 0) / this.canvas.height]
  }

  /** Pone la colocación de la capa: quieta, en su sitio, o con claves. */
  private place(item: Item, title: Title, layer: LottieLayer, localCenter: [number, number], duration: number, shape: boolean, start: number): void {
    // Las claves de Lottie van en segundos de la composición; las del proyecto, desde el
    // principio de la capa. El principio de la capa, en el tiempo de su composición, es
    // `ips + start`; se recorta el tramo de la capa y se resta ese instante.
    const begin = this.scope.ip / this.scope.fr + start
    const keyed = this.keyTimes(layer).filter((time) => time >= begin - 1e-4 && time <= begin + duration + 1e-4)
    const times = [...new Set([begin, ...keyed])].sort((a, b) => a - b)
    const animated = times.length > 1
    if (!animated) {
      const pose = this.poseAt(layer, begin, localCenter)
      title.x = this.fx(pose.center)
      title.y = this.fy(pose.center)
      item.look = { ...(item.look ?? {}), zoom: pose.zoom, rotate: pose.rotate, scaleX: pose.scaleX, scaleY: pose.scaleY }
      item.opacity = pose.opacity
      if (Math.abs(pose.scaleX - pose.scaleY) > 0.001) this.warn(`La capa «${txt(layer.nm, 'sin nombre')}» tiene escala no uniforme; se usa la media.`)
      return
    }
    const values = times.map((time) => this.poseAt(layer, time, localCenter))
    const baseX = shape ? 0.5 : this.fx(values[0].center)
    const baseY = shape ? 0.5 : this.fy(values[0].center)
    title.x = baseX
    title.y = baseY
    item.keys = times.map((time, i) => {
      const pose = values[i]
      const curve = this.curveAt(layer, time)
      const path = this.spatialAt(layer, time)
      return { at: round(time - begin), x: this.fx(pose.center) - baseX, y: this.fy(pose.center) - baseY, zoom: pose.zoom, rotate: pose.rotate, opacity: pose.opacity, ...(curve ? { curve } : {}), ...(path ? { path } : {}) }
    })
    item.keyEase = this.allHeld(layer) ? 'hold' : 'smooth'
  }

  private localCenter(shape: ShapeRead | undefined, asset?: { width: number; height: number }): [number, number] {
    if (shape?.contours.length) {
      const box = pathBounds(shape.contours)
      return box ? [(box.minX + box.maxX) / 2, (box.minY + box.maxY) / 2] : [0, 0]
    }
    return asset ? [asset.width / 2, asset.height / 2] : [0, 0]
  }

  private maskOf(layer: LottieLayer, content: { width: number; height: number }, center: [number, number]): Mask | undefined {
    const masks = arr(layer.masksProperties)
    if (!masks.length) return undefined
    if (masks.length > 1) this.warn(`La capa «${txt(layer.nm, 'sin nombre')}» tiene ${masks.length} máscaras: se usa la primera.`)
    const mask = obj(masks[0])
    if (!mask) return undefined
    if (n(obj(mask.x)?.k) > 0) this.warn('El borde difuminado de una máscara no se convierte.')
    const contours = lottiePath(mask.pt)
    const box = pathBounds(contours)
    if (!box) return undefined
    const width = Math.max(1e-4, box.maxX - box.minX)
    const height = Math.max(1e-4, box.maxY - box.minY)
    const normalized = normalizeContours(contours, box)
    const contour = normalized.contours[0]
    if (obj(mask.pt)?.a === 1) this.warn('Una máscara animada se convierte en su primer valor: la forma no se recorta en movimiento.')
    return {
      shape: 'free',
      x: 0.5 + ((box.minX + box.maxX) / 2 - center[0]) / Math.max(1e-6, content.width),
      y: 0.5 + ((box.minY + box.maxY) / 2 - center[1]) / Math.max(1e-6, content.height),
      width: width / Math.max(1e-6, content.width),
      height: height / Math.max(1e-6, content.height),
      turn: 0,
      feather: 0,
      round: 0,
      points: contour.points,
      ...(contour.handles.some(Boolean) ? { smooth: true } : {}),
    }
  }

  private layer(layer: LottieLayer, at: number, depth: number): Item[] {
    if (this.count++ >= this.opts.maxLayers) {
      this.warn(`El Lottie trae más de ${this.opts.maxLayers} capas; el resto se omite.`)
      return []
    }
    if (depth > MAX_DEPTH) {
      this.warn('El Lottie está anidado demasiado hondo; se deja de leer ahí.')
      return []
    }
    if (Array.isArray(layer.ef) && layer.ef.length) this.warn(`Los efectos de «${txt(layer.nm, 'una capa')}» no se convierten.`)
    if (layer.x !== undefined) this.warn(`La expresión de «${txt(layer.nm, 'una capa')}» no se ejecuta: se usa el valor guardado.`)
    if (layer.parent !== undefined) this.warn('El emparentado se convierte en las claves de cada capa (aplanado).')
    const start = (n(layer.ip) - this.scope.ip) / this.scope.fr
    const duration = Math.max(0.02, (n(layer.op) - n(layer.ip)) / this.scope.fr)
    const ty = n(layer.ty)
    if (ty === 6) {
      this.warn(`El audio «${txt(layer.nm, 'sin nombre')}» no se convierte.`)
      return []
    }
    if (ty === 3) {
      const title = emptyTitle()
      const item = this.layerItem(layer, at + start, duration, title)
      item.hidden = true
      this.place(item, title, layer, [0, 0], duration, false, at + start)
      return [item]
    }
    if (ty === 4) return this.shapeLayer(layer, at + start, duration)
    if (ty === 5) return this.textLayer(layer, at + start, duration)
    if (ty === 1) return this.solidLayer(layer, at + start, duration)
    if (ty === 2) return this.imageLayer(layer, at + start, duration)
    if (ty === 0) return this.precompLayer(layer, at + start, duration, depth)
    this.warn(`La capa «${txt(layer.nm, 'sin nombre')}» es de un tipo (${ty}) que no se convierte.`)
    return []
  }

  private shapeLayer(layer: LottieLayer, at: number, duration: number): Item[] {
    const shapes = readShapes(arr(layer.shapes), this.scope.fr)
    for (const warning of shapes.warnings) this.warn(warning)
    if (!shapes.contours.length) {
      this.warn(`La capa de formas «${txt(layer.nm, 'sin nombre')}» no trae ninguna figura que se pueda leer.`)
      return []
    }
    const box = pathBounds(shapes.contours)!
    const normalized = normalizeContours(shapes.contours, box)
    const localCenter = this.localCenter(shapes)
    const width = Math.max(1e-4, ((box.maxX - box.minX) / this.canvas.height) * this.scale)
    const height = Math.max(1e-4, ((box.maxY - box.minY) / this.canvas.height) * this.scale)
    const title: Title = {
      text: '', size: 0.1, color: shapes.fill ?? shapes.stroke ?? '#ffffff', box: false, bold: false, align: 'center',
      x: 0.5, y: 0.5, flat: true,
      shape: {
        kind: 'free', width, height, closed: false,
        points: normalized.contours[0].points, handles: normalized.contours[0].handles, contours: normalized.contours,
        ...(shapes.color2 ? { color2: shapes.color2, paint: shapes.gradient === 'radial' ? 'radial' : 'angulo', ...(shapes.angle !== undefined ? { angle: shapes.angle } : {}) } : {}),
        ...(shapes.stroke ? { stroke: Math.max(0.0005, (shapes.strokeWidth / this.canvas.height) * this.scale) } : {}),
        ...(shapes.fill === undefined ? { fill: false } : {}),
        ...(shapes.fillRule === 'evenodd' ? { fillRule: 'evenodd' } : {}),
      },
    }
    if (shapes.stroke) title.outline = shapes.stroke
    const item = this.layerItem(layer, at, duration, title)
    this.place(item, title, layer, localCenter, duration, true, at)
    const mask = this.maskOf(layer, { width: box.maxX - box.minX, height: box.maxY - box.minY }, localCenter)
    if (mask) item.mask = mask
    return [item]
  }

  private textLayer(layer: LottieLayer, at: number, duration: number): Item[] {
    const doc = textDocument(layer)
    if (!doc) {
      this.warn(`La capa de texto «${txt(layer.nm, 'sin nombre')}» no trae texto.`)
      return []
    }
    if (Array.isArray(obj(layer.t)?.a) && (obj(layer.t)!.a as unknown[]).length) this.warn('La animación de las letras de un texto no se convierte: el texto va quieto.')
    const size = Math.max(0.002, (n(doc.s, 40) / this.canvas.height) * this.scale)
    const identified = this.fonts.get(txt(doc.f))
    const family = fontFor(identified?.family ?? txt(doc.f))
    // El peso y la cursiva vienen de `fonts.list` (fStyle/fWeight) o del propio nombre (Inter-Bold).
    const style = `${txt(doc.f)} ${identified?.style ?? ''} ${identified?.family ?? ''}`.toLowerCase()
    const weight = identified?.weight ?? (/\b(bold|black|heavy|semibold|extrabold)\b|700|800|900/.test(style) ? 700 : /\b(light|thin)\b|200|300/.test(style) ? 300 : 500)
    const bold = weight >= 600
    const italic = /italic|oblique/.test(style)
    const title: Title = {
      text: txt(doc.t).replace(/\r/g, ''),
      size,
      color: doc.fc ? hex(doc.fc) : '#ffffff',
      box: false,
      bold,
      align: n(doc.j) === 1 ? 'right' : n(doc.j) === 2 ? 'center' : 'left',
      x: 0.5,
      y: 0.5,
      flat: true,
      ...(italic ? { italic: true } : {}),
      ...(weight !== (bold ? 700 : 500) ? { weight } : {}),
      ...(family ? { font: family } : {}),
      ...(n(doc.lh) ? { leading: n(doc.lh) / Math.max(1, n(doc.s, 40)) } : {}),
      ...(n(doc.ls) ? { spacing: n(doc.ls) / Math.max(1, n(doc.s, 40)) } : {}),
    }
    const item = this.layerItem(layer, at, duration, title)
    this.place(item, title, layer, [0, 0], duration, false, at)
    const mask = this.maskOf(layer, { width: this.canvas.width, height: this.canvas.height }, [0, 0])
    if (mask) item.mask = mask
    return [item]
  }

  private solidLayer(layer: LottieLayer, at: number, duration: number): Item[] {
    const width = n(layer.sw, this.canvas.width)
    const height = n(layer.sh, this.canvas.height)
    const title: Title = {
      text: '', size: 0.1, color: txt(layer.sc, '#000000'), box: false, bold: false, align: 'center', x: 0.5, y: 0.5, flat: true,
      shape: { kind: 'rect', width: (width / this.canvas.height) * this.scale, height: (height / this.canvas.height) * this.scale },
    }
    const item = this.layerItem(layer, at, duration, title)
    this.place(item, title, layer, [width / 2, height / 2], duration, true, at)
    return [item]
  }

  private imageLayer(layer: LottieLayer, at: number, duration: number): Item[] {
    const asset = this.imageAssets.get(txt(layer.refId))
    if (!asset) {
      this.warn(`La imagen «${txt(layer.refId)}» no está dentro del archivo o no se pudo leer; se omite.`)
      return []
    }
    const title: Title = {
      text: '', size: 0.1, color: '#ffffff', box: false, bold: false, align: 'center', x: 0.5, y: 0.5, flat: true,
      shape: { kind: 'rect', width: (asset.width / this.canvas.height) * this.scale, height: (asset.height / this.canvas.height) * this.scale, photo: asset.image.id },
    }
    const item = this.layerItem(layer, at, duration, title)
    this.place(item, title, layer, [asset.width / 2, asset.height / 2], duration, true, at)
    const mask = this.maskOf(layer, { width: asset.width, height: asset.height }, [asset.width / 2, asset.height / 2])
    if (mask) item.mask = mask
    return [item]
  }

  private precompLayer(layer: LottieLayer, at: number, duration: number, depth: number): Item[] {
    const asset = this.assets.get(txt(layer.refId))
    if (!asset?.layers) {
      this.warn(`La precomposición «${txt(layer.refId)}» no está dentro del archivo; se omite.`)
      return []
    }
    const saved = this.scope
    this.scope = { layers: new Map(), fr: saved.fr, ip: 0 }
    for (const child of asset.layers) if (isObj(child)) this.scope.layers.set(n(child.ind), child as LottieLayer)
    const inner = this.layers(asset.layers, 0, depth + 1)
    this.scope = saved
    if (!inner.length) {
      this.warn(`La precomposición «${txt(layer.refId)}» está vacía.`)
      return []
    }
    const title = emptyTitle()
    const item = this.layerItem(layer, at, duration, title, { mediaId: COMPOUND, inner: { clips: [], items: inner } })
    this.place(item, title, layer, [0, 0], duration, false, at)
    // Un compuesto no lleva texto: así se guarda y se vuelve a abrir como compuesto.
    item.title = undefined
    return [item]
  }

  private layers(list: unknown[], at: number, depth: number): Item[] {
    const out: Item[] = []
    for (const entry of list) {
      const layer = obj(entry) as LottieLayer | undefined
      if (layer) out.push(...this.layer(layer, at, depth))
    }
    return out
  }

  run(root: LottieAnimation): LottieImport {
    const items = this.layers(root.layers, 0, 0)
    // Las capas vienen de arriba abajo; las pistas se numeran de abajo arriba.
    if (items.length > 64) this.warn(`El Lottie trae ${items.length} capas y solo hay 64 pistas: se apilan de 64 en adelante.`)
    const ordered = items.map((item, index) => ({ ...item, lane: Math.max(1, Math.min(64, items.length - index)) }))
    const duration = Math.max(0.05, (n(root.op) - n(root.ip)) / this.scope.fr)
    return { width: this.canvas.width, height: this.canvas.height, duration, fps: this.scope.fr, items: ordered, images: this.images, warnings: this.warnings.slice(0, 40) }
  }
}

const emptyTitle = (): Title => ({ text: '', size: 0.1, color: '#000000', box: false, bold: false, align: 'center', x: 0.5, y: 0.5, flat: true })

/** Pasa un Lottie ya leído a capas del proyecto. */
export function importLottie(value: unknown, options: LottieImportOptions = {}): LottieImport {
  if (!looksLikeLottie(value)) throw new Error('Ese JSON no es un Lottie: no tiene versión, fotogramas ni capas.')
  const root = value as LottieAnimation
  return new Reader(root, options).run(root)
}

/** Un nombre para el archivo que se va a crear con una imagen incrustada. */
export const lottieImageName = (image: LottieImage, index: number): string => `${image.name.replace(/\.[^.]+$/, '') || 'lottie'} ${index + 1}`
