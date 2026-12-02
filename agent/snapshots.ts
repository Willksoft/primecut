/**
 * Copias de un proyecto antes de cada cambio: «.versiones/<nombre>/» junto al archivo. Solo copia
 * bytes (sin conocer el formato), para que core.save pueda llamarla sin dependencias circulares.
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs'
import { basename, dirname, extname, join } from 'node:path'

/** Cuántas copias sin nombre se guardan por proyecto; las que tienen etiqueta no se borran solas. */
export const KEEP = 40

export const versionsFolder = (file: string) => join(dirname(file), '.versiones', basename(file, extname(file)))

export interface Snapshot {
  id: string
  path: string
  label: string
  /** Milisegundos desde 1970. */
  at: number
}

const stamp = (date: Date) => date.toISOString().replace(/[-:T]/g, '').replace(/\.(\d{3})Z$/, '$1')
const slug = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40)

export function snapshots(file: string): Snapshot[] {
  const folder = versionsFolder(file)
  if (!existsSync(folder)) return []
  return readdirSync(folder)
    .filter((name) => name.endsWith('.primecut'))
    .map((name) => {
      const [id, label = ''] = name.slice(0, -'.primecut'.length).split('__')
      const path = join(folder, name)
      return { id, path, label, at: statSync(path).mtimeMs }
    })
    .sort((a, b) => (a.id < b.id ? 1 : -1))
}

/** Guarda lo que hay ahora en disco, si es distinto de la última copia. Devuelve la copia hecha. */
export function snapshot(file: string, label = '', force = false): Snapshot | undefined {
  if (!existsSync(file)) return undefined
  const before = snapshots(file)
  if (!force && before[0] && readFileSync(before[0].path).equals(readFileSync(file))) return undefined
  const folder = versionsFolder(file)
  mkdirSync(folder, { recursive: true })
  let id = stamp(new Date())
  while (before.some((s) => s.id === id)) id = stamp(new Date(Date.now() + Math.random() * 1000 + 1))
  const name = `${id}${label ? `__${slug(label)}` : ''}.primecut`
  const path = join(folder, name)
  copyFileSync(file, path)
  // Las sin etiqueta sobran a partir de KEEP; las que tienen etiqueta las puso alguien a propósito.
  for (const old of snapshots(file).filter((s) => !s.label).slice(KEEP)) rmSync(old.path, { force: true })
  return { id, path, label: slug(label), at: Date.now() }
}
