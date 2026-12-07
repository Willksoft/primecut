import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import * as core from './core.ts'
import { call } from './tools.ts'

const folder = mkdtempSync(join(tmpdir(), 'primecut-animar-'))
process.on('exit', () => rmSync(folder, { recursive: true, force: true }))

let count = 0
function project(): string {
  const file = join(folder, `animar-${++count}.primecut`)
  core.newProject(file, { format: '16:9', seconds: 4 })
  call('primecut_capas', {
    proyecto: file,
    capas: [
      { tipo: 'forma', nombre: 'Tarjeta', forma: 'rect', ancho: 0.2, alto: 0.15, x: 0.2, y: 0.2, color: '#ffffff', en: 0, hasta: 3 },
      { tipo: 'forma', nombre: 'Pastilla', forma: 'rect', ancho: 0.2, alto: 0.15, x: 0.7, y: 0.6, color: '#ffffff', en: 0, hasta: 3 },
    ],
  })
  return file
}

const saved = (file: string) => core.load(file)

test('organizar alinea y reparte las capas', () => {
  const file = project()
  const before = saved(file).items
  assert.ok(Math.abs(before[0].title!.x - 0.2) < 1e-6)
  const result = call('primecut_organizar', { proyecto: file, capas: ['Tarjeta', 'Pastilla'], accion: 'alinear', alinear: 'izquierda' }) as { movidas: number }
  assert.equal(result.movidas, 1)
  const after = saved(file).items
  const tarjeta = after.find((i) => i.name === 'Tarjeta')!
  const pastilla = after.find((i) => i.name === 'Pastilla')!
  // Alineadas por su borde izquierdo: el mismo ancho, así que el mismo centro.
  assert.ok(Math.abs(tarjeta.title!.x - pastilla.title!.x) < 1e-6)
  assert.ok(Math.abs(tarjeta.title!.x - 0.2) < 1e-6 && Math.abs(pastilla.title!.x - 0.2) < 1e-6)
})

test('organizar con el cuadro deja las capas dentro y ordena en columna', () => {
  const file = project()
  call('primecut_organizar', { proyecto: file, accion: 'alinear', alinear: 'derecha', con: 'cuadro' })
  for (const item of saved(file).items) assert.ok(item.title!.x > 0.8 && item.title!.x < 1, `x = ${item.title!.x}`)
  call('primecut_organizar', { proyecto: file, accion: 'ordenar', forma: 'columna', con: 'cuadro' })
  const [a, b] = saved(file).items.map((i) => i.title!).sort((p, q) => p.y - q.y)
  assert.ok(Math.abs(a.x - 0.5) < 1e-6 && Math.abs(b.x - 0.5) < 1e-6)
  // El hueco por defecto es el 3 % del lado corto: en 16:9, el 3 % del alto.
  assert.ok(Math.abs(b.y - a.y - 0.18) < 1e-6, `separación ${b.y - a.y}`)
  assert.ok(Math.abs((a.y + b.y) / 2 - 0.5) < 1e-6)
})

test('organizar escalona las entradas en el orden pedido', () => {
  const file = project()
  call('primecut_organizar', { proyecto: file, accion: 'escalonar', separacion: 120, orden: 'arribaAbajo' })
  const after = saved(file).items
  const tarjeta = after.find((i) => i.name === 'Tarjeta')!
  const pastilla = after.find((i) => i.name === 'Pastilla')!
  assert.equal(tarjeta.title!.animTune?.in?.delay ?? 0, 0)
  assert.equal(pastilla.title!.animTune?.in?.delay, 0.12)
})

test('los estados aceptan el estado B como cambios por nombre de capa', () => {
  const file = project()
  const result = call('primecut_estados', {
    proyecto: file,
    desde: 0,
    duracion: 0.6,
    estadoB: { Tarjeta: { x: 0.8, y: 0.3, escala: 1.4, opacidad: 0.6, color: '#ff0000' } },
  }) as { estadoB: number }
  assert.equal(result.estadoB, 1)
  const tarjeta = saved(file).items.find((i) => i.name === 'Tarjeta')!
  assert.ok((tarjeta.keys?.length ?? 0) >= 2)
  assert.ok((tarjeta.title!.colorKeys?.color?.keys.length ?? 0) >= 2)
  assert.ok(tarjeta.keys!.at(-1)!.opacity < 0.7)
  assert.ok(tarjeta.keys!.at(-1)!.zoom > 1.3)
})

test('«Animar esto» dentro de estados aplica una propuesta', () => {
  const file = project()
  const result = call('primecut_estados', { proyecto: file, intencion: 'aparecer', separacion: 90 }) as { propuesta: string }
  assert.equal(result.propuesta, 'Cascada con resorte')
  const after = saved(file).items
  assert.equal(after[0].title!.animIn, 'rise|word|forward')
  assert.equal(after[1].title!.animTune?.in?.delay, 0.09)
})

test('la estela de la capa y el desenfoque del proyecto se guardan', () => {
  const file = project()
  call('primecut_cambiar', { proyecto: file, capa: 1, estela: 2 })
  call('primecut_ajustes', { proyecto: file, desenfoque: 1.5 })
  const items = saved(file).items
  const tail = items.find((i) => i.estela === 2)
  assert.ok(tail)
  const text = readFileSync(file, 'utf8')
  assert.ok(text.includes('"blur":1.5'))
  const seen = call('primecut_ver', { proyecto: file }) as { capas: { nombreDeCapa?: string; estela?: number }[] }
  assert.equal(seen.capas.find((c) => c.nombreDeCapa === tail.name)?.estela, 2)
})

test('el desenfoque del proyecto no puede salirse de 0 a 2', () => {
  const file = project()
  assert.throws(() => call('primecut_ajustes', { proyecto: file, desenfoque: 3 }), /0 a 2/)
  assert.throws(() => call('primecut_cambiar', { proyecto: file, capa: 1, estela: 7 }), /0.*6/)
})
