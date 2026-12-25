/** «Poner detrás»: otro fondo para el clip al que se le quita el suyo (el cálculo, en model/newbackground.ts). */
import { withBackdrop } from './model/newbackground'
import { commit, notify, player, useStore } from './store'

/** Pone esa foto o ese video debajo del clip, que sube a una pista. */
export function putBehind(id: number, mediaId: string): boolean {
  const { clips, items, media } = useStore.getState()
  const info = media[mediaId]?.info
  if (!info || info.audioOnly) return false
  const made = withBackdrop(clips, items, id, { mediaId, seconds: info.image ? null : (media[mediaId].asset?.media.duration ?? info.duration) })
  if (!made) {
    notify('No se pudo poner ese fondo detrás de este clip.', { kind: 'error' })
    return false
  }
  const clip = clips.find((c) => c.id === id)
  if (!commit(made.clips, { items: made.items, selection: [id], time: player.time })) return false
  notify(clip?.chroma || clip?.cutout?.on ? 'Fondo nuevo puesto detrás.' : 'Fondo nuevo puesto detrás. Quita ahora el fondo del clip para verlo.', { kind: 'success' })
  return true
}
