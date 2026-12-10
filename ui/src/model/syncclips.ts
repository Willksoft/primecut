/**
 * Sincronizar dos clips que ya están en el timeline (un video y la grabadora, o dos cámaras): se compara su sonido y
 * se mueve el segundo hasta que lo mismo suene a la vez en los dos.
 */
import { align } from './sync.ts'

/** Un clip tal como está colocado: de dónde del archivo sale, dónde cae en el timeline y cómo es su sonido. */
export interface SyncSide {
  /** Forma de onda del archivo entero (100 valores por segundo). */
  peaks: Uint8Array
  /** Segundos entre el inicio del archivo y su primer cuadro. */
  videoStart: number
  /** Segundo del timeline donde empieza el clip. */
  at: number
  /** Segundos del archivo (desde su primer cuadro) que recorre el clip. */
  from: number
  to: number
}

/** Por debajo de esto no se encontró el mismo sonido; entre esto y 0,3 hay que revisarlo. */
export const SYNC_MIN_SCORE = 0.15
export const SYNC_SURE_SCORE = 0.3

export interface SyncPlan {
  /** Dónde debe empezar el clip movido y qué parte del archivo recorre. */
  at: number
  from: number
  to: number
  score: number
}

/**
 * Cómo colocar `moving` para que suene a la vez que `fixed`. Si caería antes del segundo 0, se le recorta el principio.
 * Null si no se parecen lo bastante o no queda nada del clip.
 */
export function planSync(fixed: SyncSide, moving: SyncSide): SyncPlan | null {
  const found = align(fixed.peaks, moving.peaks)
  if (found.score < SYNC_MIN_SCORE) return null
  // De tiempos de archivo a tiempos desde el primer cuadro.
  const offset = found.offset + moving.videoStart - fixed.videoStart
  let at = fixed.at - fixed.from + offset + moving.from
  let from = moving.from
  if (at < 0) {
    from -= at
    at = 0
  }
  if (moving.to - from < 0.5) return null
  const round = (value: number) => Math.round(value * 1000) / 1000
  return { at: round(at), from: round(from), to: moving.to, score: found.score }
}
