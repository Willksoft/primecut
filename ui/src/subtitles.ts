/**
 * Subtítulos y captions: ponerlos desde un .srt o escuchando el video, cambiar su plantilla y guardarlos.
 * Es parte del almacén (store.ts, que lo vuelve a exportar): aquí solo está lo de los subtítulos.
 */
import { assembleCues, writeSrt, type Cue } from './model/srt'
import { assembleWords, type Word } from './model/words'
import { captionCard, CAPTION_DEFAULTS, isPhraseKind, restyleCaptions, wordCaptionItems, type CaptionStyle } from './model/captions'
import { duration, length } from './model/timeline'
import type { Item } from './model/connected'
import { platform } from './platform'
import { commit, currentSound, dismiss, exportPiece, get, laneAbove, notify, player, projectCanvas, set, textClip } from './store'
import { styled } from './model/title'
import { phrasesOf, withTranslation } from './model/translate'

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

/** Escucha el timeline y devuelve cada palabra con su momento. `cuts`: dónde cambia la toma, para oír cada una por separado. */
export async function listen(language: string, cuts: number[] = []): Promise<Word[]> {
  const state = get()
  const { main, extra } = currentSound()
  const duckers = new Set(state.items.filter((i) => i.duck).map((i) => i.mediaId))
  const heard = await platform.transcribe(
    { main: main.map(exportPiece), extra: extra.filter((p) => !duckers.has(p.mediaId)).map(exportPiece) },
    language,
    true,
    cuts,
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
  const added = wordCaptionItems(words, style, { ...CAPTION_DEFAULTS, accent: color, ...look }, width < height, total, lane)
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

/** Las frases de los subtítulos puestos, enteras: así se traducen. */
export const subtitlePhrases = (): Cue[] => phrasesOf(get().items).map(({ from, to, text }) => ({ from, to, text }))

/** Pone las frases ya traducidas (una por cada `subtitlePhrases`) en las mismas tarjetas, con su estilo y sus tiempos. */
export function putTranslation(texts: string[], look: Partial<CaptionStyle> = {}): number {
  const { clips, items } = get()
  const { width, height } = projectCanvas()
  const next = withTranslation(items, texts, { ...CAPTION_DEFAULTS, ...look }, width < height)
  return commit(clips, { items: next, selection: [], time: player.time }) ? texts.length : 0
}

/** Pasa los subtítulos puestos a otro idioma con la IA que la persona tiene en «Agentes». */
export async function translateSubtitles(language: string, look: Partial<CaptionStyle> = {}): Promise<void> {
  const phrases = subtitlePhrases()
  if (!phrases.length) return notify('No hay subtítulos que traducir.')
  const settings = await platform.agentSettings().catch(() => null)
  if (!settings) return notify('Traducir funciona en la aplicación de Windows. Aquí puedes guardar el .srt e importarlo traducido.')
  const chosen = settings.proveedores.find((p) => p.id === settings.proveedor)
  if (!settings.available || !chosen || !(chosen.guardada || chosen.entorno))
    return notify('Para traducir, conecta una IA: elige el modelo y pega su clave.', {
      kind: 'error',
      action: { label: 'Conectar', run: () => void import('./agente').then((a) => (a.abrirAgente(), a.verAjustes(true))) },
    })
  notify('Traduciendo los subtítulos. Puedes seguir editando.', { kind: 'busy', key: 'translate' })
  try {
    const made = await platform.agentTranslate(language, phrases.map((p) => p.text))
    const lines = typeof made === 'object' && made !== null ? (made as Record<string, unknown>).lineas : undefined
    if (!Array.isArray(lines) || lines.length !== phrases.length || !lines.every((l): l is string => typeof l === 'string')) throw new Error('La IA no devolvió todas las frases. Vuelve a probar.')
    const now = subtitlePhrases()
    if (now.length !== phrases.length || now.some((p, i) => p.text !== phrases[i].text)) throw new Error('Los subtítulos cambiaron mientras se traducían. Vuelve a probar.')
    dismiss('translate')
    if (putTranslation(lines, look)) notify('Subtítulos traducidos. Revísalos: pueden tener errores. Ctrl+Z vuelve a los de antes.', { kind: 'success' })
  } catch (e) {
    dismiss('translate')
    notify((e as Error).message, { kind: 'error' })
  }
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
  notify('Escuchando el video para escribir los subtítulos. Puede tardar varios minutos; puedes seguir editando.', { kind: 'busy', key: 'transcribe' })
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
