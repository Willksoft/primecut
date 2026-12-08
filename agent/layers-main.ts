/**
 * Capas en la pista principal: una forma, un texto o una pieza que hace de base del video (el fondo de una escena),
 * como cuando en el editor se arrastra una capa a la principal. Ocupa el tramo del fondo por defecto o de un hueco
 * donde cae, sin mover nada de lo demás ni cambiar lo que dura el video; si ahí ya hay un video, una foto u otra capa,
 * se dice. Se pide con «pista»: «principal» en primecut_capas.
 */
import { base as defaultBase } from '../ui/src/model/background.ts'
import type { Item } from '../ui/src/model/connected.ts'
import { gap, isBase, isGap } from '../ui/src/model/gaps.ts'
import { length, type Clip } from '../ui/src/model/timeline.ts'
import * as core from './core.ts'
import { fail, round } from './layers-common.ts'

/** El valor de «pista» que pide la principal. */
export const PRINCIPAL = 'principal'

export const pideLaPrincipal = (pista: unknown): boolean => typeof pista === 'string' && pista.trim().toLowerCase() === PRINCIPAL

/** Pone `item` (ya vestido, con su «en» y lo que dura) en la pista principal, en el tramo libre donde cae. */
export function toMain(s: core.Session, item: Item): void {
  if (!item.title)
    fail('Con «pista»: «principal» solo van formas, textos y piezas; los videos y fotos van en la principal con primecut_agregar_medio (donde: «principal»).')
  const span = length(item)
  const start = round(item.at)
  const end = round(start + span)
  core.fitTo(s, end)
  const out: Clip[] = []
  let at = 0
  let placed = false
  for (const clip of s.clips) {
    const until = at + length(clip)
    if (!placed && start >= at - 0.001 && end <= until + 0.001) {
      if (!isGap(clip))
        fail(`De ${start} s a ${end} s la pista principal ya tiene ${clip.title ? 'otra capa' : 'un video o una foto'}: pon esta encima (sin «pista»: «principal») o en otro tramo.`)
      const before = round(start - at)
      const after = round(until - end)
      if (before > 0.001) out.push(gap(before))
      // Lo que solo tiene sentido en una pista conectada no pasa a la principal (como en el editor).
      const { at: _at, lane: _lane, duck: _duck, duckLevel: _duckLevel, angle: _angle, hidden: _hidden, ...asClip } = item
      out.push(asClip)
      if (after > 0.001) out.push(isBase(clip) ? defaultBase(after) : gap(after))
      placed = true
    } else out.push(clip)
    at = until
  }
  if (!placed) fail(`De ${start} s a ${end} s la pista principal pasa de un clip a otro: en la principal, cada capa va en un solo tramo libre. Ajusta «en» y «segundos».`)
  s.clips = out
}
