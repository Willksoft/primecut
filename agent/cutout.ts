/**
 * Quitar el fondo de una persona (primecut_quitar_fondo). Analizar lo hace la aplicación (el modelo corre en ella);
 * ver el estado, poner el fondo otra vez, ajustar el borde o descartar el análisis se hace sobre el proyecto, sin abrirla.
 */
import { existsSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { validFor } from '../ui/src/model/cutout.ts'
import { ADJUSTMENT } from '../ui/src/model/fx.ts'
import { length } from '../ui/src/model/timeline.ts'
import * as core from './core.ts'
import { applyLayers } from './layers.ts'
import { runActions } from './task.ts'

const fail = (message: string): never => {
  throw new core.UsageError(message)
}

const MODEL = 'modnet.onnx'

/** Dónde está el modelo de recorte: junto a la aplicación (carpeta «models») o en el repositorio. */
export function modelFile(): string | null {
  const beside = core.appCommands().flatMap(([exe, args]) => {
    const library = args[0] ?? exe
    return [join(dirname(library), 'models', MODEL), join(dirname(exe), 'models', MODEL)]
  })
  return [...beside, join(core.ROOT, 'assets', 'modelos', MODEL), join(core.APP_FOLDER, 'models', MODEL)].find(existsSync) ?? null
}

type Clip = core.Session['clips'][number]

/** Cada video o foto del proyecto con lo que se sabe de su recorte. */
export function status(file: string) {
  const s = core.load(file)
  const entry = (clip: Clip, where: Record<string, unknown>, audio = false) => {
    const k = clip.cutout
    // Solo los videos y las fotos: ni textos, ni piezas, ni capas de ajuste, ni sonidos.
    if (audio || !clip.mediaId || clip.title || clip.mediaId === ADJUSTMENT || clip.inner) return []
    return [{
      ...where,
      archivo: basename(clip.mediaId),
      analizado: Boolean(k) && validFor(k, clip.mediaId) && existsSync(k!.matte),
      ...(k ? { sinFondo: core.cutoutWords(s, clip) } : {}),
    }]
  }
  let at = 0
  const main = s.clips.flatMap((c, i) => {
    const out = entry(c, { principal: i + 1, en: Math.round(at * 100) / 100 })
    at += length(c)
    return out
  })
  const layers = core.ordered(s).flatMap((item, i) => entry(item, { capa: i + 1, en: item.at }, item.lane < 0))
  const behind = core.ordered(s).flatMap((item, i) => (item.behind ? [{ capa: i + 1, detras: item.behind.link === undefined ? true : core.ordered(s).findIndex((x) => x.link === item.behind!.link) + 1 }] : []))
  const model = modelFile()
  return {
    proyecto: s.file,
    modelo: model ? 'listo' : 'falta (models/modnet.onnx junto a la aplicación): analizar no funcionará',
    clips: [...main, ...layers],
    capasDetrasDeLaPersona: behind,
    nota: 'Para pasar un texto, forma o pieza por detrás de la persona: primecut_capas con «detras»: true (o el nombre de la capa recortada) en esa capa.',
  }
}

type Args = {
  proyecto: string
  accion?: string
  capa?: number | string
  principal?: number
  detalle?: number
  contraer?: number
  suavizar?: number
  plumado?: number
  halo?: number
  minutos?: number
}

const ACTIONS = ['estado', 'quitar', 'analizar', 'ponerFondo', 'ajustar', 'descartar']

export function removeBackground(a: Args) {
  const accion = a.accion ?? 'estado'
  if (!ACTIONS.includes(accion)) fail(`La acción es una de: ${ACTIONS.join(', ')}.`)
  if (accion === 'estado') return status(a.proyecto)
  const capa = typeof a.capa === 'string' && /^\d+$/.test(a.capa.trim()) ? Number(a.capa) : a.capa
  const target = a.capa !== undefined ? { capa } : a.principal !== undefined ? { principal: a.principal } : fail('Di sobre qué clip: «capa» (número o nombre) o «principal» (número de clip).')
  const edge = Object.fromEntries(Object.entries({ contraer: a.contraer, suavizar: a.suavizar, plumado: a.plumado, halo: a.halo }).filter(([, v]) => v !== undefined))

  if (accion === 'quitar' || accion === 'analizar') {
    // Analizar lo hace la aplicación: tarda unos minutos (un video de 40 s a 30 cuadros, de 5 a 15 en un portátil normal).
    if (!modelFile()) fail('Falta el modelo de recorte (models/modnet.onnx junto a la aplicación). Vuelve a instalar o compilar Prime Cut Pro.')
    const done = runActions(a.proyecto, [{ accion: 'quitarFondo', ...target, ...(a.detalle ? { detalle: a.detalle } : {}), ...edge, ...(accion === 'analizar' ? { activo: false } : {}) }], { minutes: a.minutos ?? 90 })
    return { ...done, estado: status(a.proyecto) }
  }

  // Lo demás son solo ajustes del proyecto.
  const spec = accion === 'descartar'
    ? { sinFondo: null }
    : { sinFondo: { ...(accion === 'ponerFondo' ? { activo: false } : {}), ...edge } }
  const session = core.load(a.proyecto)
  const edit = 'capa' in target ? { editar: target.capa } : { principal: target.principal }
  applyLayers(session, [{ ...edit, ...spec } as Record<string, unknown>])
  core.save(session)
  return { ok: true, estado: status(a.proyecto) }
}
