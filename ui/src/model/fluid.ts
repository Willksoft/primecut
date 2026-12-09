/**
 * Cámara lenta fluida: al frenar un video faltan fotogramas y la imagen va a saltos. Se hace una copia del tramo con
 * los fotogramas intermedios calculados (siguiendo el movimiento, o fundiendo uno con otro) y el clip usa esa copia.
 * La copia conserva los mismos segundos que el original, así que cortes y fotogramas clave no se mueven.
 */
import { speedAtPosition, type Curve } from './ramp.ts'

export interface Fluid {
  /** Fotogramas por segundo de la copia. */
  fps: number
  /** Fundiendo fotogramas en vez de seguir el movimiento: mucho más rápido de calcular. */
  blend?: boolean
  /** El video sin tocar. */
  dry: string
}

/** La velocidad más lenta del clip. */
export function slowestOf(clip: { speed?: number; curve?: Curve }): number {
  if (!clip.curve) return clip.speed ?? 1
  let slowest = Infinity
  for (let i = 0; i <= 100; i++) slowest = Math.min(slowest, speedAtPosition(clip.curve, i / 100))
  return slowest
}

/**
 * A cuántos fotogramas por segundo hay que llevar el original para que su parte más lenta se vea seguida; como mucho,
 * cuatro veces los suyos. Null si el clip no va más lento que lo normal.
 */
export function fluidFps(clip: { speed?: number; curve?: Curve }, sourceFps: number): number | null {
  const slowest = slowestOf(clip)
  if (!(slowest < 0.999) || !(sourceFps > 0)) return null
  const factor = Math.min(4, 1 / slowest)
  return Math.min(240, Math.round(sourceFps * factor))
}

/** El tramo del original que hay que preparar: el usado, con medio segundo de margen a cada lado. */
export function fluidRange(clip: { from: number; to: number }, duration: number): { from: number; to: number } {
  return { from: Math.max(0, clip.from - 0.5), to: Math.min(duration || clip.to + 0.5, clip.to + 0.5) }
}
