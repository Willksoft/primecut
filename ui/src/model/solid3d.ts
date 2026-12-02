/**
 * Capas en 3D y cámara. Cada capa 3D tiene su sitio en el cuadro más una profundidad (z) y un giro
 * (inclinación y vuelta); la cámara, su posición, hacia dónde mira y a qué distancia enfoca. De ahí
 * salen dos cosas: dónde y de qué tamaño se ve la capa (perspectiva) y los números del paso de
 * imagen que la inclina (ver animfx.ts), con el desenfoque de campo según lo lejos que esté del foco.
 *
 * Unidades: alturas del cuadro. La cámara mira desde DISTANCE de la escena; z positivo es más lejos.
 */
import { pack } from './animfx.ts'

/** A qué distancia está la cámara de la escena (en alturas del cuadro) y la «focal» de la perspectiva. */
export const DISTANCE = 3

type Vec = [number, number, number]
/** Matriz 3×3 por filas. */
export type Mat = [number, number, number, number, number, number, number, number, number]

const rad = (degrees: number) => (degrees * Math.PI) / 180
const mul = (a: Mat, b: Mat): Mat => {
  const out = new Array<number>(9).fill(0)
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) for (let k = 0; k < 3; k++) out[r * 3 + c] += a[r * 3 + k] * b[k * 3 + c]
  return out as Mat
}
const transpose = (m: Mat): Mat => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]]
const apply = (m: Mat, v: Vec): Vec => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]]

/** Inclinar (alrededor de X) y después dar la vuelta (alrededor de Y): grados. */
export function orient(tilt: number, turn: number): Mat {
  const [cx, sx, cy, sy] = [Math.cos(rad(tilt)), Math.sin(rad(tilt)), Math.cos(rad(turn)), Math.sin(rad(turn))]
  return mul([1, 0, 0, 0, cx, -sx, 0, sx, cx], [cy, 0, sy, 0, 1, 0, -sy, 0, cy])
}

export interface Camera {
  /** Desplazamiento, en fracciones del cuadro. */
  x: number
  y: number
  /** Cuánto se acerca a la escena (positivo) o se aleja, en alturas del cuadro. */
  z: number
  /** Grados: hacia dónde mira. */
  rotX: number
  rotY: number
  /** A qué distancia está lo nítido, en alturas del cuadro. */
  focus: number
  /** Cuánto desenfoca lo que no está en el foco (0 = todo nítido). */
  aperture: number
}

export const NO_CAMERA: Camera = { x: 0, y: 0, z: 0, rotX: 0, rotY: 0, focus: DISTANCE, aperture: 0 }

export interface Placement {
  /** Cuánto se mueve el centro de la capa, en fracciones del cuadro. */
  dx: number
  dy: number
  /** Cuánto se agranda o se encoge por la distancia. */
  scale: number
  /** Detrás de la cámara no se ve. */
  visible: boolean
  /** Los números del paso que la inclina (ver PARAMS en animfx.ts). */
  params: number[]
}

/**
 * Dónde queda una capa 3D y cómo hay que inclinarla.
 * `center`: su centro en el cuadro (fracciones); `aspect`: ancho entre alto del cuadro.
 */
export function placeSolid(pose: { z: number; rotX: number; rotY: number }, center: [number, number], aspect: number, camera: Camera = NO_CAMERA): Placement {
  const world: Vec = [(center[0] - 0.5) * aspect, center[1] - 0.5, pose.z]
  const eye: Vec = [camera.x * aspect, camera.y, camera.z - DISTANCE]
  const lookAt = orient(camera.rotX, camera.rotY)
  const seen = apply(transpose(lookAt), [world[0] - eye[0], world[1] - eye[1], world[2] - eye[2]])
  const depth = seen[2]
  const scale = depth > 0.001 ? DISTANCE / depth : 1
  const at: [number, number] = [0.5 + (scale * seen[0]) / aspect, 0.5 + scale * seen[1]]
  const rotation = mul(transpose(lookAt), orient(pose.rotX, pose.rotY))
  // Desenfoque de campo: crece con lo lejos que está del foco, en proporción a su distancia.
  const blur = camera.aperture > 0 && depth > 0.001 ? Math.min(0.06, (camera.aperture * 0.015 * Math.abs(depth - camera.focus)) / depth) : 0
  return {
    dx: at[0] - center[0],
    dy: at[1] - center[1],
    scale,
    visible: depth >= 0.15,
    params: pack({
      mon: 1,
      m0: rotation[0], m1: rotation[1], m2: rotation[2], m3: rotation[3], m4: rotation[4], m5: rotation[5], m6: rotation[6], m7: rotation[7], m8: rotation[8],
      persp: DISTANCE,
      cx: at[0],
      cy: at[1],
      edge: 1,
      blur,
    }),
  }
}
