// Animar la entrada y la salida: poner una foto en la línea de tiempo, elegir una animación de entrada y otra de salida y reproducir.
import { empezar } from './grabador.mjs'

const t = await empezar('animar-entrada-y-salida')
const { p } = t
const reproducir = p.getByRole('button', { name: 'Reproducir o pausar' })

await t.pausa(800)
await t.marca('foto')
await t.importar(p.getByRole('button', { name: 'Importar', exact: true }).first(), ['Retrato.webp'])
await t.pausa(900)
// La foto queda en la pista principal y seleccionada: se ven sus ajustes a la derecha.
await t.marca('animaciones')
await t.clic(p.getByRole('button', { name: 'Animaciones', exact: true }).first())
await t.pausa(1000)
await t.marca('entrada')
// «Al entrar» ya está activo. Se elige una animación y la foto la recibe al momento.
await t.clic(p.getByText('Entra girando', { exact: true }).first())
await t.pausa(200)
await t.marca('ver-entrada')
await t.clic(p.getByRole('button', { name: 'Reproducir o pausar' }), { espera: 2500 })
await t.clic(reproducir, { espera: 800 })
await t.marca('salida')
await t.clic(p.getByText('Al salir', { exact: true }).first())
await t.pausa(600)
await t.clic(p.getByText('Se va girando', { exact: true }).first())
await t.pausa(600)
await t.marca('ver-salida')
// Se coloca la cabeza de reproducción poco antes del final de la foto (en la regla, a los 4 s).
await t.clic([454, 676], { espera: 800 })
await t.clic(reproducir, { espera: 3000 })
await t.pausa(500)
await t.terminar({ portada: 20 })
