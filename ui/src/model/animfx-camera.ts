/**
 * Efectos de cámara y desenfoques por zonas. No se mueven solos: se ponen y se ajustan. La zona
 * (lineal, radial o franja) se puede invertir, mover y suavizar, como un degradado.
 */
import type { Params } from './animfx.ts'

type Row = [group: string, id: string, name: string, at: (t: number, a: number) => Params]

const CAMERA = 'Cámara'
const ZONES = 'Desenfoque por zonas'

const DOWN = Math.PI / 2
const lens = (id: string, name: string, at: (a: number) => Params): Row => [CAMERA, id, name, (_, a) => at(a)]
/** Desenfoque que crece según la zona: 1 lineal, 2 radial, 3 franja nítida. */
const zone = (id: string, name: string, kind: number, change: (a: number) => Params): Row => [
  ZONES,
  id,
  name,
  (_, a) => ({ mkind: kind, mblur: 0.045 * a, mx: 0.5, my: 0.5, mangle: DOWN, msize: kind === 2 ? 0.42 : kind === 3 ? 0.18 : 0.12, msoft: kind === 2 ? 0.4 : 0.32, ...change(a) }),
]

export const CAMERA_EFFECTS: Row[] = [
  lens('fisheye', 'Ojo de pez', (a) => ({ fish: 0.62 * a, chroma: 0.006 * a })),
  lens('pinch', 'Hundido', (a) => ({ fish: -0.55 * a })),
  lens('bulge', 'Abombado', (a) => ({ bulge: 0.75 * a })),
  lens('swirl', 'Remolino', (a) => ({ swirl: 3.4 * a })),
  lens('zoomblur', 'Zoom borroso', (a) => ({ zblur: 0.16 * a })),
  lens('spinblur', 'Giro borroso', (a) => ({ spin: 0.22 * a })),
  lens('moved', 'Movido de lado', (a) => ({ dblur: 0.12 * a, dangle: 0 })),
  lens('movedup', 'Movido en vertical', (a) => ({ dblur: 0.12 * a, dangle: DOWN })),
  lens('aberration', 'Aberración de color', (a) => ({ chroma: 0.025 * a })),
  lens('actioncam', 'Cámara de acción', (a) => ({ fish: 0.42 * a, chroma: 0.008 * a, vignette: 0.4 * a, contrast: 1 + 0.08 * a })),
  lens('dolly', 'Zoom de impacto', (a) => ({ zblur: 0.1 * a, chroma: 0.016 * a, zoom: 1 + 0.08 * a })),

  zone('focus-edges', 'Orillas borrosas', 2, () => ({})),
  zone('focus-center', 'Centro borroso', 2, () => ({ minvert: 1, msize: 0.28, msoft: 0.3 })),
  zone('blur-bottom', 'Borroso hacia abajo', 1, () => ({})),
  zone('blur-top', 'Borroso hacia arriba', 1, () => ({ mangle: -DOWN })),
  zone('blur-left', 'Borroso hacia la izquierda', 1, () => ({ mangle: Math.PI, msize: 0.2 })),
  zone('blur-right', 'Borroso hacia la derecha', 1, () => ({ mangle: 0, msize: 0.2 })),
  zone('tiltshift', 'Franja nítida (maqueta)', 3, (a) => ({ saturation: 1 + 0.18 * a, contrast: 1 + 0.06 * a })),
  zone('band-center', 'Franja borrosa en medio', 3, () => ({ minvert: 1, msize: 0.14, msoft: 0.2 })),
  zone('fade-edges', 'Orillas que se desvanecen', 2, (a) => ({ mfade: a, mblur: 0.03 * a })),
  zone('fade-bottom', 'Se desvanece hacia abajo', 1, (a) => ({ mfade: a, mblur: 0.035 * a, msize: 0.16 })),
  zone('fade-top', 'Se desvanece hacia arriba', 1, (a) => ({ mfade: a, mblur: 0.035 * a, mangle: -DOWN, msize: 0.16 })),
  zone('zoom-edges', 'Zoom borroso en las orillas', 2, (a) => ({ mblur: 0, zblur: 0.22 * a })),
  zone('mist-center', 'Ventana nítida con velo', 2, (a) => ({ msize: 0.3, msoft: 0.08, mblur: 0.06 * a })),
]
