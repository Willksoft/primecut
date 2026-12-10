import assert from 'node:assert/strict'
import { test } from 'node:test'
import { arrange, findTakes, keptRanges, repeated, scriptLines, type Line } from './takes.ts'
import { duration, newClip } from './timeline.ts'
import type { Word } from './words.ts'

/** Palabras a 0,4 s cada una; un número entre medias es una pausa de esos segundos. */
function speak(at: number, ...said: (string | number)[]): Word[] {
  const words: Word[] = []
  for (const part of said) {
    if (typeof part === 'number') at += part
    else
      for (const text of part.split(' ')) {
        words.push({ text, from: at, to: at + 0.35 })
        at += 0.4
      }
  }
  return words
}

const picked = (lines: Line[]) => lines.filter((l) => l.pick >= 0 && l.takes.length).map((l) => l.takes[l.pick].text)
const near = (a: number, b: number, gap = 0.3) => assert.ok(Math.abs(a - b) < gap, `${a} debería ser ${b}`)

test('una frase repetida en la misma toma: se queda la completa y se quita la que quedó a medias', () => {
  const words = speak(1, 'Hola soy Ana y hoy', 1, 'Hola soy Ana y hoy te enseño mi casa.', 0.3, 'Vamos a empezar por la cocina.')
  const lines = findTakes(words, { edges: [0, 12] })
  assert.equal(lines.length, 2)
  assert.deepEqual(lines[0].takes.map((t) => t.flaws.includes('cut')), [true, false])
  assert.deepEqual(picked(lines), ['Hola soy Ana y hoy te enseño mi casa.', 'Vamos a empezar por la cocina.'])
  const ranges = keptRanges(lines, words, [0, 12], false)
  assert.equal(ranges.length, 1)
  near(ranges[0][0], words[5].from - 0.15)
  assert.equal(ranges[0][1], 12)
})

test('tres tomas enteras: gana la que no se traba y, a igualdad, la última', () => {
  const words = [
    ...speak(0.5, 'Esta cámara graba en cuatro mil y eh pesa muy poco.'),
    ...speak(10.5, 'Esta cámara graba en cuatro mil y pesa muy poco.'),
    ...speak(20.5, 'Esta cámara graba en en cuatro mil y', 1.5, 'pesa muy poco.'),
  ]
  const lines = findTakes(words, { edges: [0, 10, 20, 30] })
  assert.equal(repeated(lines).length, 1)
  assert.equal(lines[0].takes.length >= 3, true)
  near(lines[0].takes[lines[0].pick].from, 10.5, 0.01)
  const same = findTakes([...speak(0, 'Esto es lo mismo siempre.'), ...speak(10, 'Esto es lo mismo siempre.')], { edges: [0, 10, 20] })
  assert.equal(same[0].pick, 1)
})

test('lo que se dice una vez se queda y lo que no lleva voz también', () => {
  const words = [...speak(1, 'Primero abrimos la caja con cuidado.'), ...speak(21, 'Luego miramos lo que trae dentro.')]
  const lines = findTakes(words, { edges: [0, 10, 20, 30] })
  assert.equal(repeated(lines).length, 0)
  assert.deepEqual(keptRanges(lines, words, [0, 10, 20, 30], false), [[0, 30]])
})

test('si a la primera toma le falta una frase, se trae de la segunda a su sitio', () => {
  const a = speak(0.5, 'Bienvenidos a mi nuevo canal.', 0.5, 'Nos vemos en el próximo video.')
  const b = speak(20.5, 'Bienvenidos a eh mi nuevo canal.', 0.5, 'Hoy toca hablar de plantas.', 0.5, 'Nos eh vemos en el próximo video.')
  const words = [...a, ...b]
  const lines = findTakes(words, { edges: [0, 20, 40] })
  assert.deepEqual(lines.map((l) => l.text.slice(0, 3)), ['Bie', 'Hoy', 'Nos'])
  lines[0].pick = 0
  lines[2].pick = 0
  const ranges = keptRanges(lines, words, [0, 20, 40], false)
  assert.equal(ranges.length, 3)
  assert.ok(ranges[0][1] < 20 && ranges[1][0] > 20 && ranges[2][0] < 20)

  const clips = [newClip('a', 20), newClip('b', 20)]
  const done = arrange(clips, ranges, (_, s) => s)
  assert.deepEqual(done.map((c) => c.mediaId), ['a', 'b', 'a'])
  assert.equal(new Set(done.map((c) => c.id)).size, 3)
  near(duration(done), ranges.reduce((n, [x, y]) => n + y - x, 0), 0.001)
})

test('con guion: cada frase en el orden del guion, y lo que no está se quita', () => {
  const words = [
    ...speak(1, 'A ver espera.', 1, 'Mi segundo consejo es dormir bien.', 1, 'Uf qué calor hace.'),
    ...speak(21, 'Mi primer consejo es beber agua.', 1, 'Mi primer consejo es beber mucha agua.'),
  ]
  const script = 'Mi primer consejo es beber mucha agua. Mi segundo consejo es dormir bien.\nY el tercero, leer.'
  assert.equal(scriptLines(script).length, 3)
  const lines = findTakes(words, { edges: [0, 20, 40], script })
  assert.deepEqual(picked(lines), ['Mi primer consejo es beber mucha agua.', 'Mi segundo consejo es dormir bien.'])
  assert.deepEqual(lines[2], { text: 'Y el tercero, leer.', takes: [], pick: -1 })
  const ranges = keptRanges(lines, words, [0, 20, 40], true)
  assert.equal(ranges.length, 2)
  assert.ok(ranges[0][0] > 20 && ranges[1][1] < 20)
})

test('una frase corta que vuelve a salir mucho después no es una repetición', () => {
  const words = [...speak(0, 'Vamos a ello.'), ...speak(2, 'Esto va de cocinar arroz con verduras del huerto.'), ...speak(60, 'Vamos a ello.')]
  assert.equal(repeated(findTakes(words, { edges: [0, 70] })).length, 0)
})

test('un sonido saturado pierde, y quitar una frase la saca del montaje', () => {
  const words = [...speak(1, 'La oferta termina este viernes por la noche.'), ...speak(11, 'La oferta termina este viernes por la noche.'), ...speak(21, 'Te esperamos en la tienda.')]
  const lines = findTakes(words, { edges: [0, 10, 20, 30], clipped: (from) => from > 10 && from < 20 })
  assert.equal(lines[0].pick, 0)
  assert.ok(lines[0].takes[1].flaws.includes('clipped'))
  lines[0].pick = -1
  assert.deepEqual(keptRanges(lines, words, [0, 10, 20, 30], false), [[20, 30]])
})

test('entre dos frases quitadas no queda un resto suelto', () => {
  const words = [...speak(0.5, 'Te cuento cómo plantar tomates en casa.', 0.5, 'Empieza con una maceta bien grande.'), ...speak(10.5, 'Te cuento cómo plantar tomates en casa.', 0.5, 'Empieza con una maceta bien grande.')]
  const lines = findTakes(words, { edges: [0, 10, 20] })
  assert.deepEqual(keptRanges(lines, words, [0, 10, 20], false), [[10, 20]])
})

test('sin palabras no hay nada que hacer', () => {
  assert.deepEqual(findTakes([], { edges: [0, 5] }), [])
  assert.deepEqual(keptRanges([], [], [0, 5], false), [[0, 5]])
})
