// Usar una plantilla: abrir «Plantillas», elegir una, cambiar uno de sus textos y reproducirla.
import { empezar } from './grabador.mjs'

const t = await empezar('usar-una-plantilla')
const { p } = t

await t.pausa(800)
await t.marca('plantillas')
await t.clic(p.getByRole('button', { name: 'Plantillas', exact: true }))
await t.pausa(1500)
await t.marca('elegir')
await t.clic(p.getByRole('button', { name: 'Abrir «Plantilla: producto y oferta»' }), { espera: 2500 })
// Cierra el aviso de que la letra necesita internet: tapa el panel de la derecha.
const cerrarAviso = async () => {
  const x = p.getByRole('button', { name: 'Cerrar aviso' })
  if (await x.count()) await t.clic(x.first(), { espera: 300 })
}
await p.getByText('Sin conexión').waitFor({ timeout: 15000 }).catch(() => {})
await t.pausa(600)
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
// Después de grabar se aceleró ×4 el tramo de 10 a 14,8 s (la plantilla cargada con el visor en negro):
// ffmpeg trim/concat con setpts=(PTS-STARTPTS)/4 y las marcas siguientes restadas 3,6 s en el .json.
await t.terminar({ portada: 33 })
