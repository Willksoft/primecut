/**
 * Trayectorias curvas entre dos claves, como en After Effects: cada tramo puede llevar dos
 * tiradores que dicen por dónde sale de una clave y por dónde llega a la siguiente.
 * Se miden en fracciones del cuadro desde su propia clave: [salida x, salida y, llegada x, llegada y].
 */
import type { Keyframe, SpatialPath } from './keyframes.ts'

export type PathShape = 'straight' | 'arc' | 'arc2' | 'wave'

export const PATH_SHAPES: [id: PathShape, name: string][] = [
  ['straight', 'Recta'],
  ['arc', 'Curva a un lado'],
  ['arc2', 'Curva al otro'],
  ['wave', 'En S'],
]

const round = (v: number) => Math.round(v * 1e4) / 1e4

/** Los tiradores de una forma hecha, para ir de `a` a `b`. `aspect`: ancho del cuadro entre su alto. */
export function shapedPath(a: Keyframe, b: Keyframe, shape: PathShape, aspect: number): SpatialPath | undefined {
  if (shape === 'straight') return undefined
  // En altos del cuadro, para que la curva no salga deformada.
  const [dx, dy] = [(b.x - a.x) * aspect, b.y - a.y]
  const bulge = shape === 'arc2' ? 0.4 : -0.4
  const [nx, ny] = [-dy * bulge, dx * bulge]
  const side = shape === 'wave' ? -1 : 1
  return [round((dx / 3 + nx) / aspect), round(dy / 3 + ny), round((-dx / 3 + nx * side) / aspect), round(-dy / 3 + ny * side)]
}

/** Un recorrido que pasa suave por todas las claves (los tiradores salen de las vecinas). */
export function smoothPaths(keys: Keyframe[]): Keyframe[] {
  const tangent = (i: number, axis: 'x' | 'y') => (keys[Math.min(keys.length - 1, i + 1)][axis] - keys[Math.max(0, i - 1)][axis]) / 6
  return keys.map((key, i) => {
    if (i === keys.length - 1) return withPath(key, undefined)
    return withPath(key, [round(tangent(i, 'x')), round(tangent(i, 'y')), round(-tangent(i + 1, 'x')), round(-tangent(i + 1, 'y'))])
  })
}

/** La clave con esos tiradores, o sin ninguno. */
export function withPath(key: Keyframe, path: SpatialPath | undefined): Keyframe {
  const { path: _, ...rest } = key
  return path ? { ...rest, path } : rest
}

/** Los tiradores que se enseñan en un tramo recto: a un tercio y a dos tercios. */
export const handlesOf = (a: Keyframe, b: Keyframe): SpatialPath => a.path ?? [round((b.x - a.x) / 3), round((b.y - a.y) / 3), round((a.x - b.x) / 3), round((a.y - b.y) / 3)]
