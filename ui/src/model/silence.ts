/**
 * Busca silencios a partir de la forma de onda (100 valores por segundo, 0–255)
 * para quitarlos de una vez.
 */
import { place, removeRange, speedOf, type Clip, type Snap } from './timeline.ts'

export const PEAKS_PER_SECOND = 100

export interface SilenceOptions {
  /** Por debajo de este nivel se considera silencio (dBFS, negativo). */
  threshold: number
  /** Silencios más cortos se respetan. */
  minDuration: number
  /** Aire que se deja a cada lado de lo que suena. */
  padding: number
}

export interface Waveform {
  peaks: Uint8Array
  /** Segundos entre el inicio del archivo y su primer cuadro de video. */
  offset: number
}

export type Range = [from: number, to: number]

/** Tramos silenciosos en segundos del timeline. */
export function findSilences(
  clips: Clip[],
  waveform: (mediaId: string) => Waveform | undefined,
  options: SilenceOptions,
  only?: ReadonlySet<number>,
): Range[] {
  const limit = 10 ** (options.threshold / 20) * 255
  const found: Range[] = []
  for (const { clip, start } of place(clips)) {
    // Un clip silenciado a propósito no cuenta como silencio.
    if (clip.muted || (only && !only.has(clip.id))) continue
    const wave = waveform(clip.mediaId)
    if (!wave) continue
    const first = Math.round((clip.from + wave.offset) * PEAKS_PER_SECOND)
    const last = Math.min(wave.peaks.length, Math.round((clip.to + wave.offset) * PEAKS_PER_SECOND))

    let quietSince: number | null = null
    for (let i = first; i <= last; i++) {
      const quiet = i < last && wave.peaks[i] <= limit
      if (quiet) {
        quietSince ??= i
        continue
      }
      if (quietSince === null) continue
      // En segundos del timeline: un clip rápido recorre antes su silencio.
      const from = (quietSince - first) / PEAKS_PER_SECOND / speedOf(clip)
      const to = (i - first) / PEAKS_PER_SECOND / speedOf(clip)
      if (to - from >= options.minDuration) {
        // En los bordes del clip no hace falta dejar aire: no hay nada que proteger.
        const a = quietSince === first ? from : from + options.padding
        const b = i >= last ? to : to - options.padding
        if (b - a > 0.05) found.push([start + a, start + b])
      }
      quietSince = null
    }
  }
  return found
}

/** Quita los tramos, del último al primero para que los anteriores no se muevan. */
export function removeRanges(clips: Clip[], ranges: Range[], snap: Snap): Clip[] {
  return [...ranges].sort((a, b) => b[0] - a[0]).reduce((list, [a, b]) => removeRange(list, a, b, snap), clips)
}

export const total = (ranges: Range[]) => ranges.reduce((sum, [a, b]) => sum + (b - a), 0)
