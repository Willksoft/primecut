/**
 * Pasar un montaje a otros editores (Premiere, DaVinci, Final Cut) y traerlo de ellos. Los formatos de
 * intercambio (XML de Final Cut 7 y EDL) solo saben de cortes: qué archivo, de qué segundo a cuál, en qué
 * pista y cuándo. Lo demás (textos, piezas, efectos, color) no viaja, y se dice qué se quedó fuera.
 * Aquí va el montaje «en limpio»; cada formato está en interchange-xml.ts e interchange-edl.ts.
 */
import type { Item, Tracks } from './connected.ts'
import type { Ratio } from './compose.ts'
import { ADJUSTMENT } from './fx.ts'
import { isGap } from './gaps.ts'
import type { Marker, ProjectFile } from './project.ts'
import { length, speedOf, type Clip } from './timeline.ts'

/** Un trozo de un archivo puesto en el tiempo. */
export interface Cut {
  /** Ruta del original (puede ser solo el nombre, si el formato no la trae). */
  path: string
  name: string
  /** 0 = la principal; positivas: video encima; negativas: solo sonido. */
  lane: number
  /** Segundo del montaje donde empieza. */
  at: number
  /** Segundos del original. */
  from: number
  to: number
  speed: number
  volume: number
  muted: boolean
}

export interface Sequence {
  name: string
  fps: number
  width: number
  height: number
  cuts: Cut[]
  markers: { at: number; name: string }[]
}

/** Lo que se sabe de un archivo del proyecto. */
export interface SourceFacts {
  path: string
  name: string
  duration: number
  width: number
  height: number
  fps: number
  hasAudio: boolean
  audioOnly: boolean
  still: boolean
}

/** Lo que dura un trozo en el montaje. */
export const cutLength = (cut: Cut) => (cut.to - cut.from) / cut.speed
export const cutEnd = (cut: Cut) => cut.at + cutLength(cut)

const EPS = 0.001

export interface Montage {
  clips: Clip[]
  items: Item[]
  tracks?: Tracks
  markers?: Marker[]
}

/** Convierte el montaje en cortes. `left` cuenta lo que ningún formato de intercambio puede llevar. */
export function sequenceOf(
  montage: Montage,
  facts: (mediaId: string) => SourceFacts | undefined,
  size: { name: string; fps: number; width: number; height: number },
): { sequence: Sequence; left: string[] } {
  const cuts: Cut[] = []
  const lost = { texts: 0, adjustments: 0, effects: 0, transitions: 0, curves: 0, missing: 0, keys: 0 }

  const add = (clip: Clip, at: number, lane: number, muted: boolean) => {
    if (isGap(clip)) return
    if (clip.title) return void lost.texts++
    if (clip.mediaId === ADJUSTMENT) return void lost.adjustments++
    const long = length(clip)
    if (long <= EPS) return
    if (clip.inner) {
      // Un clip compuesto viaja deshecho: lo de dentro, recortado a lo que se usa de él.
      const rate = (clip.to - clip.from) / long
      const inside: Cut[] = []
      const before = cuts.length
      walk({ clips: clip.inner.clips, items: clip.inner.items }, 0, muted || clip.muted)
      inside.push(...cuts.splice(before))
      for (const cut of inside) {
        const start = Math.max(cut.at, clip.from)
        const end = Math.min(cutEnd(cut), clip.to)
        if (end - start <= EPS) continue
        const from = cut.from + (start - cut.at) * cut.speed
        cuts.push({
          ...cut,
          lane: lane < 0 ? Math.min(cut.lane, 0) + lane : cut.lane + lane,
          at: at + (start - clip.from) / rate,
          from,
          to: from + (end - start) * cut.speed,
          speed: cut.speed * rate,
          volume: cut.volume * clip.volume,
        })
      }
      return
    }
    const source = facts(clip.mediaId)
    if (!source?.path) return void lost.missing++
    if (clip.curve) lost.curves++
    if (clip.color || clip.filter || clip.effects?.length || clip.fx || clip.chroma || clip.mask) lost.effects++
    if (clip.transition) lost.transitions++
    if (clip.keys?.length || clip.motion || clip.look) lost.keys++
    // Con curva de velocidad, la velocidad media: así cada trozo cae donde debe.
    const speed = clip.curve ? (clip.to - clip.from) / long : speedOf(clip)
    const from = source.still ? 0 : clip.from
    cuts.push({
      path: source.path,
      name: clip.name ?? source.name,
      lane,
      at,
      from,
      to: source.still ? long : clip.to,
      speed: source.still ? 1 : speed,
      volume: clip.volume,
      muted: muted || clip.muted,
    })
  }

  const walk = (part: Montage, offset: number, silenced: boolean) => {
    let at = offset
    for (const clip of part.clips) {
      add(clip, at, 0, silenced || Boolean(part.tracks?.[0]?.muted))
      at += length(clip)
    }
    for (const item of part.items) {
      if (item.hidden || part.tracks?.[item.lane]?.hidden) continue
      add(item, offset + item.at, item.lane, silenced || Boolean(part.tracks?.[item.lane]?.muted))
    }
  }

  walk(montage, 0, false)
  cuts.sort((a, b) => a.lane - b.lane || a.at - b.at)

  const left = (
    [
      [lost.texts, 'textos, formas y piezas'],
      [lost.adjustments, 'capas de ajuste'],
      [lost.effects, 'clips con color, efectos o máscaras'],
      [lost.keys, 'clips con encuadre o animación'],
      [lost.transitions, 'transiciones'],
      [lost.curves, 'curvas de velocidad (van con su velocidad media)'],
      [lost.missing, 'clips sin archivo'],
    ] as const
  ).flatMap(([count, what]) => (count ? [`${count} ${what}`] : []))

  return { sequence: { ...size, cuts, markers: (montage.markers ?? []).map(({ at, name }) => ({ at, name })) }, left }
}

/** El formato del cuadro que más se parece a ese tamaño. */
export function ratioOf(width: number, height: number): Ratio {
  if (!width || !height) return 'auto'
  const known: [Ratio, number][] = [
    ['16:9', 16 / 9],
    ['9:16', 9 / 16],
    ['1:1', 1],
    ['4:5', 4 / 5],
  ]
  const wanted = width / height
  const found = known.find(([, value]) => Math.abs(value - wanted) < 0.02)
  return found ? found[0] : 'auto'
}

/** El proyecto de Prime Cut Pro que corresponde a un montaje traído de fuera. */
export function projectOf(sequence: Sequence): ProjectFile {
  const media: string[] = []
  const known = new Map<string, number>()
  const indexOf = (path: string) => {
    const key = path.toLowerCase()
    const found = known.get(key)
    if (found !== undefined) return found
    known.set(key, media.length)
    media.push(path)
    return media.length - 1
  }
  const saved = (cut: Cut) => ({
    media: indexOf(cut.path),
    from: round(cut.from),
    to: round(cut.to),
    volume: cut.volume,
    muted: cut.muted,
    ...(Math.abs(cut.speed - 1) > 0.001 ? { speed: round(cut.speed) } : {}),
    ...(cut.name && cut.name !== baseName(cut.path) ? { name: cut.name } : {}),
  })

  const clips: ProjectFile['clips'] = []
  const items: NonNullable<ProjectFile['items']> = []
  const busy = new Map<number, [number, number][]>()
  /** La primera pista desde `lane`, alejándose de la principal, donde ese tramo esté libre. */
  const free = (lane: number, at: number, end: number) => {
    const step = lane < 0 ? -1 : 1
    let found = lane
    while (busy.get(found)?.some(([a, b]) => at < b - EPS && end > a + EPS)) found += step
    busy.set(found, [...(busy.get(found) ?? []), [at, end]])
    return found
  }

  let cursor = 0
  for (const cut of [...sequence.cuts].sort((a, b) => a.at - b.at || a.lane - b.lane)) {
    if (cut.to - cut.from <= EPS || cut.speed <= 0) continue
    if (cut.lane === 0 && cut.at >= cursor - EPS) {
      const hole = cut.at - cursor
      if (hole > 0.01) clips.push({ media: -1, from: 0, to: round(hole), volume: 1, muted: false })
      clips.push(saved(cut))
      cursor = Math.max(cursor, cut.at) + cutLength(cut)
    } else items.push({ ...saved(cut), at: round(cut.at), lane: free(cut.lane === 0 ? 1 : cut.lane, cut.at, cutEnd(cut)) })
  }

  const format = ratioOf(sequence.width, sequence.height)
  return {
    version: 1,
    media,
    clips,
    items,
    ...(format !== 'auto' ? { format } : {}),
    ...(sequence.fps ? { fps: Math.round(sequence.fps * 1000) / 1000 } : {}),
    ...(sequence.markers.length ? { markers: sequence.markers } : {}),
  }
}

const round = (value: number) => Math.round(value * 1_000_000) / 1_000_000

export const baseName = (path: string) => path.split(/[\\/]/).pop() ?? path

/** Fotogramas por segundo de verdad a partir de la base de tiempo y la marca NTSC (30 + NTSC = 29,97). */
export const realFps = (timebase: number, ntsc: boolean) => (ntsc ? (timebase * 1000) / 1001 : timebase)

/** La base de tiempo entera y si es NTSC, para unos fotogramas por segundo. */
export function timebaseOf(fps: number): { timebase: number; ntsc: boolean } {
  const timebase = Math.max(1, Math.round(fps || 30))
  return { timebase, ntsc: Math.abs(fps - (timebase * 1000) / 1001) < 0.01 }
}
