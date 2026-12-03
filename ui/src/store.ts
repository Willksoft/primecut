import { byName } from './model/photos'
import { room } from './model/room'
import { base, isBlank, tail, withBase } from './model/background'
import { loadFontsIn } from './media/webfonts'
import { onArrival } from './media/stored'
import { prepare } from './media/pictures'
import { detectBeats, detectPeaks } from './model/beats'
import { matchColor, tonesOf } from './model/match'
import { frameAt } from './media/thumbnails'
import { keepTemplates, templatePictures, useMyTemplates } from './myTemplates'
import { usePrefs } from './preferences'
import { closed, everyClip, flatten, hasMain, opened, putCompound } from './model/compound'
import { create } from 'zustand'
import { demux } from './media/demux'
import { firstAfter, Player, type Asset } from './media/player'
import { BlockCache, urlSource, type ByteSource } from './media/source'
import { viewCamera } from './model/viewcam'
import { useViewCamera } from './viewCamera'
import { atResolution, canvasSize, compose, type Composition, type Ratio, type Size } from './model/compose'
import { AUDIO_LANES, connect, follow, freeLane, VIDEO_LANES, pictureTrack, soundTracks, type Item, type Tracks, flush } from './model/connected'
import { shown } from './model/shown'
import { avoiding, respectLocks } from './model/locks'
import { chooseAngle } from './model/multicam'
import { align } from './model/sync'
import { replaced } from './model/trim'
import { isBase, isGap, tidy } from './model/gaps'
import { PRESETS, type ExportSettings } from './model/export'
import { restore, type Marker, type ProjectFile } from './model/project'
import { clipAt, duration, length, newClip, nextId, offsetOf, place, sourceAt, speedOf, type Clip, type Snap } from './model/timeline'
import { parseQueue, type Queued } from './model/queue'
import { cropRange } from './model/range'
import { ADJUSTMENT } from './model/fx'
import { styled, TITLE } from './model/title'
import { fromPreset, withAnimator } from './model/animators'
import { shaped } from './model/shapes'
import { pictures } from './media/graphics'
import { forgetTitles } from './media/titles'
import { forgetThumbnails } from './media/titleThumbnails'
import { SOUNDS, wav } from './model/sfx'
import { LIBRARY, MUSIC, REAL, type MotionPlan } from './model/motionplans'
import { tieSounds } from './model/elementsounds'
import { timelineView, watchTimeline } from './timelineView'
import { hosted, platform, type MediaDto, type ProjectSummary } from './platform'
import { progressFrom, watchQueue } from './exporting'
import { adopt, currentProject, dropDiscarded, leaveProject, saveNow, scheduleAutosave } from './projectFiles'
import { addGraphic, blackBase, ensureCanvas, generated, makeRoom } from './additions'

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

export interface Snapshot {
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

export interface State {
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

export const emptyTimeline = {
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

export const { getState: get, setState: set } = useStore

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
export function firstPicture(state: State): MediaDto | undefined {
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
export function sizeOf(media: Record<string, Media>, canvas: Size): (id: string) => Size {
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

export const snapshot = (): Snapshot => ({ clips: get().clips, items: get().items, markers: get().markers, selection: get().selection })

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
export function changeClips(ids: ReadonlySet<number>, change: (clip: Clip) => Clip): boolean {
  const { clips, items } = get()
  const apply = <T extends Clip>(list: T[]) =>
    list.some((c) => ids.has(c.id)) ? list.map((c) => (ids.has(c.id) ? (change(c) as T) : c)) : list
  return commit(apply(clips), { items: apply(items), time: player.time })
}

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
export let loading: Promise<void> = Promise.resolve()
export const proxyRequested = new Set<string>()
export const appended = new Set<string>()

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

export function register(info: MediaDto): void {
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

/** Lo que se sacó de aquí vive en exporting.ts; se vuelve a exportar para que quien lo pedía siga importándolo de store.ts. */
export * from './exporting'

/** Lo que se sacó de aquí vive en projectFiles.ts; se vuelve a exportar para que quien lo pedía siga importándolo de store.ts. */
export * from './projectFiles'

/** Lo que se sacó de aquí vive en clipTools.ts; se vuelve a exportar para que quien lo pedía siga importándolo de store.ts. */
export * from './clipTools'

/** Lo que se sacó de aquí vive en additions.ts; se vuelve a exportar para que quien lo pedía siga importándolo de store.ts. */
export * from './additions'

/** Los subtítulos viven en subtitles.ts; se vuelven a exportar aquí para que quien los pidió siga importándolos del almacén. */
export * from './subtitles'

// La cola de exportación se guarda sola: se arranca aquí, con el almacén ya creado.
watchQueue()
watchTimeline()
