import assert from 'node:assert/strict'
import { test } from 'node:test'
import { layer, text } from './layered.ts'
import { materialOf } from './material.ts'
import { emptyLibrary, mergeLibrary, myPackItems, packFromItems, slugOf, tidyLibrary } from './mylibrary.ts'

test('lo que llega de fuera se revisa: solo queda lo que vale', () => {
  const lib = tidyLibrary({
    materiales: [
      { id: 'x', name: 'Rosa', material: { ...materialOf('gradient'), tint: '#ff00aa' } },
      { name: 'Sin material' },
      { name: 'Color malo', material: { kind: 'gradient', tint: 'rojo' } },
      { name: 'Tipo raro', material: { kind: 'lava' } },
    ],
    packs: [{ name: 'Uno solo', parts: [{ title: text('a', 0.5, 0.5, 0.1, '#ffffff') }] }],
    estilos: [{ name: 'Mi estilo', style: { size: 0.1, color: '#ffffff' } }, { name: '', style: {} }],
  })
  assert.deepEqual(lib.materiales.map((m) => m.id), ['mi-x'])
  assert.equal(lib.packs.length, 0, 'un estilo de un solo texto no es de varios')
  assert.deepEqual(lib.estilos.map((s) => s.name), ['Mi estilo'])
  assert.deepEqual(tidyLibrary('basura'), emptyLibrary())
  assert.equal(slugOf('Mi Degradado Ñandú!'), 'mi-degradado-nandu')
})

test('dos textos del timeline se guardan como un estilo y vuelven a salir en sus capas', () => {
  const top = layer('Título', text('HOLA', 0.5, 0.4, 0.1, '#ffffff', { font: 'web:anton:latin:400-400:Anton', animIn: 'up|word|forward' }), 2, 5, 1)
  const low = { ...layer('Rótulo', text('mundo', 0.5, 0.6, 0.04, '#ff0000'), 2.5, 5, 2), look: { rotate: -4 } }
  const shape = { ...layer('Caja', { ...text('', 0.5, 0.5, 0.05, '#fff'), shape: { kind: 'rect', width: 0.3, height: 0.2 } as never }, 2, 5, 3) }
  assert.equal(packFromItems('Solo uno', [top]), null)
  const pack = packFromItems('Mi cartel', [low, shape, top])!
  assert.equal(pack.parts.length, 2, 'las formas no cuentan')
  assert.equal(pack.animated, true)
  assert.deepEqual(pack.parts.map((p) => [p.title.text, p.at, p.length]), [['HOLA', 0, 3], ['mundo', 0.5, 2.5]])
  assert.equal(pack.parts[1].rotate, -4)
  const again = myPackItems(tidyLibrary({ packs: [pack] }).packs[0])
  assert.deepEqual(again.items.map((i) => [i.title!.text, i.at, i.lane]), [['HOLA', 0, 1], ['mundo', 0.5, 2]])
  assert.equal(again.items[1].look?.rotate, -4)
})

test('unir bibliotecas: lo nuevo se suma y el mismo id se sustituye', () => {
  const a = tidyLibrary({ materiales: [{ id: 'mi-a', name: 'A', material: materialOf('metal') }] })
  const b = tidyLibrary({ materiales: [{ id: 'mi-a', name: 'A2', material: materialOf('glass') }, { id: 'mi-b', name: 'B', material: materialOf('edge') }] })
  const both = mergeLibrary(a, b)
  assert.deepEqual(both.materiales.map((m) => [m.id, m.name]), [['mi-a', 'A2'], ['mi-b', 'B']])
})
