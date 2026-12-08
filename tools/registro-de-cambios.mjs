// Escribe CHANGELOG.md (español) y CHANGELOG.en.md (inglés) desde web/lib/novedades.ts y web/lib/en/novedades.ts: las
// mismas «Novedades» que enseña la web y que lee el aviso de versiones de la aplicación. Para apuntar un cambio, se
// escribe en los dos novedades.ts y se ejecuta esto: node tools/registro-de-cambios.mjs (o «npm run cambios»).
// Con «--comprobar» no escribe: falla si algún registro se quedó atrás (lo usa la comprobación de GitHub).
// La documentación de la web no hace falta generarla aquí: web/scripts/documentacion.mjs la arma al construir la web.
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const cargar = async (...partes) => (await import(pathToFileURL(join(root, 'web', 'lib', ...partes)).href)).versiones

const IDIOMAS = [
  {
    archivo: 'CHANGELOG.md',
    versiones: await cargar('novedades.ts'),
    titulo: '# Registro de cambios',
    idiomas: '*Español · [English](CHANGELOG.en.md)*',
    entrada: [
      'Lo nuevo de cada versión de Prime Cut Pro, de la más nueva a la más vieja. Se genera desde `web/lib/novedades.ts`',
      '(`npm run cambios`): para añadir un cambio, escríbelo ahí, no aquí.',
    ],
    preparacion: 'en preparación',
  },
  {
    archivo: 'CHANGELOG.en.md',
    versiones: await cargar('en', 'novedades.ts'),
    titulo: '# Changelog',
    idiomas: '*[Español](CHANGELOG.md) · English*',
    entrada: [
      "What's new in each version of Prime Cut Pro, newest first. Generated from `web/lib/en/novedades.ts`",
      '(`npm run cambios`): to add a change, write it there, not here.',
    ],
    preparacion: 'in preparation',
  },
]

const comprobar = process.argv.includes('--comprobar')
let atrasado = false
// La versión en inglés lleva la huella de la española, como las demás traducciones (web/scripts/documentacion.mjs).
const huella = (texto) => createHash('sha256').update(texto).digest('hex').slice(0, 12)
let espanol = ''
for (const idioma of IDIOMAS) {
  const ruta = join(root, idioma.archivo)
  const cuerpo = [
    idioma.titulo,
    '',
    idioma.idiomas,
    '',
    ...idioma.entrada,
    '',
    ...idioma.versiones.flatMap((v) => [`## ${v.numero} — ${v.fecha ?? idioma.preparacion}`, '', ...v.cambios.map((c) => `- ${c}`), '']),
  ].join('\n')
  const texto = espanol ? `<!-- fuente: CHANGELOG.md ${huella(espanol)} -->\n${cuerpo}` : cuerpo
  if (!espanol) espanol = cuerpo
  if (comprobar) {
    const antes = existsSync(ruta) ? readFileSync(ruta, 'utf8').replace(/\r/g, '') : ''
    if (antes !== texto) {
      console.error(`${idioma.archivo} no está al día: ejecuta «npm run cambios» y súbelo.`)
      atrasado = true
    }
  } else {
    writeFileSync(ruta, texto)
    console.log(`${idioma.archivo}: ${idioma.versiones.length} versiones.`)
  }
}
if (comprobar) {
  if (atrasado) process.exit(1)
  console.log('Los registros de cambios están al día.')
}
