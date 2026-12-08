/**
 * Captions «Por palabras», como los videos de inmobiliarias: sale una palabra (o dos cortas) cada vez, sola en el
 * cuadro, y cambia el diseño según lo que pesa. Las palabras chicas van finas y en cursiva; las que mandan, grandes y
 * más arriba, en serif con degradado, en negrita o con resplandor, alternando. Cada tarjeta es una capa propia con el
 * tiempo de su palabra. El tipo de una plantilla es «palabra:<id>».
 */
import type { LayerFx } from './layerfx.ts'
import type { Title } from './title.ts'
import type { Word } from './words.ts'

/** Cómo se escribe una clase de palabra. */
interface Face {
  font: string
  weight: number
  italic?: boolean
  uppercase?: boolean
  spacing?: number
  /** Tamaño frente al de las palabras que mandan (1) o al de las chicas. */
  scale?: number
  /** Degradado de arriba abajo; sin él, `color`. */
  gradient?: string[]
  color?: string
  /** Resplandor de este color. */
  glow?: string
  /** El color de realce tiñe esta clase de palabra. */
  tinted?: boolean
  /** Cómo entra. */
  enter: string
  /** Lo que mide de ancho una letra, en altos de letra (0,5 si no se dice): las estrechas pueden ir más grandes. */
  width?: number
}

export interface WordLook {
  id: string
  name: string
  hint: string
  /** Las palabras chicas. */
  small: Face
  /** Las que mandan, por turno. */
  big: Face[]
  /** Color de realce de la plantilla (el que tiñe lo que lleva `tinted`). */
  accent: string
}

const PLAYFAIR = 'web:playfair-display:latin:400-700:Playfair Display'
const POPPINS = 'web:poppins:latin:300-800:Poppins'
const INSTRUMENT = 'web:instrument-serif:latin:400-400:Instrument Serif'
const MONTSERRAT = 'web:montserrat:latin:300-800:Montserrat'
const SACRAMENTO = 'web:sacramento:latin:400-400:Sacramento'

const fine: Face = { font: POPPINS, weight: 300, italic: true, enter: 'blur|all|forward' }

export const WORD_LOOKS: WordLook[] = [
  {
    id: 'inmobiliaria',
    name: 'Inmobiliaria',
    hint: 'Como los videos de real estate: la palabra fina y en cursiva; la que manda, grande en serif rosa, en negrita o en magenta con brillo.',
    accent: '#fc82fb',
    small: fine,
    big: [
      { font: PLAYFAIR, weight: 700, italic: true, gradient: ['#dcb3b9', '#f5e4ea'], enter: 'blur-left|all|forward' },
      { font: POPPINS, weight: 700, scale: 0.92, color: '#ffffff', enter: 'blur-left|all|forward' },
      { font: PLAYFAIR, weight: 700, italic: true, tinted: true, enter: 'blur-tall|all|forward' },
    ],
  },
  {
    id: 'revista',
    name: 'Revista',
    hint: 'La palabra chica en mayúsculas espaciadas; la que manda, grande en serif de revista.',
    accent: '#ffd9a8',
    small: { font: MONTSERRAT, weight: 500, uppercase: true, spacing: 0.24, scale: 0.7, enter: 'fade|all|forward' },
    big: [
      { font: INSTRUMENT, weight: 400, italic: true, color: '#ffffff', scale: 1.15, width: 0.4, enter: 'blur|all|forward' },
      { font: INSTRUMENT, weight: 400, tinted: true, scale: 1.15, width: 0.4, enter: 'blur-left|all|forward' },
    ],
  },
  {
    id: 'neon-palabra',
    name: 'Neón por palabras',
    hint: 'Las palabras chicas en blanco fino; las que mandan, gruesas con resplandor del color de realce.',
    accent: '#ff4fd8',
    small: { ...fine, italic: false, weight: 400 },
    big: [
      { font: POPPINS, weight: 800, italic: true, tinted: true, glow: 'accent', enter: 'blur-tall|all|forward' },
      { font: POPPINS, weight: 800, color: '#ffffff', glow: 'accent', scale: 0.92, enter: 'blur-left|all|forward' },
    ],
  },
  {
    id: 'firma',
    name: 'Firma',
    hint: 'La palabra que manda escrita a mano, grande; las demás finas y espaciadas.',
    accent: '#ffe7c2',
    small: { font: MONTSERRAT, weight: 300, uppercase: true, spacing: 0.18, scale: 0.72, enter: 'fade|all|forward' },
    big: [
      { font: SACRAMENTO, weight: 400, tinted: true, scale: 1.4, width: 0.3, enter: 'blur-left|all|forward' },
      { font: MONTSERRAT, weight: 700, uppercase: true, color: '#ffffff', scale: 0.62, spacing: 0.06, enter: 'blur|all|forward' },
    ],
  },
]

export const wordKind = (id: string): string => `palabra:${id}`
export const wordLookOf = (kind: string): WordLook | undefined => (kind.startsWith('palabra:') ? WORD_LOOKS.find((l) => l.id === kind.slice(8)) : undefined)
export const isWordKind = (kind: string): boolean => Boolean(wordLookOf(kind))

/** Palabras que nunca mandan: artículos, preposiciones, pronombres y verbos de relleno (español e inglés). */
const SMALL = new Set(
  (
    'a al algo ante aquí así hace hacer puede pueden quiero quiere tener estoy está aun bajo bien cada como con contra cual cuando de del desde donde durante el ella ellas ellos en entre era eres es esa ese eso esta este esto estos están estás fue han hasta hay la las le les lo los me mi mis muy más nada ni no nos o otra otro para pero poco por porque qué que se ser si sin sobre son su sus también te tiene tienen todo tu tus un una uno unos usted va vamos y ya yo ' +
    'about after again all also and any are aren as at be because been before being but by can could did does doesn doing don get gets go goes going gonna got know knows make makes made need needs think thing things want wants each even every for from had has have having he her here him his how i if in into is isn it its just let like me more most my no not now of off on once only or other our out over own really same she should so some such than that the their them then there these they this those through to too under until up very was we were what when where which while who why will with would you your'
  ).split(' '),
)

const bare = (text: string) => text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/[^\p{L}\p{N}']/gu, '')

/** ¿Es una palabra que manda? Las largas y con contenido; nunca dos seguidas salvo que la segunda sea muy larga. */
export function keyWords(words: string[]): boolean[] {
  const result: boolean[] = []
  words.forEach((text, i) => {
    const word = bare(text)
    const letters = word.replace(/'/g, '').length
    const content = letters >= 4 && !SMALL.has(word) && !SMALL.has(word.split("'")[0])
    result.push(content && (letters >= 5 || /[.!?…]$/.test(text)) && (!result[i - 1] || letters >= 8))
  })
  return result
}

/**
 * Reparte las palabras en tarjetas: la que manda va sola; las chicas, de una en una o de dos en dos si son cortas y
 * van seguidas. Cada tarjeta sabe si manda y su turno entre las que mandan (para alternar el diseño).
 */
export function wordGroups(words: Word[]): { words: Word[]; big: boolean; turn: number }[] {
  const keys = keyWords(words.map((w) => w.text))
  const groups: { words: Word[]; big: boolean; turn: number }[] = []
  let turn = 0
  words.forEach((word, i) => {
    const last = groups.at(-1)
    const before = last?.words.at(-1)
    const joins =
      last &&
      !last.big &&
      !keys[i] &&
      last.words.length === 1 &&
      before &&
      word.from - before.to < 0.25 &&
      !/[.,;:!?…]$/.test(before.text) &&
      (bare(before.text).length + bare(word.text).length <= 8 || SMALL.has(bare(before.text)))
    if (joins) last.words.push(word)
    else groups.push({ words: [word], big: keys[i], turn: keys[i] ? turn++ : 0 })
  })
  return groups
}

/** Un número del 0 al 1 que sale siempre igual para el mismo texto: el pequeño vaivén de altura de cada palabra. */
const sway = (text: string) => {
  let h = 7
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) % 9973
  return h / 9973
}

/** La altura de las tarjetas: sobre el pecho de quien habla en vertical, algo más abajo en horizontal. */
export const wordPlace = (portrait: boolean): number => (portrait ? 0.44 : 0.56)

/**
 * La tarjeta de una palabra (o dos chicas). `accent` cambia el color de lo que va teñido cuando no es el de siempre;
 * `text`, el de las palabras chicas.
 */
export function wordCard(look: WordLook, text: string, big: boolean, turn: number, style: { accent: string; text: string; y?: number; custom: boolean }, portrait: boolean, seconds = 1): Title {
  const face = big ? look.big[turn % look.big.length] : look.small
  const accent = style.custom ? style.accent : look.accent
  const aspect = portrait ? 9 / 16 : 16 / 9
  const letters = Math.max(1, text.length)
  // Lo más grande que cabe a lo ancho (una letra mide como media altura), sin pasar del tope de cada clase.
  const fits = (0.86 * aspect) / ((face.width ?? 0.5) * letters * (face.uppercase ? 1.15 + (face.spacing ?? 0) : 1))
  const top = big ? (portrait ? 0.15 : 0.13) : portrait ? 0.06 : 0.055
  const size = Math.max(big ? 0.06 : 0.035, Math.min(top * (face.scale ?? 1), fits))
  const base = style.y ?? wordPlace(portrait)
  // Las grandes van más arriba que las chicas (sobre la cabeza; las chicas, bajo la barbilla), y cada una baila un poco.
  const y = Math.min(0.92, Math.max(0.08, base - (big ? (portrait ? 0.15 : 0.12) : 0) + (sway(text) - 0.5) * 0.05))
  const glow = face.glow === 'accent' ? accent : face.glow
  const fx: LayerFx = glow ? { glow: { color: glow, size: 0.02, strength: 1.4 } } : { shadow: { color: '#00000038', size: 0.012, x: 0, y: 0.004 } }
  const tint = face.tinted ? [accent, mix(accent, '#ffffff', 0.45)] : face.gradient
  return {
    text,
    subtitle: true,
    byWord: look.id,
    size,
    color: face.tinted ? accent : (face.color ?? style.text),
    ...(tint ? { gradient: tint } : {}),
    box: false,
    bold: face.weight >= 600,
    weight: face.weight,
    ...(face.italic ? { italic: true } : {}),
    ...(face.uppercase ? { uppercase: true } : {}),
    ...(face.spacing ? { spacing: face.spacing } : {}),
    font: face.font,
    align: 'center',
    x: 0.5,
    y,
    blockWidth: 0.92,
    fx,
    animIn: face.enter,
    animOut: 'fade|all|forward',
    // Entrar y salir no pueden comerse la palabra: como mucho, un cuarto de lo que dura cada una.
    animTime: Math.max(0.05, Math.min(big ? 0.2 : 0.12, seconds * 0.25)),
  }
}

/** Mezcla dos colores #rrggbb. */
function mix(a: string, b: string, t: number): string {
  const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16)
  const part = (i: number) =>
    Math.round(channel(a, i) * (1 - t) + channel(b, i) * t)
      .toString(16)
      .padStart(2, '0')
  return /^#[0-9a-f]{6}$/i.test(a) && /^#[0-9a-f]{6}$/i.test(b) ? `#${part(0)}${part(1)}${part(2)}` : a
}

/** De cada tarjeta, cuándo empieza y cuándo acaba: hasta que entra la siguiente, sin quedarse colgada en los silencios. */
export function wordSpans(groups: { words: Word[] }[], total: number): { from: number; to: number }[] {
  return groups.map((group, i) => {
    const from = Math.max(0, group.words[0].from - 0.03)
    const next = groups[i + 1]?.words[0].from
    const end = group.words.at(-1)!.to
    const to = Math.min(total, next !== undefined ? Math.min(next - 0.03, end + 0.5) : end + 0.4)
    return { from, to: Math.max(to, Math.min(total, from + 0.12)) }
  })
}
