// Formato vertical: importar un clip, pasar el proyecto a 9:16, usar la distribución «Reels» y rellenar el cuadro.
import { empezar } from './grabador.mjs'

const t = await empezar('formato-vertical')
const { p } = t

await t.pausa(800)
await t.marca('importar')
await t.importar(p.getByRole('button', { name: 'Importar', exact: true }).first(), ['Entrevista.mp4'])
await t.pausa(1200)
await t.marca('formato')
// El menú de formato está encima del visor, ahora en «Original».
await t.clic(p.getByLabel('Formato del proyecto'), { espera: 900 })
await t.pausa(500)
await t.marca('vertical')
await t.clic(p.getByText('9:16', { exact: true }).first())
await t.pausa(1800)
await t.marca('distribucion')
await t.clic(p.getByRole('button', { name: /Distribución/ }), { espera: 1200 })
await t.clic(p.getByText(/^Reels\s*Visor vertical/).first())
await t.pausa(1800)
await t.marca('rellenar')
await t.clic(p.getByRole('button', { name: 'Rellenar', exact: true }))
await t.pausa(1800)
await t.marca('reproducir')
await t.clic(p.getByRole('button', { name: 'Reproducir o pausar' }), { espera: 4000 })
await t.clic(p.getByRole('button', { name: 'Reproducir o pausar' }), { espera: 800 })
await t.terminar({ portada: 14 })
