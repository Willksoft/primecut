/** El nombre que se propone al exportar, y lo que se dice al terminar. */

const EXTENSION = /(\.(mp4|mov|mkv|webm|avi|m4v|mp3|m4a|wav|png|jpe?g|webp|primecut))+$/i
/** Los nombres que pone la aplicación sola: «Proyecto 29 nov, 13:16». */
const AUTOMATIC = /^proyecto \d/i

const stem = (name: string) => name.replace(EXTENSION, '').trim()
/** Windows no admite algunos signos en un nombre de archivo. */
const clean = (name: string) => name.replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').trim().replace(/\.+$/, '')

export interface Source {
  name: string
  path: string
  image?: boolean
  audioOnly?: boolean
}

/**
 * El del proyecto si le pusieron uno; si no, el del primer video (o foto) del montaje. Si
 * coincide con el original se añade «(editado)», para no proponer sobrescribirlo.
 */
export function exportName(project: string | null, sources: Source[]): string {
  const own = sources.filter((s) => !/[\\/]Generados[\\/]/i.test(s.path) && !s.audioOnly)
  const first = own.find((s) => !s.image) ?? own[0]
  const named = project && !AUTOMATIC.test(project) ? stem(project) : ''
  const name = clean(named || (first ? stem(first.name) : '')) || 'Mi video'
  return own.some((s) => clean(stem(s.name)).toLowerCase() === name.toLowerCase()) ? `${name} (editado)` : name
}

/** «1920×1080 · h264_qsv» → «1920×1080»: el codificador parece una extensión rara. */
export const plainDetail = (detail: string) =>
  detail
    .split(' · ')
    .filter((part) => !/^(h264|hevc|h265|av1|vp9|libx|libvpx|libsvt|libaom|aac|libmp3|libopus|flac|pcm)/i.test(part))
    .join(' · ')
