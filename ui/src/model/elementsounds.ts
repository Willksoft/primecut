/**
 * El sonido que trae cada pieza al ponerla. Va como una pista de audio normal, atada a la pieza
 * (`link` en la pieza y `sfxOf` en el sonido): se mueve y se borra con ella.
 */
import { AUDIO_LANES, type Item } from './connected.ts'
import { length } from './timeline.ts'

export interface SoundChoice {
  /** Carpeta y nombre en la biblioteca de sonidos. */
  group: string
  name: string
  /** Si no está en la biblioteca: sonido que fabrica la aplicación (model/sfx.ts). */
  fallback: string
}

const premium = (name: string, fallback: string): SoundChoice => ({ group: 'Premium naranja', name, fallback })
const green = (name: string, fallback: string): SoundChoice => ({ group: 'Premium verde', name, fallback })

/** Por tipo de pieza (la primera regla que encaja) o por su familia. */
const BY_KIND: [RegExp, SoundChoice][] = [
  [/glitch|scramble/, green('Glitch distorsionado', 'glitch')],
  [/^(type|typewriter|tx-type|cd-typing|nt-typing|sc-chat|sc-generate|mo-typeterminal|lg-input)$/, premium('Tecleo', 'typing')],
  [/^(success|confetti|sparkles|mo-confettititle|mo-starburst|cal-countdown|sc-payment)$/, premium('Destello', 'success')],
  [/^(button|cta|buy|subscribe|follow|like|download|toggle|lg-button|lg-cta|lg-follow|lg-toggle|sc-cta)$/, premium('Botón 2', 'click')],
  [/^cl-/, premium('Botón 1', 'click')],
  [/^ct-/, premium('Whoosh profundo', 'whoosh')],
  [/^mf-/, green('Textura de ondas', 'swish')],
]
const BY_FAMILY: Record<string, SoundChoice> = {
  Notificaciones: premium('Botón 3', 'notify'),
  Mensajes: premium('Botón 1', 'pop'),
  Productos: premium('Botón 3', 'pop'),
  Textos: premium('Whoosh profundo', 'swish'),
  'Efectos de texto': premium('Whoosh profundo', 'swish'),
}

export function soundFor(kind: string, family: string): SoundChoice | null {
  return BY_KIND.find(([pattern]) => pattern.test(kind))?.[1] ?? BY_FAMILY[family] ?? null
}

/** Carpetas que no son efectos: no se ofrecen para una pieza. */
export const NOT_EFFECTS = ['Música', 'Audio original', 'Ambientes']

/**
 * Tras cada cambio: el sonido sigue a su pieza si ella se movió y se va si ella ya no está.
 * Un sonido movido a mano se queda donde se puso.
 */
export function tieSounds(before: Item[], after: Item[]): Item[] {
  if (!after.some((i) => i.sfxOf !== undefined)) return after
  const was = new Map(before.filter((i) => i.link !== undefined).map((i) => [i.link!, i]))
  const owners = new Map(after.filter((i) => i.link !== undefined).map((i) => [i.link!, i]))
  const old = new Map(before.map((i) => [i.id, i]))
  let changed = false
  const next = after.flatMap((item) => {
    if (item.sfxOf === undefined) return [item]
    const owner = owners.get(item.sfxOf)
    if (!owner) {
      changed = true
      return []
    }
    const previous = was.get(item.sfxOf)
    const moved = previous ? owner.at - previous.at : 0
    if (Math.abs(moved) < 0.0005 || old.get(item.id)?.at !== item.at) return [item]
    changed = true
    const at = Math.max(0, item.at + moved)
    const others = after.filter((i) => i.id !== item.id && AUDIO_LANES.includes(i.lane))
    const free = (lane: number) => !others.some((i) => i.lane === lane && i.at < at + length(item) - 0.001 && at < i.at + length(i) - 0.001)
    return [{ ...item, at, lane: free(item.lane) ? item.lane : (AUDIO_LANES.find(free) ?? item.lane) }]
  })
  return changed ? next : after
}
