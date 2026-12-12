// Cámara: añadir un movimiento de «Cámaras» (dolly), cambiar el lente y comparar un plano cerrado con uno abierto.
import { empezar } from './grabador.mjs'

const t = await empezar('camara-3d')
const { p } = t
const reproducir = p.getByRole('button', { name: 'Reproducir o pausar' })
const boton = (nombre) => p.getByRole('button', { name: nombre, exact: true }).first()
const pestana = (nombre) => p.getByRole('tab', { name: nombre, exact: true }).first()

await t.pausa(800)
await t.marca('importar')
await t.importar(p.getByRole('button', { name: 'Importar', exact: true }).first(), ['Villa.mp4'])
await t.pausa(1500)
await t.marca('abrir')
await t.clic(boton('Cámaras'), { espera: 1500 })
await t.mover([200, 400], 800)
await t.pausa(1200)
await t.marca('movimiento')
await t.clic(pestana('Movimientos'), { espera: 1500 })
await t.clic(boton('Dolly: acercarse'), { espera: 2200 })
await t.marca('lente')
// La cámara entra en una pista y queda elegida: a la derecha, su lente (24 a 135 mm) y su posición.
await t.mover([1420, 250], 900)
await t.pausa(1200)
await t.clic(p.getByRole('button', { name: '85', exact: true }).first(), { espera: 1800 })
await t.marca('reproducir')
await t.clic([160, 676], { espera: 600 })
await t.clic(reproducir, { espera: 5000 })
await t.clic(reproducir, { espera: 800 })
await t.marca('angular')
// Se vuelve a elegir la cámara en su pista (encima del video) y 24 mm abre el plano: se ve más casa y más jardín.
await t.clic([250, 710], { espera: 1200 })
await t.clic(p.getByRole('button', { name: '24', exact: true }).first(), { espera: 1800 })
await t.clic([160, 676], { espera: 600 })
await t.clic(reproducir, { espera: 5000 })
await t.clic(reproducir, { espera: 800 })
await t.terminar({ portada: 26 })
