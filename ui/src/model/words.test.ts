import assert from 'node:assert/strict'
import { test } from 'node:test'
import { assembleWords, cards, cutRanges, fillerIndexes, pauses, type Word } from './words.ts'

const stamp = (s: number) => `00:00:${String(Math.floor(s)).padStart(2, '0')},${String(Math.round((s % 1) * 1000)).padStart(3, '0')}`
const srt = (cues: [number, number, string][]) => cues.map(([a, b, text], i) => `${i}\n${stamp(a)} --> ${stamp(b)}\n${text}\n`).join('\n')

test('cada palabra toma el instante de sus trozos, aunque venga partida', () => {
  // Lo que de verdad devuelve el reconocimiento: «bienvenidos» y «filmar» en dos trozos, los signos aparte.
  const words = assembleWords([
    {
      from: 1,
      to: 9,
      srt: srt([[0, 2, 'Hola, bienvenidos.'], [2, 7, 'Sin filmar nada.']]),
      words: srt([[0.12, 0.7, 'Hola'], [0.7, 0.8, ','], [0.8, 1.17, 'bien'], [1.17, 2, 'venidos'], [2, 2, '.'], [5.57, 5.89, 'sin'], [5.89, 6.32, 'film'], [6.32, 6.56, 'ar'], [6.56, 7, 'nada'], [7, 7, '.']]),
    },
  ])
  assert.deepEqual(words.map((w) => w.text), ['Hola,', 'bienvenidos.', 'Sin', 'filmar', 'nada.'])
  assert.ok(Math.abs(words[1].from - 1.8) < 0.001 && Math.abs(words[1].to - 3) < 0.001)
  assert.ok(Math.abs(words[3].from - 6.89) < 0.001 && Math.abs(words[3].to - 7.56) < 0.001)
})

test('si las dos lecturas no dicen lo mismo, lo que viene detrás no se desfasa', () => {
  const words = assembleWords([
    {
      from: 0,
      to: 10,
      srt: srt([[0, 4, 'Esto va de cocina.'], [4, 8, 'Hoy toca arroz.']]),
      // La segunda lectura se come «de cocina» y se inventa «pues mira bien».
      words: srt([[0, 0.4, 'Esto'], [0.4, 0.8, 'va'], [1, 1.4, 'pues'], [1.4, 1.8, 'mira'], [1.8, 2.2, 'bien'], [5, 5.4, 'Hoy'], [5.4, 5.8, 'toca'], [5.8, 6.3, 'arroz']]),
    },
  ])
  assert.deepEqual(words.map((w) => w.text), ['Esto', 'va', 'de', 'cocina.', 'Hoy', 'toca', 'arroz.'])
  assert.deepEqual(words.slice(4).map((w) => w.from), [5, 5.4, 5.8])
  assert.ok(words.every((w, i) => w.to > w.from && (!i || w.from >= words[i - 1].from)))
})

const word = (text: string, from: number, to: number): Word => ({ text, from, to })

test('las tarjetas se cortan en pausas, puntos y al llenarse', () => {
  const list = [word('uno', 0, 0.3), word('dos', 0.3, 0.6), word('tres.', 0.6, 1), word('cuatro', 1, 1.3), word('cinco', 2.5, 2.8)]
  assert.deepEqual(cards(list).map((c) => c.map((w) => w.text)), [['uno', 'dos', 'tres.'], ['cuatro'], ['cinco']])
  assert.equal(cards(Array.from({ length: 10 }, (_, i) => word('a', i * 0.2, i * 0.2 + 0.2))).length, 3)
})

test('muletillas y pausas se convierten en tramos que quitar', () => {
  const list = [word('Eh,', 0, 0.4), word('hoy', 0.45, 0.7), word('o', 0.7, 0.8), word('sea', 0.8, 1), word('vamos', 3, 3.4)]
  assert.deepEqual(fillerIndexes(list), [0, 2, 3])
  assert.deepEqual(pauses(list), [[1.15, 2.85]])
  const ranges = cutRanges(list, new Set([2, 3, 0]), pauses(list))
  assert.deepEqual(ranges, [[0, 0.4], [0.7, 1], [1.15, 2.85]])
})

test('una pausa repartida dentro de una palabra no la alarga: dura lo que su largo pide', () => {
  const chunk = {
    from: 0,
    to: 6,
    srt: '0\n00:00:00,000 --> 00:00:03,000\nHola canal.\n',
    words: '0\n00:00:00,100 --> 00:00:00,400\nHola\n\n1\n00:00:00,400 --> 00:00:03,500\ncanal\n',
  }
  const words = assembleWords([chunk])
  assert.equal(words.length, 2)
  // «canal» empieza en 0,4 y el reconocimiento lo estiraba hasta 3,5.
  assert.ok(words[1].to - words[1].from <= 0.61, `dura ${words[1].to - words[1].from}`)
  assert.ok(words[1].to - words[1].from >= 0.4)
})
