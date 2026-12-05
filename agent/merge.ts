/**
 * Unir los proyectos de escena (los que deja `primecut_escenas`) en uno solo, cada escena en su
 * segundo. Por defecto cada escena queda como un clip compuesto con nombre (editable con «dentro»);
 * con `sueltas`, sus capas quedan sueltas en el proyecto. No se pierden medios, materiales ni piezas.
 */
import { existsSync } from 'node:fs'
import { basename } from 'node:path'
import * as core from './core.ts'
import type { Item } from '../ui/src/model/connected.ts'
import { length, nextId } from '../ui/src/model/timeline.ts'

const fail = (message: string): never => {
  throw new core.UsageError(message)
}
const round = (v: number, digits = 3) => Math.round(v * 10 ** digits) / 10 ** digits

export interface ScenePart {
  n: number
  nombre: string
  en: number
  segundos: number
  compuesto: boolean
  capas: number
}

export interface MergeResult {
  proyecto: string
  segundos: number
  formato: string
  escenas: ScenePart[]
  capas: number
}

/** Duración real de lo que lleva un proyecto de escena (la principal manda; si no, lo de encima). */
const sceneLength = (session: core.Session): number => {
  const main = core.seconds(session)
  const over = Math.max(0, ...session.items.map((i) => i.at + length(i)))
  return Math.max(main, over)
}

export function mergeScenes(
  target: string,
  scenes: string[],
  how: { nombres?: string[]; sueltas?: boolean; formato?: string; sobrescribir?: boolean } = {},
): MergeResult {
  if (!scenes.length) fail('Dame al menos un proyecto de escena en «escenas».')
  const loaded = scenes.map((file) => {
    if (!existsSync(core.projectPath(file))) fail(`No existe el proyecto de escena ${file}.`)
    return core.load(file)
  })
  const total = round(loaded.reduce((sum, s) => sum + sceneLength(s), 0), 3)
  const format = how.formato ?? loaded[0].format
  const session = core.newProject(target, { name: basename(target, '.primecut'), format, seconds: total, overwrite: how.sobrescribir })
  // Lo mismo que la primera escena: fps, resolución y lo demás que no se toca.
  session.rest = { ...(loaded[0].rest ?? {}) }
  for (const scene of loaded) for (const media of scene.media) if (!session.media.includes(media)) session.media.push(media)
  const sueltas = how.sueltas === true
  if (sueltas) {
    // Sin el fondo por defecto del proyecto nuevo: la principal la forman las escenas seguidas.
    session.clips = []
    session.items = []
  }
  const parts: ScenePart[] = []
  let start = 0
  let lane = 1
  loaded.forEach((scene, index) => {
    const name = how.nombres?.[index] || scene.name || `Escena ${index + 1}`
    const length = round(sceneLength(scene), 3)
    const capas = scene.clips.length + scene.items.length
    if (sueltas) {
      for (const clip of scene.clips) session.clips.push(clip)
      for (const item of scene.items) session.items.push({ ...item, at: round(item.at + start, 3) })
    } else {
      const compound: Item = {
        id: nextId(),
        name,
        mediaId: 'compound',
        from: 0,
        to: length,
        volume: 1,
        muted: false,
        at: start,
        lane,
        inner: { clips: scene.clips, items: scene.items },
      }
      session.items.push(compound)
      lane++
    }
    parts.push({ n: index + 1, nombre: name, en: start, segundos: length, compuesto: !sueltas, capas })
    start = round(start + length, 3)
  })
  core.save(session)
  return { proyecto: session.file, segundos: core.seconds(session), formato: session.format, escenas: parts, capas: session.clips.length + session.items.length }
}
