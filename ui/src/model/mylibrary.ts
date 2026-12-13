/**
 * La biblioteca propia: lo que cada persona (o su IA) guarda para volver a usarlo, sin tocar el código: materiales y
 * degradados con sus colores, estilos de texto (con su modo de fusión) y de varios textos, elementos (grupos de capas:
 * fondos, interfaz, textos y transiciones), movimientos, acabados, efectos y proyectos enteros como plantillas. Es un
 * solo archivo JSON (versión 2; la 1 se sigue leyendo): la aplicación lo guarda en su almacén, se exporta e importa, y
 * las IA lo leen y lo escriben con `primecut_biblioteca`. Todo lo que llega de fuera se revisa aquí antes de usarse.
 */
import type { Item } from './connected.ts'
import { ADJUSTMENT } from './fx.ts'
import type { Keyframe } from './keyframes.ts'
import { layer } from './layered.ts'
import { parseMine, type MyEffect } from './myeffects.ts'
import { parse, restore, type ProjectFile } from './project.ts'
import { PARAMS } from './animfx.ts'
import { compileFormula } from './formula.ts'
import { tidyCurve, type Curve, type Point } from './ramp.ts'
import type { MaterialPreset } from './material-presets.ts'
import { MATERIAL_KINDS, type Material } from './material.ts'
import { TITLE, type Title } from './title.ts'
import { PIEZA_PROPIA, validarPieza } from './ownpiece.ts'
import { CAPA_HTML, revisarHtml } from './htmllayer.ts'
import { adoptModels, modelsOf } from './models.ts'
import { sanearAjustes } from './ownpiece-adjust.ts'
import { PLUGINS, tidyPlugin, type PluginDef } from './plugins.ts'

export interface MyMaterial {
  id: string
  name: string
  material: Material
}

/** Un texto del estilo: lo que dice y cómo se ve, cuándo entra (segundos desde el principio) y cuánto dura. */
export interface MyPackPart {
  title: Title
  at: number
  length: number
  rotate?: number
}

export interface MyPack {
  id: string
  name: string
  group: string
  /** Con movimiento (sale en «Animados») o quieto (sale en «Estilos»). */
  animated: boolean
  parts: MyPackPart[]
}

export interface MyTextStyle {
  name: string
  style: Omit<Title, 'text'>
  /** El modo de fusión de la capa con lo de debajo (ver blend.ts): «difference», «overlay», «multiply»… */
  blend?: string
}

export type MyElementGroup = 'Fondos' | 'Interfaz' | 'Textos' | 'Transiciones'
export const ELEMENT_GROUPS: MyElementGroup[] = ['Fondos', 'Interfaz', 'Textos', 'Transiciones']
export type MyRatio = '16:9' | '9:16' | '4:5'

/** Un grupo de capas (textos, formas, piezas y capas de ajuste) que se pone entero donde se quiera: también las transiciones. */
export interface MyElement {
  id: string
  name: string
  group: MyElementGroup
  ratio: MyRatio
  /** Las capas, con sus instantes desde la primera y sus pistas desde la de abajo (1, 2…). */
  items: Item[]
}

/** Un movimiento de entrada: claves desde que empieza la capa, en segundos. */
export interface MyMove {
  id: string
  name: string
  keys: Keyframe[]
}

/** Un acabado de color: degradado, relleno de la forma y resplandor. */
export interface MyFinish {
  id: string
  name: string
  finish: { colors: string[]; paint?: string; glow?: { color: string; size: number; strength: number } }
}

/** Un proyecto entero como plantilla: solo textos, formas y capas de ajuste (sin tus fotos ni videos). */
export interface MyProject {
  id: string
  name: string
  note: string
  /** Segundo que se enseña quieto en la ficha. */
  poster: number
  data: ProjectFile
}

/** Los ajustes de un clip (aspecto, fusión, color, filtro, efectos) guardados para aplicarlos a otros. */
export interface MyPreset {
  name: string
  values: Record<string, unknown>
}

/** Una curva de velocidad. */
export interface MyCurve {
  name: string
  points: Curve
}

/** Un efecto nuevo hecho con fórmulas: cada número del efecto (de PARAMS) sale de una cuenta en `t` (segundos) y `a` (intensidad). */
export interface MyNewEffect {
  id: string
  name: string
  params: Record<string, string>
}

/** Una foto que viaja con la biblioteca (para plantillas y elementos): se pide como «mi-img:id» en una forma o pieza. */
export interface MyImage {
  id: string
  name: string
  /** `data:image/png|jpeg|webp;base64,…` */
  data: string
}

/**
 * Un video, un sonido o una foto grande que viaja en el paquete (.zip) de la biblioteca, en su carpeta `medios/`. El archivo
 * vive junto a la biblioteca; las plantillas lo piden por su ruta «medios/nombre.ext».
 */
export interface MyMedia {
  id: string
  name: string
  kind: 'video' | 'audio' | 'imagen'
  /** «medios/nombre.ext», relativa a la carpeta de la biblioteca. */
  file: string
  bytes: number
}

/** La ruta de un medio de la biblioteca: solo esta forma viaja, nunca la de tu equipo. */
export const MEDIA_PATH = /^medios\/[A-Za-z0-9._-]{1,80}$/

export interface MyLibrary {
  version: 2
  materiales: MyMaterial[]
  packs: MyPack[]
  estilos: MyTextStyle[]
  elementos: MyElement[]
  movimientos: MyMove[]
  acabados: MyFinish[]
  efectos: MyEffect[]
  proyectos: MyProject[]
  preajustes: MyPreset[]
  curvas: MyCurve[]
  efectosNuevos: MyNewEffect[]
  imagenes: MyImage[]
  medios: MyMedia[]
  /** Plugins propios (ver plugins.ts): ajustes con vista previa y acciones que se aplican con un botón. */
  plugins: PluginDef[]
}

export const MY_GROUP = 'Mis materiales'
export const MY_PACKS = 'Mis estilos de varios textos'
const MOST = 300
const MOST_PARTS = 4
/** Tope de capas de un elemento, de claves de un movimiento y de tamaño de un proyecto guardado. */
const MOST_ITEMS = 60
const MOST_KEYS = 24
const MOST_PROJECT = 3_000_000
const MOST_IMAGE = 900_000
/** Lo que puede pesar el modelo 3D de una pieza guardada (empaquetado, unos 6 MB de texto). */
const MOST_MODEL = 6_000_000
const MOST_IMAGES = 16
const MOST_IMAGES_TOTAL = 6_000_000
const MOST_PARAMS = 24

/** Cuántas cosas caben de cada clase. Al leer la biblioteca, lo que pase de aquí se recorta: antes de guardar hay que mirarlo. */
export const CAPS = {
  materiales: MOST, packs: MOST, estilos: MOST, elementos: MOST, movimientos: MOST, acabados: MOST, efectos: MOST, preajustes: MOST,
  curvas: MOST, efectosNuevos: MOST, plugins: MOST, imagenes: MOST_IMAGES, medios: 200, proyectos: 40,
} as const

/** La clase que no admite lo que se quiere añadir (se perdería sin avisar), o null si cabe todo. */
export const noRoomFor = (before: MyLibrary, wanted: MyLibrary): keyof typeof CAPS | null =>
  (Object.keys(CAPS) as (keyof typeof CAPS)[]).find((kind) => wanted[kind].length > CAPS[kind] && wanted[kind].length > before[kind].length) ?? null

export const emptyLibrary = (): MyLibrary => ({ version: 2, materiales: [], packs: [], estilos: [], elementos: [], movimientos: [], acabados: [], efectos: [], proyectos: [], preajustes: [], curvas: [], efectosNuevos: [], imagenes: [], medios: [], plugins: [] })

export const slugOf = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48)

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const name = (v: unknown, fallback: string) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 60) : fallback)
const color = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(v)
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

/** Un título de fuera: tiene que parecerlo y llevar colores válidos. */
function title(v: unknown): Title | null {
  if (!isObject(v) || typeof v.text !== 'string' || !finite(v.size) || !color(v.color)) return null
  if (v.size <= 0 || v.size > 1) return null
  if (v.graphic !== undefined || v.cutout !== undefined) return null
  return JSON.parse(JSON.stringify(v)) as Title
}

function material(v: unknown): Material | null {
  if (!isObject(v) || !MATERIAL_KINDS.some(([kind]) => kind === v.kind)) return null
  for (const key of ['tint', 'tint2', 'tint3'] as const) if (v[key] !== undefined && !color(v[key])) return null
  return JSON.parse(JSON.stringify(v)) as Material
}

/** Las fotos de muestra de la aplicación y las de la propia biblioteca («mi-img:nombre») son las que viajan. */
const isSample = (id: unknown): id is string => typeof id === 'string' && /^(muestra|cara):/.test(id) || (typeof id === 'string' && /^mi-img:[a-z0-9-]{1,48}$/.test(id))
const BLENDS = ['multiply', 'screen', 'overlay', 'softlight', 'hardlight', 'lighten', 'darken', 'difference', 'exclusion', 'dodge', 'burn']
const blend = (v: unknown): string | undefined => (typeof v === 'string' && BLENDS.includes(v) ? v : undefined)
const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v))
const round3 = (v: number) => Math.round(v * 1000) / 1000

/** Lo de una capa que depende de tu equipo o de tu video (recortes, ir detrás de alguien, rutas de fotos) no viaja. */
function plain(v: Record<string, unknown>): Record<string, unknown> {
  const { follow: _a, behind: _b, cutout: _c, matte: _d, sfxOf: _e, sound: _f, link: _g, ...rest } = v
  return JSON.parse(JSON.stringify(rest)) as Record<string, unknown>
}

/** Una capa de texto, forma, pieza o ajuste de fuera: sin fotos, videos ni sonidos de tu equipo. */
export function tidyItem(v: unknown): Item | null {
  if (!isObject(v) || !finite(v.at) || !finite(v.from) || !finite(v.to) || !finite(v.lane)) return null
  if (v.to <= v.from || v.at < 0 || v.at > 3600 || v.lane < 1 || v.lane > 64) return null
  const out = plain(v)
  if (v.mediaId === TITLE) {
    const t = v.title
    if (!isObject(t) || typeof t.text !== 'string' || !finite(t.size) || t.size <= 0 || t.size > 2 || !color(t.color)) return null
    const own = out.title as Record<string, unknown>
    const shape = isObject(own.shape) ? own.shape : null
    if (shape && shape.photo !== undefined && !isSample(shape.photo)) delete shape.photo
    const graphic = isObject(own.graphic) ? own.graphic : null
    if (graphic) {
      delete graphic.logo
      if (Array.isArray(graphic.images)) graphic.images = graphic.images.filter(isSample)
      // El guion de una pieza propia se revisa al importar: lo que no pase la lista blanca no entra.
      if (graphic.code !== undefined) {
        // El de una capa HTML también: se pinta como imagen (sin guiones), pero tiene que ser HTML y de un tamaño razonable.
        const html = graphic.kind === CAPA_HTML && !revisarHtml(graphic.code)
        if (!html && (typeof graphic.code !== 'string' || graphic.kind !== PIEZA_PROPIA || validarPieza(graphic.code))) delete graphic.code
      }
      // Un modelo 3D viaja con su pieza; sin él (o si es enorme) la capa no vale.
      if (graphic.models !== undefined) {
        adoptModels(graphic.modelData)
        const models = Array.isArray(graphic.models) ? modelsOf([own as unknown as Title]) : undefined
        if (!models || JSON.stringify(models).length > MOST_MODEL) return null
        graphic.modelData = models
      }
      if (graphic.kind === PIEZA_PROPIA && graphic.ajustes !== undefined) {
        const ajustes = sanearAjustes(graphic.ajustes)
        if (Object.keys(ajustes).length) graphic.ajustes = ajustes
        else delete graphic.ajustes
      } else if (graphic.kind !== PIEZA_PROPIA) delete graphic.ajustes
    }
  } else if (v.mediaId !== ADJUSTMENT) return null
  const b = blend(v.blend)
  if (b) out.blend = b
  else delete out.blend
  return { ...out, id: 0, mediaId: v.mediaId, at: round3(v.at), lane: Math.round(v.lane), from: v.from, to: v.to } as unknown as Item
}

/** Las capas de un grupo, listas para ponerse en otro sitio: instantes desde la primera, pistas desde la de abajo. */
export function loose(group: Item[]): Item[] {
  const start = Math.min(...group.map((i) => i.at))
  const lanes = [...new Set(group.map((i) => i.lane))].sort((a, b) => a - b)
  // Solo se conservan los recortes entre capas del propio grupo.
  const links = new Set(group.map((i) => i.link).filter((l) => l !== undefined))
  const used = new Set(group.map((i) => i.matte?.link).filter((l) => l !== undefined && links.has(l)))
  // Sin el recorte de una persona ni lo de ir detrás de ella: eso es del video de cada proyecto.
  return group.map(({ follow: _, behind: __, cutout: ___, matte, link, ...item }) => ({
    ...item,
    at: Math.round((item.at - start) * 1000) / 1000,
    lane: lanes.indexOf(item.lane) + 1,
    ...(link !== undefined && used.has(link) ? { link } : {}),
    ...(matte && used.has(matte.link) ? { matte } : {}),
  }))
}

function keyframe(k: unknown): Keyframe | null {
  if (!isObject(k) || !finite(k.at) || k.at < 0 || k.at > 600) return null
  for (const key of ['x', 'y', 'zoom', 'rotate', 'opacity'] as const) if (!finite(k[key])) return null
  return JSON.parse(JSON.stringify(k)) as Keyframe
}

/**
 * Un proyecto de fuera como plantilla: lo dibujado (textos, formas, piezas, ajustes) y los videos, sonidos y fotos que están
 * en la carpeta de la biblioteca («medios/…»). Nada de tu equipo: ni rutas, ni recortes de personas, ni fotos sueltas.
 */
function project(v: unknown): ProjectFile | null {
  try {
    if (!isObject(v) || JSON.stringify(v).length > MOST_PROJECT) return null
    // Una plantilla lleva la línea de tiempo que se ve, no las demás del proyecto.
    const { sequences: _s, sequence: _q, ...file } = parse(JSON.parse(JSON.stringify(v)))
    const kept = new Map<number, number>()
    const media: string[] = []
    file.media.forEach((path, i) => {
      if (MEDIA_PATH.test(path) && !kept.has(i)) {
        kept.set(i, media.length)
        media.push(path)
      }
    })
    type Saved = Record<string, unknown> & { media: number }
    const inside = (c: Saved): boolean => {
      const inner = c.inner as { clips?: Saved[]; items?: Saved[] } | undefined
      return Boolean(inner && [...(inner.clips ?? []), ...(inner.items ?? [])].some((x) => x.media >= 0 || inside(x)))
    }
    const clean = (original: Saved): Saved | null => {
      if (original.media >= 0 && !kept.has(original.media)) return null
      if (original.media === -4 && inside(original)) return null
      // Lo que apunta a archivos de tu equipo (recortes, detrás de una persona, sonido de referencia) no viaja.
      const { cutout: _a, behind: _b, sound: _c, steady: _d, clean: _e, ...rest } = original
      const copy: Saved = { ...rest, media: original.media >= 0 ? kept.get(original.media)! : original.media }
      const t = copy.title as Record<string, unknown> | undefined
      if (t) {
        const shape = isObject(t.shape) ? { ...t.shape } : undefined
        if (shape && shape.photo !== undefined && !isSample(shape.photo)) delete shape.photo
        const graphic = isObject(t.graphic) ? { ...t.graphic } : undefined
        if (graphic) {
          delete graphic.logo
          if (Array.isArray(graphic.images)) {
            const all = graphic.images as unknown[]
            const own = all.filter(isSample)
            graphic.images = own
            if (own.length !== all.length) delete graphic.fit
          }
        }
        copy.title = { ...t, ...(shape ? { shape } : {}), ...(graphic ? { graphic } : {}) }
      }
      return copy
    }
    const clips = (file.clips as unknown as Saved[]).map(clean).filter((c): c is Saved => c !== null)
    const items = ((file.items ?? []) as unknown as Saved[]).map(clean).filter((c): c is Saved => c !== null)
    const out = { ...file, media, clips, items } as unknown as ProjectFile
    if (!out.clips.length || out.items!.length > 600) return null
    restore(out, media.map(() => null))
    return out
  } catch {
    return null
  }
}

/** Lo que entra por fuera (un archivo, una IA): se queda solo con lo que vale, y con ids que no se repiten. */
export function tidyLibrary(raw: unknown): MyLibrary {
  const out = emptyLibrary()
  if (!isObject(raw)) return out
  const ids = new Set<string>()
  const unique = (base: string) => {
    let id = base || 'sin-nombre'
    for (let n = 2; ids.has(id); n++) id = `${base}-${n}`
    ids.add(id)
    return id
  }
  for (const m of Array.isArray(raw.materiales) ? raw.materiales.slice(0, MOST) : []) {
    const made = isObject(m) ? material(m.material) : null
    if (!isObject(m) || !made) continue
    const label = name(m.name, 'Mi material')
    out.materiales.push({ id: unique(`mi-${slugOf(typeof m.id === 'string' ? m.id.replace(/^mi-/, '') : label)}`), name: label, material: made })
  }
  for (const p of Array.isArray(raw.packs) ? raw.packs.slice(0, MOST) : []) {
    if (!isObject(p) || !Array.isArray(p.parts)) continue
    const parts: MyPackPart[] = []
    for (const part of p.parts.slice(0, MOST_PARTS)) {
      const made = isObject(part) ? title(part.title) : null
      if (!isObject(part) || !made) continue
      parts.push({
        title: made,
        at: finite(part.at) ? Math.max(0, Math.min(600, part.at)) : 0,
        length: finite(part.length) ? Math.max(0.2, Math.min(600, part.length)) : 3.2,
        ...(finite(part.rotate) && part.rotate ? { rotate: Math.max(-180, Math.min(180, part.rotate)) } : {}),
      })
    }
    if (parts.length < 2) continue
    const label = name(p.name, 'Mi estilo')
    out.packs.push({ id: unique(`mi-${slugOf(typeof p.id === 'string' ? p.id.replace(/^mi-/, '') : label)}`), name: label, group: name(p.group, MY_PACKS), animated: Boolean(p.animated), parts })
  }
  const seen = new Set<string>()
  for (const s of Array.isArray(raw.estilos) ? raw.estilos.slice(0, MOST) : []) {
    if (!isObject(s) || typeof s.name !== 'string' || !s.name.trim() || seen.has(s.name)) continue
    const made = title({ text: '', ...(isObject(s.style) ? s.style : {}) })
    if (!made) continue
    seen.add(s.name)
    const { text: _, ...style } = made
    const b = blend(s.blend)
    out.estilos.push({ name: s.name.trim().slice(0, 60), style, ...(b ? { blend: b } : {}) })
  }
  const idOf = (raw: Record<string, unknown>, label: string) => unique(`mi-${slugOf(typeof raw.id === 'string' ? raw.id.replace(/^mi-/, '') : label)}`)
  for (const e of Array.isArray(raw.elementos) ? raw.elementos.slice(0, MOST) : []) {
    if (!isObject(e) || !Array.isArray(e.items)) continue
    const items = e.items.slice(0, MOST_ITEMS).map(tidyItem).filter((i): i is Item => i !== null)
    if (!items.length) continue
    const label = name(e.name, 'Mi elemento')
    const group = ELEMENT_GROUPS.find((g) => g === e.group) ?? (items.every((i) => i.mediaId === ADJUSTMENT) || /^Transici[oó]n/.test(label) ? 'Transiciones' : 'Interfaz')
    const ratio = (['16:9', '9:16', '4:5'] as const).find((r) => r === e.ratio) ?? '16:9'
    out.elementos.push({ id: idOf(e, label), name: label, group, ratio, items: loose(items).map((i, k) => ({ ...i, id: k + 1 })) })
  }
  for (const m of Array.isArray(raw.movimientos) ? raw.movimientos.slice(0, MOST) : []) {
    if (!isObject(m) || !Array.isArray(m.keys)) continue
    const keys = m.keys.slice(0, MOST_KEYS).map(keyframe).filter((k): k is Keyframe => k !== null)
    if (keys.length < 2) continue
    const label = name(m.name, 'Mi movimiento')
    out.movimientos.push({ id: idOf(m, label), name: label, keys })
  }
  for (const f of Array.isArray(raw.acabados) ? raw.acabados.slice(0, MOST) : []) {
    const finish = isObject(f) && isObject(f.finish) ? f.finish : null
    if (!isObject(f) || !finish || !Array.isArray(finish.colors) || !finish.colors.length || finish.colors.length > 4 || !finish.colors.every(color)) continue
    const glow = isObject(finish.glow) && color(finish.glow.color) && finite(finish.glow.size) && finite(finish.glow.strength) ? { color: finish.glow.color, size: finish.glow.size, strength: finish.glow.strength } : undefined
    const label = name(f.name, 'Mi acabado')
    out.acabados.push({ id: idOf(f, label), name: label, finish: { colors: [...finish.colors] as string[], ...(typeof finish.paint === 'string' ? { paint: finish.paint } : {}), ...(glow ? { glow } : {}) } })
  }
  const named = new Set<string>()
  out.efectos = parseMine(raw.efectos)
    .slice(0, MOST)
    .filter((e) => (named.has(e.name) ? false : (named.add(e.name), true)))
  const presetNames = new Set<string>()
  for (const p of Array.isArray(raw.preajustes) ? raw.preajustes.slice(0, MOST) : []) {
    if (!isObject(p) || typeof p.name !== 'string' || !p.name.trim() || !isObject(p.values) || presetNames.has(p.name)) continue
    presetNames.add(p.name)
    out.preajustes.push({ name: p.name.trim().slice(0, 60), values: plain(p.values) })
  }
  const curveNames = new Set<string>()
  for (const c of Array.isArray(raw.curvas) ? raw.curvas.slice(0, MOST) : []) {
    if (!isObject(c) || typeof c.name !== 'string' || !c.name.trim() || !Array.isArray(c.points) || curveNames.has(c.name)) continue
    const points = c.points.filter((p): p is Point => Array.isArray(p) && finite(p[0]) && finite(p[1])).slice(0, 40)
    if (points.length < 2) continue
    curveNames.add(c.name)
    out.curvas.push({ name: c.name.trim().slice(0, 60), points: tidyCurve(points) })
  }
  for (const e of Array.isArray(raw.efectosNuevos) ? raw.efectosNuevos.slice(0, MOST) : []) {
    if (!isObject(e) || !isObject(e.params)) continue
    const params: Record<string, string> = {}
    for (const [key, source] of Object.entries(e.params).slice(0, MOST_PARAMS)) {
      if ((PARAMS as readonly string[]).includes(key) && typeof source === 'string' && 'run' in compileFormula(source)) params[key] = source.trim()
    }
    if (!Object.keys(params).length) continue
    const label = name(e.name, 'Mi efecto nuevo')
    out.efectosNuevos.push({ id: idOf(e, label), name: label, params })
  }
  let imageChars = 0
  const imageIds = new Set<string>()
  for (const i of Array.isArray(raw.imagenes) ? raw.imagenes.slice(0, MOST_IMAGES) : []) {
    if (!isObject(i) || typeof i.data !== 'string' || i.data.length > MOST_IMAGE || !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(i.data)) continue
    if (imageChars + i.data.length > MOST_IMAGES_TOTAL) break
    const label = name(i.name, 'Mi foto')
    const id = slugOf(typeof i.id === 'string' ? i.id.replace(/^mi-img:?/, '') : label) || 'foto'
    let free = id
    for (let n = 2; imageIds.has(free); n++) free = `${id}-${n}`
    imageIds.add(free)
    imageChars += i.data.length
    out.imagenes.push({ id: free, name: label, data: i.data })
  }
  const mediaIds = new Set<string>()
  for (const m of Array.isArray(raw.medios) ? raw.medios.slice(0, CAPS.medios) : []) {
    if (!isObject(m) || typeof m.file !== 'string' || !MEDIA_PATH.test(m.file) || !finite(m.bytes) || m.bytes < 0) continue
    const kind = (['video', 'audio', 'imagen'] as const).find((k) => k === m.kind)
    if (!kind) continue
    const label = name(m.name, m.file.slice(7))
    const id = slugOf(typeof m.id === 'string' ? m.id : label) || 'medio'
    if (mediaIds.has(id) || out.medios.some((x) => x.file === m.file)) continue
    mediaIds.add(id)
    out.medios.push({ id, name: label, kind, file: m.file, bytes: Math.round(m.bytes) })
  }
  for (const p of Array.isArray(raw.proyectos) ? raw.proyectos.slice(0, CAPS.proyectos) : []) {
    const data = isObject(p) ? project(p.data) : null
    if (!isObject(p) || !data) continue
    const label = name(p.name, 'Mi plantilla')
    out.proyectos.push({ id: idOf(p, label), name: label, note: typeof p.note === 'string' ? p.note.slice(0, 300) : '', poster: finite(p.poster) ? clamp(p.poster, 0, 3600) : 0, data })
  }
  // Los plugins: con id propio que no choque con los de serie ni entre ellos.
  const pluginIds = new Set(PLUGINS.map((p) => p.id))
  for (const given of Array.isArray(raw.plugins) ? raw.plugins.slice(0, MOST) : []) {
    const made = tidyPlugin(given)
    if (!made) continue
    let id = made.id
    if (pluginIds.has(id)) {
      const base = `mi-${made.id}`
      id = base
      for (let n = 2; pluginIds.has(id); n++) id = `${base}-${n}`
    }
    pluginIds.add(id)
    out.plugins.push({ ...made, id })
  }
  return out
}

/** Une dos bibliotecas: lo de `more` se suma y, si el id ya estaba, lo sustituye. */
export function mergeLibrary(base: MyLibrary, more: MyLibrary): MyLibrary {
  const by = <T>(list: T[], extra: T[], key: (item: T) => string) => [...new Map([...list, ...extra].map((item) => [key(item), item])).values()]
  return {
    version: 2,
    materiales: by(base.materiales, more.materiales, (m) => m.id),
    packs: by(base.packs, more.packs, (p) => p.id),
    estilos: by(base.estilos, more.estilos, (s) => s.name),
    elementos: by(base.elementos, more.elementos, (e) => e.id),
    movimientos: by(base.movimientos, more.movimientos, (m) => m.id),
    acabados: by(base.acabados, more.acabados, (f) => f.id),
    efectos: by(base.efectos, more.efectos, (e) => e.name),
    proyectos: by(base.proyectos, more.proyectos, (p) => p.id),
    preajustes: by(base.preajustes, more.preajustes, (p) => p.name),
    curvas: by(base.curvas, more.curvas, (c) => c.name),
    efectosNuevos: by(base.efectosNuevos, more.efectosNuevos, (e) => e.id),
    imagenes: by(base.imagenes, more.imagenes, (i) => i.id),
    medios: by(base.medios, more.medios, (m) => m.file),
    plugins: by(base.plugins, more.plugins, (p) => p.id),
  }
}

/** Cuántas cosas de cada clase trae una biblioteca. */
export const counts = (lib: MyLibrary) => ({
  materiales: lib.materiales.length,
  packs: lib.packs.length,
  estilos: lib.estilos.length,
  elementos: lib.elementos.filter((e) => e.group !== 'Transiciones').length,
  transiciones: lib.elementos.filter((e) => e.group === 'Transiciones').length,
  movimientos: lib.movimientos.length,
  acabados: lib.acabados.length,
  efectos: lib.efectos.length,
  proyectos: lib.proyectos.length,
  preajustes: lib.preajustes.length,
  curvas: lib.curvas.length,
  efectosNuevos: lib.efectosNuevos.length,
  imagenes: lib.imagenes.length,
  medios: lib.medios.length,
  plugins: lib.plugins.length,
})

/** Las partes que se pueden exportar sueltas como un pack (de textos, de efectos, de transiciones…). */
export const PACK_PARTS = [
  ['todo', 'Todo'],
  ['textos', 'Estilos de texto'],
  ['efectos', 'Efectos'],
  ['transiciones', 'Transiciones'],
  ['animaciones', 'Movimientos y curvas'],
  ['elementos', 'Elementos'],
  ['plantillas', 'Plantillas'],
  ['materiales', 'Materiales y acabados'],
  ['plugins', 'Plugins'],
] as const
export type PackPart = (typeof PACK_PARTS)[number][0]

/**
 * Solo una parte de la biblioteca, para repartirla como pack: quien la importa la suma a la suya. Las fotos viajan con
 * los elementos y las plantillas, que las piden como «mi-img:…».
 */
export function packOf(lib: MyLibrary, part: PackPart): MyLibrary {
  if (part === 'todo') return lib
  const pack = emptyLibrary()
  if (part === 'textos') Object.assign(pack, { estilos: lib.estilos, packs: lib.packs })
  if (part === 'efectos') Object.assign(pack, { efectos: lib.efectos, efectosNuevos: lib.efectosNuevos, preajustes: lib.preajustes })
  if (part === 'transiciones') pack.elementos = lib.elementos.filter((e) => e.group === 'Transiciones')
  if (part === 'animaciones') Object.assign(pack, { movimientos: lib.movimientos, curvas: lib.curvas })
  if (part === 'elementos') Object.assign(pack, { elementos: lib.elementos.filter((e) => e.group !== 'Transiciones'), imagenes: lib.imagenes })
  if (part === 'plantillas') Object.assign(pack, { proyectos: lib.proyectos, imagenes: lib.imagenes, medios: lib.medios })
  if (part === 'materiales') Object.assign(pack, { materiales: lib.materiales, acabados: lib.acabados })
  if (part === 'plugins') pack.plugins = lib.plugins
  return pack
}

/** Lo que trae una biblioteca, dicho en una frase: «2 materiales, 3 transiciones…». */
export const describe = (lib: MyLibrary): string => describeCounts(counts(lib))

export function describeCounts(c: ReturnType<typeof counts>): string {
  const parts: [number, string][] = [
    [c.materiales, 'materiales'],
    [c.acabados, 'acabados'],
    [c.packs, 'estilos de varios textos'],
    [c.estilos, 'estilos de texto'],
    [c.elementos, 'elementos'],
    [c.transiciones, 'transiciones'],
    [c.movimientos, 'movimientos'],
    [c.efectos, 'efectos'],
    [c.proyectos, 'plantillas'],
    [c.preajustes, 'preajustes'],
    [c.curvas, 'curvas de velocidad'],
    [c.efectosNuevos, 'efectos nuevos'],
    [c.imagenes, 'fotos'],
    [c.medios, 'videos, sonidos y fotos grandes'],
    [c.plugins, 'plugins'],
  ]
  return (
    parts
      .filter(([n]) => n)
      .map(([n, label]) => `${n} ${label}`)
      .join(', ') || 'nada'
  )
}

/** El material como una ficha del módulo «Materiales». */
export const materialPreset = (mine: MyMaterial): MaterialPreset => ({ id: mine.id, name: mine.name, group: MY_GROUP, material: { ...mine.material } })

/** Las capas de un estilo, listas para ponerse en el cursor: cada texto en la suya y con su momento. */
export function myPackItems(pack: MyPack): { name: string; items: Item[] } {
  const items = pack.parts.map((part, i) => {
    const placed = layer(`${pack.name}: ${i ? `texto ${i + 1}` : 'título'}`, structuredClone(part.title), part.at, part.at + part.length, i + 1)
    return part.rotate ? { ...placed, look: { ...placed.look, rotate: part.rotate } } : placed
  })
  return { name: pack.name, items }
}

/**
 * Un estilo de varios textos a partir de capas de texto del timeline (de abajo arriba): guarda cómo se ve cada una,
 * cuándo entra respecto a la primera y cuánto dura.
 */
export function packFromItems(label: string, items: Item[]): MyPack | null {
  const texts = items
    .filter((i) => i.title && !i.title.shape && !i.title.graphic)
    .sort((a, b) => a.lane - b.lane || a.at - b.at)
    .slice(0, MOST_PARTS)
  if (texts.length < 2) return null
  const start = Math.min(...texts.map((i) => i.at))
  const moves = texts.some((i) => i.title!.animIn || i.title!.animLoop || i.title!.animators?.length)
  return {
    id: `mi-${slugOf(label)}`,
    name: label,
    group: MY_PACKS,
    animated: moves,
    parts: texts.map((i) => ({
      title: structuredClone(i.title!),
      at: Math.round((i.at - start) * 1000) / 1000,
      length: Math.round((i.to - i.from) * 1000) / 1000,
      ...(i.look?.rotate ? { rotate: i.look.rotate } : {}),
    })),
  }
}

const ratioOf = (r: string): MyRatio => (r === '9:16' || r === '4:5' ? r : '16:9')

/** Un elemento (o una transición) a partir de las capas elegidas del timeline. */
export function elementFromItems(label: string, group: MyElementGroup, items: Item[], ratio: string): MyElement | null {
  const kept = items.map((i) => tidyItem(i)).filter((i): i is Item => i !== null)
  if (!kept.length || kept.length > MOST_ITEMS) return null
  return { id: `mi-${slugOf(label)}`, name: label, group, ratio: ratioOf(ratio), items: loose(kept).map((i, k) => ({ ...i, id: k + 1 })) }
}

/** Un movimiento de entrada a partir de las claves de una capa (hasta el primer segundo y medio). */
export function moveFromItem(label: string, item: Item): MyMove | null {
  const keys = (item.keys ?? [])
    .filter((k) => k.at - item.from <= 1.5)
    .map((k) => keyframe({ ...k, at: Math.round((k.at - item.from) * 1000) / 1000 }))
    .filter((k): k is Keyframe => k !== null)
  return keys.length >= 2 ? { id: `mi-${slugOf(label)}`, name: label, keys } : null
}

/** Un proyecto guardado (ya sin tus archivos) como plantilla. */
export function projectFromFile(label: string, note: string, file: ProjectFile, poster = 0): MyProject | null {
  const data = project(file)
  return data ? { id: `mi-${slugOf(label)}`, name: label, note, poster, data } : null
}
