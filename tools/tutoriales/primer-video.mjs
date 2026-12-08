// Tu primer video: importar tres clips, verlos en la pista principal y reproducir.
import { empezar } from './grabador.mjs'

const t = await empezar('primer-video')
const { p } = t

await t.pausa(800)
await t.marca('importar')
await t.importar(p.getByRole('button', { name: 'Importar', exact: true }).first(), ['Entrevista.mp4', 'Cafeteria.mp4', 'Producto.mp4'])
await t.pausa(1200)
await t.marca('timeline')
// Recorre los clips de la pista principal para enseñar que entraron en orden.
await t.mover([300, 768])
await t.mover([700, 768], 1400)
await t.mover([1050, 768], 1200)
await t.pausa(600)
await t.marca('reproducir')
await t.clic(p.getByRole('button', { name: 'Reproducir o pausar' }), { espera: 6500 })
await t.clic(p.getByRole('button', { name: 'Reproducir o pausar' }), { espera: 600 })
await t.marca('exportar')
await t.mover(p.getByRole('button', { name: 'Exportar' }))
await t.pausa(1500)
await t.terminar({ portada: 6 })
