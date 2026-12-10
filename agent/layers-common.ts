import type { Origin } from '../ui/src/model/animtune.ts'
import type { Item } from '../ui/src/model/connected.ts'
import { ADJUSTMENT } from '../ui/src/model/fx.ts'
import type { ColorParam, FxParam, FxTrack } from '../ui/src/model/fxanim.ts'
import type { KeyEase, Keyframe } from '../ui/src/model/keyframes.ts'
import type { FxId, LayerFx } from '../ui/src/model/layerfx.ts'
import type { Material, MaterialKind } from '../ui/src/model/material.ts'
import type { Slot } from '../ui/src/model/motion.ts'
import { shapedPath, smoothPaths, withPath, type PathShape } from '../ui/src/model/paths.ts'
import type { Handle, PathKey, PenPoint } from '../ui/src/model/pen.ts'
import { LIMITE_TEXTO_AJUSTE } from '../ui/src/model/ownpiece-types.ts'
import { propsFor, trackOf, withExpression, withTrack, withValue, type Prop } from '../ui/src/model/props.ts'
import { TAGS } from '../ui/src/model/tags.ts'
import { length, offsetOf, sourceAt } from '../ui/src/model/timeline.ts'
import * as core from './core.ts'

export type Spec = Record<string, unknown>

export const fail = (message: string): never => {
  throw new core.UsageError(message)
}

/**
 * Los ajustes de texto de una pieza propia se guardan con 500 caracteres como mucho: uno más largo se cortaría sin
 * avisar (en una lista de claves se perdían las últimas y la flor desaparecía). Mejor decirlo antes de guardar.
 */
export function sinTextosLargos(valores: Record<string, unknown>, que: string): void {
  for (const [nombre, valor] of Object.entries(valores)) {
    if (typeof valor === 'string' && valor.length > LIMITE_TEXTO_AJUSTE) {
      fail(`«${que}.${nombre}» tiene ${valor.length} caracteres y un ajuste de texto guarda ${LIMITE_TEXTO_AJUSTE}: se cortaría y perdería lo del final. Quita lo que sobra (en una lista de claves, las que caen en línea recta entre sus vecinas) o acórtalo.`)
    }
  }
}
export const round = (v: number) => Math.round(v * 10000) / 10000

export const number = (value: unknown, name: string): number => (typeof value === 'number' && Number.isFinite(value) ? value : fail(`«${name}» tiene que ser un número.`))
/** Un objeto de la descripción (una máscara, un recorte…): cualquier otra cosa es un error de uso. */
export const record = (value: unknown, name: string): Spec => (typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Spec) : fail(`«${name}» tiene que ser un objeto.`))
export const optWord = (value: unknown, name: string): string | undefined => (value === undefined ? undefined : word(value, name))
export const optNumber = (value: unknown, name: string): number | undefined => (value === undefined ? undefined : number(value, name))
export const word = (value: unknown, name: string): string => (typeof value === 'string' ? value : fail(`«${name}» tiene que ser un texto.`))
export const color = (value: unknown, name: string): string =>
  typeof value === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value) ? value : fail(`«${name}»: usa un color #rrggbb (o #rrggbbaa).`)

/** Paints de relleno: los de la aplicación, con su nombre aquí. */
export const PAINTS: Record<string, string> = { degradado: 'angulo', angulo: 'angulo', radial: 'radial', esfera: 'esfera', marmol: 'marmol', cristal: 'cristal' }
export const EASES: Record<string, KeyEase> = {
  suave: 'smooth', constante: 'linear', frena: 'brake', arranca: 'speed', vuelve: 'back', muelle: 'elastic', rebota: 'bounce', mantener: 'hold',
  smooth: 'smooth', linear: 'linear', brake: 'brake', speed: 'speed', back: 'back', elastic: 'elastic', bounce: 'bounce', hold: 'hold',
}
export const ALIGN: Record<string, 'left' | 'center' | 'right' | 'justify'> = { izquierda: 'left', centro: 'center', derecha: 'right', justificar: 'justify' }
export const ANCHORS_ES: Record<string, Origin> = { centro: 'center', arriba: 'top', abajo: 'bottom', izquierda: 'left', derecha: 'right', arribaIzquierda: 'top-left', arribaDerecha: 'top-right', abajoIzquierda: 'bottom-left', abajoDerecha: 'bottom-right' }
export const FX_NAMES: Record<string, FxId> = { resplandor: 'glow', sombra: 'shadow', desenfoque: 'blur', brillo: 'brightness', contraste: 'contrast', saturacion: 'saturation', tono: 'hue' }
export const TRACKS: Record<string, FxParam> = {
  desenfoque: 'blur', brillo: 'brightness', contraste: 'contrast', saturacion: 'saturation', tono: 'hue',
  resplandor: 'glow.size', sombra: 'shadow.size', sombraX: 'shadow.x', sombraY: 'shadow.y',
}
export const COLORS: Record<string, ColorParam> = { color: 'color', color2: 'color2', acento: 'accent', resplandor: 'glow.color', sombra: 'shadow.color' }
export const START: Required<LayerFx> = {
  glow: { color: '#ff7a18', size: 0.025, strength: 2 }, shadow: { color: '#000000', size: 0.02, x: 0, y: 0.012 },
  blur: 0, brightness: 0, contrast: 0, saturation: 0, hue: 0,
}

export const MATERIALS: Record<string, MaterialKind> = { metal: 'metal', cristal: 'glass', liquido: 'liquid', iridiscente: 'iridescent', desenfocado: 'frost', borde: 'edge', manchas: 'aura', degradado: 'gradient', orbe: 'orb' }
/** Nombre aquí → campo del material. */
export const MATERIAL_NUMBERS: Record<string, keyof Material> = {
  relieve: 'depth', reflejos: 'shine', luz: 'angle', movimiento: 'speed', grano: 'grain', cepillado: 'brush', desenfoque: 'frost', refraccion: 'refraction', interior: 'inside', adaptar: 'adapt',
}

/** «recorrido» con nombre → la forma de los tiradores. */
export const PATHS: Record<string, PathShape | 'smooth'> = { recta: 'straight', curva: 'arc', curva2: 'arc2', ese: 'wave', suave: 'smooth' }

const COMMON = ['trayecto', 'orientar', 'desenfoqueDeClaves', 'sigue', 'tipo', 'editar', 'principal', 'quitar', 'nombre', 'colorTarjeta', 'en', 'hasta', 'segundos', 'pista', 'encima', 'debajo', 'opacidad', 'x', 'y', 'escala', 'giro', 'claves', 'curva', 'efectos', 'filtro']
const DRAWN = [...COMMON, 'marioneta', 'detras', 'propiedades', 'propiedadClaves', 'colorClaves', 'color', 'fusion', 'animacion', 'valores', 'animar', 'expresiones']
/** Lo que admite un video o una foto además de sus propiedades. */
export const PICTURE = ['fusion', 'animacion', 'mascara', 'croma', 'sinFondo', 'detras', 'correccion', 'recorte', 'rellenar', 'marioneta', 'estiloDeCapa']
export const COLOR_NAMES: Record<string, string> = { exposicion: 'exposure', contraste: 'contrast', saturacion: 'saturation', temperatura: 'temperature', tinte: 'tint', tono: 'hue' }
const MADE = [...DRAWN, 'material', 'materialClaves', 'mascaraDeCapa', 'mascara', 'sinTinte']
/** Lo que una forma o una pieza hace como un bloque, igual que un texto: entrar, salir, repetirse y animadores. */
const BLOCK_MOTION = ['entrada', 'salida', 'bucle', 'enfasis', 'enfasisEn', 'enfasisDura', 'tiempoAnim', 'ajustes', 'animadores']
export const KEYS: Record<string, string[]> = {
  forma: [...MADE, ...BLOCK_MOTION, 'tiradores', 'figuraClaves', 'forma', 'ancho', 'alto', 'color2', 'color3', 'relleno', 'angulo', 'esquinas', 'borde', 'grosor', 'vacia', 'puntos', 'contornos', 'huecos', 'suave', 'cerrada', 'foto', 'acercar', 'fotoX', 'fotoY', 'movimiento', 'sombraSuave'],
  texto: [...MADE, ...BLOCK_MOTION, 'izquierda', 'derecha', 'subtitulo', 'texto', 'estilo', 'letra', 'negrita', 'cursiva', 'mayusculas', 'caso', 'peso', 'subrayado', 'tachado', 'espaciadoPalabras', 'cifras', 'anchoBloque', 'anclaje', 'anguloDegradado', 'fuente', 'alineacion', 'espaciado', 'entrelineado', 'contorno', 'grosorContorno', 'degradado', 'caja', 'entrada', 'salida', 'bucle', 'tiempoAnim'],
  pieza: [...DRAWN, ...BLOCK_MOTION, 'mascaraDeCapa', 'mascara', 'diseno', 'pieza', 'texto', 'segundoTexto', 'colores', 'tamano', 'velocidad', 'valor', 'fotos', 'modelo3d', 'logo', 'colorLogo', 'app', 'icono', 'ladoDelIcono', 'movimientoDelIcono', 'cada', 'fuente', 'codigo', 'controles', 'estela', 'fondoDeLaPieza'],
  foto: [...COMMON, ...PICTURE, 'archivo', 'propiedades', 'propiedadClaves', 'transicion', 'valores', 'animar', 'expresiones'],
  video: [...COMMON, ...PICTURE, 'archivo', 'desde', 'volumen', 'balance', 'balanceClaves', 'velocidad', 'curvaDeVelocidad', 'fundidoEntrada', 'fundidoSalida', 'propiedades', 'propiedadClaves', 'transicion', 'valores', 'animar', 'expresiones'],
  sonido: [...COMMON, 'archivo', 'desde', 'volumen', 'balance', 'balanceClaves', 'velocidad', 'fundidoEntrada', 'fundidoSalida'],
  ajuste: [...COMMON, 'propiedades', 'propiedadClaves', 'valores', 'animar', 'expresiones', 'camara', 'nodos', 'lente', 'movimiento', 'campo', 'activa'],
}

export const SLOT_NAMES: Record<Slot, string> = { in: 'entrada', out: 'salida', combo: 'durante' }

export const named = <T extends { id: string; name?: string; label?: string }>(list: readonly T[], wanted: unknown, what: string): T =>
  list.find((x) => x.id === wanted || plain(x.name ?? x.label ?? '') === plain(String(wanted))) ?? fail(`No existe ${what} «${wanted}».`)

export const within = (value: unknown, name: string, min: number, max: number) => Math.max(min, Math.min(max, number(value, name)))

export const MASK_FIELDS = ['forma', 'x', 'y', 'ancho', 'alto', 'giro', 'difuminado', 'redondez', 'invertir', 'texto', 'fuente', 'puntos', 'suave']

export const unknownIn = (given: Spec, allowed: string[], where: string) => {
  const extra = Object.keys(given).find((k) => !allowed.includes(k))
  if (extra) fail(`En «${where}» no existe «${extra}». Son: ${allowed.join(', ')}.`)
}

/** La propiedad con ese nombre, si la capa la admite. */
export function propNamed(item: Item | core.Session['clips'][number], name: string): Prop {
  const available = propsFor(item)
  return available.find((p) => p.key === name) ?? fail(`Esta capa no admite «${name}». Son: ${available.map((p) => p.key).join(', ')}.`)
}

export type Kind = keyof typeof KEYS

export function kindOf(session: core.Session, item: Item): Kind {
  if (item.title) return item.title.graphic ? 'pieza' : item.title.shape ? 'forma' : 'texto'
  if (item.mediaId === ADJUSTMENT) return 'ajuste'
  if (item.lane < 0) return 'sonido'
  return /\.(mp4|mov|m4v|mkv|webm|avi|gif)$/i.test(item.mediaId) ? 'video' : 'foto'
}

export const remember = (s: core.Session, path: string) => {
  if (!s.media.includes(path)) s.media.push(path)
}

export const four = (v: unknown): v is [number, number, number, number] => Array.isArray(v) && v.length === 4 && v.every((n) => Number.isFinite(n))

/** Un tirador por punto: [entrada x, entrada y, salida x, salida y] desde el punto, o null en las esquinas. */
export function handlesOf(value: unknown, points: number): Handle[] {
  if (!Array.isArray(value) || value.length !== points || !value.every((h) => h === null || four(h)))
    fail(`«tiradores» es una lista con uno por punto (${points}): [x1,y1,x2,y2] o null.`)
  return value as Handle[]
}

export const plain = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

/** El color de tarjeta por su nombre; vacío, «sin color» o «ninguno» lo quitan. */
export function tagNamed(value: unknown): string | undefined {
  const text = word(value, 'colorTarjeta')
  if (!text.trim()) return undefined
  const said = plain(text.trim())
  if (said === 'sin color' || said === 'ninguno' || said === 'ninguna') return undefined
  const found = TAGS.find((tag) => plain(tag.name) === said || tag.id === said)
  return found ? found.id : fail(`No existe el color de tarjeta «${text}». Son: ${TAGS.map((tag) => tag.name).join(', ')}.`)
}

export const overlaps = (a: Item, from: number, to: number) => a.at < to - 0.001 && a.at + length(a) > from + 0.001

export function find(s: core.Session, ref: unknown): Item {
  if (typeof ref === 'number') return core.ordered(s)[ref - 1] ?? fail(`No hay capa ${ref}: el proyecto tiene ${s.items.length}.`)
  const found = s.items.filter((i) => i.name === ref)
  if (found.length > 1) fail(`Hay ${found.length} capas llamadas «${ref}»: usa su número.`)
  return found[0] ?? fail(`No hay ninguna capa llamada «${ref}».`)
}

/** «valores» (fijos) y «animar» (cada propiedad con sus claves y su curva). */
export function ownProps(item: Item, spec: Spec, ease: KeyEase | undefined): void {
  for (const [name, value] of Object.entries((spec.valores ?? {}) as Spec)) Object.assign(item, withValue(item, propNamed(item, name), number(value, name)))
  for (const [name, list] of Object.entries((spec.animar ?? {}) as Spec)) {
    const prop = propNamed(item, name)
    if (list === null) {
      Object.assign(item, withTrack(item, prop, undefined))
      continue
    }
    const wrong = () => fail(`«${name}» es una lista de [segundo, valor] o [segundo, valor, [x1,y1,x2,y2]], o { "curva": "constante", "claves": [...] }.`)
    // Con { curva, claves } esa propiedad lleva su propia curva entre claves, aparte de la de la capa.
    const wrapped = list !== null && typeof list === 'object' && !Array.isArray(list) ? (list as Spec) : undefined
    const own = wrapped?.curva === undefined ? ease : (EASES[word(wrapped.curva, 'curva')] ?? fail(`No existe la curva «${wrapped.curva}».`))
    const points = wrapped ? wrapped.claves : list
    if (!Array.isArray(points) || !points.length) wrong()
    const keys = (points as unknown[]).map((given): FxTrack['keys'][number] => {
      if (!Array.isArray(given) || given.length < 2 || given.length > 3) wrong()
      const [at, value, curve] = given as [unknown, unknown, unknown]
      const time = toKey(item, number(at, name))
      const v = Math.max(prop.min, Math.min(prop.max, number(value, name)))
      if (curve === undefined) return [time, v]
      if (!Array.isArray(curve) || curve.length !== 4) wrong()
      return [time, v, (curve as unknown[]).map((n) => number(n, name)) as [number, number, number, number]]
    })
    // Al cambiar las claves, la expresión que hubiera se queda.
    const before = trackOf(item, prop)?.expr
    Object.assign(item, withTrack(item, prop, { keys: keys.sort((a, b) => a[0] - b[0]), ...(own ? { ease: own } : {}), ...(before ? { expr: before } : {}) }))
  }
  // «expresiones»: una fórmula por propiedad que se calcula en cada cuadro, como en After Effects (wiggle, loopOut…).
  for (const [name, text] of Object.entries((spec.expresiones ?? {}) as Spec)) {
    const prop = propNamed(item, name)
    if (text !== null && typeof text !== 'string') fail(`«expresiones.${name}» es un texto, como "wiggle(2, 0.05)", o null para quitarla.`)
    try {
      Object.assign(item, withExpression(item, prop, text as string | null))
    } catch (e) {
      fail(e instanceof Error ? e.message : String(e))
    }
  }
}

export function propsOf(value: Spec, current: LayerFx | undefined, pictureOnly: boolean): LayerFx | undefined {
  const fx: Record<string, unknown> = { ...current }
  for (const [name, raw] of Object.entries(value)) {
    const id = FX_NAMES[name] ?? fail(`No existe la propiedad «${name}». Son: ${Object.keys(FX_NAMES).join(', ')}.`)
    if (pictureOnly && (id === 'glow' || id === 'shadow')) fail(`Los videos, fotos y capas de ajuste no admiten «${name}»; en ellos usa efectos o desenfoque y brillo.`)
    if (raw === null) delete fx[id]
    else if (id === 'glow' || id === 'shadow') {
      const base = { ...START[id], ...(fx[id] ?? {}) } as Record<string, unknown>
      const given = raw as Spec
      if (given.color !== undefined) base.color = color(given.color, `${name}.color`)
      const size = given.alcance ?? given.suavidad
      if (size !== undefined) base.size = number(size, `${name}.alcance`)
      if (given.intensidad !== undefined) base.strength = number(given.intensidad, `${name}.intensidad`)
      if (given.x !== undefined) base.x = number(given.x, `${name}.x`)
      if (given.y !== undefined) base.y = number(given.y, `${name}.y`)
      fx[id] = base
    } else fx[id] = number(raw, name)
  }
  return Object.keys(fx).length ? (fx as LayerFx) : undefined
}

/**
 * La aplicación guarda las claves en segundos del archivo original y aquí se dan en segundos del video: con velocidad
 * o curva de velocidad no basta con restar el inicio de la capa.
 */
export const toKey = (clip: Item, en: number): number => round(sourceAt(clip, en - clip.at))
export const fromKey = (clip: Item, at: number): number => round(clip.at + offsetOf(clip, at))

/**
 * Las claves van en segundos del video. Si todas caen antes de que la capa empiece, casi seguro se
 * contaron desde la capa y no se vería ningún movimiento: mejor decirlo que guardarlo.
 */
function beforeStart(times: number[], start: number, what: string): void {
  if (times.length < 2 || !times.every((t) => t < start - 0.05)) return
  fail(`${what}: las claves van en segundos del video y esta capa empieza en ${round(start)}; las tuyas (${Math.min(...times)} a ${Math.max(...times)}) caen antes y no se verían. Si las contaste desde la capa, súmales ${round(start)}.`)
}

/** Pistas de claves de propiedades y colores: `{ nombre: [[segundo del video, valor], ...] }`. */
export function tracksOf<T>(value: Spec, names: Record<string, string>, item: Item, ease: KeyEase | undefined, read: (v: unknown, name: string) => T) {
  const out: Record<string, { keys: [number, T][]; ease?: KeyEase }> = {}
  for (const [name, list] of Object.entries(value)) {
    const param = names[name] ?? fail(`No se puede animar «${name}». Son: ${Object.keys(names).join(', ')}.`)
    if (list === null) {
      out[param] = null as never
      continue
    }
    if (!Array.isArray(list) || !list.length) fail(`«${name}» es una lista de parejas [segundo, valor].`)
    const keys = (list as unknown[]).map((pair): [number, T] => {
      if (!Array.isArray(pair) || pair.length !== 2) fail(`«${name}» es una lista de parejas [segundo, valor].`)
      const [at, v] = pair as [unknown, unknown]
      return [toKey(item, number(at, name)), read(v, name)]
    })
    beforeStart((list as [number, unknown][]).map(([at]) => Number(at)), item.at, `«${name}»`)
    out[param] = { keys: keys.sort((a, b) => a[0] - b[0]), ...(ease ? { ease } : {}) }
  }
  return out
}

/** Las pistas de antes con las nuevas; las puestas a null se van. */
export function merged(before: object | undefined, added: Record<string, unknown>): object | undefined {
  const all = Object.fromEntries(Object.entries({ ...before, ...added }).filter(([, track]) => track))
  return Object.keys(all).length ? all : undefined
}

/**
 * Las claves de posición: lo que no diga una clave sigue como en la anterior y, la primera, como
 * está puesta la capa (`initial`: en fotos, videos y clips de la principal, su sitio, tamaño y giro).
 */
export function keysOf(
  list: unknown,
  item: Item,
  base: { x: number; y: number },
  aspect: number,
  initial: { x: number; y: number; zoom: number; rotate: number; opacity: number } = { x: 0, y: 0, zoom: 1, rotate: 0, opacity: 1 },
): Keyframe[] | undefined {
  if (!Array.isArray(list)) fail('«claves» es una lista.')
  if (!(list as unknown[]).length) return undefined
  const sorted = [...(list as Spec[])].sort((a, b) => number(a.en, 'claves.en') - number(b.en, 'claves.en'))
  beforeStart(sorted.map((k) => number(k.en, 'claves.en')), item.at, '«claves»')
  let pose = { ...initial }
  const keys = sorted.map((k): Keyframe => {
    const extra = Object.keys(k).filter((name) => !['en', 'x', 'y', 'escala', 'giro', 'opacidad', 'bezier', 'recorrido'].includes(name))
    if (extra.length) fail(`En una clave no existe «${extra[0]}». Son: en, x, y, escala, giro, opacidad, bezier, recorrido.`)
    const path: unknown = k.recorrido
    const own = Array.isArray(path)
    if (own && !(path.length === 4 && path.every((v: unknown) => Number.isFinite(v)))) fail('«recorrido» son cuatro números [salida x, salida y, llegada x, llegada y] o un nombre.')
    if (k.recorrido !== undefined && !own && !PATHS[String(k.recorrido)]) fail(`«recorrido»: ${Object.keys(PATHS).join(', ')} o cuatro números.`)
    if (k.bezier !== undefined && !(Array.isArray(k.bezier) && k.bezier.length === 4 && k.bezier.every((v: unknown) => Number.isFinite(v))))
      fail('«bezier» son cuatro números [x1, y1, x2, y2]: la curva desde esta clave hasta la siguiente.')
    pose = {
      x: k.x === undefined ? pose.x : round(number(k.x, 'claves.x') - base.x),
      y: k.y === undefined ? pose.y : round(number(k.y, 'claves.y') - base.y),
      zoom: k.escala === undefined ? pose.zoom : number(k.escala, 'claves.escala'),
      rotate: k.giro === undefined ? pose.rotate : number(k.giro, 'claves.giro'),
      opacity: k.opacidad === undefined ? pose.opacity : Math.max(0, Math.min(1, number(k.opacidad, 'claves.opacidad'))),
    }
    return {
      at: Math.max(0, toKey(item, number(k.en, 'claves.en'))),
      ...pose,
      ...(k.bezier ? { curve: k.bezier as Keyframe['curve'] } : {}),
      ...(own ? { path: k.recorrido as Keyframe['path'] } : {}),
    }
  })
  // Las formas con nombre necesitan saber a dónde va el tramo.
  if (sorted.some((k) => k.recorrido === 'suave')) return smoothPaths(keys)
  return keys.map((key, i) => {
    const wanted = sorted[i].recorrido
    return typeof wanted === 'string' && keys[i + 1] ? withPath(key, shapedPath(key, keys[i + 1], PATHS[wanted] as PathShape, aspect)) : key
  })
}

/** «figuraClaves»: [segundo del video, puntos, tiradores o null, curva]. */
export function pathKeysOf(value: unknown, item: Item): PathKey[] {
  const wrong = () => fail('«figuraClaves» es una lista de [segundo, puntos] o [segundo, puntos, tiradores, curva].')
  if (!Array.isArray(value) || !value.length) wrong()
  return (value as unknown[])
    .map((given): PathKey => {
      if (!Array.isArray(given) || given.length < 2 || given.length > 4) wrong()
      const [at, points, handles, curve] = given as [unknown, unknown, unknown, unknown]
      if (!Array.isArray(points) || points.length < 2 || !points.every((p) => Array.isArray(p) && p.length === 2 && p.every((n: unknown) => Number.isFinite(n)))) wrong()
      const list = points as PenPoint[]
      const own = handles === undefined || handles === null ? list.map((): Handle => null) : handlesOf(handles, list.length)
      if (curve !== undefined && !four(curve)) wrong()
      return [toKey(item, number(at, 'figuraClaves')), list, own, ...(curve ? [curve] : [])] as PathKey
    })
    .sort((a, b) => a[0] - b[0])
}
