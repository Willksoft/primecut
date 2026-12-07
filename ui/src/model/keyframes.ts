/**
 * Fotogramas clave: posición, tamaño, giro y opacidad marcados en instantes del
 * original. Así siguen en su sitio al recortar, dividir o cambiar la velocidad.
 */

export interface Keyframe {
  /** Segundos del original (en fotos y textos, desde su principio). */
  at: number
  /** Desplazamiento respecto al centro, en fracciones del cuadro. */
  x: number
  y: number
  /** 1 = ajustado al cuadro. */
  zoom: number
  /** Grados, en el sentido del reloj. */
  rotate: number
  opacity: number
  /** Curva propia desde esta clave hasta la siguiente: los dos tiradores [x1, y1, x2, y2]. */
  curve?: Bezier
  /** Por dónde va hasta la siguiente si no es en línea recta (ver paths.ts). */
  path?: SpatialPath
}

export type SpatialPath = [outX: number, outY: number, inX: number, inY: number]

export type Bezier = [x1: number, y1: number, x2: number, y2: number]

export type Pose = Omit<Keyframe, 'at' | 'curve' | 'path'>
export type KeyEase = 'smooth' | 'linear' | 'brake' | 'speed' | 'back' | 'elastic' | 'bounce' | 'hold'

export const KEY_EASES: [id: KeyEase, name: string][] = [
  ['smooth', 'Suave'], ['linear', 'Constante'], ['brake', 'Frena al llegar'], ['speed', 'Arranca despacio'], ['back', 'Se pasa y vuelve'], ['elastic', 'Muelle'], ['bounce', 'Rebota'], ['hold', 'Mantener'],
]

function bounce(p: number): number {
  const k = 7.5625
  if (p < 1 / 2.75) return k * p * p
  if (p < 2 / 2.75) return k * (p -= 1.5 / 2.75) * p + 0.75
  if (p < 2.5 / 2.75) return k * (p -= 2.25 / 2.75) * p + 0.9375
  return k * (p -= 2.625 / 2.75) * p + 0.984375
}

/** Todas empiezan en 0 y acaban en 1; por el camino cada una reparte a su manera. */
const CURVES: Record<KeyEase, (p: number) => number> = {
  smooth: (p) => p * p * (3 - 2 * p),
  linear: (p) => p,
  brake: (p) => 1 - (1 - p) ** 3,
  speed: (p) => p ** 3,
  back: (p) => 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2,
  elastic: (p) => (p <= 0 ? 0 : p >= 1 ? 1 : 2 ** (-9 * p) * Math.sin((p * 9 - 0.75) * ((2 * Math.PI) / 3)) + 1),
  bounce,
  // Como la clave «mantener» de After Effects: se queda quieta y salta al llegar a la siguiente (animación a saltos).
  hold: (p) => (p >= 1 ? 1 : 0),
}

/** Curva de dos tiradores (como en CSS): se busca el punto cuya x es `p` y se devuelve su altura. */
export function bezierAt([x1, y1, x2, y2]: Bezier, p: number): number {
  if (p <= 0) return 0
  if (p >= 1) return 1
  const at = (a: number, b: number, t: number) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3
  let [low, high] = [0, 1]
  for (let i = 0; i < 24; i++) {
    const middle = (low + high) / 2
    if (at(x1, x2, middle) < p) low = middle
    else high = middle
  }
  return at(y1, y2, (low + high) / 2)
}

/** Cuánto se ha avanzado (0 a 1) según la curva elegida. */
export const easeBy = (ease: KeyEase, p: number): number => (CURVES[ease] ?? CURVES.smooth)(Math.max(0, Math.min(1, p)))

export const STILL: Pose = { x: 0, y: 0, zoom: 1, rotate: 0, opacity: 1 }

/** Dos claves a menos de esto son la misma (menos de un cuadro). */
export const SAME = 0.02

const round = (v: number) => Math.round(v * 1e4) / 1e4

/** Cómo está en ese instante: antes de la primera y después de la última se queda quieto. */
export function poseAt(keys: Keyframe[], at: number, ease: KeyEase = 'smooth'): Pose {
  if (!keys.length) return STILL
  const next = keys.findIndex((k) => k.at > at)
  if (next === 0) return poseOf(keys[0])
  if (next < 0) return poseOf(keys[keys.length - 1])
  const a = keys[next - 1]
  const b = keys[next]
  const raw = (at - a.at) / Math.max(1e-6, b.at - a.at)
  const clamped = Math.max(0, Math.min(1, raw))
  const p = a.curve ? bezierAt(a.curve, clamped) : (CURVES[ease] ?? CURVES.smooth)(clamped)
  const mix = (from: number, to: number) => from + (to - from) * p
  /** Por la trayectoria curva: una curva de Bézier entre las dos posiciones. */
  const bend = (from: number, out: number, into: number, to: number) => {
    const u = 1 - p
    return u * u * u * from + 3 * u * u * p * (from + out) + 3 * u * p * p * (to + into) + p * p * p * to
  }
  const [x, y] = a.path ? [bend(a.x, a.path[0], a.path[2], b.x), bend(a.y, a.path[1], a.path[3], b.y)] : [mix(a.x, b.x), mix(a.y, b.y)]
  return { x, y, zoom: mix(a.zoom, b.zoom), rotate: mix(a.rotate, b.rotate), opacity: mix(a.opacity, b.opacity) }
}

export const poseOf = ({ at: _, curve: __, path: ___, ...pose }: Keyframe): Pose => pose

export const keyNear = (keys: Keyframe[] | undefined, at: number): number => (keys ?? []).findIndex((k) => Math.abs(k.at - at) < SAME)

/** Pone o cambia la clave de ese instante, partiendo de cómo está ahí. */
export function setKey(keys: Keyframe[], at: number, change: Partial<Pose>, start: Pose = STILL, ease: KeyEase = 'smooth'): Keyframe[] {
  const found = keyNear(keys, at)
  const base = found >= 0 ? poseOf(keys[found]) : keys.length ? poseAt(keys, at, ease) : start
  const curve = found >= 0 ? keys[found].curve : undefined
  const path = found >= 0 ? keys[found].path : undefined
  const key: Keyframe = { at: round(found >= 0 ? keys[found].at : at), ...base, ...change, ...(curve ? { curve } : {}), ...(path ? { path } : {}) }
  for (const name of ['x', 'y', 'zoom', 'rotate', 'opacity'] as const) key[name] = round(key[name])
  const others = found >= 0 ? keys.filter((_, i) => i !== found) : keys
  return [...others, key].sort((a, b) => a.at - b.at)
}

export const removeKey = (keys: Keyframe[], at: number): Keyframe[] => keys.filter((k) => Math.abs(k.at - at) >= SAME)

const isBezier = (value: unknown): value is Bezier => Array.isArray(value) && value.length === 4 && value.every((v) => Number.isFinite(v))
const poseKey = ({ curve: _, ...key }: Keyframe): Keyframe => key
const noPath = ({ path: _, ...key }: Keyframe): Keyframe => key

/** Lo que llegue de un proyecto guardado, ordenado y sin nada raro. */
export const tidyKeys = (keys: unknown): Keyframe[] =>
  (Array.isArray(keys) ? keys : [])
    .filter((k): k is Keyframe => ['at', 'x', 'y', 'zoom', 'rotate', 'opacity'].every((n) => Number.isFinite((k as Record<string, unknown>)?.[n])))
    // Una curva mal escrita se quita; la clave se queda.
    .map((k) => (k.curve === undefined || isBezier(k.curve) ? k : poseKey(k)))
    .map((k) => (k.path === undefined || isBezier(k.path) ? k : noPath(k)))
    .sort((a, b) => a.at - b.at)

/**
 * Quita las claves que casi no aportan (para recorridos medidos cuadro a cuadro):
 * se conserva una si saltársela movería algo más de `tolerance`.
 */
export function simplify(keys: Keyframe[], tolerance = 0.004): Keyframe[] {
  if (keys.length < 3) return keys
  const off = (k: Keyframe, a: Keyframe, b: Keyframe) => {
    const p = (k.at - a.at) / Math.max(1e-6, b.at - a.at)
    const mix = (name: 'x' | 'y' | 'zoom' | 'rotate' | 'opacity') => a[name] + (b[name] - a[name]) * p
    // La opacidad también cuenta: una clave que solo cambia la opacidad no se pierde.
    return Math.max(Math.abs(k.x - mix('x')), Math.abs(k.y - mix('y')), Math.abs(k.zoom - mix('zoom')), Math.abs(k.rotate - mix('rotate')) / 90, Math.abs(k.opacity - mix('opacity')))
  }
  const keep = new Set([0, keys.length - 1])
  const split = (from: number, to: number) => {
    let worst = -1
    let most = tolerance
    for (let i = from + 1; i < to; i++) {
      const error = off(keys[i], keys[from], keys[to])
      if (error > most) [worst, most] = [i, error]
    }
    if (worst < 0) return
    keep.add(worst)
    split(from, worst)
    split(worst, to)
  }
  split(0, keys.length - 1)
  return keys.filter((_, i) => keep.has(i))
}
