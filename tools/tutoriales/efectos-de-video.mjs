// Efectos de video: elegir un clip, ponerle dos efectos de «Efectos», verlos en «Efectos puestos» y darle otro al segundo clip.
import { empezar } from './grabador.mjs'

const t = await empezar('efectos-de-video')
const { p } = t
const reproducir = p.getByRole('button', { name: 'Reproducir o pausar' })
const pestana = (nombre) => p.getByRole('tab', { name: nombre, exact: true }).first()
const efecto = (nombre) => p.getByRole('button', { name: nombre, exact: true }).first()

await t.pausa(800)
await t.marca('importar')
await t.importar(p.getByRole('button', { name: 'Importar', exact: true }).first(), ['Luchador.mp4', 'Wok.mp4'])
await t.pausa(1200)
await t.marca('elegir')
// Los efectos van al clip elegido: primero el del guerrero, en la pista principal.
await t.clic([360, 768], { espera: 1200 })
await t.marca('abrir')
await t.clic(p.getByRole('button', { name: 'Efectos', exact: true }).first(), { espera: 1500 })
await t.mover([200, 330], 800)
await t.pausa(1500)
await t.marca('luz')
await t.clic(pestana('Luz'), { espera: 1500 })
await t.clic(efecto('Discoteca'), { espera: 2800 })
await t.marca('glitch')
await t.clic(pestana('Glitch'), { espera: 1500 })
await t.clic(efecto('VHS'), { espera: 2800 })
await t.marca('puestos')
// A la derecha, «Efectos puestos» lista lo que lleva el clip: se pueden apagar, ordenar o quitar.
await t.clic(p.getByRole('button', { name: 'Efectos puestos' }).first(), { espera: 1500 })
await t.mover([1420, 230], 900)
await t.pausa(2500)
await t.marca('reproducir')
await t.clic([160, 676], { espera: 600 })
await t.clic(reproducir, { espera: 5000 })
await t.clic(reproducir, { espera: 800 })
await t.marca('segundo')
// El segundo clip, el del wok, con un efecto de cine.
await t.clic([800, 768], { espera: 1200 })
await t.clic(pestana('Cine'), { espera: 1500 })
await t.clic(efecto('Película antigua'), { espera: 2500 })
await t.clic([590, 676], { espera: 600 })
await t.clic(reproducir, { espera: 5000 })
await t.clic(reproducir, { espera: 800 })
await t.terminar({ portada: 54 })
