/**
 * Versiones de un proyecto desde una tabla: cada fila es un video nuevo con otros textos (o colores).
 * Las columnas son nombres de capa («Titular») o «Capa.color»; una columna «archivo» da el nombre de cada versión.
 */
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs'
import { basename, dirname, extname, join, resolve } from 'node:path'
import * as core from './core.ts'
import { applyLayers } from './layers.ts'

const fail = (message: string): never => {
  throw new core.UsageError(message)
}

/** Un CSV sencillo: comas o punto y coma, comillas dobles y saltos de línea dentro de ellas. */
export function parseCsv(text: string): string[][] {
  const clean = text.replace(/^﻿/, '')
  const first = clean.split(/\r?\n/, 1)[0] ?? ''
  const delimiter = (first.match(/;/g) ?? []).length > (first.match(/,/g) ?? []).length ? ';' : ','
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < clean.length; i++) {
    const c = clean[i]
    if (quoted) {
      if (c === '"' && clean[i + 1] === '"') {
        cell += '"'
        i++
      }
      else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"') quoted = true
    else if (c === delimiter) {
      row.push(cell)
      cell = ''
    }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && clean[i + 1] === '\n') i++
      row.push(cell)
      cell = ''
      if (row.some((v) => v.trim())) rows.push(row)
      row = []
    } else cell += c
  }
  row.push(cell)
  if (row.some((v) => v.trim())) rows.push(row)
  return rows
}

/** Las filas como objetos: de una lista dada, de un .json o de un .csv con los nombres en la primera fila. */
export function rowsOf(table: string | undefined, rows: unknown): Record<string, string>[] {
  let list: unknown = rows
  if (table) {
    const file = resolve(table)
    if (!existsSync(file)) fail(`No existe la tabla ${file}.`)
    if (!statSync(file).isFile()) fail(`La tabla ${file} es una carpeta: indica el archivo .csv o .json.`)
    const text = readFileSync(file, 'utf8')
    if (extname(file).toLowerCase() === '.json') list = JSON.parse(text.replace(/^﻿/, ''))
    else {
      const [names, ...body] = parseCsv(text)
      if (!names?.length) fail('La tabla está vacía: la primera fila lleva los nombres de las capas.')
      list = body.map((cells) => Object.fromEntries(names.map((name, i) => [name.trim(), cells[i] ?? ''])))
    }
  }
  if (!Array.isArray(list) || !list.length) fail('Falta la tabla: «filas» (una lista de {capa: texto}) o «tabla» (un .csv o .json).')
  return (list as Record<string, unknown>[]).map((row, i) => {
    if (!row || typeof row !== 'object' || Array.isArray(row)) fail(`La fila ${i + 1} tiene que ser {nombre de capa: texto}.`)
    return Object.fromEntries(Object.entries(row).map(([key, value]) => [key.trim(), String(value ?? '')]))
  })
}

export function variants(project: string, table: string | undefined, given: unknown, folder?: string) {
  const rows = rowsOf(table, given)
  const base = core.load(project)
  const out = resolve(folder ?? join(dirname(base.file), 'variantes'))
  mkdirSync(out, { recursive: true })
  const made: { fila: number; archivo: string }[] = []
  const used = new Set<string>()
  rows.forEach((row, index) => {
    const { archivo, ...cells } = row
    const raw = (archivo || `${basename(base.file, '.primecut')} - ${index + 1}`).replace(/[\\/:*?"<>|]/g, '').trim() || `Versión ${index + 1}`
    let name = raw
    for (let n = 2; used.has(name.toLowerCase()); n++) name = `${raw} (${n})`
    used.add(name.toLowerCase())
    // Cada versión parte del proyecto original, con otro nombre y otro archivo.
    const s = core.load(project)
    s.file = join(out, `${name}.primecut`)
    s.name = name
    const changes = new Map<string, Record<string, unknown>>()
    for (const [column, value] of Object.entries(cells)) {
      if (!value.trim()) continue
      const color = column.match(/^(.*)\.color$/i)
      const layer = color ? color[1] : column
      changes.set(layer, { ...changes.get(layer), editar: layer, ...(color ? { color: value.trim() } : { texto: value }) })
    }
    try {
      if (changes.size) applyLayers(s, [...changes.values()], {})
    } catch (e) {
      throw new core.UsageError(`Fila ${index + 1}: ${(e as Error).message}`)
    }
    core.save(s)
    made.push({ fila: index + 1, archivo: s.file })
  })
  return { versiones: made.length, carpeta: out, archivos: made }
}
