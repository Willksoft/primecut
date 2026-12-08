// Texto animado: abrir «Texto», añadir un texto animado, cambiar lo que dice y su tamaño, y reproducirlo.
import { empezar } from './grabador.mjs'

const t = await empezar('texto-animado')
const { p } = t

await t.pausa(800)
await t.marca('texto')
await t.clic(p.getByRole('button', { name: 'Texto', exact: true }))
await t.pausa(900)
await t.marca('animado')
await t.clic(p.getByText('Animados', { exact: true }))
await t.pausa(900)
await t.clic(p.getByRole('button', { name: 'Error', exact: true }), { espera: 2500 })
await t.marca('escribir')
const caja = p.locator('textarea').first()
await t.clic(caja)
// Selecciona la línea (Ctrl+A quitaría el foco del cuadro) y escribe el texto nuevo.
await t.tecla('Shift+Home', 300)
await t.escribir('Gran apertura', 90)
await t.pausa(1500)
await t.marca('tamano')
// Arrastra el deslizador «Tamaño» para ver cómo cambia el texto en la vista previa.
await t.arrastrar([1478, 384], [1405, 384], 1300)
await t.pausa(1500)
await t.arrastrar([1405, 384], [1445, 384], 900)
await t.pausa(1500)
await t.marca('reproducir')
await t.clic(p.getByRole('button', { name: 'Reproducir o pausar' }), { espera: 2600 })
await t.clic(p.getByRole('button', { name: 'Reproducir o pausar' }), { espera: 800 })
await t.terminar({ portada: 22 })
