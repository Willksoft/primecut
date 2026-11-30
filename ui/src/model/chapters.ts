/** Los marcadores convertidos en capítulos del archivo exportado. */

export interface Chapter {
  at: number
  name: string
}

/** Formatos que guardan capítulos dentro del archivo. */
export const CHAPTER_FORMATS = ['mp4', 'mov', 'mkv', 'webm', 'm4a']

/**
 * Los marcadores que caen en lo que se exporta (de `from` a `to`), medidos desde su
 * inicio. Los reproductores esperan que el primer capítulo empiece en cero.
 */
export function chaptersFor(markers: Chapter[], from: number, to: number): Chapter[] {
  const inside = markers
    .filter((m) => m.at >= from - 0.05 && m.at < to - 0.05)
    .sort((a, b) => a.at - b.at)
    .map((m) => ({ at: Math.max(0, m.at - from), name: m.name }))
  if (!inside.length) return []
  if (inside[0].at < 0.05) inside[0].at = 0
  else inside.unshift({ at: 0, name: 'Inicio' })
  return inside
}

/** La lista que se pega en la descripción de YouTube: "1:05 Nombre". */
export function chapterList(chapters: Chapter[]): string {
  return chapters
    .map(({ at, name }) => {
      const total = Math.floor(at)
      const hours = Math.floor(total / 3600)
      const minutes = Math.floor(total / 60) % 60
      const seconds = String(total % 60).padStart(2, '0')
      return `${hours ? `${hours}:${String(minutes).padStart(2, '0')}` : minutes}:${seconds} ${name}`
    })
    .join('\n')
}
