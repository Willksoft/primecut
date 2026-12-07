/**
 * Más de mil transiciones: cada movimiento con cada acabado. Salen con los mismos números
 * que las demás, así que el visor y la exportación las hacen iguales.
 */
import type { Params } from './animfx.ts'
import type { Own } from './ktrans-more.ts'

type Sides = { a: Params; b: Params }
/** `k` es el avance con su ritmo (0 a 1) y `p` el tiempo tal cual. */
type Move = [family: string, id: string, name: string, at: (k: number, p: number) => Sides]

const hump = (p: number) => Math.sin(p * Math.PI)
const smooth = (p: number) => p * p * (3 - 2 * p)
const expo = (p: number) => (p <= 0 ? 0 : p >= 1 ? 1 : p < 0.5 ? 2 ** (20 * p - 10) / 2 : (2 - 2 ** (-20 * p + 10)) / 2)
/** El que entra empieza a verse a mitad de camino. */
const cross = (p: number) => Math.max(0, Math.min(1, (p - 0.3) / 0.4))

const WAYS: [id: string, x: number, y: number, name: string][] = [
  ['l', -1, 0, '←'], ['r', 1, 0, '→'], ['u', 0, -1, '↑'], ['d', 0, 1, '↓'],
  ['ul', -1, -1, '↖'], ['ur', 1, -1, '↗'], ['dl', -1, 1, '↙'], ['dr', 1, 1, '↘'],
]

/** El punto sobre el que se amplía, solo mientras hace falta. */
const pivot = (cx: number, cy: number, on: boolean): Params => (on ? { cx, cy } : {})
const PIVOTS: [id: string, x: number, y: number, name: string][] = [
  ['c', 0.5, 0.5, 'al centro'], ['tl', 0.2, 0.2, 'arriba izquierda'], ['tr', 0.8, 0.2, 'arriba derecha'], ['bl', 0.2, 0.8, 'abajo izquierda'], ['br', 0.8, 0.8, 'abajo derecha'],
]
/** [lo que acaba midiendo el que sale, lo que medía al empezar el que entra]. */
const ZOOMS: [id: string, out: number, into: number, name: string][] = [
  ['in', 1.9, 0.55, 'Entrar'], ['out', 0.55, 1.8, 'Salir'], ['deep', 3.6, 0.25, 'Atravesar'], ['far', 0.2, 3, 'Caer al fondo'], ['near', 1.3, 1.35, 'Acercar suave'], ['both', 2.4, 2.4, 'Golpe'],
]
const TURNS: [id: string, angle: number, name: string][] = [
  ['q', 0.55, 'un poco'], ['h', 1.6, 'un cuarto'], ['m', Math.PI, 'media vuelta'], ['f', Math.PI * 2, 'una vuelta'],
]

const MOVES: Move[] = [
  ...WAYS.map(([id, x, y, name]): Move => ['Empujar', `push${id}`, `Empujar ${name}`, (k) => ({ a: { dx: x * k, dy: y * k, edge: 1 }, b: { dx: x * (k - 1), dy: y * (k - 1), edge: 1 } })]),
  ...WAYS.map(([id, x, y, name]): Move => ['Encima', `over${id}`, `Entrar encima ${name}`, (k) => ({ a: { dx: x * k * 0.22, dy: y * k * 0.22, dark: 0.5 * k }, b: { dx: x * (k - 1), dy: y * (k - 1), edge: 1 } })]),
  ...ZOOMS.flatMap(([id, out, into, name]) =>
    PIVOTS.map(([at, cx, cy, where]): Move => [
      'Zoom',
      `z${id}${at}`,
      `${name} ${where}`,
      (k, p) => ({
        a: { zoom: 1 + (out - 1) * k, ...(out < 1 ? { edge: 1 } : {}), ...pivot(cx, cy, k > 0) },
        b: { zoom: into + (1 - into) * k, alpha: cross(p), ...(into < 1 ? { edge: 1 } : {}), ...pivot(1 - cx, 1 - cy, k < 1) },
      }),
    ]),
  ),
  ...TURNS.flatMap(([id, angle, name]) =>
    [
      [1, 'de', 'a la derecha'],
      [-1, 'iz', 'a la izquierda'],
    ].flatMap(([side, way, label]) =>
      [
        ['g', 1.7, 'creciendo'],
        ['c', 0.35, 'encogiendo'],
      ].map(([z, zoom, how]): Move => [
        'Giro',
        `t${id}${way}${z}`,
        `Girar ${name} ${label} ${how}`,
        (k, p) => ({
          a: { angle: angle * (side as number) * k, zoom: 1 + ((zoom as number) - 1) * k, edge: 1 },
          b: { angle: -angle * (side as number) * (1 - k), zoom: (zoom as number) + (1 - (zoom as number)) * k, alpha: cross(p), edge: 1 },
        }),
      ]),
    ),
  ),
  ...WAYS.flatMap(([id, x, y, name]) =>
    [
      ['o', -0.25, 'alejándose'],
      ['i', 0.5, 'acercándose'],
    ].map(([z, amount, how]): Move => [
      'Empujar con zoom',
      `pz${z}${id}`,
      `Empujar ${name} ${how}`,
      (k, p) => {
        const zoom = 1 + (amount as number) * hump(p)
        return { a: { dx: x * k, dy: y * k, zoom, edge: 1 }, b: { dx: x * (k - 1), dy: y * (k - 1), zoom, edge: 1 } }
      },
    ]),
  ),
  ...WAYS.flatMap(([id, x, y, name]) =>
    [
      ['d', 1, 'girando ↻'],
      ['i', -1, 'girando ↺'],
    ].map(([w, side, how]): Move => [
      'Empujar girando',
      `pt${w}${id}`,
      `Empujar ${name} ${how}`,
      (k) => ({ a: { dx: x * k, dy: y * k, angle: 0.8 * (side as number) * k, edge: 1 }, b: { dx: x * (k - 1), dy: y * (k - 1), angle: 0.8 * (side as number) * (k - 1), edge: 1 } }),
    ]),
  ),
  ...WAYS.map(([id, x, y, name]): Move => [
    'Estirar',
    `st${id}`,
    `Estirón ${name}`,
    (k, p) => ({
      a: { dx: x * k * 0.7, dy: y * k * 0.7, sx: 1 + Math.abs(x) * 2.2 * k, sy: 1 + Math.abs(y) * 2.2 * k, edge: 1 },
      b: { dx: x * (k - 1) * 0.7, dy: y * (k - 1) * 0.7, sx: 1 + Math.abs(x) * 2.2 * (1 - k), sy: 1 + Math.abs(y) * 2.2 * (1 - k), alpha: cross(p), edge: 1 },
    }),
  ]),
]

/** Lo que además les pasa a los dos mientras cambian; vale 0 al empezar y al acabar. */
/** Los acabados, para elegirlos en los ajustes de la transición puesta. */
export const accentsOf = (): [id: string, name: string][] => ACCENTS.map(([id, name]) => [id, name])

const ACCENTS: [id: string, name: string, rhythm: (p: number) => number, extra: (h: number, p: number) => Params][] = [
  ['limpio', 'limpio', smooth, () => ({})],
  ['seco', 'golpe seco', expo, () => ({})],
  ['borroso', 'muy borroso', expo, (h) => ({ blur: 0.07 * h })],
  ['colores', 'colores separados', smooth, (h) => ({ split: 0.06 * h })],
  ['destello', 'destello', expo, (h) => ({ flash: 0.85 * h * h })],
  ['negro', 'por negro', smooth, (h) => ({ dark: 0.85 * h })],
  ['glitch', 'glitch', smooth, (h, p) => ({ slice: 0.22 * h, bands: 16, seed: Math.floor(p * 16 + 1e-4), split: 0.025 * h })],
  ['ondas', 'con ondas', smooth, (h, p) => ({ wave: 0.07 * h, waves: 5, phase: p * 14 })],
  ['pixel', 'en bloques', expo, (h) => ({ pixel: 0.07 * h })],
  ['calido', 'con luz cálida', smooth, (h) => ({ leak: h, flash: 0.2 * h, leakX: 0.5, leakY: 0.45, leakR: 1, leakG: 0.62, leakB: 0.2 })],
  ['cine', 'de película', smooth, (h, p) => ({ grain: 0.65 * h, saturation: 1 - 0.7 * h, contrast: 1 + 0.35 * h, time: p })],
]

/** Los acabados, para el desplegable de la transición puesta. */
export const MIL_ACCENTS: [string, string][] = ACCENTS.map(([id, name]) => [id, name])

export interface MilFamily {
  name: string
  variants: { moveId: string; name: string }[]
}

/** Cada movimiento base con sus direcciones y tamaños: una ficha por familia. */
export const MIL_FAMILIES: MilFamily[] = (() => {
  const by = new Map<string, MilFamily>()
  for (const [family, moveId, moveName] of MOVES) {
    const short = moveName.startsWith(`${family} `) ? moveName.slice(family.length + 1) : moveName
    const found = by.get(family)
    if (found) found.variants.push({ moveId, name: short })
    else by.set(family, { name: family, variants: [{ moveId, name: short }] })
  }
  return [...by.values()]
})()

/** `k-m-empujar-r-limpio` → el movimiento y el acabado. */
export function milParts(id: string): { moveId: string; accent: string } | null {
  const clean = id.split('~')[0]
  if (!clean.startsWith('k-m-')) return null
  const rest = clean.slice(4)
  const cut = rest.lastIndexOf('-')
  return cut < 0 ? null : { moveId: rest.slice(0, cut), accent: rest.slice(cut + 1) }
}

/** El identificador de un movimiento con un acabado. */
export const milId = (moveId: string, accent: string) => `k-m-${moveId}-${accent}`

export const THOUSAND: Own[] = MOVES.flatMap(([family, moveId, moveName, at]) =>
  ACCENTS.map(([accent, accentName, rhythm, extra]): Own => ({
    group: `Mil · ${family}`,
    id: `k-m-${moveId}-${accent}`,
    name: `${moveName} · ${accentName}`,
    at: (p) => {
      const sides = at(p <= 0 ? 0 : p >= 1 ? 1 : rhythm(p), p)
      const more = p > 0 && p < 1 ? extra(hump(p), p) : {}
      return { a: { ...sides.a, ...more }, b: { ...sides.b, ...more } }
    },
  })),
)
