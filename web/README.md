# Web de Prime Cut Pro

Sitio de descarga y presentación de Prime Cut Pro, hecho con Next.js (App Router) y pensado para SEO: metadatos por
página, Open Graph generado, `sitemap.xml`, `robots.txt`, `llms.txt`, manifest y datos estructurados JSON-LD
(SoftwareApplication, VideoObject con capítulos, FAQPage, BreadcrumbList, Organization y WebSite).

## Trabajar

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # compila como en producción
npm run lint
```

## Configuración (variables de entorno)

| Variable | Para qué |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Dominio final, p. ej. `https://primecut.app`. Sin ella usa el dominio de producción de Vercel. |
| `NEXT_PUBLIC_DESCARGA_URL` | Enlace del instalador normal. Mientras falte, los botones llevan a `/descargar`. |
| `NEXT_PUBLIC_DESCARGA_COMPLETA_URL` | Enlace del instalador completo (con FFmpeg). |

Los datos que cambian con cada versión (número de versión, tamaño del instalador, la promo y sus capítulos) están en
`lib/sitio.ts`. Los textos de funciones y preguntas, en `lib/contenido.ts`.

## Imágenes y video

- `capturas/`: fotos de la aplicación (ver `capturas/LEEME.md`).
- `public/media/promo.mp4` y `promo-poster.jpg`: la promo de la portada. Si la cambias, ajusta `segundos` y
  `capitulos` de `sitio.promo` en `lib/sitio.ts`.

## Vercel

Proyecto con **Root Directory** `web`. El framework se detecta solo.
