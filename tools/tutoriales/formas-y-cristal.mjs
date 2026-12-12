// Formas y materiales: poner una forma sobre un clip, darle movimiento y cristal líquido, y probar un acabado de «Materiales».
import { empezar } from './grabador.mjs'

const t = await empezar('formas-y-cristal')
const { p } = t
const reproducir = p.getByRole('button', { name: 'Reproducir o pausar' })
const boton = (nombre) => p.getByRole('button', { name: nombre, exact: true }).first()
/** Un desplegable de la derecha por una de sus opciones: el cursor va a él y se elige la opción. */
async function elegir(opcion, valor) {
  const lista = p.locator('select').filter({ has: p.locator('option', { hasText: opcion }) }).first()
  await t.clic(lista, { espera: 500 })
  await lista.selectOption({ label: valor })
  await t.pausa(1800)
}

await t.pausa(800)
await t.marca('importar')
await t.importar(p.getByRole('button', { name: 'Importar', exact: true }).first(), ['Cocina.mp4'])
await t.pausa(1500)
await t.marca('formas')
await t.clic(boton('Formas'), { espera: 1500 })
await t.mover([200, 400], 800)
await t.pausa(1200)
await t.clic(boton('Redondeado'), { espera: 2200 })
await t.marca('movimiento')
// La forma entra encima del clip, elegida: en «Color y borde» se cambia la figura, su color y cómo se mueve.
await elegir('Flota', 'Flota')
await t.marca('cristal')
// «Material y cristal» ya está abierta, debajo: su desplegable empieza en «Ninguno (color liso)».
await t.mover(boton('Material y cristal'), 900)
await t.pausa(800)
await elegir('Ninguno (color liso)', 'Cristal líquido')
await t.pausa(800)
await t.marca('materiales')
// Con la forma elegida, un material de «Materiales» se le aplica a ella.
await t.clic(boton('Materiales'), { espera: 1500 })
await t.mover([200, 400], 800)
await t.pausa(1000)
await t.clic(boton('Orbe de luz'), { espera: 2200 })
await t.marca('reproducir')
await t.clic([160, 676], { espera: 600 })
await t.clic(reproducir, { espera: 6000 })
await t.clic(reproducir, { espera: 800 })
await t.terminar({ portada: 36 })
