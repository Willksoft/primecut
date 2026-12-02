/**
 * Quitar el fondo de una persona. La aplicación analiza el video UNA vez y guarda el recorte (matte) como otro
 * video en gris, un cuadro por cada cuadro del original (blanco = persona, negro = fondo, grises = bordes finos).
 * El clip guarda aquí qué recorte usa y cómo se ajusta su borde; la vista previa (media/gl.ts) y la exportación
 * (Renderer.cs) hacen la misma cuenta con estos números.
 *
 * El mismo recorte sirve para poner textos, formas, piezas o fotos «detrás de la persona» (`behind` en la capa).
 */

export interface Cutout {
  /** El video en gris con el recorte (un medio del proyecto, que no sale en la biblioteca). */
  matte: string
  /** El video que se analizó: si el clip pasa a otro archivo (estabilizado…), el recorte ya no vale. */
  of: string
  /** La imagen se ve recortada. Apagado, el análisis se conserva (para «detrás de la persona») y la imagen se ve entera. */
  on: boolean
  /** De −100 a 100: contraer (negativo) o expandir (positivo) el borde. */
  grow: number
  /** De 0 a 100: redondea el borde y quita dientes sin ensancharlo. */
  soft: number
  /** De 0 a 100: borde difuminado (plumado). */
  feather: number
  /** De 0 a 100: cuánto se limpia el color del fondo que se cuela en los bordes. */
  halo: number
}

export const CUTOUT_EDGE = { grow: 0, soft: 0, feather: 0, halo: 0 }

/** Capa que pasa por detrás de la persona de lo que tiene debajo. Sin `link`, de todo lo recortable que haya debajo. */
export interface Behind {
  link?: number
}

const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, Number.isFinite(v) ? v : 0))
const round = (v: number) => Math.round(v * 1e4) / 1e4

export function newCutout(matte: string, of: string): Cutout {
  return { matte, of, on: true, ...CUTOUT_EDGE }
}

/** Deja los números dentro de sus límites. */
export function tidyCutout(c: Partial<Cutout> | undefined): Cutout | undefined {
  if (!c || typeof c.matte !== 'string' || !c.matte) return undefined
  return {
    matte: c.matte,
    of: typeof c.of === 'string' ? c.of : '',
    on: c.on !== false,
    grow: clamp(Number(c.grow ?? 0), -100, 100),
    soft: clamp(Number(c.soft ?? 0), 0, 100),
    feather: clamp(Number(c.feather ?? 0), 0, 100),
    halo: clamp(Number(c.halo ?? 0), 0, 100),
  }
}

export function tidyBehind(b: Partial<Behind> | undefined): Behind | undefined {
  if (!b || typeof b !== 'object') return undefined
  return typeof b.link === 'number' && Number.isFinite(b.link) ? { link: b.link } : {}
}

/** ¿Este recorte vale para ese video? (El análisis es de un archivo concreto.) */
export const validFor = (cutout: Cutout | undefined, mediaId: string): cutout is Cutout =>
  Boolean(cutout && cutout.matte && (!cutout.of || cutout.of === mediaId))

/**
 * Cómo se ajusta el borde, con los mismos pasos en la vista previa y al exportar: un desenfoque gaussiano del
 * recorte (`sigma`, en fracción del alto del cuadro) y después una rampa lineal que lleva [low, high] a [0, 1].
 * Contraer o expandir mueve el umbral; suavizar estrecha la rampa; el plumado solo desenfoca.
 * Devuelve null si no hay que tocar nada.
 */
export interface EdgeSteps {
  sigma: number
  low: number
  high: number
}

export function edgeSteps(cutout: Pick<Cutout, 'grow' | 'soft' | 'feather'>): EdgeSteps | null {
  const { grow, soft, feather } = cutout
  if (!grow && !soft && !feather) return null
  const g = Math.abs(grow) / 100
  // Cuánto desenfoca (fracción del alto): lo de contraer y expandir, más lo de suavizar y plumar.
  const sigma = Math.hypot(g * 0.006, soft * 0.00005, feather * 0.00014)
  // El umbral se mueve al contraer (sube) o expandir (baja); suavizar estrecha la rampa.
  const centre = 0.5 - Math.sign(grow) * g * 0.3
  const width = 1 - 0.85 * (soft / 100)
  const low = Math.max(0, centre - width / 2)
  const high = Math.min(1, centre + width / 2)
  return { sigma: round(sigma), low: round(low), high: round(Math.max(high, low + 0.02)) }
}

/** Radio (fracción del alto) con el que se limpia el color del fondo en los bordes. */
export const HALO_RADIUS = 0.006
