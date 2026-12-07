import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compareLayout, measuredApart, type FallaDeForma, type Momento, type Rgb, type Vista } from './composicion.ts'
import { analyze, type Found } from './measure.ts'
import { joinRepeated, lengthFinding } from './review-referencia.ts'

const element = (x: number, y: number, ancho: number, alto: number, tipo: Found['tipo'] = 'circulo', color = '#3366cc'): Found => ({ n: 1, x, y, ancho, alto, colorMedio: color, colorDominante: color, esquinas: 0, tipo })
const grey: Rgb[] = Array.from({ length: 12 }, () => [233, 233, 233])
const dark: Rgb[] = Array.from({ length: 12 }, () => [3, 12, 20])
const view = (elementos: Found[], borde = grey): Vista => ({ elementos, borde })
const moment = (en: number, video: Vista, tuyo: Vista): Momento => ({ escena: 1, en, video, tuyo })

test('lo que está donde y como en el video no se cuenta', () => {
  const same = view([element(0.5, 0.5, 0.4, 0.4)])
  assert.deepEqual(compareLayout([moment(1, same, view([element(0.51, 0.5, 0.39, 0.4)]))], 1), [])
})

test('un tamaño distinto en dos momentos se junta en una sola diferencia', () => {
  const big = view([element(0.5, 0.5, 0.44, 0.44)])
  const small = view([element(0.56, 0.5, 0.17, 0.17)])
  const found = compareLayout([moment(1, big, small), moment(2, big, small)], 1)
  assert.equal(found.length, 1)
  assert.deepEqual([found[0].tipo, found[0].en], ['tamano', [1, 2]])
})

test('otro sitio, un hueco y un fondo distinto se dicen cada uno como es', () => {
  const found = compareLayout(
    [
      moment(
        1,
        view([element(0.2, 0.2, 0.2, 0.2), element(0.7, 0.8, 0.5, 0.1, 'tarjeta', '#cc2200')], dark),
        view([element(0.7, 0.2, 0.2, 0.2)]),
      ),
    ],
    1,
  )
  assert.deepEqual(found.map((f) => f.tipo).sort(), ['falta', 'fondo', 'sitio'])
})

test('ni las migas ni lo que llena el cuadro cuentan como elementos', () => {
  const video = view([element(0.5, 0.5, 1, 1, 'tarjeta'), element(0.1, 0.1, 0.05, 0.05)])
  assert.deepEqual(compareLayout([moment(1, video, view([]))], 1), [])
})

/** Un cuadro de 240 × 240 sobre gris muy claro, con un resplandor azul y, si se pide, una tarjeta encima. */
function frame(glow: boolean, card: [number, number, number] | undefined): Buffer {
  const side = 240
  const data = Buffer.alloc(side * side * 3)
  for (let y = 0; y < side; y++)
    for (let x = 0; x < side; x++) {
      const near = glow ? Math.exp(-((x - 120) ** 2 + (y - 130) ** 2) / (2 * 60 ** 2)) : 0
      let pixel = [248 - 40 * near, 248 - 30 * near, 250 - 5 * near]
      if (card && x >= 75 && x <= 165 && y >= 110 && y <= 150) pixel = card
      data.set(pixel.map(Math.round), (y * side + x) * 3)
    }
  return data
}
const whole = { x0: 0, y0: 0, cw: 1, ch: 1, cropWidth: 240, cropHeight: 240, fullHeight: 240 }

test('un resplandor sin filo se marca y lo que lleva encima se mide entero', () => {
  const { elementos } = analyze(frame(true, [30, 30, 32]), 240, 240, whole)
  const glow = elementos.find((e) => e.suave)
  assert.ok(glow, 'el resplandor va marcado')
  // La tarjeta va pegada al resplandor (es la misma mancha), pero sale dentro con su medida.
  const card = elementos.find((e) => e.dentroDe === glow.n && e.tipo === 'tarjeta')
  assert.ok(card && Math.abs(card.ancho - 0.38) < 0.02 && Math.abs(card.alto - 0.17) < 0.02, JSON.stringify(elementos))
  // Una tarjeta con filo, sin resplandor, no lleva la marca.
  assert.ok(analyze(frame(false, [30, 30, 32]), 240, 240, whole).elementos.every((e) => !e.suave))
})

test('el resplandor no cuenta en la composición, pero lo que va encima sí', () => {
  const glow = (x: number, y: number): Found => ({ ...element(x, y, 0.69, 0.54, 'circulo', '#dae5f6'), suave: true })
  const words = { ...element(0.5, 0.5, 0.25, 0.06, 'texto', '#191a1c'), n: 2, dentroDe: 1 }
  const video = view([glow(0.47, 0.52), words])
  // El tuyo está más abajo: no se avisa del sitio de una luz.
  assert.deepEqual(compareLayout([moment(1, video, view([glow(0.5, 0.72), { ...words, dentroDe: undefined }]))], 1), [])
  // Sin el texto, falta el texto (no el resplandor).
  const missing = compareLayout([moment(1, video, view([glow(0.5, 0.72)])), moment(2, video, view([glow(0.5, 0.72)]))], 1)
  assert.deepEqual(missing.map((f) => [f.tipo, f.video?.tipo]), [['falta', 'texto']])
})

test('un logo junto a su texto medido como una caja o como dos no es otro tamaño', () => {
  const icon = element(0.375, 0.5, 0.146, 0.133, 'circulo', '#171717')
  const word = { ...element(0.558, 0.507, 0.2167, 0.0979, 'forma', '#eeeeea'), n: 2 }
  const both = element(0.53, 0.51, 0.37, 0.15, 'forma', '#eeeeea')
  assert.equal(measuredApart(icon, [both], [icon, word], 1), true)
  assert.equal(measuredApart(word, [both], [icon, word], 1), true)
  assert.deepEqual(compareLayout([moment(1, view([icon, word]), view([both])), moment(2, view([icon, word]), view([both]))], 1), [])
  // Al revés: el video lo junta y el tuyo lo separa.
  const parts = [element(0.36, 0.5, 0.12, 0.1, 'circulo'), element(0.6, 0.5, 0.18, 0.08, 'forma')]
  assert.equal(measuredApart(element(0.5, 0.5, 0.4, 0.1, 'forma'), parts, [], 1), true)
  // Una tarjeta tuya el doble de ancha, sin nada más del video dentro, sí es otro tamaño.
  const card = element(0.5, 0.5, 0.4, 0.2, 'tarjeta')
  const wide = element(0.5, 0.5, 1, 0.21, 'tarjeta')
  assert.equal(measuredApart(card, [wide], [card], 1), false)
  assert.deepEqual(compareLayout([moment(1, view([card]), view([wide])), moment(2, view([card]), view([wide]))], 1).map((f) => f.tipo), ['tamano'])
})

test('un proyecto que se alarga más que el video se avisa', () => {
  assert.equal(lengthFinding(42.96, 42.96), undefined)
  assert.equal(lengthFinding(41, 42.96), undefined)
  assert.match(lengthFinding(43.21, 42.96)?.que ?? '', /43\.21 s y el video 42\.96/)
})

test('la misma diferencia en varias escenas es un solo aviso con todos sus momentos; el fondo no se junta', () => {
  const laptop = (x: number) => element(x, 0.6, 0.5, 0.3, 'tarjeta', '#111111')
  const list: FallaDeForma[] = [
    { tipo: 'tamano', escena: 1, en: [1], video: laptop(0.5), tuyo: laptop(0.52), peso: 0.1 },
    { tipo: 'tamano', escena: 2, en: [3, 3.5], video: laptop(0.51), tuyo: laptop(0.5), peso: 0.2 },
    { tipo: 'tamano', escena: 3, en: [5], video: laptop(0.8), tuyo: laptop(0.8), peso: 0.1 },
    { tipo: 'sitio', escena: 3, en: [5], video: laptop(0.5), tuyo: laptop(0.5), peso: 0.1 },
    { tipo: 'fondo', escena: 1, en: [1], colores: { video: '#000000', tuyo: '#ffffff' }, peso: 1 },
    { tipo: 'fondo', escena: 2, en: [3], colores: { video: '#000000', tuyo: '#ffffff' }, peso: 1 },
  ]
  const joined = joinRepeated(list)
  assert.equal(joined.length, 5)
  assert.deepEqual(joined[0].en, [1, 3, 3.5])
  assert.equal(joined[0].peso, 0.2)
  assert.deepEqual(list[0].en, [1], 'la lista de entrada no cambia')
})
