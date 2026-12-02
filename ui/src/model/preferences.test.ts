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

test('el autoguardado: en cuanto se deja de tocar, o cada cierto tiempo de la lista', () => {
  assert.equal(DEFAULTS.autosaveSeconds, 0)
  assert.equal(parsePreferences(JSON.stringify({ autosaveSeconds: 30 })).autosaveSeconds, 30)
  assert.equal(parsePreferences(JSON.stringify({ autosaveSeconds: 7 })).autosaveSeconds, 0)
  assert.equal(parsePreferences(JSON.stringify({ autosaveSeconds: '30' })).autosaveSeconds, 0)
})

test('el control de los agentes viene encendido y solo se apaga si lo apagó la persona', () => {
  assert.equal(DEFAULTS.aiControl, true)
  // Lo que se guardó antes de que viniera encendido no cuenta como una elección.
  assert.equal(parsePreferences(JSON.stringify({ aiControl: false })).aiControl, true)
  assert.equal(parsePreferences(JSON.stringify({ aiControl: false, aiChosen: true })).aiControl, false)
  assert.equal(parsePreferences(JSON.stringify({ aiControl: true, aiChosen: true })).aiControl, true)
})
