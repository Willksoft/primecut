/**
 * Organizar varias capas: alinear, repartir y escalonar. Todo se calcula aquí, sin
 * tocar el proyecto: devuelve cuánto hay que mover cada capa o cuánto espera antes de
 * empezar, y la interfaz (o el agente) lo aplica como un solo paso de deshacer.
 */
import type { Bounds, Frame } from './bounds.ts'

export type Alinear = 'izquierda' | 'centro' | 'derecha' | 'arriba' | 'medio' | 'abajo'
export type Eje = 'horizontal' | 'vertical'
export type Forma = 'fila' | 'columna' | 'cuadricula'
export type Orden = 'arribaAbajo' | 'izquierdaDerecha' | 'alReves' | 'centro' | 'orden'
export type Intencion = 'aparecer' | 'destacar' | 'salir'

export const ALINEAR: [Alinear, string][] = [
  ['izquierda', 'Izquierda'],
  ['centro', 'Centro'],
  ['derecha', 'Derecha'],
  ['arriba', 'Arriba'],
  ['medio', 'Medio'],
  ['abajo', 'Abajo'],
]

export const FORMAS: [Forma, string][] = [
  ['fila', 'Fila'],
  ['columna', 'Columna'],
  ['cuadricula', 'Cuadrícula'],
]

export const ORDENES: [Orden, string][] = [
  ['arribaAbajo', 'De arriba abajo'],
  ['izquierdaDerecha', 'De izquierda a derecha'],
  ['alReves', 'Al revés'],
  ['centro', 'Desde el centro'],
  ['orden', 'En el orden elegido'],
]

/** Caja con su identificador. El giro no cuenta: se alinea por su caja derecha. */
export interface Box extends Bounds {
  id: number
}

export interface Move {
  dx: number
  dy: number
}

const left = (b: Bounds) => b.x - b.width / 2
const right = (b: Bounds) => b.x + b.width / 2
const top = (b: Bounds) => b.y - b.height / 2
const bottom = (b: Bounds) => b.y + b.height / 2

const group = (boxes: Box[]) => ({
  left: Math.min(...boxes.map(left)),
  right: Math.max(...boxes.map(right)),
  top: Math.min(...boxes.map(top)),
  bottom: Math.max(...boxes.map(bottom)),
})

/** El cuadro entero: las cajas van en fracciones de él, no en puntos. */
const WHOLE = { left: 0, right: 1, top: 0, bottom: 1 }

/**
 * Alinear entre las capas (se toma su caja común) o con el cuadro. Devuelve cuánto
 * se mueve cada una; las que ya están no aparecen.
 */
export function alinear(boxes: Box[], how: Alinear, withFrame = false): Map<number, Move> {
  const moves = new Map<number, Move>()
  if (!boxes.length) return moves
  const area = withFrame ? WHOLE : group(boxes)
  const target = {
    izquierda: (b: Box) => area.left - left(b),
    derecha: (b: Box) => area.right - right(b),
    centro: (b: Box) => (area.left + area.right) / 2 - b.x,
    arriba: (b: Box) => area.top - top(b),
    abajo: (b: Box) => area.bottom - bottom(b),
    medio: (b: Box) => (area.top + area.bottom) / 2 - b.y,
  }
  for (const box of boxes) {
    const value = target[how](box)
    const dx = how === 'izquierda' || how === 'centro' || how === 'derecha' ? value : 0
    const dy = how === 'arriba' || how === 'medio' || how === 'abajo' ? value : 0
    if (Math.abs(dx) > 1e-6 || Math.abs(dy) > 1e-6) moves.set(box.id, { dx, dy })
  }
  return moves
}

/** Reparto con huecos iguales, entre las capas o con los bordes del cuadro. */
export function repartir(boxes: Box[], axis: Eje, withFrame = false): Map<number, Move> {
  const moves = new Map<number, Move>()
  if (boxes.length < 2) return moves
  if (axis === 'horizontal') {
    const sorted = [...boxes].sort((a, b) => left(a) - left(b))
    const total = sorted.reduce((sum, b) => sum + b.width, 0)
    const first = withFrame ? 0 : left(sorted[0])
    const last = withFrame ? 1 : right(sorted[sorted.length - 1])
    const gap = (last - first - total) / (withFrame ? sorted.length + 1 : sorted.length - 1)
    let at = first + (withFrame ? gap : 0)
    for (const box of sorted) {
      const dx = at + box.width / 2 - box.x
      if (Math.abs(dx) > 1e-6) moves.set(box.id, { dx, dy: 0 })
      at += box.width + gap
    }
  } else {
    const sorted = [...boxes].sort((a, b) => top(a) - top(b))
    const total = sorted.reduce((sum, b) => sum + b.height, 0)
    const first = withFrame ? 0 : top(sorted[0])
    const last = withFrame ? 1 : bottom(sorted[sorted.length - 1])
    const gap = (last - first - total) / (withFrame ? sorted.length + 1 : sorted.length - 1)
    let at = first + (withFrame ? gap : 0)
    for (const box of sorted) {
      const dy = at + box.height / 2 - box.y
      if (Math.abs(dy) > 1e-6) moves.set(box.id, { dx: 0, dy })
      at += box.height + gap
    }
  }
  return moves
}

/**
 * Colocar las capas ordenadas: en fila, en columna o en cuadrícula, con el mismo hueco entre ellas y sin salirse del
 * cuadro si caben. El conjunto se queda centrado donde estaba (o en el cuadro). `gap` va en fracciones del lado corto
 * del cuadro, así el hueco se ve igual a lo ancho que a lo alto; `frame` solo dice qué proporción tiene.
 */
export function colocar(boxes: Box[], shape: Forma, frame: Frame, gap = 0.03, withFrame = false): Map<number, Move> {
  const moves = new Map<number, Move>()
  if (boxes.length < 2) return moves
  const short = Math.min(frame.width, frame.height)
  const columns = shape === 'fila' ? boxes.length : shape === 'columna' ? 1 : Math.ceil(Math.sqrt(boxes.length))
  const rows = Math.ceil(boxes.length / columns)
  // Se leen de arriba abajo y, dentro de cada fila, de izquierda a derecha.
  const byHeight = [...boxes].sort((a, b) => a.y - b.y || a.x - b.x)
  const lines = Array.from({ length: rows }, (_, row) => byHeight.slice(row * columns, (row + 1) * columns).sort((a, b) => a.x - b.x || a.y - b.y))
  const wide = Array.from({ length: columns }, (_, column) => Math.max(0, ...lines.map((line) => line[column]?.width ?? 0)))
  const tall = lines.map((line) => Math.max(...line.map((b) => b.height)))
  const sum = (list: number[]) => list.reduce((total, v) => total + v, 0)
  // Si no caben con el hueco pedido, se juntan lo que haga falta.
  const space = (sizes: number[], wanted: number) => (sizes.length > 1 ? Math.max(0, Math.min(wanted, (1 - sum(sizes)) / (sizes.length - 1))) : 0)
  const gapX = space(wide, (gap * short) / frame.width)
  const gapY = space(tall, (gap * short) / frame.height)
  const width = sum(wide) + gapX * (columns - 1)
  const height = sum(tall) + gapY * (rows - 1)
  const area = withFrame ? WHOLE : group(boxes)
  const start = (centre: number, size: number) => (size > 1 ? centre - size / 2 : Math.max(0, Math.min(1 - size, centre - size / 2)))
  const x0 = start((area.left + area.right) / 2, width)
  let y = start((area.top + area.bottom) / 2, height)
  lines.forEach((line, row) => {
    let x = x0
    line.forEach((box, column) => {
      const dx = x + wide[column] / 2 - box.x
      const dy = y + tall[row] / 2 - box.y
      if (Math.abs(dx) > 1e-6 || Math.abs(dy) > 1e-6) moves.set(box.id, { dx, dy })
      x += wide[column] + gapX
    })
    y += tall[row] + gapY
  })
  return moves
}

/** Junta las capas de cada grupo en una sola caja; sin grupo, cada capa va por su cuenta. */
export function unidades(boxes: Box[], groupOf: (id: number) => number | undefined): { box: Box; ids: number[] }[] {
  const found = new Map<string, Box[]>()
  for (const box of boxes) {
    const own = groupOf(box.id)
    const key = own ? `g${own}` : `c${box.id}`
    found.set(key, [...(found.get(key) ?? []), box])
  }
  // Un solo grupo elegido: lo que se organiza son sus capas.
  if (found.size === 1) return boxes.map((box) => ({ box, ids: [box.id] }))
  return [...found.values()].map((members) => {
    const area = group(members)
    const box = { id: members[0].id, x: (area.left + area.right) / 2, y: (area.top + area.bottom) / 2, width: area.right - area.left, height: area.bottom - area.top, rotate: 0 }
    return { box: members.length > 1 ? box : members[0], ids: members.map((m) => m.id) }
  })
}

/** Aplica una cuenta (alinear, repartir o colocar) moviendo cada grupo entero, sin deshacerlo por dentro. */
export function porUnidades(boxes: Box[], groupOf: (id: number) => number | undefined, calculate: (units: Box[]) => Map<number, Move>): Map<number, Move> {
  const units = unidades(boxes, groupOf)
  const moved = calculate(units.map((u) => u.box))
  const moves = new Map<number, Move>()
  for (const unit of units) {
    const move = moved.get(unit.box.id)
    if (move) for (const id of unit.ids) moves.set(id, move)
  }
  return moves
}

/** La posición de cada capa en el orden en que entran. */
export function ordenar(boxes: Box[], order: Orden): Box[] {
  if (order === 'arribaAbajo') return [...boxes].sort((a, b) => a.y - b.y || a.x - b.x)
  if (order === 'izquierdaDerecha') return [...boxes].sort((a, b) => a.x - b.x || a.y - b.y)
  if (order === 'alReves') return [...boxes].reverse()
  if (order === 'centro') {
    const area = group(boxes)
    const cx = (area.left + area.right) / 2
    const cy = (area.top + area.bottom) / 2
    return [...boxes].sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy))
  }
  return boxes
}

/**
 * Cuántos segundos espera cada capa antes de empezar. `separationMs` es lo que pasa
 * entre una y la siguiente. Sirve para la entrada (y la salida) de sus animaciones.
 */
export function escalonar(boxes: Box[], separationMs: number, order: Orden): Map<number, number> {
  const delays = new Map<number, number>()
  const step = Math.max(0, separationMs) / 1000
  ordenar(boxes, order).forEach((box, i) => delays.set(box.id, Math.round(i * step * 1000) / 1000))
  return delays
}

/** Una animación de clip propuesta (ver motion.ts). */
export interface MovePlan {
  id: string
  amount: number
  duration: number
  ease: string
}

/** Una animación de texto, forma o pieza propuesta (ver anim.ts y animtune.ts). */
export interface TextPlan {
  in?: string
  out?: string
  loop?: string
  emphasis?: string
  curve?: string
}

export interface Propuesta {
  id: string
  nombre: string
  descripcion: string
  intencion: Intencion
  /** Para videos, fotos y capas de ajuste. */
  move: { in?: MovePlan; out?: MovePlan; combo?: MovePlan }
  /** Para textos, formas y piezas. */
  text: TextPlan
}

/**
 * Tres maneras buenas de hacer lo que se pide, con las animaciones y curvas que ya
 * existen. La interfaz las enseña y el agente las aplica igual.
 */
export function propuestas(intencion: Intencion): Propuesta[] {
  if (intencion === 'destacar')
    return [
      {
        id: 'latido',
        nombre: 'Latido',
        descripcion: 'Late una vez y vuelve a su tamaño, como un corazón.',
        intencion,
        move: { combo: { id: 'beat', amount: 0.6, duration: 1, ease: 'brake' } },
        text: { loop: 'heartbeat', emphasis: 'heartbeat' },
      },
      {
        id: 'golpe',
        nombre: 'Golpe con rebote',
        descripcion: 'Crece de golpe y se asienta con un pequeño rebote.',
        intencion,
        move: { combo: { id: 'pulse', amount: 0.55, duration: 1.1, ease: 'back' } },
        text: { emphasis: 'pulse', curve: 'back-out' },
      },
      {
        id: 'flotar',
        nombre: 'Flotar',
        descripcion: 'Se mueve despacio arriba y abajo mientras está en pantalla.',
        intencion,
        move: { combo: { id: 'float', amount: 0.5, duration: 3, ease: 'smooth' } },
        text: { loop: 'float' },
      },
    ]
  if (intencion === 'salir')
    return [
      {
        id: 'abajo',
        nombre: 'Se va hacia abajo',
        descripcion: 'Cae y desaparece, como si se retirara.',
        intencion,
        move: { out: { id: 'down', amount: 0.5, duration: 0.45, ease: 'softin' } },
        text: { out: 'down|line|forward' },
      },
      {
        id: 'encoger',
        nombre: 'Encoge y se va',
        descripcion: 'Se hace pequeño hacia el centro hasta desaparecer.',
        intencion,
        move: { out: { id: 'zoomout', amount: 0.5, duration: 0.4, ease: 'speedup' } },
        text: { out: 'shrink|all|forward' },
      },
      {
        id: 'desvanecer',
        nombre: 'Se desvanece',
        descripcion: 'Se enfoca hacia fuera con un fundido suave.',
        intencion,
        move: { out: { id: 'blurfade', amount: 0.5, duration: 0.5, ease: 'brake' } },
        text: { out: 'blur|all|forward' },
      },
    ]
  return [
    {
      id: 'cascada',
      nombre: 'Cascada con resorte',
      descripcion: 'Entran de abajo arriba, una tras otra, con un pequeño rebote.',
      intencion,
      move: { in: { id: 'up', amount: 0.45, duration: 0.55, ease: 'back' } },
      text: { in: 'rise|word|forward', curve: 'back-out' },
    },
    {
      id: 'suave',
      nombre: 'Fundido rápido',
      descripcion: 'Aparecen enfocándose, sin desplazarse.',
      intencion,
      move: { in: { id: 'blurfade', amount: 0.4, duration: 0.4, ease: 'brake' } },
      text: { in: 'blur|word|forward' },
    },
    {
      id: 'abajo-suave',
      nombre: 'Desde abajo, sin rebote',
      descripcion: 'Suben a su sitio con una salida muy suave.',
      intencion,
      move: { in: { id: 'up', amount: 0.35, duration: 0.45, ease: 'softout' } },
      text: { in: 'up|line|forward' },
    },
  ]
}
