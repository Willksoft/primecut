/**
 * Versiones de un proyecto: listar, guardar una con nombre, volver a una y ver qué cambió entre dos.
 * Las copias las hace core.save solo, antes de cada cambio (ver snapshots.ts).
 */
import { copyFileSync, existsSync, readFileSync, renameSync } from 'node:fs'
import * as core from './core.ts'
import { snapshot, snapshots, type Snapshot } from './snapshots.ts'

const fail = (message: string): never => {
  throw new core.UsageError(message)
}

const peek = (path: string) => {
  try {
    const data = JSON.parse(readFileSync(path, 'utf8').replace(/^﻿/, ''))
    return { segundos: Number(data.duration) || undefined, capas: Array.isArray(data.items) ? data.items.length : undefined }
  } catch {
    return {}
  }
}

const when = (s: Snapshot) => {
  const m = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/.exec(s.id)
  return m ? `${m[1]}-${m[2]}-${m[3]} ${m[4]}:${m[5]}:${m[6]}` : s.id
}

/** «ultima», un número de la lista (1 = la más reciente), o el nombre completo o parte del de una etiqueta. */
function pick(file: string, which: string | undefined): Snapshot {
  const all = snapshots(file)
  if (!all.length) return fail('Este proyecto todavía no tiene versiones: se crean solas al cambiarlo.')
  const text = String(which ?? 'ultima').trim().toLowerCase()
  if (text === 'ultima' || text === 'última') return all[0]
  if (/^\d{1,3}$/.test(text) && Number(text) >= 1 && Number(text) <= all.length) return all[Number(text) - 1]
  return all.find((s) => s.id === text || (s.label && s.label.includes(text))) ?? fail(`No encuentro la versión «${which}». Mira la lista con accion «listar».`)
}

type Capa = Record<string, unknown>
const keyOf = (c: Capa) => String(c.nombreDeCapa ?? `${c.pieza ?? c.texto ?? c.archivo ?? c.sonido}@${c.en}`)

/** Qué hay de distinto entre dos proyectos, capa por capa. */
export function diff(beforePath: string, afterPath: string) {
  const a = core.describe(core.load(beforePath))
  const b = core.describe(core.load(afterPath))
  const index = (list: Capa[]) => new Map(list.map((c) => [keyOf(c), c]))
  const was = index(a.capas as Capa[])
  const now = index(b.capas as Capa[])
  const changes: { capa: number; nombre: string; cambios: Record<string, [unknown, unknown]> }[] = []
  for (const [key, next] of now) {
    const prev = was.get(key)
    if (!prev) continue
    const fields: Record<string, [unknown, unknown]> = {}
    for (const field of new Set([...Object.keys(prev), ...Object.keys(next)])) {
      if (field === 'capa') continue
      if (JSON.stringify(prev[field]) !== JSON.stringify(next[field])) fields[field] = [prev[field], next[field]]
    }
    if (Object.keys(fields).length) changes.push({ capa: Number(next.capa), nombre: key, cambios: fields })
  }
  return {
    formato: a.formato === b.formato ? undefined : [a.formato, b.formato],
    segundos: a.segundos === b.segundos ? undefined : [a.segundos, b.segundos],
    capasAñadidas: [...now].filter(([k]) => !was.has(k)).map(([k, c]) => ({ capa: c.capa, nombre: k })),
    capasQuitadas: [...was].filter(([k]) => !now.has(k)).map(([k]) => k),
    capasCambiadas: changes,
  }
}

export function versions(file: string, how: { accion?: string; version?: string; con?: string; etiqueta?: string }) {
  const full = core.load(file).file
  const action = how.accion ?? 'listar'
  if (action === 'listar') {
    const all = snapshots(full)
    return {
      proyecto: full,
      versiones: all.map((s, i) => ({ n: i + 1, version: s.id, cuando: when(s), ...(s.label ? { etiqueta: s.label } : {}), ...peek(s.path) })),
      nota: all.length ? 'La 1 es la anterior al último cambio. Con «restaurar» vuelves a una; antes se guarda lo de ahora, así que también se puede deshacer.' : 'Todavía no hay versiones: se crean solas al cambiar el proyecto.',
    }
  }
  if (action === 'guardar') {
    const made = snapshot(full, how.etiqueta ?? 'guardada', true)
    return { guardada: made?.id, etiqueta: made?.label }
  }
  if (action === 'restaurar') {
    const chosen = pick(full, how.version)
    // Lo de ahora no se pierde: queda como versión antes de volver.
    const kept = snapshot(full, 'antes-de-restaurar', true)
    const part = `${full}.tmp`
    copyFileSync(chosen.path, part)
    renameSync(part, full)
    return { restaurada: chosen.id, cuando: when(chosen), loQueHabiaQuedoEn: kept?.id, proyecto: core.describe(core.load(full)) }
  }
  if (action === 'comparar') {
    const left = pick(full, how.version)
    const right = how.con ? pick(full, how.con) : undefined
    if (!right && !existsSync(full)) fail('No existe el proyecto.')
    return { de: left.id, con: right ? right.id : 'el proyecto ahora', ...diff(left.path, right ? right.path : full) }
  }
  return fail('La acción es listar, guardar, restaurar o comparar.')
}
