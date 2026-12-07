import type { MetadataRoute } from 'next'
import { absoluta, sitio } from '@/lib/sitio'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/' }],
    sitemap: absoluta('/sitemap.xml'),
    host: sitio.url,
  }
}
