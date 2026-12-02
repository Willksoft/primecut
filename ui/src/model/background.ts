/**
 * El fondo por defecto de todo proyecto. La pista principal nunca está vacía: sin videos lleva un fondo
 * negro (un hueco con `canvas`, ver gaps.ts) sobre el que se ponen textos, formas, gráficos, efectos y
 * sonidos. No es un archivo ni se guarda aparte, así que no hay nada que poner ni que se pueda perder.
 */
import type { Item } from './connected.ts'
import { ADJUSTMENT } from './fx.ts'
import { gap, isBase } from './gaps.ts'
import { length, type Clip } from './timeline.ts'

/** Lo que dura el fondo de un proyecto nuevo. */
export const DEFAULT_SECONDS = 5

/** El fondo por defecto: `seconds` de negro que no baja de `minimum` (por defecto, lo mismo). */
export const base = (seconds = DEFAULT_SECONDS, minimum = seconds): Clip => ({ ...gap(seconds), muted: true, canvas: minimum })

/** La cola negra que se añade sola detrás de un video cuando algo encima pasa de su final. */
export const tail = (seconds: number): Clip => ({ ...gap(seconds), muted: true, canvas: 0 })

/** Hasta dónde llega lo que se ve encima (la música más larga que el video se sigue cortando). */
export const reach = (items: Item[]): number =>
  items.filter((i) => i.lane > 0 && i.mediaId !== ADJUSTMENT).reduce((most, i) => Math.max(most, i.at + length(i)), 0)

/** No hay nada montado: solo el fondo por defecto, sin capas ni sonidos. */
export const isBlank = (clips: Clip[], items: Item[]): boolean => items.length === 0 && clips.every(isBase)

/**
 * La pista principal con su fondo: si se quedó sin nada, o solo con una cola que ya no cuelga de
 * ningún video, vuelve el fondo por defecto (de 5 s, o lo que lleguen las capas). Si no, la misma lista.
 */
export function withBase(clips: Clip[], items: Item[]): Clip[] {
  const lonely = clips.every((c) => isBase(c) && c.canvas === 0)
  if (!clips.length || lonely) return [base(Math.max(DEFAULT_SECONDS, Math.ceil(reach(items) * 100) / 100))]
  // Un fondo acortado a mano no vuelve a crecer: su mínimo es lo que quedó.
  const shortened = (c: Clip) => isBase(c) && c.canvas! > length(c) + 0.0005
  return clips.some(shortened) ? clips.map((c) => (shortened(c) ? { ...c, canvas: length(c) } : c)) : clips
}

/** Los proyectos de antes llevaban el fondo como un archivo `Base 16x9.png` junto al proyecto. */
const LEGACY = /(^|[\\/])Base (\d+x\d+|interior)( - [^\\/]*)?\.png$/i
export const isLegacyBase = (path: string | undefined): boolean => Boolean(path && LEGACY.test(path))
