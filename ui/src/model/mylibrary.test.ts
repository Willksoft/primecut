import assert from 'node:assert/strict'
import { test } from 'node:test'
import { layer, text } from './layered.ts'
import { materialOf } from './material.ts'
import { gap } from './gaps.ts'
import { counts, describeCounts, elementFromItems, emptyLibrary, mergeLibrary, myPackItems, packFromItems, packOf, projectFromFile, slugOf, tidyLibrary } from './mylibrary.ts'
import { serialize } from './project.ts'
import { graphicTitle } from './graphics.ts'
import { tidyItem } from './mylibrary.ts'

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

test('el guion de una pieza propia viaja en la biblioteca y se revisa al importar', () => {
  const title = graphicTitle('propia')
  title.graphic = { ...title.graphic!, code: 'const r = ajuste(\'Radio\', 40, 0, 90)\ncirculo(W / 2, H / 2, r, color)', ajustes: { Radio: 70, Punto: { x: 0.2, y: 0.8 }, Malo: Number.NaN } }
  const item = layer('Propia', title, 0, 3, 1)
  assert.equal(tidyItem(item)?.title?.graphic?.code, 'const r = ajuste(\'Radio\', 40, 0, 90)\ncirculo(W / 2, H / 2, r, color)')
  assert.deepEqual(tidyItem(item)?.title?.graphic?.ajustes, { Radio: 70, Punto: { x: 0.2, y: 0.8 } })
  const bad = { ...item, title: { ...title, graphic: { ...title.graphic!, code: 'this.x' } } }
  assert.equal(tidyItem(bad)?.title?.graphic?.code, undefined, 'lo que no pasa la lista blanca no entra')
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

const transitionItems = () => [
  { id: 1, mediaId: 'adjustment', from: 0, to: 0.5, volume: 1, muted: true, at: 4, lane: 1, name: 'Transición zoom: efecto', effects: [{ id: 'a-dolly', amount: 1 }], cutout: { x: 1 }, follow: 5 },
  { ...layer('Transición zoom: velo', text('', 0.5, 0.5, 0.05, '#ffffff'), 4, 4.5, 2), blend: 'screen' },
]

test('una transición propia (capas de ajuste y velo) se guarda, viaja y se limpia', () => {
  const made = elementFromItems('Mi transición', 'Transiciones', transitionItems() as never, '9:16')!
  assert.equal(made.group, 'Transiciones')
  assert.deepEqual(made.items.map((i) => [i.at, i.lane]), [[0, 1], [0, 2]], 'sus instantes y pistas parten de cero')
  assert.equal((made.items[0] as { cutout?: unknown }).cutout, undefined, 'sin el recorte de una persona')
  assert.equal((made.items[0] as { follow?: unknown }).follow, undefined)
  // Ida y vuelta por el archivo.
  const back = tidyLibrary(JSON.parse(JSON.stringify({ ...emptyLibrary(), elementos: [made] })))
  assert.equal(back.elementos.length, 1)
  assert.equal(back.elementos[0].items[1].blend, 'screen', 'la fusión viaja')
  assert.equal(back.elementos[0].ratio, '9:16')
  assert.equal(counts(back).transiciones, 1)
  assert.equal(describeCounts(counts(back)), '1 transiciones')
})

test('lo que llega con rutas, fotos o capas raras no entra', () => {
  const good = layer('Foto', { ...text('', 0.5, 0.5, 0.05, '#ffffff'), shape: { kind: 'rect', width: 0.3, height: 0.2, photo: 'C:/Users/yo/foto.jpg' } as never }, 0, 2, 1)
  const sample = layer('Cara', { ...text('', 0.5, 0.5, 0.05, '#ffffff'), shape: { kind: 'rect', width: 0.3, height: 0.2, photo: 'muestra:ciudad' } as never }, 0, 2, 2)
  const video = { id: 3, mediaId: 'video-1', from: 0, to: 2, volume: 1, muted: false, at: 0, lane: 3 }
  const lib = tidyLibrary({ elementos: [{ name: 'Con foto', group: 'Interfaz', items: [good, sample, video, { nada: 1 }] }, { name: 'Vacío', items: [video] }] })
  assert.equal(lib.elementos.length, 1)
  assert.equal(lib.elementos[0].items.length, 2, 'el video y lo roto se quedan fuera')
  const photos = lib.elementos[0].items.map((i) => i.title?.shape?.photo)
  assert.deepEqual(photos, [undefined, 'muestra:ciudad'], 'la ruta de tu equipo no viaja, las fotos de muestra sí')
})

test('el estilo de un texto lleva su fusión y las fusiones raras se descartan', () => {
  const lib = tidyLibrary({ estilos: [{ name: 'Gigante', blend: 'difference', style: { size: 0.1, color: '#ffffff' } }, { name: 'Raro', blend: 'lava', style: { size: 0.1, color: '#ffffff' } }] })
  assert.deepEqual(lib.estilos.map((s) => [s.name, s.blend]), [['Gigante', 'difference'], ['Raro', undefined]])
})

test('movimientos, acabados, efectos, preajustes y curvas: se revisan y se unen', () => {
  const lib = tidyLibrary({
    movimientos: [
      { name: 'Entra', keys: [{ at: 0, x: 0, y: 0.1, zoom: 1, rotate: 0, opacity: 0 }, { at: 0.4, x: 0, y: 0, zoom: 1, rotate: 0, opacity: 1 }] },
      { name: 'Una sola clave', keys: [{ at: 0, x: 0, y: 0, zoom: 1, rotate: 0, opacity: 1 }] },
    ],
    acabados: [{ name: 'Oro', finish: { colors: ['#f5d76e', '#b8860b'], glow: { color: '#ffd700', size: 0.03, strength: 0.6 } } }, { name: 'Malo', finish: { colors: ['oro'] } }],
    efectos: [{ name: 'Mi giro', effects: [{ id: 'a-spinblur', amount: 0.7 }] }, { name: 'Roto', effects: [{ id: 3 }] }],
    preajustes: [{ name: 'Cine', values: { opacity: 0.9, follow: 1 } }, { name: 'Sin valores' }],
    curvas: [{ name: 'Rápida', points: [[0, 1], [0.5, 3], [1, 1]] }, { name: 'Corta', points: [[0, 1]] }],
  })
  assert.deepEqual(lib.movimientos.map((m) => m.id), ['mi-entra'])
  assert.deepEqual(lib.acabados.map((f) => f.id), ['mi-oro'])
  assert.deepEqual(lib.efectos.map((e) => e.name), ['Mi giro'])
  assert.deepEqual(lib.preajustes.map((p) => p.name), ['Cine'])
  assert.equal((lib.preajustes[0].values as { follow?: unknown }).follow, undefined)
  assert.deepEqual(lib.curvas.map((c) => c.name), ['Rápida'])
  const more = tidyLibrary({ acabados: [{ id: 'mi-oro', name: 'Oro 2', finish: { colors: ['#ffffff'] } }] })
  assert.deepEqual(mergeLibrary(lib, more).acabados.map((f) => f.name), ['Oro 2'])
  assert.equal(describeCounts(counts(lib)), '1 acabados, 1 movimientos, 1 efectos, 1 preajustes, 1 curvas de velocidad')
})

test('una plantilla propia solo guarda lo dibujado, sin tus archivos', () => {
  const titled = layer('Titular', text('HOLA', 0.5, 0.5, 0.1, '#ffffff'), 0, 3, 1)
  const file = serialize(['a'], [gap(3)], [titled], (id) => (id === 'a' ? 'C:/Users/yo/video.mp4' : undefined))
  const made = projectFromFile('Mi plantilla', 'Un titular', file as never, 1)!
  assert.deepEqual(made.data.media, [], 'sin rutas de tu equipo')
  assert.ok(!JSON.stringify(made).includes('video.mp4'))
  const back = tidyLibrary(JSON.parse(JSON.stringify({ ...emptyLibrary(), proyectos: [made] })))
  assert.equal(back.proyectos.length, 1)
  assert.equal(projectFromFile('Roto', '', { version: 1, media: [], clips: [], items: [] } as never), null)
  assert.equal(tidyLibrary({ proyectos: [{ name: 'Basura', data: { version: 9 } }] }).proyectos.length, 0)
})

test('una biblioteca de la versión 1 se sigue leyendo', () => {
  const old = tidyLibrary({ version: 1, materiales: [{ name: 'Rosa', material: { ...materialOf('gradient'), tint: '#ff00aa' } }], packs: [], estilos: [] })
  assert.equal(old.version, 2)
  assert.equal(old.materiales.length, 1)
  assert.deepEqual([old.elementos, old.movimientos, old.proyectos], [[], [], []])
})

test('efectos nuevos con fórmulas y fotos incrustadas: solo entra lo que vale', () => {
  const tiny = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg=='
  const lib = tidyLibrary({
    efectosNuevos: [
      { name: 'Latido', params: { zoom: '1 + 0.3 * a * beat(t, 0.7, 5)', ninguno: 'a', hue: 'process.exit()' } },
      { name: 'Roto', params: { zoom: 'sin(' } },
      { name: 'Sin params' },
    ],
    imagenes: [
      { name: 'Casa', data: tiny },
      { name: 'Script', data: 'data:text/html;base64,PHNjcmlwdD4=' },
      { name: 'Ruta', data: 'C:/Users/yo/foto.png' },
      { name: 'Casa', data: tiny },
    ],
  })
  assert.deepEqual(lib.efectosNuevos.map((e) => [e.id, Object.keys(e.params)]), [['mi-latido', ['zoom']]])
  assert.deepEqual(lib.imagenes.map((i) => i.id), ['casa', 'casa-2'], 'solo datos de imagen, con ids que no se repiten')
  assert.equal(describeCounts(counts(lib)), '1 efectos nuevos, 2 fotos')
  // Una forma puede pedir una foto de la biblioteca («mi-img:casa») y viaja; la ruta de tu equipo no.
  const own = layer('Foto', { ...text('', 0.5, 0.5, 0.05, '#ffffff'), shape: { kind: 'rect', width: 0.3, height: 0.2, photo: 'mi-img:casa' } as never }, 0, 2, 1)
  const kept = tidyLibrary({ elementos: [{ name: 'Con mi foto', group: 'Interfaz', items: [own] }] })
  assert.equal(kept.elementos[0].items[0].title?.shape?.photo, 'mi-img:casa')
})

test('un pack lleva solo su parte y se suma igual que una biblioteca', () => {
  const lib = emptyLibrary()
  lib.movimientos = [{ id: 'm1', name: 'Sube', keys: [] }]
  lib.acabados = [{ id: 'a1', name: 'Oro', finish: { colors: ['#ffcc00'] } }]
  lib.curvas = [{ name: 'Suave', points: [0, 1, 1, 1] }]
  const moves = packOf(lib, 'animaciones')
  assert.equal(moves.movimientos.length, 1)
  assert.equal(moves.curvas.length, 1)
  assert.equal(moves.acabados.length, 0)
  assert.equal(packOf(lib, 'textos').movimientos.length, 0)
  assert.equal(packOf(lib, 'todo'), lib)
  assert.equal(counts(tidyLibrary(JSON.parse(JSON.stringify(packOf(lib, 'materiales'))))).acabados, 1)
})