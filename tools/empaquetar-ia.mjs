// La parte para IA que viaja con la aplicación instalada: la consola y el servidor MCP, y el harness de la pantalla «Agente», cada uno en un solo
// archivo (sin el código fuente ni paquetes), y las guías. Node no va: la aplicación lo descarga la primera vez que hace
// falta (NodeRuntime.cs). Lo llama publicar.cmd.
//
//   node tools/empaquetar-ia.mjs <carpeta de la aplicación>
import { cpSync, mkdirSync, statSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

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
for (const name of ['primecut.mjs', 'harness.mjs']) console.log(`Parte para IA: ${join(out, name)} (${Math.round(statSync(join(out, name)).size / 1024)} KB)`)
