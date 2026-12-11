/**
 * Dónde cabe la isla: todo el ancho libre de su fila, sin chocar con los botones que siguen a la vista. Así un aviso se
 * lee a lo ancho y la isla se queda a la altura de la cabecera.
 */

export interface Spot {
  left: number
  right: number
  /** El centro de la fila de botones con la que se alinea; null si no hay ninguna. */
  middle: number | null
}

const GAP = 12
/** Con menos sitio que este no se lee nada: la isla pasa por encima de los botones. */
const LEAST = 320
/** La franja de arriba de la ventana donde flota. */
const BAND = 48

/** En la cabecera: de su borde izquierdo (los iconos de ese lado se los traga) a los botones de la derecha. */
export function headerSpot(bar: Element): Spot {
  const box = bar.getBoundingClientRect()
  const buttons = bar.querySelector('.actions:not(.start)')?.getBoundingClientRect()
  const first = bar.querySelector('.actions:not(.start)')?.firstElementChild?.getBoundingClientRect()
  return { left: box.left + GAP, right: (first?.width ? first.left : box.right) - GAP, middle: buttons?.width ? (buttons.top + buttons.bottom) / 2 : null }
}

/** Flotando: el hueco más ancho entre los botones de arriba de lo que se ve (el diálogo, el agente, el inicio…). */
export function floatingSpot(dialog: Element | null): Spot {
  const whole: Spot = { left: GAP, right: window.innerWidth - GAP, middle: null }
  const screen = dialog ?? document.querySelector('.agente') ?? document.querySelector('.home') ?? document.querySelector('.bar')
  if (!screen) return whole
  // Sobre el editor estrecho tapa los iconos, pero no Agente ni Exportar.
  if (screen.matches('.bar')) {
    const spot = headerSpot(screen)
    return spot.right - spot.left < LEAST ? whole : spot
  }
  const boxes = [...screen.querySelectorAll('button, a, h1, h2, input')]
    .filter((el) => !el.closest('.isla-zona'))
    .map((el) => el.getBoundingClientRect())
    .filter((b) => b.width > 0 && b.top < BAND && b.bottom > GAP)
    .sort((a, b) => a.left - b.left)
  let best = whole
  let most = LEAST
  let edge = 0
  for (const box of [...boxes, new DOMRect(window.innerWidth, 0, 0, 0)]) {
    const gap = box.left - edge - 2 * GAP
    if (boxes.length > 0 && gap > most) {
      most = gap
      const beside = box.width ? box : boxes.at(-1)!
      best = { left: edge + GAP, right: box.left - GAP, middle: (beside.top + beside.bottom) / 2 }
    }
    edge = Math.max(edge, box.right)
  }
  return best
}

/** Cuánto se aparta del centro algo de ese ancho para no salirse de su sitio. */
export function shiftFor(spot: Spot, center: number, width: number): number {
  const start = Math.max(spot.left, Math.min(center - width / 2, spot.right - width))
  return Math.round(start + width / 2 - center)
}
