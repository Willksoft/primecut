import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DEFAULTS, parsePreferences } from './preferences.ts'

test('sin nada guardado o con algo dañado, de fábrica', () => {
  for (const raw of [null, '', 'no es json', '5', 'null']) assert.deepEqual(parsePreferences(raw), DEFAULTS)
})

test('se respeta lo que vale y se descarta lo que no', () => {
  const read = parsePreferences(JSON.stringify({ saveMode: 'ask', startup: 'otro', photoSeconds: 8, textSeconds: 99, entrances: false, exportFolder: 'D:/videos' }))
  assert.deepEqual(read, { ...DEFAULTS, saveMode: 'ask', photoSeconds: 8, entrances: false, exportFolder: 'D:/videos' })
})
