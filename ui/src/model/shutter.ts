/**
 * Cuánto desenfoque de movimiento lleva una pieza: el tiempo que está abierto el «obturador».
 * 1 = el normal; más alarga las estelas; 0 = sin desenfoque.
 */
import { isBackground, type Graphic } from './graphics.ts'
import { PIEZA_PROPIA } from './ownpiece.ts'

export const MOST_SHUTTER = 6

/** Lo que trae cada pieza si nadie toca el control. */
export function usualShutter(kind: string): number {
  // Un fondo suave no corre, y una interfaz que se lee no se debe emborronar.
  if (isBackground(kind) || kind.startsWith('sub-') || /^(pc|sz|gl|fm|dk|pn|mu|on)-/.test(kind)) return 0
  // Las piezas escritas con código suelen ser partículas pequeñas: con el normal apenas se nota.
  return kind === PIEZA_PROPIA ? 3 : 1
}

export function shutterOf(graphic: Pick<Graphic, 'kind' | 'blur' | 'shutter'>): number {
  if (graphic.blur === false) return 0
  const asked = graphic.shutter
  return typeof asked === 'number' && Number.isFinite(asked) ? Math.max(0, Math.min(MOST_SHUTTER, asked)) : usualShutter(graphic.kind)
}

/**
 * Piezas en las que cualquier cosa que se mueva cuenta, por pequeña que sea: las escritas con código
 * y aquellas a las que la persona les puso el desenfoque a mano.
 */
export const keenShutter = (graphic: Pick<Graphic, 'kind' | 'shutter'>): boolean => graphic.kind === PIEZA_PROPIA || graphic.shutter !== undefined

/** En cuántos instantes se reparte: cuanto más larga la estela, más hacen falta para que sea continua. */
export const shutterSamples = (amount: number): number => Math.max(8, Math.min(24, Math.round(4 + amount * 6)))

/**
 * En cuántos instantes se reparte una pieza que de verdad corre. `mean` es lo que cambia de media en
 * todo el cuadro y `local`, lo que cambia en los puntos que ocupa la pieza: una pequeña que corre
 * mucho (una pila de widgets que pasa) apenas mueve la media del cuadro, pero con pocos instantes
 * su estela se vería como copias sueltas.
 */
export function movingSamples(mean: number, local: number): number {
  const whole = mean > 18 ? 12 : mean > 8 ? 8 : 5
  const own = local > 60 ? 24 : local > 30 ? 16 : local > 15 ? 12 : 5
  return Math.max(whole, own)
}

/** Mientras se reproduce, pocos: lo justo para que se vea que corre sin quedarse atrás del sonido. */
export const DRAFT_SAMPLES = 4
/** Y la estela, más corta: con tan pocos instantes, una muy larga se vería como copias sueltas. */
export const DRAFT_MOST = 2.5
