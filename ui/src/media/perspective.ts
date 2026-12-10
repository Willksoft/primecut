/** Deforma el plano de una capa ya dibujada. Igual en el visor y al exportar. */
import { homography, overhang, type Corners } from '../model/mask'
import { cornersFor } from '../model/perspective'
import type { Title } from '../model/title'
import { warpCorners } from './gl'
import { drop } from './tidy'

/** El trozo del cuadro que ocupa la pieza, en fracciones: [x, y, ancho, alto]. */
export type Region = [number, number, number, number]

/** El rectángulo con algo dibujado en cualquiera de estas muestras pequeñas. */
export function regionOf(samples: OffscreenCanvas[]): Region {
  let [left, top, right, bottom] = [1, 1, 0, 0]
  for (const sample of samples) {
    const { width, height } = sample
    const probe = new OffscreenCanvas(width, height)
    const g = probe.getContext('2d', { willReadFrequently: true })!
    g.drawImage(sample, 0, 0)
    const data = g.getImageData(0, 0, width, height).data
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        // Las sombras suaves no cuentan: harían la pieza más grande de lo que se ve.
        if (data[(y * width + x) * 4 + 3] < 40) continue
        left = Math.min(left, x / width)
        top = Math.min(top, y / height)
        right = Math.max(right, (x + 1) / width)
        bottom = Math.max(bottom, (y + 1) / height)
      }
    }
  }
  if (right <= left || bottom <= top) return [0, 0, 1, 1]
  const pad = 0.015
  const x = Math.max(0, left - pad)
  const y = Math.max(0, top - pad)
  return [x, y, Math.min(1, right + pad) - x, Math.min(1, bottom + pad) - y]
}

/**
 * Deforma el plano de la pieza. La perspectiva se mide sobre su trozo, pero se aplica a un
 * marco algo mayor: asi el brillo y la sombra se deforman con ella, sin recortes.
 */
export function inPerspective(flat: OffscreenCanvas, title: Title, region: Region): OffscreenCanvas {
  const [bx, by] = [region[0] * flat.width, region[1] * flat.height]
  const [bw, bh] = [Math.max(2, region[2] * flat.width), Math.max(2, region[3] * flat.height)]
  const x = Math.max(0, Math.round(bx - bw * 0.3))
  const y = Math.max(0, Math.round(by - bh * 0.3))
  const w = Math.max(2, Math.min(flat.width, Math.round(bx + bw * 1.3)) - x)
  const h = Math.max(2, Math.min(flat.height, Math.round(by + bh * 1.3)) - y)
  const crop = new OffscreenCanvas(w, h)
  crop.getContext('2d')!.drawImage(flat, x, y, w, h, 0, 0, w, h)

  // Adonde va cada esquina del marco segun la deformacion pedida para la pieza.
  const m = homography(cornersFor(title.perspective!) as Corners)
  const corners = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].flatMap(([px, py]) => {
    const [u, v] = [(px - bx) / bw, (py - by) / bh]
    const far = Math.max(0.25, m[6] * u + m[7] * v + m[8])
    return [(bx + ((m[0] * u + m[1] * v + m[2]) / far) * bw - px) / w, (by + ((m[3] * u + m[4] * v + m[5]) / far) * bh - py) / h]
  }) as Corners
  const margin = overhang(corners).map((v) => Math.min(0.75, v)) as [number, number]
  const warped = warpCorners(crop, corners, margin)
  const out = new OffscreenCanvas(flat.width, flat.height)
  out.getContext('2d')!.drawImage(warped, x - margin[0] * w, y - margin[1] * h)
  drop(crop)
  return out
}
