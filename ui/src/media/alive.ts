/**
 * Que ninguna pieza se quede quieta: después de entrar sigue flotando y, cada poco, la cruza un
 * brillo. Se elige en «Mientras está». Lo usan el visor, las miniaturas y la exportación.
 */
import type { Size } from '../model/compose'
import type { Title } from '../model/title'
import { alVolverGrafica } from './grafica.ts'

type G = OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D

const clamp = (v: number) => Math.max(0, Math.min(1, v))

/** Los que ocupan el cuadro de lado a lado: si se movieran se verían sus bordes. */
const EDGE_TO_EDGE = new Set([
  'car-full', 'car-zoomthrough', 'car-glass-viewer', 'car-parallax', 'car-diagonal', 'car-doublestrip', 'car-vertical', 'car-marquee',
  'car-filmroll', 'car-strip', 'car-wave', 'mo-splitreveal', 'low-ticker', 'low-corner', 'prod-flashsale', 'frame', 'border', 'sunburst',
])

/** Cada cuánto pasa el brillo y cuánto tarda en cruzar, en segundos. */
const EVERY = 2.8
const CROSS = 0.9

let scratch: OffscreenCanvas | null = null
alVolverGrafica(() => (scratch = null))

export function alive(g: G, title: Title, size: Size, t: number, draw: (target: G) => void): void {
  const graphic = title.graphic!
  // Las escenas, textos, clics, formas y cortinas ya llevan su propio movimiento; los widgets, como en el teléfono, quietos.
  const mode = graphic.loop ?? (/^(sc|tx|tf|cl|mf|ct|sub|map|ms|cal|ag|se|ar|ib|bd|wf|cd|pc|sz|gl|fm|dk|pn|mu|on|nv|wg)-/.test(graphic.kind) ? 'quieto' : 'vivo')
  if (mode === 'quieto') return draw(g)
  // Entra poco a poco para no pelearse con la animación de entrada.
  const ramp = clamp((t - 0.5) / 0.8)
  const u = Math.min(size.height, size.width * 1.2) / 1000
  const x = title.x * size.width
  const y = title.y * size.height
  const move = (c: G) => {
    const camera = ['camara', 'retira', 'paneo', 'orbita', 'punto', 'mano', 'latido'].includes(mode)
    if ((!ramp && !camera) || (EDGE_TO_EDGE.has(graphic.kind) && !camera) || mode === 'brillo') return
    c.translate(x, y)
    if (mode === 'camara') {
      // Se acerca sin parar y frena: como un travelling.
      const s = 1 + 0.16 * (1 - Math.exp(-t / 2.6))
      c.scale(s, s)
      c.translate(0, -10 * u * Math.sin(t * 0.7))
    } else if (mode === 'retira') {
      // Empieza muy cerca y se retira rápido, para frenar despacio.
      const s = 1 + 0.75 * Math.exp(-t / 0.55)
      c.scale(s, s)
    } else if (mode === 'paneo') {
      c.scale(1.18, 1.18)
      c.translate(Math.sin(t * 0.9) * 90 * u, Math.sin(t * 0.55) * 26 * u)
    } else if (mode === 'orbita') {
      c.rotate(Math.sin(t * 0.8) * 0.045)
      c.transform(1, Math.sin(t * 0.8) * 0.02, -Math.sin(t * 0.8) * 0.05, 1, 0, 0)
      c.scale(1.07, 1.07)
    } else if (mode === 'punto') {
      // Cada pocos segundos entra de golpe a un detalle y vuelve.
      const cycle = t % 3.6
      const into = cycle < 1.2 ? 0 : cycle < 1.8 ? 1 - 2 ** (-10 * ((cycle - 1.2) / 0.6)) : cycle < 2.8 ? 1 : 2 ** (-10 * ((cycle - 2.8) / 0.8))
      const s = 1 + 0.55 * into
      const side = Math.floor(t / 3.6) % 2 ? 1 : -1
      c.translate(-side * 150 * u * into, 60 * u * into)
      c.scale(s, s)
    } else if (mode === 'mano') {
      c.translate((Math.sin(t * 2.3) + 0.5 * Math.sin(t * 5.1)) * 7 * u, (Math.cos(t * 1.9) + 0.5 * Math.sin(t * 4.3)) * 6 * u)
      c.rotate((Math.sin(t * 1.4) + 0.4 * Math.sin(t * 3.7)) * 0.006)
      c.scale(1.04, 1.04)
    } else if (mode === 'latido') {
      // Un golpe seco cada poco, que se deshace enseguida.
      const s = 1 + 0.13 * Math.exp(-((t % 1.4) / 1.4) * 11)
      c.scale(s, s)
    } else if (mode === 'flotar') c.translate(0, Math.sin(t * 1.8) * 18 * u * ramp)
    else if (mode === 'latir') {
      const s = 1 + 0.06 * ramp * Math.max(0, Math.sin(t * 4.6)) ** 3
      c.scale(s, s)
    } else if (mode === 'balanceo') c.rotate(Math.sin(t * 2) * 0.05 * ramp)
    else if (mode === 'rebote') c.translate(0, -Math.abs(Math.sin(t * 3.2)) * 34 * u * ramp)
    else {
      // Vivo: un poco de todo, sin llamar la atención.
      c.translate(0, Math.sin(t * 1.7) * 9 * u * ramp)
      c.rotate(Math.sin(t * 1.15) * 0.008 * ramp)
      const s = 1 + 0.016 * Math.sin(t * 2.3) * ramp
      c.scale(s, s)
    }
    c.translate(-x, -y)
  }
  const into = t % EVERY
  const shine = (mode === 'vivo' || mode === 'brillo') && t > 1 && into < CROSS
  if (!shine) {
    g.save()
    move(g)
    draw(g)
    g.restore()
    return
  }
  // El brillo solo cae sobre lo dibujado: se pinta aparte y se recorta a su silueta.
  if (!scratch || scratch.width !== size.width || scratch.height !== size.height) scratch = new OffscreenCanvas(size.width, size.height)
  const o = scratch.getContext('2d')!
  o.reset()
  o.save()
  move(o)
  draw(o)
  o.restore()
  o.setTransform(1, 0, 0, 1, 0, 0)
  o.globalCompositeOperation = 'source-atop'
  const at = size.width * (-0.35 + (into / CROSS) * 1.7)
  const half = size.width * 0.13
  const light = o.createLinearGradient(at - half, 0, at + half, half * 0.8)
  light.addColorStop(0, 'rgba(255,255,255,0)')
  light.addColorStop(0.5, 'rgba(255,255,255,0.34)')
  light.addColorStop(1, 'rgba(255,255,255,0)')
  o.fillStyle = light
  o.fillRect(0, 0, size.width, size.height)
  g.drawImage(scratch, 0, 0)
}
