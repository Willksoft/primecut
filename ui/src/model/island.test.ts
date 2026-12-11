import assert from 'node:assert/strict'
import { test } from 'node:test'
import { activitiesOf, clockLeft, noticeTime, overall, passing, remainingSeconds, shortLabel, started } from './island.ts'

const base = { progress: null, progressSince: 0, cutting: {}, names: {}, toasts: [] }

test('sin nada en marcha no hay tareas', () => {
  assert.deepEqual(activitiesOf(base), [])
  assert.deepEqual(activitiesOf({ ...base, toasts: [{ id: 1, kind: 'info', text: 'Copiado' }] }), [])
})

test('la exportación va primero, luego el recorte y luego lo que está pasando', () => {
  const list = activitiesOf({
    progress: 0.4,
    progressSince: 1000,
    cutting: { a: 0.25 },
    names: { a: 'playa.mp4' },
    toasts: [
      { id: 7, kind: 'busy', text: 'Abriendo el proyecto', key: 'abriendo' },
      { id: 8, kind: 'success', text: 'Listo' },
    ],
  })
  assert.deepEqual(
    list.map((a) => [a.id, a.kind, a.fraction, a.cancelable]),
    [
      ['export', 'export', 0.4, true],
      ['cutout:a', 'cutout', 0.25, false],
      ['busy:abriendo', 'busy', null, false],
    ],
  )
  assert.equal(list[1]!.detail, 'playa.mp4')
})

test('el avance se queda entre 0 y 1 aunque llegue un valor raro', () => {
  assert.equal(activitiesOf({ ...base, progress: 1.7 })[0]!.fraction, 1)
  assert.equal(activitiesOf({ ...base, progress: -2 })[0]!.fraction, 0)
  assert.equal(activitiesOf({ ...base, progress: Number.NaN })[0]!.fraction, 0)
})

test('dos avisos con la misma clave son una sola tarea; sin clave, cada uno la suya', () => {
  const one = activitiesOf({ ...base, toasts: [{ id: 1, kind: 'busy', text: 'Uno', key: 'vst' }] })
  const other = activitiesOf({ ...base, toasts: [{ id: 2, kind: 'busy', text: 'Otro', key: 'vst' }] })
  assert.equal(one[0]!.id, other[0]!.id)
  const loose = activitiesOf({ ...base, toasts: [{ id: 1, kind: 'busy', text: 'A' }, { id: 2, kind: 'busy', text: 'B' }] })
  assert.equal(new Set(loose.map((a) => a.id)).size, 2)
})

test('la frase corta es la primera, sin punto', () => {
  assert.equal(shortLabel('Pasando el sonido por los plugins. Puedes seguir editando.'), 'Pasando el sonido por los plugins')
  assert.equal(shortLabel('Calculando los fotogramas intermedios.'), 'Calculando los fotogramas intermedios')
  assert.equal(shortLabel('Abriendo «mi viaje»'), 'Abriendo «mi viaje»')
  assert.equal(shortLabel('Running the sound through the plugins. You can keep editing.'), 'Running the sound through the plugins')
})

test('el tiempo que falta solo se dice cuando hay datos', () => {
  assert.equal(remainingSeconds(null, 0, 10_000), null)
  assert.equal(remainingSeconds(0.5, null, 10_000), null)
  assert.equal(remainingSeconds(0.02, 0, 10_000), null)
  assert.equal(remainingSeconds(0.5, 0, 2000), null)
  assert.equal(remainingSeconds(1, 0, 10_000), null)
  assert.equal(remainingSeconds(0.25, 0, 10_000), 30)
  assert.equal(clockLeft(30), '30 s')
  assert.equal(clockLeft(29.2), '30 s')
  assert.equal(clockLeft(200), '4 min')
})

test('el avance de todo junto es la media de lo que se sabe', () => {
  const list = activitiesOf({ ...base, progress: 0.5, cutting: { a: 0.1 }, toasts: [{ id: 1, kind: 'busy', text: 'x' }] })
  assert.equal(overall(list), 0.3)
  assert.equal(overall(activitiesOf({ ...base, toasts: [{ id: 1, kind: 'busy', text: 'x' }] })), null)
  assert.equal(overall([]), null)
})

test('se distingue lo que empieza de lo que ya estaba', () => {
  const before = activitiesOf({ ...base, progress: 0.2 })
  const now = activitiesOf({ ...base, progress: 0.6, toasts: [{ id: 3, kind: 'busy', text: 'Abriendo', key: 'abriendo' }] })
  assert.deepEqual(started(before, now).map((a) => a.id), ['busy:abriendo'])
  assert.deepEqual(started(now, before), [])
})

test('los errores y los avisos con botón se quedan más que los que solo se leen', () => {
  const read = { kind: 'info', text: 'Copiado' }
  const failed = { kind: 'error', text: 'Copiado' }
  const button = { kind: 'success', text: 'Copiado', action: {} }
  assert.deepEqual([passing(read), passing(failed), passing(button)], [true, false, false])
  assert.ok(noticeTime(read) < noticeTime(failed) && noticeTime(failed) < noticeTime(button))
  assert.ok(noticeTime({ kind: 'info', text: 'x'.repeat(900) }) <= 8000)
  assert.ok(noticeTime({ kind: 'error', text: 'x'.repeat(900) }) <= 20000)
})
