import { addElement, type MyElement } from './myElements'
import { byName } from './model/photos'
import { room } from './model/room'
import { base, isBlank, isLegacyBase, tail, withBase } from './model/background'
import { plainDetail } from './model/export-name'
import { loadFontsIn } from './media/webfonts'
import { onArrival } from './media/stored'
import { loadMapsIn } from './media/geo'
import { loadPromoIn } from './media/promoassets'
import { loadSamples } from './media/samples'
import { prepare } from './media/pictures'
import { detectBeats, detectPeaks } from './model/beats'
import { matchColor, tonesOf } from './model/match'
import { frameAt } from './media/thumbnails'
import { keepTemplates, templatePictures, useMyTemplates } from './myTemplates'
import { graphicTitle, TAKES_LOGO } from './model/graphics'
import { frozenAt, isKeyed } from './model/fxanim'
import { usePrefs } from './preferences'
import { captionTitle, CAPTION_DEFAULTS, restyleCaptions, timesOf, type CaptionStyle } from './model/captions'
import { placing } from './model/captionlooks'
import { assembleWords, cards, type Word } from './model/words'
import { keying } from './model/chroma'
import { edgeSteps, newCutout, type Behind } from './model/cutout'
import { kitKind } from './model/kit'
import { closed, everyClip, flatten, hasMain, opened, putCompound } from './model/compound'
import { reframeKeys, toCanvas, toSource } from './model/follow'
import { poseAt, simplify, tidyKeys } from './model/keyframes'
import { geometry } from './model/compose'
import { isFlat, tidySound, type SoundFx } from './model/voice'
import { maskImage } from './media/mask'
import { create } from 'zustand'
import { demux } from './media/demux'
import { firstAfter, Player, type Asset } from './media/player'
import { BlockCache, urlSource, type ByteSource } from './media/source'
import { viewCamera } from './model/viewcam'
import { useViewCamera } from './viewCamera'
import { atResolution, canvasSize, compose, isDefault, type Composition, type Layer, type Ratio, type Segment, type Size, windows } from './model/compose'
import { AUDIO_LANES, connect, follow, freeLane, MAX_LANES, VIDEO_LANES, pictureTrack, soundTracks, type Item, type Tracks, flush } from './model/connected'
import { isPlaced } from './model/channels'
import { anyHidden, shown } from './model/shown'
import { avoiding, respectLocks } from './model/locks'
import { chooseAngle } from './model/multicam'
import { align } from './model/sync'
import { replaced } from './model/trim'
import { isBase, isGap, tidy } from './model/gaps'
import { PRESETS, type ExportSettings } from './model/export'
import { parse, restore, serialize, type Marker, type ProjectFile } from './model/project'
import { clipAt, duration, length, newClip, nextId, offsetOf, place, sourceAt, speedOf, type Clip, type Snap } from './model/timeline'
import { drawFrost, drawTitle, titleFrames, titlePng, fontsReady } from './media/titles'
import { movesBetween } from './model/anim'
import { CHAPTER_FORMATS, chaptersFor } from './model/chapters'
import { parseQueue, withPaths, type ExportJob, type Queued, type TitleShot } from './model/queue'
import { base64, isBasicNeutral, isNeutral, saturationMatrix, stages } from './model/color'
import { cropRange } from './model/range'
import { ADJUSTMENT, filterGrade } from './model/fx'
import { tableOf } from './model/luts'
import { COUNT, isAnimated, paramsAt } from './model/animfx'
import { isOwn, sidesAt } from './model/ktrans'
import { BLUR_SAMPLES, blurTimes, motionParams, SMEAR_SAMPLES, smearTimes } from './model/motion'
import { timeAt } from './model/ramp'
import { blendOf, mixes } from './model/blend'
import { assembleCues, writeSrt, type Cue } from './model/srt'
import { styled, TITLE } from './model/title'
import { fromPreset, withAnimator } from './model/animators'
import { filled, seeThrough } from './model/material'
import { backdropOf } from './model/glass'
import { freshLink } from './model/links'
import { frostOf, usesGlass } from './media/graphics'
import { shaped } from './model/shapes'
import { graphicKind, isBackground, lively, TAKES_PHOTOS } from './model/graphics'
import { pictures } from './media/graphics'
import { forgetTitles } from './media/titles'
import { forgetThumbnails } from './media/titleThumbnails'
import { SOUNDS, wav, type Sound } from './model/sfx'
import { LIBRARY, MUSIC, REAL, type MotionPlan } from './model/motionplans'
import { soundFor, tieSounds, type SoundChoice } from './model/elementsounds'
import { timelineView } from './timelineView'
import { hosted, platform, type ExportClip, type ExportSummary, type MediaDto, type ProjectSummary, type ExportLayer } from './platform'

export interface Media {
  info: MediaDto
  /** Listo para previsualizar y cortar. */
  asset?: Asset
  peaks?: Uint8Array
  error?: string
  /** Trozo elegido al revisarlo: es lo que se añade. */
  marks?: [number, number]
}

export interface Toast {
  id: number
  kind: 'info' | 'success' | 'error'
  text: string
  /** Dos avisos con la misma clave se sustituyen. */
  key?: string
  action?: { label: string; run: () => void }
}

export interface Confirm {
  title: string
  text: string
  action: string
  /** Borra o descarta algo: el foco empieza en Cancelar. */
  danger?: boolean
  /** Texto de una tercera salida, aparte de aceptar y cancelar. */
  other?: string
  resolve: (answer: boolean | 'other') => void
}

const presetSettings = (id: string) => (PRESETS.find((p) => p.id === id) ?? PRESETS[0]).settings

/** Preferencias que se recuerdan entre sesiones. */
const preference = (key: string, usual: boolean) => (localStorage.getItem(key) ?? String(usual)) === 'true'

interface Snapshot {
  clips: Clip[]
  items: Item[]
  markers: Marker[]
  selection: number[]
}

/** Lo de fuera mientras se edita dentro de un compuesto. */
export interface Level {
  compound: number
  canvas: Size
  clips: Clip[]
  items: Item[]
  markers: Marker[]
  tracks: Tracks
  selection: number[]
  past: Snapshot[]
  future: Snapshot[]
  markIn: number | null
  markOut: number | null
  time: number
}

interface State {
  media: Record<string, Media>
  order: string[]
  /** Pista principal. */
  clips: Clip[]
  /** Pistas conectadas: B-roll, música, efectos. */
  items: Item[]
  /** Pistas silenciadas o bloqueadas; la 0 es la principal. */
  tracks: Tracks
  /** Forma del cuadro del proyecto. */
  format: Ratio
  markers: Marker[]
  /** Exportaciones pendientes. */
  queue: Queued[]
  /** Grabando voz en off. */
  recording: boolean
  /** Marcador cuyo nombre se está cambiando. */
  marker: number | null
  /** Archivo que se está revisando antes de añadirlo. */
  source: string | null
  /** Identificadores elegidos, de cualquier pista. */
  selection: number[]
  /** Video o audio elegido en la biblioteca. */
  activeMedia: string | null
  past: Snapshot[]
  future: Snapshot[]
  /** Marcas de entrada y salida, en segundos del timeline. */
  markIn: number | null
  markOut: number | null
  clipboard: { clips: Clip[]; items: Item[] }
  /** Ajustes de la última exportación. */
  settings: ExportSettings
  progress: number | null
  progressSince: number
  /** «Quitar fondo» en marcha: cuánto lleva (0 a 1) el análisis de cada video, por su identificador. */
  cutting: Record<string, number>
  /** Último aviso (también aparece como toast). */
  notice: string | null
  toasts: Toast[]
  confirm: Confirm | null
  /** Herramienta del ratón en el timeline. */
  tool: 'select' | 'blade' | 'trim'
  /** Imán de pista: al quitar algo, la principal se cierra sola. */
  magnet: boolean
  /** Al poner una pieza, que traiga su sonido. */
  elementSounds: boolean
  /** Ajuste: lo que se arrastra se pega a los cortes y al cursor. */
  snapping: boolean
  dialog: 'export' | 'silence' | 'newProject' | 'renameProject' | 'subtitles' | 'marker' | 'source' | 'motion' | 'wordcut' | 'speak' | 'photos' | null
  /** La pieza cuyas fotos se están eligiendo. */
  photoItem: number | null
  screen: 'home' | 'editor'
  /** Qué enseña el panel de la izquierda. */
  section: 'media' | 'audio' | 'text' | 'captions' | 'transitions' | 'effects' | 'shapes' | 'materials' | 'animations' | 'cameras' | 'graphics' | 'filters' | 'templates'
  /** Pestaña abierta del módulo «Texto»: así se puede llegar directo a las animaciones. */
  textTab: 'styles' | 'animations'
  /** Pestaña elegida en el panel derecho. */
  inspectorTab: 'text' | 'style' | 'video' | 'motion' | 'speed' | 'color' | 'audio' | 'more' | 'info'
  /** Los efectos fijos se ponen en movimiento. */
  liveFx: boolean
  /** El clip cuyas esquinas se están arrastrando en el visor. */
  cornerEdit: number | null
  /** La máscara libre que se está dibujando sobre el video. */
  maskEdit: { id: number; index: number } | null
  /** La forma cuyos puntos se están editando con la pluma, y el punto elegido. */
  penEdit: number | null
  penPoint: number
  /** El recuadro puesto sobre el video para seguir algo, en fracciones del cuadro. */
  trackBox: { id: number; x: number; y: number; width: number; height: number } | null
  /** Se enseña la parada RGB bajo el visor. */
  scope: boolean
  projects: ProjectSummary[]
  /** Proyecto abierto en el editor y su nombre. */
  projectId: string | null
  project: string | null
  /** Proyecto cuyo nombre se está cambiando. */
  renaming: string | null
  /** Fotogramas por segundo y lado corto del cuadro del proyecto; 0 = automáticos. */
  fps: number
  resolution: number
  /** Hay cambios sin guardar (solo cuando se pregunta antes de guardar). */
  unsaved: boolean
  /** Compuestos en los que se ha entrado, de fuera adentro: cada uno guarda cómo estaba lo de fuera. */
  nest: Level[]
  /** Dentro de un compuesto, el visor enseña cómo queda en el video (con lo de fuera). */
  nestContext: boolean
}

const emptyTimeline = {
  nest: [],
  nestContext: false,
  // Todo proyecto trae su fondo por defecto: la pista principal nunca está vacía.
  clips: [base()],
  items: [],
  tracks: {},
  format: 'auto',
  fps: 0,
  resolution: 0,
  markers: [],
  selection: [],
  past: [],
  future: [],
  markIn: null,
  markOut: null,
} satisfies Partial<State>

export const useStore = create<State>()(() => ({
  ...emptyTimeline,
  media: {},
  order: [],
  activeMedia: null,
  clipboard: { clips: [], items: [] },
  marker: null,
  source: null,
  recording: false,
  queue: parseQueue(localStorage.getItem('queue')).map((q) => ({ ...q, id: nextId() })),
  settings: presetSettings(usePrefs.getState().exportPreset),
  progress: null,
  cutting: {},
  progressSince: 0,
  notice: null,
  toasts: [],
  confirm: null,
  tool: 'select',
  magnet: preference('magnet', true),
  elementSounds: preference('elementSounds', true),
  snapping: preference('snapping', true),
  dialog: null,
  photoItem: null,
  screen: location.search.includes('selftest') || !hosted ? 'editor' : 'home',
  section: 'media',
  textTab: 'styles',
  scope: false,
  inspectorTab: 'video',
  liveFx: true,
  cornerEdit: null,
  maskEdit: null,
  penEdit: null,
  penPoint: 0,
  trackBox: null,
  projects: [],
  projectId: null,
  project: null,
  renaming: null,
  unsaved: false,
}))

const { getState: get, setState: set } = useStore

// Con un proyecto abierto, la ventana pregunta antes de cerrarse: así se guarda lo último.
useStore.subscribe((state, previous) => {
  if (state.projectId !== previous.projectId) platform.guardClose(Boolean(state.projectId))
})
// Al cambiar la forma de guardar, lo que hay en pantalla pasa al disco.
usePrefs.subscribe((now, before) => {
  if (now.saveMode !== before.saveMode) void saveNow()
})

export const player = new Player((id) => get().media[id]?.asset)

let mixed: { key: unknown[]; value: ReturnType<typeof soundTracks> } | null = null

/** Lo que suena, con pistas silenciadas, fundidos y música que baja. Se recuerda. */
export function currentSound(clips = get().clips, items = get().items): ReturnType<typeof soundTracks> {
  const { tracks, media } = get()
  const key = [clips, items, tracks, media]
  if (mixed && mixed.key.every((k, i) => k === key[i])) return mixed.value
  // Los compuestos suenan con lo que llevan dentro.
  const open = flatten(clips, items, tracks, projectCanvas())
  const value = soundTracks(open.clips, open.items, {
    tracks: open.tracks,
    waveform: (id) => {
      const peaks = media[id]?.peaks
      return peaks && { peaks, offset: media[id].info.videoStart }
    },
  })
  mixed = { key, value }
  return value
}

/** El video que marca la forma del cuadro en automático; si no hay, la primera foto. */
function firstPicture(state: State): MediaDto | undefined {
  const used = everyClip(state.clips).map((c) => state.media[c.mediaId]?.info).filter((m) => m && !m.missing)
  return used.find((m) => !m!.image && !m!.audioOnly) ?? used[0]
}

export function projectCanvas(state: State = get()): Size {
  if (state.nest.length) return state.nest[0].canvas
  const first = firstPicture(state)
  return atResolution(canvasSize(state.format, first, first?.image), state.resolution)
}

let composed: { key: unknown[]; value: Composition } | null = null

/** Medidas de un archivo tal como se coloca en el cuadro. */
export const mediaSize = (id: string): Size => sizeOf(get().media, projectCanvas())(id)

/** Lo que se pinta en el visor: igual que la composición de siempre, pero mirada desde la vista elegida (ver viewcam.ts). */
let viewedAs: { key: unknown[]; value: Composition } | null = null
export function viewerComposition(): Composition {
  const state = get()
  const looking = useViewCamera.getState()
  if (looking.view === 'active') return currentComposition()
  const { media, format, tracks } = state
  const canvas = projectCanvas(state)
  const camera = viewCamera(looking.view, looking.orbit, canvas.width / canvas.height)
  const key = [state.clips, state.items, media, format, tracks, state.nestContext, looking.view, looking.orbit]
  if (viewedAs && viewedAs.key.every((k, i) => k === key[i])) return viewedAs.value
  const view = viewed()
  const seen = shown(view.clips, view.items, view.tracks)
  const { clips, items } = flatten(seen.clips, seen.items, view.tracks, canvas)
  const value = compose(clips, items, canvas, sizeOf(media, canvas), camera)
  viewedAs = { key, value }
  return value
}

/** Las capas visibles según el formato y el encuadre. Se recuerda. */
export function currentComposition(): Composition {
  const state = get()
  const { media, format, tracks } = state
  const key = [state.clips, state.items, media, format, tracks, state.nestContext]
  if (composed && composed.key.every((k, i) => k === key[i])) return composed.value
  const canvas = projectCanvas(state)
  const view = viewed()
  const seen = shown(view.clips, view.items, view.tracks)
  const { clips, items } = flatten(seen.clips, seen.items, view.tracks, canvas)
  const value = compose(clips, items, canvas, sizeOf(media, canvas))
  composed = { key, value }
  return value
}

/** Medidas de cada archivo para colocar las capas. */
function sizeOf(media: Record<string, Media>, canvas: Size): (id: string) => Size {
  return (id) => {
    if (id === TITLE || id === ADJUSTMENT) return { ...canvas, seeThrough: true }
    const info = media[id]?.info
    if (!info) return { width: 0, height: 0 }
    // Un PNG o WebP puede tener huecos transparentes.
    const seeThrough = info.image && /\.(png|webp|avif|svg|gif|tiff?|heic|heif)$/i.test(info.name)
    return { width: info.width, height: info.height, seeThrough, ...(info.image ? {} : { duration: info.duration }) }
  }
}

/**
 * Lo que pinta y suena el visor: el timeline abierto o, dentro de un compuesto con «ver con lo de
 * fuera», el tramo del video entero donde está ese compuesto.
 */
function viewed(): { clips: Clip[]; items: Item[]; tracks: Tracks } {
  const state = get()
  if (!state.nest.length || !state.nestContext) return state
  let offset = 0
  for (const level of state.nest) {
    const index = level.clips.findIndex((c) => c.id === level.compound)
    const compound = index >= 0 ? level.clips[index] : level.items.find((i) => i.id === level.compound)
    if (!compound) return state
    const at = index >= 0 ? level.clips.slice(0, index).reduce((sum, c) => sum + length(c), 0) : (compound as Item).at
    offset += at - compound.from
  }
  const whole = wholeTimeline()
  const from = Math.max(0, offset)
  return { ...cropRange(whole.clips, whole.items, from, from + duration(state.clips)), tracks: whole.tracks }
}

function updatePlayer(): void {
  const { clips } = get()
  player.frameRate = get().fps
  const view = viewed()
  const { main, extra } = currentSound(view.clips, view.items)
  const { tracks, windows, partners } = viewerComposition()
  const visible = shown(view.clips, view.items, view.tracks)
  const seen = flatten(visible.clips, visible.items, view.tracks, projectCanvas())
  player.setTimeline({
    picture: pictureTrack(seen.clips, seen.items),
    tracks,
    windows,
    partners,
    sound: [...main, ...extra],
    canvas: projectCanvas(),
    duration: duration(clips),
  })
}

// Cambiar de vista vuelve a pintar el visor.
useViewCamera.subscribe(() => updatePlayer())

useStore.subscribe((state, previous) => {
  const edited =
    state.clips !== previous.clips ||
    state.items !== previous.items ||
    state.tracks !== previous.tracks ||
    state.format !== previous.format ||
    state.resolution !== previous.resolution ||
    state.fps !== previous.fps
  if (edited || state.nestContext !== previous.nestContext) updatePlayer()
  const kept = state.order !== previous.order || state.markers !== previous.markers || state.media !== previous.media
  if (edited || kept) scheduleAutosave()
})
// El proyecto de partida ya trae su fondo: el reproductor lo monta sin esperar a ningún cambio.
queueMicrotask(updatePlayer)

export const snap: Snap = (mediaId, source) => {
  const media = get().media[mediaId]?.asset?.media
  if (!media?.frameTimes.length) return source
  const times = media.frameTimes
  const next = firstAfter(times, source)
  const before = times[Math.max(0, next - 1)]
  const after = next < times.length ? times[next] : media.duration
  return source - before <= after - source ? before : after
}

/** Ajusta un instante del timeline a un cuadro de la pista principal. */
export function snapTime(time: number): number {
  const found = clipAt(get().clips, time)
  if (!found || time >= found.end) return Math.max(0, time)
  return found.start + offsetOf(found.clip, snap(found.clip.mediaId, sourceAt(found.clip, time - found.start)))
}

// ---------- Historial ----------

const snapshot = (): Snapshot => ({ clips: get().clips, items: get().items, markers: get().markers, selection: get().selection })

const blocked = () => notify('Esa pista está bloqueada. Quita el candado para editarla.', { key: 'locked' })

/** Estado de una pista entera. Al bloquearla se deja de elegir lo que tiene. */
export function toggleTrack(lane: number, what: 'muted' | 'locked' | 'hidden'): void {
  const { tracks, clips, items, selection } = get()
  const track = { ...tracks[lane], [what]: !tracks[lane]?.[what] }
  const next = { ...tracks, [lane]: track }
  if (!track.muted && !track.locked && !track.hidden) delete next[lane]
  const inside = new Set((lane === 0 ? clips : items.filter((i) => i.lane === lane)).map((c) => c.id))
  set({ tracks: next, selection: what === 'locked' && track.locked ? selection.filter((id) => !inside.has(id)) : selection })
}

/**
 * Aplica una edición y la deja en el historial. Los clips conectados siguen a la
 * pista principal salvo que se pasen ya colocados en `items`. `time` mueve el cursor.
 */
export function commit(clips: Clip[], options: { items?: Item[]; selection?: number[]; time?: number } = {}): boolean {
  const current = get()
  // La principal nunca se queda sin nada: sin videos vuelve el fondo por defecto.
  clips = tidy(clips)
  if (!current.nest.length) clips = withBase(clips, options.items ?? current.items)
  const wanted = options.items ?? follow(current.clips, clips, current.items)
  const allowed = respectLocks(current.tracks, current, { clips, items: wanted })
  const items = allowed && tieSounds(current.items, allowed)
  if (!items) {
    blocked()
    return false
  }
  if (clips === current.clips && items === current.items) return false
  const before = snapshot()
  const markers = follow(current.clips, clips, current.markers)
  if (options.time !== undefined) player.time = Math.max(0, Math.min(options.time, duration(clips)))
  const exists = (id: number) => clips.some((c) => c.id === id) || items.some((c) => c.id === id)
  set((s) => ({
    clips,
    items,
    markers,
    selection: options.selection ?? s.selection.filter(exists),
    past: [...s.past, before],
    future: [],
    markIn: null,
    markOut: null,
  }))
  return true
}

/** Para ajustes continuos (arrastrar el volumen): un solo paso de deshacer. */
export function beginChange(): () => void {
  const before = snapshot()
  return () => {
    if (get().clips !== before.clips || get().items !== before.items)
      set((s) => ({ past: [...s.past, before], future: [] }))
  }
}

export function undo(): void {
  const previous = get().past.at(-1)
  if (!previous) return
  const current = snapshot()
  set((s) => ({ ...previous, past: s.past.slice(0, -1), future: [...s.future, current] }))
}

export function redo(): void {
  const next = get().future.at(-1)
  if (!next) return
  const current = snapshot()
  set((s) => ({ ...next, future: s.future.slice(0, -1), past: [...s.past, current] }))
}

// ---------- Importación ----------

const patch = (id: string, change: Partial<Media>) =>
  set((s) => (s.media[id] ? { media: { ...s.media, [id]: { ...s.media[id], ...change } } } : s))

let toastId = 0

export function notify(
  text: string | null,
  options: { kind?: Toast['kind']; key?: string; action?: Toast['action'] } = {},
): void {
  set({ notice: text })
  if (!text) return
  const toast: Toast = { id: ++toastId, kind: options.kind ?? 'info', text, key: options.key, action: options.action }
  set((s) => ({
    toasts: [...s.toasts.filter((t) => t.text !== text && (!toast.key || t.key !== toast.key)), toast].slice(-4),
  }))
}

export const dismiss = (match: number | string) =>
  set((s) => ({ toasts: s.toasts.filter((t) => t.id !== match && t.key !== match) }))

/** Pregunta con un diálogo propio; resuelve con la respuesta. */
export function ask(question: Omit<Confirm, 'resolve' | 'other'>): Promise<boolean> {
  return askMore(question).then((answer) => answer === true)
}

/** Como `ask`, con una tercera salida: devuelve 'other' si se elige. */
export function askMore(question: Omit<Confirm, 'resolve'>): Promise<boolean | 'other'> {
  get().confirm?.resolve(false)
  return new Promise((resolve) =>
    set({
      confirm: {
        ...question,
        resolve: (yes) => {
          set({ confirm: null })
          resolve(yes)
        },
      },
    }),
  )
}

/** Los ajustes con los que se abre «Exportar». */
export function setExportPreset(id: string): void {
  set({ settings: presetSettings(id) })
}

export function setPreference(key: 'magnet' | 'snapping' | 'elementSounds', value: boolean): void {
  localStorage.setItem(key, String(value))
  set(key === 'magnet' ? { magnet: value } : key === 'snapping' ? { snapping: value } : { elementSounds: value })
}

const MUSIC_SECONDS = 15
/** Una foto entra con estos segundos y se puede alargar hasta el tope. */
const PHOTO_LIMIT = 3600

const defaultLength = (asset: Asset) => (asset.image ? usePrefs.getState().photoSeconds : asset.media.duration)

/** Aplica la entrada y salida marcadas al revisar el archivo. */
const marked = (clip: Clip, media: Media): Clip =>
  media.marks && !media.asset?.image ? { ...clip, from: media.marks[0], to: Math.min(media.marks[1], clip.to) } : clip

export function setMarks(id: string, marks: [number, number] | undefined): void {
  patch(id, { marks })
}

// ---------- Montaje ----------

/** Pone el archivo elegido en la biblioteca en el sitio del clip seleccionado. */
export function replaceSelected(): void {
  const { selection, activeMedia } = get()
  replaceWith(selection.length === 1 ? selection[0] : -1, activeMedia ?? '')
}

/** Pone otro archivo en el sitio de ese clip, con la misma duración y los mismos ajustes. */
export function replaceWith(clipId: number, mediaId: string): void {
  const { clips, items, media } = get()
  const old = [...clips, ...items].find((c) => c.id === clipId)
  const source = media[mediaId]
  if (!old || !source?.asset || source.info.audioOnly !== Boolean(media[old.mediaId]?.info.audioOnly))
    return notify('Elige un clip del timeline y, en la biblioteca, el archivo que debe ocupar su sitio.')
  const next = replaced(old, mediaId, source.marks?.[0] ?? 0, source.asset.media.duration)
  const swap = <T extends Clip>(list: T[]) => (list.some((c) => c.id === old.id) ? list.map((c) => (c.id === old.id ? { ...next, id: c.id } as T : c)) : list)
  commit(swap(clips), { items: swap(items), selection: [old.id], time: player.time })
}

export function addMarker(): void {
  const { clips, markers } = get()
  if (!clips.length) return
  const at = snapTime(player.time)
  if (markers.some((m) => Math.abs(m.at - at) < 0.05)) return
  const before = snapshot()
  const marker = { id: nextId(), at, name: `Marcador ${markers.length + 1}` }
  set((s) => ({ markers: [...s.markers, marker].sort((a, b) => a.at - b.at), past: [...s.past, before], future: [] }))
}

const changeMarkers = (markers: Marker[]) => {
  const before = snapshot()
  set((s) => ({ markers, past: [...s.past, before], future: [], dialog: null, marker: null }))
}

export const renameMarker = (id: number, name: string) =>
  changeMarkers(get().markers.map((m) => (m.id === id ? { ...m, name } : m)))
export const removeMarker = (id: number) => changeMarkers(get().markers.filter((m) => m.id !== id))

/** Lo elegido más los demás clips de sus grupos. */
export function withGroups(ids: number[]): number[] {
  const { clips, items } = get()
  const all = [...clips, ...items]
  const groups = new Set(all.filter((c) => c.group && ids.includes(c.id)).map((c) => c.group))
  if (!groups.size) return ids
  return [...new Set([...ids, ...all.filter((c) => c.group && groups.has(c.group)).map((c) => c.id)])]
}

/** Agrupa lo elegido; con `join` en false lo separa. */
export function group(join: boolean): void {
  const { clips, items, selection } = get()
  if (selection.length < (join ? 2 : 1)) return notify('Elige con Ctrl+clic los clips que quieres agrupar.')
  const next = join ? 1 + Math.max(0, ...[...clips, ...items].map((c) => c.group ?? 0)) : undefined
  const apply = <T extends Clip>(list: T[]) =>
    list.some((c) => selection.includes(c.id)) ? list.map((c) => (selection.includes(c.id) ? { ...c, group: next } : c)) : list
  commit(apply(clips), { items: apply(items), time: player.time })
}

/**
 * Coloca otra cámara o una grabadora alineada por su sonido con el clip elegido
 * de la principal. Un audio sustituye al sonido de la cámara; un video queda
 * como otra cámara para elegirla con las teclas 1, 2, 3…
 */
export function syncByAudio(): void {
  const { clips, items, selection, activeMedia, media, tracks } = get()
  const found = place(clips).find((p) => selection.includes(p.clip.id))
  const other = activeMedia ? media[activeMedia] : undefined
  if (!found || !other?.asset || activeMedia === found.clip.mediaId)
    return notify('Elige un clip de la principal y, en la biblioteca, la otra grabación.')
  const { clip, start } = found
  const own = media[clip.mediaId]
  if (!own?.peaks || !other.peaks) return notify('Las dos grabaciones necesitan sonido ya analizado.')
  if (speedOf(clip) !== 1) return notify('Sincroniza con el clip a velocidad normal.')
  const result = align(own.peaks, other.peaks)
  // De tiempos de archivo a tiempos desde el primer cuadro.
  const offset = result.offset + other.info.videoStart - own.info.videoStart
  const from = Math.max(0, clip.from - offset)
  const to = Math.min(other.asset.media.duration, clip.to - offset)
  if (result.score < 0.15 || to - from < 0.5) return notify('No se encontró el mismo sonido en las dos grabaciones.', { kind: 'error' })
  const at = start + (from + offset - clip.from)
  const sound = other.info.audioOnly
  const angle = sound ? undefined : 1 + Math.max(1, ...items.map((i) => i.angle ?? 1))
  const placed = avoiding(tracks, items, (list) => {
    const lanes = sound ? AUDIO_LANES : VIDEO_LANES
    const item: Item = {
      ...newClip(activeMedia!, to),
      from,
      to,
      at,
      lane: freeLane(list, lanes, at, at + to - from),
      // De otra cámara solo se usa la imagen.
      muted: !sound,
      ...(angle ? { angle, hidden: true } : {}),
    }
    return { items: [...list, item], added: item }
  })
  const next = sound ? clips.map((c) => (c.id === clip.id ? { ...c, muted: true } : c)) : clips
  if (!commit(next, { items: placed.items, selection: [placed.added.id], time: player.time })) return
  const doubt = result.score < 0.3 ? ' La coincidencia es dudosa: compruébalo.' : ''
  notify(
    sound
      ? `Audio sincronizado; el de la cámara queda en silencio.${doubt}`
      : `Cámara ${angle} sincronizada. Pon el cursor y pulsa 1 o ${angle} para elegir cámara desde ahí.${doubt}`,
    { kind: 'success' },
  )
}

export function selectAngle(angle: number): void {
  const { clips, items } = get()
  if (!items.some((i) => i.angle !== undefined)) return
  const next = chooseAngle(items, angle, snapTime(player.time))
  if (next !== items) commit(clips, { items: next, time: player.time })
}

/** Aplica un cambio a los clips elegidos, de cualquier pista, como un paso de deshacer. */
function changeClips(ids: ReadonlySet<number>, change: (clip: Clip) => Clip): boolean {
  const { clips, items } = get()
  const apply = <T extends Clip>(list: T[]) =>
    list.some((c) => ids.has(c.id)) ? list.map((c) => (ids.has(c.id) ? (change(c) as T) : c)) : list
  return commit(apply(clips), { items: apply(items), time: player.time })
}

const chosenWithSound = () => {
  const { clips, items, selection, media } = get()
  return [...clips, ...items].filter((c) => selection.includes(c.id) && media[c.mediaId]?.info.hasAudio)
}

/** Sonoridad a la que se igualan los clips (habitual en video para internet). */
const TARGET_LUFS = -16

/** Mide lo que suena de verdad cada clip elegido y ajusta su volumen para que suenen parecido. */
export async function matchLoudness(): Promise<void> {
  const chosen = chosenWithSound()
  if (!chosen.length) return notify('Elige los clips con sonido que quieres igualar.')
  notify('Midiendo el volumen…', { key: 'loudness' })
  try {
    const volumes = new Map<number, number>()
    for (const clip of chosen) {
      const { loudness, peak } = await platform.loudness(clip.mediaId, clip.from, clip.to)
      if (loudness <= -60) continue // silencio: no hay nada que igualar
      // Sin pasar de -1 dB de pico, para no saturar.
      const gain = Math.min(10 ** ((TARGET_LUFS - loudness) / 20), peak > 0 ? 0.89 / peak : 4, 4)
      volumes.set(clip.id, Math.round(Math.max(0.05, gain) * 100) / 100)
    }
    dismiss('loudness')
    if (!volumes.size) return notify('No hay sonido que igualar.')
    changeClips(new Set(volumes.keys()), (c) => ({ ...c, volume: volumes.get(c.id)!, muted: false }))
    notify(`Volumen igualado en ${volumes.size} ${volumes.size === 1 ? 'clip' : 'clips'}. Ctrl+Z lo deshace.`, { kind: 'success' })
  } catch (e) {
    dismiss('loudness')
    notify((e as Error).message, { kind: 'error' })
  }
}

/** Crea una copia con el ruido de fondo reducido y la pone en los clips elegidos. */
export async function reduceNoise(): Promise<void> {
  const chosen = chosenWithSound()
  if (!chosen.length) return notify('Elige un clip con sonido.')
  const source = chosen[0].mediaId
  const ids = new Set(chosen.filter((c) => c.mediaId === source).map((c) => c.id))
  notify('Reduciendo el ruido. Puedes seguir editando.', { key: 'denoise' })
  try {
    const made = await platform.denoise(source)
    await adopt(made)
    dismiss('denoise')
    if (!changeClips(ids, (c) => ({ ...c, mediaId: made.id, sound: undefined }))) return notify('Los clips ya no están en el timeline.')
    notify('Ruido reducido. Escúchalo; Ctrl+Z vuelve al original.', { kind: 'success' })
  } catch (e) {
    dismiss('denoise')
    notify((e as Error).message, { kind: 'error' })
  }
}

/** Cambia la voz, ecualiza y comprime los clips elegidos, siempre partiendo del sonido sin tocar. */
export async function applySound(fx: SoundFx): Promise<void> {
  const chosen = chosenWithSound()
  if (!chosen.length) return notify('Elige un clip con sonido.')
  const settings = tidySound(fx)
  if (isFlat(settings)) return removeSound()
  const source = chosen[0].sound?.dry ?? chosen[0].mediaId
  if (!get().media[source]) return notify('Falta el sonido original.', { kind: 'error' })
  const ids = new Set(chosen.filter((c) => (c.sound?.dry ?? c.mediaId) === source).map((c) => c.id))
  notify('Procesando el sonido. Puedes seguir editando.', { key: 'sound' })
  try {
    const made = await platform.soundFx(source, settings)
    await adopt(made)
    dismiss('sound')
    if (!changeClips(ids, (c) => ({ ...c, mediaId: made.id, sound: { ...settings, dry: source } }))) return notify('Los clips ya no están en el timeline.')
    notify('Sonido aplicado. Ctrl+Z vuelve a como estaba.', { kind: 'success' })
  } catch (e) {
    dismiss('sound')
    notify((e as Error).message, { kind: 'error' })
  }
}

/** Vuelve al archivo sin ecualizar ni cambiar la voz. */
export function removeSound(): void {
  const ids = new Set(chosenWithSound().filter((c) => c.sound && get().media[c.sound.dry]).map((c) => c.id))
  if (ids.size) changeClips(ids, (c) => ({ ...c, mediaId: c.sound!.dry, sound: undefined }))
}

/** Estabiliza y corrige el obturador del video elegido; con los dos a cero vuelve al original. */
export async function applySteady(smoothing: number, shutter: number): Promise<void> {
  const { clips, items, selection, media } = get()
  const chosen = [...clips, ...items].filter((c) => {
    const info = media[c.mediaId]?.info
    return selection.includes(c.id) && info && !info.image && !info.audioOnly
  })
  if (!chosen.length) return notify('Elige un clip de video.')
  const [first] = chosen
  const source = first.steady?.dry ?? first.sound?.dry ?? first.mediaId
  if (!get().media[source]) return notify('Falta el video original.', { kind: 'error' })
  const ids = new Set(chosen.filter((c) => (c.steady?.dry ?? c.sound?.dry ?? c.mediaId) === source).map((c) => c.id))
  const off = smoothing <= 0 && shutter <= 0
  if (off && !first.steady) return
  if (!off) notify('Analizando el video. Puede tardar; puedes seguir editando.', { key: 'steady' })
  try {
    let id = source
    if (!off) {
      const made = await platform.steady(source, smoothing, shutter / 100)
      await adopt(made)
      id = made.id
    }
    const base = id
    // La voz y el ecualizador que tuviera se vuelven a poner sobre la nueva copia.
    let voiced: string | null = null
    if (first.sound) {
      const made = await platform.soundFx(base, tidySound(first.sound))
      await adopt(made)
      voiced = made.id
    }
    dismiss('steady')
    const done = changeClips(ids, (c) => ({
      ...c,
      mediaId: voiced ?? base,
      steady: off ? undefined : { smoothing, shutter, dry: source },
      sound: voiced && c.sound ? { ...c.sound, dry: base } : undefined,
    }))
    if (!done) return notify('Los clips ya no están en el timeline.')
    notify(off ? 'Vuelve a ser el video original.' : 'Video estabilizado. Ctrl+Z vuelve a como estaba.', { kind: 'success' })
  } catch (e) {
    dismiss('steady')
    notify((e as Error).message, { kind: 'error' })
  }
}

/**
 * Quita el fondo de la persona del video elegido: se analiza una vez (en segundo plano, se puede seguir editando) y
 * el clip pasa a verse recortado. El análisis se queda en el clip: quitar o volver a poner el fondo es instantáneo.
 */
export async function applyCutout(clipId?: number, detail = 352): Promise<boolean> {
  const { clips, items, selection, media, cutting } = get()
  const all = [...clips, ...items]
  const clip = all.find((c) => c.id === (clipId ?? selection[0]))
  const info = clip && media[clip.mediaId]?.info
  if (!clip || !info || info.audioOnly || clip.title || clip.mediaId === ADJUSTMENT || clip.inner) {
    notify('Elige un video o una foto para quitarle el fondo.')
    return false
  }
  const source = clip.mediaId
  if (source in cutting) {
    notify('Ya se está quitando el fondo de ese video.')
    return false
  }
  if (info.missing || !media[source]?.asset) {
    notify('Espera a que el video termine de abrirse.')
    return false
  }
  // Otro clip con ese mismo video y su recorte ya hecho: se reutiliza sin analizar otra vez.
  const known = all.find((c) => c.cutout?.of === source && media[c.cutout.matte])
  let matte = known?.cutout?.matte
  if (!matte) {
    set((s) => ({ cutting: { ...s.cutting, [source]: 0 } }))
    notify('Quitando el fondo de la persona. Tarda unos minutos; puedes seguir editando.', { key: 'cutout' })
    try {
      const made = await platform.cutout(source, detail)
      await adopt(made.matte)
      matte = made.matte.id
    } catch (e) {
      const text = (e as Error).message
      dismiss('cutout')
      notify(/cancel/i.test(text) ? 'Se canceló: no se quitó el fondo.' : text, { kind: /cancel/i.test(text) ? 'info' : 'error' })
      return false
    } finally {
      set((s) => {
        const { [source]: _, ...rest } = s.cutting
        return { cutting: rest }
      })
    }
    dismiss('cutout')
  }
  // Los clips elegidos que usan ese mismo video se recortan juntos.
  const ids = new Set([clip.id, ...all.filter((c) => selection.includes(c.id) && c.mediaId === source).map((c) => c.id)])
  const done = changeClips(ids, (c) => ({ ...c, cutout: c.cutout?.of === source ? { ...c.cutout, matte: matte!, on: true } : newCutout(matte!, source) }))
  if (!done) {
    notify('Los clips ya no están en el timeline.')
    return false
  }
  notify('Fondo quitado. Ctrl+Z vuelve a como estaba.', { kind: 'success' })
  return true
}

/** Para el análisis en marcha. */
export function cancelCutout(): void {
  platform.cancelCutout()
}

/** Poner a una capa «detrás de la persona»: pasa por detrás de lo recortado que tiene debajo. `null` lo quita. */
export function setBehind(ids: number[], behind: Behind | null): void {
  changeClips(new Set(ids), (c) => ({ ...c, behind: behind ?? undefined }))
}

/** Pone el recuadro para elegir qué seguir; empieza donde está ahora el texto o la imagen. */
export function startFollow(id: number): void {
  const item = get().items.find((i) => i.id === id)
  if (!item) return notify('El seguimiento es para textos, stickers e imágenes puestos encima del video.')
  player.pause()
  const x = item.title && !item.title.graphic && !item.title.shape ? item.title.x : 0.5 + (item.look?.x ?? 0)
  const y = item.title && !item.title.graphic && !item.title.shape ? item.title.y : 0.5 + (item.look?.y ?? 0)
  set({ trackBox: { id, x: Math.max(0.1, Math.min(0.9, x)), y: Math.max(0.1, Math.min(0.9, y)), width: 0.14, height: 0.2 } })
}

/** Sigue lo que hay en el recuadro desde el cursor y convierte el recorrido en fotogramas clave. */
export async function followTracked(): Promise<void> {
  const box = get().trackBox
  if (!box) return
  const item = get().items.find((i) => i.id === box.id)
  const time = player.time
  const main = place(get().clips).find((p) => time >= p.start - 0.002 && time < p.end)
  const info = main && get().media[main.clip.mediaId]?.info
  if (!item || !main || !info || info.image || info.audioOnly) return notify('Pon el cursor sobre un video de la pista principal.')
  if (main.clip.curve || item.curve) return notify('Quita la curva de velocidad antes de seguir.')
  if (time < item.at - 0.002 || time >= item.at + length(item)) return notify('Pon el cursor donde se ve lo que vas a pegar.')
  const layer = currentComposition()
    .tracks[0].filter((l) => l.clipId === main.clip.id && l.at <= time + 0.002)
    .at(-1)
  if (!layer) return notify('No se ve ningún video en ese instante.')
  const canvas = projectCanvas()
  const geometryAt = (t: number) => (layer.keyed ? layer.keyed(Math.max(0, t - layer.at)).geometry : layer.geometry)
  const g = geometryAt(time)
  const [x, y] = toSource(g, canvas, box.x, box.y)
  const [left, top, right, bottom] = g.crop
  const until = Math.min(main.end, item.at + length(item))
  const from = sourceAt(main.clip, time - main.start)
  notify('Siguiendo el movimiento…', { key: 'track' })
  try {
    const points = await platform.track(main.clip.mediaId, from, sourceAt(main.clip, until - main.start), {
      x,
      y,
      width: (box.width / g.width) * (1 - left - right),
      height: (box.height / g.height) * (1 - top - bottom),
    })
    dismiss('track')
    if (!points.length) return notify('No hay nada que seguir desde aquí.')
    const now = item.keys?.length
      ? poseAt(item.keys, sourceAt(item, time - item.at), item.keyEase)
      : { x: item.look?.x ?? 0, y: item.look?.y ?? 0, zoom: item.look?.zoom ?? 1, rotate: item.look?.rotate ?? 0, opacity: item.opacity ?? 1 }
    const timeOf = (source: number) => main.start + (source - main.clip.from) / speedOf(main.clip)
    const where = ([at, px, py]: [number, number, number, number]) => toCanvas(geometryAt(timeOf(at)), canvas, px, py)
    const first = where(points[0])
    const keys = points.map((point) => {
      const [cx, cy] = where(point)
      return {
        at: sourceAt(item, timeOf(point[0]) - item.at),
        x: now.x + cx - first[0],
        y: now.y + cy - first[1],
        zoom: now.zoom,
        rotate: now.rotate,
        opacity: now.opacity,
      }
    })
    const before = (item.keys ?? []).filter((k) => k.at < keys[0].at - 0.02)
    // El recorrido medido manda: las pistas propias de la colocación se quitan.
    if (!changeClips(new Set([item.id]), (c) => ({ ...c, channels: undefined, keys: tidyKeys([...before, ...simplify(keys)]), keyEase: 'linear' }))) return
    set({ trackBox: null })
    const lost = points.filter((p) => p[3] < 0.35).length / points.length
    notify(
      lost > 0.2
        ? 'Hecho, pero se perdió en algunos momentos. Revisa las claves o prueba con un recuadro sobre algo más marcado.'
        : 'Ya sigue el movimiento. Puedes retocar las claves; Ctrl+Z lo deshace.',
      { kind: lost > 0.2 ? 'info' : 'success' },
    )
  } catch (e) {
    dismiss('track')
    notify((e as Error).message, { kind: 'error' })
  }
}

/** Proyecto en vertical, con el encuadre de cada video siguiendo lo importante. */
export async function reframeVertical(): Promise<void> {
  const videos = get().clips.filter((c) => {
    const info = get().media[c.mediaId]?.info
    return info && !c.title && !info.audioOnly
  })
  if (!videos.length) return notify('Añade primero videos a la pista principal.')
  const now = projectCanvas()
  const canvas = now.width / now.height > 0.6 ? canvasSize('9:16', firstPicture(get())) : now
  notify('Buscando lo importante en cada video…', { key: 'reframe' })
  try {
    const plans = new Map<number, Partial<Clip>>()
    for (const clip of videos) {
      const info = get().media[clip.mediaId].info
      const full = geometry(info, canvas, { fill: true })
      const look = { ...clip.look, fill: true, x: 0, y: 0, zoom: 1, rotate: 0 }
      // Una foto, o un video que ya es estrecho, solo se llena el cuadro.
      if (info.image || full.width <= 1.02) {
        plans.set(clip.id, { look, keys: undefined })
        continue
      }
      const points = await platform.subject(clip.mediaId, clip.from, clip.to, 1 / full.width)
      const keys = reframeKeys(points.map((p) => [p[0], p[1]]), full.width)
      plans.set(clip.id, { look, keys: keys.length ? keys : undefined, keyEase: 'linear' })
    }
    dismiss('reframe')
    if (now.width / now.height > 0.6) set({ format: '9:16' })
    changeClips(new Set(plans.keys()), (c) => ({ ...c, ...plans.get(c.id) }))
    notify('Reencuadrado a vertical. Revisa el resultado; Ctrl+Z quita los encuadres.', { kind: 'success' })
  } catch (e) {
    dismiss('reframe')
    notify((e as Error).message, { kind: 'error' })
  }
}

let recorder: MediaRecorder | null = null

/** Graba voz en off mientras se ve el video desde el cursor. */
export async function startVoiceover(
  microphone: () => Promise<MediaStream> = () => navigator.mediaDevices.getUserMedia({ audio: true }),
): Promise<void> {
  if (recorder || !get().clips.length) return
  let stream: MediaStream
  try {
    stream = await microphone()
  } catch {
    return notify('No se pudo usar el micrófono. Revisa que esté conectado y que tenga permiso.', { kind: 'error' })
  }
  player.pause()
  const at = player.time >= duration(get().clips) - 0.2 ? 0 : player.time
  player.seek(at)
  const chunks: Blob[] = []
  recorder = new MediaRecorder(stream)
  recorder.ondataavailable = (e) => chunks.push(e.data)
  recorder.onstop = () => {
    for (const track of stream.getTracks()) track.stop()
    recorder = null
    set({ recording: false })
    player.pause()
    player.muted = false
    void keepVoiceover(new Blob(chunks), at)
  }
  // Los altavoces callan para que no se cuelen en la grabación.
  player.muted = true
  recorder.start()
  set({ recording: true })
  void player.play()
}

export const stopVoiceover = () => recorder?.stop()

/** Al cambiar de proyecto, lo que se estaba grabando se descarta. */
function discardVoiceover(): void {
  if (!recorder) return
  const dropped = recorder
  recorder = null
  dropped.onstop = () => dropped.stream.getTracks().forEach((t) => t.stop())
  dropped.stop()
  player.muted = false
  set({ recording: false })
}

async function keepVoiceover(blob: Blob, at: number): Promise<void> {
  try {
    const data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(blob)
    })
    const made = await platform.voiceover(data.slice(data.indexOf(',') + 1))
    await adopt(made)
    connectMedia(made.id, at, true)
    // Es una voz: no debe apartarse ante otras voces, como hace la música.
    const [added] = get().selection
    set((s) => ({ items: s.items.map((i) => (i.id === added ? { ...i, duck: false } : i)) }))
    dismiss('duck-hint')
    notify('Voz en off añadida.', { kind: 'success' })
  } catch (e) {
    notify((e as Error).message, { kind: 'error' })
  }
}

/** Añade a la pista principal; los audios van a una pista conectada en el cursor. */
export function appendMedia(id: string, index = get().clips.length): void {
  const media = get().media[id]
  if (!media?.asset) return
  if (media.info.audioOnly) return connectMedia(id)
  const clip = marked(newClip(id, defaultLength(media.asset)), media)
  const { clips, items } = get()
  // El primer video sustituye al fondo por defecto; si lo de encima pasa de su final, vuelve una cola negra.
  if (clips.every(isBase)) {
    const next = room([clip], items, items, () => tail(1))
    commit(next, { items, selection: [clip.id] })
    return
  }
  // Un video nuevo va antes del trozo negro que se añadió solo al final.
  const spot = clips.at(-1)?.canvas === 0 ? Math.min(index, clips.length - 1) : index
  commit(clips.toSpliced(spot, 0, clip), { selection: [clip.id] })
}

/**
 * Conecta en un instante: un video como B-roll (encima) y un audio como música
 * (debajo). `audioOnly` conecta solo el sonido de un video.
 */
export function connectMedia(id: string, at = player.time, audioOnly = false, lane?: number): void {
  const media = get().media[id]
  const { clips, items } = get()
  if (!media?.asset) return
  if (!clips.length) return notify('Primero añade un video a la pista principal.')
  const start = snapTime(Math.min(at, Math.max(0, duration(clips) - 0.1)))
  // Una foto no suena: siempre va a las pistas de video.
  const sound = !media.info.image && (audioOnly || media.info.audioOnly)
  const chosen = marked(newClip(id, defaultLength(media.asset)), media)
  const length = chosen.to - chosen.from
  const result = avoiding(get().tracks, items, (list) => connect(list, id, length, (lane ? flush(list, lane, start, length) : null) ?? start, sound, lane))
  // Se conecta solo el trozo marcado.
  const added = { ...result.added, from: chosen.from, to: chosen.to }
  const placed = { items: result.items.map((i) => (i.id === added.id ? added : i)), added }
  // Una pieza larga de solo audio es música: baja sola cuando alguien habla.
  const music = media.info.audioOnly && length > MUSIC_SECONDS
  const next = music ? placed.items.map((i) => (i.id === placed.added.id ? { ...i, duck: true } : i)) : placed.items
  if (!commit(clips, { items: next, selection: [placed.added.id], time: player.time })) return
  void makeRoom(items)
  dismiss('audio-hint')
  if (music)
    notify('La música bajará sola cuando haya voz. Se ajusta o se apaga en el panel de la derecha.', { key: 'duck-hint' })
}

function fileSource(file: File): ByteSource {
  return { size: file.size, read: (a, b) => file.slice(a, b).arrayBuffer() }
}

async function openPhoto(info: MediaDto): Promise<Asset> {
  const blob = info.file ?? (await (await fetch(info.previewUrl!)).blob())
  const image = await createImageBitmap(blob)
  const media = {
    video: [],
    videoConfig: null,
    audio: [],
    audioConfig: null,
    duration: PHOTO_LIMIT,
    rotation: 0,
    width: image.width,
    height: image.height,
    frameTimes: [],
  }
  return { media, image, cache: new BlockCache({ size: 0, read: async () => new ArrayBuffer(0) }) }
}

async function openAsset(info: MediaDto): Promise<Asset> {
  if (info.image) return openPhoto(info)
  const source = info.file ? fileSource(info.file) : urlSource(info.previewUrl!, info.previewSize)
  const media = await demux(source)
  const video = media.videoConfig ? await VideoDecoder.isConfigSupported(media.videoConfig) : null
  const audio = media.audioConfig ? await AudioDecoder.isConfigSupported(media.audioConfig) : null
  if ((video && !video.supported) || (audio && !audio.supported))
    throw new Error('Este equipo no puede decodificar el original.')
  return { media, cache: new BlockCache(source) }
}

/** Los que se abren al importar entran al timeline en el orden en que se eligieron. */
let loading: Promise<void> = Promise.resolve()
const proxyRequested = new Set<string>()
const appended = new Set<string>()

function load(id: string): void {
  loading = loading.then(async () => {
    const entry = get().media[id]
    if (!entry || entry.asset || !entry.info.previewUrl) return
    try {
      const asset = await openAsset(entry.info)
      const { info } = entry
      const audioOnly = !asset.media.videoConfig && !asset.image
      patch(id, {
        asset,
        error: undefined,
        info: {
          ...get().media[id].info,
          audioOnly,
          duration: asset.media.duration,
          width: info.width || asset.media.width,
          height: info.height || asset.media.height,
          hasAudio: Boolean(asset.media.audioConfig),
          codec: info.codec || (asset.media.videoConfig ?? asset.media.audioConfig)?.codec.split('.')[0] || 'foto',
        },
      })
      const used = everyClip([...get().clips, ...get().items]).some((c) => c.mediaId === id)
      if (toConnect.delete(id)) {
        appended.add(id)
        connectMedia(id)
      } else if (!appended.has(id)) {
        appended.add(id)
        // Un audio no entra solo: se coloca donde el usuario quiera la música.
        if (audioOnly)
          notify(`${info.name} está en la biblioteca. Colócalo con C en el cursor, o arrástralo abajo.`, { key: 'audio-hint' })
        else appendMedia(id)
      } else if (used) {
        updatePlayer()
        player.refresh() // sus clips esperaban a este video
      }
    } catch (e) {
      if (hosted && !proxyRequested.has(id)) {
        proxyRequested.add(id)
        void platform.requestProxy(id)
      } else {
        patch(id, { error: (e as Error).message })
      }
    }
  })
}

function replaceAsset(id: string): void {
  loading = loading.then(async () => {
    try {
      const asset = await openAsset(get().media[id].info)
      patch(id, { asset })
      player.refresh()
    } catch (e) {
      console.warn('proxy', e)
    }
  })
}

async function loadPeaks(id: string, url: string): Promise<void> {
  try {
    const response = await fetch(url)
    patch(id, { peaks: new Uint8Array(await response.arrayBuffer()) })
    // Con la forma de onda ya se sabe dónde hay voz.
    if (get().items.some((i) => i.duck)) updatePlayer()
  } catch (e) {
    console.warn('forma de onda', e)
  }
}

/** Qué hacer con lo próximo que se importe con los botones "B-roll" o "Música". */
let intent: 'broll' | 'music' | null = null
const toConnect = new Set<string>()

export async function importAndConnect(kind: 'broll' | 'music'): Promise<void> {
  const { clips, activeMedia, media } = get()
  if (!clips.length) return notify('Primero añade un video a la pista principal.')
  // Si en la biblioteca ya hay uno elegido de ese tipo, se usa sin abrir el diálogo.
  if (activeMedia && media[activeMedia]?.asset && media[activeMedia].info.audioOnly === (kind === 'music'))
    return connectMedia(activeMedia)
  player.pause()
  intent = kind
  try {
    await platform.import()
  } finally {
    if (hosted) intent = null
  }
}

function register(info: MediaDto): void {
  set((s) => ({ media: { ...s.media, [info.id]: { info } }, order: [...s.order, info.id] }))
  load(info.id)
  // Un archivo ya conocido por la aplicación llega con su forma de onda lista.
  if (info.peaksUrl) void loadPeaks(info.id, info.peaksUrl)
}

/** Registra un video que la aplicación ya conoce y lo añade (autoprueba). */
export const addImported = (info: MediaDto) => register(info)

/** Mientras el editor de fotos está abierto: lo importado va a la pieza y no al timeline. */
let collecting: ((info: MediaDto) => void) | null = null

/** Recoge las fotos que se importen (botón o arrastradas); devuelve cómo dejar de hacerlo. */
export function collectPhotos(take: (ids: string[]) => void): () => void {
  let batch: MediaDto[] = []
  let timer = 0
  const hand = () => {
    // Windows entrega la selección en cualquier orden: se ponen por nombre.
    const ids = byName(batch, (info) => info.name).map((info) => info.id)
    batch = []
    take(ids)
  }
  const mine = (info: MediaDto) => {
    batch.push(info)
    clearTimeout(timer)
    timer = window.setTimeout(hand, 250)
  }
  collecting = mine
  return () => {
    clearTimeout(timer)
    if (batch.length) hand()
    if (collecting === mine) collecting = null
  }
}

platform.listen({
  imported(info) {
    if (collecting && info.image) {
      // Se queda en la biblioteca sin ponerse en el timeline.
      appended.add(info.id)
      if (!get().order.includes(info.id)) register(info)
      collecting(info)
      return
    }
    if (get().order.includes(info.id)) {
      // Ya estaba: se añade otra vez.
      return intent ? connectMedia(info.id) : appendMedia(info.id)
    }
    if (intent) toConnect.add(info.id)
    register(info)
    if (info.preparing !== null) notify(`Preparando la vista previa de ${info.name}; se añadirá al terminar.`)
  },
  updated(info) {
    const entry = get().media[info.id]
    if (!entry) return
    // La duración medida en el archivo de vista previa manda sobre la de la cabecera.
    const duration = entry.asset?.media.duration ?? info.duration
    patch(info.id, { info: { ...info, duration }, error: info.error ?? undefined })
    // Llegó un proxy (el original no se podía leer o iba lento): se cambia de archivo.
    if (info.previewUrl && info.previewUrl !== entry.info.previewUrl) {
      if (entry.asset) replaceAsset(info.id)
      else load(info.id)
    }
    if (info.peaksUrl && info.peaksUrl !== entry.info.peaksUrl) void loadPeaks(info.id, info.peaksUrl)
  },
  progress: (progress) => set((s) => (s.progress === null ? s : { progress: progressFrom + progress * (1 - progressFrom) })),
  work: (key, value) => set((s) => (key in s.cutting ? { cutting: { ...s.cutting, [key]: value } } : s)),
  notice: (text) => notify(text),
  confirmClose() {
    void (async () => {
      if (get().progress !== null) {
        const yes = await ask({
          title: '¿Cerrar mientras exporta?',
          text: 'La exportación en curso se cancelará y el archivo a medias se borrará.',
          action: 'Cancelar exportación y cerrar',
          danger: true,
        })
        if (!yes) return platform.closeCancelled()
      }
      if (!(await leaveProject())) return platform.closeCancelled()
      await dropDiscarded()
      platform.closeConfirmed()
    })()
  },
})

// ---------- Biblioteca ----------

/** Lo quita de la biblioteca junto con sus clips (los clips se pueden recuperar con deshacer). */
export function removeMedia(id: string): void {
  if (get().nest.length) return notify('Sal del clip compuesto para quitar archivos de la biblioteca.')
  const { clips, items } = get()
  if (everyClip([...clips, ...items].flatMap((c) => (c.inner ? [c] : []))).some((c) => c.mediaId === id))
    return notify('Está dentro de un clip compuesto. Deshazlo primero para quitar este archivo.')
  const next = clips.filter((c) => c.mediaId !== id)
  const rest = items.filter((c) => c.mediaId !== id)
  const used = next.length !== clips.length || rest.length !== items.length
  // Con algo suyo en una pista bloqueada no se puede quitar.
  if (used && !commit(next, { items: follow(clips, next, rest) })) return
  set((s) => ({ order: s.order.filter((m) => m !== id), activeMedia: s.activeMedia === id ? null : s.activeMedia }))
}

// ---------- Proyecto ----------

/** El timeline entero, con lo que se esté cambiando dentro de un compuesto ya puesto en su sitio. */
export function wholeTimeline(): { clips: Clip[]; items: Item[]; markers: Marker[]; tracks: Tracks } {
  const state = get()
  let { clips, items, markers, tracks } = state
  for (let i = state.nest.length - 1; i >= 0; i--) {
    const level = state.nest[i]
    const compound = [...level.clips, ...level.items].find((c) => c.id === level.compound)
    const back = compound ? putCompound(level.clips, level.items, closed(compound, clips, items)) : level
    markers = back.clips === level.clips ? level.markers : follow(level.clips, back.clips, level.markers)
    ;({ clips, items } = back)
    tracks = level.tracks
  }
  return { clips, items, markers, tracks }
}

/** Entra en un clip compuesto para editar lo de dentro como un timeline normal. */
export async function enterCompound(id: number): Promise<void> {
  const start = get()
  const compound = [...start.clips, ...start.items].find((c) => c.id === id)
  if (!compound?.inner || start.progress !== null) return
  player.pause()
  // Un compuesto hecho solo de capas necesita algo debajo: una cola negra que no se guarda al volver.
  const blank: Clip | undefined = hasMain(compound.inner) ? undefined : tail(1)
  const now = get()
  const target = [...now.clips, ...now.items].find((c) => c.id === id)
  if (!target?.inner) return
  const level: Level = {
    compound: id,
    canvas: projectCanvas(),
    clips: now.clips,
    items: now.items,
    markers: now.markers,
    tracks: now.tracks,
    selection: now.selection,
    past: now.past,
    future: now.future,
    markIn: now.markIn,
    markOut: now.markOut,
    time: player.time,
  }
  const inside = opened(target, blank)
  set({ nest: [...now.nest, level], clips: inside.clips, items: inside.items, markers: [], tracks: {}, selection: [], past: [], future: [], markIn: null, markOut: null, cornerEdit: null, maskEdit: null, penEdit: null, trackBox: null })
  player.seek(0)
}

/** Vuelve un nivel afuera con los cambios puestos; allí es un solo paso de deshacer. */
export function leaveCompound(): void {
  const state = get()
  const level = state.nest.at(-1)
  if (!level) return
  player.pause()
  const compound = [...level.clips, ...level.items].find((c) => c.id === level.compound)
  const next = compound ? closed(compound, state.clips, state.items) : undefined
  const changed = Boolean(compound && next !== compound)
  const back = changed ? putCompound(level.clips, level.items, next!) : level
  if (compound && next === compound && !state.items.length && !state.clips.some((c) => c.canvas === undefined && !isGap(c)))
    notify('El compuesto se quedaría vacío: se dejó como estaba. Para quitarlo, bórralo aquí fuera.')
  set({
    nest: state.nest.slice(0, -1),
    clips: back.clips,
    items: back.items,
    markers: changed ? follow(level.clips, back.clips, level.markers) : level.markers,
    tracks: level.tracks,
    selection: level.selection,
    past: changed ? [...level.past, { clips: level.clips, items: level.items, markers: level.markers, selection: level.selection }] : level.past,
    future: changed ? [] : level.future,
    markIn: changed ? null : level.markIn,
    markOut: changed ? null : level.markOut,
    cornerEdit: null,
    maskEdit: null,
    penEdit: null,
    trackBox: null,
  })
  player.seek(Math.min(level.time, duration(back.clips)))
}

/** Sale de todos los compuestos (antes de exportar: se exporta el proyecto entero). */
export function leaveAllCompounds(): void {
  while (get().nest.length) leaveCompound()
}

const currentProject = (): ProjectFile => {
  const { order, media, format, fps, resolution } = get()
  const { clips, items, markers, tracks } = wholeTimeline()
  // El negro que se hace solo para exportar no es del proyecto: no se guarda.
  const own = (id: string) => {
    const path = media[id]?.info.path
    return path && !isLegacyBase(path) ? path : undefined
  }
  return serialize(order, clips, items, own, tracks, format, markers, (id) => media[id]?.marks, { fps, resolution })
}

/** El proyecto abierto tal como se guardaría. */
export const projectData = (): ProjectFile => currentProject()

/** Mientras se carga un proyecto no se escribe: se perdería lo que aún no ha llegado. */
let restoring = false
let autosaveTimer = 0
/** Cancela el guardado que esté esperando. */
function stopAutosave(): void {
  clearTimeout(autosaveTimer)
  autosaveTimer = 0
}

/** El proyecto tal como está en el disco, para saber si hay cambios. */
let saved = ''
/** Proyecto recién creado que aún no se ha guardado, y el que no se quiso guardar. */
let fresh: string | null = null
let dropped: string | null = null

const recoveryKey = (id: string) => `recovery:${id}`
const projectText = () => JSON.stringify(currentProject())
export const hasChanges = (): boolean => Boolean(get().projectId) && !restoring && projectText() !== saved

/** Preguntando antes de guardar, queda una copia por si la aplicación se cierra de golpe. */
function keepRecovery(): void {
  const id = get().projectId
  if (!id || restoring) return
  const changed = hasChanges()
  if (changed !== get().unsaved) set({ unsaved: changed })
  try {
    if (changed) localStorage.setItem(recoveryKey(id), projectText())
    else localStorage.removeItem(recoveryKey(id))
  } catch {
    // Sin sitio para la copia: se sigue igual.
  }
}

function scheduleAutosave(): void {
  if (!get().projectId || restoring) return
  const { saveMode, autosaveSeconds } = usePrefs.getState()
  const asking = saveMode === 'ask'
  // La copia de recuperación es barata y va siempre enseguida; el guardado en disco, cada cuánto se haya elegido.
  if (asking || autosaveSeconds === 0) {
    stopAutosave()
    autosaveTimer = window.setTimeout(() => (asking ? keepRecovery() : void saveNow()), 600)
  } else if (!autosaveTimer) {
    // Cada N segundos como mucho: lo que cambie mientras tanto entra en el mismo guardado.
    autosaveTimer = window.setTimeout(() => {
      autosaveTimer = 0
      void saveNow()
    }, autosaveSeconds * 1000)
  }
}

/** Antes de dejar el proyecto: guarda o pregunta. Falso si hay que quedarse. */
export async function leaveProject(): Promise<boolean> {
  const id = get().projectId
  dropped = null
  if (!id || restoring) return true
  if (usePrefs.getState().saveMode === 'auto') return saveNow()
  stopAutosave()
  if (!hasChanges()) return true
  player.pause()
  const answer = await askMore({
    title: `¿Guardar los cambios de «${get().project}»?`,
    text: 'Si no los guardas, se pierden.',
    action: 'Guardar',
    other: 'No guardar',
  })
  if (answer === true) return saveNow()
  if (answer !== 'other') {
    keepRecovery()
    return false
  }
  localStorage.removeItem(recoveryKey(id))
  if (fresh === id) dropped = id
  return true
}

/** Un proyecto nuevo que no se quiso guardar va a la papelera, una vez fuera de él. */
async function dropDiscarded(): Promise<void> {
  const id = dropped
  dropped = null
  if (id) await platform.deleteProject(id).catch(() => {})
}

/**
 * Miniatura del proyecto: lo que se ve ahora en el visor, entero y con su forma. Es la
 * portada grande del inicio, así que va a 1280 px por el lado largo.
 */
function poster(): string | null {
  const source = document.querySelector<HTMLCanvasElement>('.stage canvas')
  if (!source?.width || isBlank(get().clips, get().items)) return null
  const small = document.createElement('canvas')
  const scale = Math.min(1, 1280 / Math.max(source.width, source.height))
  small.width = Math.round(source.width * scale)
  small.height = Math.round(source.height * scale)
  const g = small.getContext('2d')!
  g.imageSmoothingQuality = 'high'
  g.drawImage(source, 0, 0, small.width, small.height)
  return small.toDataURL('image/jpeg', 0.92)
}

export async function saveNow(): Promise<boolean> {
  stopAutosave()
  const id = get().projectId
  if (!id || restoring) return true
  try {
    const now = projectText()
    // Dentro de un compuesto el visor no enseña el proyecto: la portada se deja como estaba.
    await platform.autosave(currentProject(), duration(wholeTimeline().clips), get().nest.length ? null : poster())
    saved = now
    fresh = dropped = null
    localStorage.removeItem(recoveryKey(id))
    if (get().unsaved) set({ unsaved: false })
    return true
  } catch (e) {
    notify(`No se pudo guardar el proyecto: ${(e as Error).message}`, { kind: 'error' })
    return false
  }
}

function reset(projectId: string | null, project: string | null): void {
  stopAutosave()
  discardVoiceover()
  player.pause()
  appended.clear()
  proxyRequested.clear()
  set({ ...emptyTimeline, clips: [base()], media: {}, order: [], activeMedia: null, projectId, project, notice: null, toasts: [], unsaved: false })
  fresh = null
}

/**
 * Cambia lo montado por lo que trae `data` (lo que devuelve un agente) como un solo paso de
 * deshacer: los archivos que ya estaban se reutilizan y los nuevos se abren.
 */
export async function replaceProject(data: unknown): Promise<void> {
  const file = parse(data)
  leaveAllCompounds()
  const byPath = new Map(get().order.flatMap((id) => (get().media[id]?.info.path ? [[get().media[id].info.path.toLowerCase(), id] as const] : [])))
  // El «Base 16x9.png» de los proyectos antiguos ya no hace falta: el fondo viene con el proyecto.
  const unknown = file.media.filter((path) => !isLegacyBase(path) && !byPath.has(path.toLowerCase()))
  const found = unknown.length ? await platform.resolve(unknown) : []
  const opened = new Map(unknown.map((path, i) => [path.toLowerCase(), found[i]]))
  const ids = file.media.map((path, i) => byPath.get(path.toLowerCase()) ?? opened.get(path.toLowerCase())?.id ?? `missing:ia:${Date.now()}:${i}`)
  file.media.forEach((path, i) => {
    if (isLegacyBase(path) || get().order.includes(ids[i])) return
    const info = opened.get(path.toLowerCase())
    if (info) {
      appended.add(info.id) // los clips vienen puestos, no se añaden solos
      register(info)
    } else set((s) => ({ media: { ...s.media, [ids[i]]: { info: missingMedia(ids[i], path) } }, order: [...s.order, ids[i]] }))
  })
  await loading
  const next = restore(file, ids)
  const before = snapshot()
  const time = player.time
  player.pause()
  set((s) => ({ ...next, selection: [], past: [...s.past, before], future: [], markIn: null, markOut: null }))
  player.seek(Math.min(time, duration(next.clips)))
}

export async function loadProject(data: unknown, id: string | null, name: string | null): Promise<void> {
  const file = parse(data)
  restoring = true
  try {
    const found = await platform.resolve(file.media)
    reset(id, name)
    set({ screen: 'editor' })
    // Lo que no se encontró se queda como ausente: así no se pierde al guardar.
    const lost = found.flatMap((info, i) => (info || isLegacyBase(file.media[i]) ? [] : [missingMedia(`missing:${i}`, file.media[i])]))
    const ids = found.map((info, i) => info?.id ?? `missing:${i}`)
    set((s) => ({
      media: { ...s.media, ...Object.fromEntries(lost.map((info) => [info.id, { info }])) },
      order: [...s.order, ...lost.map((info) => info.id)],
    }))
    for (const [i, info] of found.entries()) {
      if (!info || isLegacyBase(file.media[i]) || get().order.includes(info.id)) continue
      appended.add(info.id) // los clips vienen del proyecto, no se añaden solos
      register(info)
    }
    await loading
    set({ ...restore(file, ids), past: [] })
    for (const [index, marks] of Object.entries(file.marks ?? {})) setMarks(ids[Number(index)], marks)
    saved = projectText()
    player.seek(0)
    if (lost.length)
      notify(
        `${lost.length === 1 ? 'Falta 1 archivo' : `Faltan ${lost.length} archivos`}. Sus clips se conservan: pulsa «Localizar» en la biblioteca.`,
        { kind: 'error' },
      )
  } finally {
    restoring = false
  }
}

function missingMedia(id: string, path: string): MediaDto {
  return {
    id,
    name: path.split(/[\\/]/).pop() ?? path,
    path,
    size: 0,
    duration: 0,
    width: 0,
    height: 0,
    codec: '',
    fps: 0,
    hasAudio: false,
    videoStart: 0,
    audioOnly: /\.(mp3|wav|m4a|aac|flac|ogg|opus)$/i.test(path),
    previewUrl: null,
    previewSize: 0,
    preparing: null,
    peaksUrl: null,
    exportProblem: null,
    signature: null,
    error: null,
    missing: true,
  }
}

/** Registra un archivo que ha creado o encontrado la aplicación, sin añadirlo al timeline. */
export async function adopt(info: MediaDto): Promise<void> {
  if (!get().order.includes(info.id)) {
    appended.add(info.id)
    register(info)
  }
  await loading
}

/** Vuelve a enlazar un original que se movió: sus clips pasan al archivo encontrado. */
export async function relocate(id: string): Promise<void> {
  const lost = get().media[id]?.info
  if (!lost) return
  try {
    const found = await platform.locate(lost.path)
    if (!found) return
    await adopt(found)
    const swap = <T extends Clip>(list: T[]): T[] =>
      list.map((c) => {
        const inner = c.inner && { clips: swap(c.inner.clips), items: swap(c.inner.items) }
        return c.mediaId === id || inner ? { ...c, ...(c.mediaId === id ? { mediaId: found.id } : {}), ...(inner ? { inner } : {}) } : c
      })
    const history = (s: Snapshot): Snapshot => ({ ...s, clips: swap(s.clips), items: swap(s.items) })
    set((s) => {
      const { [id]: _, ...media } = s.media
      return {
        media,
        order: s.order.filter((m) => m !== id),
        clips: swap(s.clips),
        items: swap(s.items),
        past: s.past.map(history),
        future: s.future.map(history),
        nest: s.nest.map((n) => ({ ...n, clips: swap(n.clips), items: swap(n.items), past: n.past.map(history), future: n.future.map(history) })),
      }
    })
    player.refresh()
  } catch (e) {
    notify((e as Error).message, { kind: 'error' })
  }
}

export async function refreshProjects(): Promise<void> {
  try {
    set({ projects: await platform.projects() })
  } catch (e) {
    notify((e as Error).message, { kind: 'error' })
  }
}

/** Crea un proyecto vacío y entra al editor. */
export async function createProject(name: string): Promise<boolean> {
  if (!(await leaveProject())) {
    set({ dialog: null })
    return false
  }
  const id = await platform.createProject(name)
  await dropDiscarded()
  reset(id, name)
  set({ screen: 'editor', dialog: null })
  saved = projectText()
  fresh = id
  return true
}

/** El .primecut con el que se abrió la aplicación (consola, agentes o «Abrir con»). */
export async function openStartup(): Promise<void> {
  try {
    const opened = await platform.startupProject()
    if (opened) return await loadProject(opened.project, opened.id, (opened.project as { name?: string }).name ?? null)
    if (usePrefs.getState().startup !== 'last' || get().screen !== 'home') return
    const [latest] = [...get().projects].sort((a, b) => b.modified - a.modified)
    if (latest) await openStored(latest.id)
  } catch (e) {
    notify(`No se pudo abrir el proyecto: ${(e as Error).message}`, { kind: 'error' })
  }
}

export async function openStored(id: string): Promise<void> {
  const summary = get().projects.find((p) => p.id === id)
  try {
    await loadProject(await platform.openProject(id), id, summary?.name ?? null)
    await offerRecovery(id)
  } catch (e) {
    notify(`No se pudo abrir el proyecto: ${(e as Error).message}`, { kind: 'error' })
  }
}

/** Cambios que quedaron sin guardar porque la aplicación se cerró sin preguntar. */
async function offerRecovery(id: string): Promise<void> {
  const kept = localStorage.getItem(recoveryKey(id))
  if (!kept || kept === projectText()) return localStorage.removeItem(recoveryKey(id))
  const answer = await askMore({
    title: '¿Recuperar los cambios sin guardar?',
    text: 'La última vez quedaron cambios sin guardar en este proyecto.',
    action: 'Recuperar',
    other: 'Descartar',
  })
  if (answer === 'other') return localStorage.removeItem(recoveryKey(id))
  if (answer !== true) return
  const disk = saved
  await loadProject(JSON.parse(kept), id, get().project)
  saved = disk
  if (usePrefs.getState().saveMode === 'ask') keepRecovery()
  else await saveNow()
}

/** Guarda o pregunta y vuelve a la pantalla de inicio. */
export async function goHome(): Promise<void> {
  player.pause()
  if (!(await leaveProject())) return
  await platform.closeProject()
  await dropDiscarded()
  reset(null, null)
  set({ screen: 'home', dialog: null })
  await refreshProjects()
}

export async function renameProject(id: string, name: string): Promise<void> {
  set({ dialog: null, renaming: null })
  await platform.renameProject(id, name)
  if (get().projectId === id) set({ project: name })
  await refreshProjects()
}

export async function duplicateProject(id: string): Promise<void> {
  await platform.duplicateProject(id)
  await refreshProjects()
}

export async function deleteProject(id: string): Promise<void> {
  await platform.deleteProject(id)
  await refreshProjects()
}

export async function renameOpenProject(name: string): Promise<void> {
  const id = get().projectId
  if (!id || !name.trim() || name.trim() === get().project) return
  await platform.renameProject(id, name.trim())
  set({ project: name.trim() })
  await refreshProjects()
}

/** Ctrl+S: guarda si se pregunta antes de guardar; si ya se guarda solo, saca una copia. */
export async function saveProject(): Promise<void> {
  if (usePrefs.getState().saveMode !== 'ask' || !get().projectId) return saveCopy()
  if (await saveNow()) notify('Proyecto guardado.', { kind: 'success' })
}

export async function saveCopy(): Promise<void> {
  if (!hosted) return notify('Guardar necesita la aplicación de escritorio.')
  try {
    if (usePrefs.getState().saveMode === 'auto') await saveNow()
    const name = await platform.saveCopy(currentProject(), get().project ?? 'Proyecto')
    if (name) notify(`Copia guardada: ${name}`)
  } catch (e) {
    notify((e as Error).message, { kind: 'error' })
  }
}

export async function openProject(): Promise<void> {
  if (!hosted) return notify('Abrir proyectos necesita la aplicación de escritorio.')
  try {
    if (!(await leaveProject())) return
    const opened = await platform.importProject()
    if (!opened) return
    await dropDiscarded()
    const name = (opened.project as { name?: string }).name ?? null
    await loadProject(opened.project, opened.id, name)
  } catch (e) {
    notify((e as Error).message, { kind: 'error' })
  }
}

/** Vacía el editor sin guardar en ningún proyecto (lo usa la autoprueba). */
export async function newProject(): Promise<void> {
  await platform.closeProject()
  reset(null, null)
}

// ---------- Exportación ----------

/** Primera pista de video libre por encima de todo lo que haya en ese tramo. */
function laneAbove(items: Item[], from: number, to: number): number {
  const busy = items.filter((i) => i.lane > 0 && i.at < to && i.at + length(i) > from).map((i) => i.lane)
  return Math.min(MAX_LANES, Math.max(0, ...busy) + 1)
}

const textClip = (title: Clip['title'], seconds: number): Clip => ({ ...newClip(TITLE, seconds), muted: true, title })

/** Pone un título de 3 s en el cursor, encima de lo que haya. */
export function addTitle(style = 'title'): void {
  const { clips, items, tracks } = get()
  if (!clips.length) return void (ensureCanvas() && addTitle(style))
  player.pause()
  const at = snapTime(Math.min(player.time, Math.max(0, duration(clips) - 0.1)))
  const placed = avoiding(tracks, items, (list) => {
    const seconds = usePrefs.getState().textSeconds
    const item: Item = { ...textClip(styled(style, 'Escribe aquí'), seconds), at, lane: laneAbove(list, at, at + seconds) }
    return { items: [...list, item], added: item }
  })
  if (commit(clips, { items: placed.items, selection: [placed.added.id], time: player.time })) void makeRoom(items)
}

/** Deja un archivo hecho aquí en la biblioteca, una sola vez por nombre, y espera a que esté listo. */
const making = new Map<string, Promise<string | null>>()
function generated(name: string, extension: '.wav' | '.png', bytes: () => Uint8Array): Promise<string | null> {
  // Dos peticiones seguidas del mismo archivo comparten la que ya está en marcha.
  let made = making.get(name)
  if (!made) making.set(name, (made = produce(name, extension, bytes).finally(() => making.delete(name))))
  return made
}

async function produce(name: string, extension: '.wav' | '.png', bytes: () => Uint8Array): Promise<string | null> {
  const ready = async (id: string, tries: number) => {
    const usable = () => Boolean(get().media[id]?.asset && (extension !== '.wav' || get().media[id].peaks))
    for (let waited = 0; waited < tries && !usable(); waited++) await new Promise((resolve) => setTimeout(resolve, 50))
    return Boolean(get().media[id]?.asset)
  }
  const known = get().order.find((id) => get().media[id].info.name.startsWith(`${name} - `))
  // El que ya estaba puede faltar o no haber abierto: entonces se hace otro.
  if (known && !get().media[known].info.missing && (await ready(known, 100))) return known
  const made = await platform.generate(name, extension, base64(bytes()))
  await adopt(made)
  return (await ready(made.id, 600)) ? made.id : null
}

/** Una pieza detrás de otra: dos clics seguidos no se pisan. */
let turn: Promise<unknown> = Promise.resolve()
function inTurn<T>(run: () => Promise<T>): Promise<T> {
  const next = turn.then(run)
  turn = next.catch(() => {})
  return next
}

/** La pista principal nunca está vacía (lleva el fondo por defecto); esto lo asegura por si acaso. */
function ensureCanvas(): boolean {
  if (!get().clips.length) set({ clips: withBase([], get().items) })
  return true
}

/** Añade un efecto de sonido en ese instante, en una pista de audio libre. */
export async function addSound(sound: Sound, at = player.time): Promise<void> {
  ensureCanvas()
  try {
    const id = await generated(sound.name, '.wav', () => wav(sound.samples()))
    if (!id) return notify('No se pudo crear el sonido.', { kind: 'error' })
    connectMedia(id, at, true)
    // Un efecto no se aparta cuando hay voz, como sí hace la música.
    const [added] = get().selection
    set((s) => ({ items: s.items.map((i) => (i.id === added ? { ...i, duck: false } : i)) }))
    dismiss('duck-hint')
  } catch (e) {
    notify((e as Error).message, { kind: 'error' })
  }
}

/** Un sonido que se arrastra o se añade desde el panel: de tu biblioteca o de la aplicación. */
export type SoundDrag = { path: string } | { own: string }

export async function dropSound(from: SoundDrag, at = player.time): Promise<void> {
  if ('path' in from) return addSoundFile(from.path, at)
  const sound = SOUNDS.find((s) => s.id === from.own)
  if (sound) return addSound(sound, at)
}

/** Pone en el cursor un sonido de la biblioteca propia. */
export async function addSoundFile(path: string, at = player.time): Promise<void> {
  ensureCanvas()
  try {
    const made = await platform.soundImport(path)
    if (!get().order.includes(made.id)) await adopt(made)
    for (let waited = 0; waited < 200 && !get().media[made.id]?.asset; waited++) await new Promise((resolve) => setTimeout(resolve, 50))
    connectMedia(made.id, at, true)
    const [added] = get().selection
    set((s) => ({ items: s.items.map((i) => (i.id === added ? { ...i, duck: false } : i)) }))
    dismiss('duck-hint')
  } catch (e) {
    notify((e as Error).message, { kind: 'error' })
  }
}

/**
 * Deja la pista principal con el fondo por defecto de esos segundos y el formato dado: sobre él van
 * las capas de una plantilla. No usa ningún archivo. Un solo paso de Deshacer.
 */
export function blackBase(seconds: number, ratio: '16:9' | '9:16' | '4:5'): boolean {
  const before = snapshot()
  set((s) => ({ format: ratio, clips: [base(seconds)], items: [], selection: [], past: [...s.past, before], future: [] }))
  return true
}

/**
 * Después de poner, mover o alargar algo encima del video: que quepa entero. `previous` son
 * los conectados de antes. Va en el mismo paso de Deshacer que lo que lo ha provocado.
 */
export async function makeRoom(previous: Item[]): Promise<void> {
  const { clips, items, tracks } = get()
  if (!clips.length || tracks[0]?.locked) return
  const changed = items.filter((i) => !previous.includes(i))
  if (!changed.length) return
  // La cola es un fondo negro sin archivo: no hay nada que preparar ni que pueda fallar.
  const next = room(clips, items, changed, () => tail(1))
  if (next !== clips) set({ clips: next })
}

/** Pone un fondo (debajo de todo) o un elemento (encima) en ese instante. */

export function addGraphic(title: NonNullable<Clip['title']>, time = player.time, lane?: number): Promise<void> {
  return inTurn(() => putGraphic(title, time, lane))
}

async function putGraphic(title: NonNullable<Clip['title']>, time: number, lane?: number): Promise<void> {
  if (usePrefs.getState().entrances) title = lively(title)
  // Los que enseñan fotos cogen las de la biblioteca.
  if (title.graphic && TAKES_PHOTOS.includes(title.graphic.kind) && !title.graphic.images?.length)
    title = { ...title, graphic: { ...title.graphic, images: libraryPhotos(), auto: true } }
  if (!get().clips.length) {
    ensureCanvas()
    time = 0
  }
  const { clips, items, tracks } = get()
  player.pause()
  const total = duration(clips)
  let wanted = time
  if (title.graphic!.kind.startsWith('ct-')) {
    // Los cortes son los de la pista principal y los comienzos de lo que hay encima.
    const cuts = [...clips.reduce<number[]>((list, c) => [...list, (list.at(-1) ?? 0) + length(c)], []).slice(0, -1), ...items.filter((i) => i.lane > 0 && i.at > 0.3).map((i) => i.at)]
    const near = cuts.filter((c) => Math.abs(c - time) < 2).sort((a, b) => Math.abs(a - time) - Math.abs(b - time))[0]
    wanted = Math.max(0, (near ?? time) - 0.6)
  }
  const at = snapTime(Math.min(wanted, Math.max(0, total - 0.1)))
  const background = isBackground(title.graphic!.kind)
  // Entra con todo lo que dura, aunque pase del final: el video crece lo que haga falta.
  const seconds = background ? Math.max(total - at, 4) : (kitKind(title.graphic!.kind)?.seconds ?? 4)
  const placed = avoiding(tracks, items, (list) => {
    const over = list.filter((i) => i.lane > 0 && i.at < at + seconds && i.at + length(i) > at)
    // Un fondo va debajo: lo que ya había en ese rato sube una pista.
    const lifted = background ? list.map((i) => (over.includes(i) ? { ...i, lane: Math.min(MAX_LANES, i.lane + 1) } : i)) : list
    // Soltado en una pista concreta se queda en ella, pegado al vecino si lo pisa.
    const spot = !background && lane && lane > 0 ? flush(list, lane, at, seconds) : null
    const item: Item = { ...textClip(title, seconds), at: spot ?? at, lane: background ? 1 : spot !== null ? lane! : laneAbove(list, at, at + seconds) }
    return { items: [...lifted, item], added: item }
  })
  useStore.setState({ inspectorTab: 'text' })
  // Su sonido entra en el mismo paso: deshacer quita los dos.
  const choice = get().elementSounds ? soundFor(title.graphic!.kind, graphicKind(title.graphic!.kind).group) : null
  const sound = choice ? await importSound(choice) : null
  let next = placed.items
  if (sound) next = withSound(next, placed.added.id, sound)
  if (commit(clips, { items: next, selection: [placed.added.id], time: at })) await makeRoom(items)
}

/** El sonido de la biblioteca ya abierto; si no está, el que fabrica la aplicación. Null si no se puede. */
async function importSound(choice: SoundChoice): Promise<string | null> {
  try {
    const { sounds } = await platform.soundLibrary()
    const named = (group: string, name: string) => sounds.find((s) => s.group === group && s.name === name)
    const found = named(choice.group, choice.name) ?? (choice.also ? named(...choice.also) : undefined)
    let made: MediaDto | null = found ? await platform.soundImport(found.path) : null
    if (!made && hosted) {
      const own = SOUNDS.find((s) => s.id === choice.fallback) ?? SOUNDS.find((s) => s.id === 'click')!
      const id = await generated(own.name, '.wav', () => wav(own.samples()))
      made = id ? (get().media[id]?.info ?? null) : null
    }
    if (!made) return null
    if (!get().order.includes(made.id)) await adopt(made)
    for (let waited = 0; waited < 200; waited++) {
      const media = get().media[made.id]
      if (!media || media.asset) break
      await new Promise((resolve) => setTimeout(resolve, 50))
    }
    return get().media[made.id]?.asset ? made.id : null
  } catch {
    return null
  }
}

/** Ata a la capa `owner` ese sonido, empezando donde ella. */
function withSound(items: Item[], owner: number, mediaId: string): Item[] {
  const piece = items.find((i) => i.id === owner)
  const media = get().media[mediaId]
  if (!piece || !media?.asset) return items
  const link = piece.link ?? freshLink(items)
  const rest = items.filter((i) => !(piece.link !== undefined && i.sfxOf === piece.link)).map((i) => (i.id === owner ? { ...i, link } : i))
  const placed = connect(rest, mediaId, media.asset.media.duration, piece.at, true)
  return placed.items.map((i) => (i.id === placed.added.id ? { ...i, sfxOf: link, duck: false, volume: 0.8 } : i))
}

/** Pone o quita el logo de una pieza o, con `all`, de todas las del proyecto que admiten uno. */
export function setPieceLogo(id: number, change: { logo?: string; logoColor?: string }, all = false): void {
  const { clips, items } = get()
  let count = 0
  const next = items.map((i) => {
    const graphic = i.title?.graphic
    if (!graphic || !(all ? TAKES_LOGO.has(graphic.kind) : i.id === id)) return i
    count++
    return { ...i, title: { ...i.title!, graphic: { ...graphic, logo: change.logo, logoColor: change.logo ? change.logoColor : undefined } } }
  })
  if (!count || !commit(clips, { items: next })) return
  if (all) notify(`Logo puesto en ${count} ${count === 1 ? 'pieza' : 'piezas'}.`, { kind: 'success' })
}

/** Elige un archivo de logo y lo pone en todas las piezas con marca. */
export async function importProjectLogo(): Promise<void> {
  try {
    const made = await platform.pickPicture()
    if (!made) return
    await adopt(made)
    setPieceLogo(0, { logo: made.id }, true)
  } catch (e) {
    notify((e as Error).message, { kind: 'error' })
  }
}

/** Elige un archivo de logo y lo pone en la pieza. */
export async function importLogo(id: number): Promise<void> {
  try {
    const made = await platform.pickPicture()
    if (!made) return
    await adopt(made)
    setPieceLogo(id, { logo: made.id })
  } catch (e) {
    notify((e as Error).message, { kind: 'error' })
  }
}

/** Cambia o quita el sonido de una pieza. */
export async function setElementSound(id: number, choice: SoundChoice | null): Promise<void> {
  const mediaId = choice ? await importSound(choice) : null
  if (choice && !mediaId) return notify('No se pudo abrir ese sonido.', { kind: 'error' })
  const { clips, items } = get()
  const piece = items.find((i) => i.id === id)
  if (!piece) return
  const next = mediaId ? withSound(items, id, mediaId) : items.filter((i) => !(piece.link !== undefined && i.sfxOf === piece.link))
  if (commit(clips, { items: next, selection: [id], time: player.time })) await makeRoom(items)
}

/**
 * Abre un proyecto listo con todas sus piezas. Si lo que está abierto tiene algo, se crea
 * un proyecto nuevo: no se pisa nada.
 */
export async function openReady(name: string, plan: (photos: string[]) => MotionPlan): Promise<void> {
  if (get().progress !== null) return
  try {
    if ((get().screen === 'home' || !isBlank(get().clips, get().items)) && !(await createProject(name))) return
    await applyMotion(plan(libraryPhotos()))
  } catch (e) {
    notify((e as Error).message, { kind: 'error' })
  }
}

/** Abre una plantilla propia con sus videos y sonidos (ver myLibrary.ts): un proyecto nuevo con todo lo que traía. */
export async function openTemplateFile(name: string, file: ProjectFile): Promise<void> {
  if (get().progress !== null) return
  try {
    if ((get().screen === 'home' || !isBlank(get().clips, get().items)) && !(await createProject(name))) return
    await applyMine(file, [], false)
  } catch (e) {
    notify((e as Error).message, { kind: 'error' })
  }
}

/** Una copia de la capa que solo enseña esas partes; el fondo propio se queda en la primera. */
function onlyParts(item: Item, parts: number[], first: boolean): Item {
  const graphic = item.title!.graphic!
  return {
    ...structuredClone(item),
    id: nextId(),
    group: undefined,
    title: { ...structuredClone(item.title!), graphic: { ...structuredClone(graphic), only: parts, hide: undefined, loop: 'quieto', ...(first ? {} : { back: undefined }) } },
  }
}

const sharing = (a: Item, b: Item) => a.at < b.at + length(b) - 0.001 && b.at < a.at + length(a) - 0.001

/** Saca una parte a su propia capa, encima; la de antes deja de enseñarla. */
export function extractPart(id: number, part: number): void {
  const { clips, items } = get()
  const item = items.find((i) => i.id === id)
  const graphic = item?.title?.graphic
  if (!item || !graphic) return
  const lane = laneAbove(items, item.at, item.at + length(item))
  const copy = { ...onlyParts(item, [part], false), lane }
  if (items.some((i) => i.lane === lane && sharing(i, copy))) return notify('No quedan pistas libres encima.', { kind: 'error' })
  const rest: typeof graphic = graphic.only?.length ? { ...graphic, only: graphic.only.filter((p) => p !== part) } : { ...graphic, hide: [...(graphic.hide ?? []), part], loop: 'quieto' }
  const next = items.map((i) => (i.id === id ? { ...i, title: { ...i.title!, graphic: rest } } : i))
  commit(clips, { items: [...next, copy], selection: [copy.id], time: player.time })
}

/** Cada parte en su capa, en el orden en que se pintan. Las capas que había encima suben. */
export function splitParts(id: number, parts: number[]): void {
  const { clips, items } = get()
  const item = items.find((i) => i.id === id)
  if (!item?.title?.graphic) return
  const highest = Math.max(item.lane, ...items.map((i) => i.lane))
  const layers = Math.min(parts.length, MAX_LANES - highest + 1)
  if (layers < 2) return notify('No quedan pistas libres para separarla.', { kind: 'error' })
  // Con más partes que pistas, las vecinas van juntas.
  const groups = Array.from({ length: layers }, (_, n) => parts.slice(Math.floor((n * parts.length) / layers), Math.floor(((n + 1) * parts.length) / layers)))
  const made = groups.map((group, n) => ({ ...onlyParts(item, group, n === 0), lane: item.lane + n }))
  const others = items.filter((i) => i.id !== id).map((i) => (i.lane > item.lane ? { ...i, lane: i.lane + layers - 1 } : i))
  if (commit(clips, { items: [...others, ...made], selection: [made[0].id], time: player.time }))
    notify(layers < parts.length ? `${parts.length} partes en ${layers} capas (no hay más pistas).` : `${layers} partes, cada una en su capa.`, { kind: 'success' })
}

/** Guarda las capas elegidas (formas, textos, iconos y gráficos) como un elemento propio. */
export function saveElement(name = ''): void {
  const { items, selection, media } = get()
  const chosen = items.filter((i) => selection.includes(i.id) && (i.title || i.inner))
  if (!chosen.length) return notify('Elige en las pistas las formas, textos o gráficos que lo forman.')
  const from = Math.min(...chosen.map((i) => i.at))
  const low = Math.min(...chosen.map((i) => i.lane))
  // Las fotos de la biblioteca son de este equipo: no viajan con el elemento.
  const clean = (i: Item): Item => {
    const graphic = i.title?.graphic
    const own = graphic?.images?.some((id) => media[id]) ? { ...i.title!, graphic: { ...graphic, images: undefined, fit: undefined, auto: true } } : i.title
    const title = own?.graphic?.logo ? { ...own, graphic: { ...own.graphic, logo: undefined } } : own
    return { ...i, ...(title ? { title } : {}), at: Math.round((i.at - from) * 1000) / 1000, lane: i.lane - low, group: undefined }
  }
  const saved = addElement(name || chosen.find((i) => i.title?.text.trim())?.title!.text.split('\n')[0].slice(0, 28) || '', chosen.map(clean))
  if (saved) notify(`«${saved}» guardado en Gráficos → Mis elementos.`, { kind: 'success' })
  else notify('No queda sitio para guardar más elementos: borra alguno.', { kind: 'error' })
}

/** Pone un elemento propio en el cursor, con sus capas en pistas libres. */
export function insertElement(element: MyElement, time = player.time): Promise<void> {
  return inTurn(async () => {
    if (!get().clips.length) {
      ensureCanvas()
      time = 0
    }
    const { clips, items, tracks } = get()
    player.pause()
    const at = snapTime(Math.min(time, Math.max(0, duration(clips) - 0.1)))
    const span = Math.max(...element.items.map((i) => i.at + length(i)))
    const placed = avoiding(tracks, items, (list) => {
      const base = laneAbove(list, at, at + span)
      const added = element.items.map((i): Item => ({ ...structuredClone(i), id: nextId(), at: at + i.at, lane: Math.min(MAX_LANES, base + i.lane) }))
      return { items: [...list, ...added], added: added[0] }
    })
    const fresh = placed.items.filter((i) => !items.some((o) => o.id === i.id)).map((i) => i.id)
    useStore.setState({ inspectorTab: 'text' })
    if (commit(clips, { items: placed.items, selection: fresh, time: at })) await makeRoom(items)
  })
}

/** Monta una plantilla de motion graphics: base negra, capas y sus sonidos. Un solo Deshacer. */
export async function applyMotion(plan: MotionPlan): Promise<void> {
  if (get().progress !== null) return
  if (!isBlank(get().clips, get().items) && !(await ask({ title: '¿Montar aquí?', text: 'Sustituye lo que hay en el timeline. Con Deshacer vuelve.', action: 'Montar' })))
    return
  player.pause()
  try {
    // Primero los archivos: si algo falla, el timeline no se toca.
    const mine = (await platform.soundLibrary()).sounds
    /** De la biblioteca propia, ya abierto y con su onda; null si no está. */
    const fromLibrary = async (group: string, name: string): Promise<string | null> => {
      const found = mine.find((s) => s.group === group && s.name === name)
      if (!found) return null
      const made = await platform.soundImport(found.path)
      if (!get().order.includes(made.id)) await adopt(made)
      // En un audio que la aplicación ya conoce, la forma de onda llega antes que el archivo abierto: hacen falta los dos.
      for (let waited = 0; waited < 600; waited++) {
        const media = get().media[made.id]
        if (!media || (media.asset && media.peaks)) break
        await new Promise((resolve) => setTimeout(resolve, 50))
      }
      return get().media[made.id]?.asset ? made.id : null
    }
    // Con el audio del video de referencia, ese es todo el sonido.
    const original = plan.original ? await fromLibrary('Audio original', plan.original) : null
    const ids = new Map<string, string>()
    /** Señales que alternan varios archivos (teclas). */
    const variants = new Map<string, string[]>()
    for (const id of new Set(original && !plan.effects ? [] : plan.sounds.map((s) => s.id))) {
      const [folder, names] = REAL[id] ?? ['', []]
      const real: string[] = []
      for (const name of names) {
        const made = await fromLibrary(folder, name)
        if (made) real.push(made)
      }
      if (real.length) {
        ids.set(id, real[0])
        if (real.length > 1) variants.set(id, real)
        continue
      }
      const [group, name, own] = LIBRARY[id] ?? ['', '', id]
      let made = group ? await fromLibrary(group, name) : null
      // En el navegador de prueba no hay dónde guardar sonidos: se monta sin ellos.
      if (!made && hosted) {
        const sound = SOUNDS.find((s) => s.id === own)!
        made = await generated(sound.name, '.wav', () => wav(sound.samples()))
      }
      if (made) ids.set(id, made)
    }
    const music = plan.music && !original ? await fromLibrary(...MUSIC[plan.music]) : null
    /** El volumen que deja el pico de cada archivo en el mismo sitio: unos vienen muy altos y otros flojos. */
    const level = (id: string, target: number) => {
      const peaks = get().media[id]?.peaks
      let most = 0
      for (const v of peaks ?? []) most = Math.max(most, v)
      return most ? Math.round(Math.min(2, (target * 255) / most) * 100) / 100 : target
    }
    blackBase(plan.seconds, plan.ratio)
    let items: Item[] = plan.items
    const place = (id: string | undefined, at: number, most: number, extra: Partial<Item>) => {
      const media = id ? get().media[id] : undefined
      if (!id || !media?.asset) return
      const placed = connect(items, id, Math.min(media.asset.media.duration, plan.seconds - at, most), at, true)
      items = placed.items.map((i) => (i.id === placed.added.id ? { ...i, duck: false, ...extra } : i))
    }
    // La música primero, para que quede en la pista de más arriba del audio y por debajo del resto.
    const own = (music && get().media[music]?.asset?.media.duration) || 0
    const from = plan.musicAt ?? 0
    const room = plan.seconds - from
    if (music && own) {
      const volume = level(music, 0.22)
      // Si le falta muy poco, se estira (sin cambiar el tono); si no, se repite hasta el final.
      if (own >= room * 0.92)
        place(music, from, room, { volume, fadeIn: 0.3, fadeOut: 1.2, ...(own < room - 0.05 ? { speed: Math.round((own / room) * 1000) / 1000 } : {}) })
      else
        for (let at = from; at < plan.seconds - 0.05; at += own)
          place(music, Math.round(at * 1000) / 1000, own, { volume, ...(at > from ? {} : { fadeIn: 0.3 }), ...(at + own >= plan.seconds - 0.05 ? { fadeOut: 1.2 } : {}) })
    }
    // Entero, o a trozos si el montaje acorta la canción (con un fundido mínimo para que no chasquee).
    if (original && plan.cuts) for (const [from, to, at] of plan.cuts) place(original, at, to - from, { from, to, volume: 1, ...(at ? { fadeIn: 0.03 } : {}), ...(at + to - from < plan.seconds ? { fadeOut: 0.03 } : {}) })
    else if (original) place(original, 0, plan.seconds, { volume: 1 })
    // Sobre una canción entera, los efectos van más bajos.
    const softer = original ? 0.6 : 1
    for (const cue of original && !plan.effects ? [] : plan.sounds) {
      const id = ids.get(cue.id)
      const keys = variants.get(cue.id)
      if (keys) {
        // Una pulsación tras otra, a un ritmo que no suene a máquina.
        let at = cue.at
        for (let n = 0; at < Math.min(plan.seconds, cue.at + (cue.seconds ?? 0.8)); n++) {
          const key = keys[(n * 3) % keys.length]
          place(key, Math.round(at * 1000) / 1000, 1, { volume: level(key, 0.4) })
          at += 0.085 + (n % 3) * 0.02
        }
        continue
      }
      // Por debajo del máximo: varios efectos a la vez se suman y saturarían.
      if (id) place(id, cue.at, cue.seconds ?? plan.seconds, { volume: level(id, 0.55 * softer), ...(cue.seconds ? { fadeOut: 0.2 } : {}) })
    }
    useStore.setState({ items, selection: [] })
    dismiss('duck-hint')
    player.seek(0)
    timelineView.fit()
  } catch (e) {
    notify((e as Error).message, { kind: 'error' })
  }
}

/** Las fotos de la biblioteca, sin la base negra que pone la aplicación. */
export const libraryPhotos = (): string[] =>
  get().order.filter((id) => get().media[id].info.image && !get().media[id].info.name.startsWith('Base ')).slice(0, 12)

// Las letras del catálogo que usa el proyecto se traen en cuanto aparecen.
useStore.subscribe((state, previous) => {
  if (state.clips === previous.clips && state.items === previous.items) return
  void loadFontsIn([state.clips.map((c) => [c.title?.font, c.title?.graphic?.font, c.mask, c.inner]), state.items.map((i) => [i.title?.font, i.title?.graphic?.font, i.mask, i.inner])]).catch((e: Error) =>
    notify(e.message, { kind: 'error', key: 'font' }),
  )
})
onArrival(() => {
  forgetTitles()
  forgetThumbnails()
  player.refresh()
})

// Las fotos abiertas se dejan a mano de los gráficos que las enseñan.
useStore.subscribe((state, previous) => {
  if (state.media === previous.media) return
  let added = false
  for (const [id, media] of Object.entries(state.media)) {
    const image = media.asset?.image
    if (!image || pictures.get(id) === image) continue
    pictures.set(id, image)
    void prepare(image)
    added = true
  }
  if (!added) return
  clearTimeout(photoRefresh)
  photoRefresh = window.setTimeout(() => {
    forgetTitles()
    forgetThumbnails()
    player.refresh()
  }, 120)
})
let photoRefresh = 0

/** Pone una forma de 3 s en el cursor, encima de lo que haya. */
export function addShape(kind: string, look?: string, anim?: string): void {
  dropText({ shape: shaped(kind, look, anim) }, player.time, 0)
}

/** Lo que se arrastra desde el panel de texto: un estilo, una animación o una forma. */
export interface TextDrag {
  /** Una forma o un gráfico entero, listo para poner. */
  shape?: NonNullable<Clip['title']>
  style?: Omit<NonNullable<Clip['title']>, 'text'>
  animation?: { kind: 'animIn' | 'animOut' | 'animLoop'; id: string }
  /** Un ajuste de animador de letras (ver animators.ts), para entrar o para salir. */
  animator?: { preset: string; mode: 'in' | 'out' }
  /** El modo de fusión que lleva el texto con lo de debajo (ver blend.ts). */
  blend?: string
}

/**
 * Suelta un texto del panel en el timeline. Una animación soltada sobre un texto se
 * le pone a ese; en cualquier otro caso se crea uno de 3 s donde se suelta.
 */
export function dropText({ style, animation, animator, shape, blend }: TextDrag, time: number, lane: number): void {
  if (shape?.graphic) return void addGraphic(shape, time, lane)
  // Lo recién puesto enseña sus ajustes, no la pestaña que hubiera.
  if (!animation && !animator) useStore.setState({ inspectorTab: 'text' })
  const { clips, items, tracks } = get()
  if (!clips.length) return void (ensureCanvas() && dropText({ style, animation, animator, shape, blend }, 0, lane))
  player.pause()
  const motion = animation ? { [animation.kind]: animation.id } : {}
  const under = items.find((i) => i.title && !i.title.shape && i.lane === lane && time >= i.at && time < i.at + length(i))
  if ((animation || animator) && under) {
    const made = animator && fromPreset(animator.preset, under.from, length(under), animator.mode)
    const next = items.map((i) => (i.id === under.id ? { ...i, title: made ? withAnimator({ ...i.title!, ...motion }, made) : { ...i.title!, ...motion } } : i))
    commit(clips, { items: next, selection: [under.id], time: player.time })
    return
  }
  const at = snapTime(Math.min(time, Math.max(0, duration(clips) - 0.1)))
  const base = shape ?? (style ? { ...style, text: 'Escribe aquí' } : styled('title', 'Escribe aquí'))
  const placed = avoiding(tracks, items, (list) => {
    // Encima del video: soltado en la principal o en las de audio, va a la primera libre de arriba.
    const seconds = usePrefs.getState().textSeconds
    const result = connect(list, TITLE, seconds, (lane > 0 ? flush(list, lane, at, seconds) : null) ?? at, false, lane > 0 ? lane : undefined)
    const made = animator && fromPreset(animator.preset, result.added.from, seconds, animator.mode)
    const added: Item = { ...result.added, muted: true, ...(blend ? { blend } : {}), title: made ? withAnimator({ ...base, ...motion }, made) : { ...base, ...motion } }
    return { items: result.items.map((i) => (i.id === added.id ? added : i)), added }
  })
  if (commit(clips, { items: placed.items, selection: [placed.added.id], time: player.time })) void makeRoom(items)
}

/** Los subtítulos actuales, de cualquier pista. */
export function subtitles(): Cue[] {
  return get()
    .items.filter((i) => i.title?.subtitle)
    .map((i) => ({ from: i.at, to: i.at + length(i), text: i.title!.text }))
    .sort((a, b) => a.from - b.from)
}

/** Sustituye los subtítulos por estos, todos en una pista propia. */
export function setSubtitles(cues: Cue[]): number {
  const { clips, items } = get()
  const total = duration(clips)
  const rest = items.filter((i) => !i.title?.subtitle)
  const lane = laneAbove(rest, 0, total)
  const added: Item[] = cues
    .filter((c) => c.from < total - 0.05)
    .map((c) => ({ ...textClip(styled('subtitle', c.text), Math.min(c.to, total) - c.from), at: c.from, lane }))
  commit(clips, { items: [...rest, ...added], selection: [], time: player.time })
  return added.length
}

export async function saveSubtitles(): Promise<void> {
  const cues = subtitles()
  if (!cues.length) return notify('No hay subtítulos que guardar.')
  const name = await platform.saveText(`${get().project ?? 'Subtítulos'}.srt`, writeSrt(cues))
  if (name) notify(`Subtítulos guardados: ${name}`, { kind: 'success' })
}

/** Escucha el timeline y devuelve cada palabra con su momento. */
export async function listen(language: string): Promise<Word[]> {
  const state = get()
  const { main, extra } = currentSound()
  const duckers = new Set(state.items.filter((i) => i.duck).map((i) => i.mediaId))
  const heard = await platform.transcribe(
    { main: main.map(exportPiece), extra: extra.filter((p) => !duckers.has(p.mediaId)).map(exportPiece) },
    language,
    true,
  )
  return assembleWords(heard.chunks)
}

/** Subtítulos en tarjetas cortas que se animan al ritmo de la voz, con la plantilla `style` (ver model/captionlooks.ts). */
export function setWordCaptions(words: Word[], style: string, color: string, look: Partial<CaptionStyle> = {}): number {
  const { clips, items } = get()
  const total = duration(clips)
  const rest = items.filter((i) => !i.title?.subtitle)
  const lane = laneAbove(rest, 0, total)
  const { width, height } = projectCanvas()
  const portrait = width < height
  const place = placing(style, portrait)
  const groups = cards(words, place.most, place.letters)
  const added: Item[] = groups.flatMap((group, i) => {
    const from = Math.max(0, group[0].from - 0.05)
    const to = Math.min(total, groups[i + 1] ? Math.min(groups[i + 1][0].from - 0.05, group.at(-1)!.to + 0.6) : group.at(-1)!.to + 0.4)
    if (to - from < 0.15 || from > total - 0.1) return []
    const title = captionTitle(style, group.map((w) => w.text).join(' '), timesOf(group, from), { ...CAPTION_DEFAULTS, accent: color, ...look }, portrait)
    return [{ ...textClip(title, to - from), at: from, lane }]
  })
  commit(clips, { items: [...rest, ...added], selection: [], time: player.time })
  return added.length
}

/** Cambia la plantilla de los subtítulos que ya están en el timeline, sin volver a escuchar el video. */
export function restyleSubtitles(kind: string, look: Partial<CaptionStyle> = {}): number {
  const { clips, items } = get()
  const { width, height } = projectCanvas()
  const done = restyleCaptions(items, kind, { ...CAPTION_DEFAULTS, ...look }, width < height)
  if (done.changed) commit(clips, { items: done.items, selection: [], time: player.time })
  return done.changed
}

/** Un texto leído por una voz de Windows, colocado en el cursor. */
export async function narrate(text: string, voice: string, rate: number): Promise<void> {
  const at = player.time
  notify('Creando la voz…', { key: 'narrate' })
  try {
    const made = await platform.speak(text, voice, rate)
    await adopt(made)
    for (let waited = 0; waited < 600 && !get().media[made.id]?.asset; waited++) await new Promise((resolve) => setTimeout(resolve, 50))
    const length = get().media[made.id]?.asset?.media.duration
    if (!length) throw new Error('No se pudo abrir la voz creada.')
    // Sin nada montado, el fondo por defecto se alarga para que quepa la voz entera.
    if (isBlank(get().clips, get().items) && length > duration(get().clips)) commit([base(Math.ceil(length))], { items: get().items })
    const { clips, items } = get()
    const start = Math.min(at, Math.max(0, duration(clips) - 0.1))
    const placed = connect(items, made.id, Math.min(length, duration(clips) - start), start, true)
    dismiss('narrate')
    commit(clips, { items: placed.items, selection: [placed.added.id], time: start })
    if (length > duration(clips) - start + 0.2) notify('La voz es más larga que el video: alarga el timeline para oírla entera.')
  } catch (e) {
    dismiss('narrate')
    notify((e as Error).message, { kind: 'error' })
  }
}

const sizeText = (bytes: number) => (bytes >= 1e9 ? `${(bytes / 1e9).toFixed(1)} GB` : `${Math.max(1, Math.round(bytes / 1e6))} MB`)

/** El proyecto y todos sus archivos en un solo paquete que se abre en cualquier equipo. */
export async function packProject(): Promise<void> {
  if (!hosted) return notify('Empaquetar el proyecto necesita la aplicación de escritorio.')
  try {
    if (usePrefs.getState().saveMode === 'auto') await saveNow()
    const project = currentProject()
    const info = await platform.packInfo(project)
    const lost = info.missing.length ? ` Faltan ${info.missing.length} archivos que no se pueden incluir (${info.missing.slice(0, 3).join(', ')}${info.missing.length > 3 ? '…' : ''}).` : ''
    const yes = await ask({
      title: '¿Empaquetar el proyecto?',
      text: `Se crea un solo archivo con el proyecto y sus ${info.files} videos, fotos y sonidos: ocupará unos ${sizeText(info.bytes)}.${lost}`,
      action: 'Empaquetar',
    })
    if (!yes) return
    notify('Empaquetando el proyecto…', { key: 'pack' })
    const done = await platform.pack(project, get().project ?? 'Proyecto')
    dismiss('pack')
    if (!done) return
    notify(`Paquete listo (${sizeText(done.bytes)}, ${done.copied} archivos): ${done.file}. En otro equipo, «Abrir archivo» lo abre.`, { kind: 'success' })
  } catch (e) {
    dismiss('pack')
    notify((e as Error).message, { kind: 'error' })
  }
}

/** Copia el proyecto y todos sus archivos a una carpeta. */
export async function collectProject(): Promise<void> {
  if (!hosted) return notify('Reunir el proyecto necesita la aplicación de escritorio.')
  try {
    if (usePrefs.getState().saveMode === 'auto') await saveNow()
    const done = await platform.collect(currentProject(), get().project ?? 'Proyecto')
    if (!done) return
    const lost = done.missing.length ? ` Faltan ${done.missing.length}: ${done.missing.join(', ')}.` : ''
    notify(`Proyecto reunido con ${done.copied} archivos en ${done.folder}.${lost}`, { kind: done.missing.length ? 'error' : 'success' })
  } catch (e) {
    notify((e as Error).message, { kind: 'error' })
  }
}

/** Pone marcadores en los golpes de la música (la elegida o la más larga). */
export function markRhythm(every: number | 'peaks' = 1): void {
  const { clips, items, media, selection, markers } = get()
  const starts = clips.reduce<number[]>((list, c, i) => [...list, i ? list[i - 1] + length(clips[i - 1]) : 0], [])
  const sounding = [...items.map((i) => ({ c: i as Clip, at: i.at })), ...clips.map((c, i) => ({ c, at: starts[i] }))].filter(
    ({ c }) => media[c.mediaId]?.peaks && !c.muted,
  )
  const chosen =
    sounding.find(({ c }) => selection.includes(c.id)) ??
    sounding.filter(({ c }) => media[c.mediaId].info.audioOnly).sort((a, b) => length(b.c) - length(a.c))[0] ??
    sounding.sort((a, b) => length(b.c) - length(a.c))[0]
  if (!chosen) return notify('Hace falta una música en el timeline.', { kind: 'error' })
  const { c, at } = chosen
  const offset = media[c.mediaId].info.videoStart
  const find = every === 'peaks' ? detectPeaks : detectBeats
  const beats = find(media[c.mediaId].peaks!, c.from + offset, c.to + offset)
  if (!beats.length)
    return notify(every === 'peaks' ? 'Ese audio no tiene subidas claras.' : 'No encuentro un ritmo regular en ese audio: prueba «Picos».', { kind: 'error' })
  const name = every === 'peaks' ? 'Pico' : 'Golpe'
  const made = beats
    .filter((_, i) => every === 'peaks' || i % every === 0)
    .map((beat, i) => ({ id: nextId(), at: at + (beat - offset - c.from) / speedOf(c), name: `${name} ${i + 1}` }))
  const rest = markers.filter((m) => !/^(Golpe|Pico) /.test(m.name))
  set((s) => ({ markers: [...rest, ...made].sort((a, b) => a.at - b.at), past: [...s.past, snapshot()], future: [] }))
  notify(`${made.length} ${name === 'Pico' ? 'picos' : 'golpes'} marcados en la regla. Lo que muevas o recortes se pega a ellos.`, { kind: 'success' })
}

/** Quita las marcas puestas desde el audio; las que pusiste a mano se quedan. */
export function clearAudioMarks(): void {
  const { markers } = get()
  const rest = markers.filter((m) => !/^(Golpe|Pico) /.test(m.name))
  if (rest.length !== markers.length) set((s) => ({ markers: rest, past: [...s.past, snapshot()], future: [] }))
}

/** Iguala el color de esos clips al de otro. */
export async function matchColorTo(ids: ReadonlySet<number>, referenceId: number): Promise<void> {
  const { clips, items, media } = get()
  const all = [...clips, ...items]
  const tones = async (clip: Clip) => {
    const asset = media[clip.mediaId]?.asset
    const frame = asset && (await frameAt(asset, (clip.from + clip.to) / 2))
    if (!frame) return null
    const small = new OffscreenCanvas(96, 54).getContext('2d', { willReadFrequently: true })!
    small.drawImage(frame, 0, 0, 96, 54)
    if (!asset.image) frame.close()
    return tonesOf(small.getImageData(0, 0, 96, 54).data)
  }
  try {
    const reference = all.find((c) => c.id === referenceId)
    const wanted = reference && (await tones(reference))
    if (!wanted) return notify('No se pudo leer el clip de referencia.', { kind: 'error' })
    const found = new Map<number, NonNullable<Clip['color']>>()
    for (const clip of all.filter((c) => ids.has(c.id) && c.id !== referenceId)) {
      const now = await tones(clip)
      if (now) found.set(clip.id, { ...clip.color, ...matchColor(now, wanted) })
    }
    if (!found.size) return notify('Elige un video o una foto distinto del de referencia.')
    const apply = <T extends Clip>(list: T[]) => list.map((c) => (found.has(c.id) ? { ...c, color: found.get(c.id) } : c))
    commit(apply(get().clips), { items: apply(get().items), time: player.time })
    notify('Color igualado. Afínalo con los deslizadores si hace falta.', { kind: 'success' })
  } catch (e) {
    notify((e as Error).message, { kind: 'error' })
  }
}

/** Guarda el montaje actual como plantilla propia. */
export function saveMyTemplate(wanted: string): void {
  const { list } = useMyTemplates.getState()
  let name = wanted.trim() || `Mi plantilla ${list.length + 1}`
  for (let n = 2; list.some((t) => t.name === name); n++) name = `${wanted.trim() || 'Mi plantilla'} (${n})`
  if (keepTemplates([...list, { name, file: currentProject() }])) notify(`Plantilla «${name}» guardada.`, { kind: 'success' })
  else notify('No queda sitio para guardar más plantillas: borra alguna.', { kind: 'error' })
}

/** Monta una plantilla propia con textos nuevos y, si se pide, los videos y fotos de la biblioteca. */
export async function applyMine(file: ProjectFile, texts: string[], swap: boolean): Promise<void> {
  if (!isBlank(get().clips, get().items) && !(await ask({ title: '¿Usar la plantilla?', text: 'Sustituye lo que hay en el timeline. Con Deshacer vuelve.', action: 'Usar' })))
    return
  player.pause()
  try {
    const pictures = templatePictures(file)
    const mine = get().order.filter((id) => {
      const info = get().media[id].info
      return !info.audioOnly && !info.missing && !info.name.startsWith('Base ')
    })
    const replaced = new Map(swap && mine.length ? pictures.map((index, i) => [index, mine[i % mine.length]] as const) : [])
    const needed = file.media.map((path, i) => (replaced.has(i) ? get().media[replaced.get(i)!].info.path : path))
    const found = await platform.resolve(needed)
    const ids: (string | null)[] = []
    for (const info of found) {
      if (info) await adopt(info)
      ids.push(info?.id ?? null)
    }
    // Los textos nuevos van en el mismo orden en que se listaron.
    let next = 0
    const retitle = <T extends { title?: Clip['title'] }>(list: T[]) =>
      list.map((c) => (c.title && !c.title.subtitle && c.title.text.trim() ? { ...c, title: { ...c.title, text: texts[next++] ?? c.title.text } } : c))
    const made = restore({ ...file, clips: retitle(file.clips), items: retitle(file.items ?? []) }, ids)
    // Un video más corto que el hueco empieza desde el principio.
    const fit = <T extends Clip>(c: T): T => {
      const asset = get().media[c.mediaId]?.asset
      if (!asset || asset.image || c.to <= asset.media.duration + 0.05) return c
      const long = Math.min(c.to - c.from, asset.media.duration)
      return { ...c, from: 0, to: long }
    }
    commit(made.clips.map(fit), { items: made.items.map(fit), selection: [], time: 0 })
    set({ markers: made.markers, tracks: made.tracks, format: made.format })
    const lost = found.filter((f) => !f).length
    notify(lost ? `Plantilla puesta, pero faltan ${lost} archivos.` : 'Plantilla puesta. Todo se puede retocar.', { kind: lost ? 'error' : 'success' })
  } catch (e) {
    notify((e as Error).message, { kind: 'error' })
  }
}

/** El motor escucha el timeline y devuelve las frases. */
export async function transcribe(language: string, style = '', color = '#c6f432', look: Partial<CaptionStyle> = {}): Promise<void> {
  const state = get()
  if (!state.clips.length) return
  player.pause()
  set({ dialog: null })
  const { main, extra } = currentSound()
  // La música que se aparta ante la voz no se transcribe: solo estorba.
  const duckers = new Set(state.items.filter((i) => i.duck).map((i) => i.mediaId))
  notify('Escuchando el video para escribir los subtítulos. Puede tardar varios minutos; puedes seguir editando.', { key: 'transcribe' })
  try {
    const heard = await platform.transcribe(
      { main: main.map(exportPiece), extra: extra.filter((p) => !duckers.has(p.mediaId)).map(exportPiece) },
      language,
      Boolean(style),
    )
    dismiss('transcribe')
    const count = style ? setWordCaptions(assembleWords(heard.chunks), style, color, look) : setSubtitles(assembleCues(heard.chunks, heard.speech))
    notify(count ? `${count} subtítulos añadidos. Revísalos: pueden tener errores. Ctrl+Z los quita.` : 'No se ha oído ninguna frase.', {
      kind: count ? 'success' : 'info',
    })
  } catch (e) {
    dismiss('transcribe')
    notify((e as Error).message, { kind: 'error' })
  }
}

const exportPiece = (c: {
  mediaId: string
  from: number
  to: number
  volume: number
  at?: number
  speed?: number
  envelope?: [number, number][]
}): ExportClip => ({
  media: c.mediaId === TITLE ? '' : c.mediaId,
  from: c.from,
  to: c.to,
  volume: c.volume,
  at: c.at,
  speed: c.speed,
  envelope: c.envelope,
})

/** Motivo por el que no se puede exportar sin recodificar, o null. */
export function exportProblem(state: State): string | null {
  state = { ...state, ...flatten(state.clips, state.items, state.tracks, projectCanvas(state)) }
  // Solo cuenta lo que se ve: la principal y los conectados de video.
  const seen = [...state.clips, ...state.items.filter((i) => i.lane > 0 && !i.hidden)]
  const used = [...new Set(seen.map((c) => c.mediaId))].map((id) => state.media[id]?.info).filter(Boolean)
  const broken = used.find((m) => m.exportProblem)
  if (broken) return broken.exportProblem
  if (state.clips.some(isBase)) return 'Hay fondo negro en la pista principal: hay que recodificar.'
  if (state.clips.some(isGap)) return 'Hay huecos en la pista principal: para exportarlos hay que recodificar.'
  if (seen.some((c) => c.title)) return 'Hay textos en pantalla: hay que recodificar.'
  if (used.some((m) => m.image)) return 'Hay fotos en el timeline: hay que recodificar.'
  if (seen.some((c) => c.curve || speedOf(c) !== 1)) return 'Hay clips con la velocidad cambiada: hay que recodificar.'
  if (seen.some((c) => !isDefault(c.look) || isPlaced(c))) return 'Hay clips con encuadre propio: hay que recodificar.'
  if (seen.some((c) => !isNeutral(c.color))) return 'Hay clips con corrección de color: hay que recodificar.'
  if (seen.some((c) => c.filter || c.effects?.length)) return 'Hay clips con LUTs o efectos: hay que recodificar.'
  if (seen.some((c) => c.fx && !c.title)) return 'Hay clips con propiedades añadidas: hay que recodificar.'
  if (seen.some((c) => c.mediaId === ADJUSTMENT)) return 'Hay capas de efectos: hay que recodificar.'
  if (seen.some((c) => c.mask || c.corners)) return 'Hay máscaras o esquinas movidas: hay que recodificar.'
  if (seen.some((c) => c.chroma)) return 'Hay clips con croma: hay que recodificar.'
  if (seen.some((c) => c.cutout?.on)) return 'Hay clips con el fondo quitado: hay que recodificar.'
  if (seen.some(mixes)) return 'Hay clips con modo de fusión u opacidad: hay que recodificar.'
  if (windows(state.clips).length) return 'Hay transiciones: hay que recodificar.'
  if (new Set(used.map((m) => m.signature).filter(Boolean)).size > 1)
    return 'Los videos del timeline tienen distinto tamaño u orientación: hay que recodificar.'
  const first = firstPicture(state)
  if (first && ((state.fps && Math.abs(state.fps - first.fps) > 0.05) || (state.resolution && Math.min(first.width, first.height) !== state.resolution)))
    return 'El proyecto pide otra resolución u otros fotogramas: hay que recodificar.'
  if (first && state.format !== 'auto') {
    const canvas = projectCanvas(state)
    if (Math.abs(canvas.width / canvas.height - first.width / first.height) > 0.01)
      return 'El formato del proyecto cambia la forma del video: hay que recodificar.'
  }
  return null
}

/** Hace falta montar la imagen capa a capa (imagen sobre imagen, encuadres, fotos…). */
function needsComposing(segments: Segment[], media: Record<string, Media>): boolean {
  return segments.some(
    (s) => s.mix || s.layers.length > 1 || s.layers.some((l) => !l.plain || l.speed || l.ramp || l.title || media[l.mediaId]?.info.image),
  )
}

/** Un tramo del timeline tal como lo escribe el motor. */
function toExport(
  segment: Segment,
  media: Record<string, Media>,
  titles: Map<string, TitleShot>,
  luts: string[],
  fps: number,
): ExportClip {
  /** El número de una tabla de color; las repetidas van una sola vez. */
  const table = (color: Layer['color'], filter: Layer['filter']) => {
    const bytes = tableOf(color, filter)
    if (!bytes) return {}
    const data = base64(bytes)
    const known = luts.indexOf(data)
    return { lut: known >= 0 ? known : luts.push(data) - 1 }
  }
  const tint = (color: Layer['color']) => {
    if (!color || isBasicNeutral(color)) return {}
    const { gain, contrast, saturation } = stages(color)
    return { color: [...gain, contrast, ...saturationMatrix(saturation)] }
  }
  const blank = { media: '', from: 0, to: segment.duration, volume: 0 }
  /** Los números de los efectos animados de una capa, cuadro a cuadro desde donde empieza. */
  const animated = (effects: Layer['effects'], start: number, seconds: number) => {
    const list = (effects ?? []).filter((e) => isAnimated(e.id))
    if (!list.length) return {}
    const frames = Math.ceil(seconds * fps) + 1
    const values = new Float32Array(frames * list.length * COUNT)
    for (let n = 0; n < frames; n++)
      list.forEach((e, i) => values.set(paramsAt(e.id, start + n / fps, e.amount, e), (n * list.length + i) * COUNT))
    return { motion: { effects: list.length, data: base64(new Uint8Array(values.buffer)) } }
  }
  /** Una lista de números por cuadro, como bytes. */
  const track = (frames: number, at: (n: number) => number[]) => {
    const values = new Float32Array(frames * COUNT)
    for (let n = 0; n < frames; n++) values.set(at(n), n * COUNT)
    return { effects: 1, data: base64(new Uint8Array(values.buffer)) }
  }
  const moves = (l: Layer, seconds: number) => {
    // En 3D (sin animación de clip): una lista de números por cuadro, como cualquier otra.
    if (!l.move && l.solid) return { move: track(Math.ceil(seconds * fps) + 1, (n) => l.solid!(n / fps)) }
    if (!l.move) return {}
    // Se amplía y se gira sobre el centro de la capa, que con claves cambia en cada cuadro.
    const at = (t: number) => {
      const g = l.keyed ? l.keyed(Math.max(0, t - (l.moveAt ?? 0))).geometry : l.geometry
      return motionParams(l.move!, t, l.moveLength ?? 0, [g.x, g.y])
    }
    const frames = Math.ceil(seconds * fps) + 1
    if (!l.move.blur) return { move: track(frames, (n) => at((l.moveAt ?? 0) + n / fps)) }
    // Con desenfoque van varios instantes por cuadro, seguidos.
    const times = Array.from({ length: frames }, (_, n) => blurTimes((l.moveAt ?? 0) + n / fps)).flat()
    return { move: { ...track(times.length, (n) => at(times[n])), samples: BLUR_SAMPLES } }
  }
  /** Dónde va en cada cuadro una capa con fotogramas clave. */
  const boxes = (l: Layer, seconds: number) => {
    if (!l.keyed) return {}
    const frames = Math.ceil(seconds * fps) + 1
    // Con desenfoque van varios instantes por cuadro, seguidos.
    const times = Array.from({ length: frames }, (_, n) => (l.smear ? smearTimes(n / fps) : [n / fps])).flat()
    const values = new Float32Array(times.length * 6)
    times.forEach((t, i) => {
      const { geometry: g, opacity } = l.keyed!(t)
      values.set([g.x, g.y, g.width, g.height, (g.rotate * Math.PI) / 180, opacity], i * 6)
    })
    return { boxes: base64(new Uint8Array(values.buffer)), ...(l.smear ? { boxSamples: SMEAR_SAMPLES } : {}) }
  }
  const chromaOf = (l: Layer) => {
    if (!l.chroma) return {}
    const { u, v, similarity, blend, spill, blue } = keying(l.chroma)
    return { key: { u, v, similarity, blend, spill, blue } }
  }
  /** Quitar el fondo: el video del recorte y cómo se ajusta su borde (ver cutout.ts). */
  const mattedBy = (l: Layer) => {
    if (!l.cutout) return {}
    const edge = edgeSteps(l.cutout)
    return { matte: { media: l.cutout.matte, ...(edge ? { sigma: edge.sigma, low: edge.low, high: edge.high } : {}), ...(l.cutout.halo > 0 ? { halo: l.cutout.halo / 100 } : {}) } }
  }
  const shapedBy = (l: Layer) => {
    const frame = projectCanvas()
    const aspect = (l.geometry.width * frame.width) / Math.max(1e-6, l.geometry.height * frame.height)
    return { ...(l.mask ? { mask: maskImage(l.mask, aspect) } : {}), ...(l.corners ? { corners: l.corners } : {}) }
  }
  const layer = (
    source: Layer,
    /** Cuánto dura lo que se monta con esta capa. */
    seconds = segment.duration,
  ): ExportLayer => {
    const { mediaId, from, to, speed, ramp, title, titleAt = 0, titleLength = 0, color, filter, effects, lead, blend, opacity, adjust, fxAt = 0, geometry: g } = source
    const fixed = effects?.filter((e) => !isAnimated(e.id))
    const mode = blendOf(blend)
    const mixed = {
      ...(mode ? { blend: mode.id, underFirst: mode.first === 'under' } : {}),
      ...(opacity !== undefined ? { opacity } : {}),
    }
    const box = [...g.crop, g.width, g.height, g.x, g.y, g.rotate]
    if (adjust) {
      const grade = filter && filterGrade(filter)
      return {
        media: '',
        from: 0,
        box,
        adjust: true,
        ...mixed,
        ...moves(source, seconds),
        ...tint(color),
        ...table(color, filter),
        ...(grade ? { grade: [...grade.matrix, grade.contrast, ...grade.lift] } : {}),
        ...(fixed?.length ? { effects: fixed } : {}),
        ...animated(effects, fxAt, seconds),
      }
    }
    if (!title) {
      const grade = filter && filterGrade(filter)
      // La curva viaja como unos cuantos puntos desde donde empieza la capa.
      const curve = ramp
        ? Array.from({ length: 33 }, (_, i): [number, number] => {
            const source = from + ((to - from) * i) / 32
            return [source - from, timeAt(ramp, source) - timeAt(ramp, from)]
          })
        : undefined
      return {
        ...mixed,
        ...moves(source, seconds),
        ...boxes(source, seconds),
        ...chromaOf(source),
        ...mattedBy(source),
        ...shapedBy(source),
        ...(curve ? { ramp: curve } : {}),
        media: mediaId,
        from: media[mediaId].info.image ? 0 : from,
        speed,
        box,
        ...tint(color),
        ...table(color, filter),
        ...(grade ? { grade: [...grade.matrix, grade.contrast, ...grade.lift] } : {}),
        ...(fixed?.length ? { effects: fixed } : {}),
        ...animated(effects, fxAt, seconds),
        ...(lead ? { lead } : {}),
      }
    }
    // Un texto repetido se dibuja una sola vez. Si en este tramo se mueve, va cuadro a cuadro.
    const shot: TitleShot = movesBetween(title, titleAt, titleAt + segment.duration, titleLength)
      ? { title, motion: { start: titleAt, seconds: segment.duration, length: titleLength } }
      : { title: isKeyed(title) ? frozenAt(title, titleAt + (title.fxShift ?? 0)) : title }
    const key = JSON.stringify(shot)
    titles.set(key, shot)
    const number = (wanted: string) => String([...titles.keys()].indexOf(wanted))
    // El cristal lleva además su silueta, para desenfocar lo de debajo.
    const frost =
      title.graphic && usesGlass(title)
        ? frostOf(title.graphic)
        : seeThrough(title.material)
          ? Math.round((filled(title.material!).frost ?? 0) * 1000)
          : Math.round(backdropOf(title) * 1000)
    const stencil: TitleShot = { ...shot, mask: true }
    if (frost > 0) titles.set(JSON.stringify(stencil), stencil)
    return {
      ...mixed,
      ...moves(source, seconds),
      ...boxes(source, seconds),
      ...shapedBy(source),
      ...(frost > 0 ? { glass: number(JSON.stringify(stencil)), frost: frost / 1000 } : {}),
      ...(fixed?.length ? { effects: fixed } : {}),
      ...animated(effects, fxAt, seconds),
      media: '',
      title: number(key),
      from: 0,
      box,
    }
  }
  const { mix } = segment
  if (mix)
    return {
      ...blank,
      layers: segment.layers.map((l) => layer(l)),
      mix: {
        id: mix.id,
        duration: mix.duration,
        offset: mix.offset,
        a: mix.a && layer(mix.a, mix.duration),
        b: mix.b && layer(mix.b, mix.duration),
        ...(isOwn(mix.id)
          ? Object.fromEntries(
              (['a', 'b'] as const).map((side) => [
                side === 'a' ? 'moveA' : 'moveB',
                track(Math.ceil(mix.duration * fps) + 1, (n) => sidesAt(mix.id, n / (mix.duration * fps))[side]),
              ]),
            )
          : {}),
      },
    }
  const [only] = segment.layers
  if (!only) return blank
  if (segment.layers.length === 1 && only.plain && !only.title)
    return { media: only.mediaId, from: only.from, to: only.to, volume: 0, speed: only.speed }
  return { ...blank, layers: segment.layers.map((l) => layer(l)) }
}

/** Resuelve el timeline para exportarlo; avisa y devuelve null si no se puede. */
async function prepareExport(settings: ExportSettings): Promise<ExportJob | null> {
  let state = get()
  if (!state.clips.length) return null
  if (!hosted) {
    notify('Exportar necesita la aplicación de escritorio.')
    return null
  }
  const lost = everyClip([...state.clips, ...state.items]).find((c) => state.media[c.mediaId]?.info.missing)
  if (lost) {
    notify(`Falta ${state.media[lost.mediaId].info.name}. Localízalo o quita sus clips antes de exportar.`)
    return null
  }
  const analysing = everyClip([...state.clips, ...state.items]).some((c) => {
    const media = state.media[c.mediaId]
    return media?.info.hasAudio && !media.peaks
  })
  if (analysing && state.items.some((i) => i.duck)) {
    notify('Aún se está analizando el audio para bajar la música. Espera unos segundos.')
    return null
  }
  const begins = settings.range ? (state.markIn ?? 0) : 0
  const ends = settings.range ? (state.markOut ?? duration(state.clips)) : duration(state.clips)
  const chapters =
    settings.chapters !== false && CHAPTER_FORMATS.includes(settings.mode === 'full' ? settings.format : 'mp4')
      ? chaptersFor(state.markers, begins, ends)
      : []
  // La música que baja se calcula con el timeline entero; después se recorta el tramo.
  let sound = currentSound()
  let segments = currentComposition().segments
  // Con un tramo marcado, la composición es la del tramo (la usan los cuadros sacados del visor).
  let composition = currentComposition()
  // La imagen sale sin lo oculto; el sonido, entero.
  const hidden = anyHidden(state.tracks)
  const full = state
  const visible = shown(state.clips, state.items, state.tracks)
  state = { ...state, ...flatten(visible.clips, visible.items, state.tracks, projectCanvas(state)) }
  if (hidden && ![...state.clips, ...state.items.filter((i) => i.lane > 0 && !i.hidden)].some((c) => state.media[c.mediaId] && !state.media[c.mediaId].info.audioOnly)) {
    notify('No queda ningún video ni foto a la vista. Pulsa el ojo de alguna pista antes de exportar.')
    return null
  }
  if (settings.range && (state.markIn !== null || state.markOut !== null)) {
    const part = cropRange(state.clips, state.items, state.markIn ?? 0, state.markOut ?? duration(state.clips))
    const heard = cropRange(full.clips, full.items, state.markIn ?? 0, state.markOut ?? duration(full.clips))
    if (!part.clips.length) {
      notify('El tramo marcado está vacío.')
      return null
    }
    state = { ...state, ...part }
    sound = currentSound(heard.clips, heard.items)
    const canvas = projectCanvas()
    composition = compose(part.clips, part.items, canvas, sizeOf(state.media, canvas))
    segments = composition.segments
  }
  if (settings.mode !== 'full') {
    const problem = exportProblem(state)
    if (problem) {
      notify(problem)
      return null
    }
  }
  const gif = settings.mode === 'full' && settings.format === 'gif'
  const own = settings.mode === 'full' ? settings.fps : 0
  // Con gráficos animados, lo normal es 60: así se mueven fluidos.
  const smooth = settings.mode === 'full' && !gif && state.items.some((i) => i.title?.graphic)
  // Manda lo elegido al exportar; después, lo del proyecto.
  const wanted = gif ? 0 : state.fps
  const fps = own || wanted || (smooth ? 60 : Math.min(gif ? 15 : 60, firstPicture(state)?.fps || 30))
  const connected = state.items.length > 0
  const composing = needsComposing(segments, state.media)
  const mixing = connected || composing || hidden || sound.main.some((p) => p.envelope || p.speed)
  if (mixing && settings.mode === 'instant') {
    notify('El modo Instantáneo no admite pistas conectadas ni fundidos. Usa "Sin recodificar".')
    return null
  }
  // El cuadro del proyecto manda al recodificar; con tamaño "original" se exporta a su medida.
  const shaped = settings.mode === 'full' && (composing || state.format !== 'auto' || state.resolution > 0)
  const canvas = shaped ? projectCanvas() : undefined
  const sized = canvas && !settings.width ? { ...settings, ...canvas } : settings
  const output = settings.mode === 'full' && !own && (wanted || smooth) ? { ...sized, fps: wanted || 60 } : sized
  const titles = new Map<string, TitleShot>()
  const luts: string[] = []
  // Con pistas conectadas viaja la imagen ya resuelta y, aparte, lo que se mezcla.
  const picture =
    mixing || shaped
      ? segments.map((s) => toExport(s, state.media, titles, luts, fps))
      : state.clips.map((c, i) => exportPiece({ mediaId: c.mediaId, from: c.from, to: c.to, volume: sound.main[i].volume }))
  const mix = mixing || shaped ? { main: sound.main.map(exportPiece), extra: sound.extra.map(exportPiece) } : undefined
  // Los textos se dibujan al tamaño al que se montará la imagen.
  const size = canvas ?? projectCanvas()
  const scale = settings.width && canvas ? Math.max(settings.width, settings.height) / Math.max(size.width, size.height) : 1
  const drawn = { width: Math.round(size.width * scale), height: Math.round(size.height * scale) }
  return { picture, settings: output, mix, canvas, titles: [...titles.values()], drawn, fps, chapters, luts, composed: composable(state, settings, size, luts.length, composition) }
}

/**
 * Cada cuadro se puede componer aquí, de una vez, con el mismo código del visor, en lugar de montarlo el
 * motor capa a capa y animar cada una píxel a píxel (unos 4 cuadros por segundo y por capa): tarda de 10 a 30
 * veces menos. Vale sin videos (fotos, textos, gráficos, capas y huecos) y, con videos, cuando hay varias
 * capas de gráficos encima (las que hacen lento al motor): entonces se va cuadro a cuadro por los videos.
 */
const MANY_GRAPHICS = 3

function composable(state: State, settings: ExportSettings, canvas: Size, luts = 0, composition = currentComposition()): ExportJob['composed'] {
  if (settings.mode !== 'full' || /^(mp3|m4a|wav|flac|opus)$/.test(settings.format) || settings.format === 'gif') return undefined
  const used = [...state.clips, ...state.items.filter((i) => i.lane > 0 && !i.hidden)]
  const stills = (c: Clip) => isGap(c) || c.title || c.mediaId === ADJUSTMENT || Boolean(state.media[c.mediaId]?.info.image)
  const moving = (c: Clip) => !stills(c) && Boolean(state.media[c.mediaId]) && !state.media[c.mediaId].info.audioOnly
  const video = used.some(moving)
  // Sin nada que se componga (una foto sola) no hay ganancia.
  if (!used.every((c) => stills(c) || moving(c)) || !used.some((c) => c.title)) return undefined
  // Con videos solo compensa si hay varias capas de gráficos; y las tablas de color (.cube) las hace el motor.
  if (video && (luts > 0 || state.items.filter((i) => i.title && !i.hidden).length < MANY_GRAPHICS)) return undefined
  const width = settings.width || canvas.width
  const height = settings.height || canvas.height
  // Con otra forma habría que encajar o recortar: eso lo hace el motor.
  if (Math.abs(width / height - canvas.width / canvas.height) > 0.01) return undefined
  const { tracks, windows, partners } = composition
  const seconds = duration(state.clips)
  const scene = { picture: pictureTrack(state.clips, state.items), tracks, windows, partners, sound: [], canvas, duration: seconds }
  return { scene, width: width - (width % 2), height: height - (height % 2), seconds, ...(video ? { video: true } : {}) }
}

/** `prepared`: segundos que pasó la interfaz dibujando antes de entregar al motor. */
const exported = (result: ExportSummary, prepared: number) => {
  // El tiempo de verdad: lo de aquí más lo del motor (sin contar lo que se tarde en elegir dónde guardar).
  const total = prepared + result.seconds
  const took = total < 60 ? `${total.toFixed(1)} s` : `${Math.floor(Math.round(total) / 60)} min ${Math.round(total) % 60} s`
  notify(`«${result.name}» exportado en ${took} · ${plainDetail(result.detail)}`, {
    kind: 'success',
    action: { label: 'Ver en carpeta', run: () => platform.reveal(result.path) },
  })
}

const dataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })

/** Qué parte de la barra de avance se llevan los cuadros; el resto es del motor. */
const COMPOSING = 0.7
let progressFrom = 0
let cancelled = false

/** Detiene la exportación, esté componiendo cuadros o codificando. */
export function cancelExport(): void {
  cancelled = true
  platform.cancelExport()
}

/** Compone todos los cuadros como los pinta el visor y los entrega uno a uno. */
async function composeFrames(composed: NonNullable<ExportJob['composed']>, fps: number): Promise<{ frames: string[]; order: number[]; fps: number } | null> {
  const { width, height, seconds } = composed
  await fontsReady
  await Promise.all([loadFontsIn(composed.scene), loadMapsIn(composed.scene), loadPromoIn(composed.scene), loadSamples()])
  const maker = new Player((id) => get().media[id]?.asset, true)
  maker.setTimeline(composed.scene as Parameters<Player['setTimeline']>[0])
  const canvas = new OffscreenCanvas(width, height)
  maker.attachOffline(canvas)
  const frames: string[] = []
  const order: number[] = []
  const count = Math.max(1, Math.round(seconds * fps))
  let last = ''
  // Mientras un cuadro se comprime y se guarda ya se pinta el siguiente: la foto del lienzo
  // se toma al pedirla. Unos pocos a la vez, para no llenar la memoria.
  const pending = new Set<Promise<void>>()
  /** Guarda el cuadro n si cambió respecto al anterior; si no, repite el de antes. */
  const take = async (n: number, signature: string) => {
    if (signature !== last || !frames.length) {
      const slot = frames.push('') - 1
      const saving: Promise<void> = canvas
        .convertToBlob({ type: 'image/jpeg', quality: 0.97 })
        .then(dataUrl)
        .then((jpeg) => platform.picture(jpeg, width, height))
        .then((id) => {
          frames[slot] = id
        })
        .finally(() => pending.delete(saving))
      pending.add(saving)
      if (pending.size >= 4) await Promise.race(pending)
      last = signature
    }
    order.push(frames.length - 1)
    if (n % 5 === 0) set((s) => (s.progress === null ? s : { progress: (COMPOSING * n) / count }))
  }
  try {
    if (composed.video) {
      // Con videos: cuadro a cuadro por la línea de tiempo, esperando a que cada video entregue el suyo.
      if (!(await maker.capture(fps, count, take, () => cancelled))) return null
    } else {
      for (let n = 0; n < count; n++) {
        if (cancelled) return null
        await take(n, maker.renderAt(n / fps))
      }
    }
    await Promise.all(pending)
  } finally {
    maker.dispose()
  }
  return { frames, order, fps }
}

/**
 * La imagen negra que el motor necesita cuando el timeline no trae ningún archivo (solo el fondo por
 * defecto, que no es un archivo): de ella saca la medida del cuadro. La hace la aplicación sola y
 * solo para exportar; nunca se guarda en el proyecto.
 */
async function blackMedia(ratio: '16:9' | '9:16' | '4:5'): Promise<string | null> {
  const [width, height] = ratio === '16:9' ? [1920, 1080] : ratio === '4:5' ? [1080, 1350] : [1080, 1920]
  const canvas = new OffscreenCanvas(width, height)
  const g = canvas.getContext('2d')!
  g.fillStyle = '#000'
  g.fillRect(0, 0, width, height)
  const png = new Uint8Array(await (await canvas.convertToBlob({ type: 'image/png' })).arrayBuffer())
  return generated(`Base ${ratio.replace(':', 'x')}`, '.png', () => png)
}

/** ¿La imagen del montaje nombra algún archivo (un video, una foto)? */
const usesFile = (c: ExportClip): boolean =>
  Boolean(c.media) || Boolean(c.layers?.some((l) => l.media)) || Boolean(c.mix?.a?.media) || Boolean(c.mix?.b?.media)

const BLANK_PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='

async function runJob(job: ExportJob): Promise<ExportSummary | null> {
  player.pause()
  set({ progress: 0, progressSince: Date.now(), notice: null })
  let started = performance.now()
  const elapsed = () => (performance.now() - started) / 1000
  try {
    // Lo primero, dónde guardar: preparar los cuadros puede tardar.
    const first = job.picture.map((c) => c.media || c.layers?.find((l) => l.media)?.media).find(Boolean)
    if (!(await platform.pickOutput(job.settings, first ?? ''))) return null
    // El rato de elegir no cuenta, ni para el aviso ni para lo que falta.
    started = performance.now()
    set({ progressSince: Date.now() })
    // Uno detrás de otro: los animados son muchos cuadros.
    const images: Parameters<typeof platform.export>[4] = []
    // Para sacar solo el audio no se dibuja nada: vale un punto transparente en su sitio.
    const silentPicture = job.settings.mode === 'full' && /^(mp3|m4a|wav|flac|opus)$/.test(job.settings.format)
    await platform.clearFrames()
    cancelled = false
    progressFrom = 0
    // Con videos, si el visor no puede sacar los cuadros se sigue con el motor (más lento, pero sale).
    let sequence: Awaited<ReturnType<typeof composeFrames>> = null
    let fallback = false
    if (job.composed) {
      try {
        sequence = await composeFrames(job.composed, job.fps)
      } catch (e) {
        if (!job.composed.video) throw e
        fallback = true
        notify(`No se pudieron sacar los cuadros del visor (${(e as Error).message}). Se exporta con el motor, que tarda más.`)
        await platform.clearFrames()
      }
    }
    if (job.composed && !fallback) {
      if (!sequence) return null
      progressFrom = COMPOSING
      const prepared = elapsed()
      const whole = { media: '', from: 0, to: job.composed.seconds, volume: 0 }
      const result = await platform.export(
        [{ ...whole, layers: [{ media: '', title: '0', from: 0, box: [0, 0, 0, 0, 1, 1, 0.5, 0.5, 0] }] }],
        job.settings,
        job.mix,
        { width: job.composed.width, height: job.composed.height },
        [sequence],
        job.chapters,
        [],
      )
      if (result) exported(result, prepared)
      return result
    }
    // Una letra que aún no ha llegado saldría con otra en el video.
    if (!silentPicture) await Promise.all([loadFontsIn(job.titles), loadMapsIn(job.titles), loadPromoIn(job.titles), loadSamples()])
    for (const { title, motion, mask } of job.titles)
      images.push(
        silentPicture
          ? BLANK_PNG
          : motion
            ? await titleFrames(title, job.drawn, motion.start, motion.seconds, motion.length, job.fps, platform.frame, mask ? drawFrost : drawTitle)
            : await titlePng(title, job.drawn, mask ? drawFrost : drawTitle),
      )
    // Solo con el fondo por defecto no hay ningún archivo de dónde sacar la medida: se le pone debajo un negro.
    let picture = job.picture
    let made: string | null = null
    if (!picture.some(usesFile)) {
      const format = get().format
      const known = new Set(get().order)
      made = await blackMedia(format === '9:16' || format === '4:5' ? format : '16:9')
      if (!made) throw new Error('No se pudo preparar el fondo negro para exportar.')
      // No se queda en la biblioteca: es solo para esta exportación.
      if (!known.has(made)) set((s) => ({ order: s.order.filter((m) => m !== made) }))
      const under: ExportLayer = { media: made, from: 0, box: [0, 0, 0, 0, 1, 1, 0.5, 0.5, 0] }
      picture = picture.map((c) => ({ ...c, layers: [under, ...(c.layers ?? [])] }))
    }
    const prepared = elapsed()
    const result = await platform.export(picture, job.settings, job.mix, job.canvas, images, job.chapters, job.luts)
    if (result) exported(result, prepared)
    return result
  } catch (e) {
    notify((e as Error).message, { kind: 'error' })
    return null
  } finally {
    set({ progress: null })
  }
}

/** Prepara la exportación del proyecto entero sin salir del compuesto que se esté editando. */
async function prepareWhole(settings: ExportSettings): Promise<ExportJob | null> {
  const here = get()
  if (!here.nest.length) return prepareExport(settings)
  const time = player.time
  const { nest, clips, items, markers, tracks, selection, past, future, markIn, markOut } = here
  leaveAllCompounds()
  try {
    return await prepareExport(settings)
  } finally {
    // Lo preparado es una copia: se vuelve a donde se estaba, como si no se hubiera salido.
    set({ nest, clips, items, markers, tracks, selection, past, future, markIn, markOut })
    player.seek(time)
  }
}

export async function exportVideo(settings: ExportSettings): Promise<ExportSummary | null> {
  if (get().progress !== null) return null
  set({ settings, dialog: null })
  const job = await prepareWhole(settings)
  return job ? runJob(job) : null
}

/** Guarda el trabajo tal como está ahora, para exportar varios seguidos. */
export async function queueExport(settings: ExportSettings): Promise<void> {
  set({ settings, dialog: null })
  const job = await prepareWhole(settings)
  if (!job) return
  const name = `${settings.name}.${settings.mode === 'full' ? settings.format : 'mp4'}`
  const { media } = get()
  const saved = withPaths({ ...job, composed: undefined }, (id) => media[id].info.path)
  set((s) => ({ queue: [...s.queue, { id: nextId(), name, job: saved }] }))
  notify(`${name} añadido a la cola (${get().queue.length}).`)
}

useStore.subscribe((state, previous) => {
  if (state.queue === previous.queue) return
  if (!state.queue.length) return localStorage.removeItem('queue')
  try {
    localStorage.setItem('queue', JSON.stringify(state.queue.map(({ name, job }) => ({ name, job }))))
  } catch {
    // Sin sitio para guardarla, la cola sigue valiendo mientras la aplicación esté abierta.
  }
})

export const unqueue = (id: number) => set((s) => ({ queue: s.queue.filter((q) => q.id !== id) }))

export async function runQueue(): Promise<void> {
  if (get().progress !== null) return
  set({ dialog: null })
  let done = 0
  while (get().queue.length) {
    const [next] = get().queue
    // Si se cancela o falla, lo que queda sigue en la cola.
    if (!(await runJob(next.job))) return
    unqueue(next.id)
    done++
  }
  if (done > 1) notify(`Cola terminada: ${done} archivos exportados.`, { kind: 'success' })
}
