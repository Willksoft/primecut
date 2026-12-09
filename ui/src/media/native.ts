/**
 * Una pieza del catálogo pasada a capas nativas. Se dibuja en un instante apuntando lo que pinta cada parte: los
 * textos y las figuras sencillas (rectángulos, píldoras, círculos) salen como textos y formas que se editan como
 * cualquier otra capa; lo que no se puede repetir igual (degradados, recortes, trazos libres, imágenes) se queda
 * como parte de la pieza, con su animación.
 */
import type { Size } from '../model/compose'
import type { Title } from '../model/title'
import { drawGraphic } from './graphics'
import { observe, scanParts, whole } from './pieceparts'
import type { Method } from './parts'

export interface Native {
  name: string
  title: Title
}

interface Box {
  x: number
  y: number
  w: number
  h: number
}

interface Figure extends Box {
  kind: 'rect' | 'circle'
  r: number
}

/** Lo que hay en un trazado: una figura sencilla, varias cosas (null) o nada todavía. */
type Path = Figure | null | undefined

interface Run {
  text: string
  left: number
  right: number
  /** Línea de base en píxeles. */
  base: number
  size: number
  font: string
  color: string
  shadow: boolean
}

/** Cuántas capas puede dar como mucho una sola parte (las filas de una lista, por ejemplo). */
const MOST = 12

const placed = (f: Figure, m: DOMMatrix): Figure | null =>
  Math.abs(m.b) > 1e-4 || Math.abs(m.c) > 1e-4 || m.a <= 0 || m.d <= 0
    ? null
    : { kind: f.kind, x: m.a * f.x + m.e, y: m.d * f.y + m.f, w: m.a * f.w, h: m.d * f.h, r: f.r * m.a }

const radius = (value: unknown): number => {
  const one = Array.isArray(value) ? value : [value]
  const all = one.map((v) => (typeof v === 'number' ? v : 0))
  return all.length ? Math.max(...all) : 0
}

/** La figura que deja una orden de trazado; null si no es una de las sencillas. */
function figureOf(method: string, a: unknown[]): Figure | null {
  const n = (i: number) => Number(a[i])
  const box = (x: number, y: number, w: number, h: number): Box => ({ x: Math.min(x, x + w), y: Math.min(y, y + h), w: Math.abs(w), h: Math.abs(h) })
  if (method === 'rect') return { kind: 'rect', ...box(n(0), n(1), n(2), n(3)), r: 0 }
  if (method === 'roundRect') return { kind: 'rect', ...box(n(0), n(1), n(2), n(3)), r: radius(a[4]) }
  if (method === 'arc' && Math.abs(n(4) - n(3)) >= Math.PI * 1.999) return { kind: 'circle', x: n(0) - n(2), y: n(1) - n(2), w: n(2) * 2, h: n(2) * 2, r: n(2) }
  if (method === 'ellipse' && Math.abs(n(6) - n(5)) >= Math.PI * 1.999 && Math.abs(n(4)) < 1e-3)
    return { kind: 'circle', x: n(0) - n(2), y: n(1) - n(3), w: n(2) * 2, h: n(3) * 2, r: Math.min(n(2), n(3)) }
  return null
}

const SHAPING = ['rect', 'roundRect', 'arc', 'ellipse', 'moveTo', 'lineTo', 'bezierCurveTo', 'quadraticCurveTo', 'arcTo']

const add = (path: Path, method: string, a: unknown[]): Path => (path === undefined ? figureOf(method, a) : null)

/** Un `Path2D` que apunta lo que le dibujan. */
function recordingPath(Base: typeof Path2D, known: WeakMap<Path2D, Path>): typeof Path2D {
  return class extends Base {
    constructor(from?: Path2D | string) {
      super(from)
      known.set(this, from === undefined ? undefined : typeof from === 'string' ? null : known.get(from))
      const target = this as unknown as Record<string, (...args: unknown[]) => void>
      for (const method of [...SHAPING, 'addPath']) {
        const original = (Base.prototype as unknown as Record<string, (...args: unknown[]) => void>)[method]
        target[method] = (...args: unknown[]) => {
          known.set(this, add(known.get(this), method, args))
          original.apply(this, args)
        }
      }
    }
  }
}

const solid = (style: unknown): string | null => (typeof style === 'string' ? style : null)

/** `#rrggbb` o `#rrggbbaa`, con la opacidad del momento ya puesta; null si no se ve. */
function colorOf(style: unknown, alpha: number): string | null {
  const text = solid(style)
  if (!text) return null
  let parts: number[]
  if (text.startsWith('#')) {
    const hex = text.length === 4 ? [...text.slice(1)].map((c) => c + c).join('') : text.slice(1)
    parts = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16))
    parts.push(hex.length >= 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1)
  } else {
    parts = text.slice(text.indexOf('(') + 1, -1).split(',').map(Number)
    if (parts.length === 3) parts.push(1)
  }
  const opacity = parts[3] * alpha
  if (parts.some((p) => !Number.isFinite(p)) || opacity < 0.04) return null
  const pair = (v: number) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')
  return `#${parts.slice(0, 3).map(pair).join('')}${opacity < 0.995 ? pair(opacity * 255) : ''}`
}

const SYSTEM: [string, string][] = [
  ['inter', 'inter'],
  ['dm sans', 'dm'],
  ['segoe', 'segoe'],
  ['arial', 'arial'],
  ['georgia', 'georgia'],
  ['impact', 'impact'],
  ['bahnschrift', 'bahnschrift'],
  ['consolas', 'consolas'],
]

/** De la letra del lienzo (`italic 600 48px "Inter", sans-serif`) a los campos de un texto. */
export function fontOf(css: string): Partial<Title> & { px: number } {
  const px = Number(/([\d.]+)px/.exec(css)?.[1] ?? 16)
  const before = css.slice(0, css.indexOf('px'))
  const family = css.slice(css.indexOf('px') + 2).split(',')[0].replace(/["']/g, '').trim()
  const weight = /\bbold\b/.test(before) ? 700 : Number(/\b([1-9]00)\b/.exec(before)?.[1] ?? 400)
  const low = family.toLowerCase()
  const known = SYSTEM.find(([name]) => low.startsWith(name))?.[1]
  const bold = weight >= 600
  return {
    px,
    bold,
    ...(weight !== (bold ? 700 : 400) ? { weight } : {}),
    ...(/\bitalic\b/.test(before) ? { italic: true } : {}),
    ...(family ? { font: known ?? `sys:${family}` } : {}),
  }
}

/** Junta las letras o palabras sueltas de una misma línea (las piezas que escriben poco a poco). */
export function joinRuns(runs: Run[]): Run[] {
  const out: Run[] = []
  for (const run of runs) {
    const last = out.at(-1)
    const gap = last ? run.left - last.right : 0
    if (last && Math.abs(run.base - last.base) < 1 && run.font === last.font && run.color === last.color && gap > -run.size * 0.2 && gap < run.size * 0.8) {
      last.text += (gap > run.size * 0.18 && !last.text.endsWith(' ') ? ' ' : '') + run.text
      last.right = run.right
    } else out.push({ ...run })
  }
  return out.filter((r) => r.text.trim())
}

const textLayer = (run: Run, size: Size): Native => {
  const text = run.text.trim()
  const { px: _px, ...font } = fontOf(run.font)
  const width = (run.right - run.left) / size.width
  return {
    name: text.slice(0, 28),
    title: {
      text,
      // La letra de un texto se mide sobre el alto, pero en cuadros estrechos manda el ancho (como en titles.ts).
      size: run.size / Math.min(size.height, size.width * 1.2),
      color: run.color,
      box: false,
      bold: false,
      align: 'center',
      x: (run.left + run.right) / 2 / size.width,
      // El centro de las mayúsculas queda un tercio de la letra por encima de la línea de base.
      y: (run.base - run.size * 0.34) / size.height,
      ...(width > 0.88 ? { blockWidth: Math.min(2, width + 0.08) } : {}),
      ...font,
      ...(run.shadow ? {} : { flat: true }),
    },
  }
}

const shapeLayer = (f: Figure, color: string, size: Size, extra: Partial<NonNullable<Title['shape']>>): Native => ({
  name: f.kind === 'circle' ? 'Círculo' : f.r > 0 ? 'Tarjeta' : 'Rectángulo',
  title: {
    text: '',
    size: 0.1,
    color,
    box: false,
    bold: false,
    align: 'center',
    x: (f.x + f.w / 2) / size.width,
    y: (f.y + f.h / 2) / size.height,
    flat: true,
    shape: {
      kind: f.kind,
      width: f.w / size.height,
      height: f.h / size.height,
      ...(f.kind === 'rect' && f.r > 0 ? { corner: Math.min(1, (2 * f.r) / Math.max(1e-6, Math.min(f.w, f.h))) } : {}),
      ...extra,
    },
  },
})

const inside = (f: Box, clip: Box) => f.x >= clip.x - 1.5 && f.y >= clip.y - 1.5 && f.x + f.w <= clip.x + clip.w + 1.5 && f.y + f.h <= clip.y + clip.h + 1.5

/**
 * Lo que cada parte de la pieza pinta en el segundo `t`, a tamaño `size`: sus capas nativas, o null si esa parte no se
 * puede repetir con textos y formas. Las partes que en ese instante no pintan nada no salen.
 */
export function nativeParts(title: Title, size: Size, t: number, seconds = 4): Map<number, Native[] | null> {
  const graphic = title.graphic!
  const { sites } = scanParts(title, drawGraphic)
  const canvas = new OffscreenCanvas(size.width, size.height)
  const g = canvas.getContext('2d')!
  const shapes = new Map<number, Native[]>()
  const runs = new Map<number, Run[]>()
  const refused = new Set<number>()
  const only = graphic.only?.length ? new Set(graphic.only) : null
  const hidden = new Set(graphic.hide)

  const known = new WeakMap<Path2D, Path>()
  const Original = globalThis.Path2D
  let path: Path
  /** Recortes en vigor; null es uno que no se sabe medir. */
  let clips: (Box | null)[] = []
  const saved: (Box | null)[][] = []

  const target = g as unknown as Record<string, (...args: unknown[]) => unknown>
  const wrapped = [...SHAPING, 'beginPath', 'save', 'restore', 'clip']
  const proto = Object.getPrototypeOf(g) as Record<string, (...args: unknown[]) => unknown>
  for (const name of wrapped) {
    target[name] = (...args: unknown[]) => {
      if (name === 'beginPath') path = undefined
      else if (name === 'save') saved.push([...clips])
      else if (name === 'restore') clips = saved.pop() ?? []
      else if (name === 'clip') {
        // El trazado en curso ya va colocado; un Path2D, en las medidas de ahora.
        const own = args[0] instanceof Original ? known.get(args[0]) : undefined
        clips.push(args[0] instanceof Original ? (own ? placed(own, g.getTransform()) : null) : (path ?? null))
      } else {
        // Se guarda ya colocada: la transformación puede cambiar antes de pintar.
        const next = add(path, name, args)
        path = next ? placed(next, g.getTransform()) : null
      }
      return proto[name].apply(g, args)
    }
  }

  const record = (id: number, method: Method, args: unknown[]): void => {
    const refuse = () => void refused.add(id)
    if (method === 'drawImage' || method === 'strokeText') return refuse()
    if (g.globalCompositeOperation !== 'source-over' || g.filter !== 'none') return refuse()
    const tone = graphic.tones?.[id]
    const style = tone ?? (method.startsWith('stroke') ? g.strokeStyle : g.fillStyle)
    if (!solid(style)) return refuse()
    const color = colorOf(style, g.globalAlpha)
    // Invisible en este instante: ni cuenta ni estorba.
    if (!color) return
    const shadow = g.shadowBlur > 0 && colorOf(g.shadowColor, 1) !== null
    const matrix = g.getTransform()

    if (method === 'fillText') {
      if (Math.abs(matrix.b) > 1e-4 || Math.abs(matrix.c) > 1e-4 || matrix.a <= 0) return refuse()
      const raw = String(args[0])
      const text = graphic.words?.[raw] ?? raw
      const font = g.font
      const px = fontOf(font).px
      const width = Math.min(g.measureText(text).width, Number(args[3] ?? Infinity))
      const x = Number(args[1])
      const align = g.textAlign
      const left = align === 'center' ? x - width / 2 : align === 'right' || align === 'end' ? x - width : x
      const drop = g.textBaseline === 'middle' ? 0.34 : g.textBaseline === 'top' || g.textBaseline === 'hanging' ? 0.84 : 0
      const run: Run = {
        text,
        left: matrix.a * left + matrix.e,
        right: matrix.a * (left + width) + matrix.e,
        base: matrix.d * (Number(args[2]) + drop * px) + matrix.f,
        size: px * matrix.d,
        font,
        color,
        shadow,
      }
      const box = { x: run.left, y: run.base - run.size, w: run.right - run.left, h: run.size * 1.25 }
      // Un texto que la pieza deja fuera del cuadro se queda con ella: como capa de texto se metería dentro.
      const frame = { x: 0, y: 0, w: size.width, h: size.height }
      if (!inside(box, frame) || clips.some((c) => !c || !inside(box, c))) return refuse()
      runs.set(id, [...(runs.get(id) ?? []), run])
      return
    }

    const figure =
      method === 'fillRect' || method === 'strokeRect'
        ? placed(figureOf('rect', args)!, matrix)
        : args[0] instanceof Original
          ? ((known.get(args[0]) && placed(known.get(args[0]) as Figure, matrix)) ?? null)
          : (path ?? null)
    if (!figure || figure.w < 0.5 || figure.h < 0.5) return refuse()
    if (clips.some((c) => !c || !inside(figure, c))) return refuse()
    const line = method === 'stroke' || method === 'strokeRect'
    const dashed = line && g.getLineDash().length > 0
    const layer = shapeLayer(figure, color, size, {
      ...(line ? { fill: false, stroke: (g.lineWidth * matrix.a) / size.height, ...(dashed ? { dash: true } : {}) } : {}),
      ...(shadow ? { shadow: Math.max(0.2, Math.min(1, g.shadowBlur / (size.height * 0.05))) } : {}),
    })
    shapes.set(id, [...(shapes.get(id) ?? []), layer])
  }

  globalThis.Path2D = recordingPath(Original, known)
  try {
    const plain = whole(title)
    observe(
      {
        paint: (site, method, _style, _text, args) => {
          const id = sites.get(site)
          if (id === undefined || hidden.has(id) || (only && !only.has(id))) return { skip: true }
          record(id, method, args ?? [])
          return {}
        },
        word: (text) => graphic.words?.[text] ?? text,
      },
      () => drawGraphic(g, plain, size, t, seconds),
    )
  } finally {
    globalThis.Path2D = Original
    for (const name of wrapped) delete target[name]
  }

  const out = new Map<number, Native[] | null>()
  for (const id of new Set([...shapes.keys(), ...runs.keys(), ...refused])) {
    const texts = joinRuns(runs.get(id) ?? []).map((r) => textLayer(r, size))
    const all = [...(shapes.get(id) ?? []), ...texts]
    out.set(id, refused.has(id) || !all.length || all.length > MOST ? null : all)
  }
  return out
}
