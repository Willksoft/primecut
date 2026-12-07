import assert from 'node:assert/strict'
import { test } from 'node:test'
import { call } from './tools.ts'

// Las recreaciones llegan aparte en la aplicación; al agente le tienen que estar desde el principio.
test('el agente ve las recreaciones de Instagram sin pedir nada antes', async () => {
  const listed = (await call('primecut_plantillas', {})) as { id: string }[]
  assert.ok(listed.filter((p) => p.id.startsWith('ig-')).length >= 15, `solo ${listed.length} proyectos listos`)
})
