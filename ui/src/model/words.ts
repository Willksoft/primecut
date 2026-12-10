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
export const bare = (value: string) =>
  value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '')

/**
 * Casa dos textos letra a letra: para cada letra del primero, cuál del segundo le toca, o -1. Las dos lecturas del
 * reconocimiento no dicen siempre lo mismo, y contar letras desfasaría todo lo que viene detrás.
 */
function align(a: string, b: string): Int32Array {
  const width = b.length + 1
  const best = new Uint16Array((a.length + 1) * width)
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      best[i * width + j] = a[i] === b[j] ? best[(i + 1) * width + j + 1] + 1 : Math.max(best[(i + 1) * width + j], best[i * width + j + 1])
  const match = new Int32Array(a.length).fill(-1)
  for (let i = 0, j = 0; i < a.length && j < b.length; ) {
    if (a[i] === b[j]) match[i++] = j++
    else if (best[(i + 1) * width + j] >= best[i * width + j + 1]) i++
    else j++
  }
  return match
}

/** Las palabras de un trozo con el instante que les da la segunda lectura. */
function timedWords(chunk: TimedChunk): Word[] {
  const tokens = parseSrt(chunk.words).filter((t) => bare(t.text))
  const said = parseSrt(chunk.srt).flatMap((s) => s.text.split(/\s+/).filter((w) => bare(w)).map((text) => ({ text, from: s.from, to: s.to })))
  if (!tokens.length) return []
  // A qué trozo de la segunda lectura pertenece cada una de sus letras.
  const owner: number[] = []
  tokens.forEach((t, i) => owner.push(...Array<number>(bare(t.text).length).fill(i)))
  const match = align(said.map((w) => bare(w.text)).join(''), tokens.map((t) => bare(t.text)).join(''))
  const words: (Word & { sure: boolean })[] = []
  let letter = 0
  for (const w of said) {
    const size = bare(w.text).length
    const hits = [...match.subarray(letter, letter + size)].filter((m) => m >= 0)
    letter += size
    // Con menos de la mitad de sus letras, el parecido es casualidad.
    const sure = hits.length * 2 >= size
    const from = sure ? tokens[owner[hits[0]]].from : w.from
    const to = sure ? tokens[owner[hits.at(-1)!]].to : w.to
    words.push({ text: w.text, sure, from: chunk.from + from, to: Math.min(chunk.to, Math.max(chunk.from + from + 0.08, chunk.from + to)) })
  }
  // Las que solo están en una lectura se reparten el hueco entre sus vecinas.
  for (let i = 0; i < words.length; ) {
    if (words[i].sure) {
      i++
      continue
    }
    let j = i
    while (j < words.length && !words[j].sure) j++
    const a = words[i - 1]?.to ?? Math.max(chunk.from, Math.min(words[i].from, (words[j]?.from ?? Infinity) - 0.3 * (j - i)))
    const b = Math.max(a + 0.08 * (j - i), words[j]?.from ?? Math.min(chunk.to, a + 0.4 * (j - i)))
    for (let k = i; k < j; k++) Object.assign(words[k], { from: a + ((b - a) * (k - i)) / (j - i), to: a + ((b - a) * (k - i + 1)) / (j - i) })
    i = j
  }
  return words.map(({ text, from, to }) => ({ text, from, to }))
}

export function assembleWords(chunks: TimedChunk[]): Word[] {
  const found = chunks.flatMap(timedWords)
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
