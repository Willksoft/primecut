/**
 * «Guardar como Lottie» en la aplicación. Antes de escribir el archivo se enseña la lista de lo
 * que Lottie no puede llevar: nunca se pierde en silencio. No exporta video.
 */
import { everyClip } from './model/compound'
import { base64 } from './model/color'
import { exportLottie, type LottieImage } from './model/lottie'
import type { Clip } from './model/timeline'
import type { Item } from './model/connected'
import { platform } from './platform'
import { ask, firstPicture, get, notify, player, projectCanvas } from './store'

const picture = (info: { name: string; file?: File }): string => {
  const lower = info.name.toLowerCase()
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg'
  if (lower.endsWith('.webp')) return 'image/webp'
  if (lower.endsWith('.gif')) return 'image/gif'
  return 'image/png'
}

async function bytesOfMedia(media: ReturnType<typeof get>['media'][string]): Promise<{ data: string; mime: string } | null> {
  const info = media.info
  try {
    if (info.file) return { data: base64(new Uint8Array(await info.file.arrayBuffer())), mime: info.file.type || picture(info) }
    if (info.previewUrl && info.previewUrl !== 'local') {
      const response = await fetch(info.previewUrl)
      if (response.ok) return { data: base64(new Uint8Array(await response.arrayBuffer())), mime: response.headers.get('content-type') || picture(info) }
    }
    if (media.asset?.image) {
      const canvas = new OffscreenCanvas(media.asset.image.width, media.asset.image.height)
      canvas.getContext('2d')!.drawImage(media.asset.image, 0, 0)
      return { data: base64(new Uint8Array(await (await canvas.convertToBlob({ type: 'image/png' })).arrayBuffer())), mime: 'image/png' }
    }
  } catch {
    return null
  }
  return null
}

/** Las fotos que usa el proyecto (también dentro de compuestos), incrustadas en base64. */
async function collectImages(clips: Clip[], items: Item[]): Promise<Map<string, LottieImage>> {
  const state = get()
  const used = new Set(everyClip([...clips, ...items]).filter((clip) => !clip.title).map((clip) => clip.mediaId))
  const out = new Map<string, LottieImage>()
  for (const id of used) {
    const media = state.media[id]
    if (!media?.info.image) continue
    const bytes = await bytesOfMedia(media)
    if (!bytes) continue
    out.set(id, { data: bytes.data, mime: bytes.mime, width: media.info.width, height: media.info.height })
  }
  return out
}

export interface SaveLottie {
  /** Solo estas capas (ids de clips o items); sin nada, todo el proyecto. */
  only?: ReadonlySet<number>
  name?: string
}

/** Guarda el proyecto o las capas elegidas como Lottie; false si se cancela. */
export async function saveLottie(options: SaveLottie = {}): Promise<boolean> {
  const state = get()
  player.pause()
  const clips = state.clips
  const items = state.items
  const images = await collectImages(clips, items)
  const first = firstPicture(state) ?? Object.values(state.media).find((media) => media.info.image)?.info
  const fps = state.fps || first?.fps || 30
  const result = exportLottie({
    clips,
    items,
    canvas: projectCanvas(state),
    fps,
    name: state.project ?? 'Animación',
    only: options.only,
    media: {
      size: (id) => {
        const info = state.media[id]?.info
        return info?.width && info.height ? { width: info.width, height: info.height } : undefined
      },
      image: (id) => images.get(id),
    },
  })
  if (!result.layers) {
    notify(result.problems[0] ?? 'No hay nada que se pueda guardar como Lottie.', { kind: 'error' })
    return false
  }
  if (result.problems.length) {
    const extra = result.problems.length > 12 ? `\n…y ${result.problems.length - 12} más.` : ''
    const ok = await ask({
      title: 'Guardar como Lottie',
      text: `Esto no viaja a Lottie y se quedará fuera:\n\n${result.problems.slice(0, 12).map((problem) => `• ${problem}`).join('\n')}${extra}\n\n¿Guardar igualmente?`,
      action: 'Guardar Lottie',
    })
    if (!ok) return false
  }
  const base = (options.name || state.project || 'animacion').replace(/\.json$/i, '')
  const saved = await platform.saveText(`${base}.json`, JSON.stringify(result.json))
  if (!saved) return false
  const counts = [`${result.layers} capas`, `${result.shapes} formas`, `${result.texts} textos`, `${result.images} imágenes`].filter((entry) => !entry.startsWith('0 '))
  notify(`Lottie guardado: ${saved} (${counts.join(', ')}).`, { kind: 'success' })
  return true
}
