// Cortar y recortar: importar dos clips, dividir uno en el cursor (S) y borrar la parte que sobra (Supr).
import { empezar } from './grabador.mjs'

const t = await empezar('cortar-y-recortar')
const { p } = t

await t.pausa(800)
await t.marca('importar')
await t.importar(p.getByRole('button', { name: 'Importar', exact: true }).first(), ['Entrevista.mp4', 'Cafeteria.mp4'])
await t.pausa(1200)
await t.marca('cursor')
// Lleva el cursor de reproducción a la mitad del primer clip, en la regla de tiempo.
await t.clic([370, 676])
await t.pausa(1200)
await t.marca('dividir')
await t.clic(p.getByRole('button', { name: 'Dividir en el cursor (S)' }), { espera: 400 })
await t.mover([300, 768], 500)
await t.pausa(1200)
await t.marca('seleccionar')
// La parte de la derecha del primer clip es la que sobra.
await t.clic([480, 768])
await t.pausa(1200)
await t.marca('borrar')
await t.clic(p.getByRole('button', { name: 'Borrar (Supr)' }), { espera: 1500 })
await t.marca('resultado')
await t.clic([160, 676], { espera: 300 })
await t.clic(p.getByRole('button', { name: 'Reproducir o pausar' }), { espera: 5000 })
await t.clic(p.getByRole('button', { name: 'Reproducir o pausar' }), { espera: 600 })
await t.terminar({ portada: 12 })
