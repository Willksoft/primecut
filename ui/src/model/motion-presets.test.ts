import assert from 'node:assert/strict'
import { test } from 'node:test'
import { graphicKind, presetTitle } from './graphics.ts'
import { MOTION_PRESET_GROUPS, motionPresets } from './motion-presets.ts'

test('miles de piezas listas, sin repetidas y todas con su animación y su texto', () => {
  const all = MOTION_PRESET_GROUPS.flatMap(motionPresets)
  assert.ok(all.length > 5000, `${all.length}`)
  assert.equal(new Set(all.map((p) => p.id)).size, all.length)
  for (const preset of all) {
    assert.equal(graphicKind(preset.kind).kind, preset.kind, preset.id)
    assert.equal(typeof preset.text, 'string', preset.id)
    assert.ok(preset.family && preset.name, preset.id)
  }
  // El color y la letra de la pieza llegan al gráfico.
  const colored = all.find((p) => p.colors)!
  assert.deepEqual(presetTitle(colored, ['#000000']).graphic!.colors, colored.colors)
  const lettered = all.find((p) => p.font === 'impact')!
  assert.equal(presetTitle(lettered, ['#000000']).graphic!.font, 'impact')
})
