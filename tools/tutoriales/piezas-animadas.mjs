// Piezas animadas: abrir «Gráficos», elegir una categoría, añadir una pieza, cambiar su texto y reproducirla.
import { empezar } from './grabador.mjs'

const t = await empezar('piezas-animadas')
const { p } = t

await t.pausa(800)
await t.marca('abrir')
await t.clic(p.getByRole('button', { name: 'Gráficos', exact: true }), { espera: 1800 })
// Enseña que hay muchas piezas recorriendo la lista.
await t.mover([200, 450], 600)
await t.pausa(600)
await t.marca('categoria')
await t.clic(p.getByRole('tab', { name: 'Notificaciones', exact: true }), { espera: 1800 })
await t.pausa(1200)
await t.marca('anadir')
await t.clic(p.getByRole('button', { name: 'Aviso que baja', exact: true }), { espera: 2500 })
await t.pausa(600)
await t.marca('texto')
// Coloca el cursor de reproducción donde el aviso ya se ve, para que el cambio se vea en el visor.
await t.clic([290, 636], { espera: 800 })
const texto = p.getByRole('textbox', { name: 'Texto de Aviso que baja' })
await t.clic(texto, { espera: 300 })
await texto.evaluate((e) => e.select())
await t.escribir('Lucía\n¡Tu pedido ya está listo!', 40)
await t.pausa(500)
await t.clic(p.getByRole('button', { name: 'Instagram' }).first(), { espera: 1200 })
await t.pausa(500)
await t.marca('reproducir')
await t.clic(p.getByRole('button', { name: 'Reproducir o pausar' }), { espera: 2200 })
await t.clic(p.getByRole('button', { name: 'Reproducir o pausar' }), { espera: 800 })
await t.terminar({ portada: 20 })
