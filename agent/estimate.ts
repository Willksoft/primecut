/**
 * Cuánto tardará exportar, sin exportar: una estimación del orden de magnitud a partir de lo que pide
 * cada capa. Sale de mediciones hechas en un equipo normal (video de 20 s a 640×360: una viñeta,
 * 14 s; un desenfoque de zona, 40 s; 24 efectos en 25 s, 74 s), así que vale para decidir si
 * merece la pena una prueba pequeña, no para prometer un tiempo.
 */
import { isStill, isAnimated, paramsAt, PARAMS } from '../ui/src/model/animfx.ts'
import { ADJUSTMENT } from '../ui/src/model/fx.ts'
import { length } from '../ui/src/model/timeline.ts'
import * as core from './core.ts'

type Cost = 'ligero' | 'medio' | 'pesado'
const PER_SECOND: Record<Cost, number> = { ligero: 0.3, medio: 0.5, pesado: 1.6 }
const BLURS = ['blur', 'zblur', 'dblur'].map((n) => PARAMS.indexOf(n as (typeof PARAMS)[number]))
const ZONE = PARAMS.indexOf('mkind')
const ZONE_BLUR = PARAMS.indexOf('mblur')

const costs = new Map<string, Cost>()
/** Lo que cuesta un efecto: los que desenfocan (también por zonas) son los caros. */
export function costOf(id: string): Cost {
  const cached = costs.get(id)
  if (cached) return cached
  let cost: Cost = 'ligero'
  if (isAnimated(id)) {
    cost = 'medio'
    for (const t of [0.2, 0.7, 1.3, 2.1]) {
      const p = paramsAt(id, t, 1)
      if (BLURS.some((i) => Math.abs(p[i]) > 1e-4) || (p[ZONE] > 0 && Math.abs(p[ZONE_BLUR]) > 1e-4)) cost = 'pesado'
    }
    if (cost === 'medio' && [0.2, 0.7, 1.3, 2.1].every((t) => isStill(paramsAt(id, t, 1)))) cost = 'ligero'
  }
  costs.set(id, cost)
  return cost
}

export function estimate(file: string, how: { ancho?: number; alto?: number } = {}) {
  const s = core.load(file)
  const total = core.seconds(s)
  const [fw, fh] = core.SIZES[s.format] ?? [1080, 1920]
  const resolution = Number(s.rest?.resolution) || 0
  const scale = resolution ? resolution / Math.min(fw, fh) : 1
  const width = how.ancho ?? Math.round(fw * scale)
  const height = how.alto ?? Math.round(fh * scale)
  // Todo se mide contra 640×360.
  const pixels = (width * height) / (640 * 360)

  let seconds = 3 + 0.12 * total * pixels
  const heavy: { capa: number; efecto: string; segundos: number }[] = []
  const layers = core.ordered(s)
  layers.forEach((item, index) => {
    const span = length(item)
    for (const effect of item.effects ?? []) {
      const kind = costOf(effect.id)
      const cost = (item.mediaId === ADJUSTMENT ? 1 : 0.3) + PER_SECOND[kind] * span * pixels
      seconds += cost
      if (kind === 'pesado') heavy.push({ capa: index + 1, efecto: effect.id, segundos: Math.round(cost) })
    }
    if (item.title?.graphic) seconds += 0.1 * span * pixels
    else if (item.title) seconds += 0.02 * span * pixels
  })
  for (const clip of s.clips) for (const effect of clip.effects ?? []) seconds += 0.3 + PER_SECOND[costOf(effect.id)] * length(clip) * pixels

  const advice: string[] = []
  if (pixels > 2) advice.push('Para una prueba, exporta a 720 (resolución del proyecto) o un tramo corto con desde/hasta.')
  if (heavy.length) advice.push(`Lo más caro son los desenfoques (${heavy.length} capa${heavy.length === 1 ? '' : 's'}): acórtalos al rato que se ven o baja su zona.`)
  const adjustments = layers.filter((i) => i.mediaId === ADJUSTMENT).length
  if (adjustments > 8) advice.push(`Hay ${adjustments} capas de ajuste: cada una repasa el video entero; junta efectos en una sola cuando se puedan.`)
  return {
    segundosDeVideo: total,
    tamano: `${width}×${height}`,
    estimacionSegundos: { desde: Math.round(seconds * 0.6), hasta: Math.round(seconds * 1.6) },
    lasMasCaras: heavy.sort((a, b) => b.segundos - a.segundos).slice(0, 5),
    consejos: advice,
    nota: 'Es un cálculo del orden de magnitud (medido en un equipo normal, con la exportación sin tarjeta gráfica); el tiempo real depende de tu equipo.',
  }
}
