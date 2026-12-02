/**
 * Videos de referencia de Instagram recreados en capas (uno por archivo, con el id del video). Cada
 * archivo exporta `recreation`: null mientras no esté hecho, o el proyecto listo que se enseña en
 * «Proyectos». Se enseñan primero (lo más nuevo, delante). Ver prism.ts como ejemplo de un plan.
 */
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

import { recreation as rRealtor } from './rv-recreado.ts'
import { recreation as rDgEM1_9pbi1 } from './DgEM1_9pbi1.ts'
import { recreation as rDf0CJt9SN8Y } from './Df0CJt9SN8Y.ts'
import { recreation as rDfaHdixTWUY } from './DfaHdixTWUY.ts'
import { recreation as rDfH2MpCigPp } from './DfH2MpCigPp.ts'
import { recreation as rDdTzvl0i1s7 } from './DdTzvl0i1s7.ts'
import { recreation as rDfPekOWy_NO } from './DfPekOWy-NO.ts'
import { recreation as rDdkOWmphatA } from './DdkOWmphatA.ts'
import { recreation as rDbn1uwLOphN } from './Dbn1uwLOphN.ts'
import { recreation as rDcn6EINyzaa } from './Dcn6EINyzaa.ts'
import { recreation as rDd6m4prRhD8 } from './Dd6m4prRhD8.ts'
import { recreation as rDejQ3hpNW_S } from './DejQ3hpNW_S.ts'
import { recreation as rDeOxEFsItr5 } from './DeOxEFsItr5.ts'
import { recreation as rDeq1nUPMqtr } from './Deq1nUPMqtr.ts'
import { recreation as rDeY9wycoUPA } from './DeY9wycoUPA.ts'
import { recreation as rDf4eC2iIxQC } from './Df4eC2iIxQC.ts'
import { recreation as rDfF4DrSRBXy } from './DfF4DrSRBXy.ts'
import { recreation as rDfmi0cANHtQ } from './Dfmi0cANHtQ.ts'
import { recreation as rDfo5LINtWGH } from './Dfo5LINtWGH.ts'
import { recreation as rDfZiBU0o2Cp } from './DfZiBU0o2Cp.ts'
import { recreation as rDgGtZyFKcLY } from './DgGtZyFKcLY.ts'
import { recreation as rDgV3c2DsyZD } from './DgV3c2DsyZD.ts'
import { recreation as rDgVlxTMvquf } from './DgVlxTMvquf.ts'

export const RECREATIONS: Recreation[] = [rDdkOWmphatA, rDfPekOWy_NO, rDdTzvl0i1s7, rDfH2MpCigPp, rDgEM1_9pbi1, rDf0CJt9SN8Y, rDfaHdixTWUY, rRealtor, rDbn1uwLOphN, rDcn6EINyzaa, rDd6m4prRhD8, rDejQ3hpNW_S, rDeOxEFsItr5, rDeq1nUPMqtr, rDeY9wycoUPA, rDf4eC2iIxQC, rDfF4DrSRBXy, rDfmi0cANHtQ, rDfo5LINtWGH, rDfZiBU0o2Cp, rDgGtZyFKcLY, rDgV3c2DsyZD, rDgVlxTMvquf].filter((r): r is Recreation => r !== null)

/**
 * Un proyecto hecho con las herramientas de los agentes (un `.primecut`, guardado como JSON junto al archivo
 * de la recreación) convertido en el proyecto listo de «Proyectos». Solo viajan las capas propias (textos,
 * formas, piezas y capas de ajuste): los videos y las fotos sueltas no caben en un proyecto listo, y el audio
 * del original va aparte con `original` (su nombre en «Documentos\Prime Cut Pro\Sonidos\Audio original»;
 * nunca dentro del repositorio).
 */
export function fromPrimecut(
  data: unknown,
  how: { id: string; name: string; note: string; poster: number; original?: string; effects?: boolean; cuts?: MotionPlan['cuts'] },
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
        ...(how.original ? { original: how.original, ...(how.effects ? { effects: true } : {}), ...(how.cuts ? { cuts: how.cuts } : {}) } : {}),
      }
    },
  }
}
