/**
 * Letras propias del agente: importar archivos .ttf, .otf, .woff o .woff2 a la biblioteca
 * de la persona y listarlas en el catálogo. La aplicación las lee del mismo índice.
 */
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, extname, join } from 'node:path'
import { UsageError } from './core.ts'

const fail = (message: string): never => {
  throw new UsageError(message)
}

const EXTENSIONS = new Set(['.ttf', '.otf', '.woff', '.woff2'])
const MAX_BYTES = 20 * 1024 * 1024

export interface OwnFont {
  id: string
  name: string
  weight: number
  file: string
}

export const fontFolder = (): string =>
  process.env.PRIMECUT_FONTS ?? join(homedir(), 'Documents', 'Prime Cut Pro', 'Biblioteca propia', 'Letras')

const indexFile = (): string => join(fontFolder(), 'letras.json')

function text(entry: Record<string, unknown>, name: string): string | null {
  const value = entry[name]
  return typeof value === 'string' ? value : null
}

/** Lo que hay en el índice, sin las entradas rotas o cuyo archivo ya no está. */
export function listOwnFonts(): OwnFont[] {
  try {
    if (!existsSync(indexFile())) return []
    const raw: unknown = JSON.parse(readFileSync(indexFile(), 'utf8'))
    if (!Array.isArray(raw)) return []
    return raw.flatMap((item): OwnFont[] => {
      if (!item || typeof item !== 'object') return []
      const entry = item as Record<string, unknown>
      const id = text(entry, 'id')
      const name = text(entry, 'name')
      const file = text(entry, 'file')
      if (!id || !name || !file || !/^[a-f0-9]+$/i.test(id)) return []
      if (!EXTENSIONS.has(extname(file).toLowerCase())) return []
      if (!existsSync(join(fontFolder(), file))) return []
      const weight = typeof entry.weight === 'number' ? Math.max(100, Math.min(900, entry.weight)) : 400
      return [{ id, name, weight, file }]
    })
  } catch {
    // Un índice roto no frena la importación; se reescribe con lo nuevo.
    return []
  }
}

/** El peso que suele indicar el nombre (Bold, Light, Black…). */
function guessWeight(name: string): number {
  const lower = name.toLowerCase().replace(/[\s_-]/g, '')
  if (lower.includes('thin')) return 100
  if (lower.includes('extralight') || lower.includes('ultralight')) return 200
  if (lower.includes('light')) return 300
  if (lower.includes('medium')) return 500
  if (lower.includes('semibold') || lower.includes('demibold')) return 600
  if (lower.includes('extrabold') || lower.includes('ultrabold')) return 800
  if (lower.includes('black') || lower.includes('heavy')) return 900
  if (lower.includes('bold')) return 700
  return 400
}

function looksLikeFont(bytes: Buffer): boolean {
  if (bytes.length < 4) return false
  const tag = bytes.subarray(0, 4)
  return (
    (tag[0] === 0x00 && tag[1] === 0x01 && tag[2] === 0x00 && tag[3] === 0x00) ||
    tag.toString('latin1') === 'OTTO' ||
    tag.toString('latin1') === 'true' ||
    tag.toString('latin1') === 'ttcf' ||
    tag.toString('latin1') === 'wOFF' ||
    tag.toString('latin1') === 'wOF2'
  )
}

/** Importa un archivo de letra; devuelve su entrada y el `fuente` que se pone en una capa. */
export function importFont(file: string): { letra: OwnFont; fuente: string } {
  const path = file.replace(/^"|"$/g, '')
  if (!existsSync(path)) fail(`No existe el archivo ${path}.`)
  const extension = extname(path).toLowerCase()
  if (!EXTENSIONS.has(extension)) fail('Solo se pueden importar letras .ttf, .otf, .woff o .woff2.')
  const size = statSync(path).size
  if (size <= 0 || size > MAX_BYTES) fail('La letra pesa demasiado: como mucho 20 MB.')
  const bytes = readFileSync(path)
  if (!looksLikeFont(bytes)) fail('Ese archivo no parece una letra válida.')

  const id = createHash('sha256').update(bytes).digest('hex').slice(0, 16)
  const name =
    [...basename(path, extension)]
      .filter((c) => c.charCodeAt(0) >= 32 && !'<>:"/\\|?*'.includes(c))
      .join('')
      .trim()
      .slice(0, 80) || 'Letra'
  const weight = guessWeight(name)
  const target = id + extension
  mkdirSync(fontFolder(), { recursive: true })
  if (!existsSync(join(fontFolder(), target))) copyFileSync(path, join(fontFolder(), target))

  const entry: OwnFont = { id, name, weight, file: target }
  const kept = listOwnFonts().filter((font) => font.id !== id)
  writeFileSync(indexFile(), JSON.stringify([entry, ...kept], null, 2))
  return { letra: entry, fuente: `own:${id}:${weight}:${name}` }
}

/** Las letras propias como fichas del catálogo «fuentes». */
export function ownFontCatalog(): { fuente: string; nombre: string; grupo: string; peso: number }[] {
  return listOwnFonts().map((font) => ({
    fuente: `own:${font.id}:${font.weight}:${font.name}`,
    nombre: font.name,
    grupo: 'Mis letras',
    peso: font.weight,
  }))
}
