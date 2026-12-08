/**
 * Subtítulos y captions: ponerlos desde un .srt o escuchando el video, cambiar su plantilla y guardarlos.
 * Es parte del almacén (store.ts, que lo vuelve a exportar): aquí solo está lo de los subtítulos.
 */
import { assembleCues, writeSrt, type Cue } from './model/srt'
import { assembleWords, cards, type Word } from './model/words'
import { captionBlend, captionCard, CAPTION_DEFAULTS, isPhraseKind, restyleCaptions, timesOf, type CaptionStyle } from './model/captions'
import { placing } from './model/captionlooks'
import { duration, length } from './model/timeline'
import type { Item } from './model/connected'
import { platform } from './platform'
import { commit, currentSound, dismiss, exportPiece, get, laneAbove, notify, player, projectCanvas, set, textClip } from './store'
import { styled } from './model/title'

/** Los subtítulos actuales, de cualquier pista. */
export function subtitles(): Cue[] {
  return get()
    .items.filter((i) => i.title?.subtitle)
    .map((i) => ({ from: i.at, to: i.at + length(i), text: i.title!.text }))
    .sort((a, b) => a.from - b.from)
}

/** Sustituye los subtítulos por estos, todos en una pista propia, con un estilo de frase (estilo:<id>) o el de siempre. */
export function setSubtitles(cues: Cue[], kind = '', look: Partial<CaptionStyle> = {}): number {
  const { clips, items } = get()
  const total = duration(clips)
  const rest = items.filter((i) => !i.title?.subtitle)
  const lane = laneAbove(rest, 0, total)
  const added: Item[] = cues
    .filter((c) => c.from < total - 0.05)
    .map((c) => {
      const title = isPhraseKind(kind) ? captionCard(kind, c.text, '', { ...CAPTION_DEFAULTS, ...look }, false) : styled('subtitle', c.text)
      return { ...textClip(title, Math.min(c.to, total) - c.from), at: c.from, lane }
    })
  commit(clips, { items: [...rest, ...added], selection: [], time: player.time })
  return added.length
}

export async function saveSubtitles(): Promise<void> {
  const cues = subtitles()
  if (!cues.length) return notify('No hay subtítulos que guardar.')
  const name = await platform.saveText(`${get().project ?? 'Subtítulos'}.srt`, writeSrt(cues))
  if (name) notify(`Subtítulos guardados: ${name}`, { kind: 'success' })
}

/** Escucha el timeline y devuelve cada palabra con su momento. */
export async function listen(language: string): Promise<Word[]> {
  const state = get()
  const { main, extra } = currentSound()
  const duckers = new Set(state.items.filter((i) => i.duck).map((i) => i.mediaId))
  const heard = await platform.transcribe(
    { main: main.map(exportPiece), extra: extra.filter((p) => !duckers.has(p.mediaId)).map(exportPiece) },
    language,
    true,
  )
  return assembleWords(heard.chunks)
}

/** Subtítulos en tarjetas cortas que se animan al ritmo de la voz, con la plantilla `style` (ver model/captionlooks.ts). */
export function setWordCaptions(words: Word[], style: string, color: string, look: Partial<CaptionStyle> = {}): number {
  const { clips, items } = get()
  const total = duration(clips)
  const rest = items.filter((i) => !i.title?.subtitle)
  const lane = laneAbove(rest, 0, total)
  const { width, height } = projectCanvas()
  const portrait = width < height
  const place = placing(style, portrait)
  const groups = cards(words, place.most, place.letters)
  const added: Item[] = groups.flatMap((group, i) => {
    const from = Math.max(0, group[0].from - 0.05)
    const to = Math.min(total, groups[i + 1] ? Math.min(groups[i + 1][0].from - 0.05, group.at(-1)!.to + 0.6) : group.at(-1)!.to + 0.4)
    if (to - from < 0.15 || from > total - 0.1) return []
    const title = captionCard(style, group.map((w) => w.text).join(' '), timesOf(group, from), { ...CAPTION_DEFAULTS, accent: color, ...look }, portrait)
    const blend = captionBlend(style)
    return [{ ...textClip(title, to - from), at: from, lane, ...(blend ? { blend } : {}) }]
  })
  commit(clips, { items: [...rest, ...added], selection: [], time: player.time })
  return added.length
}

/** Cambia la plantilla de los subtítulos que ya están en el timeline, sin volver a escuchar el video. */
export function restyleSubtitles(kind: string, look: Partial<CaptionStyle> = {}): number {
  const { clips, items } = get()
  const { width, height } = projectCanvas()
  const done = restyleCaptions(items, kind, { ...CAPTION_DEFAULTS, ...look }, width < height)
  if (done.changed) commit(clips, { items: done.items, selection: [], time: player.time })
  return done.changed
}

/** El motor escucha el timeline y devuelve las frases. */
export async function transcribe(language: string, style = '', color = '#c6f432', look: Partial<CaptionStyle> = {}): Promise<void> {
  const state = get()
  if (!state.clips.length) return
  player.pause()
  set({ dialog: null })
  const { main, extra } = currentSound()
  // La música que se aparta ante la voz no se transcribe: solo estorba.
  const duckers = new Set(state.items.filter((i) => i.duck).map((i) => i.mediaId))
  notify('Escuchando el video para escribir los subtítulos. Puede tardar varios minutos; puedes seguir editando.', { key: 'transcribe' })
  try {
    const heard = await platform.transcribe(
      { main: main.map(exportPiece), extra: extra.filter((p) => !duckers.has(p.mediaId)).map(exportPiece) },
      language,
      Boolean(style) && !isPhraseKind(style),
    )
    dismiss('transcribe')
    // Captions: palabra por palabra; subtítulos: frases enteras con su estilo.
    const words = Boolean(style) && !isPhraseKind(style)
    const count = words ? setWordCaptions(assembleWords(heard.chunks), style, color, look) : setSubtitles(assembleCues(heard.chunks, heard.speech), style, look)
    notify(count ? `${count} subtítulos añadidos. Revísalos: pueden tener errores. Ctrl+Z los quita.` : 'No se ha oído ninguna frase.', {
      kind: count ? 'success' : 'info',
    })
  } catch (e) {
    dismiss('transcribe')
    notify((e as Error).message, { kind: 'error' })
  }
}
