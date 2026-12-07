import assert from 'node:assert/strict'
import { test } from 'node:test'
import { projectLibrary } from './library.ts'
import { loadReady, onReadyChange, READY, readyVersion } from './ready.ts'
import { projectTextStyles } from './textstyles.ts'

test('lo sacado de los proyectos antes de llegar las recreaciones se rehace al llegar', async () => {
  const before = { listos: READY.length, elementos: projectLibrary().elements.length, textos: projectTextStyles().still.length, version: readyVersion() }
  let avisos = 0
  const stop = onReadyChange(() => avisos++)
  await loadReady()
  stop()
  assert.equal(avisos, 1)
  assert.ok(readyVersion() > before.version)
  assert.ok(READY.length > before.listos, 'llegan las recreaciones')
  assert.ok(projectLibrary().elements.length > before.elementos, 'la biblioteca se rehace')
  assert.ok(projectTextStyles().still.length > before.textos, 'los estilos de texto se rehacen')
})
