// Un video encima de otro: subir un clip a la pista de encima, hacerlo pequeño, llevarlo a una esquina y reproducir.
import { empezar } from './grabador.mjs'

const t = await empezar('video-encima')
const { p } = t
const reproducir = p.getByRole('button', { name: 'Reproducir o pausar' })
const boton = (nombre) => p.getByRole('button', { name: nombre, exact: true }).first()

/** Mueve un deslizador de la derecha hasta `valor`, arrastrando su tirador como una persona. */
async function deslizar(control, valor, ms = 1400) {
  await control.evaluate((e) => e.scrollIntoView({ block: 'center' }))
  const caja = await control.boundingBox()
  const [desde, hasta] = await control.evaluate((e, v) => {
    const min = Number(e.min || 0)
    const max = Number(e.max || 100)
    return [(Number(e.value) - min) / (max - min), (v - min) / (max - min)]
  }, valor)
  const y = caja.y + caja.height / 2
  await t.arrastrar([caja.x + caja.width * desde, y], [caja.x + caja.width * hasta, y], ms)
}

await t.pausa(800)
await t.marca('importar')
await t.importar(p.getByRole('button', { name: 'Importar', exact: true }).first(), ['Perrito.mp4', 'Gatito.mp4'])
await t.pausa(1500)
await t.marca('subir')
// El segundo clip (el gatito) se arrastra desde la pista principal a «Pista 1», encima del perrito y desde el principio.
await t.arrastrar([600, 768], [172, 710], 1600)
await t.pausa(1800)
await t.marca('tamano')
// Con el gatito elegido, «Escala» en «Transformar» lo hace más pequeño: deja ver el video de debajo.
await t.mover(boton('Transformar'), 800)
await t.pausa(800)
await deslizar(p.locator('input[type=range]').first(), 45)
await t.pausa(1500)
await t.marca('esquina')
await t.clic(boton('Arriba a la derecha'), { espera: 1800 })
await t.clic(boton('Abajo a la izquierda'), { espera: 1800 })
await t.marca('animar')
// Para que no aparezca de golpe: una entrada del módulo Animaciones.
await t.clic(p.getByRole('button', { name: 'Animaciones', exact: true }).first(), { espera: 1500 })
await t.clic(p.getByText('Entra girando', { exact: true }).first(), { espera: 1500 })
await t.marca('reproducir')
await t.clic([160, 676], { espera: 600 })
await t.clic(reproducir, { espera: 6000 })
await t.clic(reproducir, { espera: 800 })
await t.terminar({ portada: 51 })
