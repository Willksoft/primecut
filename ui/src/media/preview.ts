/** Escuchar un sonido sin ponerlo en el timeline: uno a la vez; pulsarlo otra vez lo para. */
import { Player, type Asset } from './player'

let playing: string | null = null
let release: (() => void) | null = null
const watchers = new Set<() => void>()

const changed = () => watchers.forEach((watch) => watch())
export const previewing = () => playing
export function watchPreview(watch: () => void): () => void {
  watchers.add(watch)
  return () => watchers.delete(watch)
}

export function stopPreview(): void {
  release?.()
  release = null
  playing = null
  changed()
}

/** Empieza `key`; devuelve false si ya sonaba (y entonces solo se para). */
function begin(key: string): boolean {
  const again = playing === key
  stopPreview()
  if (again) return false
  playing = key
  changed()
  return true
}

/** Un sonido ya en memoria o que hay que leer antes. */
export async function previewBuffer(key: string, context: AudioContext, load: () => Promise<AudioBuffer>): Promise<void> {
  if (!begin(key)) return
  const buffer = await load()
  // Mientras se leía pudo pararse o elegirse otro.
  if (playing !== key) return
  await context.resume()
  const source = context.createBufferSource()
  source.buffer = buffer
  source.connect(context.destination)
  source.onended = () => playing === key && stopPreview()
  release = () => {
    source.onended = null
    source.stop()
  }
  source.start()
}

/** Un archivo de la biblioteca de medios, con su propio reproductor. */
export function previewAsset(key: string, asset: Asset): void {
  if (!begin(key)) return
  const own = new Player(() => asset)
  const whole = { mediaId: key, from: 0, to: asset.media.duration, at: 0, volume: 1 }
  own.setTimeline({ picture: [whole], tracks: [], sound: [whole], canvas: { width: 16, height: 9 }, duration: asset.media.duration })
  let started = false
  const stop = own.subscribe(() => {
    if (own.playing) started = true
    else if (started && playing === key) stopPreview()
  })
  release = () => {
    stop()
    own.dispose()
  }
  void own.play()
}
