// Usar una plantilla: abrir «Plantillas», elegir una, cambiar uno de sus textos y reproducirla.
import { empezar } from './grabador.mjs'

const t = await empezar('usar-una-plantilla')
const { p } = t

await t.pausa(800)
await t.marca('plantillas')
await t.clic(p.getByRole('button', { name: 'Plantillas', exact: true }), { espera: 0 })
// El panel tarda unos segundos en abrir la primera vez: esa espera se queda en medio segundo.
await t.acortar(() => p.getByRole('button', { name: 'Abrir «Plantilla: producto y oferta»' }).waitFor({ timeout: 20000 }), 0.5)
await t.pausa(1500)
await t.marca('elegir')
await t.clic(p.getByRole('button', { name: 'Abrir «Plantilla: producto y oferta»' }), { espera: 0 })
// Cierra el aviso de que la letra necesita internet: tapa el panel de la derecha.
const cerrarAviso = async () => {
  const x = p.getByRole('button', { name: 'Cerrar aviso' })
  if (await x.count()) await t.clic(x.first(), { espera: 300 })
}
// Mientras la plantilla carga, el visor está en negro: en el video esa espera se queda en un segundo.
await t.acortar(async () => {
  await p.waitForTimeout(2500)
  await p.getByText('Sin conexión').waitFor({ timeout: 15000 }).catch(() => {
    // Con internet no sale el aviso: basta con haber esperado a que cargue.
  })
}, 1.5)
await cerrarAviso()
await t.marca('texto')
// Lleva el cursor de reproducción a la última parte y elige su texto.
await t.clic([1160, 470])
await t.clic([1180, 825])
await t.pausa(800)
const caja = p.locator('textarea').first()
await t.clic(caja)
// Selecciona todo el texto de la línea (Ctrl+A quitaría el foco del cuadro) y escribe el nuevo.
await t.tecla('Shift+Home', 300)
await t.escribir('Oferta de verano', 80)
await t.pausa(1200)
await cerrarAviso()
await t.pausa(800)
await t.marca('reproducir')
await cerrarAviso()
await t.clic([1125, 470], { espera: 300 })
await t.clic(p.getByRole('button', { name: 'Reproducir o pausar' }), { espera: 5500 })
// La plantilla termina sola y se queda en su último cuadro.
await t.pausa(500)
await t.terminar({ portada: 33 })
