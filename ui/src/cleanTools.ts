/** Quitar ruido y parpadeo, enderezar el lente y mirar dentro de un video de 360 grados: se hace una copia y el clip la usa. */
import { alike, overBase } from './clipTools'
import { isPlainClean, tidyClean, type CleanFx } from './model/clean'
import { sourceAt, length, type Clip } from './model/timeline'
import { platform } from './platform'
import { adopt } from './projectFiles'
import { changeClips, dismiss, get, notify, projectCanvas } from './store'

/** Hace la copia arreglada de ese archivo. El giro de un 360 dura lo que el clip. */
export async function cleaned(media: string, settings: CleanFx, clip: Clip): Promise<string> {
  const canvas = projectCanvas()
  // Un video de 360 sale con la forma del cuadro y, como mucho, a 1920 por su lado largo.
  const scale = Math.min(1, 1920 / Math.max(canvas.width, canvas.height))
  const even = (v: number) => Math.round((v * scale) / 2) * 2
  const made = await platform.clean(media, {
    ...settings,
    sphere: settings.sphere && { ...settings.sphere, from: clip.from, to: sourceAt(clip, length(clip)), width: even(canvas.width), height: even(canvas.height) },
  })
  await adopt(made)
  return made.id
}

/** Arregla los videos elegidos; sin nada que arreglar, vuelven al original. */
export async function applyClean(wanted: CleanFx): Promise<boolean> {
  const { clips, items, selection, media } = get()
  const chosen: Clip[] = [...clips, ...items].filter((c) => {
    const info = media[c.mediaId]?.info
    return selection.includes(c.id) && info && !info.image && !info.audioOnly
  })
  if (!chosen.length) {
    notify('Elige un clip de video.')
    return false
  }
  const [first] = chosen
  if (chosen.some((c) => c.fluid)) {
    notify('Quita primero la cámara lenta fluida del clip; después puedes volver a ponerla.')
    return false
  }
  const settings = tidyClean(wanted)
  const off = isPlainClean(settings)
  if (off && !first.clean) return false
  const dryOf = (c: Clip) => c.clean?.dry ?? c.sound?.dry ?? c.vst?.dry ?? c.mediaId
  const source = dryOf(first)
  if (!media[source]) {
    notify('Falta el video original.', { kind: 'error' })
    return false
  }
  const ids = alike(chosen, dryOf)
  if (!off) notify('Arreglando el video. Puede tardar; puedes seguir editando.', { kind: 'busy', key: 'clean' })
  try {
    const base = off ? source : await cleaned(source, settings, first)
    const { id, vst, voiced } = await overBase(first, base)
    dismiss('clean')
    const done = changeClips(ids, (c) => ({
      ...c,
      mediaId: id,
      vst,
      clean: off ? undefined : { ...settings, dry: source },
      sound: voiced && c.sound ? { ...c.sound, dry: base } : undefined,
    }))
    if (!done) {
      notify('Los clips ya no están en el timeline.')
      return false
    }
    notify(off ? 'Vuelve a ser el video original.' : 'Video arreglado. Ctrl+Z vuelve a como estaba.', { kind: 'success' })
    return true
  } catch (e) {
    dismiss('clean')
    notify((e as Error).message, { kind: 'error' })
    return false
  }
}
