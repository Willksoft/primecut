import type { Asset } from './player'

const HEIGHT = 96
const LIMIT = 500

/**
 * Miniaturas bajo demanda: solo decodifica los keyframes que se ven en pantalla,
 * de uno en uno, y se aparta mientras se reproduce.
 */
export class Thumbnails {
  private cache = new Map<string, ImageBitmap | null>()
  private queue: { key: string; asset: Asset; index: number }[] = []
  private running = false
  private keys = new WeakMap<Asset, number[]>()
  private ids = new WeakMap<Asset, number>()
  private lastId = 0

  constructor(
    private busy: () => boolean,
    private ready: () => void,
  ) {}

  /** La miniatura más cercana a `time` si ya está; si no, la pide y devuelve null. */
  get(asset: Asset, time: number): ImageBitmap | null {
    if (asset.image) return asset.image
    if (!asset.media.videoConfig) return null
    const index = this.keyframe(asset, time)
    // Por archivo abierto: si un proxy sustituye al original, sus miniaturas son otras.
    if (!this.ids.has(asset)) this.ids.set(asset, ++this.lastId)
    const key = `${this.ids.get(asset)}:${index}`
    const cached = this.cache.get(key)
    if (cached !== undefined) return cached
    if (!this.queue.some((q) => q.key === key)) {
      this.queue.push({ key, asset, index })
      // Lo pedido más recientemente es lo que está a la vista.
      if (this.queue.length > 60) this.queue.shift()
      void this.run()
    }
    return null
  }

  private keyframe(asset: Asset, time: number): number {
    let keys = this.keys.get(asset)
    if (!keys) {
      keys = asset.media.video.flatMap((s, i) => (s.key ? [i] : []))
      this.keys.set(asset, keys)
    }
    let low = 0
    let high = keys.length - 1
    while (low < high) {
      const mid = (low + high + 1) >> 1
      if (asset.media.video[keys[mid]].time <= time) low = mid
      else high = mid - 1
    }
    return keys[low] ?? 0
  }

  private async run(): Promise<void> {
    if (this.running) return
    this.running = true
    while (this.queue.length) {
      if (this.busy()) {
        await new Promise((resolve) => setTimeout(resolve, 300))
        continue
      }
      const { key, asset, index } = this.queue.pop()!
      let bitmap: ImageBitmap | null = null
      try {
        bitmap = await decodeOne(asset, index)
      } catch (e) {
        console.warn('miniatura', e)
      }
      this.cache.set(key, bitmap)
      if (this.cache.size > LIMIT) {
        const oldest = this.cache.keys().next().value!
        this.cache.get(oldest)?.close()
        this.cache.delete(oldest)
      }
      this.ready()
    }
    this.running = false
  }
}

/** El cuadro clave más cercano antes de `time`, ya decodificado. */
export async function frameAt(asset: Asset, time: number): Promise<ImageBitmap | null> {
  if (asset.image) return asset.image
  if (!asset.media.videoConfig) return null
  let index = 0
  asset.media.video.forEach((s, i) => {
    if (s.key && s.time <= time) index = i
  })
  return decodeOne(asset, index)
}

async function decodeOne({ media, cache }: Asset, index: number): Promise<ImageBitmap | null> {
  const sample = media.video[index]
  const data = await cache.bytes(sample.offset, sample.size)
  let bitmap: Promise<ImageBitmap> | null = null
  let failure: DOMException | null = null
  const decoder = new VideoDecoder({
    output: (frame) => {
      const upright = media.rotation % 180 === 0
      const width = Math.round((HEIGHT * media.width) / media.height)
      const canvas = new OffscreenCanvas(width, HEIGHT)
      const g = canvas.getContext('2d')!
      g.translate(width / 2, HEIGHT / 2)
      g.rotate((media.rotation * Math.PI) / 180)
      const w = upright ? width : HEIGHT
      const h = upright ? HEIGHT : width
      g.drawImage(frame, -w / 2, -h / 2, w, h)
      frame.close()
      bitmap = createImageBitmap(canvas)
    },
    error: (e) => (failure = e),
  })
  try {
    decoder.configure(media.videoConfig!)
    decoder.decode(new EncodedVideoChunk({ type: 'key', timestamp: 0, data }))
    await decoder.flush()
    if (failure) throw failure
    return await bitmap
  } finally {
    if (decoder.state !== 'closed') decoder.close()
  }
}
