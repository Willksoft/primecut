/**
 * La biblioteca sacada de los proyectos listos: sus elementos (grupos de capas), fondos, textos,
 * acabados de color y movimientos. Se calcula sola, así que cada proyecto que se añada aporta todo
 * lo suyo sin copiar nada a mano. Para eso las capas se nombran «Grupo: parte».
 */
import type { Item } from './connected.ts'
import { ADJUSTMENT } from './fx.ts'
import type { Keyframe } from './keyframes.ts'
import { MATERIAL_PRESETS, type MaterialPreset } from './material-presets.ts'
import type { MotionPlan } from './motionplans.ts'
import { loose, type MyElement, type MyFinish, type MyMove } from './mylibrary.ts'
import { READY, readyVersion } from './ready.ts'
import { fontFamilyKey, fontName, FONTS, type Title } from './title.ts'

export type ElementGroup = 'Fondos' | 'Interfaz' | 'Textos' | 'Transiciones'

export interface ProjectElement {
  id: string
  name: string
  project: string
  group: ElementGroup
  ratio: MotionPlan['ratio']
  /** Las capas, con sus instantes desde la primera y sus pistas desde la de abajo. */
  items: Item[]
}

export interface ProjectText {
  id: string
  name: string
  project: string
  title: Title
  /** El modo de fusión de la capa con lo que tiene debajo (ver blend.ts), si lo llevaba. */
  blend?: string
}

export interface ProjectMove {
  id: string
  name: string
  project: string
  /** Claves desde que empieza la capa, en segundos. */
  keys: Keyframe[]
}

/** Una letra que usa algún proyecto listo: así cada recreación deja sus letras en la biblioteca. */
export interface ProjectFont {
  /** Lo que se guarda en el texto, como en las letras del catálogo. */
  value: string
  name: string
  /** Los proyectos que la usan, en el orden de la lista de proyectos. */
  projects: string[]
  /** Los grosores con que la usan sus textos (100 a 900), de menor a mayor. */
  weights: number[]
}

export interface ProjectLibrary {
  elements: ProjectElement[]
  texts: ProjectText[]
  finishes: MaterialPreset[]
  moves: ProjectMove[]
  fonts: ProjectFont[]
}

/** Un grupo de más capas que esto es una escena entera, no un elemento. */
const MOST_LAYERS = 40
const WIDTH = { '16:9': 16 / 9, '9:16': 9 / 16, '4:5': 4 / 5 }

const short = (name: string) => name.replace(/\s*\(en capas\)/, '').replace(/^Plantilla: /, 'Plantilla ')
const prefix = (item: Item) => (item.name ?? '').split(':')[0].trim()
const guide = (item: Item) => /^Guía\b/.test(item.name ?? '')
/** Las capas de una transición: formas y capas de ajuste con efectos de cámara, brillo o desenfoque. */
const transition = (item: Item) => /^Transici[oó]n/.test(item.name ?? '')
const slug = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

const fancy = (t: Title) => Boolean(t.material || t.gradient || t.fx || t.animators?.length || t.graphic || (t.shape && (t.shape.color2 || t.shape.paint || t.shape.photo)))

/** Cómo está hecha una capa, sin su sitio ni lo que dice: para no repetir lo que es igual. */
const make = (t: Title | undefined) =>
  !t ? 'ajuste' : [t.graphic?.code ?? t.graphic?.kind ?? t.shape?.kind ?? 'text', t.color, t.shape?.color2 ?? '', t.shape?.paint ?? '', t.material?.design ?? t.material?.kind ?? '', t.gradient?.join('') ?? '', t.font ?? '', t.fx?.glow?.color ?? ''].join(',')

const full = (t: Title | undefined, ratio: MotionPlan['ratio']) =>
  Boolean(t && (t.graphic?.kind.startsWith('bg-') || (t.shape?.kind === 'rect' && t.shape.width >= WIDTH[ratio] * 0.97 && t.shape.height >= 0.97)))

/** El texto de muestra: la primera línea, sin pasarse. */
const sample = (value: string) => {
  const line = value.split('\n')[0].replace(/\|$/, '').trim()
  return line.length > 28 ? `${line.slice(0, 27).trimEnd()}…` : line || 'Texto'
}

/** El color a grandes rasgos: dos acabados casi iguales cuentan como uno. */
const rough = (color: string) => [1, 3, 5].map((i) => Math.round(parseInt(color.slice(i, i + 2), 16) / 72)).join('')

const moved = (keys: Keyframe[]) => keys.some((k) => Math.abs(k.x - keys[0].x) > 0.02 || Math.abs(k.y - keys[0].y) > 0.02 || Math.abs(k.zoom - keys[0].zoom) > 0.08 || Math.abs(k.rotate - keys[0].rotate) > 4)

let known: ProjectLibrary | null = null
/** Con qué versión de READY se calculó: las recreaciones llegan después y hay que rehacerlo. */
let knownAt = -1

/** Lo derivado de los proyectos listos que vienen con la aplicación (los propios, ya guardados como elementos, no se vuelven a recorrer). */
function derived(): ProjectLibrary {
  if (known && knownAt === readyVersion()) return known
  knownAt = readyVersion()
  const elements: ProjectElement[] = []
  const texts: ProjectText[] = []
  const finishes: MaterialPreset[] = []
  const moves: ProjectMove[] = []
  const fonts = new Map<string, ProjectFont>()
  const useFont = (value: string | undefined, project: string, weight?: number) => {
    if (!value?.trim()) return
    const key = fontFamilyKey(value)
    const font = fonts.get(key) ?? { value, name: fontName(value), projects: [], weights: [] }
    if (!font.projects.includes(project)) font.projects.push(project)
    if (weight && !font.weights.includes(weight)) font.weights = [...font.weights, weight].sort((a, b) => a - b)
    fonts.set(key, font)
  }
  const seen = new Set<string>()
  const fresh = (key: string) => (seen.has(key) ? false : (seen.add(key), true))
  const ids = new Set<string>()
  const id = (...parts: string[]) => {
    const base = parts.map(slug).join('-')
    let made = base
    for (let n = 2; ids.has(made); n++) made = `${base}-${n}`
    ids.add(made)
    return made
  }
  // Los materiales de siempre no cuentan como nuevos.
  for (const preset of MATERIAL_PRESETS) if (preset.material) seen.add(`material:${JSON.stringify(preset.material)}`)

  for (const ready of READY.filter((r) => !r.id.startsWith('mi-'))) {
    const plan = ready.plan([])
    const project = short(ready.name)
    const drawn = plan.items.filter((i) => (i.title || (i.mediaId === ADJUSTMENT && transition(i))) && !guide(i))
    // Las letras de todos sus textos y piezas, también en los proyectos hechos solo de piezas.
    for (const item of drawn) {
      const t = item.title
      if (!t) continue
      useFont(t.font, project, t.text.trim() && !t.shape && !t.graphic ? (t.weight ?? (t.bold ? 700 : 400)) : undefined)
      useFont(t.graphic?.font, project)
    }
    // Los proyectos hechos de piezas enteras ya tienen sus piezas en «Gráficos».
    if (!drawn.some((i) => !i.title?.graphic)) continue

    const groups = new Map<string, Item[]>()
    for (const item of drawn) if (item.name) groups.set(prefix(item), [...(groups.get(prefix(item)) ?? []), item])
    for (const [name, group] of groups) {
      if (group.length > MOST_LAYERS || (group.length < 2 && !group.some(transition) && !(group[0].title && fancy(group[0].title)))) continue
      // Un solo texto o una sola pieza del catálogo ya salen como texto o en «Gráficos»; una pieza propia no está en él.
      if (group.length === 1 && !group[0].title?.shape && !group[0].title?.graphic?.code && !transition(group[0])) continue
      // Cada transición cuenta aparte: se parecen en sus capas, pero hacen cosas distintas.
      if (!fresh(group.some(transition) ? `transition:${ready.id}:${name}` : `element:${group.map((i) => make(i.title)).sort().join('|')}`)) continue
      const group_: ElementGroup = group.some(transition)
        ? 'Transiciones'
        : group.some((i) => full(i.title, plan.ratio))
          ? 'Fondos'
          : group.every((i) => !i.title?.shape && !i.title?.graphic)
            ? 'Textos'
            : 'Interfaz'
      elements.push({ id: id(ready.id, name), name, project, group: group_, ratio: plan.ratio, items: loose(group) })
    }

    for (const item of drawn) {
      const t = item.title
      if (!t) continue
      const label = `${project} · ${prefix(item) || 'capa'}`
      // Textos: cada manera distinta de vestirlos.
      if (!t.shape && !t.graphic && t.text.trim()) {
        const look = JSON.stringify([t.font, t.bold, t.italic, t.color, t.gradient, t.material, t.uppercase, t.fx, t.animIn, t.animators, t.box, t.boxColor, t.outline, item.blend])
        // Como estilo va centrado: el borde por el que se sujetaba es cosa de su sitio en la plantilla.
        const { pin: _pin, ...plain } = t
        if (fresh(`text:${look}`))
          texts.push({ id: id(ready.id, 'texto', prefix(item)), name: label, project, title: { ...plain, text: sample(t.text), x: 0.5, y: 0.5, align: 'center' }, ...(item.blend ? { blend: item.blend } : {}) })
      }
      // Materiales usados tal cual.
      if (t.material && fresh(`material:${JSON.stringify(t.material)}`)) finishes.push({ id: id(ready.id, 'material', prefix(item)), name: label, group: 'De plantillas', material: { ...t.material } })
      // Acabados de color: degradados, rellenos y resplandores.
      const colors = t.shape ? [t.color, ...(t.shape.color2 ? [t.shape.color2, ...(t.shape.color3 ? [t.shape.color3] : [])] : [])] : (t.gradient ?? [t.color])
      const glow = t.fx?.glow
      const rich = colors.length > 1 || Boolean(glow)
      if (rich && !t.material && fresh(`finish:${colors.map(rough).join()}:${glow ? rough(glow.color) : ''}:${t.shape?.paint ?? ''}`))
        finishes.push({
          id: id(ready.id, 'acabado', prefix(item)),
          name: label,
          group: 'De plantillas',
          finish: { colors, ...(t.shape?.paint ? { paint: t.shape.paint } : {}), ...(glow ? { glow } : {}) },
        })
      // Movimientos de entrada: lo que hace en su primer segundo y poco.
      const keys = (item.keys ?? []).filter((k) => k.at - item.from <= 1.2).map((k) => ({ ...k, at: Math.round((k.at - item.from) * 1000) / 1000 }))
      if (keys.length >= 2 && moved(keys)) {
        const look = keys.map((k) => [k.at, k.x, k.y, k.zoom, k.rotate, k.opacity].map((v) => Math.round(v * 20)).join()).join(';')
        if (fresh(`move:${look}`)) moves.push({ id: id(ready.id, 'mueve', prefix(item)), name: label, project, keys })
      }
    }
  }
  // La misma letra traída con la aplicación y de Google (Inter, DM Sans…) se ve igual: una sola, con la de la
  // aplicación, que no hay que descargar, y los proyectos de las dos.
  const byName = new Map<string, ProjectFont>()
  for (const font of fonts.values()) {
    const name = font.name.toLowerCase()
    const other = byName.get(name)
    const kept = !other || FONTS.some((f) => f.id === font.value) ? font : other
    byName.set(
      name,
      other ? { ...kept, projects: [...new Set([...other.projects, ...font.projects])], weights: [...new Set([...other.weights, ...font.weights])].sort((a, b) => a - b) } : font,
    )
  }
  known = { elements, texts, finishes, moves, fonts: [...byName.values()] }
  return known
}

const MINE = 'Mi biblioteca'
let mineParts: { elementos: MyElement[]; movimientos: MyMove[]; acabados: MyFinish[] } = { elementos: [], movimientos: [], acabados: [] }
let merged: ProjectLibrary | null = null
let mergedFrom: ProjectLibrary | null = null

/** Lo propio (ver mylibrary.ts): sus elementos, transiciones, movimientos y acabados valen como los de los proyectos, y van primero. */
export const setMyParts = (parts: { elementos: MyElement[]; movimientos: MyMove[]; acabados: MyFinish[] }): void => {
  mineParts = parts
  merged = null
}

/** Todo lo de los proyectos y lo propio. */
export function projectLibrary(): ProjectLibrary {
  const base = derived()
  if (merged && mergedFrom === base) return merged
  mergedFrom = base
  merged = {
    elements: [...mineParts.elementos.map((e): ProjectElement => ({ id: e.id, name: e.name, project: MINE, group: e.group, ratio: e.ratio, items: e.items })), ...base.elements],
    texts: base.texts,
    finishes: base.finishes,
    moves: [...mineParts.movimientos.map((m): ProjectMove => ({ id: m.id, name: m.name, project: MINE, keys: m.keys })), ...base.moves],
    fonts: base.fonts,
  }
  return merged
}

let mine: MaterialPreset[] = []
/** Los materiales propios (ver mylibrary.ts): quien los guarda los pone aquí para que valgan como los demás. */
export const setMyMaterials = (list: MaterialPreset[]): void => {
  mine = list
}

/** Los materiales de siempre, los sacados de los proyectos y los propios. */
export const allMaterials = (): MaterialPreset[] => [
  ...MATERIAL_PRESETS,
  ...projectLibrary().finishes,
  ...mineParts.acabados.map((f): MaterialPreset => ({ id: f.id, name: f.name, group: 'Mis acabados', finish: f.finish })),
  ...mine,
]
export const findMaterial = (id: string): MaterialPreset | undefined => allMaterials().find((m) => m.id === id)
