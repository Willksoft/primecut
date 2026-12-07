import assert from 'node:assert/strict'
import { test } from 'node:test'
import { easeDe, emparejar, parecido, planificar, ventana, type CapaEstado } from './estados.ts'

const capa = (id: string, nombre: string, tipo: string, x: number, y = 0.5, zoom = 1): CapaEstado => ({
  id,
  nombre,
  tipo,
  pose: { x, y, zoom, rotate: 0, opacity: 1 },
  width: 0.2,
  height: 0.1,
})

test('el nombre manda y el tipo desempata', () => {
  const a = [capa('1', 'Titular', 'texto', 0.2), capa('2', 'Botón', 'forma', 0.5), capa('3', 'Foto', 'foto', 0.8)]
  const b = [capa('b1', 'titular', 'texto', 0.4), capa('b2', 'Otra', 'forma', 0.5), capa('b3', 'Foto', 'foto', 0.8)]
  const { parejas, salen, entran } = emparejar(a, b)
  assert.equal(parejas.length, 3)
  assert.equal(parejas.find((p) => p.desde.id === '1')!.hasta.id, 'b1')
  assert.equal(parejas.find((p) => p.desde.id === '2')!.hasta.id, 'b2')
  assert.equal(salen.length + entran.length, 0)
})

test('lo que se parece se empareja aunque cambie el nombre', () => {
  const near = capa('b', 'Otra cosa', 'texto', 0.51)
  assert.ok(parecido(capa('a', 'Titular', 'texto', 0.5), near) > 0)
  const far = capa('c', 'Foto', 'foto', 0.5)
  assert.equal(parecido(capa('a', 'Titular', 'texto', 0.5), far), 0)
})

test('las que sobran salen y las nuevas entran', () => {
  const { parejas, salen, entran } = emparejar([capa('1', 'A', 'texto', 0.2), capa('2', 'Vieja', 'forma', 0.5)], [capa('b1', 'B', 'texto', 0.7), capa('b2', 'Nueva', 'pieza', 0.5)])
  assert.equal(parejas.length, 1)
  assert.deepEqual(salen.map((c) => c.id), ['2'])
  assert.deepEqual(entran.map((c) => c.id), ['b2'])
})

test('el plan lleva duración, curva y escalonado, y reparte las ventanas', () => {
  const plan = planificar({ nombre: 'A', capas: [capa('1', 'A', 'texto', 0.2)] }, { nombre: 'B', capas: [capa('b1', 'A', 'texto', 0.7)] }, { duracion: 0.6, curva: 'resorte', escalonado: 0.1 })
  assert.equal(plan.duracion, 0.6)
  assert.equal(plan.escalonado, 0.1)
  assert.equal(plan.curva, 'resorte')
  assert.deepEqual(ventana(plan, 2), { desde: 0.2, hasta: 0.8 })
  assert.equal(easeDe('resorte'), 'elastic')
  assert.equal(easeDe('rebote'), 'bounce')
})

test('los cambios de texto, color y esquinas se marcan', () => {
  const from: CapaEstado = { ...capa('1', 'A', 'texto', 0.2), texto: 'Hola', color: '#ffffff', radio: 0.2 }
  const to: CapaEstado = { ...capa('b1', 'A', 'texto', 0.7), texto: 'Adiós', color: '#ff0000', radio: 0.5 }
  const [pair] = emparejar([from], [to]).parejas
  assert.equal(pair.textoCambia, true)
  assert.equal(pair.colorCambia, true)
  assert.equal(pair.radioCambia, true)
})
