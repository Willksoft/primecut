import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compareLayout, type FallaDeForma, type Momento, type Rgb, type Vista } from './composicion.ts'
import type { Found } from './measure.ts'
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
