/**
 * Prerenderizar un tramo pesado: se dibuja entero una vez, se guarda como video en memoria y el visor lo enseña en vez de
 * volver a dibujarlo. Vale mientras no cambie nada de lo que se ve en él (ver model/prerender.ts); si se deshace el cambio,
 * vuelve a valer. Solo es para ver: al exportar se dibuja todo de nuevo. Dura lo que la aplicación abierta.
 */
import { currentComposition, dismiss, get, notify, player, projectCanvas, set } from './store'
import { fontsReady } from './media/titles'
import { loadFontsIn } from './media/webfonts'
import { loadModels } from './media/model3d'
import { loadMapsIn } from './media/geo'
import { loadPromoIn } from './media/promoassets'
import { loadSamples } from './media/samples'
import { cambiosDeGrafica } from './media/grafica.ts'
import { Player, type Asset } from './media/player'
import { BlockCache } from './media/source'
import type { MediaSample } from './media/demux'
import { geometry, type Layer, type Size } from './model/compose'
import { pictureTrack, type Item } from './model/connected'
import { flatten } from './model/compound'
import { anchorAt, anchored, pictureOf, type Anchor } from './model/prerender'
import { shown } from './model/shown'
import { duration, type Clip } from './model/timeline'
import { useViewCamera } from './viewCamera'

interface Cached {
  id: string
  asset: Asset
  seconds: number
  anchor: Anchor
  /** Lo que se veía al dibujarlo. */
  print: string
}

/** Segundos que caben de una vez y en total: cada minuto ocupa unos 60 MB. */
const MOST = 120
const MOST_KEPT = 360
/** El visor no pinta más grande que esto. */
const LONG_SIDE = 1280

let kept: Cached[] = []
let project: string | null = null
let working = false
let stop = false

export const cachedAsset = (mediaId: string): Asset | undefined => kept.find((c) => c.id === mediaId)?.asset

/** Lo que se ve del timeline abierto. */
function seen(): { clips: Clip[]; items: Item[] } {
  const { clips, items, tracks } = get()
  return shown(clips, items, tracks)
}

const printOf = (clips: Clip[], items: Item[], a: number, b: number): string => JSON.stringify([projectCanvas(), get().blur]) + pictureOf(clips, items, a, b)

/** Los tramos que siguen valiendo, como una capa que llena el cuadro. */
export function cachedLayers(): Layer[] {
  const state = get()
  if (state.projectId !== project) {
    kept = []
    project = state.projectId
  }
  if (!kept.length || state.nest.length || useViewCamera.getState().view !== 'active') return []
  const { clips, items } = seen()
  const canvas = projectCanvas()
  const total = duration(state.clips)
  const layers = kept.flatMap((c): Layer[] => {
    const at = anchored(state.clips, c.anchor)
    if (at === null || at + c.seconds > total + 0.01 || printOf(clips, items, at, at + c.seconds) !== c.print) return []
    return [{ clipId: -1, mediaId: c.id, from: 0, to: c.seconds, at, geometry: geometry({ width: canvas.width, height: canvas.height }, canvas), plain: true }]
  })
  // Sin solapes: el último dibujado manda.
  const free: Layer[] = []
  for (const layer of layers.reverse()) if (free.every((f) => layer.at >= f.at + f.to - 0.001 || layer.at + layer.to <= f.at + 0.001)) free.push(layer)
  return free.sort((a, b) => a.at - b.at)
}

/** Los tramos que valen ahora, para la regla del timeline. */
export const cachedRanges = (): [number, number][] => cachedLayers().map((l) => [l.at, l.at + l.to])

/** Olvida todo lo prerenderizado. */
export function clearPrerender(): void {
  if (!kept.length) return notify('No hay ningún tramo prerenderizado.')
  kept = []
  set((s) => ({ prerendered: s.prerendered + 1 }))
  notify('Prerenderizado borrado.')
}

/** El tramo pedido: lo marcado; sin marcas, lo que ocupan los clips elegidos. */
function wanted(): [number, number] | null {
  const { markIn, markOut, clips, items, selection } = get()
  const total = duration(clips)
  if (markIn !== null || markOut !== null) return [markIn ?? 0, Math.min(total, markOut ?? total)]
  const picked: [number, number][] = []
  let at = 0
  for (const c of clips) {
    const end = at + duration([c])
    if (selection.includes(c.id)) picked.push([at, end])
    at = end
  }
  for (const i of items) if (selection.includes(i.id) && i.lane > 0) picked.push([i.at, Math.min(total, i.at + duration([i]))])
  return picked.length ? [Math.min(...picked.map((p) => p[0])), Math.max(...picked.map((p) => p[1]))] : null
}

/** H.264 si el equipo lo sabe hacer; si no, VP9 o VP8. */
async function encoderFor(size: Size, fps: number): Promise<VideoEncoderConfig> {
  const bitrate = Math.round(size.width * size.height * fps * 0.18)
  for (const codec of ['avc1.64002a', 'avc1.4d002a', 'vp09.00.41.08', 'vp8']) {
    const config: VideoEncoderConfig = { codec, ...size, framerate: fps, bitrate, ...(codec.startsWith('avc1') ? { avc: { format: 'avc' as const } } : {}) }
    if ((await VideoEncoder.isConfigSupported(config).catch(() => null))?.supported) return config
  }
  throw new Error('Este equipo no puede guardar video para prerenderizar.')
}

/** Dibuja el tramo como lo pinta el visor y lo deja listo para reproducir. Null si se canceló. */
async function draw(from: number, seconds: number, fps: number, report: (part: number) => void): Promise<Asset | null> {
  const state = get()
  const canvas = projectCanvas()
  const scale = Math.min(1, LONG_SIDE / Math.max(canvas.width, canvas.height))
  const even = (v: number) => Math.max(2, Math.round((v * scale) / 2) * 2)
  const size = { width: even(canvas.width), height: even(canvas.height) }
  const { tracks, windows, partners } = currentComposition()
  const visible = seen()
  const flat = flatten(visible.clips, visible.items, state.tracks, canvas)
  const scene = { picture: pictureTrack(flat.clips, flat.items), tracks, windows, partners, sound: [], canvas, duration: duration(state.clips) }
  await fontsReady
  await Promise.all([loadFontsIn(scene), loadMapsIn(scene), loadPromoIn(scene), loadSamples(), loadModels()])

  const config = await encoderFor(size, fps)
  const chunks: Uint8Array<ArrayBuffer>[] = []
  const samples: MediaSample[] = []
  let offset = 0
  let decoder: VideoDecoderConfig | null = null
  let failed: Error | null = null
  const encoder = new VideoEncoder({
    output: (chunk, meta) => {
      const data = new Uint8Array(chunk.byteLength)
      chunk.copyTo(data)
      chunks.push(data)
      samples.push({ time: chunk.timestamp / 1e6, duration: 1 / fps, offset, size: data.length, key: chunk.type === 'key' })
      offset += data.length
      const given = meta?.decoderConfig
      if (given && !decoder) {
        const { description, ...rest } = given
        const bytes = description && (ArrayBuffer.isView(description) ? new Uint8Array(description.buffer, description.byteOffset, description.byteLength) : new Uint8Array(description as ArrayBuffer))
        decoder = { ...rest, codedWidth: size.width, codedHeight: size.height, ...(bytes ? { description: new Uint8Array(bytes) } : {}) }
      }
    },
    error: (e) => (failed = e),
  })
  encoder.configure(config)

  const maker = new Player((id) => get().media[id]?.asset, true)
  const grafica = cambiosDeGrafica()
  const board = new OffscreenCanvas(size.width, size.height)
  try {
    maker.setTimeline(scene)
    maker.attachOffline(board)
    const count = Math.max(1, Math.round(seconds * fps))
    const done = await maker.capture(
      fps,
      count,
      async (n) => {
        if (failed) throw failed
        const frame = new VideoFrame(board, { timestamp: Math.round((n * 1e6) / fps), duration: Math.round(1e6 / fps) })
        encoder.encode(frame, { keyFrame: n % Math.round(fps) === 0 })
        frame.close()
        while (encoder.encodeQueueSize > 4) await new Promise((r) => setTimeout(r, 2))
        // Se deja respirar a la interfaz entre cuadro y cuadro.
        await new Promise((r) => setTimeout(r))
        if (n % Math.round(fps / 2) === 0) report(n / count)
      },
      () => stop,
      from,
    )
    if (!done) return null
    await encoder.flush()
    if (failed) throw failed
    if (cambiosDeGrafica() !== grafica) throw new Error('La gráfica del equipo se reinició a medias. Vuelve a prerenderizar.')
    if (!decoder || !samples.length) throw new Error('No salió ningún cuadro.')
    const blob = new Blob(chunks)
    const times = samples.map((s) => s.time).sort((a, b) => a - b)
    return {
      media: { video: samples, videoConfig: decoder, audio: [], audioConfig: null, duration: count / fps, rotation: 0, ...size, frameTimes: times },
      cache: new BlockCache({ size: blob.size, read: (a, b) => blob.slice(a, b).arrayBuffer() }),
    }
  } finally {
    maker.dispose()
    if (encoder.state !== 'closed') encoder.close()
  }
}

/** Prerenderiza el tramo marcado (o lo que ocupan los clips elegidos). */
export async function prerender(): Promise<void> {
  if (working) return notify('Ya se está prerenderizando un tramo.')
  const { clips, fps: own, nest, items, projectId } = get()
  if (nest.length) return notify('Sal del clip compuesto para prerenderizar.')
  const range = wanted()
  if (!range || range[1] - range[0] < 0.3) return notify('Marca un tramo con I y O, o elige los clips que van pesados.')
  const from = range[0]
  const to = Math.min(range[1], from + MOST)
  const anchor = anchorAt(clips, from)
  if (!anchor) return
  // Como al exportar: lo del proyecto; con piezas animadas, 60; si no, 30.
  const fps = Math.min(60, own || (items.some((i) => i.title?.graphic && i.at < to && i.at + duration([i]) > from) ? 60 : 30))
  const seconds = Math.max(1, Math.round((to - from) * fps)) / fps
  const visible = seen()
  const print = printOf(visible.clips, visible.items, from, from + seconds)
  working = true
  stop = false
  player.pause()
  const say = (part: number) =>
    notify(`Prerenderizando el tramo: ${Math.round(part * 100)} %. Puedes seguir editando.`, { kind: 'busy', key: 'prerender', action: { label: 'Cancelar', run: () => (stop = true) } })
  say(0)
  try {
    const asset = await draw(from, seconds, fps, say)
    dismiss('prerender')
    if (!asset || get().projectId !== projectId) return
    if (project !== projectId) kept = []
    project = projectId
    kept.push({ id: `prerender:${Date.now()}`, asset, seconds, anchor, print })
    // Los más antiguos se sueltan para no llenar la memoria.
    while (kept.length > 1 && kept.reduce((sum, c) => sum + c.seconds, 0) > MOST_KEPT) kept.shift()
    set((s) => ({ prerendered: s.prerendered + 1 }))
    if (range[1] > to + 0.1) notify(`Tramo prerenderizado: los primeros ${MOST / 60} minutos de lo marcado.`, { kind: 'success' })
    else notify('Tramo prerenderizado: se ve fluido hasta que lo cambies.', { kind: 'success' })
  } catch (e) {
    dismiss('prerender')
    notify(`No se pudo prerenderizar: ${(e as Error).message}`, { kind: 'error' })
  } finally {
    working = false
  }
}
