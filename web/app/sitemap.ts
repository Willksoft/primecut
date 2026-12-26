import type { MetadataRoute } from 'next'
import { funciones } from '@/lib/contenido'
import { idiomas } from '@/lib/i18n'
import { ruta } from '@/lib/rutas'
import { absoluta } from '@/lib/sitio'
import { capturas } from '@/lib/capturas'
import { medioDe } from '@/lib/medios'
import { pagina, slugs } from '@/lib/documentacion'
import { tutoriales } from '@/lib/tutoriales'
import { versiones } from '@/lib/novedades'

/** La fecha de la última versión publicada: sube sola al sacar una versión con fecha en novedades. */
const revisado = new Date(versiones.find((v) => v.fecha)?.fecha ?? '2026-12-09')

type Entrada = {
  interna: string
  frecuencia: MetadataRoute.Sitemap[number]['changeFrequency']
  prioridad: number
  imagen?: string
  /** Si no está en todos los idiomas. */
  idiomas?: readonly (typeof idiomas)[number][]
}

const paginas: Entrada[] = [
  { interna: '/', frecuencia: 'weekly', prioridad: 1, imagen: capturas.interfaz.src },
  { interna: '/descargar', frecuencia: 'weekly', prioridad: 0.9 },
  { interna: '/conectar', frecuencia: 'monthly', prioridad: 0.8 },
  { interna: '/funciones', frecuencia: 'monthly', prioridad: 0.8 },
  ...funciones.map((f) => ({ interna: `/funciones/${f.slug}`, frecuencia: 'monthly' as const, prioridad: 0.7, imagen: medioDe(f.slug).poster })),
  { interna: '/preguntas', frecuencia: 'monthly', prioridad: 0.6 },
  { interna: '/novedades', frecuencia: 'weekly', prioridad: 0.5 },
  { interna: '/soporte', frecuencia: 'monthly', prioridad: 0.5 },
  { interna: '/contacto', frecuencia: 'yearly', prioridad: 0.4 },
  { interna: '/privacidad', frecuencia: 'yearly', prioridad: 0.3 },
  { interna: '/terminos', frecuencia: 'yearly', prioridad: 0.3 },
  { interna: '/tutoriales', frecuencia: 'monthly', prioridad: 0.7 },
  ...tutoriales.map((t) => ({ interna: `/tutoriales/${t.slug}`, frecuencia: 'monthly' as const, prioridad: 0.6, imagen: t.portada })),
  { interna: '/documentacion', frecuencia: 'weekly', prioridad: 0.6 },
  ...slugs.map((slug) => ({
    interna: `/documentacion/${slug}`,
    frecuencia: 'weekly' as const,
    prioridad: slug.startsWith('ia/') ? 0.3 : 0.5,
    // Una página de la documentación sin traducir solo existe (para el buscador) en español.
    idiomas: pagina(slug)?.en.idioma === 'en' ? idiomas : (['es'] as const),
  })),
]

export const dynamic = 'force-static'

/** Cada página en los idiomas en que de verdad existe, y cada una dice cuál es su versión en el otro. */
export default function sitemap(): MetadataRoute.Sitemap {
  return paginas.flatMap((p) => {
    const disponibles = p.idiomas ?? idiomas
    return disponibles.map((lang) => ({
      url: absoluta(ruta(lang, p.interna)),
      lastModified: revisado,
      changeFrequency: p.frecuencia,
      priority: p.prioridad,
      alternates: { languages: Object.fromEntries(disponibles.map((otro) => [otro, absoluta(ruta(otro, p.interna))])) },
      ...(p.imagen ? { images: [absoluta(p.imagen)] } : {}),
    }))
  })
}
