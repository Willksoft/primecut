/** Elegir la mejor toma: lo que se oye en el timeline, agrupado por frases, y el montaje con las elegidas. */
import { arrange, findTakes, keptRanges, type Line, type Take } from './model/takes'
import { place } from './model/timeline'
import { PEAKS_PER_SECOND, total, type Range } from './model/silence'
import type { Word } from './model/words'
import { commit, get, listen, player, snap } from './store'

/** Dónde empieza cada toma y dónde acaba la última: un clip partido en dos sin quitar nada sigue siendo la misma. */
function edges(): number[] {
  const placed = place(get().clips)
  const starts = placed.filter(({ clip }, i) => {
    const before = placed[i - 1]?.clip
    return !before || before.mediaId !== clip.mediaId || Math.abs(before.to - clip.from) > 0.05
  })
  return placed.length ? [...starts.map((p) => p.start), placed.at(-1)!.end] : []
}

/** Lo que se dice, oyendo cada toma por separado. */
export const listenTakes = (language: string): Promise<Word[]> => listen(language, edges().slice(1, -1))

/** Si en ese tramo del timeline el sonido llega al tope varias veces (la voz distorsiona). */
function clipped(from: number, to: number): boolean {
  const { clips, media } = get()
  let top = 0
  for (const { clip, start, end } of place(clips)) {
    const peaks = media[clip.mediaId]?.peaks
    if (!peaks || clip.muted || end <= from || start >= to) continue
    const at = clip.from + Math.max(0, from - start) + (media[clip.mediaId].info.videoStart ?? 0)
    const first = Math.round(at * PEAKS_PER_SECOND)
    const last = first + Math.round((Math.min(to, end) - Math.max(from, start)) * PEAKS_PER_SECOND)
    for (let i = first; i < last; i++) if (peaks[i] >= 254) top++
  }
  return top > Math.max(6, (to - from) * PEAKS_PER_SECOND * 0.05)
}

export const takesOf = (words: Word[], script = ''): Line[] => findTakes(words, { edges: edges(), script, clipped })

/** Lo que queda del timeline con lo elegido. */
export const takesKept = (lines: Line[], words: Word[], script = ''): Range[] => keptRanges(lines, words, edges(), Boolean(script.trim()))

/** Monta el timeline con las tomas elegidas. Devuelve cuánto dura ahora, o null si no cambia nada. */
export function applyTakes(lines: Line[], words: Word[], script = ''): number | null {
  const ranges = takesKept(lines, words, script)
  if (!ranges.length) return null
  return commit(arrange(get().clips, ranges, snap), { selection: [], time: 0 }) ? total(ranges) : null
}

/** Pone en el visor un intento, desde que empieza hasta que acaba. */
export function playTake(take: Pick<Take, 'from' | 'to'>): void {
  player.seek(Math.max(0, take.from - 0.1))
  void player.play().then(() => {
    const stop = player.subscribe(() => {
      if (player.playing && player.time < take.to + 0.25 && player.time > take.from - 0.5) return
      stop()
      player.pause()
    })
  })
}
