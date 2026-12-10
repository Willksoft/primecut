/** Archivo de proyecto (.primecut): qué videos se usan y qué trozos de cada uno. */
import { COMPOUND, everyClip } from './compound.ts'
import { CHANNELS } from './channels.ts'
const MASK_NUMBERS = ['x', 'y', 'width', 'height', 'turn', 'feather', 'round']
import { madeGlass } from './glass.ts'
import { sanearAjustes } from './ownpiece-adjust.ts'
import { tidyTracks } from './props.ts'
import { tidyClean, type CleanFx } from './clean.ts'
import { tidyCorners, tidyMask } from './mask.ts'
import { tidyPuppet } from './puppet.ts'
import { tidyPans } from './audio.ts'
import { adoptModels, modelsOf } from './models.ts'
import { tidyStyle } from './layerstyle.ts'
import { KEY_EASES, tidyKeys } from './keyframes.ts'
import { tidySound, type SoundFx } from './voice.ts'
import { type Color } from './color.ts'
import { tidyBehind, tidyCutout, type Behind, type Cutout } from './cutout.ts'
import { ADJUSTMENT, type Applied, type Transition } from './fx.ts'
import { tidyCurve, type Curve } from './ramp.ts'
import { type Ratio } from './compose.ts'
import { tidyPan, tidyTrackState, type Item, type Tracks } from './connected.ts'
import { isLegacyBase, withBase } from './background.ts'
import { gap, isGap } from './gaps.ts'
import { nextId, speedOf, type Clip, type Look } from './timeline.ts'
import { TITLE, type Title } from './title.ts'
import { tagId } from './tags.ts'
import { tidyCornerKeys } from './tracked.ts'
import { tidyMatte } from './links.ts'
import { tidySlots, type VstSlot } from './vst.ts'

interface SavedClip {
  name?: string
  /** Color de la tarjeta del timeline (ver tags.ts). */
  tag?: string
  fx?: Clip['fx']
  fxKeys?: Clip['fxKeys']
  channels?: Clip['channels']
  maskKeys?: Clip['maskKeys']
  orient?: boolean
  motionBlur?: boolean
  /** Desenfoque de movimiento de la capa, 0 a 6 (ver blur.ts). */
  estela?: number
  cam?: boolean
  media: number
  from: number
  to: number
  volume: number
  muted: boolean
  canvas?: number
  fadeIn?: number
  fadeOut?: number
  pan?: number
  speed?: number
  curve?: Curve
  look?: Look
  keys?: Clip['keys']
  chroma?: Clip['chroma']
  /** Quitar el fondo: `matte` y `of` van por su posición en `media`. */
  cutout?: Omit<Cutout, 'matte' | 'of'> & { matte: number; of: number }
  behind?: Behind
  steady?: { smoothing: number; shutter: number; dry: number }
  /** `dry` va por su posición en `media`. */
  clean?: CleanFx & { dry: number }
  /** `dry` va por su posición en `media`. */
  fluid?: { fps: number; blend?: boolean; dry: number }
  /** `dry` va por su posición en `media`. */
  sound?: SoundFx & { dry: number }
  /** `dry` va por su posición en `media`. */
  vst?: { chain: VstSlot[]; dry: number }
  mask?: Clip['mask']
  corners?: Clip['corners']
  cornerKeys?: Clip['cornerKeys']
  puppet?: Clip['puppet']
  layerStyle?: Clip['layerStyle']
  keyEase?: Clip['keyEase']
  /** Con media -2: un clip de texto. */
  title?: Title
  group?: number
  points?: [number, number][]
  pans?: [number, number][]
  color?: Color
  transition?: Transition
  filter?: Applied
  effects?: Applied[]
  blend?: string
  opacity?: number
  off?: Clip['off']
  motion?: Clip['motion']
  /** Con media -4: clip compuesto. */
  inner?: { clips: SavedClip[]; items: SavedItem[] }
}

/** Lo que lleva una línea de tiempo. */
export interface SequenceContent {
  name: string
  clips: Clip[]
  items: Item[]
  tracks: Tracks
  markers: Marker[]
}

interface SavedSequence {
  name: string
  clips: SavedClip[]
  items: SavedItem[]
  tracks?: Tracks
  markers?: { at: number; name: string }[]
}

type SavedItem = SavedClip & { at: number; lane: number; duck?: boolean; duckLevel?: number; angle?: number; hidden?: boolean; link?: number; sfxOf?: number; follow?: Item['follow']; matte?: Item['matte'] }

/** Una foto de ejemplo de la aplicación: va por su nombre, no es un archivo del proyecto. */
/** Las fotos de muestra y las de la biblioteca propia («mi-img:nombre») no son archivos del equipo: se guardan tal cual. */
const isSample = (id: string) => /^(muestra|cara|mi-img):/.test(id)

/** Los ajustes de una pieza, sin lo que no tenga forma segura; si no queda ninguno, se quitan. */
function tidyAjustes<T extends Title>(title: T): T {
  if (!title.graphic || title.graphic.ajustes === undefined) return title
  const ajustes = sanearAjustes(title.graphic.ajustes)
  if (Object.keys(ajustes).length) return { ...title, graphic: { ...title.graphic, ajustes } }
  const { ajustes: _, ...graphic } = title.graphic
  return { ...title, graphic }
}

export interface ProjectFile {
  version: 1
  /** Rutas de los originales. */
  media: string[]
  clips: SavedClip[]
  /** Pistas conectadas (no existe en proyectos antiguos). */
  items?: SavedItem[]
  /** Pistas silenciadas o bloqueadas. */
  tracks?: Tracks
  /** Formato del cuadro; sin definir, como el primer video. */
  format?: Ratio
  /** Fotogramas por segundo y lado corto del cuadro; sin definir, automáticos. */
  fps?: number
  resolution?: number
  /** Desenfoque de movimiento de todo el proyecto: 1 = como siempre. */
  blur?: number
  /** Volumen de todo el proyecto (mezclador): 1 = sin tocar. */
  master?: number
  markers?: { at: number; name: string }[]
  /** Las demás líneas de tiempo del proyecto; la de arriba es la que se estaba editando. */
  sequences?: SavedSequence[]
  /** Cómo se llama la que se estaba editando y en qué puesto va. */
  sequence?: { name: string; at: number }
  /** Entrada y salida marcadas en la biblioteca: número de archivo → [desde, hasta]. */
  marks?: Record<number, [number, number]>
  /** Tema de los componentes de interfaz (ver interfaz.ts). */
  interfaz?: { tema?: unknown }
  /** Letras propias que usa el proyecto, con su archivo, para que viajen a otro equipo. */
  fonts?: { id: string; name: string; weight: number; data: string }[]
  /** Modelos 3D que usan sus piezas, empaquetados (ver models.ts). */
  models?: Record<string, string>
}

/** Marca con nombre en un momento del timeline. */
export interface Marker {
  id: number
  at: number
  name: string
}

export function serialize(
  library: string[],
  clips: Clip[],
  items: Item[],
  pathOf: (mediaId: string) => string | undefined,
  tracks: Tracks = {},
  format: Ratio = 'auto',
  markers: Marker[] = [],
  marksOf: (mediaId: string) => [number, number] | undefined = () => undefined,
  quality: { fps?: number; resolution?: number; blur?: number; master?: number } = {},
  more: { sequences?: SequenceContent[]; sequence?: { name: string; at: number } } = {},
): ProjectFile {
  const others = more.sequences ?? []
  // Primero la biblioteca; después, lo que usen los clips aunque ya no esté en ella.
  const all = everyClip([...clips, ...items, ...others.flatMap((s) => [...s.clips, ...s.items])])
  const pictures = all.flatMap((c) => [
    ...(c.title?.graphic?.images ?? []),
    ...(c.title?.graphic?.logo ? [c.title.graphic.logo] : []),
    ...(c.title?.shape?.photo && !isSample(c.title.shape.photo) ? [c.title.shape.photo] : []),
  ])
  const dry = all.flatMap((c) => [c.sound?.dry, c.steady?.dry, c.clean?.dry, c.fluid?.dry, c.vst?.dry, c.cutout?.matte].filter(Boolean) as string[])
  const ids = [...new Set([...library, ...all.filter((c) => !c.inner).map((c) => c.mediaId), ...pictures, ...dry])].filter((id) =>
    pathOf(id),
  )
  const known = (id: string) => isSample(id) || ids.includes(id)
  // Los identificadores cambian cada vez que se abre: las imágenes van por su posición.
  const numbered = (given: NonNullable<Clip['title']>) => {
    // Los modelos 3D van una vez, en «models», y no en cada pieza.
    const own = given.graphic?.modelData ? { ...given, graphic: { ...given.graphic, modelData: undefined } } : given
    // El logo va como las fotos, por su posición; si el archivo ya no está, la pieza vuelve a su marca.
    const logo = own.graphic?.logo
    const filled = own.shape?.photo
    const shaped =
      filled && !isSample(filled) ? { ...own, shape: { ...own.shape!, photo: ids.includes(filled) ? String(ids.indexOf(filled)) : undefined } } : own
    const title = logo ? { ...shaped, graphic: { ...shaped.graphic!, logo: ids.includes(logo) ? String(ids.indexOf(logo)) : undefined } } : shaped
    return tidyAjustes(
      title.graphic?.images
        ? {
            ...title,
            graphic: {
              ...title.graphic,
              images: title.graphic.images.filter(known).map((id) => (isSample(id) ? id : String(ids.indexOf(id)))),
              ...(title.graphic.fit ? { fit: title.graphic.fit.filter((_, i) => known(title.graphic!.images![i])) } : {}),
            },
          }
        : title,
    )
  }
  const kept = (c: Clip) => isGap(c) || Boolean(c.title) || c.mediaId === ADJUSTMENT || Boolean(c.inner) || ids.includes(c.mediaId)
  const savedItem = (c: Item): SavedItem => ({
    ...saved(c),
    at: c.at,
    lane: c.lane,
    ...(c.duck ? { duck: true, duckLevel: c.duckLevel } : {}),
    ...(c.angle ? { angle: c.angle } : {}),
    ...(c.hidden ? { hidden: true } : {}),
    ...(c.link !== undefined ? { link: c.link } : {}),
    ...(c.sfxOf !== undefined ? { sfxOf: c.sfxOf } : {}),
  })
  const saved = (c: Clip): SavedClip => ({
    media: isGap(c) ? -1 : c.title ? -2 : c.mediaId === ADJUSTMENT ? -3 : c.inner ? -4 : ids.indexOf(c.mediaId),
    ...(c.inner ? { inner: { clips: c.inner.clips.filter(kept).map(saved), items: c.inner.items.filter(kept).map(savedItem) } } : {}),
    ...(c.title ? { title: numbered(c.title) } : {}),
    ...(c.name ? { name: c.name } : {}),
    ...(tagId(c.tag) ? { tag: c.tag } : {}),
    ...(c.fx ? { fx: c.fx } : {}),
    ...(c.fxKeys ? { fxKeys: c.fxKeys } : {}),
    ...(c.channels ? { channels: c.channels } : {}),
    ...(c.maskKeys ? { maskKeys: c.maskKeys } : {}),
    ...(c.orient ? { orient: true } : {}),
    ...(c.motionBlur ? { motionBlur: true } : {}),
    ...(typeof c.estela === 'number' && Number.isFinite(c.estela) ? { estela: Math.max(0, Math.min(6, c.estela)) } : {}),
    ...(c.cam ? { cam: true } : {}),
    ...(c.group ? { group: c.group } : {}),
    ...(c.follow ? { follow: c.follow } : {}),
    ...(c.matte ? { matte: c.matte } : {}),
    ...(c.points?.length ? { points: c.points } : {}),
    ...(c.color ? { color: c.color } : {}),
    ...(c.transition ? { transition: c.transition } : {}),
    ...(c.filter ? { filter: c.filter } : {}),
    ...(c.effects?.length ? { effects: c.effects } : {}),
    ...(c.blend ? { blend: c.blend } : {}),
    ...(c.off?.length ? { off: c.off } : {}),
    ...(c.motion ? { motion: c.motion } : {}),
    ...(c.opacity !== undefined && c.opacity < 1 ? { opacity: c.opacity } : {}),
    from: c.from,
    to: c.to,
    volume: c.volume,
    muted: c.muted,
    ...(c.canvas !== undefined ? { canvas: c.canvas } : {}),
    ...(c.fadeIn ? { fadeIn: c.fadeIn } : {}),
    ...(c.fadeOut ? { fadeOut: c.fadeOut } : {}),
    ...(c.pan ? { pan: c.pan } : {}),
    ...(c.pans?.length ? { pans: c.pans } : {}),
    ...(c.curve ? { curve: c.curve } : speedOf(c) !== 1 ? { speed: c.speed } : {}),
    ...(c.look ? { look: c.look } : {}),
    ...(c.chroma ? { chroma: c.chroma } : {}),
    ...(c.cutout && ids.includes(c.cutout.matte) ? { cutout: { ...c.cutout, matte: ids.indexOf(c.cutout.matte), of: ids.indexOf(c.cutout.of) } } : {}),
    ...(c.behind ? { behind: c.behind } : {}),
    ...(c.steady && ids.includes(c.steady.dry) ? { steady: { ...c.steady, dry: ids.indexOf(c.steady.dry) } } : {}),
    ...(c.clean && ids.includes(c.clean.dry) ? { clean: { ...c.clean, dry: ids.indexOf(c.clean.dry) } } : {}),
    ...(c.fluid && ids.includes(c.fluid.dry) ? { fluid: { ...c.fluid, dry: ids.indexOf(c.fluid.dry) } } : {}),
    ...(c.sound && ids.includes(c.sound.dry) ? { sound: { ...c.sound, dry: ids.indexOf(c.sound.dry) } } : {}),
    ...(c.vst && ids.includes(c.vst.dry) ? { vst: { chain: c.vst.chain, dry: ids.indexOf(c.vst.dry) } } : {}),
    ...(c.mask ? { mask: c.mask } : {}),
    ...(c.corners ? { corners: c.corners } : {}),
    ...(c.cornerKeys?.length ? { cornerKeys: c.cornerKeys } : {}),
    ...(c.puppet ? { puppet: c.puppet } : {}),
    ...(c.layerStyle ? { layerStyle: c.layerStyle } : {}),
    ...(c.keys?.length ? { keys: c.keys, ...(c.keyEase ? { keyEase: c.keyEase } : {}) } : {}),
  })
  const models = modelsOf(all.map((c) => c.title))
  return {
    version: 1,
    ...(models ? { models } : {}),
    media: ids.map((id) => pathOf(id)!),
    clips: clips.filter(kept).map(saved),
    items: items.filter(kept).map(savedItem),
    ...(Object.keys(tracks).length ? { tracks } : {}),
    ...(format !== 'auto' ? { format } : {}),
    ...(quality.fps ? { fps: quality.fps } : {}),
    ...(quality.resolution ? { resolution: quality.resolution } : {}),
    ...(quality.blur !== undefined && Math.abs(quality.blur - 1) > 0.001 ? { blur: Math.round(quality.blur * 1000) / 1000 } : {}),
    ...(quality.master !== undefined && Math.abs(quality.master - 1) > 0.001 ? { master: Math.round(quality.master * 100) / 100 } : {}),
    ...(markers.length ? { markers: markers.map(({ at, name }) => ({ at, name })) } : {}),
    ...(others.length
      ? {
          sequences: others.map((s) => ({
            name: s.name,
            clips: s.clips.filter(kept).map(saved),
            items: s.items.filter(kept).map(savedItem),
            ...(Object.keys(s.tracks).length ? { tracks: s.tracks } : {}),
            ...(s.markers.length ? { markers: s.markers.map(({ at, name }) => ({ at, name })) } : {}),
          })),
          ...(more.sequence ? { sequence: more.sequence } : {}),
        }
      : {}),
    ...(ids.some(marksOf) ? { marks: Object.fromEntries(ids.flatMap((id, i) => (marksOf(id) ? [[i, marksOf(id)!]] : []))) } : {}),
  }
}

/** Comprueba que lo leído de disco tiene la forma esperada. */
export function parse(data: unknown): ProjectFile {
  const file = data as ProjectFile
  const number = (value: unknown) => typeof value === 'number' && Number.isFinite(value)
  const clip = (c: SavedClip) => number(c.media) && number(c.from) && number(c.to) && number(c.volume)
  const item = (c: SavedItem) => clip(c) && number(c.at) && number(c.lane)
  if (
    !file ||
    file.version !== 1 ||
    !Array.isArray(file.media) ||
    !file.media.every((m) => typeof m === 'string') ||
    !Array.isArray(file.clips) ||
    !file.clips.every(clip) ||
    !(file.items === undefined || (Array.isArray(file.items) && file.items.every(item))) ||
    !(
      file.sequences === undefined ||
      (Array.isArray(file.sequences) && file.sequences.every((s) => Array.isArray(s?.clips) && s.clips.every(clip) && Array.isArray(s.items) && s.items.every(item)))
    )
  )
    throw new Error('El archivo no es un proyecto de Prime Cut Pro o está dañado.')
  adoptModels(file.models)
  return file
}

/** Reconstruye los clips; los de videos que no se encontraron (null) se pierden. */
export function restore(
  file: ProjectFile,
  ids: (string | null)[],
): {
  clips: Clip[]
  items: Item[]
  tracks: Tracks
  format: Ratio
  markers: Marker[]
  fps: number
  resolution: number
  blur: number
  master: number
  /** Las líneas de tiempo en su orden (vacío si solo hay una) y cuál es la de arriba. */
  sequences: (SequenceContent & { id: number })[]
  sequence: number
} {
  // Las posiciones guardadas vuelven a ser los identificadores de ahora.
  const named = (saved: NonNullable<SavedClip['title']>): NonNullable<Clip['title']> => {
    const logo = saved.graphic?.logo
    const filled = saved.shape?.photo
    const shaped = filled && !isSample(filled) ? { ...saved, shape: { ...saved.shape!, photo: ids[Number(filled)] ?? undefined } } : saved
    const title = logo ? { ...shaped, graphic: { ...shaped.graphic!, logo: ids[Number(logo)] ?? undefined } } : shaped
    return tidyAjustes(
      title.graphic?.images
        ? {
            ...title,
            graphic: {
              ...title.graphic,
              images: title.graphic.images.map((i) => (isSample(i) ? i : ids[Number(i)])).filter(Boolean) as string[],
              ...(title.graphic.fit ? { fit: title.graphic.fit.filter((_, k) => isSample(title.graphic!.images![k]) || ids[Number(title.graphic!.images![k])]) } : {}),
            },
          }
        : title,
    )
  }
  const build = (c: SavedClip): Clip[] => {
    // El fondo por defecto es un hueco con `canvas`; el de los proyectos antiguos era un archivo «Base 16x9.png».
    const legacy = typeof c.canvas === 'number' && c.media >= 0 && isLegacyBase(file.media[c.media])
    if ((c.media === -1 || legacy) && c.to > c.from) {
      const hole = gap(c.to - c.from)
      return [typeof c.canvas === 'number' ? { ...hole, muted: true, canvas: Math.max(0, c.canvas) } : hole]
    }
    const inner = c.media === -4 && c.inner ? { clips: c.inner.clips.flatMap(build), items: c.inner.items.flatMap(buildItem) } : undefined
    const mediaId = c.media === -2 && c.title ? TITLE : c.media === -3 ? ADJUSTMENT : inner ? COMPOUND : ids[c.media]
    if (!mediaId || c.to <= c.from) return []
    return [
      {
        id: nextId(),
        mediaId,
        ...(inner ? { inner } : {}),
        from: Math.max(0, c.from),
        to: c.to,
        volume: c.volume,
        muted: Boolean(c.muted),
        ...(typeof c.canvas === 'number' ? { canvas: Math.max(0, c.canvas) } : {}),
        ...(c.fadeIn ? { fadeIn: c.fadeIn } : {}),
        ...(c.fadeOut ? { fadeOut: c.fadeOut } : {}),
        ...(tidyPan(c.pan) ? { pan: tidyPan(c.pan) } : {}),
        ...(tidyPans(c.pans) ? { pans: tidyPans(c.pans) } : {}),
        ...(c.speed && c.speed > 0 ? { speed: c.speed } : {}),
        ...(Array.isArray(c.curve) && c.curve.length > 1 ? { curve: tidyCurve(c.curve) } : {}),
        ...(c.look ? { look: c.look } : {}),
        ...(c.chroma?.color ? { chroma: c.chroma } : {}),
        ...(c.cutout && ids[c.cutout.matte] ? { cutout: tidyCutout({ ...c.cutout, matte: ids[c.cutout.matte]!, of: ids[c.cutout.of] ?? '' }) } : {}),
        ...(c.behind ? { behind: tidyBehind(c.behind) } : {}),
        ...(c.steady && ids[c.steady.dry] ? { steady: { ...c.steady, dry: ids[c.steady.dry]! } } : {}),
        ...(c.clean && ids[c.clean.dry] ? { clean: { ...tidyClean(c.clean), dry: ids[c.clean.dry]! } } : {}),
        ...(c.fluid && ids[c.fluid.dry] ? { fluid: { ...c.fluid, dry: ids[c.fluid.dry]! } } : {}),
        ...(c.sound && ids[c.sound.dry] ? { sound: { ...tidySound(c.sound), dry: ids[c.sound.dry]! } } : {}),
        ...(c.vst && ids[c.vst.dry] && tidySlots(c.vst.chain).length ? { vst: { chain: tidySlots(c.vst.chain), dry: ids[c.vst.dry]! } } : {}),
        ...(tidyMask(c.mask) ? { mask: tidyMask(c.mask) } : {}),
        ...(tidyCorners(c.corners) ? { corners: tidyCorners(c.corners) } : {}),
        ...(tidyCornerKeys(c.cornerKeys) ? { cornerKeys: tidyCornerKeys(c.cornerKeys) } : {}),
        ...(tidyPuppet(c.puppet) ? { puppet: tidyPuppet(c.puppet) } : {}),
        ...(tidyStyle(c.layerStyle) ? { layerStyle: tidyStyle(c.layerStyle) } : {}),
        ...(tidyKeys(c.keys).length ? { keys: tidyKeys(c.keys), ...(KEY_EASES.some(([id]) => id === c.keyEase) && c.keyEase !== 'smooth' ? { keyEase: c.keyEase } : {}) } : {}),
        ...(c.title ? { title: madeGlass(named(c.title), c.name) } : {}),
        ...(typeof c.name === 'string' && c.name ? { name: c.name } : {}),
        ...(tagId(c.tag) ? { tag: c.tag } : {}),
        ...(c.fx ? { fx: c.fx } : {}),
        ...(c.fxKeys ? { fxKeys: c.fxKeys } : {}),
        ...(tidyTracks(c.channels, CHANNELS) ? { channels: tidyTracks(c.channels, CHANNELS) } : {}),
        ...(tidyTracks(c.maskKeys, MASK_NUMBERS) ? { maskKeys: tidyTracks(c.maskKeys, MASK_NUMBERS) } : {}),
        ...(c.orient ? { orient: true } : {}),
        ...(c.motionBlur ? { motionBlur: true } : {}),
        ...(typeof c.estela === 'number' && Number.isFinite(c.estela) ? { estela: Math.max(0, Math.min(6, c.estela)) } : {}),
        ...(c.cam && c.media === -3 ? { cam: true } : {}),
        ...(c.group ? { group: c.group } : {}),
        ...(c.points?.length ? { points: c.points } : {}),
        ...(c.color ? { color: c.color } : {}),
        ...(c.transition && c.transition.duration > 0 ? { transition: c.transition } : {}),
        ...(c.filter ? { filter: c.filter } : {}),
        ...(c.effects?.length ? { effects: c.effects } : {}),
        ...(c.blend ? { blend: c.blend } : {}),
        ...(typeof c.opacity === 'number' ? { opacity: c.opacity } : {}),
        ...(Array.isArray(c.off) && c.off.length ? { off: c.off } : {}),
        ...(c.motion ? { motion: c.motion } : {}),
      },
    ]
  }
  const buildItem = (c: SavedItem): Item[] =>
    build(c).map((b) => ({
      ...b,
      at: Math.max(0, c.at),
      lane: c.lane,
      ...(c.duck ? { duck: true, duckLevel: c.duckLevel } : {}),
      ...(c.angle ? { angle: c.angle } : {}),
      ...(c.hidden ? { hidden: true } : {}),
      ...(typeof c.link === 'number' ? { link: c.link } : {}),
      ...(c.follow && [c.follow.link, c.follow.x, c.follow.y, c.follow.zoom, c.follow.rotate].every((v) => Number.isFinite(v)) ? { follow: c.follow } : {}),
      ...(c.matte && Number.isFinite(c.matte.link) ? { matte: tidyMatte(c.matte) } : {}),
      ...(typeof c.sfxOf === 'number' ? { sfxOf: c.sfxOf } : {}),
    }))
  const items = (file.items ?? []).flatMap(buildItem)
  const marked = (list: { at: number; name: string }[] | undefined): Marker[] => (list ?? []).map((m) => ({ id: nextId(), at: m.at, name: String(m.name) }))
  const titled = (name: unknown, n: number) => (typeof name === 'string' && name.trim() ? name.trim().slice(0, 60) : `Secuencia ${n}`)
  const sequences = (file.sequences ?? []).map((s, i) => {
    const own = s.items.flatMap(buildItem)
    return { id: nextId(), name: titled(s.name, i + 2), clips: withBase(s.clips.flatMap(build), own), items: own, tracks: tidyTrackState(s.tracks), markers: marked(s.markers) }
  })
  const main = { id: nextId(), name: titled(file.sequence?.name, 1), clips: [], items: [], tracks: {}, markers: [] }
  if (sequences.length) sequences.splice(Math.max(0, Math.min(sequences.length, Math.round(Number(file.sequence?.at) || 0))), 0, main)
  return {
    sequences,
    sequence: sequences.length ? main.id : 0,
    // La pista principal nunca queda vacía: un proyecto sin videos trae su fondo por defecto.
    clips: withBase(file.clips.flatMap(build), items),
    items,
    markers: marked(file.markers),
    tracks: tidyTrackState(file.tracks),
    format: file.format ?? 'auto',
    fps: Number(file.fps) > 0 ? Number(file.fps) : 0,
    resolution: Number(file.resolution) > 0 ? Number(file.resolution) : 0,
    blur: typeof file.blur === 'number' && Number.isFinite(file.blur) ? Math.max(0, Math.min(2, file.blur)) : 1,
    master: typeof file.master === 'number' && Number.isFinite(file.master) ? Math.max(0, Math.min(2, file.master)) : 1,
  }
}
