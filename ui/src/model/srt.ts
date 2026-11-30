/** Subtítulos en formato SubRip (.srt). */

export interface Cue {
  from: number
  to: number
  text: string
}

const TIME = /(\d+):(\d{2}):(\d{2})[,.](\d{1,3})/

function seconds(value: string): number | null {
  const m = TIME.exec(value)
  return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) + Number(m[4].padEnd(3, '0')) / 1000 : null
}

export function parseSrt(content: string): Cue[] {
  const cues: Cue[] = []
  for (const block of content.replace(/^﻿/, '').replace(/\r/g, '').split(/\n{2,}/)) {
    const lines = block.split('\n').filter((l) => l.trim())
    const at = lines.findIndex((l) => l.includes('-->'))
    if (at < 0) continue
    const [start, end] = lines[at].split('-->')
    const from = seconds(start)
    const to = seconds(end)
    const text = lines
      .slice(at + 1)
      .join('\n')
      .replace(/<[^>]+>/g, '')
      .trim()
    if (from === null || to === null || to <= from || !text) continue
    cues.push({ from, to, text })
  }
  return cues.sort((a, b) => a.from - b.from)
}

function stamp(value: number): string {
  const total = Math.max(0, Math.round(value * 1000))
  const part = (n: number, size: number) => String(n).padStart(size, '0')
  return `${part(Math.floor(total / 3_600_000), 2)}:${part(Math.floor(total / 60_000) % 60, 2)}:${part(Math.floor(total / 1000) % 60, 2)},${part(total % 1000, 3)}`
}

export const writeSrt = (cues: Cue[]): string =>
  [...cues]
    .sort((a, b) => a.from - b.from)
    .map((c, i) => `${i + 1}\r\n${stamp(c.from)} --> ${stamp(c.to)}\r\n${c.text.replace(/\n/g, '\r\n')}\r\n`)
    .join('\r\n')

/** Un trozo transcrito por separado: sus tiempos empiezan en cero. */
export interface Chunk {
  from: number
  to: number
  srt: string
}

/** Tamaño cómodo de leer: unas dos líneas. */
const READABLE = 60

/** Parte una frase larga por palabras y reparte su tiempo según las letras. */
function split(cue: Cue): Cue[] {
  const words = cue.text.split(/\s+/)
  const total = words.join(' ').length
  const parts = Math.ceil(total / READABLE)
  if (parts < 2) return [cue]
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const next = line ? `${line} ${word}` : word
    // Trozos parejos mejor que uno lleno y otro con una palabra.
    if (line && next.length > total / parts + 4 && lines.length < parts - 1) {
      lines.push(line)
      line = word
    } else line = next
  }
  lines.push(line)
  const letters = lines.reduce((sum, l) => sum + l.length, 0)
  let at = cue.from
  return lines.map((text) => {
    const from = at
    at += ((cue.to - cue.from) * text.length) / letters
    return { from, to: at, text }
  })
}

/**
 * Une los trozos transcritos y ajusta cada frase a cuando de verdad se habla: el
 * reconocimiento suele adelantarla hasta el final de la anterior.
 */
export function assembleCues(chunks: Chunk[], speech: [number, number][]): Cue[] {
  return chunks.flatMap((chunk) =>
    parseSrt(chunk.srt).flatMap((cue) => {
      // Puntos sueltos no son una frase.
      const text = cue.text.replace(/\s+/g, ' ').trim()
      if (!/[\p{L}\p{N}]/u.test(text)) return []
      let from = chunk.from + cue.from
      let to = Math.min(chunk.to, chunk.from + cue.to)
      // Rozar el final de la frase anterior no cuenta: hace falta un solape de verdad.
      const spoken = speech.filter(([a, b]) => Math.min(b, to) - Math.max(a, from) > Math.min(0.4, (b - a) / 2))
      if (spoken.length) {
        from = Math.max(from, spoken[0][0] - 0.05)
        to = Math.min(to, spoken.at(-1)![1] + 0.25)
      }
      return to - from > 0.2 ? split({ from, to, text }) : []
    }),
  )
}
