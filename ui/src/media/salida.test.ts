import assert from 'node:assert/strict'
import test from 'node:test'
import { alConectarAparato, despertar, type Salida } from './salida.ts'

/** Un equipo de mentira: con aparato o sin él, y con el reloj parado hasta que hay por dónde sonar. */
function equipo(conAparato: boolean) {
  let salida: 'aparato' | 'muda' = 'aparato'
  let reloj = 0
  const pedidas: unknown[] = []
  const contexto: Salida = {
    get currentTime() {
      return conAparato || salida === 'muda' ? (reloj += 0.01) : reloj
    },
    resume: () => (conAparato || salida === 'muda' ? Promise.resolve() : new Promise(() => undefined)),
    setSinkId: async (sink) => {
      pedidas.push(sink)
      salida = sink === '' ? 'aparato' : 'muda'
    },
  }
  return { contexto, pedidas }
}

test('con altavoces no cambia nada', async () => {
  const { contexto, pedidas } = equipo(true)
  await despertar(contexto, 60)
  assert.deepEqual(pedidas, [])
})

test('sin salida de audio el reloj corre igual, y al conectar una vuelve a ella', async () => {
  const { contexto, pedidas } = equipo(false)
  await despertar(contexto, 60)
  const antes = contexto.currentTime
  assert.ok(contexto.currentTime > antes)
  alConectarAparato(contexto)
  alConectarAparato(contexto)
  assert.deepEqual(pedidas, [{ type: 'none' }, ''])
})
