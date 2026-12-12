// Sonido de un clip: bajar el volumen, poner fundidos de entrada y salida, mejorar la voz y separar el audio.
import { empezar } from './grabador.mjs'

const t = await empezar('volumen-y-fundidos')
const { p } = t
const reproducir = p.getByRole('button', { name: 'Reproducir o pausar' })
const boton = (nombre) => p.getByRole('button', { name: nombre, exact: true }).first()
const pestana = (nombre) => p.getByRole('tab', { name: nombre, exact: true }).first()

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
/** Los deslizadores de la sección «Sonido», en orden: volumen, balance, fundido de entrada y de salida. */
const sonido = (n) => p.locator('section, div').filter({ has: boton('Sonido') }).last().locator('input[type=range]').nth(n)

await t.pausa(800)
await t.marca('importar')
await t.importar(p.getByRole('button', { name: 'Importar', exact: true }).first(), ['Podcast.mp4', 'Mono.mp4'])
await t.pausa(1500)
await t.marca('elegir')
await t.clic([360, 768], { espera: 1200 })
await t.mover(boton('Sonido'), 900)
await t.pausa(1200)
await t.marca('volumen')
await deslizar(sonido(0), 70)
await t.pausa(1200)
await t.marca('fundidos')
await deslizar(sonido(2), 1)
await t.pausa(900)
await deslizar(sonido(3), 1)
await t.pausa(1200)
await t.marca('mejorar')
// «Mejorar» limpia la voz: quita ruido y la iguala. «Voz y EQ» tiene más.
await t.clic(pestana('Mejorar'), { espera: 1500 })
await t.mover([1420, 420], 900)
await t.pausa(2200)
await t.clic(pestana('Volumen'), { espera: 1200 })
await t.marca('separar')
// Separar el audio lo pasa a su propia pista, debajo: así se recorta o se mueve aparte.
await t.clic(boton('Separar audio (D)'), { espera: 2500 })
await t.mover([400, 830], 900)
await t.pausa(1500)
await t.marca('reproducir')
await t.clic([160, 676], { espera: 600 })
await t.clic(reproducir, { espera: 7000 })
await t.clic(reproducir, { espera: 800 })
await t.terminar({ portada: 22 })
