// Añade una letra a las que trae la aplicación (las variantes que usan los proyectos listos y que el catálogo no
// tiene: Inter Display fina, una «l» con cola…). Copia el archivo a ui/public/letras/<id>.woff2 y lo apunta en
// ui/src/model/letras-incluidas.json. El id es el mismo que da `biblioteca importarLetra` (sha-256 del archivo), así
// que una capa vale igual con la letra incluida que con la importada.
//
//   node tools/letras/incluir-letra.mjs "Inter Display ExtraLight Cola.woff2" --peso 200 \
//     --origen "Inter 4 (OFL): opsz 32, wght 200, cv05 congelado; DgiCZtVyj1s"
//
// Saca la letra con agent/utilidades/congelar-fuente.py (ejes y rasgos fijados, solo latín, .woff2). Escribe el
// «fuente» que va en las capas: own:<id>:<peso>:<nombre>.
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, dirname, extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const CARPETA = join(RAIZ, 'ui', 'public', 'letras')
const INDICE = join(RAIZ, 'ui', 'src', 'model', 'letras-incluidas.json')

function salir(mensaje) {
  console.error(mensaje)
  process.exit(1)
}

const args = process.argv.slice(2)
const opcion = (nombre) => {
  const i = args.indexOf(`--${nombre}`)
  return i >= 0 ? args[i + 1] : undefined
}
const archivo = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!archivo || !existsSync(archivo)) salir('Uso: node tools/letras/incluir-letra.mjs <letra.woff2> --peso 200 [--nombre "…"] --origen "…"')
if (extname(archivo).toLowerCase() !== '.woff2') salir('Solo .woff2 (pesa menos): sácala con agent/utilidades/congelar-fuente.py --salida x.woff2.')
const peso = Number(opcion('peso'))
if (!Number.isInteger(peso) || peso < 100 || peso > 900 || peso % 100) salir('«--peso» es 100, 200… 900: el de la capa que la usa.')
const origen = opcion('origen')
if (!origen) salir('«--origen»: de qué letra sale, con qué ejes y rasgos, su licencia y qué proyecto la usa.')
const nombre = (opcion('nombre') ?? basename(archivo, extname(archivo))).trim()

const bytes = readFileSync(archivo)
if (bytes.subarray(0, 4).toString('latin1') !== 'wOF2') salir('Ese archivo no es un .woff2 de verdad.')
const id = createHash('sha256').update(bytes).digest('hex').slice(0, 16)
mkdirSync(CARPETA, { recursive: true })
copyFileSync(archivo, join(CARPETA, `${id}.woff2`))

const lista = existsSync(INDICE) ? JSON.parse(readFileSync(INDICE, 'utf8')) : []
const sigue = lista.filter((f) => f.id !== id)
sigue.push({ id, name: nombre, weight: peso, origen })
sigue.sort((a, b) => a.name.localeCompare(b.name, 'es'))
writeFileSync(INDICE, `${JSON.stringify(sigue, null, 2)}\n`)
console.log(`Incluida: ui/public/letras/${id}.woff2 (${Math.round(bytes.length / 1024)} KB)`)
console.log(`fuente: own:${id}:${peso}:${nombre}`)
