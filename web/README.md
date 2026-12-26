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
| `NEXT_PUBLIC_SITE_URL` | Dominio final, p. ej. `https://primecut.app`. Sin ella usa `https://primecutpro.app` al publicar. |
| `NEXT_PUBLIC_DESCARGA_URL` | Enlace del instalador (lleva FFmpeg dentro). Mientras falte, los botones llevan a `/descargar`. |

Los datos que cambian con cada versión (número de versión, tamaño del instalador, la promo y sus capítulos) están en
`lib/sitio.ts`. Los textos de funciones y preguntas, en `lib/contenido.ts`.

## Imágenes y video

- `capturas/`: fotos de la aplicación (ver `capturas/LEEME.md`).
- `public/media/promo.mp4` y `promo-poster.jpg`: la promo de la portada. Si la cambias, ajusta `segundos` y
  `capitulos` de `sitio.promo` en `lib/sitio.ts`.

## Publicar

La web está en **Cloudflare Pages** (proyecto `primecutpro`): cada subida a `main` se construye y se publica sola.

| Ajuste | Valor |
|---|---|
| Carpeta | `web` |
| Comando | `npm run pages` |
| Salida | `out` |
| Variables | `NODE_VERSION=24` |

- Todas las páginas salen ya hechas (`output: 'export'`). `scripts/pages.mjs` les pone las cabeceras (`lib/cabeceras.ts`) y
  comprueba que no falte ninguna; si falta, no se publica.
- `functions/_middleware.ts` decide el idioma de quien llega (`lib/llegada.ts`) y da los videos a trozos (`lib/trozos.ts`), que es
  lo que piden Safari y los iPhone.
- Para volver a la versión anterior: en el proyecto de Pages, Deployments → Rollback.

En Vercel queda una copia (`primecutpro.vercel.app`): las versiones de la aplicación anteriores a la 1.9.0 buscan ahí las
nuevas, así que no se borra. Usa `proxy.ts` en lugar de la función.
