/**
 * Palabras con su momento, para los subtítulos palabra por palabra y para cortar el video
 * por el texto. El reconocimiento da por un lado las frases (bien escritas) y por otro los
 * trozos con su instante: aquí se casan.
 */
import { parseSrt, type Chunk } from './srt.ts'
import type { Range } from './silence.ts'

export interface Word {
  from: number
  to: number
  text: string
}

export type TimedChunk = Chunk & { words: string }

/** Sin tildes, mayúsculas ni signos: lo que se compara. */
const bare = (value: string) =>
  value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '')

export function assembleWords(chunks: TimedChunk[]): Word[] {
  const found: Word[] = []
  for (const chunk of chunks) {
    const tokens = parseSrt(chunk.words).filter((t) => bare(t.text))
    let next = 0
    for (const sentence of parseSrt(chunk.srt)) {
      for (const text of sentence.text.split(/\s+/)) {
        const target = bare(text)
        if (!target || next >= tokens.length) continue
        const first = tokens[next]
        let last = first
        let got = ''
        // Una palabra puede venir en varios trozos («film» + «ar»).
        while (next < tokens.length && got.length < target.length) {
          last = tokens[next++]
          got += bare(last.text)
        }
        const from = chunk.from + first.from
        found.push({ text, from, to: Math.min(chunk.to, Math.max(from + 0.08, chunk.from + last.to)) })
      }
    }
  }
  // En orden y sin pisarse.
  found.sort((a, b) => a.from - b.from)
  // El reconocimiento reparte a veces una pausa entera dentro de la palabra anterior («canal.» durando dos segundos): una palabra
  // dura lo que su largo pide, y lo que sobra es silencio (así la tarjeta no se queda en pantalla de más).
  const lasts = (w: Word) => Math.max(0.4, bare(w.text).length * 0.12)
  return found.map((w, i) => ({ ...w, to: Math.max(w.from + 0.05, Math.min(w.to, found[i + 1]?.from ?? w.to, w.from + lasts(w))) }))
}

/** Reparte las palabras en tarjetas cortas: corta en las pausas, en los puntos y al llenarse. */
export function cards(words: Word[], most = 4, letters = 24): Word[][] {
  const result: Word[][] = []
  let now: Word[] = []
  for (const word of words) {
    const before = now.at(-1)
    const long = now.reduce((sum, w) => sum + w.text.length + 1, 0) + word.text.length
    if (before && (now.length >= most || long > letters || word.from - before.to > 0.45 || /[.?!…]$/.test(before.text))) {
      result.push(now)
      now = []
    }
    now.push(word)
  }
  if (now.length) result.push(now)
  return result
}

/** Muletillas habituales: sonidos y comodines que sobran al hablar. */
const FILLERS = new Set(['eh', 'ehh', 'ehm', 'em', 'emm', 'mm', 'mmm', 'este', 'esteee', 'aja', 'ah', 'pues', 'bueno', 'osea', 'um', 'uh', 'hmm', 'like'])

export const isFiller = (word: Word, next?: Word) => FILLERS.has(bare(word.text)) || (bare(word.text) === 'o' && bare(next?.text ?? '') === 'sea')

/** Los índices de las muletillas, incluidas las dos palabras de «o sea». */
export function fillerIndexes(words: Word[]): number[] {
  const found = new Set<number>()
  words.forEach((w, i) => {
    if (!isFiller(w, words[i + 1])) return
    found.add(i)
    if (bare(w.text) === 'o') found.add(i + 1)
  })
  return [...found]
}

/** Los silencios entre palabras más largos que `least`, dejando un respiro. */
export function pauses(words: Word[], least = 0.8, air = 0.15): Range[] {
  return words.slice(1).flatMap((w, i): Range[] => {
    const gap: Range = [words[i].to + air, w.from - air]
    return w.from - words[i].to >= least ? [gap] : []
  })
}

/** Lo que hay que quitar del timeline: las palabras marcadas, juntando las seguidas. */
export function cutRanges(words: Word[], marked: ReadonlySet<number>, extra: Range[] = []): Range[] {
  const ranges: Range[] = [...marked].sort((a, b) => a - b).map((i) => [words[i].from, words[i].to])
  const all = [...ranges, ...extra].sort((a, b) => a[0] - b[0])
  const joined: Range[] = []
  for (const [a, b] of all) {
    const last = joined.at(-1)
    if (last && a - last[1] < 0.12) last[1] = Math.max(last[1], b)
    else joined.push([a, b])
  }
  return joined.filter(([a, b]) => b - a > 0.04)
}
