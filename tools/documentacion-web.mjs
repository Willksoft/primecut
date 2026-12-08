// Lleva toda la documentación a la web (primecutpro.vercel.app/docs): la ayuda de la aplicación (ui/src/model/help.ts),
// el manual (README), la guía de la biblioteca y los packs, los plugins, cómo contribuir y las guías para IA.
// Escribe web/lib/documentacion-generada.ts, que la web lee al construirse, y CHANGELOG.md desde web/lib/novedades.ts.
// Uso: node tools/documentacion-web.mjs   (o «npm run docs:web» en la raíz). Vuelve a ejecutarlo al cambiar la ayuda o una guía.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, posix, relative } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const REPOSITORIO = 'https://github.com/Willksoft/primecut'
const out = join(root, 'web', 'lib', 'documentacion-generada.ts')

const { HELP } = await import(pathToFileURL(join(root, 'ui', 'src', 'model', 'help.ts')).href)
const { versiones } = await import(pathToFileURL(join(root, 'web', 'lib', 'novedades.ts')).href)
const comprobar = process.argv.includes('--comprobar')

// El registro de cambios (CHANGELOG.md) sale de las mismas «Novedades» que la web y el aviso de versiones.
const registro = join(root, 'CHANGELOG.md')
const cambios = [
  '# Registro de cambios',
  '',
  'Lo nuevo de cada versión de Prime Cut Pro, de la más nueva a la más vieja. Se genera desde `web/lib/novedades.ts`',
  '(`npm run docs:web`): para añadir un cambio, escríbelo ahí, no aquí.',
  '',
  ...versiones.flatMap((v) => [`## ${v.numero}${v.fecha ? ` — ${v.fecha}` : ' — en preparación'}`, '', ...v.cambios.map((c) => `- ${c}`), '']),
].join('\n')
if (comprobar) {
  const antes = existsSync(registro) ? readFileSync(registro, 'utf8').replace(/\r/g, '') : ''
  if (antes !== cambios) {
    console.error('CHANGELOG.md no está al día: ejecuta «npm run docs:web» y súbelo.')
    process.exit(1)
  }
} else writeFileSync(registro, cambios)

const slug = (text) =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

/** Las guías en markdown que van a la web, por grupos. «desarrollo.md» es interna y no va. */
const SKILL = 'agent/skills/primecut'
const guias = [
  { archivo: 'README.md', slug: 'manual', grupo: 'usar', titulo: 'Manual de Prime Cut Pro', resumen: 'Todo lo que hace la aplicación, módulo a módulo: descargar, editar, exportar, atajos y requisitos.' },
  { archivo: 'docs/BIBLIOTECA.md', slug: 'biblioteca', grupo: 'crear', resumen: 'Packs de textos, efectos, transiciones, animaciones y sonidos; plugins; LUTs. Crear, compartir, instalar y usar.' },
  { archivo: `${SKILL}/plugins.md`, slug: 'plugins', grupo: 'crear', resumen: 'El formato de un plugin (.pcp): ajustes, acciones, condiciones, instalar y compartir.' },
  { archivo: 'docs/PROGRAMAR.md', slug: 'programar', grupo: 'crear', resumen: 'Cómo se crea todo con código, con ejemplos: videos, textos animados, efectos, transiciones, piezas, materiales, cámaras y plugins.' },
  { archivo: `${SKILL}/ampliar.md`, slug: 'ampliar', grupo: 'crear', resumen: 'Añadir de serie efectos, transiciones, piezas, materiales y proyectos listos, con código.' },
  { archivo: 'CHANGELOG.md', slug: 'cambios', grupo: 'usar', titulo: 'Registro de cambios', resumen: 'Lo nuevo de cada versión, de la más nueva a la más vieja.' },
  { archivo: 'CONTRIBUTING.md', slug: 'contribuir', grupo: 'crear', resumen: 'Cómo colaborar en el código abierto (MIT): preparar el equipo, comprobar y enviar cambios.' },
  { archivo: 'GUIA-PARA-IA.md', slug: 'ia', grupo: 'ia', resumen: 'Por dónde entra cualquier IA: MCP, consola, la ventana abierta, el navegador o el agente de la aplicación.' },
  { archivo: 'ui/public/agentes.md', slug: 'navegador', grupo: 'ia', resumen: 'La aplicación entera servida a un navegador para una IA, con window.primecut.' },
  ...readdirSync(join(root, SKILL))
    .filter((f) => f.endsWith('.md') && f !== 'desarrollo.md' && f !== 'plugins.md' && f !== 'ampliar.md')
    .sort((a, b) => (a === 'SKILL.md' ? -1 : b === 'SKILL.md' ? 1 : a.localeCompare(b)))
    .map((f) => ({ archivo: `${SKILL}/${f}`, slug: `agentes-${slug(f.replace(/\.md$/, ''))}`, grupo: 'agentes', resumen: '' })),
]

const porArchivo = new Map(guias.map((g) => [g.archivo, g.slug]))

/** Los enlaces relativos del repositorio: a su página de la web si la tiene; si no, al archivo en GitHub. */
function enlaces(markdown, archivo) {
  return markdown.replace(/\]\(([^)\s]+)\)/g, (todo, destino) => {
    if (/^(https?:|mailto:|#)/.test(destino)) return todo
    const [ruta, ancla] = destino.split('#')
    const completa = posix.normalize(posix.join(posix.dirname(archivo), ruta))
    const propia = porArchivo.get(completa)
    if (propia) return `](/docs/${propia}${ancla ? `#${ancla}` : ''})`
    if (completa.startsWith('..')) return todo
    return `](${REPOSITORIO}/blob/main/${completa}${ancla ? `#${ancla}` : ''})`
  })
}

const paginas = guias.map((g) => {
  let texto = readFileSync(join(root, g.archivo), 'utf8').replace(/^﻿/, '').replace(/\r/g, '')
  // Sin la cabecera de la skill («---» con su nombre y descripción).
  texto = texto.replace(/^---\n[\s\S]*?\n---\n+/, '')
  const titulo = g.titulo ?? (texto.match(/^#\s+(.+)$/m)?.[1] ?? g.slug).replace(/[*`]/g, '').trim()
  // El título va en la cabecera de la página: el cuerpo empieza después.
  texto = texto.replace(/^#\s+.+\n+/, '')
  const primera = texto.split('\n\n').find((p) => p && !p.startsWith('#') && !p.startsWith('|') && !p.startsWith('>') && !p.startsWith('```'))
  const resumen = g.resumen || (primera ?? '').replace(/[*`[\]]/g, '').replace(/\(([^)]*)\)/g, '').replace(/\s+/g, ' ').slice(0, 180)
  return { slug: g.slug, grupo: g.grupo, titulo, resumen, fuente: g.archivo, markdown: enlaces(texto, g.archivo).trim() }
})

const ayuda = HELP.map((seccion) => ({
  slug: `ayuda-${slug(seccion.name)}`,
  nombre: seccion.name,
  temas: seccion.topics.map((t) => ({ ...t, ancla: slug(t.title) })),
}))

const cabecera = `// Generado por tools/documentacion-web.mjs desde la ayuda de la aplicación y las guías del repositorio: no lo edites a mano.\n`
const cuerpo = `${cabecera}import type { Ayuda, Pagina } from './documentacion'\n\nexport const AYUDA: Ayuda[] = ${JSON.stringify(ayuda, null, 2)}\n\nexport const PAGINAS: Pagina[] = ${JSON.stringify(paginas, null, 2)}\n`
// Con «--comprobar» no escribe: falla si la web se quedó atrás (lo usa la comprobación de GitHub).
if (comprobar) {
  const antes = existsSync(out) ? readFileSync(out, 'utf8').replace(/\r/g, '') : ''
  if (antes !== cuerpo) {
    console.error('La documentación de la web no está al día: ejecuta «npm run docs:web» y súbela.')
    process.exit(1)
  }
  console.log('La documentación de la web está al día.')
  process.exit(0)
}
writeFileSync(out, cuerpo)
console.log(`${relative(root, out)}: ${ayuda.reduce((n, s) => n + s.temas.length, 0)} temas de ayuda en ${ayuda.length} secciones y ${paginas.length} guías.`)
