/**
 * La colocación de una capa, propiedad por propiedad: cada una puede llevar sus claves y su curva,
 * aparte de las demás (como separar dimensiones en After Effects). Lo que no tenga pista propia
 * sale de los fotogramas clave de siempre o de cómo está puesta la capa.
 * El instante de una clave es del original (en textos, formas y fotos, desde su principio).
 */
import type { FxTrack } from './fxanim.ts'
import { trackValue } from './fxanim.ts'
import { poseAt, type Keyframe, type Pose } from './keyframes.ts'
import { sourceAt, type Clip } from './timeline.ts'

export type Channel = 'x' | 'y' | 'zoom' | 'scaleX' | 'scaleY' | 'rotate' | 'opacity' | 'anchorX' | 'anchorY' | 'z' | 'rotX' | 'rotY' | 'focus' | 'aperture' | 'lens' | 'goalX' | 'goalY' | 'goalZ'
export type Channels = Partial<Record<Channel, FxTrack>>

export const CHANNELS: Channel[] = ['x', 'y', 'zoom', 'scaleX', 'scaleY', 'rotate', 'opacity', 'anchorX', 'anchorY', 'z', 'rotX', 'rotY', 'focus', 'aperture', 'lens', 'goalX', 'goalY', 'goalZ']

/** La postura con todo: además, cuánto se estira a lo ancho y a lo alto y desde dónde crece y gira. */
export interface FullPose extends Pose {
  scaleX: number
  scaleY: number
  /** Punto de anclaje, desde el centro de la capa, en fracciones del cuadro. */
  anchorX: number
  anchorY: number
  /** En 3D (ver solid3d.ts). */
  z: number
  rotX: number
  rotY: number
  focus: number
  aperture: number
  /** Solo en una cámara: la lente (mm) y el punto de interés de la de dos nodos. */
  lens: number
  goalX: number
  goalY: number
  goalZ: number
}

/** La que tiene en el instante `at` del original. */
export function fullPose(clip: Clip, at: number): FullPose {
  const look = clip.look
  const base: Pose = clip.keys?.length
    ? poseAt(clip.keys, at, clip.keyEase)
    : { x: look?.x ?? 0, y: look?.y ?? 0, zoom: look?.zoom ?? 1, rotate: look?.rotate ?? 0, opacity: 1 }
  const out: FullPose = {
    ...base,
    scaleX: look?.scaleX ?? 1,
    scaleY: look?.scaleY ?? 1,
    anchorX: look?.anchorX ?? 0,
    anchorY: look?.anchorY ?? 0,
    z: look?.z ?? 0,
    rotX: look?.rotX ?? 0,
    rotY: look?.rotY ?? 0,
    focus: look?.focus ?? 3,
    aperture: look?.aperture ?? 0,
    lens: look?.lens ?? 50,
    goalX: look?.goalX ?? 0,
    goalY: look?.goalY ?? 0,
    goalZ: look?.goalZ ?? 0,
  }
  for (const name of CHANNELS) {
    const track = clip.channels?.[name]
    if (track?.keys.length) out[name] = trackValue(track, at)
  }
  return out
}

export const hasChannels = (clip: Clip) => Object.values(clip.channels ?? {}).some((t) => t?.keys.length)

/** Estirada o con otro anclaje, aunque esté quieta. */
const stretched = (clip: Clip) => Boolean(clip.look && ((clip.look.scaleX ?? 1) !== 1 || (clip.look.scaleY ?? 1) !== 1 || clip.look.anchorX || clip.look.anchorY))

/** Una capa 3D: lleva profundidad o giro en 3D, fijos o con claves. */
export const is3D = (clip: Clip) =>
  !clip.cam && Boolean(clip.look?.z || clip.look?.rotX || clip.look?.rotY || clip.channels?.z?.keys.length || clip.channels?.rotX?.keys.length || clip.channels?.rotY?.keys.length)

/** ¿Hay que calcular su colocación en cada instante? */
export const isPlaced = (clip: Clip) => Boolean(clip.keys?.length) || hasChannels(clip) || stretched(clip) || is3D(clip)

/**
 * Las pistas sueltas convertidas en fotogramas clave corrientes (treinta por segundo), para lo
 * que solo entiende de claves: recortes entre capas, compuestos y miniaturas.
 */
export function baked<T extends Clip>(clip: T): T {
  if (!(['x', 'y', 'zoom', 'rotate', 'opacity'] as const).some((name) => clip.channels?.[name]?.keys.length)) return clip
  const steps = Math.max(1, Math.min(3000, Math.ceil((clip.to - clip.from) * 30)))
  const keys: Keyframe[] = Array.from({ length: steps + 1 }, (_, i) => {
    const at = clip.from + ((clip.to - clip.from) * i) / steps
    const { x, y, zoom, rotate, opacity } = fullPose(clip, at)
    return { at: Math.round(at * 1e4) / 1e4, x, y, zoom, rotate, opacity }
  })
  // Estirar, anclar y lo de 3D no caben en una clave: esas pistas se quedan.
  const rest = Object.fromEntries(Object.entries(clip.channels!).filter(([name, track]) => track && !['x', 'y', 'zoom', 'rotate', 'opacity'].includes(name)))
  return { ...clip, keys, keyEase: 'linear', channels: Object.keys(rest).length ? rest : undefined }
}

/** Hacia dónde va en ese instante, en grados (0 = hacia la derecha); 0 si está quieta. */
export function heading(clip: Clip, at: number, canvas: { width: number; height: number }): number {
  // Si en ese momento casi no se mueve, se mira un tramo más largo.
  for (const reach of [0.02, 0.15, 0.6]) {
    const [before, after] = [fullPose(clip, at - reach), fullPose(clip, at + reach)]
    const [dx, dy] = [(after.x - before.x) * canvas.width, (after.y - before.y) * canvas.height]
    if (Math.hypot(dx, dy) > 0.5) return (Math.atan2(dy, dx) * 180) / Math.PI
  }
  return 0
}

/** La postura `offset` segundos después de empezar la capa. */
export const poseAfter = (clip: Clip, offset: number): FullPose => fullPose(clip, sourceAt(clip, offset))
