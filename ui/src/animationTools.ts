/**
 * Lo que hacen «Alinear y repartir», «Animar esto» y «Transición entre estados» desde
 * la interfaz. Mide lo elegido, calcula con el modelo y lo aplica como un solo paso de
 * deshacer. El agente hace lo mismo con las mismas cuentas (ver agent/tools-animar.ts).
 */
import { create } from 'zustand'
import { setColorKey, setFxKey } from './model/fxanim'
import { fullPose } from './model/channels'
import { ownPlacement } from './model/links'
import { layerBounds, insideTime, type Bounds, type Frame } from './model/bounds'
import { planificar, ventana, easeDe, type CapaEstado, type CurveEstado, type Estado, type Pareja } from './model/estados'
import { alinear, colocar, escalonar, porUnidades, repartir, unidades, type Alinear, type Box, type Eje, type Forma, type Move, type Orden, type Propuesta } from './model/organizar'
import { withTune } from './model/animtune'
import { setKey } from './model/keyframes'
import type { Clip } from './model/timeline'
import { length } from './model/timeline'
import type { Item } from './model/connected'
import { layerBox } from './media/hittest'
import { textBlock } from './media/titles'
import { commit, player, projectCanvas, useStore } from './store'

export type ModoAnimacion = 'estados' | 'intencion' | 'organizar'

interface DialogState {
  mode: ModoAnimacion | null
  open: (mode: ModoAnimacion) => void
  close: () => void
}

export const useAnimationDialog = create<DialogState>()((set) => ({
  mode: null,
  open: (mode) => set({ mode }),
  close: () => set({ mode: null }),
}))

const state = () => useStore.getState()

/** Las capas visibles que se pueden organizar: textos, formas, piezas, videos y fotos encima. */
export function visualLayers(ids?: number[]): Item[] {
  const chosen = ids ?? state().selection
  return state().items.filter((i) => i.lane > 0 && !i.hidden && !i.cam && (!chosen.length || chosen.includes(i.id)))
}

const frame = (): Frame => projectCanvas()

/** La caja real de una capa en un instante; si no se puede medir (fuera del cursor), se estima. */
export function boundsOf(item: Item, at: number): Bounds {
  const canvas = frame()
  const inside = insideTime(item, item.at, at)
  const real = Math.abs(inside - player.time) < 0.001 ? layerBox(item.id, canvas) : null
  if (real) return real
  const info = state().media[item.mediaId]?.info
  const source = info && info.width > 0 ? { width: info.width, height: info.height } : undefined
  return layerBounds(item, item.at, inside, canvas, source)
}

const boxesOf = (items: Item[]): Box[] => items.map((item) => ({ id: item.id, ...boundsOf(item, player.time) }))

const baseOf = (item: Clip): { x: number; y: number } => (item.title ? { x: item.title.x, y: item.title.y } : { x: 0.5, y: 0.5 })

const typeOf = (item: Item): string => {
  if (item.title?.graphic) return 'pieza'
  if (item.title?.shape) return 'forma'
  if (item.title) return 'texto'
  const info = state().media[item.mediaId]?.info
  return info?.image ? 'foto' : 'video'
}

const capaOf = (item: Item, at: number): CapaEstado => {
  const pose = ownPlacement(item, item.at, insideTime(item, item.at, at))
  const bounds = boundsOf(item, at)
  const title = item.title
  return {
    id: String(item.id),
    nombre: item.name ?? title?.text ?? state().media[item.mediaId]?.info.name ?? typeOf(item),
    tipo: typeOf(item),
    pose: { x: pose.x, y: pose.y, zoom: pose.zoom, rotate: pose.rotate, opacity: pose.opacity },
    width: bounds.width,
    height: bounds.height,
    ...(title ? { color: title.graphic ? title.graphic.colors?.[0] ?? title.color : title.color } : {}),
    ...(title?.shape?.corner !== undefined ? { radio: title.shape.corner } : {}),
    ...(title?.text ? { texto: title.text } : {}),
  }
}

/** Las capas visibles en un segundo. `ids`: solo estas; `group`: solo las de ese grupo. */
export function visibleAt(at: number, ids?: number[], group?: number): Item[] {
  return state().items.filter(
    (i) =>
      i.lane > 0 &&
      !i.hidden &&
      !i.cam &&
      i.at <= at + 0.001 &&
      at < i.at + length(i) - 0.001 &&
      (group === undefined || i.group === group) &&
      (group !== undefined || !ids || !ids.length || ids.includes(i.id)),
  )
}

/** Aplica un cambio a las capas, de una vez y con un solo paso de deshacer. */
export function changeItems(ids: Set<number>, change: (item: Item) => Item): boolean {
  const { clips, items } = state()
  const next = items.map((i) => (ids.has(i.id) ? change(i) : i))
  return commit(clips, { items: next, selection: [...ids], time: player.time })
}

/** El grupo con el que una capa se mueve en bloque; dentro de un grupo abierto, sus capas van sueltas. */
const groupOf = (items: Item[]) => (id: number) => {
  const own = items.find((i) => i.id === id)?.group
  return own === state().openGroup ? undefined : own
}

/** Cuántas cosas hay para organizar: un grupo elegido junto con otras capas cuenta como una. */
export function unitCount(): number {
  const items = visualLayers()
  const loose = items.map((i) => ({ id: i.id, x: 0, y: 0, width: 0, height: 0, rotate: 0 }))
  return unidades(loose, groupOf(items)).length
}

/** Calcula el movimiento de lo elegido (cada grupo entero) y lo aplica como un solo paso, sin cambiar lo elegido. */
function arrange(calculate: (units: Box[]) => Map<number, Move>): void {
  const items = visualLayers()
  if (items.length < 2) return
  const moves = porUnidades(boxesOf(items), groupOf(items), calculate)
  if (!moves.size) return
  const { clips, selection } = state()
  const next = state().items.map((i) => (moves.has(i.id) ? moveItem(asDrawn(i), moves.get(i.id)!.dx, moves.get(i.id)!.dy, player.time) : i))
  commit(clips, { items: next, selection, time: player.time })
}

/**
 * Un texto no se dibuja nunca pegado al borde: si lo guardado queda más allá, se pinta con su margen. Para moverlo lo
 * justo se parte de donde se ve, no de lo guardado.
 */
function asDrawn(item: Item): Item {
  const title = item.title
  // Sujeto por un borde, x ya es ese borde: no hay centro que acercar.
  if (!title || title.shape || title.graphic || title.pin || item.keys?.length) return item
  const canvas = frame()
  const block = textBlock(new OffscreenCanvas(1, 1).getContext('2d')!, title, canvas)
  const held = (value: number, size: number, total: number) => {
    const least = (block.pad + size / 2) / total
    return least <= 0.5 ? Math.max(least, Math.min(1 - least, value)) : value
  }
  return { ...item, title: { ...title, x: held(title.x, block.width, canvas.width), y: held(title.y, block.height, canvas.height) } }
}

/** Alinear lo elegido, entre sus capas o con el cuadro. */
export function alignSelection(how: Alinear, withFrame = false): void {
  arrange((units) => alinear(units, how, withFrame))
}

/** Repartir lo elegido con huecos iguales. */
export function distributeSelection(axis: Eje, withFrame = false): void {
  arrange((units) => repartir(units, axis, withFrame))
}

/** Ordenar lo elegido en fila, en columna o en cuadrícula. */
export function arrangeSelection(shape: Forma, withFrame = false): void {
  arrange((units) => colocar(units, shape, frame(), undefined, withFrame))
}

/** La caja ya movida: se guarda el desplazamiento en claves o en la posición fija. */
export function moveItem(item: Item, dx: number, dy: number, at: number): Item {
  if (!dx && !dy) return item
  const inside = insideTime(item, item.at, at)
  if (item.keys?.length) {
    const source = item.from + (inside - item.at)
    const pose = fullPose(item, source)
    return { ...item, keys: setKey(item.keys, source, { x: pose.x + dx, y: pose.y + dy }, { x: pose.x, y: pose.y, zoom: pose.zoom, rotate: pose.rotate, opacity: pose.opacity }, item.keyEase) }
  }
  if (item.title) return { ...item, title: { ...item.title, x: item.title.x + dx, y: item.title.y + dy } }
  const look = { ...item.look, x: (item.look?.x ?? 0) + dx, y: (item.look?.y ?? 0) + dy }
  return { ...item, look: !look.x && !look.y && look.zoom === undefined && look.rotate === undefined ? undefined : look }
}

/** Escalonar la entrada (y la salida) de lo elegido. */
export function staggerSelection(separationMs: number, order: Orden): void {
  const items = visualLayers()
  if (items.length < 2) return
  const delays = escalonar(boxesOf(items), separationMs, order)
  const ids = new Set(delays.keys())
  changeItems(ids, (item) => {
    const delay = delays.get(item.id) ?? 0
    if (item.title) {
      const title = item.title
      const present = title.animIn ?? 'fade|all|forward'
      return { ...item, title: { ...title, animIn: present, animTune: withTune(title.animTune, 'in', { delay }) } }
    }
    const motion = item.motion?.in ? { ...item.motion.in, delay } : { id: 'up', amount: 0.35, duration: 0.45, ease: 'softout', delay }
    return { ...item, motion: { ...item.motion, in: motion, ...(item.motion?.blur === undefined ? { blur: true } : {}) } }
  })
}

/** Aplica una propuesta de «Animar esto» a lo elegido, con su escalonado. */
export function applyProposal(proposal: Propuesta, separationMs = 60, order: Orden = 'arribaAbajo'): void {
  const items = visualLayers()
  if (!items.length) return
  const delays = escalonar(boxesOf(items), proposal.intencion === 'destacar' ? 0 : separationMs, order)
  const ids = new Set(items.map((i) => i.id))
  changeItems(ids, (item) => {
    const delay = delays.get(item.id) ?? 0
    return applyTo(item, proposal, delay)
  })
}

function applyTo(item: Item, proposal: Propuesta, delay: number): Item {
  if (item.title) {
    const title = { ...item.title }
    const tune = title.animTune
    if (proposal.text.in) {
      title.animIn = proposal.text.in
      title.animTune = withTune(tune, 'in', { delay, ...(proposal.text.curve ? { curve: proposal.text.curve } : {}) })
    }
    if (proposal.text.out) {
      title.animOut = proposal.text.out
      title.animTune = withTune(title.animTune, 'out', { delay, ...(proposal.text.curve ? { curve: proposal.text.curve } : {}) })
    }
    if (proposal.text.loop) title.animLoop = proposal.text.loop
    if (proposal.text.emphasis) {
      title.animEmphasis = proposal.text.emphasis
      title.emphasisAt = undefined
      title.emphasisTime = 1
    }
    return { ...item, title }
  }
  const motion = { ...item.motion }
  if (proposal.move.in) motion.in = { ...proposal.move.in, delay }
  if (proposal.move.out) motion.out = { ...proposal.move.out, delay }
  if (proposal.move.combo) motion.combo = { ...proposal.move.combo }
  if (motion.blur === undefined) motion.blur = true
  return { ...item, motion }
}

export interface StatesOptions {
  at?: number
  desdeSegundo?: number
  hastaSegundo?: number
  duracion?: number
  curva?: CurveEstado
  escalonado?: number
  /** Dos grupos elegidos: A y B. */
  groups?: [number, number]
}

/** Capas de un grupo, en su orden. */
const groupItems = (group: number): Item[] => state().items.filter((i) => i.group === group && i.lane > 0 && !i.hidden)

/**
 * La transición entre dos estados. Con dos grupos elegidos, A y B son sus capas. Si
 * no, A y B son las capas visibles en los dos segundos pedidos.
 */
export function applyStates(options: StatesOptions = {}): { parejas: number; salen: number; entran: number } | null {
  const duration = Math.max(0.05, options.duracion ?? 0.5)
  const stagger = Math.max(0, options.escalonado ?? 0)
  let aItems: Item[]
  let bItems: Item[]
  let cut: number
  if (options.groups) {
    aItems = groupItems(options.groups[0])
    bItems = groupItems(options.groups[1])
    cut = Math.min(...bItems.map((i) => i.at), Infinity)
    if (!aItems.length || !bItems.length || !Number.isFinite(cut)) return null
  } else {
    const from = Math.max(0, options.desdeSegundo ?? player.time)
    cut = Math.max(from + duration, options.hastaSegundo ?? from + duration)
    aItems = visibleAt(from)
    bItems = visibleAt(cut)
    if (!aItems.length || !bItems.length) return null
  }
  const aAt = options.groups ? Math.max(...aItems.map((i) => i.at)) : Math.max(0, options.desdeSegundo ?? player.time)
  const a: Estado = { nombre: 'A', capas: aItems.map((i) => capaOf(i, aAt)) }
  const b: Estado = { nombre: 'B', capas: bItems.map((i) => capaOf(i, cut)) }
  const plan = planificar(a, b, { duracion: duration, curva: options.curva ?? 'suave', escalonado: stagger })
  const ease = easeDe(plan.curva)
  const byId = new Map(aItems.map((i) => [String(i.id), i]))
  const next = state().items.map((item) => {
    const key = String(item.id)
    const parejaIndex = plan.parejas.findIndex((p) => p.desde.id === key)
    if (parejaIndex >= 0) {
      const pareja = plan.parejas[parejaIndex]
      const { desde, hasta } = ventana(plan, parejaIndex)
      const start = Math.max(item.at, cut - duration + desde)
      const end = Math.min(cut, cut - duration + hasta)
      const target = pareja.hasta.pose
      const base = baseOf(item)
      const targetOffset = { x: target.x - base.x, y: target.y - base.y, zoom: target.zoom, rotate: target.rotate, opacity: item.id === Number(pareja.hasta.id) ? target.opacity : 0 }
      const keys = animateTo(item, start, end, targetOffset, ease)
      return withVisual(item, pareja, keys, start, end)
    }
    const leaving = plan.salen.find((s) => s.id === key)
    if (leaving) {
      const index = plan.salen.indexOf(leaving)
      const { desde, hasta } = ventana(plan, index)
      const start = Math.max(item.at, cut - duration + desde)
      const end = Math.min(cut, cut - duration + hasta)
      const target = { x: leaving.pose.x, y: leaving.pose.y + 0.08, zoom: leaving.pose.zoom * 0.86, rotate: leaving.pose.rotate, opacity: 0 }
      return { ...item, keys: animateTo(item, start, end, { x: target.x - baseOf(item).x, y: target.y - baseOf(item).y, zoom: target.zoom, rotate: target.rotate, opacity: 0 }, ease) }
    }
    return item
  })
  // Las que llegan de B: entran desde abajo y con fundido.
  const entered = next.map((item) => {
    const entering = plan.entran.find((s) => s.id === String(item.id))
    if (!entering) return item
    const index = plan.entran.indexOf(entering)
    const { desde } = ventana(plan, index)
    const start = Math.max(item.at, cut + desde)
    const end = Math.min(item.at + length(item), start + duration)
    const pose = baseOf(item)
    return {
      ...item,
      keys: animateTo(item, start, end, { x: entering.pose.x - pose.x, y: entering.pose.y - pose.y, zoom: entering.pose.zoom, rotate: entering.pose.rotate, opacity: entering.pose.opacity }, ease, {
        x: entering.pose.x - pose.x,
        y: entering.pose.y - pose.y + 0.08,
        zoom: entering.pose.zoom * 0.86,
        rotate: entering.pose.rotate,
        opacity: 0,
      }),
    }
  })
  commit(state().clips, { items: entered, selection: [...byId.keys()].map(Number), time: player.time })
  return { parejas: plan.parejas.length, salen: plan.salen.length, entran: plan.entran.length }
}

/** Deja la capa en su sitio en `end`, partiendo de como está en `start`. */
function animateTo(
  item: Item,
  start: number,
  end: number,
  change: { x: number; y: number; zoom: number; rotate: number; opacity: number },
  ease: 'smooth' | 'linear' | 'brake' | 'speed' | 'back' | 'bounce' | 'elastic',
  from?: { x: number; y: number; zoom: number; rotate: number; opacity: number },
): Clip['keys'] {
  const at = (timeline: number) => item.from + Math.max(0, Math.min(length(item), timeline - item.at))
  const a = at(start)
  const b = at(end)
  let keys = item.keys ?? []
  if (from) keys = setKey(keys, a, from, { x: 0, y: 0, zoom: 1, rotate: 0, opacity: 1 }, ease)
  else {
    const pose = fullPose(item, a)
    keys = setKey(keys, a, { x: pose.x, y: pose.y, zoom: pose.zoom, rotate: pose.rotate, opacity: pose.opacity }, { x: 0, y: 0, zoom: 1, rotate: 0, opacity: 1 }, ease)
  }
  keys = setKey(keys, b, change, { x: 0, y: 0, zoom: 1, rotate: 0, opacity: 1 }, ease)
  return keys
}

/** Colores y esquinas de una pareja, animados con claves normales. */
function withVisual(item: Item, pareja: Pareja, keys: Clip['keys'], start: number, end: number): Item {
  let next: Item = { ...item, keys }
  if (!item.title) return next
  const title = { ...item.title }
  if (pareja.colorCambia) {
    const target = pareja.hasta.color
    if (target) {
      const param = title.graphic ? 'accent' : 'color'
      const from = (param === 'accent' ? title.graphic?.colors?.[0] : title.color) || target
      const at = (timeline: number) => item.from + Math.max(0, Math.min(length(item), timeline - item.at))
      const track = setColorKey(setColorKey(title.colorKeys?.[param], at(start), from), at(end), target)
      title.colorKeys = { ...title.colorKeys, [param]: track }
    }
  }
  if (pareja.radioCambia && title.shape && pareja.hasta.radio !== undefined) {
    const at = (timeline: number) => item.from + Math.max(0, Math.min(length(item), timeline - item.at))
    const track = setFxKey(setFxKey(title.propKeys?.['shape.corner'], at(start), title.shape.corner ?? 0), at(end), pareja.hasta.radio)
    title.propKeys = { ...title.propKeys, 'shape.corner': track }
  }
  next = { ...next, title }
  return next
}

/** ¿Hay dos grupos elegidos en la selección? */
export function twoGroups(): [number, number] | null {
  const selection = state().selection
  const groups = [...new Set(state().items.filter((i) => selection.includes(i.id) && i.group).map((i) => i.group!))]
  return groups.length === 2 ? [groups[0], groups[1]] : null
}
