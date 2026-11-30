/**
 * Miles de animaciones: cualquier efecto con uno o dos añadidos que toquen otra cosa
 * (desenfoque, giro, tamaño…). Se arman al pedirlas, no todas de golpe.
 */
import type { State } from './anim.ts'

type Key = keyof State

interface Extra {
  id: string
  name: string
  touches: Key
  at: (p: number) => Partial<State>
}

const TURN = Math.PI * 2
const ease = (p: number) => 1 - (1 - p) ** 3
const back = (p: number) => 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2
const left = (p: number) => 1 - ease(p)

const extra = (id: string, name: string, touches: Key, at: Extra['at']): Extra => ({ id, name, touches, at })

export const EXTRAS: Extra[] = [
  extra('blur', 'desenfoque', 'blur', (p) => ({ blur: (1 - p) * 0.7 })),
  extra('spin', 'una vuelta', 'rotate', (p) => ({ rotate: -TURN * left(p) })),
  extra('tilt', 'inclinación', 'rotate', (p) => ({ rotate: 0.55 * (1 - back(p)) })),
  extra('grow', 'crecimiento', 'scale', (p) => ({ scale: 0.15 + 0.85 * ease(p) })),
  extra('shrink', 'encogimiento', 'scale', (p) => ({ scale: 2.4 - 1.4 * ease(p) })),
  extra('skew', 'derrape', 'skew', (p) => ({ skew: 0.85 * left(p) })),
  extra('wide', 'estirón a lo ancho', 'stretch', (p) => ({ stretch: 1 + 1.4 * left(p) })),
  extra('tall', 'estirón a lo alto', 'tall', (p) => ({ tall: 1 + 1.7 * left(p) })),
  extra('blink', 'parpadeo', 'alpha', (p) => ({ alpha: p >= 1 ? 1 : Math.floor(p * 12) % 2 ? 1 : 0.2 })),
  extra('lift', 'subida', 'y', (p) => ({ y: 1.8 * left(p) })),
  extra('slide', 'deslizamiento', 'x', (p) => ({ x: -2.6 * left(p) })),
  extra('code', 'descifrado', 'scramble', (p): Partial<State> => (p >= 1 ? {} : { scramble: true })),
]

const PAIRS: [string, string][] = [
  ['blur', 'spin'], ['blur', 'grow'], ['blur', 'shrink'], ['spin', 'grow'], ['tilt', 'grow'], ['skew', 'blur'], ['wide', 'blur'], ['tall', 'blur'],
  ['blink', 'grow'], ['lift', 'tilt'], ['slide', 'skew'], ['code', 'shrink'], ['spin', 'shrink'], ['tilt', 'blur'], ['code', 'lift'], ['wide', 'tilt'],
]

const byId = new Map(EXTRAS.map((e) => [e.id, e]))
/** Los añadidos sueltos y las parejas, cada uno como lista. */
export const ADDITIONS: Extra[][] = [...EXTRAS.map((e) => [e]), ...PAIRS.map(([a, b]) => [byId.get(a)!, byId.get(b)!])]

export const additionOf = (ids: string): Extra[] | null => {
  const list = ids.split('.').map((id) => byId.get(id))
  return list.every(Boolean) ? (list as Extra[]) : null
}

/** Lo que mueve de verdad un efecto: un añadido sobre lo mismo no se notaría. */
export function touched(at: (p: number, n: number) => Partial<State>): Set<Key> {
  const keys = new Set<Key>()
  const rest: Partial<Record<Key, number>> = { alpha: 1, scale: 1, stretch: 1, tall: 1 }
  for (const p of [0, 0.15, 0.35, 0.55, 0.75, 0.92])
    for (const n of [1, 5])
      for (const [key, value] of Object.entries(at(p, n)) as [Key, number | boolean][])
        if (typeof value === 'boolean' ? value : Math.abs(value - (rest[key] ?? 0)) > 1e-6) keys.add(key)
  return keys
}

export const mixed = (at: (p: number, n: number) => Partial<State>, extras: Extra[]) => (p: number, n: number): Partial<State> =>
  Object.assign({}, at(p, n), ...extras.map((e) => e.at(p)))
