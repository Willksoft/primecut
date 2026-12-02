import assert from 'node:assert/strict'
import { test } from 'node:test'
import { combine, LOOPS, MOTIONS, REST } from './anim.ts'
import { expressLoop, expressMotion, expressible } from './animexpress.ts'
import { UNIT_ORDER, looksOf, structureOfText as structureOf, type Looks } from './textlayers.ts'
import { styled, type Title } from './title.ts'

const TEXT = 'Hola mundo\nde nuevo aqui'

const near = (a: number | boolean | undefined, b: number | boolean | undefined, what: string) => {
  if (typeof a === 'boolean' || typeof b === 'boolean') return assert.equal(Boolean(a), Boolean(b), what)
  assert.ok(Math.abs((a ?? 0) - (b ?? 0)) < 1e-6, `${what}: ${a} frente a ${b}`)
}

/** Lo que le pasa a cada pieza, sumando todas sus capas (cada una con su trozo). */
function flat(looks: Looks) {
  return looks.pieces.map((piece) =>
    piece.layers.map((l) => `${l.unit}:${l.group}`).join('+') +
    '|' +
    JSON.stringify(Object.entries(piece.layers.reduce((s, l) => combine(s, l.state), REST)).map(([k, v]) => [k, typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v])),
  )
}

function same(a: Looks, b: Looks, what: string) {
  assert.equal(a.pieces.length, b.pieces.length, what)
  a.pieces.forEach((pa, i) => {
    const total = (l: typeof pa) => l.layers.reduce((s, c) => combine(s, c.state), REST)
    const [x, y] = [total(pa), total(b.pieces[i])]
    for (const key of ['alpha', 'x', 'y', 'skew', 'rotate', 'blur'] as const) near(x[key], y[key], `${what} pieza ${i} ${key}`)
    // Un tamaño por debajo de una milésima no se ve: da igual cuánto sea.
    for (const key of ['scale', 'stretch', 'tall'] as const) near(Math.max(0.001, x[key]), Math.max(0.001, y[key]), `${what} pieza ${i} ${key}`)
    near(x.wipe ?? 1, y.wipe ?? 1, `${what} pieza ${i} wipe`)
    near(x.rise ?? 1, y.rise ?? 1, `${what} pieza ${i} rise`)
    assert.equal(Boolean(x.scramble), Boolean(y.scramble), `${what} pieza ${i} scramble`)
  })
}

const title = (change: Partial<Title>): Title => ({ ...styled('title', TEXT), animTime: 1, ...change })

test('cada entrada y salida que se puede decir con números se ve igual que la de la lista', () => {
  let expressed = 0
  let total = 0
  const seen = new Set<string>()
  const skipped: string[] = []
  // Cada efecto una vez, por letras; las unidades y los órdenes cambian solo cómo se reparte.
  for (const motion of MOTIONS.filter((m) => m.unit === 'char' && m.order === 'forward')) {
    total++
    const made = expressMotion(motion.id, 'in')
    if (!made) {
      skipped.push(motion.effect)
      continue
    }
    expressed++
    seen.add(motion.effect)
    const structure = structureOf(TEXT, 'char')
    for (const time of [0, 0.1, 0.25, 0.5, 0.75, 0.93, 1.5]) {
      const original = looksOf(title({ animIn: motion.id }), { time, length: 4 }, structure)
      const words = looksOf(title({ animators: made.animators }), { time, length: 4 }, structure)
      same(original, words, `${motion.id} en ${time} s`)
    }
  }
  assert.ok(expressed > 180, `solo ${expressed} de ${total}`)
  assert.ok(skipped.length > 0)
  console.log(`entradas expresables por letras: ${expressed} de ${total}`)
})

test('la salida dicha con números se va igual que la de la lista, en cualquier unidad y orden', () => {
  for (const id of ['fade|char|forward', 'grow|word|reverse', 'blur-up|line|center', 'spin-grow-cw|char|random', 'step|char|forward', 'up|all|forward', 'back-left|char|edges', 'scramble-fade|char|forward']) {
    const motion = MOTIONS.find((m) => m.id === id) ?? MOTIONS.find((m) => m.effect === id.split('|')[0])
    if (!motion) continue
    const made = expressMotion(motion.id, 'out')
    if (!made) continue
    const structure = structureOf(TEXT, motion.unit)
    for (const time of [2.9, 3.1, 3.5, 3.9, 3.999, 4]) {
      same(looksOf(title({ animOut: motion.id }), { time, length: 4 }, structure), looksOf(title({ animators: made.animators }), { time, length: 4 }, structure), `${motion.id} salida ${time}`)
    }
  }
})

test('las entradas con azar, parpadeos o volteos se quedan en la lista y se dice por qué', () => {
  for (const id of ['flicker|char|forward', 'glitch|char|forward', 'scatter|char|forward', 'flip-x|char|forward', 'spiral-cw|char|forward']) assert.equal(expressMotion(id, 'in'), null, id)
  assert.equal(expressMotion('no-existe', 'in'), null)
  assert.equal(expressMotion(undefined, 'in'), null)
})

test('máquina de escribir, descifrar y enjambres: lo que sí se expresa', () => {
  const type = expressMotion('step|char|forward', 'in')!.animators[0]
  assert.equal(type.step, true)
  assert.equal(type.when, 'in')
  assert.equal(type.unit, 'char')
  const code = expressMotion('scramble|char|edges', 'in')!.animators[0]
  assert.equal(code.scramble, true)
  assert.equal(code.order, 'edges')
  const grow = expressMotion('grow|word|forward', 'in')!.animators[0]
  assert.equal(grow.unit, 'word')
  assert.ok(Math.abs(grow.scale! - 0.3) < 1e-9)
  assert.equal(grow.alphaRate, 1.6)
})

test('los bucles que se pueden decir con números se ven igual', () => {
  let count = 0
  for (const id of expressible.loops()) {
    const loop = LOOPS.find((l) => l.id === id)!
    const made = expressLoop(id)!
    count++
    const structure = structureOf(TEXT, loop.unit)
    for (const time of [0, 0.37, 1.1, 2.5, 7.77])
      same(looksOf(title({ animLoop: id }), { time, length: 600 }, structure), looksOf(title({ animators: made.animators }), { time, length: 600 }, structure), `${id} ${time}`)
  }
  assert.ok(count >= 45, `${count}`)
  assert.equal(expressLoop('shake'), null)
  assert.equal(expressLoop('wiggle'), null)
})

test('un texto nuevo no necesita nada más: sin animar no hay capas', () => {
  const looks = looksOf(title({}), { time: 1, length: 4 }, structureOf(TEXT, 'all'))
  assert.equal(looks.pieces.length, 1)
  assert.equal(flat(looks)[0].includes('"scale",1'), true)
  assert.deepEqual(UNIT_ORDER, ['all', 'line', 'word', 'char'])
})
