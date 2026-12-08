/**
 * La documentación ya generada por scripts/documentacion.mjs (antes de dev y de build): las páginas en los dos idiomas,
 * sus grupos y lo que se puede buscar. Las rutas son internas, en español, sin /documentacion delante.
 */
import datos from '../contenido/docs/generado/docs.json'
import type { Idioma } from './i18n'

export interface Tema {
  id: string
  titulo: string
  about: string | null
  pasos: string[]
  consejos: string[]
}

export interface Contenido {
  tipo: 'guia' | 'md'
  /** El idioma en que está escrito el contenido (una página sin traducir sale en español también en inglés). */
  idioma: Idioma
  /** ok, desactualizada (el original cambió después de traducirla) o sin-traducir. */
  estado: 'ok' | 'desactualizada' | 'sin-traducir'
  titulo: string
  descripcion: string
  html?: string
  indice?: { id: string; texto: string }[]
  temas?: Tema[]
}

export interface Pagina {
  enSlug: string
  grupo: GrupoId
  /** El archivo del repositorio del que sale. */
  fuente: string
  es: Contenido
  en: Contenido
}

export type GrupoId = 'uso' | 'ia' | 'referencia' | 'desarrollo' | 'licencias'

const documentacion = datos as unknown as { grupos: { id: GrupoId; paginas: string[] }[]; paginas: Record<string, Pagina> }

export const grupos = documentacion.grupos
export const paginas = documentacion.paginas
export const slugs = Object.keys(paginas)

export const pagina = (slug: string): Pagina | undefined => paginas[slug]

/** La anterior y la siguiente, en el orden del menú. */
export function vecinas(slug: string): [string | null, string | null] {
  const orden = grupos.flatMap((g) => g.paginas)
  const i = orden.indexOf(slug)
  return [i > 0 ? orden[i - 1] : null, i >= 0 && i < orden.length - 1 ? orden[i + 1] : null]
}

/**
 * La ruta interna de un tema de la documentación («guia/exportar#elegir-como-exportar», con el id en español) con el
 * ancla del idioma de la página: en inglés los temas tienen ids en inglés, en el mismo orden.
 */
export function rutaDeTema(ayuda: string, lang: Idioma): string {
  const [slug, id] = ayuda.split('#')
  const p = paginas[slug]
  if (!p || !id) return `/documentacion/${ayuda}`
  const i = (p.es.temas ?? p.es.indice ?? []).findIndex((t) => t.id === id)
  const destino = i >= 0 ? (p[lang].temas ?? p[lang].indice ?? [])[i]?.id : undefined
  return `/documentacion/${slug}#${destino ?? id}`
}

export interface Resultado {
  titulo: string
  texto: string
  /** Ruta interna: /documentacion/… con su #ancla si la tiene. */
  ruta: string
  donde: string
}

/** Todo lo que se puede buscar en un idioma: cada página, cada tema de la ayuda y cada apartado de los documentos. */
export function buscables(lang: Idioma): Resultado[] {
  const salida: Resultado[] = []
  for (const slug of grupos.flatMap((g) => g.paginas)) {
    const c = paginas[slug][lang]
    const base = `/documentacion/${slug}`
    salida.push({ titulo: c.titulo, texto: c.descripcion, ruta: base, donde: '' })
    for (const t of c.temas ?? []) salida.push({ titulo: t.titulo, texto: t.about ?? t.pasos[0] ?? '', ruta: `${base}#${t.id}`, donde: c.titulo })
    for (const t of c.indice ?? []) salida.push({ titulo: t.texto, texto: '', ruta: `${base}#${t.id}`, donde: c.titulo })
  }
  return salida
}
