import assert from 'node:assert/strict'
import { test } from 'node:test'
import { arrange, isLayout, LAYOUTS, ORDER, railOf } from './layouts.ts'
import { DEFAULTS, parsePreferences } from './preferences.ts'

const all = { library: true, viewer: true, inspector: true }

test('cada distribución trae los tres paneles una vez', () => {
  for (const { id } of LAYOUTS) assert.deepEqual([...ORDER[id]].sort(), ['inspector', 'library', 'viewer'], id)
})

test('la clásica: el borde de la biblioteca la agranda hacia la derecha y el del inspector, hacia la izquierda', () => {
  const { flex, items } = arrange('classic', all)
  assert.equal(flex, 'viewer')
  assert.deepEqual(items, [{ panel: 'library' }, { splitter: 'library', after: false }, { panel: 'viewer' }, { splitter: 'inspector', after: true }, { panel: 'inspector' }])
})

test('Reels: el visor ocupa todo el alto de la izquierda; inspector en el centro y biblioteca a la derecha', () => {
  const { flex, aside, items } = arrange('reels', all)
  assert.equal(aside, 'viewer')
  assert.equal(flex, 'inspector')
  assert.deepEqual(items, [{ panel: 'inspector' }, { splitter: 'library', after: true }, { panel: 'library' }])
  // Sin inspector, la biblioteca se estira; sin nada más, el visor es uno más.
  const bare = arrange('reels', { ...all, inspector: false })
  assert.equal(bare.aside, 'viewer')
  assert.equal(bare.flex, 'library')
  assert.deepEqual(bare.items, [{ panel: 'library' }])
  const alone = arrange('reels', { library: false, viewer: true, inspector: false })
  assert.deepEqual([alone.aside, alone.flex, alone.items], [null, 'viewer', [{ panel: 'viewer' }]])
  assert.equal(arrange('classic', all).aside, null)
})

test('Reels a la derecha: el visor a todo lo alto a la derecha, con su borde a la izquierda', () => {
  const { flex, aside, asideAfter, items } = arrange('reelsRight', all)
  assert.deepEqual([aside, asideAfter, flex], ['viewer', true, 'inspector'])
  assert.deepEqual(items, [{ panel: 'library' }, { splitter: 'library', after: false }, { panel: 'inspector' }])
  assert.equal(arrange('reels', all).asideAfter, false)
})

test('Espejo y los paneles que faltan', () => {
  const names = arrange('mirror', all).items.map((i) => ('panel' in i ? i.panel : `|${i.splitter}`))
  assert.deepEqual(names, ['inspector', '|inspector', 'viewer', '|library', 'library'])
  assert.deepEqual(arrange('classic', { library: false, viewer: true, inspector: false }).items, [{ panel: 'viewer' }])
})

test('la barra de módulos y lo guardado', () => {
  assert.deepEqual(LAYOUTS.map((l) => railOf(l.id)), [null, 'left', 'right', 'left', 'right', null, 'left'])
  assert.equal(DEFAULTS.layout, 'classic')
  assert.equal(parsePreferences(JSON.stringify({ layout: 'reels' })).layout, 'reels')
  assert.equal(parsePreferences(JSON.stringify({ layout: 'rara' })).layout, 'classic')
  assert.equal(isLayout('mirror') && !isLayout('x'), true)
})
