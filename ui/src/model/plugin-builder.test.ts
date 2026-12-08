import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildPlugin, choicesOf, colorable, draftOf, newRecipe, RECIPE_KINDS, textable, tidyRecipe, type Draft } from './plugin-builder.ts'
import { pluginsInFile, problemsOf } from './plugin-check.ts'
import { resolveActions, tidyPlugin, valuesOf, visibleControls } from './plugins.ts'

const draft = (receta: Draft['receta'], nombre = 'Mi plugin'): Draft => ({ nombre, grupo: 'Mis plugins', descripcion: '', autor: '', version: '1.0', receta })

test('cada tipo del creador da un plugin que pide cosas que existen', () => {
  for (const { id: tipo } of RECIPE_KINDS) {
    const choices = choicesOf(tipo)
    assert.ok(choices.length > 3, tipo)
    // Con una sola elección y con varias (sale una ficha para elegir).
    for (const elegidos of [[choices[0].id], choices.slice(0, 4).map((c) => c.id)]) {
      const plugin = buildPlugin(draft({ ...newRecipe(tipo), elegidos }))
      assert.deepEqual(problemsOf(plugin), [], `${tipo}: ${elegidos.join(',')}`)
      assert.equal(plugin.ajustes.some((c) => c.id === 'estilo'), elegidos.length > 1, tipo)
      assert.ok(resolveActions(plugin, valuesOf(plugin)).length > 0, tipo)
      // Lo que se guarda es un plugin normal: pasa la revisión de lo que llega de fuera igual.
      assert.deepEqual(tidyPlugin(JSON.parse(JSON.stringify(plugin)) as unknown), plugin, tipo)
    }
  }
})

test('el creador decide qué ajustes ve quien lo use', () => {
  const pixel = draft({ ...newRecipe('clip'), elegidos: ['pw-right', 'fade'], cuando: 'elegir' })
  assert.ok(colorable(pixel.receta), 'con un barrido de píxeles hay color')
  const shown = buildPlugin(pixel)
  assert.deepEqual(visibleControls(shown, valuesOf(shown)).map((c) => c.id), ['estilo', 'cuando', 'duracion', 'color'])
  const fixed = buildPlugin(draft({ ...pixel.receta, cuando: 'inout', verDuracion: false, verColor: false, duracion: 1.5, color: '#112233' }))
  assert.deepEqual(fixed.ajustes.map((c) => c.id), ['estilo'])
  const actions = resolveActions(fixed, valuesOf(fixed))
  assert.deepEqual(actions.map((a) => Object.keys((a.capa!.animacion as Record<string, unknown>)))[0], ['entrada'])
  assert.equal(actions.length, 2, 'entrada y salida')
  assert.deepEqual((actions[0].capa!.animacion as Record<string, Record<string, unknown>>).entrada, { animacion: 'pw-right', segundos: 1.5, color: '#112233', curva: 'smooth' })
  // Texto: «Por» se ve o queda fijo.
  const text = buildPlugin(draft({ ...newRecipe('texto'), elegidos: ['up'], cuando: 'in', verPor: false, por: 'word' }))
  assert.equal(resolveActions(text, valuesOf(text))[0].capa!.entrada, 'up|word|forward')
  // Pieza: el texto y el color solo si la pieza los lleva.
  const piece = draft({ ...newRecipe('pieza'), elegidos: ['num-contador'] })
  assert.ok(colorable(piece.receta))
  assert.equal(textable(piece.receta), false, 'el contador no lleva texto principal')
  const made = buildPlugin(piece)
  assert.equal((resolveActions(made, valuesOf(made))[0].nuevaCapa!.colores as string[]).length, 3)
})

test('la receta viaja en el plugin y se vuelve a abrir en el creador', () => {
  const start = draft({ ...newRecipe('transicion'), elegidos: ['fade', 'k-pw-left'], duracion: 0.9 }, 'Cortes míos')
  const plugin = buildPlugin(start)
  assert.equal(plugin.id, 'cortes-mios')
  const again = draftOf(tidyPlugin(JSON.parse(JSON.stringify(plugin)) as unknown)!)
  assert.deepEqual(again?.receta, start.receta)
  assert.equal(draftOf({ ...plugin, receta: undefined }), null, 'uno escrito a mano se edita como JSON')
  // Lo que no existe se cae de la receta; lo raro vuelve a lo de partida.
  const tidy = tidyRecipe({ tipo: 'clip', elegidos: ['fade', 'no-existe', 'fade'], duracion: 99, color: 'rojo', cuando: 'nunca' })
  assert.deepEqual(tidy?.elegidos, ['fade'])
  assert.equal(tidy?.duracion, 3)
  assert.equal(tidy?.cuando, 'elegir')
  assert.equal(tidyRecipe({ tipo: 'otro' }), null)
})

test('un archivo trae un plugin, una lista o {plugins}', () => {
  assert.equal(pluginsInFile({ nombre: 'Uno' }).length, 1)
  assert.equal(pluginsInFile([{}, {}]).length, 2)
  assert.equal(pluginsInFile({ plugins: [{}, {}, {}] }).length, 3)
})
