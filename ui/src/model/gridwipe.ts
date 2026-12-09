/**
 * Cuadrícula (como las transiciones «MultiGrid» de Premiere): el cuadro se parte en baldosas y cada una aparece o se va
 * en su turno, con un orden a elegir (fila, espiral, ajedrez, aleatorio…). Cada baldosa crece desde su centro, con un
 * espacio entre baldosas y esquinas redondeadas que se cierran al terminar. Lo pinta el paso de efectos animados (los
 * números gwipe… de animfx.ts) en la vista previa y al exportar, igual que el barrido de píxeles.
 *
 * `gridRank` es la referencia en TypeScript del orden de cada baldosa; el sombreador (media/gl.ts) y el motor
 * (Animate.cs) hacen exactamente la misma cuenta.
 */
import type { Params } from './animfx.ts'

export interface GridOrder {
  id: string
  name: string
}

/** Los diez órdenes. La posición en esta lista es el número que viaja en `gorder` (más uno: 0 es «sin cuadrícula»). */
export const GRID_ORDERS: GridOrder[] = [
  { id: 'row', name: 'Fila por fila' },
  { id: 'column', name: 'Columna por columna' },
  { id: 'snake', name: 'Serpiente' },
  { id: 'diagonal', name: 'Diagonal ↘' },
  { id: 'antidiagonal', name: 'Diagonal ↙' },
  { id: 'random', name: 'Aleatorio' },
  { id: 'spiral', name: 'Espiral' },
  { id: 'checker', name: 'Ajedrez' },
  { id: 'center', name: 'Del centro afuera' },
  { id: 'edges', name: 'De las orillas adentro' },
]

export interface GridSize {
  id: string
  cols: number
  rows: number
}

/** Las cuadrículas que se ofrecen (columnas × filas). */
export const GRIDS: GridSize[] = [
  { id: '2x2', cols: 2, rows: 2 },
  { id: '3x3', cols: 3, rows: 3 },
  { id: '4x4', cols: 4, rows: 4 },
  { id: '5x3', cols: 5, rows: 3 },
]

/** Cuánto del recorrido dura cada baldosa: con 0,5, las baldosas se solapan por mitades. */
export const GRID_TILE_SPAN = 0.5

/** Número «al azar» y repetible a partir de dos enteros; idéntico a `hash` del sombreador y del motor. */
export function gridHash(a: number, b: number): number {
  let h = (Math.imul(a, 374761393) + Math.imul(b, 668265263)) >>> 0
  h = Math.imul((h ^ (h >>> 13)) >>> 0, 1274126177) >>> 0
  h = (h ^ (h >>> 16)) >>> 0
  return (h & 0xffffff) / 16777216
}

/** El turno de una baldosa, de 0 (la primera) a 1 (la última). `c` es su columna y `r` su fila, desde 0. */
export function gridRank(order: number, c: number, r: number, cols: number, rows: number): number {
  const n = Math.max(1, cols * rows - 1)
  switch (order) {
    case 0:
      return (r * cols + c) / n
    case 1:
      return (c * rows + r) / n
    case 2:
      return (r * cols + (r % 2 === 1 ? cols - 1 - c : c)) / n
    case 3:
      return (c + r) / Math.max(1, cols + rows - 2)
    case 4:
      return (cols - 1 - c + r) / Math.max(1, cols + rows - 2)
    case 5:
      return gridHash(c * 7 + 3, r * 13 + 5)
    case 6: {
      // Del anillo de fuera al de dentro, a favor del reloj desde la esquina de arriba a la izquierda.
      const k = Math.min(c, r, cols - 1 - c, rows - 1 - r)
      const w = cols - 2 * k
      const h = rows - 2 * k
      const before = cols * rows - w * h
      let pos: number
      if (h < 1.5) pos = c - k
      else if (w < 1.5) pos = r - k
      else if (r < k + 0.5) pos = c - k
      else if (c > cols - 1.5 - k) pos = w - 1 + (r - k)
      else if (r > rows - 1.5 - k) pos = w - 1 + (h - 1) + (cols - 1 - k - c)
      else pos = 2 * (w - 1) + (h - 1) + (rows - 1 - k - r)
      return (before + pos) / n
    }
    case 7:
      return ((c + r) % 2) * 0.5 + (0.5 * (r * cols + c)) / n
    default: {
      const far = Math.max(0.0001, Math.hypot((cols - 1) / 2, (rows - 1) / 2))
      const k = Math.hypot(c - (cols - 1) / 2, r - (rows - 1) / 2) / far
      return order === 8 ? k : 1 - k
    }
  }
}

export interface GridLook {
  /** Espacio entre baldosas mientras crecen, de 0 a 1 de lo que mide una baldosa. */
  gap?: number
  /** Redondez de las esquinas mientras crecen, de 0 a 1. */
  corner?: number
  /** Al salir, las baldosas se van en el mismo orden en que llegaron. */
  reverse?: boolean
}

/**
 * Los números de la cuadrícula: `hidden` 1 es todo tapado y 0 todo a la vista (con 0 no cambia nada). `order` es el
 * índice en GRID_ORDERS.
 */
export function gridWipe(hidden: number, grid: GridSize, order: number, look: GridLook = {}): Params {
  const h = Math.max(0, Math.min(1, hidden))
  if (h <= 0) return {}
  const index = Math.max(0, Math.min(GRID_ORDERS.length - 1, Math.round(order))) + 1
  return {
    gwipe: h,
    gcols: grid.cols,
    grows: grid.rows,
    gorder: look.reverse ? -index : index,
    ggap: Math.max(0, Math.min(1, look.gap ?? 0)),
    gcorner: Math.max(0, Math.min(1, look.corner ?? 0)),
  }
}

/** La cuadrícula que corresponde a una intensidad de 0 a 1 (la rueda de «cantidad» de las animaciones). */
export const gridOfAmount = (amount: number): GridSize => GRIDS[Math.max(0, Math.min(GRIDS.length - 1, Math.round(amount * (GRIDS.length - 1))))]

/** Lo contrario: la intensidad que elige esa cuadrícula. */
export const amountOfGrid = (id: string): number => Math.max(0, GRIDS.findIndex((g) => g.id === id)) / (GRIDS.length - 1)

/**
 * Lo que se ve de una baldosa cuando ha avanzado `shown` (de 0 a 1) del recorrido: su avance propio, de 0 a 1.
 * Referencia de lo que hace el sombreador, para las pruebas.
 */
export function tileProgress(shown: number, rank: number): number {
  return Math.max(0, Math.min(1, (shown - rank * GRID_TILE_SPAN) / GRID_TILE_SPAN))
}
