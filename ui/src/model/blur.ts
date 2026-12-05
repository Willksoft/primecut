/**
 * El desenfoque de movimiento, en un solo sitio. Cada capa tiene una «estela» de 0 a 6
 * (100 % = como venía) y el proyecto un multiplicador de 0 a 2 (100 % = como ahora).
 *
 * Los proyectos antiguos tenían tres controles distintos. Mientras nadie toque la
 * estela de una capa, cada mecanismo conserva su valor de antes (`motionBlur`, el
 * desenfoque de las animaciones y el obturador de las piezas): se ven exactamente igual.
 */
import type { Clip } from './timeline.ts'
import { shutterOf } from './shutter.ts'

export const MOST_LAYER_BLUR = 6
export const MOST_PROJECT_BLUR = 2
export const DEFAULT_PROJECT_BLUR = 1

const limit = (value: number, max: number) => Math.max(0, Math.min(max, Number.isFinite(value) ? value : 0))

/** El valor puesto a mano en la capa, si lo hay. */
export const ownBlur = (clip: Pick<Clip, 'estela'>): number | undefined =>
  typeof clip.estela === 'number' && Number.isFinite(clip.estela) ? limit(clip.estela, MOST_LAYER_BLUR) : undefined

/** Lo que traía la capa antes de existir el control único; sirve para no cambiar nada. */
export function legacyBlur(clip: Pick<Clip, 'motionBlur' | 'motion' | 'title'>): number {
  if (clip.title?.graphic) return shutterOf(clip.title.graphic)
  if (clip.motionBlur || clip.motion?.blur) return 1
  return 0
}

/** El valor que se enseña y se cuenta de la capa. */
export const layerBlur = (clip: Pick<Clip, 'estela' | 'motionBlur' | 'motion' | 'title'>): number => ownBlur(clip) ?? legacyBlur(clip)

/** Lo que se aplica a lo que mueven los fotogramas clave (0 = nada). */
export const keyBlur = (clip: Pick<Clip, 'estela' | 'motionBlur'>): number =>
  ownBlur(clip) ?? (clip.motionBlur ? 1 : 0)

/** Lo que se aplica a las animaciones de clip (0 = nada). */
export const moveBlur = (clip: Pick<Clip, 'estela' | 'motion'>): number =>
  ownBlur(clip) ?? (clip.motion?.blur ? 1 : 0)

/** Lo que se aplica al dibujo de una pieza (0 = nada). */
export const pieceBlur = (clip: Pick<Clip, 'estela' | 'title'>): number =>
  ownBlur(clip) ?? (clip.title?.graphic ? shutterOf(clip.title.graphic) : 0)

/** El multiplicador del proyecto; lo que no se entiende vale 1 (como siempre). */
export const projectBlur = (value: unknown): number => {
  if (typeof value !== 'number' || !Number.isFinite(value)) return DEFAULT_PROJECT_BLUR
  return limit(value, MOST_PROJECT_BLUR)
}

/** La estela real: la de la capa por el multiplicador del proyecto. */
export const totalBlur = (clip: Pick<Clip, 'estela' | 'motionBlur' | 'motion' | 'title'>, project = DEFAULT_PROJECT_BLUR): number =>
  layerBlur(clip) * projectBlur(project)

/** Instantes a promediar para una estela: 1 es el de siempre. */
export function blurSamples(amount: number, usual: number): number {
  if (!(amount > 0)) return 1
  return Math.max(1, Math.min(16, Math.round(usual * Math.min(MOST_LAYER_BLUR, amount))))
}
