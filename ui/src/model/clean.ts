/**
 * Arreglos de imagen que quedan en una copia del video (ver VideoClean.cs): ruido, parpadeo, curva del lente y mirar dentro
 * de un video de 360 grados. El clip usa la copia y `dry` es el archivo sin tocar.
 */

/** Hacia dónde se mira dentro de un video de 360 grados. */
export interface Sphere {
  /** Grados a los lados (-180 a 180) y arriba o abajo (-90 a 90). */
  yaw: number
  pitch: number
  /** Cuánto abarca, en grados. */
  fov: number
  /** Vista de planeta pequeño. */
  planet?: boolean
  /** Hasta dónde gira mientras dura el clip. */
  yawTo?: number
}

export interface CleanFx {
  /** De 0 a 100. */
  noise: number
  flicker: boolean
  /** De -100 a 100: positivo endereza lo abombado (GoPro, dron). */
  lens: number
  sphere?: Sphere
}

export type Clean = CleanFx & { dry: string }

export const NO_CLEAN: CleanFx = { noise: 0, flicker: false, lens: 0 }

/** Fuerzas del ruido que se ofrecen. */
export const NOISES = [
  [0, 'No'],
  [25, 'Suave'],
  [50, 'Normal'],
  [85, 'Fuerte'],
] as const

export const SPHERE: Sphere = { yaw: 0, pitch: 0, fov: 95 }

/** El planeta pequeño abarca casi todo alrededor. */
export const PLANET_FOV = 220

const within = (v: unknown, least: number, most: number, usual: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.max(least, Math.min(most, v)) * 100) / 100 : usual

const record = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {})

function tidySphere(value: unknown): Sphere | undefined {
  if (!value || typeof value !== 'object') return undefined
  const s = record(value)
  const planet = s.planet === true
  const yawTo = typeof s.yawTo === 'number' && Number.isFinite(s.yawTo) ? within(s.yawTo, -720, 720, 0) : undefined
  return {
    yaw: within(s.yaw, -180, 180, 0),
    pitch: within(s.pitch, -90, 90, 0),
    fov: planet ? within(s.fov, 100, 320, PLANET_FOV) : within(s.fov, 40, 140, SPHERE.fov),
    ...(planet ? { planet: true } : {}),
    ...(yawTo !== undefined ? { yawTo } : {}),
  }
}

/** Con forma segura; lo que no valga queda sin tocar. */
export function tidyClean(value: unknown): CleanFx {
  const c = record(value)
  const sphere = tidySphere(c.sphere)
  return { noise: within(c.noise, 0, 100, 0), flicker: c.flicker === true, lens: within(c.lens, -100, 100, 0), ...(sphere ? { sphere } : {}) }
}

/** Nada que hacer: el clip vuelve a su video. */
export const isPlainClean = (c: CleanFx): boolean => !c.noise && !c.flicker && Math.abs(c.lens) < 1 && !c.sphere

/** Un video con esa forma puede ser de 360 grados (el doble de ancho que de alto). */
export const looksSpherical = (width: number, height: number): boolean => height > 0 && Math.abs(width / height - 2) < 0.02
