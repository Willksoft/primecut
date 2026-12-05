import assert from 'node:assert/strict'
import test from 'node:test'
import { aplicarTema, construirComponente, parseTema, TEMAS, temaById, temaDesdeMarca } from './interfaz.ts'
import { aplicarGesto } from './interfaz-gestos.ts'
import { planChatMovil, planPanelWeb } from './interfaz-ejemplos.ts'
import { layer } from './layered.ts'
import { styled } from './title.ts'

const claro = temaById('claro')

test('hay seis temas listos y todos tienen sus colores', () => {
  assert.equal(TEMAS.length, 6)
  for (const tema of TEMAS) {
    assert.match(tema.principal, /^#[0-9a-f]{6}$/i)
    assert.match(tema.fondo, /^#[0-9a-f]{6}$/i)
    assert.ok(tema.radio >= 0 && tema.radio <= 1)
  }
})

test('un componente son capas normales con nombre «Componente: parte»', () => {
  const items = construirComponente('boton', claro)
  assert.ok(items.length >= 2)
  for (const item of items) {
    assert.ok(item.name?.startsWith('Botón: '))
    assert.ok(item.title?.interfaz)
    assert.equal(item.title!.interfaz!.componente, 'boton')
  }
  const fondo = construirComponente('tarjeta', claro).find((i) => i.title?.interfaz?.parte === 'fondo')!
  assert.equal(fondo.title!.shape?.corner, claro.radio)
})

test('cambiar el tema recolorea los componentes y no lo pintado a mano', () => {
  const items = construirComponente('tarjeta', claro)
  const handmade = layer('Mi forma', styled('title', ''), 0, 3, 9)
  handmade.title = { ...handmade.title!, color: '#ff00aa', shape: { kind: 'rect', width: 0.2, height: 0.2 } }
  const next = aplicarTema([...items, handmade], temaById('oscuro'))
  const card = next.find((i) => i.title?.interfaz?.parte === 'fondo')!
  assert.equal(card.title!.color, temaById('oscuro').superficie)
  const heading = next.find((i) => i.title?.interfaz?.parte === 'título')!
  assert.equal(heading.title!.font, temaById('oscuro').letra)
  const same = next.find((i) => i.name === 'Mi forma')!
  assert.equal(same.title!.color, '#ff00aa')
})

test('al montar con un tema oscuro ya sale con sus colores y se lee', () => {
  const oscuro = temaById('oscuro')
  const items = construirComponente('tarjeta', oscuro)
  const color = (parte: string) => items.find((i) => i.title?.interfaz?.parte === parte)!.title!.color
  assert.equal(color('fondo'), oscuro.superficie)
  assert.equal(color('título'), oscuro.texto)
  assert.equal(color('detalle'), oscuro.suave)
  const boton = construirComponente('boton', oscuro)
  assert.notEqual(boton[1].title!.color, boton[0].title!.color)
  const velo = construirComponente('modal', oscuro)[0].title!.color
  assert.equal(velo.length, 9)
})

test('la parte que la persona repinta se queda como la dejó', () => {
  const items = construirComponente('tarjeta', claro)
  const painted = items.map((i) => (i.title?.interfaz?.parte === 'título' ? { ...i, title: { ...i.title!, color: '#ff00aa' } } : i))
  const next = aplicarTema(aplicarTema(painted, temaById('oscuro')), temaById('menta'))
  const color = (parte: string) => next.find((i) => i.title?.interfaz?.parte === parte)!.title!.color
  assert.equal(color('título'), '#ff00aa')
  assert.equal(color('detalle'), temaById('menta').suave)
})

test('las píldoras siguen siéndolo al cambiar la redondez', () => {
  const next = aplicarTema(construirComponente('boton', claro), { ...claro, radio: 0.05 })
  assert.equal(next[0].title!.shape!.corner, 0.5)
})

test('un texto largo se parte en líneas y no se sale de su tarjeta', () => {
  const items = construirComponente('tarjeta', claro, { segundoTexto: 'Todo lo importante de tu equipo, en un solo sitio y al día.' })
  const fondo = items.find((i) => i.title?.interfaz?.parte === 'fondo')!.title!
  for (const parte of ['título', 'detalle']) {
    const title = items.find((i) => i.title?.interfaz?.parte === parte)!.title!
    const half = (Math.max(...title.text.split('\n').map((line) => line.length)) * title.size * 0.52) / 2 / (16 / 9)
    assert.ok(title.x - half > fondo.x - fondo.shape!.width / 2 / (16 / 9))
    assert.ok(title.x + half < fondo.x + fondo.shape!.width / 2 / (16 / 9))
  }
})

test('un tema mal guardado vuelve al claro sin romper el proyecto', () => {
  const tema = parseTema({ id: 'no-existe', principal: 'azul', radio: 4 })
  assert.equal(tema.id, 'claro')
  assert.equal(tema.principal, claro.principal)
  assert.equal(tema.radio, 1)
})

test('el tema y la marca son lo mismo', () => {
  const tema = temaDesdeMarca({ nombre: 'Acme', colores: ['#112233', '#445566'], colorTexto: '#ffffff', fuente: 'dm', tono: 'cercano y directo' })
  assert.equal(tema.principal, '#112233')
  assert.equal(tema.borde, '#445566')
  assert.equal(tema.texto, '#ffffff')
  assert.equal(tema.letra, 'dm')
  assert.equal(tema.claro, true)
})

test('el clic añade un cursor con claves y hace ceder al botón', () => {
  const items = construirComponente('boton', claro)
  const button = items[0]
  const result = aplicarGesto(items, [button.id], 'clic', 1, { tema: claro })
  assert.ok(result.added.some((i) => i.name === 'Gesto: cursor'))
  const pressed = result.items.find((i) => i.id === button.id)!
  assert.ok((pressed.keys?.length ?? 0) >= 2)
  // El original no se modifica.
  assert.equal(items[0].keys, undefined)
})

test('el interruptor desliza la perilla', () => {
  const items = construirComponente('interruptor', claro)
  const knob = items.find((i) => i.title?.interfaz?.parte === 'perilla')!
  const result = aplicarGesto(items, items.map((i) => i.id), 'interruptor', 0.5, { tema: claro })
  const moved = result.items.find((i) => i.id === knob.id)!
  const last = moved.keys?.at(-1)
  assert.ok(last && last.x > 0)
})

test('un mensaje pone «escribiendo…» antes de que llegue', () => {
  const items = construirComponente('burbuja-ajena', claro)
  const result = aplicarGesto(items, items.map((i) => i.id), 'mensaje', 0.2, { tema: claro })
  assert.ok(result.added.some((i) => i.name === 'Gesto: escribiendo'))
  for (const item of result.items.filter((i) => items.includes(i))) assert.ok((item.keys?.length ?? 0) >= 2)
})

test('los dos proyectos de ejemplo duran entre 8 y 12 s y traen gestos', () => {
  for (const plan of [planChatMovil(), planPanelWeb()]) {
    assert.ok(plan.seconds >= 8 && plan.seconds <= 12)
    assert.ok(plan.items.length >= 12)
    assert.ok(plan.items.some((i) => i.name?.startsWith('Componente:') || /: /.test(i.name ?? '')))
    assert.ok(plan.items.some((i) => i.name === 'Gesto: cursor' || i.name === 'Gesto: escribiendo'))
    assert.ok(plan.items.every((i) => i.lane >= 1))
  }
})

test('los gestos no se salen de lo que pide la interfaz', () => {
  const items = construirComponente('tarjeta', claro)
  const result = aplicarGesto(items, [], 'notificacion', 0, { tema: claro })
  assert.equal(result.added.length, 0)
  assert.equal(result.items.length, items.length)
})
