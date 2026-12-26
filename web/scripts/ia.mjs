/**
 * Lo que se descarga en la página «Conecta tu IA»: cada skill en un ZIP (con sus guías) y en un .md para copiarla, y la
 * extensión de Claude de escritorio (.mcpb, que es un ZIP). Sale siempre de agent/, así que no se guarda en git: se
 * genera antes de `next dev` y de `next build`, en public/ia/.
 */
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { crc32, deflateRawSync } from 'node:zlib'

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const AGENTE = path.resolve(WEB, '../agent')
const SALIDA = path.join(WEB, 'public/ia')
export const SKILLS = ['primecut', 'primecut-en', 'promo-primecut', 'promo-primecut-en']
/** Son para quien tiene el código: no van. */
const INTERNAS = ['ampliar.md', 'desarrollo.md']

// Sin BOM y con \n: el ZIP sale igual en Windows que al publicar.
const texto = (archivo) => Buffer.from(readFileSync(archivo, 'utf8').replace(/^﻿/, '').replace(/\r\n/g, '\n'))

/** Un ZIP con los archivos dados ({ruta: contenido}), todos con la misma fecha. */
function zip(archivos) {
  const FECHA = ((2026 - 1980) << 9) | (1 << 5) | 1
  const partes = []
  const indice = []
  let desde = 0
  for (const [ruta, contenido] of Object.entries(archivos)) {
    const nombre = Buffer.from(ruta)
    const comprimido = deflateRawSync(contenido, { level: 9 })
    // Versión 2.0, nombres en UTF-8 (0x0800), método 8 (deflate).
    const comun = Buffer.alloc(26)
    comun.writeUInt16LE(20, 0)
    comun.writeUInt16LE(0x0800, 2)
    comun.writeUInt16LE(8, 4)
    comun.writeUInt16LE(0, 6)
    comun.writeUInt16LE(FECHA, 8)
    comun.writeUInt32LE(crc32(contenido), 10)
    comun.writeUInt32LE(comprimido.length, 14)
    comun.writeUInt32LE(contenido.length, 18)
    comun.writeUInt16LE(nombre.length, 22)
    partes.push(Buffer.from('PK\x03\x04', 'latin1'), comun, nombre, comprimido)
    const cola = Buffer.alloc(14)
    cola.writeUInt32LE(desde, 10)
    indice.push(Buffer.from('PK\x01\x02\x14\x00', 'latin1'), comun, cola, nombre)
    desde += 4 + comun.length + nombre.length + comprimido.length
  }
  const tabla = Buffer.concat(indice)
  const fin = Buffer.alloc(22)
  fin.write('PK\x05\x06', 0, 'latin1')
  const total = Object.keys(archivos).length
  fin.writeUInt16LE(total, 8)
  fin.writeUInt16LE(total, 10)
  fin.writeUInt32LE(tabla.length, 12)
  fin.writeUInt32LE(desde, 16)
  return Buffer.concat([...partes, tabla, fin])
}

rmSync(SALIDA, { recursive: true, force: true })
mkdirSync(SALIDA, { recursive: true })

for (const skill of SKILLS) {
  const carpeta = path.join(AGENTE, 'skills', skill)
  const archivos = {}
  for (const archivo of readdirSync(carpeta).sort()) if (archivo.endsWith('.md') && !INTERNAS.includes(archivo)) archivos[`${skill}/${archivo}`] = texto(path.join(carpeta, archivo))
  writeFileSync(path.join(SALIDA, `${skill}.zip`), zip(archivos))
  writeFileSync(path.join(SALIDA, `${skill}.md`), archivos[`${skill}/SKILL.md`])
}

const extension = path.join(AGENTE, 'extension-claude')
writeFileSync(
  path.join(SALIDA, 'prime-cut-pro.mcpb'),
  zip({
    'manifest.json': texto(path.join(extension, 'manifest.json')),
    'server/index.js': texto(path.join(extension, 'server/index.js')),
    'icon.png': readFileSync(path.join(WEB, 'app/icon.png')),
  }),
)
console.log(`Para la IA: ${SKILLS.length} skills y la extensión de Claude en public/ia.`)
