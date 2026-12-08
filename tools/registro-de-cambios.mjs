// Escribe CHANGELOG.md desde web/lib/novedades.ts: las mismas «Novedades» que enseña la web y que lee el aviso de
// versiones de la aplicación. Para apuntar un cambio, se escribe en novedades.ts (y su traducción en
// web/lib/en/novedades.ts) y se ejecuta esto: node tools/registro-de-cambios.mjs (o «npm run cambios» en la raíz).
// Con «--comprobar» no escribe: falla si CHANGELOG.md se quedó atrás (lo usa la comprobación de GitHub).
// La documentación de la web no hace falta generarla aquí: web/scripts/documentacion.mjs la arma al construir la web.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const registro = join(root, 'CHANGELOG.md')
const { versiones } = await import(pathToFileURL(join(root, 'web', 'lib', 'novedades.ts')).href)

const texto = [
  '# Registro de cambios',
  '',
  'Lo nuevo de cada versión de Prime Cut Pro, de la más nueva a la más vieja. Se genera desde `web/lib/novedades.ts`',
  '(`npm run cambios`): para añadir un cambio, escríbelo ahí, no aquí.',
  '',
  ...versiones.flatMap((v) => [`## ${v.numero}${v.fecha ? ` — ${v.fecha}` : ' — en preparación'}`, '', ...v.cambios.map((c) => `- ${c}`), '']),
].join('\n')

if (process.argv.includes('--comprobar')) {
  const antes = existsSync(registro) ? readFileSync(registro, 'utf8').replace(/\r/g, '') : ''
  if (antes !== texto) {
    console.error('CHANGELOG.md no está al día: ejecuta «npm run cambios» y súbelo.')
    process.exit(1)
  }
  console.log('CHANGELOG.md está al día.')
} else {
  writeFileSync(registro, texto)
  console.log(`CHANGELOG.md: ${versiones.length} versiones.`)
}
