/**
 * Timeline magnético: una lista de clips sin huecos. La posición de cada clip
 * sale de las duraciones anteriores, así que borrar siempre cierra el hueco.
 * Todas las funciones devuelven una lista nueva y no tocan la original.
 */

import type { VstSlot } from './vst.ts'
import type { Follow, Matte } from './links.ts'
import type { Channels } from './channels.ts'
import type { MaskNumber } from './mask.ts'
import type { FxTrack } from './fxanim.ts'
import type { FxKeys } from './fxanim.ts'
import type { LayerFx } from './layerfx.ts'
import type { Chroma } from './chroma.ts'
import type { Behind, Cutout } from './cutout.ts'
import type { Inner } from './compound.ts'
import type { SoundFx } from './voice.ts'
import type { Corners, Mask } from './mask.ts'
import type { Keyframe, KeyEase } from './keyframes.ts'
import { type Color } from './color.ts'
import { type Applied, type Transition } from './fx.ts'
import { type Motion } from './motion.ts'
import type { Clean } from './clean.ts'
import type { Fluid } from './fluid.ts'
import type { Puppet } from './puppet.ts'
import type { LayerStyle } from './layerstyle.ts'
import { rampOf, sourceAtTime, subCurve, timeAt, type Curve } from './ramp.ts'
import { type Title } from './title.ts'
import type { CornerKeys } from './tracked.ts'

/** Cómo se coloca la imagen en el cuadro. Sin nada: entera y centrada. */
export interface Look {
  /** Recortar para llenar el cuadro en vez de dejar franjas. */
  fill?: boolean
  /** 1 = tamaño ajustado. */
  zoom?: number
  /** Desplazamiento, en fracción del ancho y del alto del cuadro. */
  x?: number
  y?: number
  /** Grados en el sentido del reloj. */
  rotate?: number
  /** Estirada a lo ancho y a lo alto (1 = sin estirar). */
  scaleX?: number
  scaleY?: number
  /** Punto desde el que crece y gira, medido desde su centro en fracciones del cuadro. */
  anchorX?: number
  anchorY?: number
  /** En 3D: profundidad (alturas del cuadro, más es más lejos) e inclinación y vuelta, en grados. */
  z?: number
  rotX?: number
  rotY?: number
  /** Solo en una cámara: a qué distancia está lo nítido y cuánto desenfoca lo demás. */
  focus?: number
  aperture?: number
  /** Solo en una cámara: la lente en milímetros (50 si no se dice). */
  lens?: number
  /** 2 = cámara de dos nodos: mira siempre al punto de interés (goalX, goalY, goalZ) en vez de girar. */
  nodes?: 1 | 2
  goalX?: number
  goalY?: number
  goalZ?: number
  /** Fracción que se quita por la izquierda, arriba, derecha y abajo. */
  crop?: [number, number, number, number]
}

/** Apartados del inspector que se pueden apagar sin perder lo ajustado. */
export type Part = 'transform' | 'crop' | 'color' | 'effects' | 'motion'

export interface Clip {
  id: number
  /** Nombre puesto a la capa: es lo que enseña el timeline. */
  name?: string
  /** Color de tarjeta en el timeline (ver tags.ts); no cambia el video. */
  tag?: string
  /** Propiedades añadidas a un video o una foto, y las que cambian con el tiempo (ver fxanim.ts). */
  fx?: LayerFx
  fxKeys?: FxKeys
  mediaId: string
  /** Segundos del original. */
  from: number
  to: number
  /** 1 = volumen original. */
  volume: number
  muted: boolean
  /** Lienzo negro de la aplicación: crece con lo que se pone encima; el número es lo mínimo que dura. */
  canvas?: number
  /** Segundos de fundido de audio al empezar y al terminar. */
  fadeIn?: number
  fadeOut?: number
  /** Balance del sonido de -1 (izquierda) a 1 (derecha); sin definir, centrado. */
  pan?: number
  /** Balance que cambia con el tiempo: [segundo del original, balance de -1 a 1], en orden. Manda sobre `pan`. */
  pans?: [source: number, pan: number][]
  /** 2 = el doble de rápido; sin definir, 1. */
  speed?: number
  /** Curva de velocidad (ver ramp.ts); manda sobre `speed`. */
  curve?: Curve
  look?: Look
  /** Fotogramas clave (ver keyframes.ts): mandan sobre la posición, el tamaño y el giro. */
  keys?: Keyframe[]
  keyEase?: KeyEase
  /** Propiedades de colocación con claves y curva propias (ver channels.ts). */
  channels?: Channels
  /** La máscara animada, en segundos del original. */
  maskKeys?: Partial<Record<MaskNumber, FxTrack>>
  /** La capa gira hacia donde se mueve. */
  orient?: boolean
  /** Desenfoque de movimiento en lo que mueven sus claves. */
  motionBlur?: boolean
  /** La estela de toda la capa, de 0 a 6 (1 = la normal). Manda sobre los controles antiguos. */
  estela?: number
  /** Capa de ajuste que hace de cámara 3D para las capas 3D mientras dura (ver solid3d.ts). */
  cam?: boolean
  /** Pantalla verde o azul (ver chroma.ts). */
  chroma?: Chroma
  /** Quitar el fondo de una persona con el recorte analizado (ver cutout.ts). */
  cutout?: Cutout
  /** La capa pasa por detrás de la persona recortada de lo que tiene debajo (ver cutout.ts). */
  behind?: Behind
  /** Voz y ecualizador aplicados: el clip usa una copia y `dry` es el archivo sin tocar. */
  sound?: SoundFx & { dry: string }
  /** Estabilizado y obturador corregido: igual, con el video sin tocar en `dry`. */
  steady?: { smoothing: number; shutter: number; dry: string }
  /** Ruido, parpadeo, lente o vista de 360 arreglados: igual, con el video sin tocar en `dry` (ver clean.ts). */
  clean?: Clean
  /** Plugins VST puestos en el sonido: la cadena y, en `dry`, el archivo sin ellos (ver vst.ts). */
  vst?: { chain: VstSlot[]; dry: string }
  /** Cámara lenta fluida: el clip usa una copia con fotogramas intermedios (ver fluid.ts). */
  fluid?: Fluid
  /** Marioneta: puntos que deforman la imagen (ver puppet.ts). */
  puppet?: Puppet
  /** Sombra, resplandor y contorno de un video o una foto (ver layerstyle.ts). */
  layerStyle?: LayerStyle
  /** Clip compuesto: lo que lleva dentro (ver compound.ts). */
  inner?: Inner
  /** Forma que se deja ver, y esquinas movidas (ver mask.ts). */
  mask?: Mask
  corners?: Corners
  /** Esquinas que cambian con el tiempo: la imagen pegada a una superficie (ver tracked.ts). Mandan sobre `corners`. */
  cornerKeys?: CornerKeys
  /** Clip de texto: no usa ningún archivo. */
  title?: Title
  /** Los clips de un mismo grupo se eligen y mueven juntos. */
  group?: number
  /** Capa a la que sigue y capa que le sirve de recorte (ver follow.ts). */
  follow?: Follow
  matte?: Matte
  /** Corrección de color. */
  color?: Color
  /** Cómo se entra a este clip desde el anterior (solo en la pista principal). */
  transition?: Transition
  filter?: Applied
  effects?: Applied[]
  off?: Part[]
  /** Animaciones paramétricas al entrar, al salir y mientras dura (ver motion.ts). */
  motion?: Motion
  /** Modo de fusión con lo de debajo (ver blend.ts) y opacidad de 0 a 1. */
  blend?: string
  opacity?: number
  /**
   * Solo en lo abierto de un compuesto con opacidad (no se guarda; ver compound.ts): sus capas se pintan juntas en una
   * imagen aparte y esa imagen se funde entera, como una precomposición. `keys`: [segundos desde que empieza esta capa,
   * opacidad del compuesto], en orden.
   */
  fadeGroup?: { id: number; keys: [offset: number, opacity: number][] }
  /**
   * Solo en lo recortado a un tramo para verlo o exportarlo (no se guarda; ver range.ts): cómo era el clip entero, para que
   * sus animaciones sigan por donde iban. Su principio en el original, su velocidad, los segundos ya pasados y lo que duraba.
   */
  trimmed?: { from: number; rate: number; before: number; whole: number }
  /** Puntos de volumen [segundo del original, ganancia 0..1], en orden. */
  points?: [source: number, gain: number][]
}

export interface Placed {
  clip: Clip
  index: number
  start: number
  end: number
}

/** Ajusta un instante del original a un cuadro real de ese video. */
export type Snap = (mediaId: string, source: number) => number

/** Ningún clip queda más corto que esto. */
export const MIN_CLIP = 0.02
const EPS = 0.0005

let counter = 0
export const nextId = () => ++counter

/** Velocidad del clip; con curva, la media (segundos de original por segundo). */
export const speedOf = (clip: { speed?: number; curve?: Curve; from?: number; to?: number }): number => {
  if (!clip.curve) return clip.speed ?? 1
  const ramp = rampOf(clip.from!, clip.to!, clip.curve)
  return (clip.to! - clip.from!) / ramp.time.at(-1)!
}

/** Segundos que ocupa en el timeline. */
export const length = (clip: Clip) =>
  clip.curve ? rampOf(clip.from, clip.to, clip.curve).time.at(-1)! : (clip.to - clip.from) / (clip.speed ?? 1)

/** Instante del original que se ve `offset` segundos después de empezar el clip. */
export const sourceAt = (clip: Clip, offset: number) =>
  clip.curve ? sourceAtTime(rampOf(clip.from, clip.to, clip.curve), offset) : clip.from + offset * (clip.speed ?? 1)

/** A cuántos segundos del inicio del clip cae un instante del original. */
export const offsetOf = (clip: Clip, source: number) =>
  clip.curve ? timeAt(rampOf(clip.from, clip.to, clip.curve), source) : (source - clip.from) / (clip.speed ?? 1)

/**
 * Cambia qué trozo del original usa. Con curva, lo que se recorta se lleva su parte y
 * el resto conserva la forma; al alargar, la curva se estira.
 */
export function ranged<T extends Clip>(clip: T, from: number, to: number): T {
  if (!clip.curve || from < clip.from - EPS || to > clip.to + EPS) return { ...clip, from, to }
  const width = clip.to - clip.from
  return { ...clip, from, to, curve: subCurve(clip.curve, (from - clip.from) / width, (to - clip.from) / width) }
}

export const duration = (clips: Clip[]) => clips.reduce((sum, clip) => sum + length(clip), 0)

export function place(clips: Clip[]): Placed[] {
  let start = 0
  return clips.map((clip, index) => {
    const placed = { clip, index, start, end: start + length(clip) }
    start = placed.end
    return placed
  })
}

/** Clip que está bajo un instante del timeline; en una unión, el de la derecha. */
export function clipAt(clips: Clip[], time: number): Placed | null {
  const placed = place(clips)
  return placed.find((p) => time < p.end - EPS) ?? placed.at(-1) ?? null
}

/** Instantes donde empieza o termina un clip. */
export function boundaries(clips: Clip[]): number[] {
  return clips.length ? [0, ...place(clips).map((p) => p.end)] : []
}

/** El mismo clip sin transición: la segunda parte de un corte no la hereda. */
/** El clip tal como se ve: sin lo de los apartados apagados. */
export function effective<T extends Clip>(clip: T): T {
  const switchedOff = clip.effects?.some((e) => e.off)
  if (!clip.off?.length && !switchedOff) return clip
  const off = new Set(clip.off)
  const result = { ...clip }
  // Un efecto apagado con su ojo sigue en la lista, pero no llega a la imagen.
  if (switchedOff) result.effects = clip.effects!.filter((e) => !e.off)
  if (clip.look) {
    const { crop, ...rest } = clip.look
    result.look = { ...(off.has('transform') ? {} : rest), ...(crop && !off.has('crop') ? { crop } : {}) }
  }
  if (off.has('color')) {
    delete result.color
    delete result.filter
  }
  if (off.has('effects')) delete result.effects
  if (off.has('transform')) {
    delete result.keys
    delete result.channels
  }
  if (off.has('motion')) delete result.motion
  return result
}

export function entering<T extends Clip>(clip: T): T {
  if (!clip.transition) return clip
  const { transition: _, ...rest } = clip
  return rest as T
}

export function split(clips: Clip[], time: number, snap: Snap): Clip[] {
  const found = clipAt(clips, time)
  if (!found) return clips
  const { clip, index, start } = found
  const at = snap(clip.mediaId, sourceAt(clip, time - start))
  if (at - clip.from < MIN_CLIP || clip.to - at < MIN_CLIP) return clips
  return clips.toSpliced(
    index,
    1,
    { ...ranged(clip, clip.from, at), fadeOut: 0 },
    { ...ranged(entering(clip), at, clip.to), id: nextId(), fadeIn: 0 },
  )
}

/** Quita el tramo [a, b) del timeline y cierra el hueco. */
export function removeRange(clips: Clip[], a: number, b: number, snap: Snap): Clip[] {
  if (b - a < MIN_CLIP) return clips
  const result: Clip[] = []
  for (const { clip, start, end } of place(clips)) {
    if (end <= a + EPS || start >= b - EPS) {
      result.push(clip)
      continue
    }
    const head = a > start ? snap(clip.mediaId, sourceAt(clip, a - start)) : clip.from
    const tail = b < end ? snap(clip.mediaId, sourceAt(clip, b - start)) : clip.to
    const hasHead = head - clip.from >= MIN_CLIP
    if (hasHead) result.push({ ...ranged(clip, clip.from, head), fadeOut: 0 })
    if (clip.to - tail >= MIN_CLIP)
      result.push({ ...ranged(hasHead ? entering(clip) : clip, tail, clip.to), id: hasHead ? nextId() : clip.id, fadeIn: a > start ? 0 : clip.fadeIn })
  }
  return result
}

export const remove = (clips: Clip[], ids: ReadonlySet<number>) => clips.filter((c) => !ids.has(c.id))

/** Quita desde el inicio del clip bajo el cursor hasta el cursor (tecla Q). */
export function trimStartTo(clips: Clip[], time: number, snap: Snap): Clip[] {
  const found = clipAt(clips, time)
  if (!found) return clips
  const { clip, index, start } = found
  const at = snap(clip.mediaId, sourceAt(clip, time - start))
  if (at - clip.from < EPS || clip.to - at < MIN_CLIP) return clips
  return clips.toSpliced(index, 1, ranged(clip, at, clip.to))
}

/** Quita desde el cursor hasta el final del clip (tecla W). */
export function trimEndTo(clips: Clip[], time: number, snap: Snap): Clip[] {
  const found = clipAt(clips, time)
  if (!found) return clips
  const { clip, index, start } = found
  const at = snap(clip.mediaId, sourceAt(clip, time - start))
  if (clip.to - at < EPS || at - clip.from < MIN_CLIP) return clips
  return clips.toSpliced(index, 1, ranged(clip, clip.from, at))
}

/** Cambia un borde arrastrándolo; nunca sale del original. */
export function setEdge(
  clips: Clip[],
  id: number,
  edge: 'from' | 'to',
  source: number,
  mediaDuration: number,
  snap: Snap,
): Clip[] {
  return clips.map((clip) => {
    if (clip.id !== id) return clip
    const limited =
      edge === 'from'
        ? Math.max(0, Math.min(source, clip.to - MIN_CLIP))
        : Math.min(mediaDuration, Math.max(source, clip.from + MIN_CLIP))
    const at = limited <= 0 ? 0 : limited >= mediaDuration ? mediaDuration : snap(clip.mediaId, limited)
    const result = edge === 'from' ? ranged(clip, at, clip.to) : ranged(clip, clip.from, at)
    // El ajuste al cuadro no puede dejar el clip vacío.
    return length(result) >= MIN_CLIP - EPS ? result : clip
  })
}

/** Mueve los clips elegidos para que queden delante del que ocupa `index`. */
export function move(clips: Clip[], ids: ReadonlySet<number>, index: number): Clip[] {
  const moving = clips.filter((c) => ids.has(c.id))
  if (!moving.length) return clips
  const before = clips.slice(0, index).filter((c) => !ids.has(c.id))
  const after = clips.slice(index).filter((c) => !ids.has(c.id))
  const result = [...before, ...moving, ...after]
  return result.every((c, i) => c === clips[i]) ? clips : result
}

export const insert = (clips: Clip[], added: Clip[], index: number) => clips.toSpliced(index, 0, ...added)

/** Copias con identificadores nuevos, para pegar o duplicar. */
export const copies = (clips: Clip[]) => clips.map((c) => ({ ...c, id: nextId() }))

export function duplicate(clips: Clip[], ids: ReadonlySet<number>): Clip[] {
  const chosen = clips.filter((c) => ids.has(c.id))
  if (!chosen.length) return clips
  const last = clips.findLastIndex((c) => ids.has(c.id))
  return insert(clips, copies(chosen), last + 1)
}

/** Dónde pegar: en la unión más cercana al cursor. */
export function insertionIndex(clips: Clip[], time: number): number {
  const placed = place(clips)
  const i = placed.findIndex((p) => time < (p.start + p.end) / 2)
  return i < 0 ? clips.length : i
}

export const newClip = (mediaId: string, mediaDuration: number): Clip => ({
  id: nextId(),
  mediaId,
  from: 0,
  to: mediaDuration,
  volume: 1,
  muted: false,
})
