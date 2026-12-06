/**
 * Pruebas de las pantallas grabadas: la zona que cambia, sus cortes, el decorado quieto en trozos, la
 * caja de los rótulos al estilo de Instagram y lo que el borrador deja fuera. Sin FFmpeg: todo sobre
 * cuadros pintados a mano.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { decorPieces, stillFrame, textHole } from './borrador-pantalla.ts'
import { fitsScreen, wordLike } from './borrador.ts'
import { collapseCuts, longestRun, zoneCrop, zoneOfActivity } from './pantalla.ts'
import { boxBehind, type Cuadros } from './rastreo.ts'

type Rgb = [number, number, number]

/** Unos cuadros pintados por `paint(x, y, cuadro)`, con x e y de 0 a 1. */
function framesOf(width: number, height: number, paint: (x: number, y: number, i: number) => Rgb, count = 1): Cuadros {
  const size = width * height * 3
  const data = Buffer.alloc(size * count)
  for (let i = 0; i < count; i++)
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) data.set(paint((x + 0.5) / width, (y + 0.5) / height, i), i * size + (y * width + x) * 3)
  return { fps: 1, width, height, aspect: width / height, frame: { x0: 0, y0: 0, cw: 1, ch: 1, cropWidth: width, cropHeight: height, fullHeight: height }, data, count }
}

const BLUE: Rgb = [0, 0, 230]
const DARK: Rgb = [10, 10, 30]
const WHITE: Rgb = [255, 255, 255]
const inside = (x: number, y: number, x0: number, y0: number, x1: number, y1: number) => x >= x0 && x < x1 && y >= y0 && y < y1

test('el tramo más largo perdona un hueco de una celda', () => {
  assert.deepEqual(longestRun([0, 0.5, 0.5, 0, 0.5, 0, 0, 0.5]), [1, 4])
  assert.deepEqual(longestRun([0, 0, 0]), [0, -1])
  assert.deepEqual(longestRun([0.3, 0.3]), [0, 1])
})

test('la zona que cambia: la de una pantalla dentro de un decorado quieto, y nada si cambia todo o nada', () => {
  const lado = 64
  const activity = Float64Array.from({ length: lado * lado }, (_, j) => (inside(j % lado, Math.floor(j / lado), 8, 16, 57, 41) ? 20 : 0.5))
  const zona = zoneOfActivity(activity, lado)
  assert.ok(zona)
  assert.deepEqual([zona.x, zona.y, zona.ancho, zona.alto], [0.125, 0.25, 0.766, 0.391])
  assert.ok(zona.dentro > zona.fuera * 10)
  assert.equal(zoneOfActivity(new Float64Array(lado * lado).fill(10), lado), undefined, 'todo cambia: es el video entero')
  assert.equal(zoneOfActivity(new Float64Array(lado * lado).fill(1), lado), undefined, 'casi nada cambia')
})

test('los cortes seguidos cuentan como uno y el recorte no se sale del cuadro', () => {
  assert.deepEqual(collapseCuts([5.1, 1, 1.1, 1.15, 3, 5]), [1, 3, 5])
  assert.equal(zoneCrop({ x: 0.1, y: 0.2, ancho: 0.95, alto: 0.3, dentro: 0, fuera: 0 }), '0.1,0.2,0.9,0.3')
})

test('la imagen quieta es la mediana de cada píxel', () => {
  const levels = [10, 200, 30]
  const still = stillFrame(framesOf(8, 8, (_x, _y, i) => [levels[i], levels[i], levels[i]], 3))
  assert.equal(still.count, 1)
  assert.equal(still.data.length, 8 * 8 * 3)
  assert.ok(still.data.every((v) => v === 30))
})

test('el decorado en trozos: una franja por color, un cartel aparte y lo de los huecos no cuenta', () => {
  // Pared azul arriba, mesa oscura abajo y un cartel blanco en la pared.
  const scene = framesOf(64, 128, (x, y) => (inside(x, y, 0.25, 0.25, 0.75, 0.3125) ? WHITE : y < 0.5 ? BLUE : DARK))
  const pieces = decorPieces(scene, [])
  const white = pieces.find((p) => p.color === '#ffffff')
  assert.ok(white, JSON.stringify(pieces))
  assert.deepEqual([white.x0, white.x1, white.y0, white.y1], [0.25, 0.75, 0.25, 0.313])
  const dark = pieces.find((p) => p.color === '#0a0a1e')
  assert.ok(dark)
  assert.deepEqual([dark.x0, dark.x1, dark.y0, dark.y1], [0, 1, 0.5, 1])
  assert.equal(pieces[0], dark, 'el mayor va primero')
  // Con el cartel en un hueco (su caja la pone el rótulo) la pared es una sola franja azul.
  const holed = decorPieces(scene, [{ x0: 0.2, y0: 0.2, x1: 0.8, y1: 0.35 }])
  assert.equal(holed.length, 2, JSON.stringify(holed))
  assert.deepEqual(holed.map((p) => p.color).sort(), ['#0000e6', '#0a0a1e'])
  // Un degradado de arriba abajo sale en franjas enteras, las grandes con sus dos colores.
  const fading = decorPieces(framesOf(32, 64, (_x, y) => [0, 0, Math.round(100 + 120 * y)]), [])
  assert.ok(fading.every((p) => p.x0 === 0 && p.x1 === 1), JSON.stringify(fading))
  assert.ok(fading.filter((p) => p.color2).length >= 2, JSON.stringify(fading))
})

test('el hueco de un rótulo fijo lleva el margen de su caja', () => {
  assert.deepEqual(textHole({ x: 0.5, y: 0.2, ancho: 0.3, alto: 0.04 }, 0.5), { x0: 0.16, x1: 0.84, y0: 0.164, y1: 0.236 })
})

test('la caja de un rótulo al estilo de Instagram se ve; un rótulo sobre una franja o sin caja, no', () => {
  // Letra negra en rayas sobre una caja blanca algo más ancha que el texto, en una pared azul.
  const letters = (x: number, y: number) => inside(x, y, 0.35, 0.45, 0.65, 0.55) && Math.floor(x * 200) % 4 === 0
  const text = { x: 0.5, y: 0.5, ancho: 0.6, alto: 0.1 }
  const boxed = framesOf(200, 100, (x, y) => (letters(x, y) ? [0, 0, 0] : inside(x, y, 0.33, 0.4, 0.67, 0.6) ? WHITE : BLUE))
  assert.equal(boxBehind(boxed, 0, text), '#ffffff')
  const band = framesOf(200, 100, (x, y) => (letters(x, y) ? [0, 0, 0] : inside(x, y, 0, 0.4, 1, 0.6) ? WHITE : BLUE))
  assert.equal(boxBehind(band, 0, text), undefined)
  const plain = framesOf(200, 100, (x, y) => (letters(x, y) ? WHITE : BLUE))
  assert.equal(boxBehind(plain, 0, text), undefined)
})

test('en una pantalla grabada solo valen las figuras de dentro, y fuera de ella solo los rótulos que son palabras', () => {
  const zona = { x: 0.1, y: 0.3, ancho: 0.8, alto: 0.3 }
  const aspect = 0.5625
  assert.equal(fitsScreen({ clase: 'forma', x: 0.5, y: 0.45, ancho: 0.2, alto: 0.1 }, zona, aspect), true)
  assert.equal(fitsScreen({ clase: 'forma', x: 0.5, y: 0.1, ancho: 0.55, alto: 0.2 }, zona, aspect), false, 'la luz de la pantalla en la pared')
  assert.equal(fitsScreen({ clase: 'forma', x: 0.5, y: 0.3, ancho: 0.2, alto: 0.1 }, zona, aspect), false, 'cruza el borde')
  assert.equal(fitsScreen({ clase: 'mancha', x: 0.5, y: 0.45, ancho: 0.2, alto: 0.1 }, zona, aspect), false, 'el grano de la cámara')
  assert.equal(wordLike('Aeaaa'), false)
  assert.equal(wordLike('Seconds.'), true)
  assert.equal(wordLike('Él día'), true)
})
