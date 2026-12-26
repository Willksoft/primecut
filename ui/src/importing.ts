/** Importar archivos, abrirlos y mantener la biblioteca. Parte del almacén (store.ts, que lo vuelve a exportar). */
import { byName } from './model/photos'
import { everyClip } from './model/compound'
import { follow } from './model/connected'
import { type Asset } from './media/player'
import { BlockCache, urlSource, type ByteSource } from './media/source'
import { type MediaDto, hosted, platform } from './platform'
import { progressFrom } from './exporting'
import { dropDiscarded, leaveProject } from './projectFiles'
import { vigilante } from './vigilante'
import { appendMedia, ask, commit, connectMedia, dismiss, get, notify, player, set, updatePlayer, type Media } from './store'

/** La primera vez que una IA o un video con código hacen falta, la aplicación descarga Node; se cuenta en la isla. */
const preparing = (value: number) => (value < 1 ? notify(`Preparando la IA (solo esta vez): ${Math.round(value * 100)} %`, { kind: 'busy', key: 'node' }) : dismiss('node'))

const patch = (id: string, change: Partial<Media>) =>
  set((s) => (s.media[id] ? { media: { ...s.media, [id]: { ...s.media[id], ...change } } } : s))

/** Aplica la entrada y salida marcadas al revisar el archivo. */
export function setMarks(id: string, marks: [number, number] | undefined): void {
  patch(id, { marks })
}

/** Una foto entra con estos segundos y se puede alargar hasta el tope. */
const PHOTO_LIMIT = 3600

/** Los que se abren al importar entran al timeline en el orden en que se eligieron. */
export let loading: Promise<void> = Promise.resolve()
export const proxyRequested = new Set<string>()
export const appended = new Set<string>()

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
  const media = await (await import('./media/demux')).demux(source)
  const video = media.videoConfig ? await VideoDecoder.isConfigSupported(media.videoConfig) : null
  const audio = media.audioConfig ? await AudioDecoder.isConfigSupported(media.audioConfig) : null
  if ((video && !video.supported) || (audio && !audio.supported))
    throw new Error('Este equipo no puede decodificar el original.')
  return { media, cache: new BlockCache(source) }
}

/**
 * Los videos del montaje que el visor está leyendo reducidos, abiertos a su tamaño: con estos se componen los cuadros
 * al exportar. El que no se pueda abrir se queda con su copia.
 */
export async function fullAssets(): Promise<Map<string, Asset>> {
  const found = new Map<string, Asset>()
  const used = new Set(everyClip([...get().clips, ...get().items]).map((c) => c.mediaId))
  for (const id of used) {
    const info = get().media[id]?.info
    if (!info?.light || !info.fullUrl || proxyRequested.has(id)) continue
    try {
      found.set(id, await openAsset({ ...info, previewUrl: info.fullUrl, previewSize: info.fullSize ?? 0 }))
    } catch (e) {
      console.warn('original al exportar', e)
    }
  }
  return found
}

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

/** Qué hacer con lo próximo que se importe con los botones "Pista" o "Música". */
let intent: 'broll' | 'music' | null = null
const toConnect = new Set<string>()

export async function importAndConnect(kind: 'broll' | 'music'): Promise<void> {
  const { activeMedia, media } = get()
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
  work: (key, value) => (key === 'nube' ? vigilante.progreso(value) : key === 'node' ? preparing(value) : set((s) => (key in s.cutting ? { cutting: { ...s.cutting, [key]: value } } : s))),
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
      // Lo compartido termina de subir y el turno queda libre; si tarda mucho, sigue la próxima vez que se abra.
      await Promise.race([vigilante.salir(), new Promise((r) => setTimeout(r, 20_000))])
      await dropDiscarded()
      platform.closeConfirmed()
    })()
  },
})

/** Lo quita de la biblioteca junto con sus clips (los clips se pueden recuperar con deshacer). */
export function removeMedia(id: string): void {
  if (get().nest.length) return notify('Sal del clip compuesto para quitar archivos de la biblioteca.')
  const { clips, items } = get()
  if (everyClip([...clips, ...items].flatMap((c) => (c.inner ? [c] : []))).some((c) => c.mediaId === id))
    return notify('Está dentro de un clip compuesto. Deshazlo primero para quitar este archivo.')
  const elsewhere = get().sequences.find((s) => s.id !== get().sequence && everyClip([...s.clips, ...s.items]).some((c) => c.mediaId === id))
  if (elsewhere) return notify(`Se usa en «${elsewhere.name}», otra línea de tiempo del video.`)
  const next = clips.filter((c) => c.mediaId !== id)
  const rest = items.filter((c) => c.mediaId !== id)
  const used = next.length !== clips.length || rest.length !== items.length
  // Con algo suyo en una pista bloqueada no se puede quitar.
  if (used && !commit(next, { items: follow(clips, next, rest) })) return
  set((s) => ({ order: s.order.filter((m) => m !== id), activeMedia: s.activeMedia === id ? null : s.activeMedia }))
}
