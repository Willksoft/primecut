/**
 * Que a ninguna IA le falle una orden por un detalle: nombres con otras mayúsculas o sin acentos,
 * números escritos como texto, un valor suelto donde va una lista, un JSON dentro de un texto…
 * Lo que se puede entender sin ambigüedad se corrige; lo demás se rechaza con un mensaje que dice
 * qué había, qué se esperaba y, si se parece a algo, «¿Quisiste decir…?».
 */
import { UsageError } from './core.ts'

type Schema = Record<string, unknown>
export interface Shape {
  name: string
  properties: Record<string, Schema>
  required?: string[]
}

const MAX_TEXT = 200_000

/** Sin acentos, mayúsculas ni signos: «Tamaño» y «tamano» son lo mismo. */
export const plain = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '')

function distance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let previous = row[0]
    row[0] = i
    for (let j = 1; j <= b.length; j++) {
      const keep = row[j]
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1))
      previous = keep
    }
  }
  return row[b.length]
}

/** Lo que más se parece a `word` entre `options`, si se parece de verdad. */
export function nearest(word: string, options: readonly string[]): string | undefined {
  const target = plain(word)
  if (!target) return undefined
  let best: [string, number] | undefined
  for (const option of options) {
    const d = distance(target, plain(option))
    if (!best || d < best[1]) best = [option, d]
  }
  return best && best[1] <= Math.max(2, Math.floor(target.length / 3)) ? best[0] : undefined
}

/** La opción que se escribe igual salvo mayúsculas, acentos y signos; solo si es una. */
export function sameWord(word: string, options: readonly string[]): string | undefined {
  const target = plain(word)
  const found = options.filter((o) => plain(o) === target)
  return found.length === 1 ? found[0] : undefined
}

const show = (value: unknown) => {
  const text = typeof value === 'string' ? value : JSON.stringify(value)
  return text === undefined ? String(value) : text.length > 60 ? `${text.slice(0, 57)}…` : text
}

const TRUE = ['true', 'si', 'sí', 'yes', 'y', '1', 'verdadero', 'on']
const FALSE = ['false', 'no', 'n', '0', 'falso', 'off']

function fixNumber(key: string, value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim() !== '') {
    const n = Number(value.trim().replace(',', '.').replace(/\s/g, ''))
    if (Number.isFinite(n)) return n
  }
  throw new UsageError(`«${key}» tiene que ser un número (llegó ${show(value)}).`)
}

/**
 * Una capa dicha por su número o por su nombre. Se anuncia como texto (todos los clientes lo
 * entienden), pero un número tiene que llegar como número: se reconoce por ser este mismo objeto.
 */
export const layerRef: Record<string, unknown> = { type: 'string', description: 'Número (de primecut_ver) o nombre' }
export const numberOrName = (schema: Record<string, unknown>): boolean => schema === layerRef

function fixList(key: string, value: unknown, items: Schema | undefined): unknown[] {
  let list: unknown[]
  if (Array.isArray(value)) list = value
  else if (typeof value === 'string') {
    const text = value.trim()
    if (text.startsWith('[')) {
      try {
        const parsed = JSON.parse(text)
        list = Array.isArray(parsed) ? parsed : [parsed]
      } catch {
        throw new UsageError(`«${key}» es una lista, pero el JSON que llegó no es válido.`)
      }
    } else if (items?.type === 'number') list = text.split(/[|;\s]+/).filter(Boolean)
    else if (items?.type === 'string' && text.includes('|')) list = text.split('|')
    else list = text === '' ? [] : [text]
  } else if (value === undefined || value === null) list = []
  else list = [value]
  const alternatives = Array.isArray(items?.anyOf) ? (items.anyOf as Schema[]) : undefined
  const types: string[] = alternatives ? alternatives.map((a) => String(a.type)) : [String(items?.type ?? 'string')]
  return list.map((item, i) => {
    const at = `${key}[${i + 1}]`
    if (types.includes('number') && !types.includes('string')) return fixNumber(at, item)
    if (types.includes('object')) {
      let object = item
      if (typeof item === 'string') {
        try {
          object = JSON.parse(item)
        } catch {
          // Donde también vale un nombre suelto (p. ej. las piezas del muestrario), el texto se queda como está.
          if (types.includes('string')) return item
          throw new UsageError(`${at} tiene que ser un objeto {…}, y llegó el texto ${show(item)}.`)
        }
      }
      if (types.includes('string') && typeof object === 'string') return object
      if (typeof object !== 'object' || object === null || Array.isArray(object)) throw new UsageError(`${at} tiene que ser un objeto {…} (llegó ${show(item)}).`)
      return object
    }
    if (types.includes('string') && !types.includes('number')) {
      if (typeof item === 'number' && Number.isFinite(item)) return String(item)
      if (typeof item !== 'string') throw new UsageError(`${at} tiene que ser un texto (llegó ${show(item)}).`)
      return item
    }
    // Números o textos: vale cualquiera de los dos.
    if (typeof item === 'number' ? Number.isFinite(item) : typeof item === 'string') return item
    throw new UsageError(`${at} tiene que ser un número o un texto (llegó ${show(item)}).`)
  })
}

/** El nombre de la orden aunque venga sin «primecut_», con guiones o con otras mayúsculas. */
export function resolveTool(name: unknown, names: readonly string[]): string {
  const text = typeof name === 'string' ? name.trim() : ''
  if (names.includes(text)) return text
  const found = sameWord(text, names) ?? sameWord(`primecut_${text.replace(/^primecut[_\-\s]*/i, '')}`, names)
  if (found) return found
  const guess = nearest(text, names)
  throw new UsageError(`No existe la orden «${text || String(name)}».${guess ? ` ¿Quisiste decir «${guess}»?` : ''} Las que hay: ${names.join(', ')}.`)
}

/** Los datos de una orden, corregidos si se puede y rechazados con un mensaje claro si no. */
export function tidy(tool: Shape, raw: unknown): Record<string, unknown> {
  let given = raw
  if (typeof given === 'string') {
    try {
      given = JSON.parse(given)
    } catch {
      throw new UsageError(`Los datos de «${tool.name}» van como un objeto JSON: {"proyecto": "…"}.`)
    }
  }
  if (given === undefined || given === null) given = {}
  if (typeof given !== 'object' || Array.isArray(given)) throw new UsageError(`Los datos de «${tool.name}» van como un objeto JSON, no como ${Array.isArray(given) ? 'una lista' : typeof given}.`)

  const keys = Object.keys(tool.properties)
  const out: Record<string, unknown> = {}
  // Algún dato tiene otro nombre corriente («salida» por «destino»): se acepta sin rechazo.
  const aliasOf = (given: string): string | undefined =>
    keys.find((key) => {
      const aliases = tool.properties[key].aliases
      return Array.isArray(aliases) && aliases.some((alias) => typeof alias === 'string' && sameWord(given, [alias]) === alias)
    })
  for (const [rawKey, value] of Object.entries(given as Record<string, unknown>)) {
    const key = keys.includes(rawKey) ? rawKey : sameWord(rawKey, keys) ?? aliasOf(rawKey)
    if (!key) {
      const guess = nearest(rawKey, keys)
      throw new UsageError(`«${tool.name}» no tiene el dato «${rawKey}».${guess ? ` ¿Quisiste decir «${guess}»?` : ''} Datos: ${keys.join(', ') || '(ninguno)'}.`)
    }
    // Un opcional que llega vacío es como si no se hubiera dicho.
    if (value === undefined || value === null) continue
    const schema = tool.properties[key]
    const type = schema.type as string | undefined
    let fixed: unknown = value
    // Número o nombre (una capa): un número escrito como texto vuelve a ser número.
    if (numberOrName(schema)) {
      if (typeof value === 'string' && /^\s*\d+\s*$/.test(value)) fixed = Number(value)
      else if (typeof value !== 'number' && typeof value !== 'string') throw new UsageError(`«${key}» tiene que ser un número o un nombre (llegó ${show(value)}).`)
    } else if (type === 'number') fixed = fixNumber(key, value)
    else if (type === 'boolean') {
      if (typeof value === 'boolean') fixed = value
      else if (typeof value === 'number' && (value === 0 || value === 1)) fixed = value === 1
      else if (typeof value === 'string' && TRUE.includes(value.trim().toLowerCase())) fixed = true
      else if (typeof value === 'string' && FALSE.includes(value.trim().toLowerCase())) fixed = false
      else throw new UsageError(`«${key}» es sí o no (true o false); llegó ${show(value)}.`)
    } else if (type === 'array') fixed = fixList(key, value, (schema.items as Schema | undefined))
    else if (type === 'object') {
      if (typeof value === 'string') {
        try {
          fixed = JSON.parse(value)
        } catch {
          throw new UsageError(`«${key}» es un objeto {…}; el texto que llegó no es un JSON válido.`)
        }
      }
      if (typeof fixed !== 'object' || fixed === null || Array.isArray(fixed)) throw new UsageError(`«${key}» tiene que ser un objeto {…} (llegó ${show(value)}).`)
    } else {
      // Un texto: un número se escribe como texto sin más.
      if (typeof value === 'number' && Number.isFinite(value)) fixed = String(value)
      else if (typeof value !== 'string') throw new UsageError(`«${key}» tiene que ser un texto (llegó ${show(value)}).`)
      if ((fixed as string).length > MAX_TEXT) throw new UsageError(`«${key}» es demasiado largo (${(fixed as string).length} letras; máximo ${MAX_TEXT}).`)
    }
    const options = schema.enum as string[] | undefined
    if (options && !options.includes(fixed as string)) {
      const match = sameWord(String(fixed), options)
      if (!match) {
        const guess = nearest(String(fixed), options)
        throw new UsageError(`«${key}» tiene que ser una de estas: ${options.join(', ')}. Llegó ${show(value)}.${guess ? ` ¿Quisiste decir «${guess}»?` : ''}`)
      }
      fixed = match
    }
    out[key] = fixed
  }
  for (const key of tool.required ?? []) {
    const value = out[key]
    if (value === undefined || (typeof value === 'string' && value.trim() === '')) throw new UsageError(`Falta «${key}» en «${tool.name}».`)
  }
  return out
}
