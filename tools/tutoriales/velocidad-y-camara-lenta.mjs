// Velocidad: un clip a cámara lenta (0,5×), otro acelerado (2×), la velocidad por curva y verlo todo seguido.
import { empezar } from './grabador.mjs'

const t = await empezar('velocidad-y-camara-lenta')
const { p } = t
const reproducir = p.getByRole('button', { name: 'Reproducir o pausar' })
const boton = (nombre) => p.getByRole('button', { name: nombre, exact: true }).first()

await t.pausa(800)
await t.marca('importar')
await t.importar(p.getByRole('button', { name: 'Importar', exact: true }).first(), ['Moto.mp4', 'Avestruz.mp4'])
await t.pausa(1500)
await t.marca('lenta')
// El último clip importado (el avestruz) queda elegido: su velocidad está en la sección «Velocidad» de la derecha.
await t.mover(boton('Velocidad'), 900)
await t.pausa(1200)
await t.clic(boton('0.5×'), { espera: 1800 })
await t.marca('ver-lenta')
await t.clic(boton('Ajustar a la ventana (Mayús+Z)'), { espera: 1200 })
await t.clic([160, 676], { espera: 500 })
await t.clic(boton('Corte siguiente'), { espera: 600 })
await t.clic(reproducir, { espera: 5500 })
await t.clic(reproducir, { espera: 800 })
await t.marca('rapida')
// El primer clip, el de la moto, al doble de velocidad.
await t.clic([240, 768], { espera: 1200 })
await t.clic(boton('2×'), { espera: 1800 })
await t.marca('curva')
// «Curva» cambia la velocidad dentro del clip: lento al principio y rápido al final, por ejemplo.
await t.clic(p.getByRole('tab', { name: 'Curva', exact: true }).first(), { espera: 1500 })
await t.mover([1420, 420], 900)
await t.pausa(2500)
await t.clic(p.getByRole('tab', { name: 'Normal', exact: true }).first(), { espera: 1200 })
await t.marca('todo')
await t.clic(boton('Ajustar a la ventana (Mayús+Z)'), { espera: 1200 })
await t.clic([160, 676], { espera: 500 })
await t.clic(reproducir, { espera: 9000 })
await t.clic(reproducir, { espera: 800 })
await t.terminar({ portada: 20 })
