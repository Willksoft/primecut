/**
 * El creador de plugins de la aplicación, sin escribir nada: se elige qué hace (animar una capa, animar un texto,
 * poner una pieza o una transición), con qué animaciones, piezas o transiciones, y qué ajustes verá quien lo use.
 * De eso («la receta») sale un plugin normal (ver plugins.ts), que guarda la receta para volver a editarlo.
 */
import { KINDS, type Unit } from './anim.ts'
import { TRANSITIONS } from './fx.ts'
// Las transiciones propias (k-…) se suman al catálogo al cargar su módulo.
import './ktrans.ts'
import { GRAPHICS } from './graphics.ts'
import { kitKind } from './kit.ts'
import { ENTRANCES } from './motion.ts'
import { PIXEL_TINT } from './pixelwipe.ts'
import { slugOfPlugin, versionOf, type PluginAction, type PluginControl, type PluginDef, type PluginOption } from './plugins.ts'

export type RecipeKind = 'clip' | 'texto' | 'pieza' | 'transicion'
/** Cuándo actúa una animación: «elegir» deja que lo decida quien usa el plugin. */
export type RecipeWhen = 'in' | 'out' | 'inout' | 'elegir'

export interface Recipe {
  tipo: RecipeKind
  /** Lo elegido (animaciones, efectos de texto, piezas o transiciones). Con más de uno, quien lo usa elige en fichas. */
  elegidos: string[]
  cuando: RecipeWhen
  duracion: number
  verDuracion: boolean
  color: string
  verColor: boolean
  por: Unit
  verPor: boolean
  texto: string
  verTexto: boolean
}

export interface Draft {
  nombre: string
  grupo: string
  descripcion: string
  /** Quién lo hizo y su versión («1.0»): viajan en el .pcp y avisan de las actualizaciones. */
  autor: string
  version: string
  receta: Recipe
}

export interface Choice {
  id: string
  name: string
  group: string
}

export const RECIPE_KINDS: { id: RecipeKind; name: string; hint: string }[] = [
  { id: 'clip', name: 'Animar capa', hint: 'Entradas y salidas de video, foto, forma o pieza' },
  { id: 'texto', name: 'Animar texto', hint: 'Letra a letra, por palabras o entero' },
  { id: 'pieza', name: 'Poner pieza', hint: 'Una pieza animada del catálogo' },
  { id: 'transicion', name: 'Transición', hint: 'En el corte entre dos clips' },
]

export const WHEN_CHOICES: { id: RecipeWhen; name: string }[] = [
  { id: 'in', name: 'Entrada' },
  { id: 'out', name: 'Salida' },
  { id: 'inout', name: 'Las dos' },
  { id: 'elegir', name: 'Que elija' },
]

export const UNIT_CHOICES: { id: Unit; name: string }[] = [
  { id: 'char', name: 'Letra' },
  { id: 'word', name: 'Palabra' },
  { id: 'line', name: 'Línea' },
  { id: 'all', name: 'Todo' },
]

export const MOST_CHOSEN = 24
const COLOR = /^#[0-9a-f]{6}$/i

const cache = new Map<RecipeKind, Choice[]>()
/** Lo que se puede elegir para cada tipo de plugin. */
export function choicesOf(tipo: RecipeKind): Choice[] {
  const known = cache.get(tipo)
  if (known) return known
  const made: Choice[] =
    tipo === 'clip'
      ? ENTRANCES.map((m) => ({ id: m.id, name: m.name, group: m.group }))
      : tipo === 'texto'
        ? KINDS.map((k) => ({ id: k.id, name: k.name, group: k.group }))
        : tipo === 'pieza'
          ? GRAPHICS.filter((g) => !g.kind.startsWith('propia')).map((g) => ({ id: g.kind, name: g.name, group: g.group }))
          : TRANSITIONS.map((t) => ({ id: t.id, name: t.name, group: t.group }))
  cache.set(tipo, made)
  return made
}

const nameOf = (tipo: RecipeKind, id: string) => choicesOf(tipo).find((c) => c.id === id)?.name ?? id

export const newRecipe = (tipo: RecipeKind): Recipe => ({
  tipo,
  elegidos: [],
  cuando: 'elegir',
  duracion: tipo === 'transicion' ? 0.6 : 0.8,
  verDuracion: true,
  color: PIXEL_TINT,
  verColor: true,
  por: 'char',
  verPor: true,
  texto: '',
  verTexto: tipo === 'pieza',
})

export const newDraft = (): Draft => ({ nombre: '', grupo: 'Mis plugins', descripcion: '', autor: '', version: '1.0', receta: newRecipe('clip') })

/** Si tiene sentido un color: barridos de píxeles en las animaciones de capa, o una sola pieza con colores. */
export function colorable(recipe: Recipe): boolean {
  if (recipe.tipo === 'clip') return recipe.elegidos.some((id) => ENTRANCES.find((m) => m.id === id)?.colored)
  if (recipe.tipo === 'pieza') return recipe.elegidos.length === 1 && (kitKind(recipe.elegidos[0])?.colors?.length ?? 0) >= 3
  return false
}

/** Si la pieza elegida lleva texto (una sola: con varias cada una trae el suyo). */
export const textable = (recipe: Recipe): boolean => recipe.tipo === 'pieza' && recipe.elegidos.length === 1 && kitKind(recipe.elegidos[0])?.text !== ''

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

/** La receta guardada en un plugin (o que llega de fuera), o null si no es una receta. */
export function tidyRecipe(raw: unknown): Recipe | null {
  if (!isObject(raw)) return null
  const tipo = RECIPE_KINDS.find((k) => k.id === raw.tipo)?.id
  if (!tipo) return null
  const base = newRecipe(tipo)
  const known = new Set(choicesOf(tipo).map((c) => c.id))
  const elegidos = Array.isArray(raw.elegidos) ? [...new Set(raw.elegidos.filter((id): id is string => typeof id === 'string' && known.has(id)))].slice(0, MOST_CHOSEN) : []
  const duracion = typeof raw.duracion === 'number' && Number.isFinite(raw.duracion) ? Math.max(0.1, Math.min(3, raw.duracion)) : base.duracion
  return {
    tipo,
    elegidos,
    cuando: WHEN_CHOICES.find((w) => w.id === raw.cuando)?.id ?? base.cuando,
    duracion,
    verDuracion: typeof raw.verDuracion === 'boolean' ? raw.verDuracion : base.verDuracion,
    color: typeof raw.color === 'string' && COLOR.test(raw.color) ? raw.color.toLowerCase() : base.color,
    verColor: typeof raw.verColor === 'boolean' ? raw.verColor : base.verColor,
    por: UNIT_CHOICES.find((u) => u.id === raw.por)?.id ?? base.por,
    verPor: typeof raw.verPor === 'boolean' ? raw.verPor : base.verPor,
    texto: typeof raw.texto === 'string' ? raw.texto.slice(0, 200) : '',
    verTexto: typeof raw.verTexto === 'boolean' ? raw.verTexto : base.verTexto,
  }
}

const STYLE_NAME: Record<RecipeKind, string> = { clip: 'Animación', texto: 'Animación', pieza: 'Pieza', transicion: 'Transición' }
const AUTO_ABOUT: Record<RecipeKind, string> = {
  clip: 'Anima la capa elegida.',
  texto: 'Anima el texto elegido; sin texto elegido, crea uno.',
  pieza: 'Pone una pieza animada en el cursor.',
  transicion: 'Pone una transición en el corte del clip elegido.',
}

/** El plugin que sale de lo que se eligió en el creador (con su receta dentro, para volver a editarlo). */
export function buildPlugin(draft: Draft): PluginDef {
  const r = draft.receta
  const nombre = draft.nombre.trim().slice(0, 40) || 'Mi plugin'
  const ajustes: PluginControl[] = []
  const many = r.elegidos.length > 1
  const pick = many ? '{estilo}' : (r.elegidos[0] ?? '')
  if (many) {
    const opciones: PluginOption[] = r.elegidos.map((id) => ({ valor: id, nombre: nameOf(r.tipo, id) }))
    ajustes.push({ id: 'estilo', tipo: 'fichas', nombre: STYLE_NAME[r.tipo], valor: r.elegidos[0], opciones })
  }
  const animates = r.tipo === 'clip' || r.tipo === 'texto'
  if (animates && r.cuando === 'elegir') ajustes.push({ id: 'cuando', tipo: 'opciones', nombre: 'Cuándo', valor: 'in', opciones: WHEN_CHOICES.slice(0, 3).map((w) => ({ valor: w.id, nombre: w.name })) })
  if (r.tipo === 'texto' && r.verPor) ajustes.push({ id: 'por', tipo: 'opciones', nombre: 'Por', valor: r.por, opciones: UNIT_CHOICES.map((u) => ({ valor: u.id, nombre: u.name })) })
  const timed = r.tipo !== 'pieza'
  if (timed && r.verDuracion) ajustes.push({ id: 'duracion', tipo: 'deslizador', nombre: 'Duración', valor: r.duracion, min: 0.1, max: 3, paso: 0.05, unidad: 's' })
  const colored = colorable(r)
  if (colored && r.verColor) ajustes.push({ id: 'color', tipo: 'color', nombre: 'Color', valor: r.color })
  const texted = textable(r)
  if (texted && r.verTexto) ajustes.push({ id: 'texto', tipo: 'texto', nombre: 'Texto', valor: r.texto })
  const seconds = r.verDuracion ? '{duracion}' : r.duracion
  const color = r.verColor ? '{color}' : r.color
  // Las de entrada y salida: fijas o, si elige quien lo usa, cada una con su «si».
  const timing = (make: (slot: 'entrada' | 'salida') => Record<string, unknown>): PluginAction[] => {
    if (r.cuando === 'elegir')
      return [
        { si: { cuando: ['in', 'inout'] }, capa: make('entrada') },
        { si: { cuando: ['out', 'inout'] }, capa: make('salida') },
      ]
    const slots = r.cuando === 'inout' ? (['entrada', 'salida'] as const) : r.cuando === 'out' ? (['salida'] as const) : (['entrada'] as const)
    return slots.map((slot) => ({ capa: make(slot) }))
  }
  let acciones: PluginAction[] = []
  if (r.tipo === 'clip') acciones = timing((slot) => ({ animacion: { [slot]: { animacion: pick, segundos: seconds, ...(colored ? { color } : {}), ...(colored ? { curva: 'smooth' } : {}) } } }))
  if (r.tipo === 'texto') acciones = timing((slot) => ({ [slot]: `${pick}|${r.verPor ? '{por}' : r.por}|forward`, tiempoAnim: seconds }))
  if (r.tipo === 'pieza') {
    const rest = kitKind(r.elegidos[0] ?? '')?.colors?.slice(1) ?? []
    const text = r.verTexto && texted ? '{texto}' : r.texto.trim()
    acciones = [{ nuevaCapa: { pieza: pick, ...(texted && text ? { texto: text } : {}), ...(colored ? { colores: [color, ...rest] } : {}) } }]
  }
  if (r.tipo === 'transicion') acciones = [{ corte: { transicion: pick, segundos: seconds } }]
  return {
    id: slugOfPlugin(nombre) || 'mi-plugin',
    nombre,
    grupo: draft.grupo.trim().slice(0, 30) || 'Mis plugins',
    descripcion: draft.descripcion.trim().slice(0, 300) || AUTO_ABOUT[r.tipo],
    ajustes,
    acciones,
    receta: { ...r },
    ...(draft.autor.trim() ? { autor: draft.autor.trim().slice(0, 40) } : {}),
    ...(versionOf(draft.version) ? { version: versionOf(draft.version) } : {}),
  }
}

/** La receta para editar un plugin hecho con el creador (los demás se editan como JSON). */
export function draftOf(plugin: PluginDef): Draft | null {
  const receta = tidyRecipe(plugin.receta)
  return receta ? { nombre: plugin.nombre, grupo: plugin.grupo, descripcion: plugin.descripcion, autor: plugin.autor ?? '', version: plugin.version ?? '', receta } : null
}
