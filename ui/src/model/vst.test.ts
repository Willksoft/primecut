import assert from 'node:assert/strict'
import { test } from 'node:test'
import { restore, serialize } from './project.ts'
import { newClip, type Clip } from './timeline.ts'
import { findPlugin, MAX_SLOTS, tidySlots } from './vst.ts'

const good = { path: 'C:\\Plugins\\Eco.vst3', id: '0123456789ABCDEF0123456789ABCDEF', name: 'Eco' }

test('la cadena de un proyecto se limpia antes de usarla', () => {
  assert.deepEqual(tidySlots(undefined), [])
  assert.deepEqual(tidySlots([null, 5, { path: 'C:\\algo.exe', id: good.id }, { path: good.path, id: 'no' }]), [])
  assert.deepEqual(tidySlots([{ ...good, path: 'a.vst3\nplugin otro.vst3' }]), [])
  const [slot] = tidySlots([{ ...good, name: 7, params: { 0: 2, 1: -1, 2: 'x', roto: 1 }, state: 'no es base64 !' }])
  assert.deepEqual(slot, { path: good.path, id: good.id, name: 'Eco', params: { 0: 1, 1: 0 } })
  assert.equal(tidySlots(Array.from({ length: 20 }, () => good)).length, MAX_SLOTS)
  assert.equal(tidySlots([{ ...good, state: 'UENWMQ==' }])[0].state, 'UENWMQ==')
})

test('un plugin se encuentra por nombre, por parte de él o por identificador', () => {
  const plugins = [
    { ...good, vendor: '', category: 'Fx' },
    { ...good, id: 'FEDCBA9876543210', name: 'Eco largo', vendor: '', category: 'Fx' },
  ]
  assert.equal(findPlugin(plugins, 'eco')?.name, 'Eco')
  assert.equal(findPlugin(plugins, 'largo')?.name, 'Eco largo')
  assert.equal(findPlugin(plugins, 'fedcba9876543210')?.name, 'Eco largo')
  assert.equal(findPlugin(plugins, 'reverb'), undefined)
  assert.equal(findPlugin(plugins, ' '), undefined)
})

test('el proyecto recuerda la cadena y el sonido sin plugins', () => {
  const chain = [{ ...good, params: { 0: 0.25 } }]
  const clip: Clip = { ...newClip('copia', 5), vst: { chain, dry: 'original' } }
  const file = serialize([], [clip], [], (id) => `C:/${id}.mp4`)
  assert.equal(file.media.length, 2)
  const [back] = restore(file, ['m1', 'm2']).clips
  assert.deepEqual(back.vst, { chain, dry: `m${file.media.indexOf('C:/original.mp4') + 1}` })
})
