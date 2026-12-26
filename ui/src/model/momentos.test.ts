import assert from 'node:assert/strict'
import { test } from 'node:test'
import { conAire, frasesDe, mejoresMomentos, palabrasDe, tituloDe } from './momentos.ts'
import type { Word } from './words.ts'

/** Un texto dicho a tres palabras por segundo, con una pausa tras cada punto. */
function dicho(texto: string, desde = 0, pausa = 0.3): Word[] {
  let t = desde
  return texto.split(/\s+/).map((text) => {
    const word = { text, from: t, to: t + 0.3 }
    t += 1 / 3 + (/[.?!]$/.test(text) ? pausa : 0)
    return word
  })
}

const RELLENO = 'Hoy el cielo tiene nubes y la calle sigue tranquila como ayer. Vamos andando despacio hacia la plaza del barrio con calma. '

test('las frases se separan por puntos y por pausas largas', () => {
  const words = [...dicho('Hola a todos. Hoy hablamos de cine.'), ...dicho('y seguimos sin punto', 10)]
  assert.deepEqual(
    frasesDe(words).map((f) => f.words.length),
    [3, 4, 4],
  )
})

test('gana lo que empieza con una pregunta y no lo que continúa otra idea', () => {
  const gancho = '¿Sabes cuál es el error que cometen todos? Nunca guardan el dinero que ganan con su primer trabajo. Yo aprendí esto tarde. '
  const words = dicho(`${RELLENO.repeat(3)}${gancho}${RELLENO.repeat(3)}`.trim())
  const [mejor] = mejoresMomentos(words, { cuantos: 1, segundos: 10 })
  assert.match(mejor.titulo, /^¿Sabes cuál es el error/)
})

test('los momentos no se pisan, duran lo pedido y son los que se piden', () => {
  const words = dicho(RELLENO.repeat(20).trim())
  const hechos = mejoresMomentos(words, { cuantos: 4, segundos: 15 })
  assert.equal(hechos.length, 4)
  for (const m of hechos) assert.ok(m.to - m.from >= 7.5 && m.to - m.from <= 18.75, `dura ${m.to - m.from}`)
  const orden = [...hechos].sort((a, b) => a.from - b.from)
  for (let i = 1; i < orden.length; i++) assert.ok(orden[i].from >= orden[i - 1].to - 0.01)
})

test('un video más corto que el clip sale entero, y sin voz no sale nada', () => {
  const words = dicho('Esto dura muy poco.')
  assert.equal(mejoresMomentos(words, { cuantos: 3, segundos: 30 }).length, 1)
  assert.deepEqual(mejoresMomentos([], { cuantos: 3, segundos: 30 }), [])
})

test('el título no parte palabras', () => {
  assert.equal(tituloDe(dicho('esto es corto.')), 'Esto es corto')
  const largo = tituloDe(dicho('una frase bastante larga que no cabe entera en el título del clip'), 30)
  assert.ok(largo.length <= 31 && largo.endsWith('…') && !largo.includes('  '))
})

test('el aire no se come la palabra vecina y las palabras se cuentan desde el corte', () => {
  const words: Word[] = [
    { text: 'uno', from: 0, to: 0.95 },
    { text: 'dos', from: 1, to: 1.4 },
    { text: 'tres.', from: 1.5, to: 2 },
    { text: 'cuatro', from: 2.1, to: 2.5 },
  ]
  const tramo = conAire({ from: 1, to: 2 }, words, 10)
  assert.deepEqual(tramo, [0.95, 2.1])
  assert.deepEqual(
    palabrasDe(words, tramo).map((w) => w.text),
    ['dos', 'tres.'],
  )
  assert.ok(Math.abs(palabrasDe(words, tramo)[0].from - 0.05) < 1e-9)
})
