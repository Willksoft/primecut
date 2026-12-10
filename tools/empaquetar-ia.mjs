// La parte para IA que viaja con la aplicación instalada: la consola y el servidor MCP, y el harness de la pantalla «Agente», cada uno en un solo
// archivo (sin el código fuente ni paquetes), las guías y el Node oficial que los mueve, para que
// quien instale no tenga que descargar nada. Lo llama publicar.cmd.
//
//   node tools/empaquetar-ia.mjs <carpeta de la aplicación> [--sin-node]
//
// El Node que se incluye es el que ejecuta este script (o PRIMECUT_NODE=<ruta>) y tiene que ser el
// oficial 24.17.0: se comprueba su huella. La licencia completa de Node va con él: se toma de
// PRIMECUT_NODE_LICENSE, de tools/licencias/Node-LICENSE.txt o se baja de GitHub (y se guarda ahí).
import { createHash } from 'node:crypto'
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const NODE_VERSION = 'v24.17.0'
/** De https://nodejs.org/dist/v24.17.0/SHASUMS256.txt (win-x64/node.exe); la misma que usa la aplicación. */
const NODE_SHA256 = 'c6335d08331c23d68b9f2b18adb102002d76ef150b47248e954c507e0d033664'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const app = resolve(process.argv[2] ?? join(root, 'app'))
const out = join(app, 'agent')
const { build } = await import(pathToFileURL(join(root, 'ui', 'node_modules', 'vite', 'dist', 'node', 'index.js')).href)

mkdirSync(out, { recursive: true })
// La consola y el MCP (primecut.mjs) y el harness de la pantalla «Agente» (harness.mjs), cada uno en un archivo.
for (const [entry, name] of [[join(root, 'agent', 'bundle.ts'), 'primecut.mjs'], [join(root, 'agent', 'harness', 'bundle.ts'), 'harness.mjs']])
  await build({
    configFile: false,
    root,
    logLevel: 'warn',
    publicDir: false,
    // Todo va en un archivo: ninguno de sus trozos es «el que se ejecutó».
    define: { 'import.meta.main': 'false' },
    ssr: { noExternal: true },
    build: {
      ssr: entry,
      outDir: out,
      emptyOutDir: false,
      target: 'node24',
      minify: true,
      rollupOptions: { output: { entryFileNames: name, codeSplitting: false } },
    },
  })
for (const skill of ['primecut', 'promo-primecut', 'promo-primecut-en'])
  cpSync(join(root, 'agent', 'skills', skill, 'SKILL.md'), join(out, 'skills', skill, 'SKILL.md'))
// Las guías de uso también viajan (la skill y primecut_guia las piden por su nombre): estándares de calidad, lecciones (prompt maestro y
// errores ya cometidos), formato del archivo y qué hacer si algo falla. «ampliar» y «desarrollo» son para quien tiene el código: no van.
export const GUIDES = readdirSync(join(root, 'agent', 'skills', 'primecut')).filter((f) => f.endsWith('.md') && !['SKILL.md', 'ampliar.md', 'desarrollo.md'].includes(f))
for (const guide of GUIDES) cpSync(join(root, 'agent', 'skills', 'primecut', guide), join(out, 'skills', 'primecut', guide))
// La skill en inglés (PRIMECUT_IDIOMA=en): su SKILL.md y las guías traducidas.
for (const guide of readdirSync(join(root, 'agent', 'skills', 'primecut-en')).filter((f) => f === 'SKILL.md' || GUIDES.includes(f)))
  cpSync(join(root, 'agent', 'skills', 'primecut-en', guide), join(out, 'skills', 'primecut-en', guide))
// La ayuda para identificar tipografías (necesita Python con Pillow y numpy; es opcional).
mkdirSync(join(out, 'utilidades'), { recursive: true })
cpSync(join(root, 'agent', 'utilidades', 'comparar-fuentes.py'), join(out, 'utilidades', 'comparar-fuentes.py'))
if (!process.argv.includes('--sin-node')) {
  const node = process.env.PRIMECUT_NODE || process.execPath
  const hash = createHash('sha256').update(readFileSync(node)).digest('hex')
  if (hash !== NODE_SHA256) {
    console.error(`El Node de ${node} no es el oficial ${NODE_VERSION} para Windows (huella distinta).`)
    console.error(`Instálalo desde https://nodejs.org/dist/${NODE_VERSION}/ o indica otro con PRIMECUT_NODE=<ruta del node.exe>.`)
    process.exit(1)
  }
  const target = join(app, 'node')
  mkdirSync(target, { recursive: true })
  copyFileSync(node, join(target, 'node.exe'))
  const cached = join(root, 'tools', 'licencias', 'Node-LICENSE.txt')
  const given = process.env.PRIMECUT_NODE_LICENSE
  if (given) copyFileSync(given, join(target, 'LICENSE.txt'))
  else {
    if (!existsSync(cached)) {
      const url = `https://raw.githubusercontent.com/nodejs/node/${NODE_VERSION}/LICENSE`
      const answer = await fetch(url)
      if (!answer.ok) throw new Error(`No pude bajar la licencia de Node (${url}). Guárdala en ${cached}.`)
      mkdirSync(dirname(cached), { recursive: true })
      writeFileSync(cached, await answer.text())
    }
    copyFileSync(cached, join(target, 'LICENSE.txt'))
  }
  console.log(`Node ${NODE_VERSION} incluido en ${target}`)
}
for (const name of ['primecut.mjs', 'harness.mjs']) console.log(`Parte para IA: ${join(out, name)} (${Math.round(statSync(join(out, name)).size / 1024)} KB)`)
