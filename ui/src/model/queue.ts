/** La cola de exportación se guarda para que sobreviva al cerrar la aplicación. */
import type { ExportClip } from '../platform'
import type { Chapter } from './chapters.ts'
import type { Size } from './compose.ts'
import type { ExportSettings } from './export.ts'
import type { Title } from './title.ts'

/** Un dibujo de texto que pide la exportación; con `motion`, un tramo animado. */
export interface TitleShot {
  title: Title
  motion?: { start: number; seconds: number; length: number }
  /** No el dibujo, sino la silueta de su cristal. */
  mask?: boolean
}

/** Todo lo necesario para escribir un archivo, tal como estaba el timeline al pedirlo. */
export interface ExportJob {
  /** Lleva algo que solo dibuja el visor: si sus cuadros fallan, no se exporta sin ello. */
  visor?: boolean
  /**
   * Montaje sin videos: la interfaz compone cada cuadro (como el visor) y el motor solo
   * codifica. No se guarda en la cola: una lista de cuadros no sobrevive a la sesión.
   */
  /** `video`: hay videos a la vista; los cuadros se sacan uno a uno del compositor (ver Player.capture). */
  composed?: { scene: unknown; width: number; height: number; seconds: number; video?: boolean }
  picture: ExportClip[]
  settings: ExportSettings
  mix?: { main: ExportClip[]; extra: ExportClip[] }
  canvas?: Size
  /** Los textos se dibujan al exportar: así lo guardado ocupa poco. */
  titles: TitleShot[]
  drawn: Size
  /** Cuadros por segundo para los textos animados. */
  fps: number
  chapters: Chapter[]
  luts?: string[]
}

export interface Queued {
  id: number
  name: string
  job: ExportJob
}

/**
 * Cambia los identificadores de la biblioteca, que valen solo mientras la aplicación
 * está abierta, por las rutas de los archivos.
 */
export function withPaths(job: ExportJob, pathOf: (media: string) => string): ExportJob {
  const layer = <T extends { media: string }>(l: T): T => ({ ...l, media: l.media && pathOf(l.media) })
  const clip = (c: ExportClip): ExportClip => ({
    ...c,
    media: c.media && pathOf(c.media),
    ...(c.layers ? { layers: c.layers.map(layer) } : {}),
    ...(c.mix ? { mix: { ...c.mix, a: c.mix.a && layer(c.mix.a), b: c.mix.b && layer(c.mix.b) } } : {}),
  })
  return {
    ...job,
    picture: job.picture.map(clip),
    ...(job.mix ? { mix: { main: job.mix.main.map(clip), extra: job.mix.extra.map(clip) } } : {}),
  }
}

/** Lo guardado puede venir de otra versión o estar roto: se ignora lo que no sirva. */
export function parseQueue(text: string | null): Omit<Queued, 'id'>[] {
  try {
    const list: unknown = JSON.parse(text ?? '[]')
    if (!Array.isArray(list)) return []
    return list.filter(
      (q) =>
        typeof q?.name === 'string' && Array.isArray(q.job?.picture) && q.job.settings && Array.isArray(q.job.titles) &&
        q.job.titles.every((t: TitleShot) => t?.title),
    )
  } catch {
    return []
  }
}
