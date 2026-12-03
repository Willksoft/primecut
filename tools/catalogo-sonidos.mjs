#!/usr/bin/env node
/**
 * Genera el catálogo de sonidos remotos (`sonidos-remotos.json`) a partir de una carpeta con una
 * subcarpeta por categoría.
 *
 *   node tools/catalogo-sonidos.mjs <carpeta> <base-url> <salida.json> [--quitar-prefijo "texto"]
 *
 * Cada archivo de audio de una subcarpeta es un sonido. El grupo es el nombre de la subcarpeta sin
 * el número inicial («01 Cinematic Booms» → «Cinematic Booms») y el nombre es el del archivo sin la
 * extensión y sin el prefijo pedido. Solo se publican sonidos que se tenga derecho a distribuir.
 *
 * Las reglas son las mismas que aplica el agente al leer el catálogo: una entrada que no las cumpla
 * se salta y se avisa por la salida de errores.
 */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { dirname, extname, join } from 'node:path'

const AUDIO = new Set(['.mp3', '.wav', '.m4a', '.ogg', '.flac', '.aac', '.opus'])
const MAX_BYTES = 52_428_800
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1'])

const fail = (message) => {
  console.error(message)
  process.exit(1)
}

function validBase(value) {
  let url
  try {
    url = new URL(value)
  } catch {
    return { error: 'no es una dirección' }
  }
  if (url.username || url.password) return { error: 'lleva usuario o contraseña' }
  if (url.search || url.hash) return { error: 'lleva consulta o ancla' }
  if (url.protocol === 'http:') {
    if (!LOCAL_HOSTS.has(url.hostname.toLowerCase())) return { error: 'solo se permite http en localhost o 127.0.0.1' }
  } else if (url.protocol !== 'https:') {
    return { error: 'tiene que empezar por https://' }
  }
  if (!url.pathname.endsWith('/')) url.pathname = `${url.pathname}/`
  return { base: url.href }
}

function validName(value) {
  if (typeof value !== 'string' || !value || value.length > 120) return null
  if (value === '.' || value === '..') return null
  if (/[\\/:*?"<>|]/.test(value)) return null
  if (/[. ]$/.test(value)) return null
  if ([...value].some((char) => {
    const code = char.codePointAt(0) ?? 0
    return code < 0x20 || code === 0x7f
  })) return null
  const stem = value.split('.')[0].trim()
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(stem)) return null
  return value
}

function validFile(value) {
  if (typeof value !== 'string' || !value) return null
  if (value.includes('\\') || value.includes(':') || value.startsWith('/')) return null
  if ([...value].some((char) => {
    const code = char.codePointAt(0) ?? 0
    return code < 0x20 || code === 0x7f
  })) return null
  const segments = value.split('/')
  if (segments.some((segment) => !segment || segment === '.' || segment === '..')) return null
  if (!AUDIO.has(extname(value).toLowerCase())) return null
  return value
}

/** «01 Cinematic Booms» → «Cinematic Booms». */
const groupOf = (folder) => folder.replace(/^\s*\d+\s*[-_.]?\s*/, '').trim()

function sha256(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex')
}

function readArguments(argv) {
  const loose = []
  let prefix = ''
  for (let i = 0; i < argv.length; i++) {
    const word = argv[i]
    if (word === '--quitar-prefijo') {
      prefix = argv[++i]
      if (prefix === undefined) fail('Falta el valor de --quitar-prefijo.')
    } else if (word.startsWith('--quitar-prefijo=')) {
      prefix = word.slice('--quitar-prefijo='.length)
    } else {
      loose.push(word)
    }
  }
  if (loose.length !== 3) fail('Uso: node tools/catalogo-sonidos.mjs <carpeta> <base-url> <salida.json> [--quitar-prefijo "texto"]')
  return { folder: loose[0], base: loose[1], output: loose[2], prefix }
}

const { folder, base, output, prefix } = readArguments(process.argv.slice(2))
if (!existsSync(folder) || !statSync(folder).isDirectory()) fail(`No existe la carpeta ${folder}.`)
const parsedBase = validBase(base)
if ('error' in parsedBase) fail(`La base no es válida: ${parsedBase.error}.`)

const sounds = []
let skipped = 0
const warn = (path, reason) => {
  skipped += 1
  console.error(`Se salta ${path}: ${reason}.`)
}

const groups = readdirSync(folder, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort((a, b) => a.localeCompare(b, 'es'))

for (const groupFolder of groups) {
  const group = groupOf(groupFolder)
  if (!validName(group)) {
    warn(groupFolder, 'el grupo no es un nombre de archivo válido de Windows o queda vacío')
    continue
  }
  const files = readdirSync(join(folder, groupFolder), { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b, 'es'))
  for (const file of files) {
    const relative = `${groupFolder}/${file}`
    const ext = extname(file).toLowerCase()
    if (!AUDIO.has(ext)) {
      warn(relative, 'no tiene una extensión de audio admitida')
      continue
    }
    if (!validFile(relative)) {
      warn(relative, 'la ruta relativa no es válida')
      continue
    }
    const original = file.slice(0, file.length - extname(file).length)
    const name = prefix && original.startsWith(prefix) ? original.slice(prefix.length) : original
    if (!validName(name)) {
      warn(relative, 'el nombre no es un nombre de archivo válido de Windows o queda vacío')
      continue
    }
    const path = join(folder, groupFolder, file)
    const bytes = statSync(path).size
    if (!Number.isInteger(bytes) || bytes <= 0 || bytes > MAX_BYTES) {
      warn(relative, `pesa ${bytes} bytes y el máximo es ${MAX_BYTES}`)
      continue
    }
    sounds.push({ group, name, file: relative, bytes, sha256: sha256(path) })
  }
}

const catalog = { version: 1, base: parsedBase.base, sounds }
mkdirSync(dirname(output), { recursive: true })
writeFileSync(output, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8')
console.log(`${sounds.length} sonidos en ${output}${skipped ? ` (${skipped} saltados)` : ''}.`)
