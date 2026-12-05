import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compareLayout, type Momento, type Rgb, type Vista } from './composicion.ts'
import type { Found } from './measure.ts'
import { lengthFinding } from './review-referencia.ts'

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
