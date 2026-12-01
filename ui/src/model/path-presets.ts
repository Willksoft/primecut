/**
 * Recorridos hechos con fotogramas clave: sirven para cualquier capa (video, foto, texto, forma o
 * pieza) y quedan como claves normales, que luego se retocan.
 */
import type { Bezier, Keyframe, SpatialPath } from './keyframes.ts'

export interface PathPreset {
  id: string
  name: string
  /** `length`: segundos de la capa. Los instantes se cuentan desde que empieza. */
  keys: (length: number) => Keyframe[]
}

const GLIDE: Bezier = [0.16, 1, 0.3, 1]
const OVER: Bezier = [0.34, 1.56, 0.64, 1]
const SNAP: Bezier = [0.87, 0, 0.13, 1]

const key = (at: number, change: Partial<Keyframe> = {}): Keyframe => ({ at: Math.round(at * 1000) / 1000, x: 0, y: 0, zoom: 1, rotate: 0, opacity: 1, ...change })
const curved = (curve: Bezier, path?: SpatialPath) => ({ curve, ...(path ? { path } : {}) })

/** Lo que tarda una entrada o una salida en una capa de esa duración. */
const quick = (length: number) => Math.min(0.8, length * 0.4)

const enter = (id: string, name: string, from: Partial<Keyframe>, curve: Bezier = GLIDE, path?: SpatialPath): PathPreset => ({
  id,
  name,
  keys: (length) => [key(0, { opacity: 0, ...from, ...curved(curve, path) }), key(quick(length))],
})
const leave = (id: string, name: string, to: Partial<Keyframe>): PathPreset => ({
  id,
  name,
  keys: (length) => [key(length - quick(length), curved(SNAP)), key(length, { opacity: 0, ...to })],
})

/** Muchas claves iguales de separadas en toda la capa. */
const along = (length: number, step: number, at: (i: number, last: boolean) => Partial<Keyframe>): Keyframe[] => {
  const count = Math.max(2, Math.min(120, Math.round(length / step)))
  return Array.from({ length: count + 1 }, (_, i) => key((length * i) / count, at(i, i === count)))
}

export const PATH_PRESETS: PathPreset[] = [
  enter('r-in-left', 'Entra desde la izquierda', { x: -0.7 }),
  enter('r-in-right', 'Entra desde la derecha', { x: 0.7 }),
  enter('r-in-down', 'Sube desde abajo', { y: 0.6 }),
  enter('r-in-up', 'Cae desde arriba', { y: -0.6 }),
  enter('r-in-arc', 'Llega en arco', { x: -0.6, y: 0.25 }, GLIDE, [0.1, -0.5, -0.35, -0.05]),
  enter('r-in-bounce', 'Se pasa y vuelve', { y: 0.45 }, OVER),
  enter('r-in-pop', 'Salta a su sitio', { zoom: 0.2 }, OVER),
  enter('r-in-spin', 'Entra girando', { zoom: 0.3, rotate: -180 }),
  enter('r-in-big', 'Aterriza desde grande', { zoom: 2.6 }),
  leave('r-out-up', 'Se va hacia arriba', { y: -0.6 }),
  leave('r-out-right', 'Se va a la derecha', { x: 0.7 }),
  leave('r-out-down', 'Cae al salir', { y: 0.7, rotate: 18 }),
  leave('r-out-shrink', 'Se encoge al salir', { zoom: 0.1 }),
  { id: 'r-drift', name: 'Se acerca despacio', keys: (length) => [key(0), key(length, { zoom: 1.12 })] },
  { id: 'r-across', name: 'Cruza de lado a lado', keys: (length) => [key(0, { x: -0.6 }), key(length, { x: 0.6 })] },
  { id: 'r-pulse', name: 'Late', keys: (length) => along(length, 0.4, (i) => ({ zoom: i % 2 ? 1.12 : 1 })) },
  { id: 'r-hop', name: 'Da saltos', keys: (length) => along(length, 0.3, (i, last) => ({ y: i % 2 && !last ? -0.08 : 0, ...curved(i % 2 ? [0.4, 0, 1, 1] : [0, 0, 0.6, 1]) })) },
  { id: 'r-shake', name: 'Tiembla', keys: (length) => along(length, 0.07, (i, last) => ({ x: last || !i ? 0 : (i % 2 ? 0.008 : -0.008), rotate: last || !i ? 0 : (i % 2 ? 1.2 : -1.2) })) },
  { id: 'r-swing', name: 'Se balancea', keys: (length) => along(length, 0.8, (i) => ({ rotate: i % 2 ? 8 : -8 })) },
  {
    id: 'r-orbit',
    name: 'Da vueltas en círculo',
    keys: (length) => {
      // Cuatro cuartos de circunferencia con sus tiradores.
      const [r, k] = [0.12, 0.5523]
      const [rx, ry] = [r * 0.5625, r]
      const stops: [number, number, SpatialPath][] = [
        [0, -ry, [rx * k, 0, 0, -ry * k]],
        [rx, 0, [0, ry * k, rx * k, 0]],
        [0, ry, [-rx * k, 0, 0, ry * k]],
        [-rx, 0, [0, -ry * k, -rx * k, 0]],
      ]
      return Array.from({ length: 5 }, (_, i) => {
        const [x, y, path] = stops[i % 4]
        return key((length * i) / 4, { x, y, ...(i < 4 ? { path, curve: [0.33, 0.33, 0.67, 0.67] as Bezier } : {}) })
      })
    },
  },
]
