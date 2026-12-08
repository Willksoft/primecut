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
  /** Antes de eso, otro de la biblioteca que sirve igual. */
  also?: [group: string, name: string]
}

/** Uno de los efectos propios; si no están en el equipo, el que había antes. */
const mine = (group: string, name: string, fallback: string, also?: [string, string]): SoundChoice => ({ group, name, fallback, also })
const ui = (name: string, fallback: string, also?: [string, string]) => mine('Botones e interfaz', name, fallback, also)
const old = (name: string): [string, string] => ['Premium naranja', name]
const green = (name: string): [string, string] => ['Premium verde', name]

/** Por tipo de pieza (la primera regla que encaja) o por su familia. */
const BY_KIND: [RegExp, SoundChoice][] = [
  [/glitch|scramble/, mine('Digital y glitch', 'Distortion glitch', 'glitch', green('Glitch distorsionado'))],
  [/^(type|typewriter|tx-type|cd-typing|nt-typing|sc-chat|sc-generate|mo-typeterminal|lg-input)$/, ui('Laptop typing', 'typing', old('Tecleo'))],
  [/^(ui-search|ui-ask)$/, ui('Typing', 'typing', old('Tecleo'))],
  [/^sc-payment$/, ui('Cash register', 'success', old('Destello'))],
  [/^(success|confetti|sparkles|mo-confettititle|mo-starburst|cal-countdown|ui-create|ui-pearl)$/, mine('Brillos', 'Sparkle', 'success', old('Destello'))],
  [/^(button|cta|buy|subscribe|follow|like|download|toggle|lg-button|lg-cta|lg-follow|lg-toggle|sc-cta|ui-button|ui-pill)$/, ui('Button 2', 'click', old('Botón 2'))],
  [/^ui-status$/, ui('UI animations', 'pop')],
  [/^ui-metric$/, ui('UI counter', 'click')],
  [/^ui-login$/, ui('UI opening', 'swish')],
  [/^ui-music$/, ui('Select', 'click')],
  [/^(ui-nav|ui-controls)$/, ui('Bubble pop up', 'pop')],
  [/^cl-/, ui('Button 1', 'click', old('Botón 1'))],
  [/^ct-/, mine('Transiciones', 'Deep whoosh', 'whoosh', old('Whoosh profundo'))],
  [/^mf-/, mine('Texturas', 'Ripple textures', 'swish', green('Textura de ondas'))],
  // Las intros de logo: brillo con el confeti y los puntos, whoosh profundo con lo que barre o cruza; las demás, uno corto (por familia).
  [/^li-(confeti|geometrico|particulas)$/, mine('Brillos', 'Sparkle', 'success', old('Destello'))],
  [/^li-(circulos|pildoras|rebanadas|pincelada|liquido)$/, mine('Transiciones', 'Deep whoosh', 'whoosh', old('Whoosh profundo'))],
]
const BY_FAMILY: Record<string, SoundChoice> = {
  Notificaciones: ui('Notification', 'notify', old('Botón 3')),
  Mensajes: ui('Bubble pop up', 'pop', old('Botón 1')),
  Llamadas: ui('Notification', 'notify'),
  Productos: ui('Select', 'pop', old('Botón 3')),
  Cristal: ui('Digital click', 'click'),
  Datos: ui('UI counter', 'click'),
  'Rótulos': mine('Transiciones', 'Quick whoosh', 'swish'),
  Textos: mine('Transiciones', 'Short whoosh', 'swish', old('Whoosh profundo')),
  'Efectos de texto': mine('Transiciones', 'Short whoosh', 'swish', old('Whoosh profundo')),
  'Intros de logo': mine('Transiciones', 'Quick whoosh', 'swish', old('Whoosh profundo')),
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
