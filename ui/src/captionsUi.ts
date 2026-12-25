/** Lo que se ha elegido en el módulo Subtítulos: la plantilla, los colores, la altura y el idioma de la voz. Se recuerda. */
import { create } from 'zustand'
import { CAPTION_POSITIONS } from './model/captionlooks.ts'
import { CAPTION_DEFAULTS, isSubtitleKind, type CaptionStyle } from './model/captions.ts'
import { TRANSLATIONS } from './model/translate.ts'

const KEY = 'captions'

export type Place = 'auto' | (typeof CAPTION_POSITIONS)[number][0]

export interface CaptionsChoice {
  /** Tipo de gráfico de la plantilla (sub-viral…). */
  kind: string
  accent: string
  text: string
  place: Place
  language: string
  /** El idioma al que se traducen los que ya están puestos. */
  to: string
}

const DEFAULT: CaptionsChoice = { kind: 'sub-karaoke', accent: CAPTION_DEFAULTS.accent, text: CAPTION_DEFAULTS.text, place: 'auto', language: 'es', to: 'es' }

const hex = (value: unknown, usual: string) => (typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value : usual)

export function readChoice(raw: string | null): CaptionsChoice {
  let data: Partial<CaptionsChoice> = {}
  try {
    const read = JSON.parse(raw ?? '{}')
    if (read && typeof read === 'object') data = read
  } catch {
    // Dañado: de fábrica.
  }
  return {
    kind: typeof data.kind === 'string' && isSubtitleKind(data.kind) ? data.kind : DEFAULT.kind,
    accent: hex(data.accent, DEFAULT.accent),
    text: hex(data.text, DEFAULT.text),
    place: data.place === 'auto' || CAPTION_POSITIONS.some(([id]) => id === data.place) ? (data.place as Place) : DEFAULT.place,
    language: typeof data.language === 'string' && /^[a-z]{2,4}$/.test(data.language) ? data.language : DEFAULT.language,
    to: TRANSLATIONS.some(([id]) => id === data.to) ? data.to! : DEFAULT.to,
  }
}

export const useCaptions = create<CaptionsChoice>()(() => readChoice(localStorage.getItem(KEY)))

export function setCaptions(patch: Partial<CaptionsChoice>): void {
  useCaptions.setState(patch)
  const { kind, accent, text, place, language, to } = useCaptions.getState()
  localStorage.setItem(KEY, JSON.stringify({ kind, accent, text, place, language, to }))
}

/** Lo elegido como estilo para poner o cambiar subtítulos. */
export function captionLook(choice: CaptionsChoice = useCaptions.getState()): Partial<CaptionStyle> {
  const y = CAPTION_POSITIONS.find(([id]) => id === choice.place)?.[2]
  return { accent: choice.accent, text: choice.text, ...(y !== undefined ? { y } : {}) }
}
