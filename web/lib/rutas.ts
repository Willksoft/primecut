/**
 * Direcciones de la web en cada idioma: el español en la raíz (/descargar, en app/(es)) y el inglés con /en y sus propias
 * palabras (/en/download, en app/(en)). Lo usan los enlaces, las páginas y lo que decide el idioma de quien llega.
 */
import { idiomaPorDefecto, type Idioma } from './i18n'
// Las páginas de la documentación (en español → en inglés), que salen de scripts/documentacion.mjs.
import DOCUMENTACION from '../contenido/docs/generado/rutas.json'
// Los tutoriales en video (en español → en inglés), de scripts/tutoriales.mjs.
import TUTORIALES from '../contenido/tutoriales/generado/rutas.json'

/** Primera parte de la dirección: en español (la carpeta) → en inglés. */
const SECCIONES: Record<string, string> = {
  descargar: 'download',
  conectar: 'connect',
  funciones: 'features',
  preguntas: 'faq',
  privacidad: 'privacy',
  terminos: 'terms',
  soporte: 'support',
  contacto: 'contact',
  novedades: 'changelog',
  documentacion: 'docs',
  tutoriales: 'tutorials',
}

/** Funciones: slug en español → en inglés. */
const FUNCIONES: Record<string, string> = {
  'editor-de-video': 'video-editor',
  'motion-graphics': 'motion-graphics',
  plantillas: 'templates',
  'alternativa-a-after-effects': 'after-effects-alternative',
  'tipografia-cinetica': 'animated-text',
  'intros-y-logos-animados': 'animated-logo-intros',
  'anuncios-para-redes': 'social-media-ads',
  'transiciones-y-plugins': 'transitions-and-plugins',
  'animacion-3d': '3d-animation',
  'subtitulos-automaticos': 'auto-subtitles',
  'editar-por-el-texto': 'edit-by-text',
  'color-y-efectos': 'color-and-effects',
  'quitar-fondo': 'background-removal',
  'tapar-y-seguir': 'cover-and-track',
  'agentes-de-ia': 'ai-agents',
  'exportar-video': 'export-video',
  'clips-cortos': 'short-clips',
  espacios: 'spaces',
}

const invertir = (m: Record<string, string>) => Object.fromEntries(Object.entries(m).map(([a, b]) => [b, a]))
const SECCIONES_EN = invertir(SECCIONES)
const FUNCIONES_EN = invertir(FUNCIONES)
const DOCUMENTACION_ES: Record<string, string> = DOCUMENTACION
const DOCUMENTACION_EN = invertir(DOCUMENTACION_ES)
const TUTORIALES_ES: Record<string, string> = TUTORIALES
const TUTORIALES_EN = invertir(TUTORIALES_ES)

/** Separa la dirección del #ancla y de la ?búsqueda, para traducir solo la ruta. */
function partir(href: string): [string, string] {
  const i = href.search(/[?#]/)
  return i < 0 ? [href, ''] : [href.slice(0, i), href.slice(i)]
}

/**
 * La dirección pública de una página en un idioma, a partir de su ruta interna en español:
 * `ruta('en', '/funciones/plantillas#demo')` → `/en/features/templates#demo`.
 */
export function ruta(lang: Idioma, interna: string): string {
  if (lang === idiomaPorDefecto) return interna
  const [camino, resto] = partir(interna)
  const partes = camino.split('/').filter(Boolean)
  if (partes[0]) partes[0] = SECCIONES[partes[0]] ?? partes[0]
  if (partes[0] === 'features' && partes[1]) partes[1] = FUNCIONES[partes[1]] ?? partes[1]
  if (partes[0] === 'docs' && partes.length > 1) partes.splice(1, partes.length - 1, ...(DOCUMENTACION_ES[partes.slice(1).join('/')] ?? partes.slice(1).join('/')).split('/'))
  if (partes[0] === 'tutorials' && partes[1]) partes[1] = TUTORIALES_ES[partes[1]] ?? partes[1]
  return `/${lang}${partes.length ? `/${partes.join('/')}` : ''}${resto}` || '/'
}

/** El final de una dirección con slug, en inglés: `slugEnIngles('funciones', 'plantillas')` → `templates`. */
export const slugEnIngles = (seccion: string, slug: string) => ruta('en', `/${seccion}/${slug}`).split('/').slice(3).join('/')

/** Y al revés: `slugEnEspanol('features', 'templates')` → `plantillas`. */
export const slugEnEspanol = (seccion: string, slug: string) => internaDesdeIngles(`/${seccion}/${slug}`).split('/').slice(2).join('/')

/** Al revés: de una dirección pública en inglés (sin el /en) a la ruta interna en español. */
export function internaDesdeIngles(camino: string): string {
  const partes = camino.split('/').filter(Boolean)
  if (partes[0] === 'features' && partes[1]) partes[1] = FUNCIONES_EN[partes[1]] ?? partes[1]
  if (partes[0] === 'docs' && partes.length > 1) partes.splice(1, partes.length - 1, ...(DOCUMENTACION_EN[partes.slice(1).join('/')] ?? partes.slice(1).join('/')).split('/'))
  if (partes[0] === 'tutorials' && partes[1]) partes[1] = TUTORIALES_EN[partes[1]] ?? partes[1]
  if (partes[0]) partes[0] = SECCIONES_EN[partes[0]] ?? partes[0]
  return `/${partes.join('/')}`
}

/** Direcciones en inglés sin /en que piden las tiendas de aplicaciones (/privacy…): su ruta interna. */
export function internaDeAtajo(camino: string): string | null {
  const partes = camino.split('/').filter(Boolean)
  if (partes.length !== 1) return null
  if (partes[0] === 'privacy-policy') return '/privacidad'
  const es = SECCIONES_EN[partes[0]]
  return es && es !== 'funciones' ? `/${es}` : null
}
