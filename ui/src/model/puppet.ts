/**
 * Animación de marioneta: puntos clavados sobre una capa que, al moverlos, deforman la imagen a su alrededor (mínimos
 * cuadrados móviles, en su variante rígida: lo que rodea a un punto se mueve y gira con él sin estirarse). Un punto
 * que no se mueve sirve de ancla.
 */

/** [segundos del original, x, y]. */
export type PinKey = [number, number, number]

export interface Pin {
  /** Dónde se clavó, en fracción de la capa (0 a 1). */
  x: number
  y: number
  /** Por dónde pasa. Sin claves, se queda donde se clavó. */
  keys?: PinKey[]
}

export interface Puppet {
  pins: Pin[]
}

export type Point = [number, number]

export const MOST_PINS = 24

const clamp = (v: number) => Math.round(Math.max(-0.5, Math.min(1.5, v)) * 10000) / 10000

/** Lo que llega de fuera (un archivo, un agente), dejado en orden; undefined si no queda ningún punto. */
export function tidyPuppet(value: unknown): Puppet | undefined {
  const list = (value as { pins?: unknown } | undefined)?.pins
  if (!Array.isArray(list)) return undefined
  const pins = list.slice(0, MOST_PINS).flatMap((raw): Pin[] => {
    const pin = raw as { x?: unknown; y?: unknown; keys?: unknown }
    if (!Number.isFinite(pin.x) || !Number.isFinite(pin.y)) return []
    const keys = (Array.isArray(pin.keys) ? pin.keys : [])
      .filter((k): k is PinKey => Array.isArray(k) && k.length === 3 && k.every((n) => Number.isFinite(n)))
      .map(([t, x, y]): PinKey => [Math.max(0, t), clamp(x), clamp(y)])
      .sort((a, b) => a[0] - b[0])
    return [{ x: clamp(pin.x as number), y: clamp(pin.y as number), ...(keys.length ? { keys } : {}) }]
  })
  return pins.length ? { pins } : undefined
}

/** Dónde está un punto en el segundo `t`: entre dos claves va con arranque y frenada suaves. */
export function pinAt(pin: Pin, t: number): Point {
  const keys = pin.keys
  if (!keys?.length) return [pin.x, pin.y]
  const next = keys.findIndex((k) => k[0] > t)
  if (next === 0) return [keys[0][1], keys[0][2]]
  if (next < 0) return [keys.at(-1)![1], keys.at(-1)![2]]
  const [t0, x0, y0] = keys[next - 1]
  const [t1, x1, y1] = keys[next]
  const p = (t - t0) / Math.max(1e-6, t1 - t0)
  const eased = p * p * (3 - 2 * p)
  return [x0 + (x1 - x0) * eased, y0 + (y1 - y0) * eased]
}

/**
 * Lleva un punto a `to` en el segundo `t`. La primera vez que se mueve más allá del principio del clip (`start`), se
 * apunta también dónde estaba al empezar: así hay un recorrido y no un salto.
 */
export function movePin(pin: Pin, t: number, to: Point, start: number): Pin {
  const keys: PinKey[] = pin.keys ? [...pin.keys] : t > start + 0.04 ? [[start, pin.x, pin.y]] : []
  const key: PinKey = [Math.round(t * 1000) / 1000, clamp(to[0]), clamp(to[1])]
  const same = keys.findIndex((k) => Math.abs(k[0] - t) < 1 / 60)
  if (same >= 0) keys[same] = [keys[same][0], key[1], key[2]]
  else keys.push(key)
  return { ...pin, keys: keys.sort((a, b) => a[0] - b[0]) }
}

/** Dónde acaba el punto `v` cuando los puntos clavados en `rest` están en `now`. Todo en las mismas unidades. */
export function warp(rest: readonly Point[], now: readonly Point[], [vx, vy]: Point): Point {
  const n = rest.length
  if (!n) return [vx, vy]
  if (n === 1) return [vx + now[0][0] - rest[0][0], vy + now[0][1] - rest[0][1]]
  let total = 0
  let px = 0
  let py = 0
  let qx = 0
  let qy = 0
  const weights = new Array<number>(n)
  for (let i = 0; i < n; i++) {
    const d = (rest[i][0] - vx) ** 2 + (rest[i][1] - vy) ** 2
    if (d < 1e-8) return [now[i][0], now[i][1]]
    const w = (weights[i] = 1 / d)
    total += w
    px += w * rest[i][0]
    py += w * rest[i][1]
    qx += w * now[i][0]
    qy += w * now[i][1]
  }
  px /= total
  py /= total
  qx /= total
  qy /= total
  // El giro que mejor lleva unos puntos a los otros, visto desde `v`.
  let cos = 0
  let sin = 0
  for (let i = 0; i < n; i++) {
    const ax = rest[i][0] - px
    const ay = rest[i][1] - py
    const bx = now[i][0] - qx
    const by = now[i][1] - qy
    cos += weights[i] * (bx * ax + by * ay)
    sin += weights[i] * (by * ax - bx * ay)
  }
  const size = Math.hypot(cos, sin)
  const dx = vx - px
  const dy = vy - py
  if (size < 1e-9) return [dx + qx, dy + qy]
  return [(cos * dx - sin * dy) / size + qx, (sin * dx + cos * dy) / size + qy]
}
