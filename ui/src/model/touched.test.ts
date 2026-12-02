import assert from 'node:assert/strict'
import { test } from 'node:test'
import { touchedOf, tuneWords } from './touched.ts'
import type { Title } from './title.ts'

const base: Title = { text: 'Hola', size: 0.09, color: '#ffffff', box: false, bold: true, align: 'center', x: 0.5, y: 0.5 }

test('un texto recién creado no tiene nada tocado', () => {
  assert.deepEqual(touchedOf({ title: base }), [])
  assert.deepEqual(touchedOf({}), [])
  // Las formas y los fondos no son texto.
  assert.deepEqual(touchedOf({ title: { ...base, shape: { kind: 'rect' } as never, italic: true } }), [])
})

test('lo tocado sale en el orden del editor: movimiento, letra y aspecto', () => {
  const touched = touchedOf({
    title: {
      ...base,
      animIn: 'blur-up|char|forward',
      animTune: { in: { intensity: 1.5, delay: 0.3, curve: 'elastic-out' } },
      weight: 800,
      underline: true,
      textCase: 'capitalize',
      outline: '#000000',
      gradient: ['#fff', '#000'],
      gradientAngle: 45,
    },
    opacity: 0.5,
  })
  const labels = touched.map((t) => t.label)
  assert.ok(labels[0].startsWith('Entrada: '), labels[0])
  assert.ok(labels[0].includes('fuerza 150 %') && labels[0].includes('retraso 0.3 s') && labels[0].includes('Elastic Out'), labels[0])
  assert.deepEqual(touched.map((t) => t.group), [...touched.map((t) => t.group)].sort((a, b) => ['motion', 'type', 'look'].indexOf(a) - ['motion', 'type', 'look'].indexOf(b)))
  for (const wanted of ['Peso 800', 'Subrayado', 'Cada Palabra', 'Contorno', 'Degradado 45°', 'Opacidad 50 %']) assert.ok(labels.includes(wanted), `${wanted} en ${labels}`)
})

test('los ajustes se cuentan en palabras', () => {
  assert.deepEqual(tuneWords(undefined), [])
  assert.deepEqual(tuneWords({ stagger: 0.05, blur: 0.6 }), ['escalonado 50 ms', 'con desenfoque'])
})
