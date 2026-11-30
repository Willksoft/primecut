/** Montajes propios guardados como plantilla: se reutilizan cambiando textos y fotos. */
import { create } from 'zustand'
import type { ProjectFile } from './model/project'

export interface MyTemplate {
  name: string
  file: ProjectFile
}

function saved(): MyTemplate[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem('my-templates') ?? '[]')
    return Array.isArray(list) ? list.filter((t) => typeof t?.name === 'string' && Array.isArray(t.file?.clips)) : []
  } catch {
    return []
  }
}

export const useMyTemplates = create<{ list: MyTemplate[] }>()(() => ({ list: saved() }))

/** false si no hay sitio para guardarla. */
export function keepTemplates(list: MyTemplate[]): boolean {
  try {
    if (list.length) localStorage.setItem('my-templates', JSON.stringify(list))
    else localStorage.removeItem('my-templates')
  } catch {
    return false
  }
  useMyTemplates.setState({ list })
  return true
}

export const removeTemplate = (name: string) => keepTemplates(useMyTemplates.getState().list.filter((t) => t.name !== name))

/** Los textos que se pueden cambiar de una plantilla (los subtítulos no). */
export const templateTexts = (file: ProjectFile): string[] =>
  [...file.clips, ...(file.items ?? [])].flatMap((c) => (c.title && !c.title.subtitle && c.title.text.trim() ? [c.title.text] : []))

const SOUND = /\.(mp3|wav|m4a|aac|flac|ogg|opus)$/i

/** Qué archivos de la plantilla son imagen (se pueden cambiar por los propios). */
export const templatePictures = (file: ProjectFile): number[] =>
  file.media.flatMap((path, i) => {
    const name = path.split(/[\\/]/).pop() ?? ''
    return SOUND.test(name) || name.startsWith('Base ') ? [] : [i]
  })
