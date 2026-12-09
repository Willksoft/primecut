/**
 * Las piezas de las acciones de un plugin (ver plugins.ts) pasadas a lo que guarda el editor: una animación de
 * clip, una animación de texto y el título de una pieza nueva. Lo usan la vista previa y el botón «Aplicar».
 */
import { motionId, type Order, type Unit } from './anim.ts'
import { GRAPHICS, graphicTitle } from './graphics.ts'
import { DEFAULT_MOVE, EASES, movesOf, type Move, type Slot } from './motion.ts'
import type { Title } from './title.ts'

const UNITS: Unit[] = ['char', 'word', 'line', 'all']
const ORDERS: Order[] = ['forward', 'reverse', 'center', 'edges', 'random']

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
export const num = (v: unknown): number | undefined => {
  const n = typeof v === 'string' && v.trim() ? Number(v) : v
  return typeof n === 'number' && Number.isFinite(n) ? n : undefined
}
export const between = (v: unknown, low: number, high: number): number | undefined => {
  const n = num(v)
  return n === undefined ? undefined : Math.max(low, Math.min(high, n))
}
const hex = (v: unknown): string | undefined => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : undefined)

/** Los huecos de `animacion` con su nombre en capas.json. */
export const MOVE_SLOT_NAMES: [name: 'entrada' | 'salida' | 'durante', slot: Slot][] = [
  ['entrada', 'in'],
  ['salida', 'out'],
  ['durante', 'combo'],
]

/** Una animación de clip de un plugin («animacion.entrada»…), como la guarda el editor, o null si no existe. */
export function moveOf(slot: Slot, given: unknown): Move | null {
  if (!isObject(given) || typeof given.animacion !== 'string') return null
  const kind = movesOf(slot).find((m) => m.id === given.animacion)
  if (!kind) return null
  const color = hex(given.color)
  const ragged = between(given.bordes, 0, 1)
  const soft = between(given.suavidad, 0, 1)
  const tint = between(given.tinte, 0, 1)
  const duration = between(given.segundos, 0.05, 30)
  const amount = between(given.cantidad, 0, 1)
  const ease = EASES.find((e) => e.id === given.curva)?.id
  return {
    ...DEFAULT_MOVE[slot],
    id: kind.id,
    ...(ease ? { ease } : {}),
    ...(duration !== undefined ? { duration } : {}),
    ...(amount !== undefined ? { amount } : {}),
    ...(kind.colored && color ? { color } : {}),
    ...((kind.colored || kind.edged) && ragged !== undefined ? { ragged } : {}),
    ...((kind.colored || kind.edged) && soft !== undefined ? { soft } : {}),
    ...(kind.colored && tint !== undefined ? { tint } : {}),
  }
}

/** Una animación de texto de un plugin («efecto|unidad|orden» o solo «efecto»), con su unidad y orden válidos. */
export function textAnimationOf(value: unknown, block = false): string | null {
  if (typeof value !== 'string' || !value.trim()) return null
  const [effect, unit, order] = value.split('|')
  const u = block ? 'all' : (UNITS.find((x) => x === unit) ?? 'char')
  return motionId(effect, u, ORDERS.find((x) => x === order) ?? 'forward')
}

/** El título de una pieza nueva con lo que pide el plugin (texto, valor, colores, diseño…), o null si no existe. */
export function pieceOf(layer: Record<string, unknown>): Title | null {
  const kind = typeof layer.pieza === 'string' ? layer.pieza : ''
  if (!GRAPHICS.some((g) => g.kind === kind)) return null
  const base = graphicTitle(kind, 'own')
  const graphic = { ...base.graphic! }
  if (typeof layer.segundoTexto === 'string') graphic.second = layer.segundoTexto
  const value = num(layer.valor)
  if (value !== undefined) graphic.value = value
  if (Array.isArray(layer.colores)) {
    const colors = layer.colores.map(hex)
    if (colors.length && colors.every(Boolean)) graphic.colors = colors as string[]
  }
  if (typeof layer.diseno === 'string' && layer.diseno) graphic.style = layer.diseno
  const every = between(layer.cada, 0.2, 8)
  if (every !== undefined) graphic.interval = every
  const size = between(layer.tamano, 0.1, 4)
  if (size !== undefined) graphic.size = size
  const speed = between(layer.velocidad, 0.1, 4)
  if (speed !== undefined) graphic.speed = speed
  // Un texto vacío deja el que trae la pieza.
  const text = typeof layer.texto === 'string' && layer.texto.trim() ? layer.texto : base.text
  return { ...base, text, graphic }
}
