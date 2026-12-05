import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ADJUSTMENT } from './fx.ts'
import { gap } from './gaps.ts'
import { allMaterials, findMaterial, projectLibrary } from './library.ts'
import { layer, text } from './layered.ts'
import { applyMine } from './minelib.ts'
import { elementFromItems, emptyLibrary, projectFromFile, tidyLibrary } from './mylibrary.ts'
import { serialize } from './project.ts'
import { dressed } from './material-presets.ts'
import { adaptFor, materialOf } from './material.ts'
import { loadReady, READY } from './ready.ts'
import { styled } from './title.ts'
import { shaped } from './shapes.ts'

// Las recreaciones llegan aparte, como en la aplicación: aquí se esperan antes de mirar READY.
await loadReady()

test('cada proyecto en capas aporta lo suyo a la biblioteca', () => {
  const { elements, texts, finishes, moves } = projectLibrary()
  // Todas las recreaciones en capas, también las que se añadan.
  const recreations = READY.filter((r) => /\(en capas\)/.test(r.name))
  assert.ok(recreations.length >= 7)
  for (const ready of recreations) {
    const project = ready.name.replace(/\s*\(en capas\)/, '').replace(/^Plantilla: /, 'Plantilla ')
    // Algo suyo tiene que estar (lo que ya traía otro proyecto no se repite).
    assert.ok([...elements, ...texts, ...moves].some((e) => e.project === project) || finishes.some((f) => f.name.startsWith(project)), ready.id)
  }
  for (const list of [elements, texts, finishes, moves]) assert.equal(new Set(list.map((e) => e.id)).size, list.length)
  assert.ok(elements.length > 40 && texts.length > 30 && moves.length > 30 && finishes.length > 12)
})

test('los elementos van sueltos y desde el principio', () => {
  for (const element of projectLibrary().elements) {
    assert.ok(element.items.length >= 1 && element.items.length <= 40, element.id)
    assert.equal(Math.min(...element.items.map((i) => i.at)), 0, element.id)
    assert.equal(Math.min(...element.items.map((i) => i.lane)), 1, element.id)
    // Una transición lleva también capas de ajuste (sus efectos); lo demás, solo capas con dibujo.
    assert.ok(element.items.every((i) => !i.follow && (i.title || (element.group === 'Transiciones' && i.mediaId === ADJUSTMENT))), element.id)
    // Un recorte entre capas solo si las dos están.
    for (const item of element.items) if (item.matte) assert.ok(element.items.some((o) => o.link === item.matte!.link), element.id)
  }
})

test('el material sigue la forma en letras y figuras, no en rectángulos ni círculos', () => {
  const orb = materialOf('orb')
  assert.deepEqual([adaptFor(orb, undefined), adaptFor(orb, 'heart'), adaptFor(orb, 'rect'), adaptFor(orb, 'circle')], [1, 1, 0, 0])
  assert.deepEqual([adaptFor(materialOf('gradient'), undefined), adaptFor(materialOf('metal'), undefined)], [0.75, 0])
  assert.equal(adaptFor({ ...orb, adapt: 0.3 }, 'rect'), 0.3)
})

test('un acabado de proyecto viste formas y textos', () => {
  const finish = projectLibrary().finishes.find((f) => f.finish && f.finish.colors.length > 1)!
  assert.equal(findMaterial(finish.id), finish)
  const shape = dressed(shaped('rect'), finish)
  assert.deepEqual([shape.color, shape.shape!.color2], [finish.finish!.colors[0], finish.finish!.colors[1]])
  const text = dressed({ ...styled('title', 'Hola'), material: { kind: 'metal' } as never }, finish)
  assert.deepEqual([text.gradient, text.material], [finish.finish!.colors, undefined])
})

test('«Agente inmobiliaria» (RealtorVideo) deja en la biblioteca sus cápsulas, tarjetas, paneles, visor, Instagram y llamada', () => {
  const { elements, texts, finishes, moves } = projectLibrary()
  const own = <T extends { id: string }>(list: T[]) => list.filter((e) => e.id.startsWith('rv-recreado-'))
  const names = own(elements).map((e) => e.name)
  for (const wanted of ['Cápsula', 'Tarjeta 1', 'Panel RESEARCH', 'Visor', 'Instagram', 'Llamada', 'Detrás']) assert.ok(names.includes(wanted), `falta el elemento «${wanted}»`)
  assert.ok(own(texts).length >= 10, 'estilos de texto: sans blanca, serif cursiva rosa, degradados y sombras')
  assert.ok(own(finishes).some((f) => f.id.startsWith('rv-recreado-material-capsula')), 'el cristal rosa de la cápsula')
  assert.ok(own(moves).length >= 15, 'las entradas de textos y tarjetas')
  // Los textos que pasan por detrás de ella se llaman «Detrás: …» (para pasarlos «detrás de la persona» con un cambio).
  const plan = READY.find((r) => r.id === 'rv-recreado')!.plan([])
  const behind = plan.items.filter((i) => i.name?.startsWith('Detrás: '))
  assert.ok(behind.length >= 14)
  for (const item of behind) assert.ok(item.title?.text && !item.title.shape, item.name)
  // Sin toma de la persona ni rutas del equipo: solo textos, formas y capas de ajuste, con fotos de la biblioteca.
  assert.ok(plan.items.every((i) => i.title || i.effects?.length || i.fx))
  assert.ok(!/[A-Za-z]:[/]|Users/.test(JSON.stringify(plan.items)))
  assert.ok(plan.items.filter((i) => i.title?.shape?.photo).every((i) => i.title!.shape!.photo!.startsWith('muestra:') || i.title!.shape!.photo!.startsWith('cara:')))
})

test('las transiciones y los textos con fusión de los reels salen en la biblioteca', () => {
  const { elements, texts } = projectLibrary()
  const transitions = elements.filter((e) => e.group === 'Transiciones')
  assert.ok(transitions.length >= 3, `${transitions.length}`)
  assert.ok(transitions.filter((e) => e.items.some((i) => i.mediaId === ADJUSTMENT)).length >= 3, 'transiciones con capa de ajuste (los fundidos solo llevan un velo)')
  const blended = texts.filter((t) => t.blend)
  assert.ok(blended.length >= 1, 'un texto con fusión')
  assert.ok(blended.every((t) => typeof t.blend === 'string'))
}
)

test('lo propio sale en la biblioteca y en Proyectos, y al quitarlo desaparece', () => {
  const titled = layer('Titular', text('HOLA', 0.5, 0.5, 0.1, '#ffffff'), 0, 3, 1)
  const mine = tidyLibrary({
    elementos: [
      elementFromItems('Mi transición', 'Transiciones', [{ ...titled, name: 'Transición mía: velo' }], '16:9'),
      elementFromItems('Mi tarjeta', 'Interfaz', [titled], '9:16'),
    ],
    movimientos: [{ name: 'Mi entrada', keys: [{ at: 0, x: 0, y: 0.1, zoom: 1, rotate: 0, opacity: 0 }, { at: 0.4, x: 0, y: 0, zoom: 1, rotate: 0, opacity: 1 }] }],
    acabados: [{ name: 'Mi oro', finish: { colors: ['#f5d76e', '#b8860b'] } }],
    proyectos: [projectFromFile('Mi plantilla', 'Un titular', serialize([], [gap(3)], [titled], () => undefined) as never, 1)],
  })
  try {
    applyMine(mine)
    const { elements, moves } = projectLibrary()
    assert.deepEqual(elements.slice(0, 2).map((e) => [e.id, e.group, e.project]), [['mi-mi-transicion', 'Transiciones', 'Mi biblioteca'], ['mi-mi-tarjeta', 'Interfaz', 'Mi biblioteca']], 'lo propio va primero')
    assert.equal(moves[0].id, 'mi-mi-entrada')
    assert.ok(allMaterials().some((m) => m.id === 'mi-mi-oro' && m.finish))
    assert.equal(READY[0].id, 'mi-mi-plantilla', 'la plantilla propia es la primera de Proyectos')
    assert.equal(READY[0].plan([]).items.length, 1)
    // Lo de los proyectos de siempre sigue donde estaba.
    assert.ok(elements.some((e) => e.project !== 'Mi biblioteca'))
  } finally {
    applyMine(emptyLibrary())
  }
  assert.ok(!projectLibrary().elements.some((e) => e.id.startsWith('mi-')))
  assert.ok(!READY.some((r) => r.id.startsWith('mi-')))
})
