/**
 * Los textos del video de referencia, escena por escena, y la comprobación de que en tu proyecto
 * están y se leen. Se leen con el OCR de Windows los dos: el mismo lector, así sus fallos se parecen.
 */
import { statSync } from 'node:fs'
import { ADJUSTMENT } from '../ui/src/model/fx.ts'
import { length } from '../ui/src/model/timeline.ts'
import * as core from './core.ts'
import { ocrMany, type OcrResult, type TextoLeido } from './ocr.ts'

export interface Tramo {
  desde: number
  hasta: number
}

/** Un texto del video: en qué segundo se lee mejor y en cuántos de los momentos mirados salió. */
export interface LineaLeida extends TextoLeido {
  en: number
  veces: number
}

export interface TextosEscena {
  disponible: boolean
  nota: string
  momentos: number[]
  lineas: LineaLeida[]
}

const round = (v: number) => Math.round(v * 100) / 100

/** Un momento cada 1,2 s de escena (hasta cuatro), el último casi al final: lo que sale un instante también se lee. */
export function textMoments(scene: Tramo): number[] {
  const span = scene.hasta - scene.desde
  const count = Math.max(1, Math.min(4, Math.ceil(span / 1.2)))
  const latest = scene.hasta - Math.max(0.06, Math.min(0.25, span * 0.15))
  if (count === 1) return [round(scene.desde + span / 2)]
  return Array.from({ length: count }, (_, i) => round(Math.min(latest, scene.desde + (span * (i + 0.7)) / count)))
}

const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
/** Letras que el OCR confunde entre sí (l, I, 1, |; O y 0). */
const unmix = (text: string) => text.replace(/[l1|!]/g, 'i').replace(/0/g, 'o')
export const compact = (text: string) => unmix(plain(text)).replace(/[^\p{L}\p{N}]+/gu, '')
const wordsOf = (text: string) => unmix(plain(text)).split(/[^\p{L}\p{N}]+/u).filter(Boolean)

/** Cambios que hacen falta para encontrar `needle` dentro de `hay`, empezando donde sea. */
function distanceInside(needle: string, hay: string): number {
  let row = new Array<number>(hay.length + 1).fill(0)
  for (let i = 1; i <= needle.length; i++) {
    const next = [i]
    for (let j = 1; j <= hay.length; j++) next.push(Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (needle[i - 1] === hay[j - 1] ? 0 : 1)))
    row = next
  }
  return Math.min(...row)
}

const likeWord = (a: string, b: string) => a === b || (a.length >= 4 && Math.abs(a.length - b.length) <= a.length * 0.25 && distanceInside(a, b) <= Math.floor(a.length * 0.25))

/** De 0 a 1: cuánto de `line` aparece entre los textos `seen` (aunque estén partidos en otras líneas). */
export function textScore(line: string, seen: string[]): number {
  const needle = compact(line)
  if (!needle) return 0
  const words = seen.flatMap(wordsOf)
  // Una palabra de pocas letras tiene que salir entera: «Act» no está en «contract». Solo se perdona una letra pegada a
  // un borde, que es un logo o un icono leído como letra («ecue» son la marca redonda y «cue»).
  const glued = words.some((word) => word.length >= 3 && needle.length === word.length + 1 && (needle.startsWith(word) || needle.endsWith(word)))
  if (needle.length <= 4) return words.includes(needle) || wordsOf(line).every((word) => words.includes(word)) || glued ? 1 : 0
  const inside = 1 - distanceInside(needle, compact(seen.join(' '))) / needle.length
  const own = wordsOf(line).filter((word) => word.length >= 3)
  const total = own.reduce((sum, word) => sum + word.length, 0)
  // Un trozo de palabra (leída a medio entrar) cuenta si es largo o el texto trae al menos dos.
  const has = (word: string) => words.some((other) => likeWord(word, other) || ((word.length >= 4 || own.length > 1) && other.includes(word)))
  const covered = own.filter(has).reduce((sum, word) => sum + word.length, 0)
  return Math.max(inside, total ? covered / total : 0)
}

/** A partir de aquí se da por leído. */
export const FOUND = 0.7

/** El mismo texto leído en dos momentos (quizá a medio entrar en uno). */
export function same(a: string, b: string): boolean {
  const [short, long] = [compact(a), compact(b)].sort((x, y) => x.length - y.length)
  // Un texto que se está escribiendo es el principio del que queda.
  if (short === long || (short.length >= 5 && long.startsWith(short))) return true
  return short.length >= 4 &&1 - distanceInside(short, long) / short.length >= 0.65 && short.length >= long.length * 0.4
}

/** Junta las lecturas de los momentos de una escena: cada texto una vez, en su versión más completa. */
export function mergeReadings(moments: number[], reads: OcrResult[]): TextosEscena {
  const lines: LineaLeida[] = []
  moments.forEach((at, i) => {
    const before = lines.length
    for (const text of reads[i]?.textos ?? []) {
      const known = lines.slice(0, before).find((line) => same(line.texto, text.texto))
      if (!known) lines.push({ ...text, en: at, veces: 1 })
      else {
        known.veces++
        if (compact(text.texto).length > compact(known.texto).length) Object.assign(known, text, { en: at })
      }
    }
  })
  const available = reads.some((read) => read?.disponible)
  return { disponible: available, nota: available ? '' : reads.find((read) => read?.nota)?.nota ?? 'El OCR de Windows no está disponible.', momentos: moments, lineas: lines }
}

/** Lecturas del video ya hechas en esta sesión: estudiar y revisar miran los mismos segundos. */
const known = new Map<string, OcrResult>()

export function readScenes(reference: string, scenes: Tramo[], crop?: string): TextosEscena[] {
  const stamp = statSync(reference)
  const key = (at: number) => `${reference}|${stamp.size}|${stamp.mtimeMs}|${crop ?? ''}|${at}`
  const moments = scenes.map(textMoments)
  const pending = [...new Set(moments.flat())].filter((at) => !known.has(key(at)))
  const fresh = ocrMany(reference, pending, crop)
  const failed = new Map<number, OcrResult>()
  pending.forEach((at, i) => {
    // Un fallo del OCR no se recuerda: la próxima vez se vuelve a intentar.
    if (fresh[i].disponible) known.set(key(at), fresh[i])
    else failed.set(at, fresh[i])
  })
  return moments.map((list) => mergeReadings(list, list.map((at) => known.get(key(at)) ?? failed.get(at) ?? { disponible: false, nota: '' })))
}

/** Lo que el OCR lee con fiabilidad: ni restos de dibujos ni letra diminuta. */
export function worthChecking(line: TextoLeido): boolean {
  const text = line.texto.trim()
  const letters = (text.match(/\p{L}/gu) ?? []).length
  const digits = (text.match(/\p{N}/gu) ?? []).length
  const clean = (text.match(/[\p{L}\p{N}\s.,:;'"¿?¡!$€%+()/-]/gu) ?? []).length
  // Cifras metidas entre letras («cBbp3a») es un dibujo mal leído.
  if (line.alto < 0.014 || clean < text.length * 0.85 || /\p{L}\p{N}+\p{L}/u.test(text)) return false
  return digits >= 5 || (letters >= 3 && /\p{L}{3}/u.test(text))
}

export interface CapaConTexto {
  capa: number
  desde: number
  hasta: number
  textos: string[]
}

export interface FallaTexto {
  tipo: 'falta' | 'ilegible' | 'destiempo'
  escena: number
  en: number
  texto: string
  /** Grande o visto en los dos momentos: no es un resto mal leído. */
  claro: boolean
  capa?: number
  desde?: number
  hasta?: number
  /** Segundo en que tu proyecto sí lo enseña. */
  visto?: number
}

export interface Comparacion {
  delVideo: number
  legibles: number
  fallas: FallaTexto[]
}

/**
 * Cada texto del video contra lo que se lee en tu proyecto en ese segundo (`seen`) y contra lo que
 * dicen tus capas (`layers`): falta, está pero no se lee, o sale a destiempo.
 */
export function compareTexts(scenes: TextosEscena[], seen: Map<number, string[]>, layers: CapaConTexto[]): Comparacion {
  const result: Comparacion = { delVideo: 0, legibles: 0, fallas: [] }
  scenes.forEach((scene, index) => {
    for (const line of scene.lineas.filter(worthChecking)) {
      result.delVideo++
      if (textScore(line.texto, seen.get(line.en) ?? []) >= FOUND) {
        result.legibles++
        continue
      }
      const failure = { escena: index + 1, en: line.en, texto: line.texto, claro: line.alto >= 0.025 || line.veces >= 2 }
      const having = layers.filter((layer) => textScore(line.texto, layer.textos) >= FOUND)
      const active = having.find((layer) => line.en >= layer.desde - 0.01 && line.en < layer.hasta)
      const other = scene.momentos.find((at) => at !== line.en && textScore(line.texto, seen.get(at) ?? []) >= FOUND)
      // Con su capa puesta en ese momento y leída en otro, no va a destiempo: ese cuadro se lee peor.
      if (active) result.fallas.push({ ...failure, ...(other === undefined ? {} : { claro: false }), tipo: 'ilegible', capa: active.capa, desde: active.desde, hasta: active.hasta })
      else if (other !== undefined) result.fallas.push({ ...failure, tipo: 'destiempo', visto: other, ...(having[0] ? { capa: having[0].capa, desde: having[0].desde, hasta: having[0].hasta } : {}) })
      else if (having.length) result.fallas.push({ ...failure, tipo: 'destiempo', capa: having[0].capa, desde: having[0].desde, hasta: having[0].hasta })
      else result.fallas.push({ ...failure, tipo: 'falta' })
    }
  })
  return result
}

/** Las palabras que una capa escribe: su texto, los de su pieza y los literales de su guion. */
function stringsOf(item: core.Session['items'][number] | core.Session['clips'][number]): string[] {
  const title = item.title
  const graphic = title?.graphic
  const literals = [...(graphic?.code ?? '').matchAll(/(["'`])((?:\\.|(?!\1)[^\\\n]){2,}?)\1/g)].map((found) => found[2])
  const inner = item.inner ? [...item.inner.clips, ...item.inner.items].flatMap(stringsOf) : []
  return [title?.text, graphic?.second, ...Object.values(graphic?.words ?? {}), ...literals, ...inner].filter((text): text is string => Boolean(text?.trim()))
}

export function textLayers(session: core.Session): CapaConTexto[] {
  return core.ordered(session).flatMap((item, index) => {
    const texts = item.mediaId === ADJUSTMENT ? [] : stringsOf(item)
    return texts.length ? [{ capa: index + 1, desde: round(item.at), hasta: round(item.at + length(item)), textos: texts }] : []
  })
}
