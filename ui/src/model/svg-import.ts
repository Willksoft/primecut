/**
 * Importa un SVG como capas editables: formas, trazados, textos e imágenes incrustadas.
 *
 * Es modelo puro (no toca el navegador) para poder usarlo también desde el agente en Node.
 * Conserva el orden de apilado, los nombres (`id`, `data-name`, `<title>`) como «Grupo: parte»
 * y escala todo para que quepa en el cuadro sin deformarse. Lo que no se puede convertir se
 * explica en `avisos`: nunca se pierde en silencio. El SVG es de fuera, así que no se ejecuta
 * nada, no se resuelven entidades y no se cargan direcciones externas.
 */
import { group as compoundGroup } from './compound.ts'
import type { Item } from './connected.ts'
import type { Mask } from './mask.ts'
import type { Shape } from './shapes.ts'
import type { Title } from './title.ts'
import { localName, attr, hrefOf, parseXml, SvgXmlError, type XmlNode } from './svg-xml.ts'
import { normalizeContours, parsePathData, pathBounds, transformContours, type Matrix, type SvgContour } from './svg-path.ts'
import { BASE_STYLE, alphaOf, clamp, isNone, length, num, parseColor, parseSheet, styleOf, withAlpha, type CssRule, type Style } from './svg-style.ts'

export interface SvgImportOptions {
  /** Ancho entre alto del cuadro de destino (16/9 si no se dice). */
  aspect?: number
  /** Cuánto del lado largo ocupa como mucho (0,9 si no se dice). */
  margin?: number
  maxBytes?: number
  maxNodes?: number
}

export interface SvgImage {
  mime: string
  base64: string
}

export interface SvgLayer {
  name: string
  title: Title
  /** Opacidad de la capa entera (0 a 1); sin ella, 1. */
  opacity?: number
  /** Recorte rectangular de un grupo, medido sobre la capa. */
  mask?: Partial<Mask>
  /** Imagen incrustada en base64: hay que guardarla como foto antes de usarla. */
  image?: SvgImage
  /** De dónde sale: para avisos y para el resumen. */
  source: 'forma' | 'texto' | 'imagen'
}

export interface SvgImport {
  width: number
  height: number
  layers: SvgLayer[]
  warnings: string[]
}

const SPANISH: Record<string, string> = {
  rect: 'Rectángulo', circle: 'Círculo', ellipse: 'Elipse', line: 'Línea', polyline: 'Línea', polygon: 'Polígono',
  path: 'Trazado', text: 'Texto', tspan: 'Texto', image: 'Imagen', g: 'Grupo', use: 'Símbolo',
}

// ---------- transformaciones ----------

export function parseTransform(value: string | undefined): Matrix {
  let m: Matrix = [1, 0, 0, 1, 0, 0]
  if (!value) return m
  const mul = (a: Matrix, b: Matrix): Matrix => [
    a[0] * b[0] + a[2] * b[1],
    a[1] * b[0] + a[3] * b[1],
    a[0] * b[2] + a[2] * b[3],
    a[1] * b[2] + a[3] * b[3],
    a[0] * b[4] + a[2] * b[5] + a[4],
    a[1] * b[4] + a[3] * b[5] + a[5],
  ]
  for (const match of value.matchAll(/(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]*)\)/g)) {
    const args = match[2].split(/[\s,]+/).map(Number).filter((n) => Number.isFinite(n))
    const [a = 0, b = 0, c = 0, d = 0, e = 0, f = 0] = args
    let next: Matrix = [1, 0, 0, 1, 0, 0]
    if (match[1] === 'matrix' && args.length >= 6) next = [a, b, c, d, e, f]
    else if (match[1] === 'translate') next = [1, 0, 0, 1, a, b]
    else if (match[1] === 'scale') next = [a, 0, 0, args.length > 1 ? b : a, 0, 0]
    else if (match[1] === 'rotate') {
      const angle = (a * Math.PI) / 180
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
      const turn: Matrix = [cos, sin, -sin, cos, 0, 0]
      // Con centro: se lleva allí, se gira y se vuelve.
      next = args.length >= 3 ? mul(mul([1, 0, 0, 1, b, c], turn), [1, 0, 0, 1, -b, -c]) : turn
    } else if (match[1] === 'skewX') next = [1, 0, Math.tan((a * Math.PI) / 180), 1, 0, 0]
    else if (match[1] === 'skewY') next = [1, Math.tan((a * Math.PI) / 180), 0, 1, 0, 0]
    m = mul(m, next)
  }
  return m
}

const axisAligned = (m: Matrix) => Math.abs(m[1]) < 1e-6 && Math.abs(m[2]) < 1e-6

// ---------- trazados de formas básicas ----------

const K = 0.5522847498

function rectContour(x: number, y: number, w: number, h: number, rx: number, ry: number): SvgContour {
  const r = Math.max(0, Math.min(Math.abs(rx), Math.abs(w) / 2))
  const r2 = Math.max(0, Math.min(Math.abs(ry), Math.abs(h) / 2))
  if (!r && !r2) return { points: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], handles: [null, null, null, null], closed: true }
  const [kx, ky] = [r * K, r2 * K]
  return {
    points: [
      [x + r, y], [x + w - r, y], [x + w, y + r2], [x + w, y + h - r2],
      [x + w - r, y + h], [x + r, y + h], [x, y + h - r2], [x, y + r2],
    ],
    handles: [
      null, [0, 0, kx, 0], [0, -ky, 0, 0], null,
      null, [0, 0, -kx, 0], [0, ky, 0, 0], null,
    ],
    closed: true,
  }
}

function ellipseContour(cx: number, cy: number, rx: number, ry: number): SvgContour {
  const [kx, ky] = [Math.abs(rx) * K, Math.abs(ry) * K]
  return {
    points: [[cx, cy - ry], [cx + rx, cy], [cx, cy + ry], [cx - rx, cy]],
    handles: [[-kx, 0, kx, 0], [0, -ky, 0, ky], [kx, 0, -kx, 0], [0, ky, 0, -ky]],
    closed: true,
  }
}

const pointsOf = (value: string | undefined): [number, number][] => {
  if (!value) return []
  const numbers = (value.match(/[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g) ?? []).map(Number)
  const out: [number, number][] = []
  for (let i = 0; i + 1 < numbers.length; i += 2) out.push([numbers[i], numbers[i + 1]])
  return out
}

// ---------- filtros y degradados ----------

interface Stop {
  offset: number
  color: string
}

function stopsOf(node: XmlNode): Stop[] {
  const stops: Stop[] = []
  for (const child of node.children) {
    if (localName(child.name) !== 'stop') continue
    const offsetRaw = attr(child, 'offset') ?? '0'
    const offset = offsetRaw.endsWith('%') ? parseFloat(offsetRaw) / 100 : parseFloat(offsetRaw)
    let color = parseColor(attr(child, 'stop-color') ?? (attr(child, 'style') ? /stop-color\s*:\s*([^;]+)/i.exec(attr(child, 'style')!)?.[1] : undefined)) ?? '#000000'
    const opacityRaw = attr(child, 'stop-opacity')
    const opacity = opacityRaw === undefined ? 1 : clamp(parseFloat(opacityRaw), 0, 1)
    color = withAlpha(color, alphaOf(color) * opacity)
    stops.push({ offset: clamp(Number.isFinite(offset) ? offset : 0, 0, 1), color })
  }
  return stops.sort((a, b) => a.offset - b.offset)
}

interface Paint {
  color: string
  color2?: string
  color3?: string
  paint?: 'angulo' | 'radial'
  angle?: number
}

function paintOf(raw: string | undefined, defs: Map<string, XmlNode>, alpha: number, warn: (text: string) => void): Paint | null {
  if (isNone(raw)) return null
  const value = (raw ?? '').trim()
  const ref = /^url\(\s*['"]?#([^)'"]+)['"]?\s*\)$/.exec(value)
  if (!ref) {
    const color = parseColor(value)
    if (!color) {
      warn(`Color «${value}» no conocido; se usa negro.`)
      return { color: withAlpha('#000000', alpha) }
    }
    return { color: withAlpha(color, alphaOf(color) * alpha) }
  }
  const node = defs.get(ref[1])
  if (!node) {
    warn(`El SVG usa un relleno «#${ref[1]}» que no está definido; se usa negro.`)
    return { color: withAlpha('#000000', alpha) }
  }
  const kind = localName(node.name)
  const stops = stopsOf(node)
  if (!stops.length) {
    warn(`El degradado «#${ref[1]}» no tiene colores; se usa negro.`)
    return { color: withAlpha('#000000', alpha) }
  }
  const colored = stops.map((stop) => ({ ...stop, color: withAlpha(stop.color, alphaOf(stop.color) * alpha) }))
  const out: Paint = { color: colored[0].color }
  if (colored.length > 1) out.color2 = colored[colored.length - 1].color
  if (colored.length > 2) out.color3 = colored[Math.floor(colored.length / 2)].color
  if (colored.length > 3) warn('El degradado tiene más de tres colores: se toman el primero, el de en medio y el último.')
  if (kind === 'radialgradient') out.paint = 'radial'
  else {
    const x1 = num(attr(node, 'x1'), 0)
    const y1 = num(attr(node, 'y1'), 0)
    const x2 = num(attr(node, 'x2'), 1)
    const y2 = num(attr(node, 'y2'), 0)
    out.paint = 'angulo'
    out.angle = Math.round(((Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI) * 100) / 100
  }
  return out
}

function shadowOf(raw: string | undefined, defs: Map<string, XmlNode>, warn: (text: string) => void, scale: number): Title['fx'] | undefined {
  if (!raw || isNone(raw)) return undefined
  const ref = /^url\(\s*['"]?#([^)'"]+)['"]?\s*\)$/.exec(raw.trim())
  if (!ref) return undefined
  const filter = defs.get(ref[1])
  if (!filter) {
    warn(`El filtro «#${ref[1]}» no está definido; la capa va sin él.`)
    return undefined
  }
  let shadow: { color: string; size: number; x: number; y: number } | undefined
  let blur: number | undefined
  for (const child of filter.children) {
    const kind = localName(child.name)
    if (kind === 'fedropshadow') {
      const color = parseColor(attr(child, 'flood-color')) ?? '#000000'
      const opacity = attr(child, 'flood-opacity') === undefined ? 1 : clamp(parseFloat(attr(child, 'flood-opacity')!), 0, 1)
      shadow = {
        color: withAlpha(color, alphaOf(color) * opacity),
        size: Math.abs(num(attr(child, 'stddeviation'), 2)) * scale,
        x: num(attr(child, 'dx'), 2) * scale,
        y: num(attr(child, 'dy'), 2) * scale,
      }
    } else if (kind === 'fegaussianblur') blur = Math.abs(num(attr(child, 'stddeviation'), 2)) * scale
  }
  if (shadow) return { shadow }
  if (blur) return { blur }
  warn('El SVG usa un filtro que no se puede convertir; se ignora (las formas se ven sin él).')
  return undefined
}

// ---------- el importador ----------

interface Clip {
  /** En fracción del cuadro. */
  x: number
  y: number
  width: number
  height: number
  /** Radio en fracción del cuadro. */
  round: number
}

class Reader {
  readonly warnings: string[] = []
  readonly layers: SvgLayer[] = []
  private readonly used = new Set<string>()
  private readonly defs = new Map<string, XmlNode>()
  private readonly sheets: CssRule[] = []
  private readonly aspect: number
  private readonly scale: number
  private readonly cx: number
  private readonly cy: number
  private readonly frameW: number
  private readonly frameH: number
  private readonly svg: XmlNode

  constructor(svg: XmlNode, options: SvgImportOptions) {
    this.svg = svg
    this.aspect = options.aspect !== undefined && options.aspect > 0 ? options.aspect : 16 / 9
    this.collect(svg)
    this.sheets = this.collectSheets()
    const box = (attr(svg, 'viewBox') ?? '').trim().split(/[\s,]+/).map(Number)
    const valid = box.length === 4 && box[2] > 0 && box[3] > 0
    const width = valid ? box[2] : num(attr(svg, 'width'), 300)
    const height = valid ? box[3] : num(attr(svg, 'height'), 150)
    this.frameW = Math.max(1e-6, width)
    this.frameH = Math.max(1e-6, height)
    this.cx = valid ? box[0] + width / 2 : width / 2
    this.cy = valid ? box[1] + height / 2 : height / 2
    const margin = clamp(options.margin ?? 0.9, 0.1, 2)
    this.scale = margin / Math.max(this.frameW, this.frameH)
  }

  private readonly warn = (text: string): void => {
    if (!this.warnings.includes(text)) this.warnings.push(text)
  }

  get width(): number {
    return this.frameW
  }
  get height(): number {
    return this.frameH
  }

  /** Coordenada X del dibujo a fracción del ancho del cuadro. */
  fx(x: number): number {
    return 0.5 + ((x - this.cx) * this.scale) / this.aspect
  }
  /** Coordenada Y del dibujo a fracción del alto del cuadro. */
  fy(y: number): number {
    return 0.5 + (y - this.cy) * this.scale
  }
  /** Un largo del dibujo a fracción del alto del cuadro. */
  fl(value: number): number {
    return value * this.scale
  }

  private collect(node: XmlNode): void {
    const id = attr(node, 'id')
    if (id) this.defs.set(id, node)
    for (const child of node.children) this.collect(child)
  }

  private collectSheets(): CssRule[] {
    const rules: CssRule[] = []
    const walk = (node: XmlNode): void => {
      if (localName(node.name) === 'style') rules.push(...parseSheet(node.text))
      for (const child of node.children) walk(child)
    }
    walk(this.svg)
    return rules
  }

  private nameOf(node: XmlNode): string {
    const own = attr(node, 'data-name') ?? attr(node, 'id') ?? attr(node, 'aria-label')
    if (own?.trim()) return own.trim()
    const title = node.children.find((child) => localName(child.name) === 'title')
    if (title?.text.trim()) return title.text.trim()
    return ''
  }

  private unique(base: string): string {
    const clean = base.replace(/\s+/g, ' ').trim() || 'Capa'
    let name = clean
    for (let i = 2; this.used.has(name); i++) name = `${clean} (${i})`
    this.used.add(name)
    return name
  }

  private add(layer: Omit<SvgLayer, 'name'> & { name: string }): void {
    this.layers.push({ ...layer, name: this.unique(layer.name) })
  }

  private clipOf(raw: string | undefined, world: Matrix): Clip | null {
    if (!raw || isNone(raw)) return null
    const ref = /^url\(\s*['"]?#([^)'"]+)['"]?\s*\)$/.exec(raw.trim())
    if (!ref) return null
    const node = this.defs.get(ref[1])
    if (!node) {
      this.warn(`El recorte «#${ref[1]}» no está definido; se ignora.`)
      return null
    }
    if ((attr(node, 'clipPathUnits') ?? 'userSpaceOnUse') === 'objectBoundingBox') {
      this.warn('El SVG usa un recorte medido sobre la forma; no se puede convertir y se ignora.')
      return null
    }
    const rects = node.children.filter((child) => localName(child.name) === 'rect')
    if (rects.length !== 1) {
      this.warn('El SVG usa un recorte que no es un solo rectángulo; se ignora.')
      return null
    }
    const rect = rects[0]
    const x = length(attr(rect, 'x'), this.frameW, 16)
    const y = length(attr(rect, 'y'), this.frameH, 16)
    const w = length(attr(rect, 'width'), this.frameW, 16)
    const h = length(attr(rect, 'height'), this.frameH, 16)
    const rx = length(attr(rect, 'rx'), this.frameW, 16)
    const mapped = transformContours([rectContour(x, y, w, h, rx, rx)], world)[0]
    const box = pathBounds([mapped])
    if (!box) return null
    return {
      x: this.fx((box.minX + box.maxX) / 2),
      y: this.fy((box.minY + box.maxY) / 2),
      width: this.fl(box.maxX - box.minX),
      height: this.fl(box.maxY - box.minY),
      round: this.fl(rx),
    }
  }

  /** El recorte, pasado a la caja de esta capa, si cabe dentro de ella. */
  private maskFor(clip: Clip | null, title: Title): Partial<Mask> | undefined {
    if (!clip) return undefined
    const w = title.shape ? Math.max(1e-4, title.shape.width / this.aspect) : 0.4
    const h = title.shape ? Math.max(1e-4, title.shape.height) : Math.max(1e-3, title.size * 1.25)
    const x = 0.5 + (clip.x - title.x) / w
    const y = 0.5 + (clip.y - title.y) / h
    const width = clip.width / w
    const height = clip.height / h
    if ([x, y, width, height].some((v) => !Number.isFinite(v)) || width > 1.02 || height > 1.02) return undefined
    return { shape: 'rect', x: clamp(x, 0, 1), y: clamp(y, 0, 1), width: clamp(width, 0.001, 1), height: clamp(height, 0.001, 1), turn: 0, feather: 0, round: clamp((clip.round / Math.min(clip.width / this.aspect, clip.height)) * 100, 0, 100) }
  }

  private titleAt(x: number, y: number): Title {
    return { text: '', size: 0.1, color: '#000000', box: false, bold: false, align: 'center', x: this.fx(x), y: this.fy(y), flat: true }
  }

  visit(node: XmlNode, parent: Style, parentMatrix: Matrix, group: string, clip: Clip | null, depth = 0): void {
    if (depth > 60) {
      this.warn('El SVG está anidado demasiado hondo; se deja de leer ahí.')
      return
    }
    const tag = localName(node.name)
    if (tag === 'defs' || tag === 'style' || tag === 'title' || tag === 'desc' || tag === 'metadata' || tag === 'symbol') return
    if (tag === 'mask' || tag === 'pattern' || tag === 'clippath' || tag === 'filter' || tag === 'foreignobject' || tag === 'textpath') {
      this.warn(`El SVG usa «${tag}», que no se puede convertir; esa parte se omite.`)
      return
    }
    const style = styleOf(parent, node, this.sheets)
    if (!style.display || !style.visible) return
    const local = parseTransform(attr(node, 'transform'))
    const world = mul(parentMatrix, local)
    const own = this.nameOf(node)
    const nextGroup = own ? (group ? `${group}: ${own}` : own) : group
    const nextClip = style.clipPath !== undefined ? this.clipOf(style.clipPath, world) : clip

    if (tag === 'g' || tag === 'a' || tag === 'switch' || tag === 'svg') {
      for (const child of node.children) this.visit(child, style, world, nextGroup, nextClip, depth + 1)
      return
    }
    if (tag === 'use') {
      const href = hrefOf(node)
      const ref = href?.startsWith('#') ? href.slice(1) : undefined
      const target = ref ? this.defs.get(ref) : undefined
      if (!target) {
        this.warn('El SVG usa un símbolo que no está dentro del archivo; se omite.')
        return
      }
      const x = length(attr(node, 'x'), this.frameW, style.fontSize)
      const y = length(attr(node, 'y'), this.frameH, style.fontSize)
      const moved = mul(world, [1, 0, 0, 1, x, y])
      this.visit(target, style, moved, nextGroup || this.nameOf(target), nextClip, depth + 1)
      return
    }
    if (tag === 'text') {
      this.text(node, style, world, nextGroup, nextClip)
      return
    }
    if (tag === 'image') {
      this.image(node, style, world, nextGroup, nextClip)
      return
    }
    if (tag === 'rect' || tag === 'circle' || tag === 'ellipse' || tag === 'line' || tag === 'polyline' || tag === 'polygon' || tag === 'path') {
      this.shape(node, tag, style, world, nextGroup, nextClip)
      return
    }
    // Lo que no se conoce no se pierde en silencio.
    if (['filter', 'lineargradient', 'radialgradient', 'stop', 'feturbulence', 'fegaussianblur'].includes(tag)) return
    if (node.children.length) for (const child of node.children) this.visit(child, style, world, nextGroup, nextClip, depth + 1)
    else this.warn(`El SVG trae un elemento «${tag}» que no se puede convertir; se omite.`)
  }

  private shape(node: XmlNode, tag: string, style: Style, world: Matrix, group: string, clip: Clip | null): void {
    const local = this.nameOf(node) || SPANISH[tag] || 'Forma'
    const name = group ? `${group}: ${local}` : local
    const fill = paintOf(style.fill, this.defs, style.fillOpacity, this.warn)
    const stroke = paintOf(style.stroke, this.defs, style.strokeOpacity, this.warn)
    const filter = shadowOf(style.filter, this.defs, this.warn, this.scale)
    const det = world[0] * world[3] - world[1] * world[2]
    const strokeWidth = isNone(style.stroke) ? 0 : this.fl(style.strokeWidth * Math.sqrt(Math.abs(det)))
    const base = (x: number, y: number, shape: Shape): void => {
      const title = this.titleAt(x, y)
      title.shape = shape
      title.flat = true
      const first = fill ?? stroke
      title.color = first?.color ?? '#000000'
      if (fill) {
        if (fill.paint) {
          title.shape = { ...shape, paint: fill.paint, angle: fill.angle, color2: fill.color2, color3: fill.color3 }
          title.color = fill.color
        }
        if (fill.color2) title.shape = { ...title.shape!, color2: fill.color2 }
      } else title.shape = { ...shape, fill: false }
      if (stroke) {
        title.shape = { ...title.shape!, stroke: Math.max(0.0005, strokeWidth) }
        title.outline = stroke.color
      }
      if (filter) title.fx = filter
      this.add({ name, title, ...(style.opacity < 1 ? { opacity: style.opacity } : {}), mask: this.maskFor(clip, title), source: 'forma' })
    }
    const asPath = (contours: SvgContour[], rule: 'nonzero' | 'evenodd'): void => {
      const moved = transformContours(contours, world)
      const box = pathBounds(moved)
      if (!box) return
      const normalized = normalizeContours(moved, box)
      const shape: Shape = {
        kind: 'free', width: this.fl(normalized.width), height: this.fl(normalized.height), closed: false,
        points: normalized.contours[0].points, handles: normalized.contours[0].handles, contours: normalized.contours,
        ...(rule === 'evenodd' ? { fillRule: rule } : {}),
      }
      base(normalized.center[0], normalized.center[1], shape)
    }
    const aligned = axisAligned(world)
    if (tag === 'rect') {
      const x = length(attr(node, 'x'), this.frameW, style.fontSize)
      const y = length(attr(node, 'y'), this.frameH, style.fontSize)
      const w = length(attr(node, 'width'), this.frameW, style.fontSize)
      const h = length(attr(node, 'height'), this.frameH, style.fontSize)
      if (w <= 0 || h <= 0) return
      const rx = length(attr(node, 'rx'), this.frameW, style.fontSize) || length(attr(node, 'ry'), this.frameW, style.fontSize)
      if (!aligned) {
        // Con giro, el trazado conserva la geometría exacta.
        asPath([rectContour(x, y, w, h, rx, rx)], style.fillRule)
        return
      }
      const cx = world[0] * (x + w / 2) + world[2] * (y + h / 2) + world[4]
      const cy = world[1] * (x + w / 2) + world[3] * (y + h / 2) + world[5]
      const width = Math.abs(w * world[0])
      const height = Math.abs(h * world[3])
      const shape: Shape = { kind: 'rect', width: this.fl(width), height: this.fl(height), ...(rx ? { corner: clamp((2 * rx) / Math.max(1e-6, Math.min(w, h)), 0, 1) } : {}) }
      base(cx, cy, shape)
      return
    }
    if (tag === 'circle' || tag === 'ellipse') {
      const cx = length(attr(node, 'cx'), this.frameW, style.fontSize)
      const cy = length(attr(node, 'cy'), this.frameH, style.fontSize)
      const rx = length(attr(node, tag === 'circle' ? 'r' : 'rx'), this.frameW, style.fontSize)
      const ry = length(attr(node, tag === 'circle' ? 'r' : 'ry'), this.frameH, style.fontSize)
      if (rx <= 0 || ry <= 0) return
      if (!aligned) {
        asPath([ellipseContour(cx, cy, rx, ry)], style.fillRule)
        return
      }
      const x = world[0] * cx + world[2] * cy + world[4]
      const y = world[1] * cx + world[3] * cy + world[5]
      base(x, y, { kind: 'circle', width: this.fl(2 * rx * Math.abs(world[0])), height: this.fl(2 * ry * Math.abs(world[3])) })
      return
    }
    if (tag === 'line') {
      const x1 = length(attr(node, 'x1'), this.frameW, style.fontSize)
      const y1 = length(attr(node, 'y1'), this.frameH, style.fontSize)
      const x2 = length(attr(node, 'x2'), this.frameW, style.fontSize)
      const y2 = length(attr(node, 'y2'), this.frameH, style.fontSize)
      asPath([{ points: [[x1, y1], [x2, y2]], handles: [null, null], closed: false }], 'nonzero')
      return
    }
    if (tag === 'polyline' || tag === 'polygon') {
      const points = pointsOf(attr(node, 'points'))
      if (points.length < 2) return
      asPath([{ points, handles: points.map(() => null), closed: tag === 'polygon' }], style.fillRule)
      return
    }
    const data = attr(node, 'd')
    if (!data) return
    try {
      const contours = parsePathData(data)
      if (contours.length) asPath(contours, style.fillRule)
    } catch (error) {
      this.warn(`Un trazado del SVG no se pudo leer (${(error as Error).message}); se omite.`)
    }
  }

  private fontFor(family: string): string | undefined {
    const wanted = family.toLowerCase()
    if (wanted.includes('inter')) return 'inter'
    if (wanted.includes('dm sans')) return 'dm'
    if (wanted.includes('arial') || wanted.includes('helvetica')) return 'arial'
    if (wanted.includes('georgia') || wanted.includes('times')) return 'georgia'
    if (wanted.includes('impact')) return 'impact'
    if (wanted.includes('bahnschrift')) return 'bahnschrift'
    if (wanted.includes('consolas') || wanted.includes('mono') || wanted.includes('courier')) return 'consolas'
    const system = family.trim()
    return system ? `sys:${system}` : undefined
  }

  private text(node: XmlNode, style: Style, world: Matrix, group: string, clip: Clip | null): void {
    const base = this.nameOf(node) || 'Texto'
    const name = group ? `${group}: ${base}` : base
    if (!axisAligned(world)) this.warn(`El texto «${base}» está girado o inclinado; se pone sin girar.`)
    const x0 = length(attr(node, 'x'), this.frameW, style.fontSize)
    const y0 = length(attr(node, 'y'), this.frameH, style.fontSize)
    const color = paintOf(style.fill, this.defs, style.fillOpacity, this.warn)
    if (color?.paint) this.warn(`El texto «${base}» lleva degradado; se pinta de un color.`)
    const fill = color?.color ?? parseColor(style.stroke) ?? style.color
    const tspans = node.children.filter((child) => localName(child.name) === 'tspan')
    const positioned = tspans.filter((child) => attr(child, 'x') !== undefined || attr(child, 'y') !== undefined || attr(child, 'dy') !== undefined)
    const pieces = positioned.length
      ? positioned
      : [{ name: '', attrs: {}, children: [], text: [node.text, ...tspans.map((child) => child.text)].join('') } as XmlNode]
    for (const piece of pieces) {
      const text = piece.text.replace(/\s+/g, ' ').trim()
      if (!text) continue
      const at = {
        x: length(attr(piece, 'x'), this.frameW, style.fontSize) || x0,
        y: length(attr(piece, 'y'), this.frameH, style.fontSize) || y0,
      }
      const fontSize = length(attr(piece, 'font-size'), style.fontSize, style.fontSize) || style.fontSize
      const anchor = (attr(piece, 'text-anchor') ?? style.anchor) as Style['anchor']
      const family = this.fontFor(attr(piece, 'font-family') ?? style.fontFamily)
      const weight = attr(piece, 'font-weight') === 'bold' ? 700 : parseInt(attr(piece, 'font-weight') ?? '', 10) || style.fontWeight
      const width = approxWidth(text, fontSize)
      const shift = anchor === 'middle' ? 0 : anchor === 'end' ? -width / 2 : width / 2
      const x = this.fx(at.x) + this.fl(shift) / this.aspect
      const y = this.fy(at.y) - this.fl(fontSize * 0.34)
      const align = anchor === 'middle' ? 'center' : anchor === 'end' ? 'right' : 'left'
      const title: Title = {
        text,
        size: Math.max(0.002, this.fl(fontSize)),
        color: withAlpha(fill, alphaOf(fill)),
        box: false,
        bold: weight >= 600,
        align,
        x,
        y,
        ...(family ? { font: family } : {}),
        ...(weight !== (weight >= 600 ? 700 : 400) ? { weight } : {}),
        ...(style.italic ? { italic: true } : {}),
        flat: true,
      }
      const filter = shadowOf(style.filter, this.defs, this.warn, this.scale)
      if (filter) title.fx = filter
      this.add({ name: positioned.length > 1 ? `${name} ${this.layers.length + 1}` : name, title, ...(style.opacity < 1 ? { opacity: style.opacity } : {}), mask: this.maskFor(clip, title), source: 'texto' })
    }
  }

  private image(node: XmlNode, style: Style, world: Matrix, group: string, clip: Clip | null): void {
    const href = hrefOf(node)
    const base = this.nameOf(node) || 'Imagen'
    const name = group ? `${group}: ${base}` : base
    if (!href) {
      this.warn(`La imagen «${base}» no trae datos; se omite.`)
      return
    }
    const data = /^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,([A-Za-z0-9+/=\s]+)$/i.exec(href.trim())
    if (!data) {
      this.warn(`La imagen «${base}» viene de fuera; por seguridad no se carga.`)
      return
    }
    const clean = data[2].replace(/\s+/g, '')
    if (clean.length > 4_000_000) {
      this.warn(`La imagen «${base}» incrustada es demasiado grande; se omite.`)
      return
    }
    const x = length(attr(node, 'x'), this.frameW, style.fontSize)
    const y = length(attr(node, 'y'), this.frameH, style.fontSize)
    const w = length(attr(node, 'width'), this.frameW, style.fontSize)
    const h = length(attr(node, 'height'), this.frameH, style.fontSize)
    if (w <= 0 || h <= 0) {
      this.warn(`La imagen «${base}» no dice su tamaño; se omite.`)
      return
    }
    const cx = world[0] * (x + w / 2) + world[2] * (y + h / 2) + world[4]
    const cy = world[1] * (x + w / 2) + world[3] * (y + h / 2) + world[5]
    const title = this.titleAt(cx, cy)
    title.shape = { kind: 'rect', width: this.fl(w * Math.abs(world[0])), height: this.fl(h * Math.abs(world[3])) }
    this.add({
      name,
      title,
      ...(style.opacity < 1 ? { opacity: style.opacity } : {}),
      mask: this.maskFor(clip, title),
      image: { mime: data[1].toLowerCase().replace('jpg', 'jpeg'), base64: clean },
      source: 'imagen',
    })
  }
}

const mul = (a: Matrix, b: Matrix): Matrix => [
  a[0] * b[0] + a[2] * b[1],
  a[1] * b[0] + a[3] * b[1],
  a[0] * b[2] + a[2] * b[3],
  a[1] * b[2] + a[3] * b[3],
  a[0] * b[4] + a[2] * b[5] + a[4],
  a[1] * b[4] + a[3] * b[5] + a[5],
]

/** Lo que mide un texto sin dibujarlo (para colocar la caja de su ancla). */
export function approxWidth(text: string, fontSize: number): number {
  let units = 0
  for (const c of text) {
    if (/\s/.test(c)) units += 0.3
    else if (/[il.,'!|]/.test(c)) units += 0.28
    else if (/[mwMW]/.test(c)) units += 0.92
    else if (c >= 'A' && c <= 'Z') units += 0.68
    else units += 0.56
  }
  return units * fontSize
}

/** Convierte el texto de un SVG en capas editables. */
export function importSvg(source: string, options: SvgImportOptions = {}): SvgImport {
  if (typeof source !== 'string' || !source.trim()) throw new SvgXmlError('El SVG está vacío.')
  const root = parseXml(source, { maxLength: options.maxBytes, maxNodes: options.maxNodes })
  if (localName(root.name) !== 'svg') throw new SvgXmlError('El texto no es un SVG: no empieza por «<svg>».')
  const reader = new Reader(root, options)
  for (const child of root.children) reader.visit(child, BASE_STYLE, parseTransform(attr(root, 'transform')), '', null)
  const warnings = reader.warnings.slice(0, 40)
  if (!reader.layers.length && !warnings.length) warnings.push('El SVG no tenía nada que se pudiera convertir.')
  return { width: reader.width, height: reader.height, layers: reader.layers, warnings }
}

// ---------- colocar las capas en el proyecto ----------

export interface SvgPlace {
  /** Segundo del timeline en que entra. */
  at: number
  /** Cuánto dura. */
  seconds: number
  /** Centro horizontal, 0 a 1 (0,5 si no se dice). */
  x?: number
  y?: number
  /** Escala de todo el grupo (1 = como viene). */
  scale?: number
  /** Pistas libres, de abajo arriba; si no se dice, de la 1 a la 64. */
  lanes?: number[]
  /** Juntarlo todo en un compuesto editable (siempre se hace si no caben). */
  group?: boolean
}

/** Aplica posición y escala a una capa importada, alrededor del centro del cuadro. */
function placedTitle(layer: SvgLayer, place: SvgPlace): Title {
  const scale = place.scale !== undefined && place.scale > 0 ? place.scale : 1
  const x = place.x ?? 0.5
  const y = place.y ?? 0.5
  const title = structuredClone(layer.title)
  title.x = x + (title.x - 0.5) * scale
  title.y = y + (title.y - 0.5) * scale
  title.size *= scale
  if (title.shape) {
    title.shape.width *= scale
    title.shape.height *= scale
    if (title.shape.stroke) title.shape.stroke *= scale
  }
  return title
}

/**
 * Convierte las capas en elementos del timeline, apilados y sin pisar lo que ya hay.
 * Si no caben en las pistas libres, se juntan en compuestos editables en vez de perder capas.
 */
export function placeSvgLayers(
  layers: SvgLayer[],
  place: SvgPlace,
  make: (title: Title, name: string, meta: SvgLayer) => Item,
): { items: Item[]; groups: number; warnings: string[] } {
  const warnings: string[] = []
  const lanes = place.lanes?.length ? [...place.lanes].sort((a, b) => a - b) : Array.from({ length: 64 }, (_, i) => i + 1)
  if (!lanes.length) return { items: [], groups: 0, warnings: ['No queda ninguna pista libre en ese tramo.'] }
  // Las capas van de abajo arriba; el último del SVG queda encima. La pista provisional
  // mantiene el orden dentro de un compuesto; fuera de él se cambia por una libre.
  const made = layers.map((layer, i) => ({ ...make(placedTitle(layer, place), layer.name, layer), at: place.at, lane: i + 1 }))
  const placeOn = (items: Item[]) => items.forEach((item, i) => Object.assign(item, { at: place.at, lane: lanes[Math.min(i, lanes.length - 1)] ?? lanes[lanes.length - 1] }))
  if (!place.group && made.length <= lanes.length) {
    placeOn(made)
    return { items: made, groups: 0, warnings }
  }
  if (made.length === 1) {
    placeOn(made)
    return { items: made, groups: 0, warnings }
  }
  // Un compuesto con más capas que pistas tampoco se podría editar bien: se reparten en varios.
  const wanted = place.group ? Math.max(1, Math.ceil(layers.length / 60)) : Math.min(lanes.length, Math.ceil(layers.length / Math.max(1, lanes.length)))
  const per = Math.min(60, Math.ceil(made.length / Math.max(1, wanted)))
  const top: Item[] = []
  let groups = 0
  for (let from = 0; from < made.length; from += per) {
    const part = made.slice(from, from + per)
    if (part.length === 1) {
      top.push(part[0])
      continue
    }
    // Dentro, cada capa lleva una pista propia y seguida para conservar el orden.
    part.forEach((item, i) => Object.assign(item, { lane: i + 1 }))
    // Un compuesto editable: dentro se ven las capas sueltas y se pueden seguir cambiando.
    const result = compoundGroup([], part, new Set(part.map((item) => item.id)))
    const compound = result ? result.items.find((item) => item.inner) : undefined
    if (result && compound) {
      top.push(compound)
      groups++
    } else {
      warnings.push('No se pudo agrupar una parte del SVG; sus capas van sueltas.')
      top.push(...part)
    }
  }
  placeOn(top)
  return { items: top, groups, warnings }
}
