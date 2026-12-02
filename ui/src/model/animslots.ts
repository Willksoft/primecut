/**
 * Qué animaciones se pueden poner en cada tipo de capa. Es una sola lista para que el inspector, el
 * módulo «Animaciones» y los agentes ofrezcan lo mismo: si una capa puede entrar, salir y repetirse, no
 * debe depender de si es un texto «normal» o uno de los que ya traen animación.
 */
import { ADJUSTMENT } from './fx.ts'
import type { Clip } from './timeline.ts'
import { TITLE } from './title.ts'

export interface AnimationSlots {
  /** Entrada, salida y bucle «de texto» (ver anim.ts), también en formas y piezas. */
  textMotion: boolean
  /** En formas y piezas, entera: no hay letras, palabras ni líneas que repartir. */
  asBlock: boolean
  /** Animadores (ver animators.ts) con selector, entrada, salida y bucle. */
  animators: boolean
  /** Entrada, salida y «mientras dura» de cualquier capa (ver motion.ts). */
  clipMotion: boolean
  /** Fotogramas clave y propiedades. */
  keyframes: boolean
}

/** Lo que ofrece cada capa; sin capa, nada. */
export function slotsOf(clip: Pick<Clip, 'mediaId' | 'title' | 'inner' | 'cam'> | undefined): AnimationSlots {
  const none: AnimationSlots = { textMotion: false, asBlock: false, animators: false, clipMotion: false, keyframes: false }
  if (!clip || clip.cam) return none
  // Una capa de efectos solo abre, cierra o mueve la imagen de debajo.
  if (clip.mediaId === ADJUSTMENT) return { ...none, clipMotion: true }
  const title = clip.mediaId === TITLE ? clip.title : undefined
  const block = Boolean(title && (title.shape || title.graphic))
  return { textMotion: Boolean(title), asBlock: block, animators: Boolean(title), clipMotion: !clip.inner, keyframes: true }
}
