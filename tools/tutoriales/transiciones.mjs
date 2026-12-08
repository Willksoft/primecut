// Transiciones: importar dos clips, abrir «Transiciones», arrastrar una al corte entre los dos y reproducir.
import { empezar } from './grabador.mjs'

const t = await empezar('transiciones')
const { p } = t

await t.pausa(800)
await t.marca('importar')
await t.importar(p.getByRole('button', { name: 'Importar', exact: true }).first(), ['Entrevista.mp4', 'Cafeteria.mp4'])
await t.pausa(1000)
// El corte está donde acaba el primer clip y empieza el segundo.
await t.mover([582, 768], 1000)
await t.pausa(600)
await t.marca('abrir')
await t.clic(p.getByRole('button', { name: 'Transiciones', exact: true }), { espera: 1800 })
await t.mover([200, 330], 700)
await t.pausa(1200)
await t.marca('arrastrar')
await t.arrastrar(p.getByRole('button', { name: 'Zoom', exact: true }), [582, 768], 1400)
await t.pausa(1800)
await t.marca('reproducir')
// El cursor de reproducción un poco antes del corte, para ver cómo se pasa de un clip al otro.
await t.clic([510, 676], { espera: 700 })
await t.clic(p.getByRole('button', { name: 'Reproducir o pausar' }), { espera: 3800 })
await t.clic(p.getByRole('button', { name: 'Reproducir o pausar' }), { espera: 800 })
await t.terminar({ portada: 18 })
