/**
 * Saca de «Recreado.primecut» el proyecto listo de la aplicación («rv-recreado»): solo las capas propias
 * (textos, formas y capas de ajuste). Se quitan la toma de la persona y la voz original (los videos y el
 * sonido no caben en un proyecto listo ni van al repositorio), y las fotos ya son de la biblioteca (`muestra:`).
 *
 *   node RealtorVideo/generador/lista.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const aqui = dirname(fileURLToPath(import.meta.url))
const proyecto = resolve(aqui, '..', 'Recreado.primecut')
const destino = resolve(aqui, '..', '..', 'ui', 'src', 'model', 'instagram', 'rv-recreado.json')

const datos = JSON.parse(readFileSync(proyecto, 'utf8'))
const items = datos.items.filter((i) => typeof i.media === 'number' && i.media < 0)
const lista = { ...datos, media: [], items, name: 'Agente inmobiliaria' }
const texto = JSON.stringify(lista)
if (/[A-Za-z]:[\\/]|Users[\\/]/.test(texto)) throw new Error('Quedó una ruta del equipo en el proyecto listo.')
writeFileSync(destino, texto)
console.log(`${items.length} capas en ${destino}`)
