/**
 * Prepara para Cloudflare Pages lo que deja `next build` en out/: cabeceras, qué pasa por functions/_middleware.ts y la
 * demo en /demo. Al final comprueba que estén todas las páginas del mapa del sitio; si falta algo, la web no se publica.
 */
import { existsSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { CONECTAR, COPIA, MEDIOS, SEGURIDAD } from '../lib/cabeceras.ts'
import { POR_TROZOS } from '../lib/trozos.ts'

const SALIDA = join(import.meta.dirname, '..', 'out')
const archivo = (...partes) => join(SALIDA, ...partes)
const escribir = (nombre, texto) => writeFileSync(archivo(nombre), `${texto}\n`)

// La demo responde en /demo, sin barra al final: es la dirección que enlaza todo el mundo.
renameSync(archivo('demo', 'index.html'), archivo('demo.html'))
escribir('_redirects', '/demo/index.html /demo 308')

const regla = (camino, cabeceras) => [camino, ...Object.entries(cabeceras).map(([clave, valor]) => `  ${clave}: ${valor}`)].join('\n')
escribir(
  '_headers',
  [
    regla('/*', SEGURIDAD),
    regla('https://:proyecto.pages.dev/*', COPIA),
    regla('https://:version.:proyecto.pages.dev/*', COPIA),
    regla('/conectar.ps1', CONECTAR),
    regla('/media/*', MEDIOS),
    // Llevan su huella en el nombre: si cambian, cambia la dirección.
    regla('/_next/static/*', { 'Cache-Control': 'public, max-age=31536000, immutable' }),
  ].join('\n\n'),
)

const archivos = readdirSync(SALIDA, { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile())
  .map((e) => join(e.parentPath, e.name))

// Cloudflare cambia los correos de las páginas por «[email protected]»; entre estas marcas los deja como están.
for (const f of archivos.filter((f) => f.endsWith('.html') && !f.endsWith('demo.html'))) {
  const html = readFileSync(f, 'utf8')
  writeFileSync(f, html.replace(/<body[^>]*>/, '$&<!--email_off-->').replace(/<\/body>(?![\s\S]*<\/body>)/, '<!--/email_off--></body>'))
}

// Por la función solo pasan las páginas y los videos, que se dan a trozos.
const extensiones = [...new Set(archivos.map((f) => f.match(/\.[a-z0-9]+$/i)?.[0]).filter((e) => e && e !== '.html' && !POR_TROZOS.includes(e)))].sort()
const exclude = ['/_next/*', '/og/*', ...extensiones.map((e) => `/*${e}`)]
escribir('_routes.json', JSON.stringify({ version: 1, include: ['/*'], exclude }, null, 2))

const fallos = []
if (exclude.length > 99) fallos.push(`_routes.json admite 100 reglas y hay ${exclude.length + 1}`)
if (archivos.length > 20_000) fallos.push(`Cloudflare Pages admite 20 000 archivos y hay ${archivos.length}`)
for (const f of archivos) if (statSync(f).size > 25 * 1024 * 1024) fallos.push(`Pasa de 25 MB: ${f}`)
const paginas = [...readFileSync(archivo('sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => decodeURIComponent(new URL(m[1]).pathname))
for (const p of [...paginas, '/404', '/demo']) if (!existsSync(archivo(p === '/' ? 'index.html' : `${p}.html`))) fallos.push(`Falta la página ${p}`)
for (const f of ['version.json', 'robots.txt', 'manifest.webmanifest', 'conectar.ps1', 'llms.txt', 'en/llms.txt', 'og/es.png', 'og/en.png']) if (!existsSync(archivo(f))) fallos.push(`Falta ${f}`)

if (fallos.length) {
  console.error(fallos.join('\n'))
  process.exit(1)
}
console.log(`Lista para Cloudflare Pages: ${paginas.length} páginas y ${archivos.length} archivos.`)
