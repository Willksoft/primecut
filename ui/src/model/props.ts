/**
 * Todo lo que se puede animar de una capa, en una sola lista: la usan el panel, el visor y los
 * agentes. Cada propiedad lleva sus claves y su curva. Las de colocación se guardan en
 * `clip.channels`; las del dibujo de un texto o una forma, en `title.propKeys`.
 */
import { fullPose, type Channel } from './channels.ts'
import { backdropOf } from './glass.ts'
import { ANIMATOR_FIELDS, type AnimatorNumber } from './animators.ts'
import type { MaskNumber } from './mask.ts'
import { ANIMATED_ENTRIES, isAnimated } from './animfx.ts'
import { removeFxKey, setFxKey, setFxCurve, trackValue, keyIndex, type FxTrack, type TitleProp } from './fxanim.ts'
import type { Bezier } from './keyframes.ts'
import { EXPRESSION_LIMIT, expressionProblem } from './expressions.ts'
import type { Clip } from './timeline.ts'
import { TITLE, type Title } from './title.ts'

export interface Prop {
  /** `x`, `scaleX`, `size`, `shape.width`… */
  id: Channel | TitleProp | `mask.${MaskNumber}` | `effect.${string}`
  /** Cómo la llaman los agentes. */
  key: string
  name: string
  group: 'Colocación' | '3D' | 'Cámara' | 'Forma' | 'Trazo' | 'Deformar' | 'Repetidor' | 'Texto' | 'Animadores' | 'Máscara' | 'Efectos'
  min: number
  max: number
  /** Lo que se enseña es el valor por `factor`. */
  factor: number
  unit: string
  /** Lo que vale si no se ha puesto nada. */
  start: number
}

const prop = (group: Prop['group'], id: Prop['id'], key: string, name: string, min: number, max: number, start: number, factor = 1, unit = ''): Prop => ({
  id, key, name, group, min, max, start, factor, unit,
})

const PLACING: Prop[] = [
  prop('Colocación', 'x', 'x', 'Desplazamiento X', -2, 2, 0, 100, ' %'),
  prop('Colocación', 'y', 'y', 'Desplazamiento Y', -2, 2, 0, 100, ' %'),
  prop('Colocación', 'zoom', 'escala', 'Escala', 0.01, 10, 1, 100, ' %'),
  prop('Colocación', 'scaleX', 'escalaX', 'Estirar a lo ancho', 0.01, 10, 1, 100, ' %'),
  prop('Colocación', 'scaleY', 'escalaY', 'Estirar a lo alto', 0.01, 10, 1, 100, ' %'),
  prop('Colocación', 'rotate', 'giro', 'Rotación', -1440, 1440, 0, 1, '°'),
  prop('Colocación', 'opacity', 'opacidad', 'Opacidad', 0, 1, 1, 100, ' %'),
  prop('Colocación', 'anchorX', 'anclaX', 'Anclaje X', -1, 1, 0, 100, ' %'),
  prop('Colocación', 'anchorY', 'anclaY', 'Anclaje Y', -1, 1, 0, 100, ' %'),
  prop('3D', 'z', 'profundidad', 'Profundidad (más es más lejos)', -2.5, 20, 0, 100, ' %'),
  prop('3D', 'rotX', 'inclinacion3D', 'Inclinación 3D', -180, 180, 0, 1, '°'),
  prop('3D', 'rotY', 'giro3D', 'Giro 3D', -360, 360, 0, 1, '°'),
]

/**
 * Las propiedades de una cámara (ver cameras.ts). Los nombres para agentes son los de siempre
 * (`profundidad`, `giro3D`…) para que los proyectos y las órdenes de antes sigan valiendo.
 */
const cam = (id: Prop['id'], key: string, name: string, min: number, max: number, start: number, factor = 1, unit = '') =>
  prop('Cámara', id, key, name, min, max, start, factor, unit)
const CAMERA: Prop[] = [
  cam('x', 'x', 'Posición X', -2, 2, 0, 100, ' %'),
  cam('y', 'y', 'Posición Y', -2, 2, 0, 100, ' %'),
  cam('z', 'profundidad', 'Acercarse (negativo: alejarse)', -2.5, 20, 0, 100, ' %'),
  cam('rotX', 'inclinacion3D', 'Mirar arriba o abajo (inclinación)', -180, 180, 0, 1, '°'),
  cam('rotY', 'giro3D', 'Mirar a los lados (giro)', -360, 360, 0, 1, '°'),
  cam('goalX', 'objetivoX', 'Objetivo: X', -2, 2, 0, 100, ' %'),
  cam('goalY', 'objetivoY', 'Objetivo: Y', -2, 2, 0, 100, ' %'),
  cam('goalZ', 'objetivoZ', 'Objetivo: profundidad', -2.5, 20, 0, 100, ' %'),
  cam('lens', 'lente', 'Lente (mm)', 10, 300, 50, 1, ' mm'),
  cam('focus', 'enfoque', 'Distancia de enfoque', 0.3, 30, 3, 100, ' %'),
  cam('aperture', 'apertura', 'Desenfoque de campo', 0, 10, 0, 100, ' %'),
]
export const CAMERA_PROPS = CAMERA
/** Las que no se usan según el tipo: la de un nodo gira; la de dos nodos mira a su objetivo. */
const AIMING = ['goalX', 'goalY', 'goalZ']
const TURNING = ['rotX', 'rotY']

const SKEW = prop('Colocación', 'skew', 'inclinacion', 'Inclinación', -60, 60, 0, 1, '°')

const frosted = (group: Prop['group']) => prop(group, 'backdrop', 'desenfoqueDetras', 'Desenfocar lo de detrás', 0, 0.1, 0, 1000, '')

const FIGURE: Prop[] = [
  prop('Forma', 'shape.width', 'ancho', 'Ancho', 0.002, 3, 0.4, 100, ' %'),
  prop('Forma', 'shape.height', 'alto', 'Alto', 0.002, 3, 0.4, 100, ' %'),
  prop('Forma', 'shape.corner', 'esquinas', 'Esquinas', 0, 1, 0, 100, ' %'),
  prop('Forma', 'shape.turn', 'giroForma', 'Giro de la figura', -1440, 1440, 0, 1, '°'),
  prop('Forma', 'shape.angle', 'angulo', 'Ángulo del degradado', -720, 720, 90, 1, '°'),
  prop('Forma', 'shape.photoZoom', 'acercar', 'Acercar la foto', 1, 6, 1, 100, ' %'),
  frosted('Forma'),
  prop('Deformar', 'shape.bloat', 'abultar', 'Abultar o recoger', -1, 1, 0, 100, ' %'),
  prop('Deformar', 'shape.twist', 'retorcer', 'Retorcer', -720, 720, 0, 1, '°'),
  prop('Deformar', 'shape.zigzag', 'dientes', 'Dientes (zigzag)', 0, 0.2, 0, 1000, ''),
  prop('Deformar', 'shape.zigzagRidges', 'dientesCuantos', 'Cuántos dientes', 1, 200, 24, 1, ''),
  prop('Deformar', 'shape.wiggle', 'temblor', 'Temblor', 0, 0.15, 0, 1000, ''),
  prop('Deformar', 'shape.wiggleDetail', 'temblorDetalle', 'Detalle del temblor', 3, 120, 18, 1, ''),
  prop('Deformar', 'shape.wiggleSpeed', 'temblorVelocidad', 'Velocidad del temblor', 0, 12, 2, 1, ''),
  prop('Deformar', 'shape.roundAll', 'redondear', 'Redondear las esquinas', 0, 0.3, 0, 100, ' %'),
  prop('Trazo', 'shape.stroke', 'grosor', 'Grosor del borde', 0, 0.2, 0.008, 1000, ''),
  prop('Trazo', 'shape.trimStart', 'recorteInicio', 'Recortar: principio', 0, 1, 0, 100, ' %'),
  prop('Trazo', 'shape.trimEnd', 'recorteFin', 'Recortar: final', 0, 1, 1, 100, ' %'),
  prop('Trazo', 'shape.trimOffset', 'recorteDesplazamiento', 'Recortar: desplazar', -10, 10, 0, 100, ' %'),
  prop('Trazo', 'shape.dashLength', 'rayaLargo', 'Rayas: largo (0 = puntos)', 0, 40, 0, 1, '×'),
  prop('Trazo', 'shape.dashGap', 'rayaHueco', 'Rayas: hueco (0 = sin rayas)', 0, 60, 0, 1, '×'),
  prop('Trazo', 'shape.dashOffset', 'rayaDesplazar', 'Rayas: desplazar', -1000, 1000, 0, 1, '×'),
  prop('Repetidor', 'shape.repeatCount', 'copias', 'Copias', 1, 60, 1, 1, ''),
  prop('Repetidor', 'shape.repeatX', 'copiasX', 'Separación X', -2, 2, 0.06, 100, ' %'),
  prop('Repetidor', 'shape.repeatY', 'copiasY', 'Separación Y', -2, 2, 0, 100, ' %'),
  prop('Repetidor', 'shape.repeatRotate', 'copiasGiro', 'Giro de cada copia', -360, 360, 0, 1, '°'),
  prop('Repetidor', 'shape.repeatScale', 'copiasEscala', 'Tamaño de cada copia', 0.2, 2, 1, 100, ' %'),
  prop('Repetidor', 'shape.repeatOpacity', 'copiasOpacidad', 'Opacidad de la última', 0, 1, 1, 100, ' %'),
]

const WRITING: Prop[] = [
  prop('Texto', 'size', 'letra', 'Tamaño de letra', 0.005, 1, 0.07, 1000, ''),
  prop('Texto', 'spacing', 'espaciado', 'Espacio entre letras', -0.2, 2, 0, 100, ' %'),
  prop('Texto', 'leading', 'entrelineado', 'Entrelineado', 0.5, 5, 1.25, 100, ' %'),
  frosted('Texto'),
]

/** La máscara de un texto, forma o pieza (en videos y fotos todavía no se anima). */
const MASKING: Prop[] = [
  prop('Máscara', 'mask.x', 'mascaraX', 'Centro X de la máscara', -1, 2, 0.5, 100, ' %'),
  prop('Máscara', 'mask.y', 'mascaraY', 'Centro Y de la máscara', -1, 2, 0.5, 100, ' %'),
  prop('Máscara', 'mask.width', 'mascaraAncho', 'Ancho de la máscara', 0, 4, 0.6, 100, ' %'),
  prop('Máscara', 'mask.height', 'mascaraAlto', 'Alto de la máscara', 0, 4, 0.6, 100, ' %'),
  prop('Máscara', 'mask.turn', 'mascaraGiro', 'Giro de la máscara', -1440, 1440, 0, 1, '°'),
  prop('Máscara', 'mask.feather', 'mascaraDifuminado', 'Difuminado', 0, 100, 0, 1, ''),
  prop('Máscara', 'mask.round', 'mascaraEsquinas', 'Esquinas de la máscara', 0, 100, 0, 1, ''),
]

export const PROPS: Prop[] = [...PLACING, SKEW, ...FIGURE, ...WRITING.filter((p) => p.id !== 'backdrop'), ...MASKING]

/** Los nombres con que los agentes ya conocían algunos números de un animador; los demás, los de animators.ts. */
const SELECTOR_KEYS: Partial<Record<AnimatorNumber, string>> = { x: 'moverX', y: 'moverY', scale: 'agrandar', rotate: 'girar', alpha: 'opacidadLetras' }
const SELECTOR_EXTRA: Partial<Record<AnimatorNumber, string>> = {
  scaleX: 'estirarAncho', scaleY: 'estirarAlto', blur: 'desenfoqueLetras', skew: 'inclinarLetras', spacing: 'espaciadoLetras', wipe: 'barridoLetras', rise: 'asomarLetras', share: 'repartoEntrada', wiggle: 'temblorLetras',
}
/** Cada número de cada animador de texto: por dónde va su selector y todo lo que cambia. */
const selectors = (title: Title): Prop[] =>
  (title.animators ?? []).flatMap((animator, i) =>
    ANIMATOR_FIELDS.filter((f) => (animator.when ? f.group !== 'Selector' : f.field !== 'share')).map((f) =>
      prop('Animadores', `anim.${i}.${f.field}`, `${SELECTOR_KEYS[f.field] ?? SELECTOR_EXTRA[f.field] ?? f.key}${i + 1}`, `Animador ${i + 1}: ${f.name.toLowerCase()}`, f.min, f.max, f.rest, f.factor, f.unit),
    ),
  )

const selectorPart = (id: Prop['id']) => {
  if (!id.startsWith('anim.')) return null
  const [, index, field] = id.split('.')
  return { index: Number(index), field: field as AnimatorNumber }
}

/** La fuerza de cada efecto animado que lleve la capa. */
const strengths = (clip: Clip): Prop[] =>
  (clip.effects ?? [])
    .filter((e) => isAnimated(e.id))
    .map((e) => prop('Efectos', `effect.${e.id}`, `fuerza:${e.id}`, `Fuerza: ${ANIMATED_ENTRIES.find((x) => x.id === e.id)?.name ?? e.id}`, 0, 1, e.amount, 100, ' %'))

/** Las que tiene sentido ofrecer en esa capa. */
export function propsFor(clip: Clip): Prop[] {
  if (clip.cam) return CAMERA.filter((p) => !(clip.look?.nodes === 2 ? TURNING : AIMING).includes(p.id))
  const title: Title | undefined = clip.mediaId === TITLE ? clip.title : undefined
  // La máscara se anima en cualquier capa: texto, forma, pieza, video o foto.
  const extra = [...(clip.mask ? MASKING : []), ...strengths(clip)]
  // Los animadores también valen en una forma o una pieza (actúan sobre el bloque entero).
  if (!title || title.graphic) return [...PLACING, ...(title ? selectors(title) : []), ...extra]
  return [...PLACING, SKEW, ...(title.shape ? FIGURE : WRITING), ...selectors(title), ...extra]
}

const placing = (id: Prop['id']): id is Channel => PLACING.some((p) => p.id === id) || CAMERA.some((p) => p.id === id)

const maskPart = (id: Prop['id']) => (id.startsWith('mask.') ? (id.slice(5) as MaskNumber) : null)
const effectPart = (id: Prop['id']) => (id.startsWith('effect.') ? id.slice(7) : null)

export function trackOf(clip: Clip, prop: Prop): FxTrack | undefined {
  if (placing(prop.id)) return clip.channels?.[prop.id]
  const mask = maskPart(prop.id)
  if (mask) return clip.maskKeys?.[mask]
  const effect = effectPart(prop.id)
  if (effect) return clip.effects?.find((e) => e.id === effect)?.amountKeys
  return clip.title?.propKeys?.[prop.id as TitleProp]
}

/** El valor puesto, sin contar sus claves. */
function stored(clip: Clip, prop: Prop): number {
  const id = prop.id
  if (id === 'opacity') return clip.opacity ?? 1
  if (placing(id)) return clip.look?.[id as Exclude<Channel, 'opacity'>] ?? prop.start
  const mask = maskPart(id)
  if (mask) return clip.mask?.[mask] ?? prop.start
  const effect = effectPart(id)
  if (effect) return clip.effects?.find((e) => e.id === effect)?.amount ?? prop.start
  const selector = selectorPart(id)
  if (selector) return clip.title?.animators?.[selector.index]?.[selector.field] ?? prop.start
  // Una forma «Cristal» desenfoca aunque no lo tenga puesto.
  if (id === 'backdrop' && clip.title) return backdropOf(clip.title)
  const title = clip.title as unknown as Record<string, unknown> & { shape?: Record<string, unknown> }
  const value = id.startsWith('shape.') ? title?.shape?.[id.slice(6)] : title?.[id]
  return typeof value === 'number' ? value : prop.start
}

/** Lo que vale en el instante `at` del original. */
export function propValue(clip: Clip, prop: Prop, at: number): number {
  const track = trackOf(clip, prop)
  if (track?.keys.length) return trackValue(track, at)
  // Sin pista propia, la colocación puede venir de los fotogramas clave.
  if (placing(prop.id) && prop.id !== 'opacity') return fullPose(clip, at)[prop.id]
  if (prop.id === 'opacity' && clip.keys?.length) return fullPose(clip, at).opacity
  return stored(clip, prop)
}

const clean = <T extends object>(map: T): T | undefined => (Object.values(map).some(Boolean) ? map : undefined)

/** El cambio que hay que hacer al clip para que lleve esa pista (o ninguna). */
export function withTrack(clip: Clip, prop: Prop, track: FxTrack | undefined): Partial<Clip> {
  if (placing(prop.id)) return { channels: clean({ ...clip.channels, [prop.id]: track }) }
  const mask = maskPart(prop.id)
  if (mask) return { maskKeys: clean({ ...clip.maskKeys, [mask]: track }) }
  const effect = effectPart(prop.id)
  if (effect) return { effects: clip.effects?.map((e) => (e.id === effect ? { ...e, amountKeys: track } : e)) }
  if (!clip.title) return {}
  const propKeys = clean({ ...clip.title.propKeys, [prop.id]: track })
  return { title: { ...clip.title, propKeys } }
}

/** El cambio para dejar un valor fijo. */
export function withValue(clip: Clip, prop: Prop, value: number): Partial<Clip> {
  const v = Math.round(Math.max(prop.min, Math.min(prop.max, value)) * 1e5) / 1e5
  const id = prop.id
  if (id === 'opacity') return { opacity: v }
  if (placing(id)) return { look: { ...clip.look, [id]: v } }
  const mask = maskPart(id)
  if (mask) return clip.mask ? { mask: { ...clip.mask, [mask]: v } } : {}
  const effect = effectPart(id)
  if (effect) return { effects: clip.effects?.map((e) => (e.id === effect ? { ...e, amount: v } : e)) }
  if (!clip.title) return {}
  const selector = selectorPart(id)
  if (selector) return { title: { ...clip.title, animators: clip.title.animators?.map((a, i) => (i === selector.index ? { ...a, [selector.field]: v } : a)) } }
  if (id.startsWith('shape.')) return clip.title.shape ? { title: { ...clip.title, shape: { ...clip.title.shape, [id.slice(6)]: v } } } : {}
  return { title: { ...clip.title, [id]: v } }
}

/** Cambiar el valor: si está animada, queda una clave en ese instante; si no, se cambia fijo. */
export function changeProp(clip: Clip, prop: Prop, value: number, at: number): Partial<Clip> {
  const track = trackOf(clip, prop)
  return track ? withTrack(clip, prop, setFxKey(track, at, Math.max(prop.min, Math.min(prop.max, value)))) : withValue(clip, prop, value)
}

/** Poner o quitar la clave de ese instante. Sin pista, empieza a estar animada. */
export function togglePropKey(clip: Clip, prop: Prop, at: number): Partial<Clip> {
  const track = trackOf(clip, prop)
  if (track && keyIndex(track, at) >= 0) {
    const rest = removeFxKey(track, at)
    // Al quitar la última, se queda como estaba en ese momento.
    return rest ? withTrack(clip, prop, rest) : mergeChange(clip, withTrack(clip, prop, undefined), (c) => withValue(c, prop, trackValue(track, at)))
  }
  return withTrack(clip, prop, setFxKey(track, at, propValue(clip, prop, at)))
}

/**
 * Poner o quitar la expresión de una propiedad (`null` o vacía la quita). Sin claves, empieza con una en el segundo 0
 * con el valor que tiene: la expresión trabaja sobre `value`. Lanza si la fórmula está mal escrita.
 */
export function withExpression(clip: Clip, prop: Prop, expr: string | null): Partial<Clip> {
  const track = trackOf(clip, prop)
  const text = expr?.trim() ?? ''
  if (!text) {
    if (!track?.expr) return {}
    const { expr: _, ...rest } = track
    // Una sola clave que solo estaba para la expresión: vuelve a ser un valor fijo.
    if (rest.keys.length === 1) return mergeChange(clip, withTrack(clip, prop, undefined), (c) => withValue(c, prop, rest.keys[0][1]))
    return withTrack(clip, prop, rest)
  }
  const problem = expressionProblem(text)
  if (problem) throw new Error(`La expresión de «${prop.name}» no vale: ${problem}`)
  return withTrack(clip, prop, { ...(track ?? { keys: [[0, stored(clip, prop)]] }), expr: text })
}

/** Dos cambios seguidos sobre la misma capa. */
const mergeChange = (clip: Clip, first: Partial<Clip>, second: (c: Clip) => Partial<Clip>): Partial<Clip> => ({ ...first, ...second({ ...clip, ...first }) })

/** La curva del tramo que empieza en la clave `index` de esa propiedad. */
export const curveProp = (clip: Clip, prop: Prop, index: number, curve: Bezier | undefined): Partial<Clip> => {
  const track = trackOf(clip, prop)
  return track ? withTrack(clip, prop, setFxCurve(track, index, curve)) : {}
}

/** Lo que llegue de un proyecto guardado: solo pistas bien formadas. */
export function tidyTracks<T extends Record<string, FxTrack | undefined>>(given: unknown, known: readonly string[]): T | undefined {
  if (!given || typeof given !== 'object') return undefined
  const out: Record<string, FxTrack> = {}
  for (const [name, track] of Object.entries(given as Record<string, FxTrack>)) {
    if (!known.includes(name) || !Array.isArray(track?.keys)) continue
    const keys = track.keys.filter((k) => Array.isArray(k) && Number.isFinite(k[0]) && Number.isFinite(k[1])).sort((a, b) => a[0] - b[0])
    if (!keys.length) continue
    const { expr, ...rest } = track
    out[name] = { ...rest, keys, ...(typeof expr === 'string' && expr.trim() && expr.length <= EXPRESSION_LIMIT ? { expr: expr.trim() } : {}) }
  }
  return Object.keys(out).length ? (out as T) : undefined
}
