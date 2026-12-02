/**
 * La biblioteca propia: lo que cada persona (o su IA) guarda para volver a usarlo, sin tocar el código: materiales y
 * degradados con sus colores, estilos de texto y estilos de varios textos (cada texto en su capa). Es un solo
 * archivo JSON: la aplicación lo guarda en su almacén, se exporta e importa, y las IA lo leen y lo escriben con
 * `primecut_biblioteca`. Todo lo que llega de fuera se revisa aquí antes de usarse.
 */
import type { Item } from './connected.ts'
import { layer } from './layered.ts'
import type { MaterialPreset } from './material-presets.ts'
import { MATERIAL_KINDS, type Material } from './material.ts'
import type { Title } from './title.ts'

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
}

export interface MyLibrary {
  version: 1
  materiales: MyMaterial[]
  packs: MyPack[]
  estilos: MyTextStyle[]
}

export const MY_GROUP = 'Mis materiales'
export const MY_PACKS = 'Mis estilos de varios textos'
const MOST = 300
const MOST_PARTS = 4

export const emptyLibrary = (): MyLibrary => ({ version: 1, materiales: [], packs: [], estilos: [] })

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
const color = (v: unknown) => typeof v === 'string' && /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(v)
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
    out.estilos.push({ name: s.name.trim().slice(0, 60), style })
  }
  return out
}

/** Une dos bibliotecas: lo de `more` se suma y, si el id ya estaba, lo sustituye. */
export function mergeLibrary(base: MyLibrary, more: MyLibrary): MyLibrary {
  const by = <T>(list: T[], extra: T[], key: (item: T) => string) => [...new Map([...list, ...extra].map((item) => [key(item), item])).values()]
  return {
    version: 1,
    materiales: by(base.materiales, more.materiales, (m) => m.id),
    packs: by(base.packs, more.packs, (p) => p.id),
    estilos: by(base.estilos, more.estilos, (s) => s.name),
  }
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
