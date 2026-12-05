/** Las curvas del editor pasadas a los dos tiradores de Lottie, o null cuando hay que muestrear. */
import type { KeyEase } from './keyframes.ts'

export type Bezier = [x1: number, y1: number, x2: number, y2: number]

/** Las que se pueden escribir tal cual; los muelles, rebotes y pasadas se muestrean. */
export const curveOf = (ease: KeyEase | undefined): Bezier | null => {
  switch (ease ?? 'smooth') {
    case 'linear':
      return [0, 0, 1, 1]
    case 'brake':
      return [0, 0, 0.58, 1]
    case 'speed':
      return [0.42, 0, 1, 1]
    case 'smooth':
      return [0.42, 0, 0.58, 1]
    default:
      return null
  }
}

export const BEZIER_SAME = 1e-6
