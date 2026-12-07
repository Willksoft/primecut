/** Un `.primecut` guardado como JSON convertido en proyecto listo (sin arrastrar los catálogos de recreaciones). */
import { ADJUSTMENT } from '../fx.ts'
import type { MotionPlan } from '../motionplans.ts'
import { TITLE } from '../title.ts'
import { parse, restore } from '../project.ts'

export interface Recreation {
  /** Id único del proyecto: `ig-` y el del video (o `rv-` si no viene de Instagram). */
  id: string
  name: string
  note: string
  /** Segundo que se enseña quieto en la ficha. */
  poster: number
  plan: (photos: string[]) => MotionPlan
}

/**
 * Un proyecto hecho con las herramientas de los agentes (un `.primecut`, guardado como JSON junto al archivo
 * de la recreación) convertido en el proyecto listo de «Proyectos». Solo viajan las capas propias (textos,
 * formas, piezas y capas de ajuste): los videos y las fotos sueltas no caben en un proyecto listo, y el audio
 * del original va aparte con `original` (su nombre en «Documentos\Prime Cut Pro\Sonidos\Audio original»;
 * nunca dentro del repositorio).
 */
export function fromPrimecut(
  data: unknown,
  how: { id: string; name: string; note: string; poster: number; original?: string; effects?: boolean; cuts?: MotionPlan['cuts']; measured?: boolean },
): Recreation {
  return {
    id: how.id,
    name: how.name,
    note: how.note,
    poster: how.poster,
    plan: () => {
      const file = parse(data)
      const built = restore(file, file.media.map(() => null))
      const seconds = Math.round(built.clips.reduce((sum, c) => sum + (c.to - c.from), 0) * 1000) / 1000
      return {
        ratio: (['16:9', '9:16', '4:5'].includes(built.format) ? built.format : '16:9') as MotionPlan['ratio'],
        seconds,
        items: built.items.filter((i) => i.lane > 0 && (i.mediaId === TITLE || i.mediaId === ADJUSTMENT)),
        sounds: [],
        // Los fotogramas por segundo del proyecto guardado viajan con la plantilla (las de 60 se abren a 60).
        ...(built.fps ? { fps: built.fps } : {}),
        // Medida cuadro a cuadro: se abre con el desenfoque de cada capa tal cual (ver `fluid`).
        ...(how.measured ? { measured: true } : {}),
        ...(how.original ? { original: how.original, ...(how.effects ? { effects: true } : {}), ...(how.cuts ? { cuts: how.cuts } : {}) } : {}),
      }
    },
  }
}

