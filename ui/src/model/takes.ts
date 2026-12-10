/**
 * Tomas repetidas: la misma frase dicha varias veces, en el mismo video o en varios. A partir de las palabras que se
 * oyen se agrupan los intentos de cada frase, se elige el mejor y se monta el timeline solo con los elegidos. Con un
 * guion, se busca en las tomas cada frase del guion y lo demás se quita.
 */
import { bare, isFiller, type Word } from './words.ts'
import { entering, MIN_CLIP, nextId, place, ranged, sourceAt, type Clip, type Snap } from './timeline.ts'
import type { Range } from './silence.ts'

/** Un intento de decir una frase: las palabras [first, last) de la lista. */
export interface Take {
  first: number
  last: number
  from: number
  to: number
  text: string
  /** Cuánto vale: cerca de 1 es completa y limpia. */
  score: number
  /** Lo que tiene de malo, para enseñarlo. Vacío si está limpia. */
  flaws: Flaw[]
}

export type Flaw = 'cut' | 'filler' | 'pause' | 'stumble' | 'clipped'

export const FLAWS: Record<Flaw, string> = {
  cut: 'Se queda a medias',
  filler: 'Con muletillas',
  pause: 'Con pausas',
  stumble: 'Se traba',
  clipped: 'Suena saturada',
}

export interface Line {
  text: string
  takes: Take[]
  /** El intento elegido, o -1 si la frase se quita (o no se dice). */
  pick: number
}

export interface TakesOptions {
  /** Segundo en que empieza cada clip (y dónde acaba el último). */
  edges: number[]
  /** El guion: una frase por línea. Con él, lo que no está en el guion se quita. */
  script?: string
  /** Si el sonido de un tramo está saturado. */
  clipped?: (from: number, to: number) => boolean
}

type Span = [first: number, last: number]

/** Distancia entre dos palabras sin pasar de `most` (el reconocimiento escribe lo mismo de dos maneras). */
function near(a: string, b: string, most: number): boolean {
  if (Math.abs(a.length - b.length) > most) return false
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    row = next
  }
  return row[b.length] <= most
}

const alike = (a: string, b: string) => a === b || (Math.min(a.length, b.length) >= 4 && near(a, b, Math.min(a.length, b.length) >= 7 ? 2 : 1))

/** Cuántas palabras comparten, en el mismo orden. */
function shared(a: string[], b: string[]): number {
  let row = new Array<number>(b.length + 1).fill(0)
  for (const x of a) {
    const next = [0]
    for (let j = 1; j <= b.length; j++) next[j] = alike(x, b[j - 1]) ? row[j - 1] + 1 : Math.max(row[j], next[j - 1])
    row = next
  }
  return row[b.length]
}

const likeness = (a: string[], b: string[]) => (a.length + b.length ? (2 * shared(a, b)) / (a.length + b.length) : 0)

/** El clip en que cae cada palabra. */
const clipOf = (words: Word[], edges: number[]) =>
  words.map((w) => {
    const middle = (w.from + w.to) / 2
    let i = 0
    while (i + 2 < edges.length && middle >= edges[i + 1]) i++
    return i
  })

/** Parte lo dicho en frases: en los puntos, en las pausas, al cambiar de clip y cuando se vuelve a empezar. */
function phrases(words: Word[], tokens: string[], clip: number[]): Span[] {
  const found: Span[] = []
  let start = 0
  for (let i = 1; i <= words.length; i++) {
    const before = words[i - 1]
    const ends = i === words.length || clip[i] !== clip[i - 1] || words[i].from - before.to >= 0.7 || /[.?!…]$/.test(before.text)
    // «Hola, soy… hola, soy Ana»: las dos primeras palabras otra vez son otro intento.
    const again = !ends && i - start >= 2 && i + 1 < words.length && tokens[i] === tokens[start] && tokens[i + 1] === tokens[start + 1] && (tokens[start] + tokens[start + 1]).length >= 5
    if (!ends && !again) continue
    found.push([start, i])
    start = i
  }
  return found
}

/** Si dos frases son la misma: dichas enteras o una que se quedó a medias. Devuelve cuánto se parecen, o 0. */
function kin(a: string[], b: string[]): number {
  const [short, long] = a.length <= b.length ? [a, b] : [b, a]
  const n = short.length
  if (n < 2) return 0
  const known = new Set(long)
  // Antes de comparar a fondo: si casi ninguna palabra coincide, no hace falta.
  if (n >= 3 && short.filter((t) => known.has(t)).length < n * 0.4) return 0
  if (n >= 3 && n / long.length >= 0.5 && shared(short, long) / n >= (n < 5 ? 0.99 : 0.7)) return likeness(short, long)
  // A medias: el principio de la larga.
  if (short.join('').length >= 6 && shared(short, long.slice(0, n + 1)) / n >= 0.8) return 0.5 + 0.2 * (n / long.length)
  return 0
}

/** Une las frases seguidas que en otra toma salieron como una sola (los puntos no caen siempre en el mismo sitio). */
function joined(spans: Span[], words: Word[], tokens: string[], clip: number[]): Span[] {
  const said = (s: Span) => tokens.slice(s[0], s[1])
  let list = spans
  for (let round = 0; round < 3; round++) {
    const next: Span[] = []
    let changed = false
    for (let i = 0; i < list.length; i++) {
      const a = list[i]
      const b = list[i + 1]
      if (b && clip[a[0]] === clip[b[0]] && words[b[0]].from - words[a[1] - 1].to < 1.5) {
        const both: Span = [a[0], b[1]]
        const whole = said(both)
        const size = whole.length
        const twin = list.some((c, k) => {
          if (k === i || k === i + 1) return false
          const other = said(c)
          if (other.length < size * 0.7 || other.length > size * 1.4) return false
          const known = new Set(other)
          if (whole.filter((t) => known.has(t)).length < size * 0.5) return false
          const together = likeness(whole, other)
          return together >= 0.8 && together > likeness(said(a), other) + 0.05 && together > likeness(said(b), other) + 0.05
        })
        if (twin) {
          next.push(both)
          i++
          changed = true
          continue
        }
      }
      next.push(a)
    }
    list = next
    if (!changed) break
  }
  return list
}

/** Las palabras de un intento sin repetirse seguidas («yo yo quiero») y cuántas sobraban. */
function clean(tokens: string[]): { tokens: string[]; slips: number } {
  const out: string[] = []
  for (const t of tokens) {
    if (t === out.at(-1)) continue
    out.push(t)
    // «quiero que quiero que»: la pareja repetida.
    if (out.length >= 4 && out.at(-1) === out.at(-3) && out.at(-2) === out.at(-4)) out.splice(-2)
  }
  return { tokens: out, slips: tokens.length - out.length }
}

/** Puntúa los intentos de una frase y dice qué tiene de malo cada uno. `whole`: cuántas palabras tiene entera. */
function judge(spans: Span[], words: Word[], tokens: string[], options: TakesOptions, whole?: number): Take[] {
  const cleaned = spans.map(([a, b]) => clean(tokens.slice(a, b)))
  const fillers = spans.map(([a, b]) => words.slice(a, b).filter((w, i) => isFiller(w, words[a + i + 1])).length)
  const full = whole ?? Math.max(...cleaned.map((c, i) => c.tokens.length - fillers[i]))
  return spans.map(([first, last], i) => {
    const said = words.slice(first, last)
    const { from } = said[0]
    const { to } = said.at(-1)!
    const complete = Math.min(1, (cleaned[i].tokens.length - fillers[i]) / Math.max(1, full))
    const stops = said.slice(1).reduce((sum, w, k) => sum + Math.max(0, w.from - said[k].to - 0.5), 0)
    const loud = options.clipped?.(from, to) ?? false
    const flaws: Flaw[] = []
    if (complete < 0.8) flaws.push('cut')
    if (cleaned[i].slips) flaws.push('stumble')
    if (fillers[i]) flaws.push('filler')
    if (stops > 0.4) flaws.push('pause')
    if (loud) flaws.push('clipped')
    // A igualdad, gana la última: se repite para decirlo mejor.
    const late = spans.length > 1 ? (0.05 * i) / (spans.length - 1) : 0
    const score = complete - 0.08 * Math.min(3, cleaned[i].slips) - 0.06 * Math.min(3, fillers[i]) - Math.min(0.3, stops * 0.15) - (loud ? 0.2 : 0) + late
    return { first, last, from, to, text: said.map((w) => w.text).join(' '), score, flaws }
  })
}

/** Elige un intento de cada frase: el mejor, pero sin saltar de una toma a otra por una diferencia mínima. */
function choose(lines: Line[], run: (take: Take) => number): void {
  const said = lines.filter((l) => l.takes.length)
  const JUMP = 0.07
  const best: number[][] = []
  const back: number[][] = []
  said.forEach((line, n) => {
    best[n] = []
    back[n] = []
    line.takes.forEach((take, i) => {
      let top = n ? -Infinity : 0
      let from = 0
      if (n)
        said[n - 1].takes.forEach((before, k) => {
          const value = best[n - 1][k] - (run(before) === run(take) ? 0 : JUMP)
          if (value >= top) [top, from] = [value, k]
        })
      best[n][i] = top + take.score
      back[n][i] = from
    })
  })
  if (!said.length) return
  let i = best.at(-1)!.reduce((top, v, k, all) => (v >= all[top] ? k : top), 0)
  for (let n = said.length - 1; n >= 0; n--) {
    said[n].pick = i
    i = back[n][i]
  }
}

/** El orden de las frases: el de la primera vez que se dicen, metiendo en su sitio las que una toma se saltó. */
function inOrder(lines: Line[], runs: number[][]): Line[] {
  const order: number[] = []
  for (const run of runs) {
    run.forEach((line, k) => {
      if (order.includes(line)) return
      const after = run.slice(k + 1).find((l) => order.includes(l))
      if (after !== undefined) order.splice(order.indexOf(after), 0, line)
      else order.push(line)
    })
  }
  return order.map((i) => lines[i])
}

/** Las frases del guion: una por línea, y cada punto es otra. */
export const scriptLines = (script: string): string[] =>
  script
    .split(/\n|(?<=[.?!…])\s+/)
    .map((l) => l.trim())
    .filter((l) => bare(l))

const tokensOf = (text: string) => text.split(/\s+/).map(bare).filter(Boolean)

/** Dónde se dice cada frase del guion. */
function inScript(script: string[], words: Word[], tokens: string[], clip: number[]): Span[][] {
  const hits: { line: number; span: Span; value: number }[] = []
  script.forEach((text, line) => {
    const wanted = tokensOf(text)
    const n = wanted.length
    for (let a = 0; a < tokens.length; a++) {
      if (!wanted.slice(0, 3).some((t) => alike(t, tokens[a]))) continue
      let row = new Array<number>(n + 1).fill(0)
      let top = 0
      let end = a
      for (let b = a; b < Math.min(tokens.length, a + Math.ceil(n * 1.6) + 2) && clip[b] === clip[a]; b++) {
        const next = [0]
        for (let j = 1; j <= n; j++) next[j] = alike(tokens[b], wanted[j - 1]) ? row[j - 1] + 1 : Math.max(row[j], next[j - 1])
        row = next
        const value = (2 * row[n]) / (n + b - a + 1)
        if (value > top) [top, end] = [value, b + 1]
      }
      // Una frase de una o dos palabras tiene que estar entera; una larga vale aunque cambie alguna.
      if (top >= (n < 3 ? 0.99 : 0.6)) hits.push({ line, span: [a, end], value: top })
    }
  })
  const taken: Span[] = []
  const found: Span[][] = script.map(() => [])
  for (const hit of hits.sort((x, y) => y.value - x.value)) {
    if (taken.some(([a, b]) => Math.min(b, hit.span[1]) > Math.max(a, hit.span[0]))) continue
    taken.push(hit.span)
    found[hit.line].push(hit.span)
  }
  return found.map((spans) => spans.sort((x, y) => x[0] - y[0]))
}

/** Las frases que se dicen, con sus intentos y el elegido, en el orden en que quedan. */
export function findTakes(words: Word[], options: TakesOptions): Line[] {
  const tokens = words.map((w) => bare(w.text))
  const clip = clipOf(words, options.edges)
  const script = scriptLines(options.script ?? '')
  if (script.length) {
    const lines = inScript(script, words, tokens, clip).map(
      (spans, i): Line => ({ text: script[i], takes: spans.length ? judge(spans, words, tokens, options, tokensOf(script[i]).length) : [], pick: -1 }),
    )
    choose(lines, (t) => clip[t.first])
    return lines
  }

  const spans = joined(phrases(words, tokens, clip), words, tokens, clip)
  const groups: Span[][] = []
  const lineOf: number[] = []
  for (const span of spans) {
    const said = clean(tokens.slice(span[0], span[1])).tokens
    let top = 0
    let home = -1
    groups.forEach((group, g) => {
      for (const other of group) {
        const value = kin(said, clean(tokens.slice(other[0], other[1])).tokens)
        // Una frase corta dicha mucho después en la misma toma no es una repetición: es que vuelve a salir.
        if (said.length < 5 && clip[other[0]] === clip[span[0]] && words[span[0]].from - words[other[1] - 1].to > 20) continue
        if (value > top) [top, home] = [value, g]
      }
    })
    if (home < 0) home = groups.push([]) - 1
    groups[home].push(span)
    lineOf.push(home)
  }
  const lines = groups.map((group): Line => {
    const takes = judge(group, words, tokens, options)
    return { text: takes.reduce((a, b) => (b.last - b.first > a.last - a.first ? b : a)).text, takes, pick: 0 }
  })
  // Cada vuelta a empezar es otra tanda: dentro de una, las frases van en su orden.
  const runs: number[][] = []
  spans.forEach((span, i) => {
    const line = lineOf[i]
    const run = runs.at(-1)
    if (!run || (i > 0 && clip[spans[i - 1][0]] !== clip[span[0]]) || (run.includes(line) && run.at(-1) !== line)) runs.push([line])
    else if (run.at(-1) !== line) run.push(line)
  })
  const ordered = inOrder(lines, runs)
  choose(ordered, (t) => clip[t.first])
  return ordered
}

/** Si hay algo que elegir: alguna frase dicha más de una vez. */
export const repeated = (lines: Line[]) => lines.filter((l) => l.takes.length > 1)

/** Los trozos del timeline que quedan, en el orden en que quedan. */
export function keptRanges(lines: Line[], words: Word[], edges: number[], script: boolean): Range[] {
  const clip = clipOf(words, edges)
  const end = edges.at(-1) ?? 0
  const limits = (i: number): Range => [edges[clip[i]], edges[clip[i] + 1] ?? end]
  const chosen = lines.flatMap((l) => (l.pick >= 0 && l.takes[l.pick] ? [l.takes[l.pick]] : []))

  if (script) {
    return tidyRanges(
      chosen.map((t): Range => {
        const [start, stop] = limits(t.first)
        const before = words[t.first - 1]
        const after = words[t.last]
        const a = before && clip[t.first - 1] === clip[t.first] ? Math.max(t.from - 0.15, Math.min(before.to, t.from)) : t.from - 0.25
        const b = after && clip[t.last] === clip[t.first] ? Math.max(t.to, Math.min(t.to + 0.3, after.from - 0.03)) : t.to + 0.45
        return [Math.max(start, a), Math.min(stop, b)]
      }),
      0.4,
    )
  }

  // Sin guion se quitan los intentos que sobran, con la pausa que los rodea: lo demás (planos sin voz, música) se queda.
  const keep = new Set(chosen)
  const cut = lines
    .flatMap((l) => l.takes.filter((t) => !keep.has(t)))
    .map((t): Range => {
      const [start, stop] = limits(t.first)
      const before = words[t.first - 1]
      const after = words[t.last]
      const a = before && clip[t.first - 1] === clip[t.first] ? Math.min(t.from, before.to + 0.2) : start
      const b = after && clip[t.last] === clip[t.first] ? Math.max(t.to, after.from - 0.15) : stop
      return [a, b]
    })
    .sort((x, y) => x[0] - y[0])
  const pieces: Range[] = []
  // Entre dos frases quitadas no se deja un resto suelto: menos de medio segundo sin nada elegido dentro.
  const worth = ([a, b]: Range) => b - a > 0.5 || (b - a > MIN_CLIP && chosen.some((t) => t.from < b && t.to > a))
  let at = 0
  for (const [a, b] of cut) {
    if (worth([at, a])) pieces.push([at, a])
    at = Math.max(at, b)
  }
  if (worth([at, end])) pieces.push([at, end])

  // Cada frase elegida, a su sitio: se parte donde empieza y lo que no lleva voz va con lo que tiene delante.
  const starts = chosen.map((t) => {
    const before = words[t.first - 1]
    return { at: before && clip[t.first - 1] === clip[t.first] ? Math.max(before.to, t.from - 0.15) : limits(t.first)[0], order: 0 }
  })
  starts.forEach((s, i) => (s.order = i))
  const byTime = [...starts].sort((x, y) => x.at - y.at)
  if (byTime.every((s, i) => s.order === i)) return pieces
  const keyed: { range: Range; order: number }[] = []
  for (const [a, b] of pieces) {
    const inside = byTime.filter((s) => s.at > a + 0.01 && s.at < b - 0.01)
    const cuts = [a, ...inside.map((s) => s.at), b]
    for (let i = 0; i + 1 < cuts.length; i++) {
      const owner = byTime.filter((s) => s.at <= cuts[i] + 0.02).at(-1) ?? byTime[0]
      keyed.push({ range: [cuts[i], cuts[i + 1]], order: owner?.order ?? 0 })
    }
  }
  return tidyRanges(
    keyed.sort((x, y) => x.order - y.order).map((k) => k.range),
    0.001,
  )
}

/** Junta los trozos que van seguidos también en el original. */
function tidyRanges(ranges: Range[], gap: number): Range[] {
  const out: Range[] = []
  for (const [a, b] of ranges) {
    const last = out.at(-1)
    if (last && a >= last[0] && a - last[1] <= gap && a - last[1] > -gap - 0.6) last[1] = Math.max(last[1], b)
    else out.push([a, b])
  }
  return out
}

/** Monta la pista principal solo con estos trozos del timeline, en este orden. */
export function arrange(clips: Clip[], ranges: Range[], snap: Snap): Clip[] {
  const placed = place(clips)
  const used = new Set<number>()
  return ranges.flatMap(([a, b]) =>
    placed.flatMap(({ clip, start, end }): Clip[] => {
      if (end <= a + 0.0005 || start >= b - 0.0005) return []
      const head = a > start + 0.0005 ? snap(clip.mediaId, sourceAt(clip, a - start)) : clip.from
      const tail = b < end - 0.0005 ? snap(clip.mediaId, sourceAt(clip, b - start)) : clip.to
      if (tail - head < MIN_CLIP) return []
      const first = !used.has(clip.id)
      used.add(clip.id)
      const inner = head > clip.from
      return [{ ...ranged(inner ? entering(clip) : clip, head, tail), id: first ? clip.id : nextId(), fadeIn: inner ? 0 : clip.fadeIn, fadeOut: tail < clip.to ? 0 : clip.fadeOut }]
    }),
  )
}
