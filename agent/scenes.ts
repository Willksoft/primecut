/**
 * Repartir un video de referencia en escenas: un proyecto vacío por escena (con su duración,
 * formato y fotogramas) y un encargo corto para dárselo a otro agente con el contexto limpio.
 */
import { mkdirSync } from 'node:fs'
import { basename, dirname, extname, join, resolve } from 'node:path'
import * as core from './core.ts'
import { sceneRanges } from './estudiar.ts'
import type { Ratio } from '../ui/src/model/compose.ts'
import { videoInfo } from './video.ts'

const round = (v: number, digits = 2) => Math.round(v * 10 ** digits) / 10 ** digits

/** El formato de la aplicación más parecido al del video. */
export function formatOf(width: number, height: number): Ratio {
  const ratio = width / Math.max(1, height)
  const choices: [Ratio, number][] = [
    ['16:9', 16 / 9],
    ['9:16', 9 / 16],
    ['1:1', 1],
    ['4:5', 4 / 5],
  ]
  return choices.sort((a, b) => Math.abs(Math.log(ratio / a[1])) - Math.abs(Math.log(ratio / b[1])))[0][0]
}

/** El fps permitido más cercano (nunca 0). */
export function framesOf(fps: number): number {
  const allowed = [24, 25, 30, 50, 60]
  if (!fps) return 30
  return allowed.sort((a, b) => Math.abs(a - fps) - Math.abs(b - fps))[0]
}

const safe = (text: string) => text.replace(/[^\w.-]+/g, '_').replace(/^_+|_+$/g, '') || 'escena'

export interface SceneProject {
  n: number
  desde: number
  hasta: number
  proyecto: string
  encargo: string
}

export interface ScenesResult {
  video: string
  carpeta: string
  formato: Ratio
  fps: number
  total: number
  escenas: SceneProject[]
}

/** Crea un proyecto por escena y el encargo para otro agente. */
export function splitScenes(
  reference: string,
  how: { carpeta?: string; prefijo?: string; formato?: string; fps?: number; recorte?: string; sobrescribir?: boolean; maxEscenas?: number } = {},
): ScenesResult {
  const info = videoInfo(reference)
  const ranges = sceneRanges(reference, how.recorte, how.maxEscenas ?? 24)
  const folder = resolve(how.carpeta ?? join(dirname(info.archivo), 'escenas'))
  mkdirSync(folder, { recursive: true })
  const format = (how.formato as Ratio | undefined) ?? formatOf(info.ancho, info.alto)
  const fps = framesOf(how.fps ?? info.fotogramasPorSegundo)
  const prefix = safe(how.prefijo ?? basename(info.archivo, extname(info.archivo)))
  const made = ranges.map((scene) => {
    const seconds = Math.max(0.1, round(scene.hasta - scene.desde, 3))
    const file = join(folder, `${prefix}-e${String(scene.n).padStart(2, '0')}.primecut`)
    const session = core.newProject(file, { name: `${prefix} · escena ${scene.n}`, format, seconds, overwrite: how.sobrescribir })
    core.settings(session, { fps })
    core.save(session)
    return {
      n: scene.n,
      desde: scene.desde,
      hasta: scene.hasta,
      proyecto: file,
      encargo:
        `Recrea SOLO la escena ${scene.n} de ${ranges.length} del video ${info.archivo}, del segundo ${scene.desde} al ${scene.hasta} (${seconds} s), ` +
        `en el proyecto ${file} (${format}, ${fps} fps). Para el detalle de esta escena: primecut_estudiar {video: "${info.archivo}", escena: ${scene.n}}. ` +
        `Monta las capas, mira con primecut_ver_cuadros y compara con primecut_comparar en ese tramo. No toques las demás escenas.`,
    }
  })
  return { video: info.archivo, carpeta: folder, formato: format, fps, total: info.segundos, escenas: made }
}
