/**
 * Pegar atributos (como en Premiere) y fundido cruzado entre dos sonidos que se pisan.
 * Todo es puro: recibe clips y devuelve clips nuevos.
 */
import { length, type Clip } from './timeline.ts'

/** Lo que se ve: color, efectos, mezcla, movimiento y recortes. */
const LOOK_KEYS = [
  'look',
  'color',
  'filter',
  'effects',
  'off',
  'fx',
  'fxKeys',
  'blend',
  'opacity',
  'motion',
  'motionBlur',
  'estela',
  'chroma',
  'mask',
  'corners',
  'layerStyle',
] as const satisfies readonly (keyof Clip)[]

/** Lo que se oye: volumen, silencio, fundidos y balance. */
const SOUND_KEYS = ['volume', 'muted', 'fadeIn', 'fadeOut', 'pan'] as const satisfies readonly (keyof Clip)[]

export type AttributeKind = 'look' | 'sound'

export const ATTRIBUTE_NAMES: Record<AttributeKind, string> = { look: 'aspecto', sound: 'volumen y sonido' }

/**
 * Le pone al clip los atributos de otro: lo que el origen tiene, lo copia (sin compartir objetos); lo que no tiene, se
 * lo quita al destino. No toca el archivo, el tramo ni la posición.
 */
export function withAttributes<T extends Clip>(target: T, source: Clip, kind: AttributeKind): T {
  const next = { ...target } as unknown as Record<string, unknown>
  const original = source as unknown as Record<string, unknown>
  for (const key of kind === 'look' ? LOOK_KEYS : SOUND_KEYS) {
    if (original[key] === undefined) delete next[key]
    else next[key] = structuredClone(original[key])
  }
  return next as unknown as T
}

/** Lo mínimo para que un fundido se note. */
const MIN_FADE = 0.05

interface Placed extends Clip {
  at: number
}

/**
 * Funde un sonido en otro donde se pisan: el que empieza antes baja durante todo el solape y el otro sube. Null si no
 * se pisan lo bastante.
 */
export function crossfade<T extends Placed>(a: T, b: T): [T, T] | null {
  const [first, second] = a.at <= b.at ? [a, b] : [b, a]
  const overlap = Math.min(first.at + length(first), second.at + length(second)) - second.at
  if (overlap < MIN_FADE) return null
  const fade = Math.round(overlap * 100) / 100
  return [
    { ...first, fadeOut: fade },
    { ...second, fadeIn: fade },
  ]
}
