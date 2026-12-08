import type { MetadataRoute } from 'next'
import { funciones } from '@/lib/contenido'
import { idiomas } from '@/lib/i18n'
import { ruta } from '@/lib/rutas'
import { absoluta } from '@/lib/sitio'
import { capturas } from '@/lib/capturas'
import { medioDe } from '@/lib/medios'
import { slugs } from '@/lib/documentacion'
import { tutoriales } from '@/lib/tutoriales'

/** Fecha de la última revisión del contenido; cámbiala al publicar cambios grandes. */
const revisado = new Date('2026-12-08')

type Entrada = { interna: string; frecuencia: MetadataRoute.Sitemap[number]['changeFrequency']; prioridad: number; imagen?: string }

const paginas: Entrada[] = [
  { interna: '/', frecuencia: 'weekly', prioridad: 1, imagen: capturas.interfaz.src },
  { interna: '/descargar', frecuencia: 'weekly', prioridad: 0.9 },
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
  ...slugs.map((slug) => ({ interna: `/documentacion/${slug}`, frecuencia: 'weekly' as const, prioridad: slug.startsWith('ia/') ? 0.3 : 0.5 })),
]

/** Cada página en los dos idiomas, y cada una dice cuál es su versión en el otro. */
export default function sitemap(): MetadataRoute.Sitemap {
  return paginas.flatMap((p) =>
    idiomas.map((lang) => ({
      url: absoluta(ruta(lang, p.interna)),
      lastModified: revisado,
      changeFrequency: p.frecuencia,
      priority: p.prioridad,
      alternates: { languages: Object.fromEntries(idiomas.map((otro) => [otro, absoluta(ruta(otro, p.interna))])) },
      ...(p.imagen ? { images: [absoluta(p.imagen)] } : {}),
    })),
  )
}
