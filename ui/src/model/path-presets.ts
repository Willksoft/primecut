/**
 * Recorridos hechos con fotogramas clave: sirven para cualquier capa (video, foto, texto, forma o
 * pieza) y quedan como claves normales, que luego se retocan.
 */
import type { Bezier, Keyframe, Pose, SpatialPath } from './keyframes.ts'

/**
 * Las claves de un recorrido sobre cómo estaba puesta la capa: se mueven desde su sitio, con su tamaño y su giro.
 * Sin esto, una capa achicada y llevada a una esquina volvía al centro y a pantalla completa al animarla.
 */
export const onPose = (keys: Keyframe[], base: Pose): Keyframe[] =>
  keys.map((k) => ({ ...k, x: base.x + k.x, y: base.y + k.y, zoom: base.zoom * k.zoom, rotate: base.rotate + k.rotate, opacity: base.opacity * k.opacity }))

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
  // Entradas y salidas que dicen lo que hacen.
  enter('r-in-swirl', 'Entra girando y creciendo', { x: -0.5, zoom: 0.4, rotate: -120 }, OVER),
  enter('r-in-drop-left', 'Cae desde arriba a la izquierda', { x: -0.45, y: -0.4 }, OVER),
  enter('r-in-flip', 'Entra volteándose', { rotate: -180, zoom: 0.6 }, GLIDE),
  enter('r-in-tilt-left', 'Entra inclinado desde la izquierda', { x: -0.6, rotate: -12 }),
  enter('r-in-tilt-right', 'Entra inclinado desde la derecha', { x: 0.6, rotate: 12 }),
  enter('r-in-zoom-down', 'Aterriza encogiendo', { y: -0.35, zoom: 1.8 }, SNAP),
  enter('r-in-fade', 'Aparece en su sitio', {}, GLIDE),
  enter('r-in-pop-left', 'Salta desde la izquierda', { x: -0.5, zoom: 0.7 }, OVER),
  leave('r-out-left', 'Se va a la izquierda', { x: -0.7 }),
  leave('r-out-zoom-in', 'Se acerca y desaparece', { zoom: 1.8 }),
  leave('r-out-spin', 'Se va girando', { rotate: 120, zoom: 0.5 }),
  leave('r-out-fade-up', 'Se desvanece subiendo', { y: -0.35 }),
  leave('r-out-fall', 'Cae y se va', { y: 0.7, rotate: 24 }),
  // Recorridos que se repiten mientras dura la capa.
  { id: 'r-float', name: 'Flota subiendo y bajando', keys: (length) => along(length, 0.5, (i) => ({ y: i % 2 ? -0.03 : 0.03 })) },
  { id: 'r-sway', name: 'Se mece de lado', keys: (length) => along(length, 0.7, (i) => ({ x: i % 2 ? 0.05 : -0.05 })) },
  { id: 'r-breathe', name: 'Respira', keys: (length) => along(length, 0.8, (i) => ({ zoom: i % 2 ? 1.06 : 1 })) },
  { id: 'r-approach', name: 'Se acerca más', keys: (length) => [key(0, { zoom: 1 }), key(length, { zoom: 1.22 })] },
  { id: 'r-recede', name: 'Se aleja despacio', keys: (length) => [key(0, { zoom: 1.22 }), key(length, { zoom: 1 })] },
  { id: 'r-turn-slow', name: 'Gira despacio', keys: (length) => [key(0, { rotate: 0 }), key(length, { rotate: 30 })] },
  { id: 'r-tilt', name: 'Se inclina de un lado al otro', keys: (length) => along(length, 1, (i) => ({ rotate: i % 2 ? 6 : -6 })) },
  { id: 'r-wobble', name: 'Ondea', keys: (length) => along(length, 0.35, (i) => ({ x: i % 2 ? 0.02 : -0.02, rotate: i % 2 ? 2 : -2 })) },
  { id: 'r-shake-soft', name: 'Tiembla suave', keys: (length) => along(length, 0.09, (i, last) => ({ x: last || !i ? 0 : i % 2 ? 0.006 : -0.006, y: last || !i ? 0 : i % 2 ? -0.004 : 0.004 })) },
  { id: 'r-heartbeat', name: 'Late como un corazón', keys: (length) => along(length, 0.3, (i) => ({ zoom: [1, 1.08, 1, 1.04][i % 4] })) },
  { id: 'r-bounce-soft', name: 'Rebota bajito', keys: (length) => along(length, 0.4, (i, last) => ({ y: i % 2 && !last ? -0.04 : 0 })) },
  { id: 'r-hop-wide', name: 'Salta a lo ancho', keys: (length) => along(length, 0.55, (i, last) => ({ x: last || !i ? 0 : i % 2 ? 0.16 : -0.16, y: i % 2 && !last ? -0.05 : 0 })) },
  { id: 'r-cross-diag', name: 'Cruza en diagonal', keys: (length) => [key(0, { x: -0.45, y: 0.3 }), key(length, { x: 0.45, y: -0.3 })] },
  { id: 'r-rise', name: 'Sube despacio', keys: (length) => [key(0, { y: 0.3 }), key(length, { y: -0.3 })] },
  { id: 'r-descend', name: 'Baja despacio', keys: (length) => [key(0, { y: -0.3 }), key(length, { y: 0.3 })] },
  { id: 'r-figure8', name: 'Dibuja un ocho', keys: (length) => Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return key((length * i) / 8, { x: 0.12 * Math.sin(a), y: 0.07 * Math.sin(2 * a) }) }) },
  { id: 'r-orbit-wide', name: 'Da una vuelta ancha', keys: (length) => Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return key((length * i) / 8, { x: 0.18 * Math.cos(a), y: 0.12 * Math.sin(a) }) }) },
  { id: 'r-spiral-in', name: 'Se acerca girando', keys: (length) => Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI * 2; const k = i / 8; return key((length * i) / 8, { x: 0.2 * (1 - k) * Math.cos(a), y: 0.15 * (1 - k) * Math.sin(a), zoom: 0.4 + 0.6 * k }) }) },
  { id: 'r-spiral-out', name: 'Se aleja girando', keys: (length) => Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI * 2; const k = i / 8; return key((length * i) / 8, { x: 0.2 * k * Math.cos(a), y: 0.15 * k * Math.sin(a), zoom: 1 - 0.6 * k }) }) },
  { id: 'r-pulse-x', name: 'Crece y encoge de lado', keys: (length) => along(length, 0.5, (i) => ({ zoom: 1, x: i % 2 ? 0.03 : -0.03 })) },
  { id: 'r-pulse-y', name: 'Crece y encoge de alto', keys: (length) => along(length, 0.5, (i) => ({ zoom: 1, y: i % 2 ? 0.03 : -0.03 })) },
  { id: 'r-swing-wide', name: 'Se balancea de un lado al otro', keys: (length) => along(length, 0.9, (i) => ({ rotate: i % 2 ? 10 : -10, x: i % 2 ? 0.03 : -0.03 })) },
  { id: 'r-jitter', name: 'Vibra', keys: (length) => along(length, 0.06, (i, last) => ({ x: last || !i ? 0 : i % 2 ? 0.008 : -0.008, y: last || !i ? 0 : i % 3 ? 0.005 : -0.005 })) },
  { id: 'r-roll', name: 'Rueda', keys: (length) => [key(0, { rotate: 0 }), key(length, { rotate: 360 })] },
  { id: 'r-tumble', name: 'Da volteretas', keys: (length) => along(length, 0.8, (i) => ({ rotate: i % 2 ? 180 : 0, y: i % 2 ? -0.05 : 0 })) },
]
