import { room } from './model/room'
import { base, MUSIC_SECONDS, nothingToSee, tail, withBase } from './model/background'
import { loadFontsIn } from './media/webfonts'
import { alPrimerCuadroHtml } from './media/htmllayer'
import { onArrival } from './media/stored'
import { prepare } from './media/pictures'
import { usePrefs } from './preferences'
import { everyClip, flatten } from './model/compound'
import { create } from 'zustand'
import { firstAfter, Player, type Asset } from './media/player'
import { viewCamera } from './model/viewcam'
import { useViewCamera } from './viewCamera'
import { atResolution, canvasSize, compose, type Composition, type Ratio, type Size } from './model/compose'
import { AUDIO_LANES, connect, follow, freeLane, isPlainTrack, tidyPan, tidyTone, speakerOf, VIDEO_LANES, pictureTrack, soundTracks, type Item, type Speaker, type Track, type Tracks, flush } from './model/connected'
import { tagId } from './model/tags'
import { shown } from './model/shown'
import { avoiding, respectLocks } from './model/locks'
import { chooseAngle } from './model/multicam'
import { align } from './model/sync'
import { planSync, SYNC_SURE_SCORE } from './model/syncclips'
import { replaced } from './model/trim'
import { isBase, tidy } from './model/gaps'
import { PRESETS, type ExportSettings } from './model/export'
import { type Marker } from './model/project'
import { clipAt, duration, length, newClip, nextId, offsetOf, place, sourceAt, speedOf, type Clip, type Snap } from './model/timeline'
import { parseQueue, type Queued } from './model/queue'
import { cropRange } from './model/range'
import { ADJUSTMENT } from './model/fx'
import { TITLE } from './model/title'
import { TEMAS, type InterfazTema } from './model/interfaz'
import { pictures } from './media/graphics'
import { forgetTitles } from './media/titles'
import { forgetThumbnails } from './media/titleThumbnails'
import { tieSounds } from './model/elementsounds'
import { watchTimeline } from './timelineView'
import { hosted, platform, type MediaDto, type ProjectSummary } from './platform'
import { watchQueue } from './exporting'
import { saveNow, scheduleAutosave } from './projectFiles'
import { vigilante } from './vigilante'
import { ensureCanvas, makeRoom } from './additions'
import { wholeTimeline } from './compounds'
import { cachedAsset, cachedLayers } from './prerender'
import type { Level, Sequence, Snapshot } from './storeTypes'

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
  /** «busy»: algo que está pasando (abrir un proyecto); no se va solo, lo quita quien lo puso al acabar. */
  kind: 'info' | 'success' | 'error' | 'busy'
  text: string
  /** Dos avisos con la misma clave se sustituyen. */
  key?: string
  action?: { label: string; run: () => void }
  /** Las noticias grandes (un video exportado, o que no salió) las da el personaje en la isla, con este gesto. */
  gesto?: 'celebra' | 'triste'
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

/** Lo que se ve en el módulo «Texto»: todo junto o una de sus partes. */
export type TextTab = 'all' | 'styles' | 'animations' | 'moves'

export interface State {
  media: Record<string, Media>
  order: string[]
  /** Pista principal. */
  clips: Clip[]
  /** Pistas conectadas: video encima, música y efectos. */
  items: Item[]
  /** Pistas silenciadas o bloqueadas; la 0 es la principal. */
  tracks: Tracks
  /** Forma del cuadro del proyecto. */
  format: Ratio
  /** Tema de los componentes de interfaz. */
  tema: InterfazTema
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
  /** Grupo en el que se entró con doble clic: sus capas se eligen de una en una. */
  openGroup: number | null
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
  /** Último aviso (también sale en la isla). */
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
  dialog: 'export' | 'silence' | 'newProject' | 'renameProject' | 'rename' | 'subtitles' | 'marker' | 'source' | 'motion' | 'wordcut' | 'takes' | 'speak' | 'photos' | 'fonts' | 'mascota' | 'clips' | 'ritmo' | null
  /** La pieza cuyas fotos se están eligiendo. */
  photoItem: number | null
  screen: 'home' | 'editor'
  /** Qué enseña el panel de la izquierda. */
  section: 'media' | 'audio' | 'text' | 'captions' | 'transitions' | 'effects' | 'shapes' | 'materials' | 'animations' | 'plugins' | 'cameras' | 'graphics' | 'filters' | 'templates' | 'code'
  /** Pestaña abierta del módulo «Texto»: así se puede llegar directo a las animaciones. */
  textTab: TextTab
  /** Pestaña elegida en el panel derecho. */
  inspectorTab: 'text' | 'style' | 'video' | 'cutout' | 'motion' | 'speed' | 'color' | 'audio' | 'more' | 'info'
  /** Los efectos fijos se ponen en movimiento. */
  liveFx: boolean
  /** El clip cuyas esquinas se están arrastrando en el visor. */
  cornerEdit: number | null
  /** El clip cuyos puntos de marioneta se están poniendo en el visor. */
  puppetEdit: number | null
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
  /** Lo que se está renombrando con el diálogo: un elemento o una pista. */
  naming: { kind: 'clip'; id: number } | { kind: 'sequence'; id: number } | { kind: 'track'; lane: number } | null
  /** Fotogramas por segundo y lado corto del cuadro del proyecto; 0 = automáticos. */
  fps: number
  resolution: number
  /** Desenfoque de movimiento de todo el proyecto: 1 = como ahora (0 a 2). */
  blur: number
  /** Volumen de todo el proyecto (mezclador, fila «Maestro»): 1 = sin tocar, hasta 2. Con más de 1 un limitador frena los picos. */
  master: number
  /** Hay cambios sin guardar (solo cuando se pregunta antes de guardar). */
  unsaved: boolean
  /** Compuestos en los que se ha entrado, de fuera adentro: cada uno guarda cómo estaba lo de fuera. */
  nest: Level[]
  /** Dentro de un compuesto, el visor enseña cómo queda en el video (con lo de fuera). */
  nestContext: boolean
  /** Las líneas de tiempo del proyecto, en orden (vacío: solo hay una), y cuál se está editando (ver sequences.ts). */
  sequences: Sequence[]
  sequence: number
  /** Cambia cada vez que se prerenderiza un tramo o se borra lo prerenderizado (ver prerender.ts). */
  prerendered: number
}

export const emptyTimeline = {
  nest: [],
  nestContext: false,
  sequences: [],
  sequence: 0,
  prerendered: 0,
  // Todo proyecto trae su fondo por defecto: la pista principal nunca está vacía.
  clips: [base()],
  items: [],
  tracks: {},
  format: 'auto',
  tema: TEMAS[0],
  fps: 0,
  resolution: 0,
  blur: 1,
  master: 1,
  markers: [],
  selection: [],
  openGroup: null,
  naming: null,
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
  // Sacar cuadros u obedecer a un agente no enseña la portada: así no se cargan sus catálogos.
  screen: /[?&](selftest|cuadros|tarea)/.test(location.search) || !hosted ? 'editor' : 'home',
  section: 'media',
  textTab: 'all',
  scope: false,
  inspectorTab: 'video',
  liveFx: true,
  cornerEdit: null,
  puppetEdit: null,
  maskEdit: null,
  penEdit: null,
  penPoint: 0,
  trackBox: null,
  projects: [],
  projectId: null,
  project: null,
  renaming: null,
  naming: null,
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
  if (now.proxies !== before.proxies) platform.proxyMode(now.proxies)
})

export const player = new Player((id) => cachedAsset(id) ?? get().media[id]?.asset)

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
  const key = [state.clips, state.items, media, format, tracks, state.nestContext, looking.view, looking.orbit, state.blur]
  if (viewedAs && viewedAs.key.every((k, i) => k === key[i])) return viewedAs.value
  const view = viewed()
  const seen = shown(view.clips, view.items, view.tracks)
  const { clips, items } = flatten(seen.clips, seen.items, view.tracks, canvas)
  const value = compose(clips, items, canvas, sizeOf(media, canvas), camera, state.blur)
  viewedAs = { key, value }
  return value
}

/** Las capas visibles según el formato y el encuadre. Se recuerda. */
export function currentComposition(): Composition {
  const state = get()
  const { media, format, tracks } = state
  const key = [state.clips, state.items, media, format, tracks, state.nestContext, state.blur]
  if (composed && composed.key.every((k, i) => k === key[i])) return composed.value
  const canvas = projectCanvas(state)
  const view = viewed()
  const seen = shown(view.clips, view.items, view.tracks)
  const { clips, items } = flatten(seen.clips, seen.items, view.tracks, canvas)
  const value = compose(clips, items, canvas, sizeOf(media, canvas), null, state.blur)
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

export function updatePlayer(): void {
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
    cached: cachedLayers(),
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
    state.fps !== previous.fps ||
    state.blur !== previous.blur ||
    state.master !== previous.master
  if (state.master !== previous.master) player.masterVolume = state.master
  if (edited || state.nestContext !== previous.nestContext || state.prerendered !== previous.prerendered) updatePlayer()
  const kept = state.order !== previous.order || state.markers !== previous.markers || state.media !== previous.media || state.tema !== previous.tema || state.sequences !== previous.sequences
  // En un proyecto compartido, si edita otra persona el cambio se deshace y no se guarda.
  if (edited && vigilante.frena(state, previous)) return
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

export const snapshot = (): Snapshot => ({ clips: get().clips, items: get().items, tracks: get().tracks, markers: get().markers, selection: get().selection })

const blocked = () => notify('Esa pista está bloqueada. Quita el candado para editarla.', { key: 'locked' })

/** Cambia el nombre o el color de una pista, con un solo paso de deshacer. */
function editTrack(lane: number, change: (track: Track) => Track): void {
  const { tracks } = get()
  const current = tracks[lane] ?? {}
  const track = change({ ...current })
  const same = track.name === current.name && track.color === current.color
  if (same) return
  const next = { ...tracks, [lane]: track }
  if (isPlainTrack(track)) delete next[lane]
  const before = snapshot()
  set((s) => ({ tracks: next, past: [...s.past, before], future: [] }))
}

/** Volumen de todo el proyecto, de 0 a 2. Es un ajuste del proyecto: no entra en deshacer. */
export function setMaster(volume: number): void {
  const value = Math.round(Math.max(0, Math.min(2, Number.isFinite(volume) ? volume : 1)) * 100) / 100
  if (value !== get().master) set({ master: value })
}

/** Quita volumen, balance, graves, agudos y solo de todas las pistas y vuelve el maestro a 1. */
export function resetMixer(): void {
  const { tracks } = get()
  const next: Tracks = {}
  for (const [lane, track] of Object.entries(tracks)) {
    const { volume: _v, pan: _p, bass: _b, treble: _t, solo: _s, speaker: _k, ...rest } = track
    if (!isPlainTrack(rest)) next[Number(lane)] = rest
  }
  set({ tracks: next, master: 1 })
}

/**
 * Volumen (de 0 a 2), balance (de -1 a 1), graves y agudos (de -12 a 12 dB) de toda una pista, desde el mezclador. Como silenciar, no deja pasos
 * de deshacer: un deslizador arrastrado cambiaría el valor cien veces.
 */
export function mixTrack(lane: number, mix: { volume?: number; pan?: number; bass?: number; treble?: number; speaker?: Speaker | 'front' }): void {
  const { tracks } = get()
  const track = { ...tracks[lane] }
  if (mix.speaker !== undefined) {
    track.speaker = speakerOf(mix.speaker)
    if (!track.speaker) delete track.speaker
  }
  if (mix.volume !== undefined) {
    const volume = Math.round(Math.max(0, Math.min(2, mix.volume)) * 100) / 100
    if (volume === 1) delete track.volume
    else track.volume = volume
  }
  if (mix.pan !== undefined) {
    const pan = tidyPan(mix.pan)
    if (pan) track.pan = pan
    else delete track.pan
  }
  for (const key of ['bass', 'treble'] as const) {
    if (mix[key] === undefined) continue
    const tone = tidyTone(mix[key])
    if (tone) track[key] = tone
    else delete track[key]
  }
  const next = { ...tracks, [lane]: track }
  if (isPlainTrack(track)) delete next[lane]
  set({ tracks: next })
}

/** Nombre propio de la pista; vacío, el de siempre («Principal», «Pista 1»…). */
export function renameTrack(lane: number, name: string): void {
  editTrack(lane, (track) => {
    const clean = name.trim().slice(0, 60)
    if (clean) track.name = clean
    else delete track.name
    return track
  })
}

/** Color de la pista; sin color, el de siempre. */
export function setTrackColor(lane: number, color: string | undefined): void {
  editTrack(lane, (track) => {
    const clean = tagId(color)
    if (clean) track.color = clean
    else delete track.color
    return track
  })
}

/** Estado de una pista entera. Al bloquearla se deja de elegir lo que tiene. */
export function toggleTrack(lane: number, what: 'muted' | 'locked' | 'hidden' | 'solo'): void {
  const { tracks, clips, items, selection } = get()
  const track = { ...tracks[lane], [what]: !tracks[lane]?.[what] }
  const next = { ...tracks, [lane]: track }
  if (isPlainTrack(track)) delete next[lane]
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
  const last = get().past.at(-1)
  if (!last) return
  const { only, ...previous } = last
  const current = { ...snapshot(), ...(only ? { only } : {}) }
  set((s) => ({ ...previous, past: s.past.slice(0, -1), future: [...s.future, current] }))
}

export function redo(): void {
  const last = get().future.at(-1)
  if (!last) return
  const { only, ...next } = last
  const current = { ...snapshot(), ...(only ? { only } : {}) }
  set((s) => ({ ...next, future: s.future.slice(0, -1), past: [...s.past, current] }))
}

// ---------- Importación ----------

let toastId = 0

export function notify(
  text: string | null,
  options: Partial<Pick<Toast, 'kind' | 'key' | 'action' | 'gesto'>> = {},
): void {
  set({ notice: text })
  if (!text) return
  const toast: Toast = { id: ++toastId, kind: options.kind ?? 'info', text, key: options.key, action: options.action, gesto: options.gesto }
  set((s) => ({
    toasts: latest([...s.toasts.filter((t) => t.text !== text && (!toast.key || t.key !== toast.key)), toast]),
  }))
}

/** Los cuatro últimos avisos, y todo lo que está en marcha: eso solo lo quita quien lo puso. */
function latest(toasts: Toast[]): Toast[] {
  const kept = new Set(toasts.filter((t) => t.kind !== 'busy').slice(-4))
  return toasts.filter((t) => t.kind === 'busy' || kept.has(t))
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

const defaultLength = (asset: Asset) => (asset.image ? usePrefs.getState().photoSeconds : asset.media.duration)

/** Aplica la entrada y salida marcadas al revisar el archivo. */
const marked = (clip: Clip, media: Media): Clip =>
  media.marks && !media.asset?.image ? { ...clip, from: media.marks[0], to: Math.min(media.marks[1], clip.to) } : clip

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

/**
 * Sincroniza por el sonido clips que ya están en el timeline: elige uno y, con Ctrl, los demás (un video y su
 * grabadora, varias cámaras, o una cámara y varias grabadoras). El clip de la pista principal (o, si no hay, el
 * primer video y, si no, el primero) se queda quieto; los demás, que han de estar en pistas de encima o de audio, se
 * mueven hasta que suenen a la vez. Con dos clips conectados se mueve el de solo audio o, si no, el último elegido.
 * Un audio sustituye al sonido de la cámara (la cámara queda en silencio) y de otra cámara solo se usa la imagen.
 */
export function syncClips(): void {
  const { clips, items, selection, media } = get()
  const placed = place(clips)
  const chosen = selection.flatMap((id) => {
    const main = placed.find((p) => p.clip.id === id)
    if (main) return [{ clip: main.clip as Clip, at: main.start, connected: false }]
    const item = items.find((i) => i.id === id)
    return item ? [{ clip: item as Clip, at: item.at, connected: true }] : []
  })
  const syncable = chosen.filter((c) => !c.clip.title && !c.clip.inner && media[c.clip.mediaId])
  const audioOnly = (c: (typeof chosen)[number]) => Boolean(media[c.clip.mediaId]?.info.audioOnly)
  const pair = syncable.length === 2
  const stay =
    syncable.find((c) => !c.connected) ??
    (pair && audioOnly(syncable[0]) === audioOnly(syncable[1]) ? syncable[0] : (syncable.find((c) => !audioOnly(c)) ?? syncable[0]))
  const moving = syncable.filter((c) => c !== stay)
  if (!stay || syncable.length < 2 || moving.some((c) => !c.connected))
    return notify('Elige dos o más clips con sonido, y que todos menos uno estén en una pista de encima o de audio, para sincronizarlos.')
  const own = media[stay.clip.mediaId]
  if (!own?.peaks || moving.some((c) => !media[c.clip.mediaId]?.peaks)) return notify('Los clips necesitan sonido ya analizado.')
  if (speedOf(stay.clip) !== 1 || moving.some((c) => speedOf(c.clip) !== 1)) return notify('Sincroniza con los clips a velocidad normal.')
  const side = (c: typeof stay, m: Media) => ({ peaks: m.peaks!, videoStart: m.info.videoStart, at: c.at, from: c.clip.from, to: c.clip.to })

  // Cada uno se compara con el que se queda quieto; el que no se parezca no se mueve.
  const plans = new Map<number, { at: number; from: number; to: number; score: number; mute: boolean }>()
  let silenceFixed = false
  for (const c of moving) {
    const other = media[c.clip.mediaId]!
    const plan = planSync(side(stay, own), side(c, other))
    if (!plan) continue
    // Un audio sustituye al sonido de la cámara; de una segunda cámara solo se usa la imagen; dos audios suenan los dos.
    if (other.info.audioOnly && !own.info.audioOnly) silenceFixed = true
    plans.set(c.clip.id, { ...plan, mute: !other.info.audioOnly && !own.info.audioOnly })
  }
  if (!plans.size) return notify('No se encontró el mismo sonido en los clips.', { kind: 'error' })
  const moved = items.map((i) => {
    const plan = plans.get(i.id)
    if (plan) return { ...i, at: plan.at, from: plan.from, to: plan.to, ...(plan.mute ? { muted: true } : {}) }
    return silenceFixed && i.id === stay.clip.id ? { ...i, muted: true } : i
  }) as Item[]
  const next = silenceFixed ? clips.map((c) => (c.id === stay.clip.id ? { ...c, muted: true } : c)) : clips
  if (!commit(next, { items: moved, selection: [...plans.keys()], time: player.time })) return
  const lost = moving.length - plans.size
  const doubt = [...plans.values()].some((p) => p.score < SYNC_SURE_SCORE) ? ' La coincidencia es dudosa: compruébalo.' : ''
  const missed = lost ? ` ${lost === 1 ? 'Uno no se parecía y no se movió.' : `${lost} no se parecían y no se movieron.`}` : ''
  const many = plans.size > 1
  notify(
    (silenceFixed
      ? many
        ? `${plans.size} sonidos sincronizados; el de la cámara queda en silencio.`
        : 'Sonido sincronizado; el de la cámara queda en silencio.'
      : many
        ? `${plans.size} clips sincronizados por el sonido.`
        : 'Clips sincronizados por el sonido.') +
      missed +
      doubt,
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
 * Conecta en un instante: un video a una pista (encima) y un audio como música
 * (debajo). `audioOnly` conecta solo el sonido de un video.
 */
export function connectMedia(id: string, at = player.time, audioOnly = false, lane?: number): void {
  const media = get().media[id]
  if (!media?.asset) return
  // Con el timeline vacío se pone antes el lienzo: una música o un efecto se pueden colocar sin tener video.
  if (!get().clips.length) ensureCanvas()
  const { clips, items } = get()
  // Una foto no suena: siempre va a las pistas de video.
  const sound = !media.info.image && (audioOnly || media.info.audioOnly)
  const chosen = marked(newClip(id, defaultLength(media.asset)), media)
  const length = chosen.to - chosen.from
  // Un efecto, o el audio de un proyecto sin nada que ver, se queda en el cursor aunque esté al final:
  // el proyecto crece. Lo demás entra dentro de lo que ya dura.
  const grows = sound && (length <= MUSIC_SECONDS || (clips.every(isBase) && nothingToSee(items)))
  const start = snapTime(Math.min(at, Math.max(0, duration(clips) - (grows ? 0 : 0.1))))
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


// Las letras del catálogo que usa el proyecto se traen en cuanto aparecen.
useStore.subscribe((state, previous) => {
  if (state.clips === previous.clips && state.items === previous.items) return
  void loadFontsIn([state.clips.map((c) => [c.title, c.mask, c.inner]), state.items.map((i) => [i.title, i.mask, i.inner])]).catch((e: Error) =>
    notify(e.message, { kind: 'error', key: 'font' }),
  )
})
onArrival(() => {
  forgetTitles()
  forgetThumbnails()
  player.refresh()
})
// La primera imagen de una capa HTML: solo las miniaturas, sin rehacer el visor (pararía la reproducción).
alPrimerCuadroHtml(forgetThumbnails)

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

useStore.subscribe((state, previous) => {
  if (state.openGroup === null || (state.selection === previous.selection && state.clips === previous.clips && state.items === previous.items)) return
  const inside = [...state.clips, ...state.items].some((c) => c.group === state.openGroup && state.selection.includes(c.id))
  if (!inside) set({ openGroup: null })
})

/** Los tipos de deshacer y de compuesto viven en storeTypes.ts; se vuelven a exportar aquí. */
export type { Level, Snapshot } from './storeTypes'

/** Los marcadores viven en markers.ts; se vuelven a exportar aquí para que quien los pedía siga importándolos del almacén. */
export * from './markers'

/** Los grupos de capas viven en groups.ts; se vuelven a exportar aquí. */
export * from './groups'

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

/** Los compuestos viven en compounds.ts; se vuelven a exportar aquí para que quien los pedía siga importándolos del almacén. */
export * from './compounds'

/** La importación y la biblioteca viven en importing.ts; se vuelven a exportar aquí para que quien las pedía siga importándolas del almacén. */
export * from './importing'

/** Montar una plantilla de motion graphics vive en motion.ts; se vuelve a exportar aquí para que quien lo pedía siga importándolo del almacén. */
export * from './motion'

/** Los textos y las formas viven en textAndShapes.ts; se vuelven a exportar aquí para que quien los pedía siga importándolos del almacén. */
export * from './textAndShapes'

/** Las plantillas propias y el ritmo viven en templatesAndRhythm.ts; se vuelven a exportar aquí para que quien los pedía siga importándolos del almacén. */
export * from './templatesAndRhythm'

// La cola de exportación se guarda sola: se arranca aquí, con el almacén ya creado.
watchQueue()
watchTimeline()
