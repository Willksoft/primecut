import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CHECK_EVERY_MS, compareVersions, newerVersion, parseUpdateInfo, shouldCheck } from './updates.ts'

test('actualizaciones: compara versiones por números', () => {
  assert.ok(compareVersions('1.5.0', '1.4.0') > 0)
  assert.ok(compareVersions('1.4.0', '1.10.0') < 0)
  assert.equal(compareVersions('1.4.0.0', '1.4.0'), 0)
  assert.equal(compareVersions('v1.4', '1.4.0'), 0)
  assert.ok(compareVersions('2.0', '1.99.99') > 0)
})

test('actualizaciones: lee el JSON de la web y descarta lo que no vale', () => {
  const ok = parseUpdateInfo(
    JSON.stringify({ version: 'v1.5.0', fecha: '2026-12-08', cambios: ['Uno', 2, 'Dos'], descarga: 'https://primecutpro.app/descargar', novedades: 'http://inseguro', instalador: 'https://github.com/Willksoft/primecut/releases/download/v1.5.0/PrimeCutPro-Setup.exe' }),
  )
  assert.deepEqual(ok, { version: '1.5.0', fecha: '2026-12-08', cambios: ['Uno', 'Dos'], descarga: 'https://primecutpro.app/descargar', novedades: null, instalador: 'https://github.com/Willksoft/primecut/releases/download/v1.5.0/PrimeCutPro-Setup.exe' })
  assert.equal(parseUpdateInfo(JSON.stringify({ version: '1.5.0', descarga: 'https://x.test', instalador: 'file:///C:/malo.exe' }))?.instalador, null)
  assert.equal(parseUpdateInfo('<!DOCTYPE html>'), null)
  assert.equal(parseUpdateInfo('null'), null)
  assert.equal(parseUpdateInfo(JSON.stringify({ version: 'pronto', descarga: 'https://x.test' })), null)
  // Sin https no se ofrece: el botón abriría el navegador en cualquier sitio.
  assert.equal(parseUpdateInfo(JSON.stringify({ version: '1.5.0', descarga: 'javascript:alert(1)' })), null)
})

test('actualizaciones: avisa solo si la de la web es más nueva', () => {
  const info = parseUpdateInfo(JSON.stringify({ version: '1.5.0', descarga: 'https://primecutpro.app/descargar' }))
  assert.equal(newerVersion('1.4.0', info)?.version, '1.5.0')
  assert.equal(newerVersion('1.5.0', info), null)
  assert.equal(newerVersion('1.6.0', info), null)
  assert.equal(newerVersion('1.4.0', null), null)
})

test('actualizaciones: pregunta como mucho una vez al día', () => {
  const now = 1_000_000_000_000
  assert.equal(shouldCheck(null, now), true)
  assert.equal(shouldCheck(now - 1000, now), false)
  assert.equal(shouldCheck(now - CHECK_EVERY_MS, now), true)
  assert.equal(shouldCheck(now + 60_000, now), true)
  // Una descarga que quedó a medias no espera al día siguiente.
  assert.equal(shouldCheck(now - 1000, now, true), true)
})
