import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import * as core from './core.ts'
import { followUp, MOST_ROUNDS, protect, reminder } from './pendiente.ts'
import { call } from './tools.ts'

const folder = mkdtempSync(join(tmpdir(), 'primecut-pendiente-'))
process.on('exit', () => rmSync(folder, { recursive: true, force: true }))

const bad = { aprobado: false, siguiente: 'corrige', hallazgos: [{ nivel: 'aviso', que: 'FALTA: «Hola»' }, { nivel: 'nota', que: 'detalle' }] }

test('mientras la revisión no apruebe, las órdenes del proyecto recuerdan volver a pasarla', () => {
  const file = join(folder, 'a.primecut')
  core.newProject(file, { format: '1:1', seconds: 2 })
  assert.equal(reminder(file), undefined)
  const first = followUp('primecut_revisar', { proyecto: file, referencia: 'C:\\v\\ref.mp4' }, bad) as { vuelta: string }
  assert.equal(first.vuelta, `1 de ${MOST_ROUNDS}`)
  assert.match(reminder(file) ?? '', /sin corregir.*FALTA: «Hola».*C:\/v\/ref\.mp4/)
  const seen = call('primecut_capas', { proyecto: file, capas: [{ tipo: 'forma' }] }) as { revisionPendiente?: string }
  assert.match(seen.revisionPendiente ?? '', /Has cambiado el proyecto/)
})

test('tras aprobar no molesta, y a la cuarta vuelta deja de insistir', () => {
  const file = join(folder, 'b.primecut')
  core.newProject(file, { format: '1:1', seconds: 2 })
  const args = { proyecto: file, referencia: 'ref.mp4' }
  followUp('primecut_revisar', args, { aprobado: true, hallazgos: [] })
  assert.equal(reminder(file), undefined)
  writeFileSync(file, `${readFileSync(file, 'utf8')} `)
  assert.match(reminder(file) ?? '', /después de aprobarlo/)
  let last: { siguiente?: string } = {}
  for (let i = 1; i < MOST_ROUNDS; i++) last = followUp('primecut_revisar', args, bad) as { siguiente?: string }
  assert.match(last.siguiente ?? '', /LEEME/)
  assert.equal(reminder(file), undefined)
})

test('un borrador recién hecho ya pide su revisión', () => {
  const file = join(folder, 'c.primecut')
  core.newProject(file, { format: '1:1', seconds: 2 })
  followUp('primecut_borrador', { video: 'ref.mp4', proyecto: file }, { proyecto: file })
  assert.match(reminder(file) ?? '', /borrador sin revisar.*ref\.mp4/)
  const first = followUp('primecut_revisar', { proyecto: file, referencia: 'ref.mp4' }, bad) as { vuelta: string }
  assert.equal(first.vuelta, `1 de ${MOST_ROUNDS}`)
})

test('un borrador no se deja sustituir por unas pocas capas ni sobrescribir', () => {
  const file = join(folder, 'd.primecut')
  core.newProject(file, { format: '1:1', seconds: 2 })
  followUp('primecut_borrador', { video: 'ref.mp4', proyecto: file }, { proyecto: file, capas: 40 })
  assert.throws(() => protect('primecut_capas', { proyecto: file, reemplazar: true, capas: [{}, {}] }), /borrador medido de 40 capas/)
  assert.throws(() => protect('primecut_nuevo', { proyecto: file, sobrescribir: true }), /borrador medido/)
  assert.doesNotThrow(() => protect('primecut_capas', { proyecto: file, reemplazar: true, probar: true, capas: [] }))
  assert.doesNotThrow(() => protect('primecut_capas', { proyecto: file, reemplazar: true, capas: Array.from({ length: 30 }, () => ({})) }))
  assert.doesNotThrow(() => protect('primecut_capas', { proyecto: file, capas: [{}] }))
  assert.doesNotThrow(() => protect('primecut_capas', { proyecto: join(folder, 'otro.primecut'), reemplazar: true, capas: [] }))
})
