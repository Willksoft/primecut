/**
 * Un paquete de biblioteca es un .zip normal (se abre con cualquier programa): `biblioteca.json` y, en `medios/`, los videos,
 * sonidos y fotos que usa. Aquí está solo el formato (sin tocar disco), para escribirlo y leerlo por trozos: un video puede
 * pesar cientos de megas y no se carga entero en memoria. Se escribe sin comprimir («store», lo que ya está comprimido no
 * gana nada) y se lee también lo comprimido con deflate por otros programas. Sin ZIP64: menos de 4 GB y 65 mil archivos.
 */

export interface ZipEntry {
  name: string
  /** 0 = sin comprimir, 8 = deflate. */
  method: number
  crc: number
  /** Bytes guardados y bytes ya descomprimidos. */
  stored: number
  size: number
  /** Dónde empieza su cabecera local. */
  offset: number
}

const TABLE = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table[n] = c >>> 0
  }
  return table
})()

/** El CRC-32 de unos bytes; para seguir un archivo por trozos, se pasa el resultado anterior. */
export function crc32(data: Uint8Array, previous = 0): number {
  let c = ~previous >>> 0
  for (let i = 0; i < data.length; i++) c = TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8)
  return ~c >>> 0
}

const text = new TextEncoder()
const MOST_ENTRIES = 5000

/** Los nombres de un paquete: relativos, con «/», sin «..» ni letras de unidad (así no se escribe fuera de su carpeta). */
export const safeName = (name: string): boolean =>
  name.length > 0 && name.length < 200 && !name.startsWith('/') && !name.includes('\\') && !name.includes(':') && name.split('/').every((part) => part !== '..' && part !== '.' && part !== '')

const view = (size: number) => {
  const bytes = new Uint8Array(size)
  return { bytes, v: new DataView(bytes.buffer) }
}

/** Fecha y hora de DOS, que es lo que guarda un zip. */
function dosTime(date: Date): [number, number] {
  const year = Math.max(1980, date.getFullYear())
  return [(date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1), ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate()]
}

/** La cabecera que va antes de los bytes de cada archivo (sin comprimir). */
export function localHeader(name: string, crc: number, size: number, date = new Date()): Uint8Array {
  const raw = text.encode(name)
  const { bytes, v } = view(30 + raw.length)
  const [time, day] = dosTime(date)
  v.setUint32(0, 0x04034b50, true)
  v.setUint16(4, 20, true)
  v.setUint16(6, 0x0800, true) // nombres en UTF-8
  v.setUint16(8, 0, true)
  v.setUint16(10, time, true)
  v.setUint16(12, day, true)
  v.setUint32(14, crc, true)
  v.setUint32(18, size, true)
  v.setUint32(22, size, true)
  v.setUint16(26, raw.length, true)
  bytes.set(raw, 30)
  return bytes
}

/** El índice del final: una línea por archivo, y dónde está cada uno. */
export function directory(entries: Pick<ZipEntry, 'name' | 'crc' | 'size' | 'offset'>[], date = new Date()): Uint8Array {
  if (entries.length > MOST_ENTRIES) throw new Error(`Un paquete admite hasta ${MOST_ENTRIES} archivos.`)
  const names = entries.map((e) => text.encode(e.name))
  const central = entries.reduce((sum, _, i) => sum + 46 + names[i].length, 0)
  const { bytes, v } = view(central + 22)
  const [time, day] = dosTime(date)
  let at = 0
  entries.forEach((e, i) => {
    v.setUint32(at, 0x02014b50, true)
    v.setUint16(at + 4, 20, true)
    v.setUint16(at + 6, 20, true)
    v.setUint16(at + 8, 0x0800, true)
    v.setUint16(at + 10, 0, true)
    v.setUint16(at + 12, time, true)
    v.setUint16(at + 14, day, true)
    v.setUint32(at + 16, e.crc, true)
    v.setUint32(at + 20, e.size, true)
    v.setUint32(at + 24, e.size, true)
    v.setUint16(at + 28, names[i].length, true)
    v.setUint32(at + 42, e.offset, true)
    bytes.set(names[i], at + 46)
    at += 46 + names[i].length
  })
  v.setUint32(at, 0x06054b50, true)
  v.setUint16(at + 8, entries.length, true)
  v.setUint16(at + 10, entries.length, true)
  v.setUint32(at + 12, central, true)
  v.setUint32(at + 16, entries.reduce((sum, e, i) => Math.max(sum, e.offset + 30 + names[i].length + e.size), 0), true)
  return bytes
}

/** Un paquete pequeño entero en memoria (para la interfaz y las pruebas). */
export function makeZip(files: { name: string; data: Uint8Array }[]): Uint8Array {
  const parts: Uint8Array[] = []
  const listed: Pick<ZipEntry, 'name' | 'crc' | 'size' | 'offset'>[] = []
  let offset = 0
  for (const file of files) {
    if (!safeName(file.name)) throw new Error(`Nombre no válido en el paquete: ${file.name}`)
    const crc = crc32(file.data)
    const head = localHeader(file.name, crc, file.data.length)
    listed.push({ name: file.name, crc, size: file.data.length, offset })
    parts.push(head, file.data)
    offset += head.length + file.data.length
  }
  parts.push(directory(listed))
  const out = new Uint8Array(parts.reduce((sum, p) => sum + p.length, 0))
  let at = 0
  for (const part of parts) {
    out.set(part, at)
    at += part.length
  }
  return out
}

/** Lee el índice de un paquete a partir de sus últimos bytes (los del final del archivo) y del propio índice. */
export function readDirectory(tail: Uint8Array, readAt: (offset: number, length: number) => Uint8Array, total: number): ZipEntry[] {
  const v = new DataView(tail.buffer, tail.byteOffset, tail.byteLength)
  let end = -1
  for (let i = tail.length - 22; i >= 0; i--) {
    if (v.getUint32(i, true) === 0x06054b50) {
      end = i
      break
    }
  }
  if (end < 0) throw new Error('No es un paquete .zip.')
  const count = v.getUint16(end + 10, true)
  const size = v.getUint32(end + 12, true)
  const offset = v.getUint32(end + 16, true)
  if (count > MOST_ENTRIES || offset + size > total) throw new Error('El índice del paquete no es válido (¿pesa más de 4 GB o está dañado?).')
  const cd = readAt(offset, size)
  const c = new DataView(cd.buffer, cd.byteOffset, cd.byteLength)
  const entries: ZipEntry[] = []
  let at = 0
  for (let n = 0; n < count; n++) {
    if (at + 46 > cd.length || c.getUint32(at, true) !== 0x02014b50) throw new Error('El índice del paquete está dañado.')
    const nameLength = c.getUint16(at + 28, true)
    const extra = c.getUint16(at + 30, true)
    const comment = c.getUint16(at + 32, true)
    entries.push({
      name: new TextDecoder().decode(cd.subarray(at + 46, at + 46 + nameLength)),
      method: c.getUint16(at + 10, true),
      crc: c.getUint32(at + 16, true),
      stored: c.getUint32(at + 20, true),
      size: c.getUint32(at + 24, true),
      offset: c.getUint32(at + 42, true),
    })
    at += 46 + nameLength + extra + comment
  }
  return entries
}

/** Dónde empiezan los bytes de un archivo, a partir de su cabecera local (30 bytes y lo que ocupan el nombre y los extras). */
export function dataStart(entry: ZipEntry, head: Uint8Array): number {
  const v = new DataView(head.buffer, head.byteOffset, head.byteLength)
  if (v.getUint32(0, true) !== 0x04034b50) throw new Error('El paquete está dañado.')
  return entry.offset + 30 + v.getUint16(26, true) + v.getUint16(28, true)
}

/** Lee un paquete entero en memoria (pequeño): para la interfaz y las pruebas. `inflate` descomprime deflate si lo trae. */
export function readZip(bytes: Uint8Array, inflate?: (raw: Uint8Array) => Uint8Array): { name: string; data: Uint8Array }[] {
  const entries = readDirectory(bytes.subarray(Math.max(0, bytes.length - 70000)), (offset, length) => bytes.subarray(offset, offset + length), bytes.length)
  return entries
    .filter((e) => !e.name.endsWith('/'))
    .map((e) => {
      if (!safeName(e.name)) throw new Error(`El paquete trae un nombre que no vale: ${e.name}`)
      const start = dataStart(e, bytes.subarray(e.offset, e.offset + 30))
      const stored = bytes.subarray(start, start + e.stored)
      const data = e.method === 0 ? stored : e.method === 8 && inflate ? inflate(stored) : null
      if (!data) throw new Error(`«${e.name}» está comprimido de una forma que no se admite.`)
      if (crc32(data) !== e.crc) throw new Error(`«${e.name}» está dañado (no coincide su CRC).`)
      return { name: e.name, data }
    })
}
