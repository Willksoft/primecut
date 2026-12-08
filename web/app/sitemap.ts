import type { MetadataRoute } from 'next'
import { funciones } from '@/lib/contenido'
import { todasLasRutas } from '@/lib/documentacion'
import { absoluta } from '@/lib/sitio'
import { capturas } from '@/lib/capturas'

/** Fecha de la última revisión del contenido; cámbiala al publicar cambios grandes. */
const revisado = new Date('2026-12-08')

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: absoluta('/'), lastModified: revisado, changeFrequency: 'weekly', priority: 1, images: [absoluta(capturas.interfaz.src)] },
    { url: absoluta('/descargar'), lastModified: revisado, changeFrequency: 'weekly', priority: 0.9 },
    { url: absoluta('/funciones'), lastModified: revisado, changeFrequency: 'monthly', priority: 0.8 },
    ...funciones.map((f) => ({
      url: absoluta(`/funciones/${f.slug}`),
      lastModified: revisado,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
      images: [absoluta(capturas[f.captura].src)],
    })),
    { url: absoluta('/docs'), lastModified: revisado, changeFrequency: 'weekly', priority: 0.7 },
    ...todasLasRutas().map((slug) => ({ url: absoluta(`/docs/${slug}`), lastModified: revisado, changeFrequency: 'monthly' as const, priority: 0.5 })),
    { url: absoluta('/preguntas'), lastModified: revisado, changeFrequency: 'monthly', priority: 0.6 },
    { url: absoluta('/novedades'), lastModified: revisado, changeFrequency: 'weekly', priority: 0.5 },
    { url: absoluta('/soporte'), lastModified: revisado, changeFrequency: 'monthly', priority: 0.5 },
    { url: absoluta('/contacto'), lastModified: revisado, changeFrequency: 'yearly', priority: 0.4 },
    { url: absoluta('/privacidad'), lastModified: revisado, changeFrequency: 'yearly', priority: 0.3 },
    { url: absoluta('/terminos'), lastModified: revisado, changeFrequency: 'yearly', priority: 0.3 },
  ]
}
