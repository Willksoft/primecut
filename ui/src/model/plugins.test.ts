import assert from 'node:assert/strict'
import { test } from 'node:test'
import { emptyLibrary, mergeLibrary, tidyLibrary } from './mylibrary.ts'
import { moveOf, pieceOf, textAnimationOf } from './plugin-parts.ts'
import { effectiveValues, everyChoice, fill, missingIds, PLUGINS, resolveActions, tidyPlugin, valuesOf, visibleControls } from './plugins.ts'

const own = {
  id: 'Mi Plugin',
  nombre: 'Mi plugin',
  ajustes: [
    { id: 'modo', tipo: 'opciones', nombre: 'Modo', valor: 'b', opciones: ['a', ['b', 'Be'], { valor: 'c', nombre: 'Ce' }, 'a'] },
    { id: 'fuerza', tipo: 'deslizador', valor: 5, min: 0, max: 2, si: { modo: ['b'] } },
    { id: 'color', tipo: 'color', valor: 'rojo' },
    { id: 'mal id', tipo: 'texto', valor: 'x' },
    { id: 'raro', tipo: 'nada', valor: 1 },
  ],
  acciones: [
    { capa: { animacion: { entrada: { animacion: 'fade', segundos: '{fuerza}', inventada: 1 } }, desconocida: true } },
    { si: { modo: ['c'] }, corte: { transicion: 'fade', segundos: 0.5 } },
    { nadaQueHacer: true },
  ],
}

test('un plugin de fuera se queda con lo que vale', () => {
  const plugin = tidyPlugin(own)!
  assert.equal(plugin.id, 'mi-plugin')
  assert.equal(plugin.grupo, 'Mis plugins')
  assert.deepEqual(plugin.ajustes.map((c) => c.id), ['modo', 'fuerza', 'color'])
  assert.deepEqual(plugin.ajustes[0].opciones!.map((o) => [o.valor, o.nombre]), [['a', 'a'], ['b', 'Be'], ['c', 'Ce']])
  assert.equal(plugin.ajustes[1].valor, 2, 'dentro de su máximo')
  assert.deepEqual(plugin.ajustes[1].si, { modo: ['b'] })
  assert.match(String(plugin.ajustes[2].valor), /^#[0-9a-f]{6}$/)
  assert.equal(plugin.acciones.length, 2)
  assert.deepEqual(plugin.acciones[0].capa, { animacion: { entrada: { animacion: 'fade', segundos: '{fuerza}' } } })
  assert.equal(tidyPlugin({ nombre: 'Sin acciones', ajustes: [] }), null)
  assert.equal(tidyPlugin({ acciones: own.acciones }), null, 'sin nombre')
  const circular: Record<string, unknown> = { nombre: 'Vuelta' }
  circular.yo = circular
  assert.equal(tidyPlugin(circular), null)
})

test('los valores rellenan las acciones; lo que no se ve vale lo de partida', () => {
  const plugin = tidyPlugin(own)!
  const values = valuesOf(plugin, { modo: 'c', fuerza: '1.5', color: '#ABCDEF', nada: 3 })
  assert.deepEqual(values, { modo: 'c', fuerza: 1.5, color: '#abcdef' })
  assert.deepEqual(visibleControls(plugin, values).map((c) => c.id), ['modo', 'color'])
  assert.equal(effectiveValues(plugin, values).fuerza, 2, 'con «c» la fuerza no se ve: vale la de partida')
  const actions = resolveActions(plugin, values)
  assert.equal(actions.length, 2)
  assert.deepEqual(actions[0].capa, { animacion: { entrada: { animacion: 'fade', segundos: 2 } } })
  assert.equal(resolveActions(plugin, valuesOf(plugin, { modo: 'a' })).length, 1)
  assert.equal(fill('de {color} a {otro}', { color: '#000000' }), 'de #000000 a {otro}')
  assert.equal(fill('{fuerza}', { fuerza: 3 }), 3, 'solo, con su tipo')
  assert.deepEqual(missingIds({ ...plugin, acciones: [{ capa: { tiempoAnim: '{falta}' } }] }), ['falta'])
  assert.equal(everyChoice(plugin).length, 3)
})

test('los de serie traen ajustes de partida que dan acciones', () => {
  for (const plugin of PLUGINS) {
    assert.ok(plugin.deSerie, plugin.id)
    assert.deepEqual(tidyPlugin(plugin)?.ajustes, plugin.ajustes, `${plugin.id}: lo de serie ya está limpio`)
    for (const values of everyChoice(plugin)) assert.ok(resolveActions(plugin, values).length > 0, plugin.id)
    assert.deepEqual(missingIds(plugin), [], plugin.id)
  }
})

test('las piezas de las acciones: animación de clip, de texto y pieza nueva', () => {
  const move = moveOf('in', { animacion: 'pw-up', color: '#30f2b6', bordes: 2, suavidad: 0.3, curva: 'smooth' })
  assert.equal(move?.id, 'pw-up')
  assert.equal(move?.ragged, 1)
  assert.equal(move?.soft, 0.3)
  assert.equal(move?.ease, 'smooth')
  assert.equal(moveOf('in', { animacion: 'no-existe' }), null)
  assert.equal(moveOf('in', { animacion: 'fade', color: '#30f2b6' })?.color, undefined, 'el color es solo de las que lo llevan')
  assert.match(textAnimationOf('scramble|char|forward') ?? '', /^scramble/)
  assert.equal(textAnimationOf(''), null)
  const piece = pieceOf({ pieza: 'num-contador', valor: '472', segundoTexto: '%', diseno: 'despues', colores: ['#3aa0ff', '#ffffff', '#111111'] })
  assert.equal(piece?.graphic?.value, 472)
  assert.equal(piece?.graphic?.second, '%')
  assert.equal(piece?.graphic?.style, 'despues')
  assert.equal(pieceOf({ pieza: 'no-existe' }), null)
})

test('los plugins propios viajan en la biblioteca y no pisan a los de serie', () => {
  const library = tidyLibrary({ ...emptyLibrary(), plugins: [own, { ...own, id: 'contador', nombre: 'Copia' }, { nombre: 'Malo' }] })
  assert.deepEqual(library.plugins.map((p) => p.id), ['mi-plugin', 'mi-contador'])
  assert.ok(library.plugins.every((p) => !p.deSerie))
  const merged = mergeLibrary(library, tidyLibrary({ plugins: [{ ...own, nombre: 'Mi plugin 2' }] }))
  assert.equal(merged.plugins.find((p) => p.id === 'mi-plugin')?.nombre, 'Mi plugin 2', 'el mismo id se cambia')
  assert.equal(merged.plugins.length, 2)
})
