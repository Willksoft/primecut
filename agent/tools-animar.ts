/**
 * Órdenes de animación del agente: organizar capas (alinear, repartir y escalonar),
 * «Animar esto» y la transición entre estados. Usa el mismo modelo que la interfaz
 * (ui/src/model/organizar.ts y estados.ts), así salen los mismos fotogramas clave.
 */
import { ownPlacement } from '../ui/src/model/links.ts'
import { fullPose } from '../ui/src/model/channels.ts'
import { layerBounds, insideTime, type Frame } from '../ui/src/model/bounds.ts'
import { alinear, colocar, escalonar, porUnidades, propuestas, repartir, unidades, type Alinear, type Box, type Eje, type Forma, type Intencion, type Move, type Orden, type Propuesta } from '../ui/src/model/organizar.ts'
import { easeDe, planificar, type CapaEstado, type CurveEstado } from '../ui/src/model/estados.ts'
import { setColorKey, setFxKey } from '../ui/src/model/fxanim.ts'
import { setKey } from '../ui/src/model/keyframes.ts'
import { withTune } from '../ui/src/model/animtune.ts'
import { length, nextId, sourceAt, type Clip } from '../ui/src/model/timeline.ts'
import type { Item } from '../ui/src/model/connected.ts'
import { TITLE } from '../ui/src/model/title.ts'
import { ADJUSTMENT } from '../ui/src/model/fx.ts'
import * as core from './core.ts'
import { find } from './layers-common.ts'
import { videoInfo } from './video.ts'
import { boolean, edit, fail, list, mixedOrObjects, num, number, objects, optNum, optOneOf, optStr, optStrings, project, str, string, type Args, type Tool } from './toolkit.ts'

const refs = (value: unknown, name: string): (number | string)[] => {
  if (value === undefined) return []
  if (!Array.isArray(value) || !value.every((v) => typeof v === 'number' || typeof v === 'string')) fail(`«${name}» es una lista de números o nombres de capa.`)
  return value as (number | string)[]
}

const frameOf = (s: core.Session): Frame => {
  const known = core.SIZES[s.format]
  if (known) return { width: known[0], height: known[1] }
  const first = s.clips.map((c) => c.mediaId).find((id) => id !== TITLE && id !== ADJUSTMENT)
  const size = first ? sizeOf(first) : undefined
  return size ?? { width: 1920, height: 1080 }
}

const sizes = new Map<string, { width: number; height: number } | null>()
/** Medidas de un archivo; se recuerdan para no preguntar dos veces. Null si no se pudo. */
function sizeOf(mediaId: string): { width: number; height: number } | undefined {
  if (mediaId === TITLE || mediaId === ADJUSTMENT) return undefined
  if (sizes.has(mediaId)) return sizes.get(mediaId) ?? undefined
  try {
    const info = videoInfo(mediaId)
    const size = { width: info.ancho, height: info.alto }
    sizes.set(mediaId, size)
    return size
  } catch {
    // Un archivo que ya no está no impide organizar: se toma el cuadro entero.
    sizes.set(mediaId, null)
    return undefined
  }
}

const boundsOf = (s: core.Session, item: Item, at: number): Box => {
  const frame = frameOf(s)
  return { id: item.id, ...layerBounds(item, item.at, insideTime(item, item.at, at), frame, sizeOf(item.mediaId)) }
}

const chosen = (s: core.Session, given: (number | string)[]): Item[] => {
  if (given.length) return given.map((ref) => find(s, ref))
  return core.ordered(s).filter((i) => i.lane > 0 && !i.hidden && !i.cam)
}

const typeOf = (s: core.Session, item: Item): string => {
  if (item.title?.graphic) return 'pieza'
  if (item.title?.shape) return 'forma'
  if (item.title) return 'texto'
  return s.media.includes(item.mediaId) && /\.(png|webp|avif|jpe?g|gif|tiff?|heic|heif)$/i.test(item.mediaId) ? 'foto' : 'video'
}

const capaOf = (s: core.Session, item: Item, at: number): CapaEstado => {
  const pose = ownPlacement(item, item.at, insideTime(item, item.at, at))
  const bounds = boundsOf(s, item, at)
  return {
    id: String(item.id),
    nombre: item.name ?? item.title?.text ?? item.mediaId.split(/[\\/]/).pop() ?? typeOf(s, item),
    tipo: typeOf(s, item),
    pose: { x: pose.x, y: pose.y, zoom: pose.zoom, rotate: pose.rotate, opacity: pose.opacity },
    width: bounds.width,
    height: bounds.height,
    ...(item.title ? { color: item.title.graphic ? item.title.graphic.colors?.[0] ?? item.title.color : item.title.color } : {}),
    ...(item.title?.shape?.corner !== undefined ? { radio: item.title.shape.corner } : {}),
    ...(item.title?.text ? { texto: item.title.text } : {}),
  }
}

const baseOf = (item: Clip) => (item.title ? { x: item.title.x, y: item.title.y } : { x: 0.5, y: 0.5 })

/** Mueve una capa como en la interfaz: claves si ya se movía; si no, su posición fija. */
function shift(s: core.Session, item: Item, dx: number, dy: number, at: number): void {
  if (!dx && !dy) return
  const inside = insideTime(item, item.at, at)
  if (item.keys?.length) {
    const source = sourceAt(item, inside - item.at)
    const pose = fullPose(item, source)
    item.keys = setKey(item.keys, source, { x: pose.x + dx, y: pose.y + dy }, { x: pose.x, y: pose.y, zoom: pose.zoom, rotate: pose.rotate, opacity: pose.opacity }, item.keyEase)
    return
  }
  if (item.title) {
    item.title = { ...item.title, x: item.title.x + dx, y: item.title.y + dy }
    return
  }
  const look = { ...item.look, x: (item.look?.x ?? 0) + dx, y: (item.look?.y ?? 0) + dy }
  item.look = !look.x && !look.y && look.zoom === undefined && look.rotate === undefined ? undefined : look
}

/** Mueve las capas según la cuenta (alinear, repartir u ordenar); las de un mismo grupo van en bloque. */
function arrange(s: core.Session, items: Item[], calculate: (units: Box[]) => Map<number, Move>): number {
  const moves = porUnidades(items.map((i) => boundsOf(s, i, i.at)), groupOf(items), calculate)
  for (const item of items) {
    const move = moves.get(item.id)
    if (move) shift(s, item, move.dx, move.dy, item.at)
  }
  return moves.size
}

const groupOf = (items: Item[]) => (id: number) => items.find((i) => i.id === id)?.group

function stagger(s: core.Session, items: Item[], separation: number, order: Orden): void {
  const delays = escalonar(items.map((i) => boundsOf(s, i, i.at)), separation, order)
  for (const item of items) {
    const delay = delays.get(item.id) ?? 0
    if (item.title) {
      item.title = {
        ...item.title,
        animIn: item.title.animIn ?? 'fade|all|forward',
        animTune: withTune(item.title.animTune, 'in', { delay }),
      }
    } else {
      const move = item.motion?.in ? { ...item.motion.in, delay } : { id: 'up', amount: 0.35, duration: 0.45, ease: 'softout', delay }
      item.motion = { ...item.motion, in: move, ...(item.motion?.blur === undefined ? { blur: true } : {}) }
    }
  }
}

function animateIntent(s: core.Session, items: Item[], intention: Intencion, separation: number, order: Orden, proposalId?: string): string {
  const list = propuestas(intention)
  const proposal: Propuesta = (proposalId ? list.find((p) => p.id === proposalId) : undefined) ?? list[0]
  const delays = escalonar(items.map((i) => boundsOf(s, i, i.at)), intention === 'destacar' ? 0 : separation, order)
  for (const item of items) {
    const delay = delays.get(item.id) ?? 0
    if (item.title) {
      const title = { ...item.title }
      if (proposal.text.in) {
        title.animIn = proposal.text.in
        title.animTune = withTune(title.animTune, 'in', { delay, ...(proposal.text.curve ? { curve: proposal.text.curve } : {}) })
      }
      if (proposal.text.out) {
        title.animOut = proposal.text.out
        title.animTune = withTune(title.animTune, 'out', { delay, ...(proposal.text.curve ? { curve: proposal.text.curve } : {}) })
      }
      if (proposal.text.loop) title.animLoop = proposal.text.loop
      if (proposal.text.emphasis) title.animEmphasis = proposal.text.emphasis
      item.title = title
    } else {
      const motion = { ...item.motion }
      if (proposal.move.in) motion.in = { ...proposal.move.in, delay }
      if (proposal.move.out) motion.out = { ...proposal.move.out, delay }
      if (proposal.move.combo) motion.combo = { ...proposal.move.combo }
      if (motion.blur === undefined) motion.blur = true
      item.motion = motion
    }
  }
  return proposal.nombre
}

/** La caja de un estado, para emparejar y para la transición. */
interface StateItem {
  item: Item
  capa: CapaEstado
}

const visible = (s: core.Session, at: number): StateItem[] =>
  core
    .ordered(s)
    .filter((i) => i.lane > 0 && !i.hidden && !i.cam && i.at <= at + 0.001 && at < i.at + length(i) - 0.001)
    .map((item) => ({ item, capa: capaOf(s, item, at) }))

const sourceAtTimeline = (item: Item, time: number) => sourceAt(item, Math.max(0, Math.min(length(item), time - item.at)))

function animateLayer(
  item: Item,
  from: number,
  to: number,
  target: { x: number; y: number; zoom: number; rotate: number; opacity: number },
  ease: 'smooth' | 'linear' | 'brake' | 'speed' | 'back' | 'bounce' | 'elastic',
  origin?: { x: number; y: number; zoom: number; rotate: number; opacity: number },
): void {
  const a = sourceAtTimeline(item, from)
  const b = sourceAtTimeline(item, to)
  let keys = item.keys ?? []
  if (origin) keys = setKey(keys, a, origin, { x: 0, y: 0, zoom: 1, rotate: 0, opacity: 1 }, ease)
  else {
    const pose = fullPose(item, a)
    keys = setKey(keys, a, { x: pose.x, y: pose.y, zoom: pose.zoom, rotate: pose.rotate, opacity: pose.opacity }, { x: 0, y: 0, zoom: 1, rotate: 0, opacity: 1 }, ease)
  }
  keys = setKey(keys, b, target, { x: 0, y: 0, zoom: 1, rotate: 0, opacity: 1 }, ease)
  item.keys = keys
  item.keyEase = ease
}

function transition(s: core.Session, a: StateItem[], b: StateItem[], cut: number, duration: number, curve: CurveEstado, stagger: number): { parejas: number; salen: number; entran: number } {
  const plan = planificar({ nombre: 'A', capas: a.map((x) => x.capa) }, { nombre: 'B', capas: b.map((x) => x.capa) }, { duracion: duration, curva: curve, escalonado: stagger })
  const ease = easeDe(curve)
  for (const [index, pareja] of plan.parejas.entries()) {
    const from = a.find((x) => String(x.item.id) === pareja.desde.id)?.item
    if (!from) continue
    const delay = index * stagger
    const start = Math.max(from.at, cut - duration + delay)
    const end = Math.min(from.at + length(from), cut)
    const base = baseOf(from)
    const target = { x: pareja.hasta.pose.x - base.x, y: pareja.hasta.pose.y - base.y, zoom: pareja.hasta.pose.zoom, rotate: pareja.hasta.pose.rotate, opacity: pareja.desde.id === pareja.hasta.id ? pareja.hasta.pose.opacity : 0 }
    animateLayer(from, start, end, target, ease)
    if (pareja.colorCambia && from.title) {
      const param = from.title.graphic ? 'accent' : 'color'
      const before = (param === 'accent' ? from.title.graphic?.colors?.[0] : from.title.color) ?? pareja.hasta.color ?? '#ffffff'
      const at = sourceAtTimeline(from, start)
      const endAt = sourceAtTimeline(from, end)
      const track = setColorKey(setColorKey(from.title.colorKeys?.[param], at, before), endAt, pareja.hasta.color ?? before)
      from.title = { ...from.title, colorKeys: { ...from.title.colorKeys, [param]: track } }
    }
    if (pareja.radioCambia && from.title?.shape && pareja.hasta.radio !== undefined) {
      const at = sourceAtTimeline(from, start)
      const endAt = sourceAtTimeline(from, end)
      const track = setFxKey(setFxKey(from.title.propKeys?.['shape.corner'], at, from.title.shape.corner ?? 0), endAt, pareja.hasta.radio)
      from.title = { ...from.title, propKeys: { ...from.title.propKeys, 'shape.corner': track } }
    }
  }
  for (const [index, leaving] of plan.salen.entries()) {
    const item = a.find((x) => x.capa.id === leaving.id)?.item
    if (!item) continue
    const start = Math.max(item.at, cut - duration + index * stagger)
    const end = Math.min(item.at + length(item), cut)
    const base = baseOf(item)
    animateLayer(item, start, end, { x: leaving.pose.x - base.x, y: leaving.pose.y - base.y + 0.08, zoom: leaving.pose.zoom * 0.86, rotate: leaving.pose.rotate, opacity: 0 }, ease)
  }
  for (const [index, entering] of plan.entran.entries()) {
    const item = b.find((x) => x.capa.id === entering.id)?.item
    if (!item) continue
    const start = Math.max(item.at, cut + index * stagger)
    const end = Math.min(item.at + length(item), start + duration)
    const base = baseOf(item)
    animateLayer(item, start, end, { x: entering.pose.x - base.x, y: entering.pose.y - base.y, zoom: entering.pose.zoom, rotate: entering.pose.rotate, opacity: entering.pose.opacity }, ease, {
      x: entering.pose.x - base.x,
      y: entering.pose.y - base.y + 0.08,
      zoom: entering.pose.zoom * 0.86,
      rotate: entering.pose.rotate,
      opacity: 0,
    })
  }
  return { parejas: plan.parejas.length, salen: plan.salen.length, entran: plan.entran.length }
}

type Target = { x?: number; y?: number; zoom?: number; rotate?: number; opacity?: number; color?: string; radio?: number; text?: string }
type TargetList = { capa: number | string; cambio: Target }[]

function readTargets(value: unknown): TargetList {
  if (value === undefined) return []
  if (Array.isArray(value)) {
    return value.map((raw, i) => {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) fail(`«estadoB» es una lista de { capa, x, y, escala, giro, opacidad, color, radio, texto }.`)
      const given = raw as Record<string, unknown>
      const capa = typeof given.capa === 'number' || typeof given.capa === 'string' ? given.capa : fail(`En «estadoB»[${i}] falta «capa»: su número o su nombre.`)
      return { capa, cambio: readTarget(given) }
    })
  }
  if (typeof value === 'object' && value !== null) {
    return Object.entries(value as Record<string, unknown>).map(([capa, raw]) => {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) fail(`«estadoB» es { "nombre de capa": { x, y, escala, giro, opacidad, color, radio, texto } }.`)
      return { capa, cambio: readTarget(raw as Record<string, unknown>) }
    })
  }
  return fail('«estadoB» es una lista de cambios por capa, o un objeto por nombre de capa.') as never
}

function readTarget(given: Record<string, unknown>): Target {
  const num = (name: string) => (given[name] === undefined ? undefined : optNum(given[name], `estadoB.${name}`))
  const color = typeof given.color === 'string' ? given.color : undefined
  if (color !== undefined && !/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(color)) fail('En «estadoB», «color» usa #rrggbb.')
  return {
    x: num('x'),
    y: num('y'),
    zoom: num('escala') ?? num('zoom'),
    rotate: num('giro'),
    opacity: num('opacidad'),
    color,
    radio: num('radio'),
    text: typeof given.texto === 'string' ? given.texto : undefined,
  }
}

export const TOOLS_ANIMAR: Tool[] = [
  {
    name: 'primecut_organizar',
    description:
      'Organiza las capas de un proyecto: alinear (izquierda, centro, derecha, arriba, medio, abajo), repartir en horizontal o vertical, ordenar en fila, columna o cuadrícula, escalonar sus entradas y «Animar esto» (aparecer, destacar, salir) con tres propuestas hechas con las animaciones y curvas que ya existen. Las capas de un mismo grupo se mueven en bloque.',
    properties: {
      proyecto: project,
      capas: { type: 'array', items: { anyOf: [{ type: 'number' }, { type: 'string' }] }, description: 'Capas por número (primecut_ver) o nombre; sin ellas, todas las de encima visibles' },
      accion: { type: 'string', enum: ['alinear', 'repartir', 'ordenar', 'escalonar', 'animar'], description: 'Qué hacer' },
      alinear: { type: 'string', enum: ['izquierda', 'centro', 'derecha', 'arriba', 'medio', 'abajo'], description: 'Con accion alinear: hacia dónde' },
      con: { type: 'string', enum: ['capas', 'cuadro'], description: 'Alinear, repartir u ordenar entre las capas (por defecto) o con el cuadro' },
      repartir: { type: 'string', enum: ['horizontal', 'vertical'], description: 'Con accion repartir: el eje' },
      forma: { type: 'string', enum: ['fila', 'columna', 'cuadricula'], description: 'Con accion ordenar: cómo colocarlas' },
      hueco: number('Con ordenar: espacio entre capas, en fracciones del lado corto del cuadro (0,03 por defecto)'),
      separacion: number('Con escalonar o animar: milisegundos entre una capa y la siguiente (60 por defecto)'),
      orden: { type: 'string', enum: ['arribaAbajo', 'izquierdaDerecha', 'alReves', 'centro', 'orden'], description: 'Orden del escalonado' },
      intencion: { type: 'string', enum: ['aparecer', 'destacar', 'salir'], description: 'Con animar: qué se quiere conseguir' },
      propuesta: { type: 'string', description: 'Con animar: id de una de las tres propuestas (cascada, suave, abajo-suave, latido, golpe, flotar, abajo, encoger, desvanecer)' },
    },
    required: ['proyecto'],
    run: (a: Args) =>
      edit(str(a.proyecto, 'proyecto'), (s) => {
        const items = chosen(s, refs(a.capas, 'capas'))
        if (!items.length) fail('No hay capas que organizar.')
        const action = optOneOf(a.accion, ['alinear', 'repartir', 'ordenar', 'escalonar', 'animar'] as const, 'accion') ?? (a.intencion ? 'animar' : a.alinear ? 'alinear' : a.repartir ? 'repartir' : a.forma ? 'ordenar' : 'escalonar')
        const toFrame = a.con === 'cuadro'
        if (action === 'alinear') {
          if (items.length < 2) fail('Para alinear hacen falta dos capas o más.')
          const how = optOneOf(a.alinear, ['izquierda', 'centro', 'derecha', 'arriba', 'medio', 'abajo'] as const, 'alinear') ?? 'izquierda'
          const moved = arrange(s, items, (units) => alinear(units, how as Alinear, toFrame))
          return { accion: 'alinear', alinear: how, capas: items.map((i) => core.ordered(s).indexOf(i) + 1), movidas: moved }
        }
        if (action === 'repartir') {
          const units = unidades(items.map((i) => boundsOf(s, i, i.at)), groupOf(items)).length
          if (units < (toFrame ? 2 : 3)) fail('Para repartir hacen falta tres capas o más (con «con: cuadro», dos).')
          const axis = (optOneOf(a.repartir, ['horizontal', 'vertical'] as const, 'repartir') ?? 'horizontal') as Eje
          return { accion: 'repartir', repartir: axis, movidas: arrange(s, items, (boxes) => repartir(boxes, axis, toFrame)) }
        }
        if (action === 'ordenar') {
          if (items.length < 2) fail('Para ordenar hacen falta dos capas o más.')
          const shape = (optOneOf(a.forma, ['fila', 'columna', 'cuadricula'] as const, 'forma') ?? 'fila') as Forma
          const gap = optNum(a.hueco, 'hueco')
          return { accion: 'ordenar', forma: shape, movidas: arrange(s, items, (boxes) => colocar(boxes, shape, frameOf(s), gap, toFrame)) }
        }
        if (action === 'animar') {
          const intention = (optOneOf(a.intencion, ['aparecer', 'destacar', 'salir'] as const, 'intencion') ?? 'aparecer') as Intencion
          const order = (optOneOf(a.orden, ['arribaAbajo', 'izquierdaDerecha', 'alReves', 'centro', 'orden'] as const, 'orden') ?? 'arribaAbajo') as Orden
          const proposal = animateIntent(s, items, intention, optNum(a.separacion, 'separacion') ?? 60, order, optStr(a.propuesta, 'propuesta'))
          return { accion: 'animar', intencion: intention, propuesta: proposal, capas: items.length }
        }
        const order = (optOneOf(a.orden, ['arribaAbajo', 'izquierdaDerecha', 'alReves', 'centro', 'orden'] as const, 'orden') ?? 'arribaAbajo') as Orden
        stagger(s, items, optNum(a.separacion, 'separacion') ?? 60, order)
        return { accion: 'escalonar', separacion: optNum(a.separacion, 'separacion') ?? 60, orden: order, capas: items.length }
      }),
  },
  {
    name: 'primecut_estados',
    description:
      'Transición entre dos estados como Smart Animate: empareja las capas por nombre (o por tipo y parecido) y deja fotogramas clave normales con posición, tamaño, giro, opacidad, color, esquinas y texto. Usa dos grupos (grupos), dos segundos (desde y hasta) o describe el estado B como cambios por capa (estadoB). Con «intencion», en vez de una transición aplica una propuesta de «Animar esto».',
    properties: {
      proyecto: project,
      capas: { type: 'array', items: { anyOf: [{ type: 'number' }, { type: 'string' }] }, description: 'Capas del estado A (por número o nombre); sin ellas, todas las visibles' },
      desde: number('Segundo del estado A (por defecto, el principio de cada capa)'),
      hasta: number('Segundo del estado B; sin él, desde + duración'),
      duracion: number('Segundos que dura la conversión (0,5 por defecto)'),
      curva: { type: 'string', enum: ['suave', 'constante', 'frena', 'arranca', 'resorte', 'rebote', 'elastica'], description: 'Cómo llega a su sitio' },
      escalonado: number('Milisegundos entre una capa y la siguiente'),
      grupos: { type: 'array', items: { type: 'number' }, description: 'Dos números de grupo: [A, B]' },
      estadoB: { type: 'object', description: 'Cambios del estado B por capa: { "nombre o número": { x, y, escala, giro, opacidad, color, radio, texto } }. También vale un texto JSON con la lista [{capa, …}].' },
      intencion: { type: 'string', enum: ['aparecer', 'destacar', 'salir'], description: 'En vez de una transición: aplicar «Animar esto»' },
      propuesta: string('Con intencion: id de la propuesta'),
      separacion: number('Con intencion: milisegundos entre capas'),
      orden: { type: 'string', enum: ['arribaAbajo', 'izquierdaDerecha', 'alReves', 'centro', 'orden'], description: 'Con intencion: orden del escalonado' },
    },
    required: ['proyecto'],
    run: (a: Args) =>
      edit(str(a.proyecto, 'proyecto'), (s) => {
        const items = chosen(s, refs(a.capas, 'capas'))
        const intention = optOneOf(a.intencion, ['aparecer', 'destacar', 'salir'] as const, 'intencion')
        if (intention) {
          const order = (optOneOf(a.orden, ['arribaAbajo', 'izquierdaDerecha', 'alReves', 'centro', 'orden'] as const, 'orden') ?? 'arribaAbajo') as Orden
          const proposal = animateIntent(s, items, intention, optNum(a.separacion, 'separacion') ?? 60, order, optStr(a.propuesta, 'propuesta'))
          return { intencion: intention, propuesta: proposal, capas: items.length }
        }
        const duration = Math.max(0.05, optNum(a.duracion, 'duracion') ?? 0.5)
        const curve = (optOneOf(a.curva, ['suave', 'constante', 'frena', 'arranca', 'resorte', 'rebote', 'elastica'] as const, 'curva') ?? 'suave') as CurveEstado
        const staggerMs = Math.max(0, optNum(a.escalonado, 'escalonado') ?? 0)
        const targets = readTargets(a.estadoB)
        if (targets.length) {
          const from = Math.max(0, optNum(a.desde, 'desde') ?? Math.min(...items.map((i) => i.at)))
          let matched = 0
          for (const target of targets) {
            const item = find(s, target.capa)
            const inside = insideTime(item, item.at, from)
            const base = baseOf(item)
            const pose = ownPlacement(item, item.at, inside)
            const change = target.cambio
            const end = Math.min(item.at + length(item), from + duration)
            const to = {
              x: (change.x ?? pose.x) - base.x,
              y: (change.y ?? pose.y) - base.y,
              zoom: change.zoom ?? pose.zoom,
              rotate: change.rotate ?? pose.rotate,
              opacity: change.opacity ?? pose.opacity,
            }
            animateLayer(item, Math.max(item.at, from), end, to, easeDe(curve))
            if (change.color && item.title) {
              const param = item.title.graphic ? 'accent' : 'color'
              const before = (param === 'accent' ? item.title.graphic?.colors?.[0] : item.title.color) ?? change.color
              const track = setColorKey(setColorKey(item.title.colorKeys?.[param], sourceAtTimeline(item, from), before), sourceAtTimeline(item, end), change.color)
              item.title = { ...item.title, colorKeys: { ...item.title.colorKeys, [param]: track } }
            }
            if (change.radio !== undefined && item.title?.shape) {
              const track = setFxKey(setFxKey(item.title.propKeys?.['shape.corner'], sourceAtTimeline(item, from), item.title.shape.corner ?? 0), sourceAtTimeline(item, end), change.radio)
              item.title = { ...item.title, propKeys: { ...item.title.propKeys, 'shape.corner': track } }
            }
            if (change.text !== undefined && item.title && change.text !== item.title.text) {
              // El texto no se interpola: se cruza una copia con el texto nuevo.
              const copy: Item = { ...item, id: nextId(), title: { ...item.title, text: change.text, colorKeys: undefined, propKeys: undefined }, keys: undefined }
              const start = Math.max(item.at, from + duration / 2)
              animateLayer(copy, start, Math.min(copy.at + length(copy), from + duration), to, easeDe(curve), { x: to.x, y: to.y, zoom: to.zoom, rotate: to.rotate, opacity: 0 })
              copy.title = { ...copy.title!, x: base.x, y: base.y }
              animateLayer(item, Math.max(item.at, from), start, { x: to.x, y: to.y, zoom: to.zoom, rotate: to.rotate, opacity: 0 }, easeDe(curve))
              s.items.push(copy)
              matched++
              continue
            }
            matched++
          }
          return { estadoB: matched, duracion: duration, curva: curve }
        }
        const groups = Array.isArray(a.grupos) && a.grupos.length === 2 ? (a.grupos as unknown[]).map((g) => num(g, 'grupos')) : null
        let aItems: StateItem[]
        let bItems: StateItem[]
        let cut: number
        if (groups) {
          aItems = core.ordered(s).filter((i) => i.group === groups[0] && i.lane > 0 && !i.hidden).map((item) => ({ item, capa: capaOf(s, item, item.at) }))
          bItems = core.ordered(s).filter((i) => i.group === groups[1] && i.lane > 0 && !i.hidden).map((item) => ({ item, capa: capaOf(s, item, item.at) }))
          cut = Math.min(...bItems.map((x) => x.item.at), Infinity)
          if (!aItems.length || !bItems.length || !Number.isFinite(cut)) fail('Los dos grupos tienen que tener capas visibles.')
        } else {
          const from = Math.max(0, optNum(a.desde, 'desde') ?? items[0]?.at ?? 0)
          cut = Math.max(from + duration, optNum(a.hasta, 'hasta') ?? from + duration)
          aItems = visible(s, from).filter((x) => !items.length || items.includes(x.item))
          bItems = visible(s, cut)
          if (!aItems.length || !bItems.length) fail('No hay capas visibles en esos dos segundos.')
        }
        return transition(s, aItems, bItems, cut, duration, curve, staggerMs / 1000)
      }),
  },
]

// Lectores para que el compilador sepa que existen (los usa el servidor al validar el esquema).
void list
void objects
void mixedOrObjects
void boolean
void optStrings

