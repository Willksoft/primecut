/**
 * Traducir los subtítulos sin perder su estilo ni sus tiempos. Los captions van en tarjetas de pocas palabras, y así no se
 * pueden traducir: se juntan en frases, se traduce cada frase entera y sus palabras se reparten otra vez entre las mismas
 * tarjetas, según lo que dura cada una. Los «Por palabras» (una palabra por capa) se rehacen con su plantilla. Es puro:
 * quien traduce está fuera (subtitles.ts).
 */
import { isCaptionKind } from './captionlooks.ts'
import { evenTimes, wordCaptionItems, type CaptionStyle } from './captions.ts'
import type { Item } from './connected.ts'
import { length } from './timeline.ts'
import { wordKind } from './wordcaptions.ts'
import type { Word } from './words.ts'

/** Los idiomas a los que se puede pasar: los que separan las palabras con espacios. */
export const TRANSLATIONS: [id: string, name: string][] = [
  ['es', 'Español'],
  ['en', 'Inglés'],
  ['pt', 'Portugués'],
  ['fr', 'Francés'],
  ['it', 'Italiano'],
  ['de', 'Alemán'],
  ['ca', 'Catalán'],
  ['nl', 'Neerlandés'],
  ['pl', 'Polaco'],
  ['ro', 'Rumano'],
  ['tr', 'Turco'],
]

export interface Phrase {
  text: string
  from: number
  to: number
  /** Las tarjetas que la forman, en orden. */
  cards: Item[]
}

/** Con estas palabras una tarjeta ya se entiende sola. */
const ENOUGH = 8
/** Un silencio así separa dos frases. */
const PAUSE = 0.8

const wordsIn = (text: string) => text.split(/\s+/).filter(Boolean)
const end = (item: Item) => item.at + length(item)

/** Los subtítulos juntos en frases: por el punto, un silencio o cuando ya hay bastantes palabras. */
export function phrasesOf(items: Item[]): Phrase[] {
  const phrases: Phrase[] = []
  const cards = items.filter((i) => i.title?.subtitle && i.title.text.trim()).sort((a, b) => a.at - b.at)
  for (const card of cards) {
    const text = wordsIn(card.title!.text).join(' ')
    const last = phrases.at(-1)
    const before = last?.cards.at(-1)
    const joins =
      last && before && before.lane === card.lane && before.title!.byWord === card.title!.byWord && !/[.!?…]["»”)]*$/.test(last.text) && card.at - last.to < PAUSE && wordsIn(last.text).length < ENOUGH
    if (joins) {
      last.text = `${last.text} ${text}`
      last.to = end(card)
      last.cards.push(card)
    } else phrases.push({ text, from: card.at, to: end(card), cards: [card] })
  }
  return phrases
}

/** Reparte las palabras entre las tarjetas según lo que dura cada una; con menos palabras que tarjetas, alguna queda vacía. */
function dealt(words: string[], cards: Item[]): string[][] {
  const seconds = cards.reduce((sum, c) => sum + length(c), 0)
  const letters = words.reduce((sum, w) => sum + w.length + 1, 0)
  const enough = words.length >= cards.length
  const out: string[][] = []
  let from = 0
  let passed = 0
  let written = 0
  cards.forEach((card, i) => {
    passed += length(card)
    let to = from
    while (to < words.length && (written + (words[to].length + 1) / 2) / letters <= passed / seconds + 1e-9) written += words[to++].length + 1
    if (enough) {
      // Ninguna se queda sin palabras, ni deja sin ellas a las que vienen.
      const [least, most] = [from + 1, words.length - (cards.length - 1 - i)]
      while (to < least) written += words[to++].length + 1
      while (to > most) written -= words[--to].length + 1
    }
    if (i === cards.length - 1) to = words.length
    out.push(words.slice(from, to))
    from = to
  })
  return out
}

/** El texto en `lines` renglones parecidos, como iba escrito. */
function lined(words: string[], lines: number): string {
  if (lines < 2 || words.length < lines) return words.join(' ')
  const letters = words.join(' ').length
  const rows: string[][] = [[]]
  for (const word of words) {
    const row = rows.at(-1)!
    if (row.length && rows.length < lines && row.join(' ').length + word.length / 2 > letters / lines) rows.push([word])
    else row.push(word)
  }
  return rows.map((row) => row.join(' ')).join('\n')
}

/** La misma tarjeta con otro texto, desde `at` hasta `to`; si se animaba palabra a palabra, con sus tiempos nuevos. */
function rewritten(card: Item, words: string[], at: number, to: number): Item {
  const title = card.title!
  const seconds = to - at
  const text = lined(words, title.text.trim().split('\n').length)
  const timed = title.graphic && isCaptionKind(title.graphic.kind) && title.graphic.second !== undefined
  return {
    ...card,
    ...(Math.abs(seconds - length(card)) > 0.0005 || at !== card.at ? { at, to: card.from + seconds } : {}),
    title: { ...title, text, ...(timed ? { graphic: { ...title.graphic!, second: evenTimes(text, seconds) } } : {}) },
  }
}

/** Una frase traducida sobre sus tarjetas; el tiempo de la que se queda sin palabras se lo queda la de al lado. */
function overCards(phrase: Phrase, words: string[]): Item[] {
  const slots: { card: Item; words: string[]; at: number; to: number }[] = []
  let waiting: number | null = null
  dealt(words, phrase.cards).forEach((share, i) => {
    const card = phrase.cards[i]
    if (share.length) {
      slots.push({ card, words: share, at: waiting ?? card.at, to: end(card) })
      waiting = null
    } else if (slots.length) slots.at(-1)!.to = end(card)
    else waiting ??= card.at
  })
  return slots.map((s) => rewritten(s.card, s.words, s.at, s.to))
}

/** Las palabras de una frase a lo largo de su tiempo, más largas las que más letras tienen. */
function spoken(phrase: Phrase, words: string[]): Word[] {
  const letters = words.reduce((sum, w) => sum + w.length + 1, 0)
  let at = phrase.from
  return words.map((text) => {
    const from = at
    at += ((text.length + 1) / letters) * (phrase.to - phrase.from)
    return { text, from, to: at }
  })
}

/**
 * Los subtítulos con las frases traducidas (`texts`, una por frase de `phrasesOf` y en su orden). Una traducción vacía
 * deja esa frase como estaba. `style` solo hace falta para los «Por palabras», que se rehacen.
 */
export function withTranslation(items: Item[], texts: string[], style: CaptionStyle, portrait: boolean): Item[] {
  const phrases = phrasesOf(items)
  if (texts.length !== phrases.length) throw new Error(`Hacen falta ${phrases.length} frases traducidas y han llegado ${texts.length}.`)
  const made: Item[] = []
  /** Los «Por palabras» de cada plantilla y pista van juntos: así se sigue alternando el diseño. */
  const byWord = new Map<string, { kind: string; lane: number; words: Word[]; end: number }>()
  phrases.forEach((phrase, i) => {
    const words = wordsIn(texts[i])
    const first = phrase.cards[0]
    const look = first.title!.byWord
    if (look) {
      const key = `${look}|${first.lane}`
      const group = byWord.get(key) ?? { kind: wordKind(look), lane: first.lane, words: [], end: 0 }
      group.words.push(...spoken(phrase, words.length ? words : wordsIn(phrase.text)))
      group.end = Math.max(group.end, phrase.to)
      byWord.set(key, group)
    } else made.push(...(words.length ? overCards(phrase, words) : phrase.cards))
  })
  for (const g of byWord.values()) made.push(...wordCaptionItems(g.words, g.kind, style, portrait, g.end, g.lane))
  const replaced = new Set(phrases.flatMap((p) => p.cards.map((c) => c.id)))
  return [...items.filter((i) => !replaced.has(i.id)), ...made]
}
