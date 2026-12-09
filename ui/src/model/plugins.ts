/**
 * Plugins: herramientas automatizadas con su vista previa, sus ajustes y un botón «Aplicar», como los paneles de los
 * paquetes de After Effects. Un plugin es un objeto JSON (viaja en la biblioteca propia, ver mylibrary.ts) con:
 *
 * - `ajustes`: los controles que ve la persona (dirección, opciones, fichas con vista previa, deslizadores, color,
 *   interruptor, número y texto). Cada uno tiene un `id` y un `valor` de partida; con `si` solo sale cuando otros
 *   ajustes valen lo que dice.
 * - `acciones`: lo que hace al aplicarlo, escrito con el mismo vocabulario de capas que usan las IA (capas.json):
 *   `capa` se mezcla en las capas elegidas (`animacion` de entrada/salida, `entrada`/`salida`/`bucle` de texto,
 *   `tiempoAnim`), `nuevaCapa` crea una capa (una `pieza` o un texto) y `corte` pone una transición en el corte del
 *   clip elegido. Donde ponga «{id}» va el valor de ese ajuste (si es lo único que hay, con su tipo: número o texto).
 *
 * Aquí solo está lo puro: leer y revisar lo que llega de fuera, rellenar las acciones con los valores y los plugins
 * de serie. Lo aplican la aplicación (plugins-apply.ts) y la consola de las IA (agent/plugins.ts).
 */
import { amountOfGrid, GRID_ORDERS, GRIDS } from './gridwipe.ts'
import { PIXEL_DIRECTIONS, PIXEL_TINT } from './pixelwipe.ts'

export type PluginValue = string | number | boolean
export type PluginControlKind = 'direccion' | 'opciones' | 'fichas' | 'deslizador' | 'color' | 'interruptor' | 'numero' | 'texto'
export const CONTROL_KINDS: PluginControlKind[] = ['direccion', 'opciones', 'fichas', 'deslizador', 'color', 'interruptor', 'numero', 'texto']

export interface PluginOption {
  valor: string
  nombre: string
  /** Lo que se ve en el botón en vez del nombre (una flecha, un símbolo). */
  icono?: string
}

/** Solo cuenta cuando cada ajuste nombrado vale uno de los valores de su lista. */
export type PluginCondition = Record<string, PluginValue[]>

export interface PluginControl {
  id: string
  tipo: PluginControlKind
  nombre: string
  valor: PluginValue
  opciones?: PluginOption[]
  min?: number
  max?: number
  paso?: number
  /** «s», «%» (el valor va de 0 a 1 y se enseña por cien), «px»… */
  unidad?: string
  si?: PluginCondition
}

export interface PluginAction {
  si?: PluginCondition
  /** Se mezcla en cada capa elegida, con las claves de capas.json. */
  capa?: Record<string, unknown>
  /** Una capa nueva en el cursor: una pieza (`pieza`) o un texto (`texto`), con las claves de capas.json. */
  nuevaCapa?: Record<string, unknown>
  /** Una transición en el corte del clip elegido de la pista principal. */
  corte?: { transicion: string; segundos?: number | string }
}

export interface PluginDef {
  id: string
  nombre: string
  grupo: string
  descripcion: string
  ajustes: PluginControl[]
  acciones: PluginAction[]
  /** Los que trae la aplicación: no se borran. */
  deSerie?: boolean
  /** Lo que se eligió en el creador de la aplicación (model/plugin-builder.ts), para volver a editarlo así. */
  receta?: Record<string, unknown>
  /** Quién lo hizo y su versión («1.2»): salen en la ficha y al instalar se avisa si es una actualización. */
  autor?: string
  version?: string
}

export type PluginValues = Record<string, PluginValue>

// ---------- Lo que pueden llevar las acciones ----------

/** Claves de `capa` que sabe aplicar la aplicación sobre lo elegido (las de capas.json con el mismo nombre). */
export const LAYER_KEYS = ['animacion', 'entrada', 'salida', 'bucle', 'tiempoAnim'] as const
/** Claves de `nuevaCapa`. */
export const NEW_LAYER_KEYS = ['pieza', 'texto', 'segundoTexto', 'valor', 'colores', 'diseno', 'cada', 'tamano', 'velocidad', 'segundos', 'entrada', 'salida', 'bucle', 'tiempoAnim', 'animacion'] as const
/** Claves de cada hueco de `animacion` (entrada, salida, durante). */
export const MOVE_KEYS = ['animacion', 'segundos', 'cantidad', 'color', 'bordes', 'suavidad', 'tinte', 'curva'] as const
export const MOVE_SLOTS = ['entrada', 'salida', 'durante'] as const

const MOST_CONTROLS = 24
const MOST_ACTIONS = 16
const MOST_OPTIONS = 60
const MOST_PLUGIN = 40_000
const ID = /^[a-zA-Z][a-zA-Z0-9_]{0,23}$/

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const isValue = (v: unknown): v is PluginValue => typeof v === 'string' || typeof v === 'boolean' || finite(v)
const COLOR = /^#[0-9a-f]{6}$/i
const text = (v: unknown, most: number): string => (typeof v === 'string' ? v.trim().slice(0, most) : '')

export const slugOfPlugin = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48)

function condition(v: unknown, ids: Set<string>): PluginCondition | undefined {
  if (!isObject(v)) return undefined
  const out: PluginCondition = {}
  for (const [key, list] of Object.entries(v).slice(0, 8)) {
    if (!ids.has(key)) continue
    const values = (Array.isArray(list) ? list : [list]).filter(isValue).slice(0, MOST_OPTIONS)
    if (values.length) out[key] = values
  }
  return Object.keys(out).length ? out : undefined
}

function options(v: unknown): PluginOption[] {
  if (!Array.isArray(v)) return []
  const seen = new Set<string>()
  const out: PluginOption[] = []
  for (const o of v.slice(0, MOST_OPTIONS)) {
    // También vale la forma corta: «valor» o [valor, nombre].
    const [valor, nombre, icono] = isObject(o) ? [o.valor, o.nombre, o.icono] : Array.isArray(o) ? [o[0], o[1], o[2]] : [o, o, undefined]
    if (!isValue(valor) || seen.has(String(valor))) continue
    seen.add(String(valor))
    const label = text(nombre, 40) || String(valor)
    out.push({ valor: String(valor), nombre: label, ...(text(icono, 4) ? { icono: text(icono, 4) } : {}) })
  }
  return out
}

/** Un control de fuera: con tipo e id válidos y un valor que encaje con su tipo. */
function control(v: unknown, seen: Set<string>): PluginControl | null {
  if (!isObject(v) || typeof v.id !== 'string' || !ID.test(v.id) || seen.has(v.id)) return null
  const tipo = CONTROL_KINDS.find((k) => k === v.tipo)
  if (!tipo) return null
  const nombre = text(v.nombre, 40) || v.id
  const base = { id: v.id, tipo, nombre }
  if (tipo === 'direccion' || tipo === 'opciones' || tipo === 'fichas') {
    const list = tipo === 'direccion' && v.opciones === undefined ? PIXEL_DIRECTIONS.map((d) => ({ valor: d.id, nombre: d.arrow, icono: d.arrow })) : options(v.opciones)
    if (list.length < 1) return null
    const valor = list.find((o) => o.valor === String(v.valor))?.valor ?? list[0].valor
    return { ...base, opciones: list, valor }
  }
  if (tipo === 'deslizador' || tipo === 'numero') {
    const min = finite(v.min) ? v.min : tipo === 'deslizador' ? 0 : -1e9
    const max = finite(v.max) && v.max > min ? v.max : tipo === 'deslizador' ? Math.max(min + 1, 1) : 1e9
    const valor = finite(v.valor) ? Math.max(min, Math.min(max, v.valor)) : min
    const paso = finite(v.paso) && v.paso > 0 ? v.paso : undefined
    const unidad = text(v.unidad, 6)
    return { ...base, valor, min, max, ...(paso ? { paso } : {}), ...(unidad ? { unidad } : {}) }
  }
  if (tipo === 'color') return { ...base, valor: typeof v.valor === 'string' && COLOR.test(v.valor) ? v.valor.toLowerCase() : PIXEL_TINT }
  if (tipo === 'interruptor') return { ...base, valor: v.valor === true }
  return { ...base, valor: text(v.valor, 200) }
}

/** Solo las claves conocidas, en JSON limpio (sin funciones ni cosas raras). */
function only(v: unknown, keys: readonly string[]): Record<string, unknown> | undefined {
  if (!isObject(v)) return undefined
  const out: Record<string, unknown> = {}
  for (const key of keys) if (v[key] !== undefined) out[key] = JSON.parse(JSON.stringify(v[key])) as unknown
  return Object.keys(out).length ? out : undefined
}

function move(v: unknown): Record<string, unknown> | undefined {
  if (!isObject(v)) return undefined
  const out: Record<string, unknown> = {}
  for (const slot of MOVE_SLOTS) {
    const made = typeof v[slot] === 'string' ? { animacion: v[slot] } : only(v[slot], MOVE_KEYS)
    if (made?.animacion !== undefined) out[slot] = made
  }
  return Object.keys(out).length ? out : undefined
}

function action(v: unknown, ids: Set<string>): PluginAction | null {
  if (!isObject(v)) return null
  const si = condition(v.si, ids)
  const capa = only(v.capa, LAYER_KEYS)
  if (capa && capa.animacion !== undefined) {
    const made = move(capa.animacion)
    if (made) capa.animacion = made
    else delete capa.animacion
  }
  const nueva = only(v.nuevaCapa, NEW_LAYER_KEYS)
  if (nueva && nueva.animacion !== undefined) {
    const made = move(nueva.animacion)
    if (made) nueva.animacion = made
    else delete nueva.animacion
  }
  const corte = isObject(v.corte) && typeof v.corte.transicion === 'string' && v.corte.transicion.trim() ? { transicion: v.corte.transicion.trim().slice(0, 80), ...(isValue(v.corte.segundos) && typeof v.corte.segundos !== 'boolean' ? { segundos: v.corte.segundos } : {}) } : undefined
  const out: PluginAction = {
    ...(si ? { si } : {}),
    ...(capa && Object.keys(capa).length ? { capa } : {}),
    ...(nueva && (nueva.pieza !== undefined || nueva.texto !== undefined) ? { nuevaCapa: nueva } : {}),
    ...(corte ? { corte } : {}),
  }
  return out.capa || out.nuevaCapa || out.corte ? out : null
}

/** Un plugin que llega de fuera (un archivo, una IA): solo lo que vale, o null si no queda nada que hacer. */
export function tidyPlugin(raw: unknown): PluginDef | null {
  if (!isObject(raw)) return null
  try {
    if (JSON.stringify(raw).length > MOST_PLUGIN) return null
  } catch {
    // Con referencias circulares no es JSON: no se acepta.
    return null
  }
  const nombre = text(raw.nombre, 40)
  if (!nombre) return null
  const seen = new Set<string>()
  const ajustes: PluginControl[] = []
  for (const c of Array.isArray(raw.ajustes) ? raw.ajustes.slice(0, MOST_CONTROLS) : []) {
    const made = control(c, seen)
    if (!made) continue
    seen.add(made.id)
    ajustes.push(made)
  }
  // Las condiciones de los controles, cuando ya se sabe qué ids hay.
  const raws = Array.isArray(raw.ajustes) ? raw.ajustes : []
  for (const c of ajustes) {
    const source = raws.find((r) => isObject(r) && r.id === c.id)
    const si = isObject(source) ? condition(source.si, seen) : undefined
    if (si && !si[c.id]) c.si = si
  }
  const acciones = (Array.isArray(raw.acciones) ? raw.acciones.slice(0, MOST_ACTIONS) : []).map((a) => action(a, seen)).filter((a): a is PluginAction => a !== null)
  if (!acciones.length) return null
  const id = slugOfPlugin(typeof raw.id === 'string' && raw.id.trim() ? raw.id : nombre) || 'plugin'
  // La receta del creador viaja tal cual (solo JSON y corta); al editar se vuelve a revisar.
  const receta = isObject(raw.receta) && JSON.stringify(raw.receta).length < 4000 ? (JSON.parse(JSON.stringify(raw.receta)) as Record<string, unknown>) : undefined
  const autor = text(raw.autor, 40)
  const version = versionOf(raw.version)
  return {
    id,
    nombre,
    grupo: text(raw.grupo, 30) || 'Mis plugins',
    descripcion: text(raw.descripcion, 300),
    ajustes,
    acciones,
    ...(receta ? { receta } : {}),
    ...(autor ? { autor } : {}),
    ...(version ? { version } : {}),
  }
}

/** Una versión como «1», «1.2» o «2.0.3» (un número suelto también vale); lo demás no cuenta. */
export function versionOf(raw: unknown): string {
  const given = typeof raw === 'number' && Number.isFinite(raw) && raw >= 0 ? String(raw) : typeof raw === 'string' ? raw.trim().replace(/^v/i, '') : ''
  return /^\d{1,4}(\.\d{1,4}){0,2}$/.test(given) ? given : ''
}

/** Compara dos versiones: negativo si `a` es más vieja, 0 si son iguales (o falta alguna), positivo si es más nueva. */
export function compareVersions(a: string | undefined, b: string | undefined): number {
  if (!a || !b) return 0
  const pa = a.split('.').map(Number)
  const pb = b.split('.').map(Number)
  for (let i = 0; i < 3; i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0)
    if (d) return d
  }
  return 0
}

// ---------- Valores y acciones ----------

/** Los valores de partida de cada ajuste. */
export const defaultsOf = (plugin: PluginDef): PluginValues => Object.fromEntries(plugin.ajustes.map((c) => [c.id, c.valor]))

/** Lo guardado (o lo que manda una IA) encajado en los ajustes: lo que no vale vuelve al de partida. */
export function valuesOf(plugin: PluginDef, given: Record<string, unknown> = {}): PluginValues {
  const out = defaultsOf(plugin)
  for (const c of plugin.ajustes) {
    const v = given[c.id]
    if (v === undefined) continue
    if (c.opciones) {
      const found = c.opciones.find((o) => o.valor === String(v))
      if (found) out[c.id] = found.valor
    } else if (c.tipo === 'deslizador' || c.tipo === 'numero') {
      const n = typeof v === 'string' ? Number(v) : v
      if (finite(n)) out[c.id] = Math.max(c.min ?? -1e9, Math.min(c.max ?? 1e9, n))
    } else if (c.tipo === 'color') {
      if (typeof v === 'string' && COLOR.test(v)) out[c.id] = v.toLowerCase()
    } else if (c.tipo === 'interruptor') out[c.id] = v === true || v === 'true' || v === 1
    else if (typeof v === 'string' || finite(v)) out[c.id] = String(v).slice(0, 200)
  }
  return out
}

export const meets = (si: PluginCondition | undefined, values: PluginValues): boolean =>
  !si || Object.entries(si).every(([key, allowed]) => allowed.some((a) => String(a) === String(values[key])))

/** Los ajustes que se ven con estos valores. */
export const visibleControls = (plugin: PluginDef, values: PluginValues): PluginControl[] => plugin.ajustes.filter((c) => meets(c.si, values))

const WHOLE = /^\{([a-zA-Z][a-zA-Z0-9_]*)\}$/
const PART = /\{([a-zA-Z][a-zA-Z0-9_]*)\}/g

/** Pone los valores donde diga «{id}»: si es lo único que hay, con su tipo; dentro de un texto, como texto. */
export function fill(value: unknown, values: PluginValues): unknown {
  if (typeof value === 'string') {
    const whole = WHOLE.exec(value)
    if (whole) return whole[1] in values ? values[whole[1]] : value
    return value.replace(PART, (all, id: string) => (id in values ? String(values[id]) : all))
  }
  if (Array.isArray(value)) return value.map((v) => fill(v, values))
  if (isObject(value)) return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, fill(v, values)]))
  return value
}

/** Los valores que cuentan: un ajuste que no se ve (por su «si») vale lo de partida. */
export function effectiveValues(plugin: PluginDef, values: PluginValues): PluginValues {
  const out = { ...defaultsOf(plugin), ...values }
  for (const c of plugin.ajustes) if (!meets(c.si, out)) out[c.id] = c.valor
  return out
}

/** Las acciones que tocan con estos valores, ya rellenas. */
export function resolveActions(plugin: PluginDef, values: PluginValues): PluginAction[] {
  const used = effectiveValues(plugin, values)
  return plugin.acciones.filter((a) => meets(a.si, used)).map(({ si: _, ...rest }) => fill(rest, used) as PluginAction)
}

/** Las ids «{id}» que piden las acciones y que ningún ajuste da (para avisar a quien escribe el plugin). */
export function missingIds(plugin: PluginDef): string[] {
  const ids = new Set(plugin.ajustes.map((c) => c.id))
  const asked = new Set<string>()
  for (const match of JSON.stringify(plugin.acciones).matchAll(PART)) asked.add(match[1])
  return [...asked].filter((id) => !ids.has(id))
}

/**
 * Todas las combinaciones que puede dar un plugin al cambiar un ajuste de opciones (los demás como vienen): así se
 * revisa que cada opción pida animaciones, piezas y transiciones que existen.
 */
export function everyChoice(plugin: PluginDef): PluginValues[] {
  const base = defaultsOf(plugin)
  const out: PluginValues[] = [base]
  for (const c of plugin.ajustes) for (const o of c.opciones ?? []) if (o.valor !== base[c.id]) out.push({ ...base, [c.id]: o.valor })
  return out
}

/** Lo que pide un plugin, para comprobar que existe: animaciones de capa, de texto, piezas y transiciones. */
export interface PluginRefs {
  moves: { slot: 'in' | 'out' | 'combo'; id: string }[]
  texts: string[]
  pieces: string[]
  transitions: string[]
}

const SLOT_OF = { entrada: 'in', salida: 'out', durante: 'combo' } as const

export function refsOf(actions: PluginAction[]): PluginRefs {
  const refs: PluginRefs = { moves: [], texts: [], pieces: [], transitions: [] }
  for (const a of actions) {
    for (const layer of [a.capa, a.nuevaCapa]) {
      if (!layer) continue
      const anim = isObject(layer.animacion) ? layer.animacion : {}
      for (const slot of MOVE_SLOTS) {
        const m = anim[slot]
        if (isObject(m) && typeof m.animacion === 'string') refs.moves.push({ slot: SLOT_OF[slot], id: m.animacion })
      }
      for (const key of ['entrada', 'salida', 'bucle'] as const) if (typeof layer[key] === 'string') refs.texts.push(String(layer[key]))
    }
    if (a.nuevaCapa && typeof a.nuevaCapa.pieza === 'string') refs.pieces.push(a.nuevaCapa.pieza)
    if (a.corte) refs.transitions.push(a.corte.transicion)
  }
  return refs
}

// ---------- Los de serie ----------

const pct = (id: string, nombre: string, valor: number, si?: PluginCondition): PluginControl => ({ id, tipo: 'deslizador', nombre, valor, min: 0, max: 1, paso: 0.01, unidad: '%', ...(si ? { si } : {}) })
const seconds = (id: string, nombre: string, valor: number, min: number, max: number): PluginControl => ({ id, tipo: 'deslizador', nombre, valor, min, max, paso: 0.05, unidad: 's' })

const ON_LAYER = { cuando: ['in', 'out', 'inout'] }
const gridMove = (grid: string) => ({ animacion: 'gw-{orden}', segundos: '{duracion}', cantidad: amountOfGrid(grid), bordes: '{espacio}', suavidad: '{esquinas}', curva: 'smooth' })
const pixelMove = { animacion: 'pw-{direccion}', segundos: '{duracion}', cantidad: '{bloque}', bordes: '{bordes}', suavidad: '{suavidad}', tinte: '{tinte}', color: '{color}', curva: 'smooth' }

/** Las animaciones de texto que salen en fichas, como las del panel del reel. */
const TEXT_STYLES: PluginOption[] = [
  { valor: 'up', nombre: 'Subir' },
  { valor: 'down', nombre: 'Caer' },
  { valor: 'scramble', nombre: 'Descifrar' },
  { valor: 'stretch-tall', nombre: 'Estirar' },
  { valor: 'fade', nombre: 'Fundido' },
  { valor: 'left', nombre: 'Desde la izquierda' },
  { valor: 'right', nombre: 'Desde la derecha' },
  { valor: 'grow', nombre: 'Crecer' },
  { valor: 'shrink', nombre: 'Alejar' },
  { valor: 'blur', nombre: 'Enfocar' },
  { valor: 'rise', nombre: 'Asomar' },
  { valor: 'pop', nombre: 'Saltar' },
]

const CAROUSELS: PluginOption[] = [
  { valor: 'car-curva', nombre: 'En curva' },
  { valor: 'car-ring', nombre: 'Cilindro' },
  { valor: 'car-coverflow', nombre: 'Portadas 3D' },
  { valor: 'car-stack', nombre: 'Baraja' },
  { valor: 'car-strip', nombre: 'Cinta' },
  { valor: 'car-slide', nombre: 'Deslizante' },
  { valor: 'car-polaroid', nombre: 'Polaroids' },
  { valor: 'car-grid', nombre: 'Cuadrícula' },
]

export const PLUGINS: PluginDef[] = [
  {
    id: 'barrido-de-pixeles',
    nombre: 'Barrido de píxeles',
    grupo: 'Transiciones',
    descripcion: 'La capa aparece o se va por bloques de píxeles, con el borde dentado y bloques de color. «Entre clips» lo pone de transición en el corte.',
    deSerie: true,
    ajustes: [
      { id: 'direccion', tipo: 'direccion', nombre: 'Dirección', valor: 'right', opciones: PIXEL_DIRECTIONS.map((d) => ({ valor: d.id, nombre: d.arrow, icono: d.arrow })) },
      {
        id: 'cuando',
        tipo: 'opciones',
        nombre: 'Barrido',
        valor: 'in',
        opciones: [
          { valor: 'in', nombre: 'Entrada' },
          { valor: 'out', nombre: 'Salida' },
          { valor: 'inout', nombre: 'Las dos' },
          { valor: 'corte', nombre: 'Entre clips' },
        ],
      },
      seconds('duracion', 'Duración', 0.8, 0.2, 3),
      pct('bloque', 'Tamaño de bloque', 0.5, ON_LAYER),
      pct('bordes', 'Bordes irregulares', 0.3, ON_LAYER),
      pct('suavidad', 'Suavidad', 0.35, ON_LAYER),
      pct('tinte', 'Píxeles de color', 0.3, ON_LAYER),
      { id: 'color', tipo: 'color', nombre: 'Color', valor: PIXEL_TINT, si: ON_LAYER },
    ],
    acciones: [
      { si: { cuando: ['in', 'inout'] }, capa: { animacion: { entrada: pixelMove } } },
      { si: { cuando: ['out', 'inout'] }, capa: { animacion: { salida: pixelMove } } },
      { si: { cuando: ['corte'] }, corte: { transicion: 'k-pw-{direccion}', segundos: '{duracion}' } },
    ],
  },
  {
    id: 'cuadricula',
    nombre: 'Cuadrícula',
    grupo: 'Transiciones',
    descripcion:
      'Rompe la escena en baldosas que aparecen una tras otra, en el orden que elijas (fila, espiral, ajedrez, aleatorio…). «Entre clips» lo pone de transición en el corte; el espaciado y las esquinas valen para entradas y salidas.',
    deSerie: true,
    ajustes: [
      {
        id: 'cuando',
        tipo: 'opciones',
        nombre: 'Dónde',
        valor: 'corte',
        opciones: [
          { valor: 'corte', nombre: 'Entre clips' },
          { valor: 'in', nombre: 'Entrada' },
          { valor: 'out', nombre: 'Salida' },
          { valor: 'inout', nombre: 'Las dos' },
        ],
      },
      { id: 'rejilla', tipo: 'opciones', nombre: 'Cuadrícula', valor: '3x3', opciones: GRIDS.map((g) => ({ valor: g.id, nombre: `${g.cols}×${g.rows}` })) },
      { id: 'orden', tipo: 'fichas', nombre: 'Orden', valor: 'row', opciones: GRID_ORDERS.map((o) => ({ valor: o.id, nombre: o.name })) },
      seconds('duracion', 'Duración', 0.6, 0.2, 3),
      pct('espacio', 'Espaciado', 0, ON_LAYER),
      pct('esquinas', 'Esquinas', 0, ON_LAYER),
    ],
    acciones: [
      // La intensidad de la animación elige la cuadrícula (ver gridOfAmount), así que cada tamaño lleva la suya.
      ...GRIDS.flatMap((g) => [
        { si: { cuando: ['in', 'inout'], rejilla: [g.id] }, capa: { animacion: { entrada: gridMove(g.id) } } },
        { si: { cuando: ['out', 'inout'], rejilla: [g.id] }, capa: { animacion: { salida: gridMove(g.id) } } },
      ]),
      { si: { cuando: ['corte'] }, corte: { transicion: 'k-gw-{rejilla}-{orden}', segundos: '{duracion}' } },
    ],
  },
  {
    id: 'animacion-de-texto',
    nombre: 'Animación de texto',
    grupo: 'Texto',
    descripcion: 'El texto elegido entra o sale letra a letra, por palabras o entero. Sin texto elegido, crea uno.',
    deSerie: true,
    ajustes: [
      { id: 'estilo', tipo: 'fichas', nombre: 'Animación', valor: 'up', opciones: TEXT_STYLES },
      {
        id: 'por',
        tipo: 'opciones',
        nombre: 'Por',
        valor: 'char',
        opciones: [
          { valor: 'char', nombre: 'Letra' },
          { valor: 'word', nombre: 'Palabra' },
          { valor: 'line', nombre: 'Línea' },
          { valor: 'all', nombre: 'Todo' },
        ],
      },
      {
        id: 'orden',
        tipo: 'opciones',
        nombre: 'Orden',
        valor: 'forward',
        si: { por: ['char', 'word', 'line'] },
        opciones: [
          { valor: 'forward', nombre: 'Al derecho' },
          { valor: 'reverse', nombre: 'Al revés' },
          { valor: 'center', nombre: 'Del centro' },
          { valor: 'random', nombre: 'Al azar' },
        ],
      },
      {
        id: 'cuando',
        tipo: 'opciones',
        nombre: 'Cuándo',
        valor: 'in',
        opciones: [
          { valor: 'in', nombre: 'Entrada' },
          { valor: 'out', nombre: 'Salida' },
          { valor: 'inout', nombre: 'Las dos' },
        ],
      },
      seconds('duracion', 'Duración', 0.8, 0.2, 3),
    ],
    acciones: [
      { si: { cuando: ['in', 'inout'] }, capa: { entrada: '{estilo}|{por}|{orden}', tiempoAnim: '{duracion}' } },
      { si: { cuando: ['out', 'inout'] }, capa: { salida: '{estilo}|{por}|{orden}', tiempoAnim: '{duracion}' } },
    ],
  },
  {
    id: 'contador',
    nombre: 'Contador',
    grupo: 'Texto',
    descripcion: 'Un número que rueda hasta la cifra que digas, con su símbolo delante o detrás.',
    deSerie: true,
    ajustes: [
      { id: 'hasta', tipo: 'numero', nombre: 'Contar hasta', valor: 1000, min: 0, max: 999_999_999, paso: 1 },
      {
        id: 'simbolo',
        tipo: 'opciones',
        nombre: 'Símbolo',
        valor: '$',
        opciones: [
          { valor: '', nombre: 'Ninguno', icono: '–' },
          { valor: '$', nombre: 'Dólar', icono: '$' },
          { valor: '€', nombre: 'Euro', icono: '€' },
          { valor: '%', nombre: 'Por ciento', icono: '%' },
          { valor: '+', nombre: 'Más', icono: '+' },
          { valor: 'k', nombre: 'Miles', icono: 'k' },
        ],
      },
      {
        id: 'lado',
        tipo: 'opciones',
        nombre: 'Posición del símbolo',
        valor: 'antes',
        opciones: [
          { valor: 'antes', nombre: 'Delante' },
          { valor: 'despues', nombre: 'Detrás' },
        ],
      },
      seconds('duracion', 'Duración', 2, 0.3, 6),
      { id: 'color', tipo: 'color', nombre: 'Color', valor: '#ffffff' },
      { id: 'letrero', tipo: 'texto', nombre: 'Letrero', valor: '' },
    ],
    acciones: [{ nuevaCapa: { pieza: 'num-contador', valor: '{hasta}', segundoTexto: '{simbolo}', diseno: '{lado}', cada: '{duracion}', colores: ['#3aa0ff', '{color}', '#111111'], texto: '{letrero}' } }],
  },
  {
    id: 'carrusel',
    nombre: 'Carrusel',
    grupo: 'Animar',
    descripcion: 'Tus fotos de la biblioteca pasando en un carrusel animado.',
    deSerie: true,
    ajustes: [
      { id: 'estilo', tipo: 'fichas', nombre: 'Estilo', valor: 'car-curva', opciones: CAROUSELS },
      seconds('cada', 'Cada', 1.4, 0.4, 4),
      { id: 'titulo', tipo: 'texto', nombre: 'Texto', valor: '' },
    ],
    acciones: [{ nuevaCapa: { pieza: '{estilo}', cada: '{cada}', texto: '{titulo}' } }],
  },
  {
    id: 'cursor-y-clic',
    nombre: 'Cursor y clic',
    grupo: 'Animar',
    descripcion: 'Un cursor que recorre la pantalla y hace clic, con desenfoque de movimiento.',
    deSerie: true,
    ajustes: [
      {
        id: 'diseno',
        tipo: 'fichas',
        nombre: 'Cursor',
        valor: 'mac',
        opciones: [
          { valor: 'mac', nombre: 'Mac' },
          { valor: 'windows', nombre: 'Windows' },
          { valor: 'moderna', nombre: 'Moderna' },
          { valor: 'mano', nombre: 'Mano' },
        ],
      },
      seconds('cada', 'Cada clic', 1.3, 0.8, 3),
    ],
    acciones: [{ nuevaCapa: { pieza: 'cl-cursor', diseno: '{diseno}', cada: '{cada}' } }],
  },
  {
    id: 'titulo-animado',
    nombre: 'Título animado',
    grupo: 'Texto',
    descripcion: 'Un título con letras que caen con estela o que se teclea con un cursor de color.',
    deSerie: true,
    ajustes: [
      {
        id: 'estilo',
        tipo: 'fichas',
        nombre: 'Estilo',
        valor: 'tx-caen',
        opciones: [
          { valor: 'tx-caen', nombre: 'Caen con estela' },
          { valor: 'tx-teclea', nombre: 'Tecleo' },
        ],
      },
      { id: 'texto', tipo: 'texto', nombre: 'Texto', valor: 'Tu texto' },
      { id: 'acento', tipo: 'color', nombre: 'Acento', valor: '#3aa0ff' },
      { id: 'color', tipo: 'color', nombre: 'Letras', valor: '#ffffff' },
    ],
    acciones: [{ nuevaCapa: { pieza: '{estilo}', texto: '{texto}', colores: ['{acento}', '{color}', '#111111'] } }],
  },
]
