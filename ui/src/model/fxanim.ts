/**
 * Las propiedades añadidas, animadas: cada una con sus propias claves, aparte de las de posición.
 * El instante de una clave es del original (en textos y formas, desde su principio), así siguen en
 * su sitio al recortar o dividir la capa.
 */
import { bezierAt, easeBy, SAME, type Bezier, type KeyEase } from './keyframes.ts'
import type { FxId, LayerFx } from './layerfx.ts'
import type { Title } from './title.ts'
import type { MaskNumber } from './mask.ts'
import { pathAt } from './pen.ts'
import { evaluateExpression } from './expressions.ts'

export type FxParam = 'glow.size' | 'shadow.size' | 'shadow.x' | 'shadow.y' | 'blur' | 'brightness' | 'contrast' | 'saturation' | 'hue'

export interface FxTrack {
  /** El tercer dato es la curva propia desde esa clave hasta la siguiente. */
  keys: [at: number, value: number, curve?: Bezier][]
  ease?: KeyEase
  /** Expresión que se calcula en cada cuadro sobre lo que dan las claves (ver expressions.ts), p. ej. «wiggle(2, 0.05)». */
  expr?: string
}

/** Números del dibujo que se pueden animar: de un texto o de una forma (ver props.ts). */
export type TitleProp = 'size' | 'spacing' | 'leading' | 'skew' | 'backdrop' | `shape.${string}` | `anim.${number}.${string}`
export type PropKeys = Partial<Record<TitleProp, FxTrack>>

export type FxKeys = Partial<Record<FxParam, FxTrack>>

/** Lo que se puede animar de cada propiedad. */
export const ANIMATABLE: Record<FxId, [param: FxParam, name: string][]> = {
  glow: [['glow.size', 'Hasta dónde llega']],
  shadow: [
    ['shadow.size', 'Suavidad'],
    ['shadow.x', 'A los lados'],
    ['shadow.y', 'Hacia abajo'],
  ],
  blur: [['blur', 'Desenfoque']],
  brightness: [['brightness', 'Brillo']],
  contrast: [['contrast', 'Contraste']],
  saturation: [['saturation', 'Saturación']],
  hue: [['hue', 'Tono']],
}

export const ownerOf = (param: FxParam) => param.split('.')[0] as FxId

const round = (v: number) => Math.round(v * 1e5) / 1e5

export function readFx(fx: LayerFx | undefined, param: FxParam): number | undefined {
  const [id, part] = param.split('.') as [FxId, string?]
  const value = fx?.[id]
  return value === undefined ? undefined : part ? (value as unknown as Record<string, number>)[part] : (value as number)
}

/** Una copia con ese número cambiado; si la propiedad no está puesta, tal cual. */
export function writeFx(fx: LayerFx | undefined, param: FxParam, value: number): LayerFx {
  const [id, part] = param.split('.') as [FxId, string?]
  if (fx?.[id] === undefined) return fx ?? {}
  return { ...fx, [id]: part ? { ...(fx[id] as object), [part]: value } : value }
}

/** El número en ese instante: antes de la primera clave y después de la última, quieto. */
export function trackValue(track: FxTrack, at: number): number {
  const keyed = keyedValue(track, at)
  if (!track.expr) return keyed
  const { keys } = track
  const range: [number, number] | undefined = keys.length > 1 ? [keys[0][0], keys[keys.length - 1][0]] : undefined
  return evaluateExpression(track.expr, { time: at, value: keyed, valueAt: (t) => keyedValue(track, t), keyRange: range }) ?? keyed
}

/** Lo que dan solo las claves, sin la expresión. */
function keyedValue({ keys, ease = 'smooth' }: FxTrack, at: number): number {
  const next = keys.findIndex(([time]) => time > at)
  if (next === 0) return keys[0][1]
  if (next < 0) return keys[keys.length - 1][1]
  const [from, a, curve] = keys[next - 1]
  const [to, b] = keys[next]
  const raw = (at - from) / Math.max(1e-6, to - from)
  return a + (b - a) * (curve ? bezierAt(curve, Math.max(0, Math.min(1, raw))) : easeBy(ease, raw))
}

/** Las propiedades tal como están en ese instante. */
export function fxAt(fx: LayerFx | undefined, keys: FxKeys | undefined, at: number): LayerFx | undefined {
  if (!keys) return fx
  let now = fx
  for (const [param, track] of Object.entries(keys) as [FxParam, FxTrack][])
    if (track.keys.length && now?.[ownerOf(param)] !== undefined) now = writeFx(now, param, round(trackValue(track, at)))
  return now
}

/** Si en ese tramo algo cambia: entonces cada cuadro es un dibujo distinto. */
export function fxMoves(keys: FxKeys | undefined, from: number, to: number): boolean {
  return Object.values(keys ?? {}).some(
    (track) =>
      // Con expresión puede cambiar en cualquier momento.
      Boolean(track?.expr) ||
      track!.keys.some(([time, value], i) => {
        const next = track!.keys[i + 1]
        return Boolean(next) && next[1] !== value && next[0] > from + 0.001 && time < to - 0.001
      }),
  )
}

export const keyIndex = (track: FxTrack | undefined, at: number): number => (track?.keys ?? []).findIndex(([time]) => Math.abs(time - at) < SAME)

/** Pone o cambia la clave de ese instante. */
export function setFxKey(track: FxTrack | undefined, at: number, value: number): FxTrack {
  const found = keyIndex(track, at)
  const curve = found >= 0 ? track!.keys[found][2] : undefined
  const key: FxTrack['keys'][number] = [round(found >= 0 ? track!.keys[found][0] : at), round(value), ...(curve ? [curve] : [])] as FxTrack['keys'][number]
  const others = (track?.keys ?? []).filter((_, i) => i !== found)
  return { ...track, keys: [...others, key].sort((a, b) => a[0] - b[0]) }
}

/** La curva del tramo que empieza en la clave `index`; sin curva, la de todas. */
export const setFxCurve = (track: FxTrack, index: number, curve: Bezier | undefined): FxTrack => ({
  ...track,
  keys: track.keys.map((k, i): FxTrack['keys'][number] => (i !== index ? k : curve ? [k[0], k[1], curve] : [k[0], k[1]])),
})

export function removeFxKey(track: FxTrack, at: number): FxTrack | undefined {
  const keys = track.keys.filter(([time]) => Math.abs(time - at) >= SAME)
  return keys.length ? { ...track, keys } : undefined
}

/** Animaciones de un clic, a partir del valor que tiene puesto. */
export const FX_PRESETS = [
  ['rise', 'Sube al empezar'],
  ['fall', 'Baja al empezar'],
  ['leave', 'Baja al terminar'],
  ['grow', 'Sube al terminar'],
  ['pulse', 'Late'],
] as const

export type FxPreset = (typeof FX_PRESETS)[number][0]

/** `from` es el instante del original donde empieza la capa y `length` lo que dura. */
export function presetTrack(preset: FxPreset, value: number, from: number, length: number): FxTrack {
  const span = round(Math.min(0.8, length / 2))
  const end = round(from + length)
  const keys = (list: [number, number][], ease: KeyEase = 'smooth'): FxTrack => ({ keys: list.map(([t, v]) => [round(t), round(v)]), ease })
  if (preset === 'rise') return keys([[from, 0], [from + span, value]], 'brake')
  if (preset === 'fall') return keys([[from, value], [from + span, 0]], 'brake')
  if (preset === 'leave') return keys([[end - span, value], [end, 0]], 'speed')
  if (preset === 'grow') return keys([[end - span, 0], [end, value]], 'speed')
  // Late una vez por segundo, entre un tercio y todo.
  const beats = Math.max(1, Math.min(60, Math.round(length)))
  const list: [number, number][] = []
  for (let i = 0; i <= beats * 2; i++) list.push([from + (length * i) / (beats * 2), i % 2 ? value : value * 0.35])
  return keys(list)
}

// ---------- Colores ----------

/** El de la capa, el segundo de una forma, el de acento de una pieza, el de la luz y el de la sombra. */
export type ColorParam = 'color' | 'color2' | 'accent' | 'glow.color' | 'shadow.color'

export interface ColorTrack {
  keys: [at: number, color: string][]
  ease?: KeyEase
}

export type ColorKeys = Partial<Record<ColorParam, ColorTrack>>

/** Rojo, verde, azul y opacidad (0–255) de «#rgb», «#rgba», «#rrggbb» o «#rrggbbaa». */
const channels = (hex: string): number[] => {
  const raw = hex.replace('#', '')
  const full = raw.length < 6 ? [...raw.slice(0, 4)].map((c) => c + c).join('') : raw.slice(0, 8)
  const alpha = full.length >= 8 ? parseInt(full.slice(6, 8), 16) : 255
  return [...[0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) || 0), Number.isNaN(alpha) ? 255 : alpha]
}

const hasAlpha = (hex: string) => {
  const size = hex.replace('#', '').length
  return size === 4 || size === 8
}

/** El color a medio camino entre dos, canal a canal. Si alguno trae opacidad, también la mezcla y la devuelve. */
export function mixColor(a: string, b: string, p: number): string {
  const [from, to] = [channels(a), channels(b)]
  const mixed = from.map((v, i) => Math.round(Math.max(0, Math.min(255, v + (to[i] - v) * p))).toString(16).padStart(2, '0'))
  return `#${(hasAlpha(a) || hasAlpha(b) ? mixed : mixed.slice(0, 3)).join('')}`
}

export function colorAt({ keys, ease = 'smooth' }: ColorTrack, at: number): string {
  const next = keys.findIndex(([time]) => time > at)
  if (next === 0) return keys[0][1]
  if (next < 0) return keys[keys.length - 1][1]
  const [from, a] = keys[next - 1]
  const [to, b] = keys[next]
  return mixColor(a, b, easeBy(ease, (at - from) / Math.max(1e-6, to - from)))
}

export const colorKeyIndex = (track: ColorTrack | undefined, at: number): number => (track?.keys ?? []).findIndex(([time]) => Math.abs(time - at) < SAME)

export function setColorKey(track: ColorTrack | undefined, at: number, color: string): ColorTrack {
  const found = colorKeyIndex(track, at)
  const key: [number, string] = [round(found >= 0 ? track!.keys[found][0] : at), color]
  const others = (track?.keys ?? []).filter((_, i) => i !== found)
  return { ...track, keys: [...others, key].sort((a, b) => a[0] - b[0]) }
}

export function removeColorKey(track: ColorTrack, at: number): ColorTrack | undefined {
  const keys = track.keys.filter(([time]) => Math.abs(time - at) >= SAME)
  return keys.length ? { ...track, keys } : undefined
}

export function colorMoves(keys: ColorKeys | undefined, from: number, to: number): boolean {
  return Object.values(keys ?? {}).some((track) =>
    track!.keys.some(([time, color], i) => {
      const next = track!.keys[i + 1]
      return Boolean(next) && next[1] !== color && next[0] > from + 0.001 && time < to - 0.001
    }),
  )
}

/** La máscara con sus números animados en el instante `at` (de un texto, una forma, una pieza, un video o una foto). */
export function maskAt<M extends Partial<Record<MaskNumber, number>>>(mask: M, keys: Partial<Record<MaskNumber, FxTrack>> | undefined, at: number): M {
  if (!keys) return mask
  const out = { ...mask }
  for (const [name, track] of Object.entries(keys) as [MaskNumber, FxTrack | undefined][]) if (track?.keys.length) (out as Record<MaskNumber, number>)[name] = round(trackValue(track, at))
  return out
}

/** ¿Tiene algo que cambia con el tiempo, además de moverse? */
export const isKeyed = (title: Title) =>
  Boolean(title.fxKeys || title.colorKeys || title.materialKeys || title.materialColors || title.propKeys || title.pathKeys || title.clipMask?.keys)

/** Los números del dibujo tal como están en ese instante. */
function withProps(title: Title, at: number): Title {
  let out = title
  for (const [param, track] of Object.entries(title.propKeys ?? {}) as [TitleProp, FxTrack][]) {
    if (!track?.keys.length) continue
    const value = round(trackValue(track, at))
    if (param.startsWith('anim.')) {
      const [, index, field] = param.split('.')
      if (out.animators?.[Number(index)]) out = { ...out, animators: out.animators.map((a, i) => (i === Number(index) ? { ...a, [field]: value } : a)) }
    } else if (param.startsWith('shape.')) {
      if (out.shape) out = { ...out, shape: { ...out.shape, [param.slice(6)]: value } }
    } else out = { ...out, [param]: value }
  }
  return out
}

/** La capa tal como se ve en ese instante: propiedades y colores en su sitio. */
export function titleAt(given: Title, at: number): Title {
  if (!isKeyed(given)) return given
  const title = withProps(given, at)
  let out: Title = { ...title, fx: fxAt(title.fx, title.fxKeys, at) }
  if (out.shape && title.pathKeys?.length) out = { ...out, shape: { ...out.shape, ...pathAt(title.pathKeys, at) } }
  if (title.clipMask?.keys) out = { ...out, clipMask: { mask: maskAt(title.clipMask.mask, title.clipMask.keys, at) } }
  if (out.material && (title.materialKeys || title.materialColors)) {
    const material = { ...out.material } as unknown as Record<string, unknown>
    for (const [param, track] of Object.entries(title.materialKeys ?? {})) if (track?.keys.length) material[param] = trackValue(track, at)
    for (const [param, track] of Object.entries(title.materialColors ?? {})) if (track?.keys.length) material[param] = colorAt(track, at)
    out = { ...out, material: material as unknown as Title['material'] }
  }
  for (const [param, track] of Object.entries(title.colorKeys ?? {}) as [ColorParam, ColorTrack][]) {
    if (!track.keys.length) continue
    const color = colorAt(track, at)
    if (param === 'color') out = { ...out, color, gradient: undefined }
    else if (param === 'color2' && out.shape) out = { ...out, shape: { ...out.shape, color2: color } }
    else if (param === 'accent' && out.graphic?.colors) out = { ...out, graphic: { ...out.graphic, colors: [color, ...out.graphic.colors.slice(1)] } }
    else if (param === 'glow.color' && out.fx?.glow) out = { ...out, fx: { ...out.fx, glow: { ...out.fx.glow, color } } }
    else if (param === 'shadow.color' && out.fx?.shadow) out = { ...out, fx: { ...out.fx, shadow: { ...out.fx.shadow, color } } }
  }
  return out
}

/** Quieta en ese instante, sin claves: para dibujarla una sola vez. */
export const frozenAt = (title: Title, at: number): Title => ({ ...titleAt(title, at), fxKeys: undefined, colorKeys: undefined, materialKeys: undefined, materialColors: undefined, propKeys: undefined, pathKeys: undefined, fxShift: undefined })

