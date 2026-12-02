/**
 * Un proyecto entero en UN solo archivo: .primecutpack, un .zip normal con «proyecto.primecut» (sus archivos nombrados
 * como «Medios/nombre») y la carpeta «Medios» con los videos, sonidos y fotos que usa. Es lo mismo que hace «Exportar
 * empaquetado» en la aplicación y «Abrir archivo» abre en cualquier equipo. Aquí se hace sin la aplicación.
 */
import { spawnSync } from 'node:child_process'
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, readSync, renameSync, statSync, writeFileSync, writeSync } from 'node:fs'
import { basename, dirname, extname, join, resolve } from 'node:path'
import { randomBytes } from 'node:crypto'
import { inflateRawSync } from 'node:zlib'
import { crc32, dataStart, directory, localHeader, readDirectory, type ZipEntry } from '../ui/src/model/zip.ts'
import * as core from './core.ts'

const fail = (message: string): never => {
  throw new core.UsageError(message)
}

/** Lo que no se saca de un paquete aunque venga dentro: nada que se pueda ejecutar. */
const BLOCKED = new Set(['.exe', '.dll', '.bat', '.cmd', '.ps1', '.vbs', '.js', '.msi', '.lnk', '.scr', '.com', '.jar', '.reg', '.hta', '.cpl', '.wsf'])
const EXTENSION = '.primecutpack'
const LIMIT = 4_000_000_000

/** Nombres que se pueden sacar: el proyecto y archivos sueltos de «Medios». */
export const allowedEntry = (name: string): boolean =>
  name === 'proyecto.primecut' || (/^Medios\/[^/\\:*?"<>|]{1,150}$/.test(name) && !name.includes('..') && !BLOCKED.has(extname(name).toLowerCase()))

const crcOf = (file: string): number => {
  let crc = 0
  const fd = openSync(file, 'r')
  try {
    const chunk = Buffer.alloc(1 << 20)
    for (let n = readSync(fd, chunk, 0, chunk.length, null); n > 0; n = readSync(fd, chunk, 0, chunk.length, null)) crc = crc32(chunk.subarray(0, n), crc)
  } finally {
    closeSync(fd)
  }
  return crc
}

/** Cuánto ocuparía el paquete de un proyecto. */
export function info(projectFile: string): { archivos: number; faltan: string[]; bytes: number } {
  const session = core.load(projectFile)
  const files = [...new Set(session.media)]
  const there = files.filter((f) => existsSync(f))
  return { archivos: there.length, faltan: files.filter((f) => !existsSync(f)).map((f) => basename(f)), bytes: there.reduce((sum, f) => sum + statSync(f).size, 0) }
}

/** Empaqueta el proyecto en `out`. Los archivos que falten se dicen y el proyecto los sigue nombrando como estaban. */
export function pack(projectFile: string, out: string): { archivo: string; archivos: number; mb: number; faltan: string[] } {
  const full = core.projectPath(projectFile)
  if (!existsSync(full)) fail(`No existe el proyecto ${full}.`)
  const target = resolve(out)
  if (extname(target).toLowerCase() !== EXTENSION && extname(target).toLowerCase() !== '.zip') fail(`El paquete tiene que terminar en ${EXTENSION} (o .zip).`)
  const data = JSON.parse(readFileSync(full, 'utf8').replace(/^﻿/, '')) as { media?: string[] } & Record<string, unknown>
  const sources = (data.media ?? []).map((m) => resolve(dirname(full), m))
  const taken = new Set<string>()
  const chosen = new Map<string, string>()
  const faltan: string[] = []
  const jobs: { name: string; file: string; size: number; crc: number }[] = []
  const media = sources.map((source) => {
    if (!existsSync(source)) {
      faltan.push(basename(source))
      return source
    }
    let name = chosen.get(source.toLowerCase())
    if (!name) {
      name = basename(source)
      for (let n = 2; taken.has(name.toLowerCase()); n++) name = `${basename(source, extname(source))} (${n})${extname(source)}`
      taken.add(name.toLowerCase())
      chosen.set(source.toLowerCase(), name)
      jobs.push({ name: `Medios/${name}`, file: source, size: statSync(source).size, crc: crcOf(source) })
    }
    return `Medios/${name}`
  })
  const json = Buffer.from(JSON.stringify({ ...data, media }))

  mkdirSync(dirname(target), { recursive: true })
  const part = `${target}.tmp`
  const fd = openSync(part, 'w')
  const entries: { name: string; crc: number; size: number; offset: number }[] = []
  let offset = 0
  const put = (bytes: Uint8Array) => {
    writeSync(fd, bytes)
    offset += bytes.length
  }
  try {
    entries.push({ name: 'proyecto.primecut', crc: crc32(json), size: json.length, offset })
    put(localHeader('proyecto.primecut', crc32(json), json.length))
    put(json)
    for (const job of jobs) {
      entries.push({ name: job.name, crc: job.crc, size: job.size, offset })
      put(localHeader(job.name, job.crc, job.size))
      const input = openSync(job.file, 'r')
      try {
        const chunk = Buffer.alloc(1 << 20)
        for (let n = readSync(input, chunk, 0, chunk.length, null); n > 0; n = readSync(input, chunk, 0, chunk.length, null)) put(chunk.subarray(0, n))
      } finally {
        closeSync(input)
      }
      if (offset >= LIMIT) fail('El paquete pasa de 4 GB: desde la aplicación («Exportar empaquetado») no hay ese límite.')
    }
    put(directory(entries))
  } catch (e) {
    closeSync(fd)
    throw e
  }
  closeSync(fd)
  renameSync(part, target)
  return { archivo: target, archivos: jobs.length, mb: Math.round(statSync(target).size / 10000) / 100, faltan }
}

/**
 * Abre un paquete: saca sus archivos a «Paquetes» junto a los proyectos y deja el proyecto en «Tus proyectos».
 * Devuelve la ruta del proyecto nuevo, listo para abrirlo y editarlo.
 */
export function unpack(file: string, into = core.projectFolder()): { proyecto: string; carpeta: string; archivos: number } {
  const full = resolve(file)
  if (!existsSync(full) || !statSync(full).isFile()) fail(`No existe el archivo ${full}.`)
  const total = statSync(full).size
  const fd = openSync(full, 'r')
  const at = (offset: number, length: number): Uint8Array => {
    const buffer = Buffer.alloc(length)
    readSync(fd, buffer, 0, length, offset)
    return buffer
  }
  try {
    let entries: ZipEntry[]
    try {
      entries = readDirectory(at(Math.max(0, total - 70000), Math.min(total, 70000)), at, total).map((e) => ({ ...e, name: e.name.replace(/\\/g, '/') }))
    } catch (e) {
      return fail(`Ese archivo no es un paquete de Prime Cut Pro (o está dañado): ${(e as Error).message}`)
    }
    if (!entries.some((e) => e.name === 'proyecto.primecut')) fail('Ese paquete no trae «proyecto.primecut»: no es de Prime Cut Pro.')
    const wanted = entries.filter((e) => allowedEntry(e.name))
    const label = basename(full, extname(full)).replace(/[^\p{L}\p{N} ._-]/gu, '').trim() || 'Paquete'
    const folder = join(into, 'Paquetes', `${label}-${randomBytes(3).toString('hex')}`)
    mkdirSync(folder, { recursive: true })

    // Lo que escribe la aplicación va comprimido (deflate): para los archivos grandes se usa el «tar» de Windows, que lo lee en flujo.
    const windowsTar = join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'tar.exe')
    const big = wanted.filter((e) => e.method === 8 && e.size > 256_000_000)
    if (big.length) {
      if (!existsSync(windowsTar)) fail('El paquete trae archivos grandes comprimidos y este equipo no tiene el «tar» de Windows para abrirlos.')
      const run = spawnSync(windowsTar, ['-xf', full, '-C', folder, ...big.map((e) => e.name)], { encoding: 'utf8' })
      if (run.status !== 0) fail(`No pude sacar los archivos del paquete: ${(run.stderr || run.error?.message || 'sin detalle').toString().trim()}`)
    }
    for (const e of wanted) {
      if (big.includes(e)) continue
      const target = join(folder, ...e.name.split('/'))
      mkdirSync(dirname(target), { recursive: true })
      const start = dataStart(e, at(e.offset, 30))
      if (e.method === 0) {
        const output = openSync(target, 'w')
        try {
          let crc = 0
          for (let done = 0; done < e.size; done += 1 << 20) {
            const chunk = Buffer.from(at(start + done, Math.min(1 << 20, e.size - done)))
            crc = crc32(chunk, crc)
            writeSync(output, chunk)
          }
          if (crc !== e.crc) fail(`«${e.name}» está dañado (no coincide su CRC).`)
        } finally {
          closeSync(output)
        }
      } else if (e.method === 8) {
        const data = inflateRawSync(Buffer.from(at(start, e.stored)))
        if (crc32(data) !== e.crc) fail(`«${e.name}» está dañado (no coincide su CRC).`)
        writeFileSync(target, data)
      } else fail(`«${e.name}» está comprimido de una forma que no se admite.`)
    }
    const inner = join(folder, 'proyecto.primecut')
    // Pasa por load y save: los archivos de «Medios» quedan con su ruta completa y el proyecto, entre los de la persona.
    const session = core.load(inner)
    const id = randomBytes(6).toString('hex')
    const mine = join(into, `${id}.primecut`)
    core.save({ ...session, file: mine })
    writeFileSync(join(folder, 'LEEME.txt'), `Archivos del paquete «${basename(full)}». El proyecto está en ${mine}.
`)
    return { proyecto: mine, carpeta: folder, archivos: wanted.length - 1 }
  } finally {
    closeSync(fd)
  }
}
