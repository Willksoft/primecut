import assert from 'node:assert/strict'
import { test } from 'node:test'
import { declaracionesDePieza, fijarAjustes, probarPieza } from './ownpiece.ts'
import { reescribirLiteral, sanearAjustes } from './ownpiece-adjust.ts'

const CONTROLES = `
  const r = ajuste('Radio', 150, 10, 300, 5)
  const c = ajusteColor('Color', '#ff0000')
  const t = ajusteTexto('Título', 'Hola')
  const s = ajusteSiNo('Activo', true)
  const o = ajusteOpcion('Modo', 'a', ['a', 'b'])
  const p = ajustePunto('Punto', 0.2, 0.8)
  circulo(p.x * W, p.y * H, r, c)
`

test('el guion declara ajustes de todos los tipos y se ven en la lista', () => {
  const lista = declaracionesDePieza(CONTROLES)
  assert.deepEqual(lista.map((a) => [a.nombre, a.tipo]), [
    ['Radio', 'numero'], ['Color', 'color'], ['Título', 'texto'], ['Activo', 'siNo'], ['Modo', 'opcion'], ['Punto', 'punto'],
  ])
  assert.equal(lista[0].minimo, 10)
  assert.equal(lista[0].maximo, 300)
  assert.deepEqual(lista[4].opciones, ['a', 'b'])
  assert.deepEqual(lista[5].valor, { x: 0.2, y: 0.8 })
})

test('los valores guardados se respetan y lo que no vale vuelve a fábrica', () => {
  const lista = declaracionesDePieza(CONTROLES, {
    Radio: 9999,
    Color: 'rojo',
    Título: 'Cambiado',
    Activo: false,
    Modo: 'z',
    Punto: { x: 2, y: -1 },
  })
  assert.equal(lista[0].valor, 300, 'el número se queda dentro del rango')
  assert.equal(lista[1].valor, '#ff0000', 'un color inválido vuelve al de fábrica')
  assert.equal(lista[2].valor, 'Cambiado')
  assert.equal(lista[3].valor, false)
  assert.equal(lista[4].valor, 'a', 'una opción que no está vuelve a la de fábrica')
  assert.deepEqual(lista[5].valor, { x: 1, y: 0 }, 'el punto se recorta a 0..1')
})

test('un ajuste dentro de un bucle cuenta una sola vez y los nombres se validan', () => {
  const uno = declaracionesDePieza(`for (let i = 0; i < 4; i++) { const r = ajuste('Radio', 10, 0, 20) } circulo(0, 0, 5, color)`)
  assert.equal(uno.length, 1)
  const repetido = declaracionesDePieza(`const a = ajuste('Radio', 10, 0, 20); const b = ajuste('Radio', 15, 0, 20)`)
  assert.equal(repetido.length, 1)
  assert.equal(repetido[0].valor, 10)
})

test('los intentos hostiles de los ajustes acaban en error controlado', () => {
  const casos = [
    `ajuste('__proto__', 1, 0, 2)`,
    `ajuste('constructor', 1, 0, 2)`,
    `ajuste('x', 1, 10, 0)`,
    `ajuste('x', 1, 0, 10, 0)`,
    `ajusteColor('x', 'azul')`,
    `ajusteOpcion('x', 'z', ['a', 'b'])`,
    `ajusteSiNo('x', 1)`,
    `ajustePunto('x', NaN, 0)`,
  ]
  for (const source of casos) {
    const r = probarPieza(source)
    assert.equal(r.ok, false, source)
  }
  const muchos = Array.from({ length: 41 }, (_, i) => `ajuste('A${i}', 1, 0, 2)`).join(';')
  assert.equal(probarPieza(muchos).ok, false)
})

test('sanearAjustes deja solo valores con forma segura', () => {
  const limpio = sanearAjustes({ uno: 1, malo: Number.NaN, lista: [1], punto: { x: 2, y: 0.5 }, texto: 'hola', si: true })
  assert.deepEqual(limpio, { uno: 1, punto: { x: 1, y: 0.5 }, texto: 'hola', si: true })
  assert.deepEqual(sanearAjustes('no es un objeto'), {})
})

test('los literales de nivel superior se ofrecen como controles automáticos', () => {
  const code = `// Color de fondo
const fondo = '#112233'
const radio = 42
const activo = true
let veces = 3
veces = 4
caja(0, 0, radio, radio, 0, fondo)`
  const lista = declaracionesDePieza(code)
  assert.deepEqual(lista.map((a) => a.nombre), ['Color de fondo', 'Radio', 'Activo'])
  assert.deepEqual(lista.map((a) => a.tipo), ['color', 'numero', 'siNo'])
  assert.ok(lista.every((a) => a.automatico && a.variable))
  assert.equal(lista.find((a) => a.nombre === 'Radio')?.valor, 42)
})

test('cambiar un ajuste automático reescribe solo su literal', () => {
  const code = `const radio = 42\nconst saludo = 'hola'\ncaja(0, 0, radio, radio, 0, color)\nescribir(saludo, 1, 1, 10, '#ffffff')`
  const numero = reescribirLiteral(code, 'radio', 80)
  assert.ok('codigo' in numero)
  assert.match(numero.codigo, /const radio = 80/)
  const texto = reescribirLiteral(numero.codigo, 'saludo', 'adiós "mundo"')
  assert.ok('codigo' in texto)
  assert.match(texto.codigo, /const saludo = "adiós \\"mundo\\""/)
  const lista = declaracionesDePieza(texto.codigo)
  assert.equal(lista.find((a) => a.nombre === 'Radio')?.valor, 80)
  assert.equal(lista.find((a) => a.nombre === 'Saludo')?.valor, 'adiós "mundo"')
  assert.ok('error' in reescribirLiteral(code, 'radio', 'no es número'))
})

test('fijarAjustes guarda los declarados y reescribe los automáticos', () => {
  const declarado = fijarAjustes(CONTROLES, {}, { Radio: 240, Color: '#00ff00' })
  assert.equal(declarado.ajustes.Radio, 240)
  assert.equal(declarado.ajustes.Color, '#00ff00')
  assert.equal(declarado.declaraciones.find((a) => a.nombre === 'Radio')?.valor, 240)
  const auto = fijarAjustes('const radio = 20\ncirculo(0, 0, radio, color)', {}, { Radio: 60 })
  assert.match(auto.codigo, /const radio = 60/)
  assert.throws(() => fijarAjustes(CONTROLES, {}, { NoExiste: 1 }), /No existe el ajuste/)
})
