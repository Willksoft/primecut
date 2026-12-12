/** Los tutoriales en video, ya juntados por scripts/tutoriales.mjs (antes de dev y de build). */
import datos from '../contenido/tutoriales/generado/tutoriales.json'
import type { Idioma } from './i18n'

export interface Paso {
  id: string
  /** Segundo del video en que empieza. */
  t: number
  es: string
  en: string
}

export interface Tutorial {
  slug: string
  en: string
  titulo: Record<Idioma, string>
  descripcion: Record<Idioma, string>
  /** La página de la documentación que lo explica más: «guia/…#tema». */
  ayuda: string | null
  duracion: number
  video: string
  portada: string
  pasos: Paso[]
}

export const tutoriales = datos as Tutorial[]

export const tutorial = (slug: string) => tutoriales.find((t) => t.slug === slug)

/** «0:27» para mostrar la duración. */
export const minutos = (s: number) => {
  const total = Math.round(s)
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

/** La duración en ISO 8601 (PT27S) para los datos estructurados de video. */
export const iso = (s: number) => `PT${Math.floor(s / 60) ? `${Math.floor(s / 60)}M` : ''}${Math.round(s % 60)}S`

/** El tutorial que enseña un tema de la documentación («guia/exportar#…»), para enlazarlo desde allí. */
export function tutorialDeTema(pagina: string, tema: string): Tutorial | undefined {
  return tutoriales.find((t) => t.ayuda === `${pagina}#${tema}`)
}
