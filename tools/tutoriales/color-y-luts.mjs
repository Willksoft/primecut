// Color y LUTs: importar un clip, aplicar un LUT de «LUTs», comparar antes y después y ajustar su intensidad.
import { empezar } from './grabador.mjs'

const t = await empezar('color-y-luts')
const { p } = t

await t.pausa(800)
await t.marca('importar')
await t.importar(p.getByRole('button', { name: 'Importar', exact: true }).first(), ['Paisaje.mp4'])
await t.pausa(1500)
await t.marca('abrir')
await t.clic(p.getByRole('button', { name: 'LUTs', exact: true }), { espera: 1800 })
await t.pausa(600)
await t.marca('categoria')
await t.clic(p.getByRole('tab', { name: 'Viaje', exact: true }), { espera: 1800 })
await t.pausa(600)
await t.marca('aplicar')
await t.clic(p.getByRole('button', { name: 'Lago turquesa', exact: true }), { espera: 2200 })
await t.marca('comparar')
// Antes: «Original» quita el LUT; después: se vuelve a elegir.
await t.clic(p.getByRole('button', { name: 'Original', exact: true }).first(), { espera: 2200 })
await t.clic(p.getByRole('button', { name: 'Lago turquesa', exact: true }), { espera: 2200 })
await t.marca('intensidad')
// El deslizador de intensidad del LUT, arriba del panel: del 100 % a la mitad, más o menos.
const caja = await p.locator('input[type=range]').first().boundingBox()
await t.arrastrar([caja.x + caja.width - 2, caja.y + caja.height / 2], [caja.x + caja.width * 0.5, caja.y + caja.height / 2], 1400)
await t.pausa(2000)
await t.terminar({ portada: 20 })
