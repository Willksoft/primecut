// Notificaciones animadas: sobre un vlog, poner un aviso de «Gráficos · Notificaciones», otro más tarde y reproducir.
import { empezar } from './grabador.mjs'

const t = await empezar('notificaciones-animadas')
const { p } = t
const reproducir = p.getByRole('button', { name: 'Reproducir o pausar' })
const boton = (nombre) => p.getByRole('button', { name: nombre, exact: true }).first()

await t.pausa(800)
await t.marca('importar')
await t.importar(p.getByRole('button', { name: 'Importar', exact: true }).first(), ['Vlog.mp4'])
await t.pausa(1500)
await t.marca('abrir')
await t.clic(boton('Gráficos'), { espera: 1500 })
await t.clic(p.getByRole('tab', { name: 'Notificaciones', exact: true }).first(), { espera: 1800 })
// Las fichas se mueven solas: así se ve cada pieza antes de ponerla.
await t.mover([110, 420], 900)
await t.pausa(1200)
await t.mover([290, 420], 700)
await t.pausa(1200)
await t.marca('poner')
await t.clic(boton('Aviso que baja'), { espera: 2200 })
await t.clic([160, 676], { espera: 600 })
await t.clic(reproducir, { espera: 4000 })
await t.clic(reproducir, { espera: 800 })
await t.marca('otro')
// Las piezas entran donde está el cursor de reproducción: a los 3 s, unos «me gusta».
await t.clic([368, 676], { espera: 800 })
await t.clic(boton('Me gusta con corazones'), { espera: 2200 })
await t.marca('reproducir')
await t.clic([160, 676], { espera: 600 })
await t.clic(reproducir, { espera: 6500 })
await t.clic(reproducir, { espera: 800 })
await t.terminar({ portada: 40 })
