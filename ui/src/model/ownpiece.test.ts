import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dibujarPieza, EJEMPLO_PIEZA, LienzoFalso, probarPieza, validarPieza, type ErrorPieza } from './ownpiece.ts'

const codigo = (source: string): string => source
const rechaza = (source: string) => {
  const estatico = validarPieza(source)
  if (estatico) return estatico
  const r = probarPieza(source, { ancho: 1778, alto: 1000 })
  assert.equal(r.ok, false, `debería fallar: ${source}`)
  assert.ok(r.error, `debería dar un error con línea: ${source}`)
  return r.error as ErrorPieza
}

test('el guion de ejemplo y las ayudas básicas se dibujan', () => {
  const r = probarPieza(EJEMPLO_PIEZA, { ancho: 1778, alto: 1000, colores: ['#3b4bff', '#7b2cff', '#0aa3ff'], texto: 'Hola' })
  assert.equal(r.ok, true, r.error?.mensaje)
  assert.ok(r.dibujos > 20)
  assert.ok(r.pasos > 100)
  assert.deepEqual(r.avisos, [])
})

test('las variables, funciones, listas, objetos y bucles valen', () => {
  const source = codigo(`
    const cosas = { a: 1, b: [2, 3, 4] }
    const { a, b, b: [primero, ...resto] } = cosas
    function dobla(x) { return x * 2 }
    let total = 0
    for (let i = 0; i < b.length; i++) total += b[i]
    for (const n of resto) total += n
    while (total < 20) { total++ }
    const suma = (x, y = 1) => x + y
    const copia = [...b]
    if (total > 10 && a === 1) {
      caja(100, 100, dobla(50), suma(total, copia.length), 8, color)
    }
  `)
  const r = probarPieza(source, { ancho: 1778, alto: 1000, colores: ['#ffffff'] })
  assert.equal(r.ok, true, r.error?.mensaje)
})

test('las fotos de la capa se dibujan con foto()', () => {
  const r = probarPieza('foto(0, 0, 0, W, H, 24)', { fotos: [{ width: 1000, height: 1000 }] })
  assert.equal(r.ok, true, r.error?.mensaje)
  assert.equal(r.dibujos, 1)
})

test('azar y ruido son repetibles; el lienzo no tiene azar', () => {
  const uno = probarPieza('circulo(azar(3) * W, ruido(2) * H, 20, color)', { colores: ['#ffffff'] })
  const dos = probarPieza('circulo(azar(3) * W, ruido(2) * H, 20, color)', { colores: ['#ffffff'] })
  assert.deepEqual([uno.ok, uno.dibujos], [true, 1])
  assert.deepEqual([dos.ok, dos.dibujos], [true, 1])
})

test('un save sin restore se cierra solo, también si el guion falla', () => {
  class Contador extends LienzoFalso {
    saves = 0
    restores = 0
    override save(): void {
      this.saves++
    }
    override restore(): void {
      this.restores++
    }
  }
  const bueno = new Contador()
  const a = dibujarPieza({ codigo: 'g.save(); g.translate(10, 10); circulo(0, 0, 5, color)', lienzo: bueno, ancho: 1000, alto: 1000, segundos: 0, duracion: 4, escala: 1 })
  assert.equal(a.ok, true)
  assert.deepEqual([bueno.saves, bueno.restores], [1, 1])
  const malo = new Contador()
  const b = dibujarPieza({ codigo: 'g.save(); g.save(); circulo(0, 0, -1, color)', lienzo: malo, ancho: 1000, alto: 1000, segundos: 0, duracion: 4, escala: 1 })
  assert.equal(b.ok, false)
  assert.deepEqual([malo.saves, malo.restores], [2, 2])
})

test('lo que no está en la lista blanca se rechaza con línea y columna', () => {
  const casos = [
    'this.x', 'globalThis.x', 'window.x', 'fetch("x")', 'import("x")', 'new Map()', 'class A {}', 'async function f() {}',
    'function* f() {}', 'try { } catch (e) { }', 'throw 1', 'with ({}) { }', 'let r = /x/', 'label: while (true) {}',
    '({}).toString()', '({}).__proto__', 'a.constructor', 'Function("return 1")', 'eval("1")', 'Date.now()',
  ]
  for (const source of casos) {
    const error = rechaza(source)
    assert.ok(error.linea >= 1 && error.mensaje.length > 0, source)
  }
})

test('accesos hostiles a propiedades, claves calculadas y asas acaban en error controlado', () => {
  const casos = [
    'const o = {}; o["con" + "structor"]',
    'const o = {}; o[[]] = 1',
    'const o = {}; o[{}]',
    'const o = {}; o.__proto__ = 1',
    'g["__proto__"]',
    'g.constructor',
    'g.save = 1',
    'g.lineWidth = () => 1',
    'g.arc(0, 0, g.createLinearGradient(0, 0, 1, 1), 0, 1)',
    'g.fillStyle = {}',
    'g.measureText("hola").width = 3',
    'Math.random()',
    'g.font = "10px serif"',
    'g.filter = "blur(2px)"',
    'circulo(0, 0, "3", color)',
    'for (const x of {}) { }',
  ]
  for (const source of casos) rechaza(source)
})

test('los topes cortan sin colgar: bucle, recursión, lista y texto', () => {
  rechaza('while (true) { }')
  rechaza('function f() { f() } f()')
  rechaza('const a = []; while (true) a.push(1)')
  rechaza('"x".repeat(999999)')
  rechaza('"x".padStart(999999999)')
  rechaza('"x".replaceAll("x", "y".repeat(9000))')
  rechaza(`const a = ${JSON.stringify(Array.from({ length: 25_000 }, () => 0))}`)
})

test('las claves de objeto se revisan también después de calcularlas', () => {
  const r = probarPieza('const o = {}; o["cons" + "tructor"] = 1', {})
  assert.equal(r.ok, false)
  assert.match(r.error?.mensaje ?? '', /constructor/)
})

/** Lo que el guion escribe, para mirar sus valores. */
function written(code: string): string[] {
  const canvas = new LienzoFalso()
  const out: string[] = []
  canvas.fillText = (value?: string) => void out.push(String(value))
  const run = dibujarPieza({ codigo: code, lienzo: canvas, ancho: 1000, alto: 1000, segundos: 1, duracion: 4, escala: 1 })
  assert.equal(run.error?.mensaje, undefined)
  return out
}
const say = (expression: string) => `escribir(\`\${${expression}}\`, 1, 1, 10, '#ffffff')`
const fails = (code: string, reason: RegExp) => {
  const run = probarPieza(code, { segundos: [1] })
  assert.equal(run.ok, false, code.slice(0, 60))
  assert.match(run.error!.mensaje, reason, code.slice(0, 60))
}

test('asignar cambia la variable de fuera, también desde bucles, condiciones y funciones', () => {
  assert.deepEqual(written(`let x = 0; for (let i = 0; i < 3; i++) { x = x + 1 } if (x) { x = x * 10 } ${say('x')}`), ['30'])
  assert.deepEqual(written(`let a = 1; let b = 2; function swap() { [a, b] = [b, a] } swap(); ${say("a + ',' + b")}`), ['2,1'])
  assert.deepEqual(written(`let last = 0; for (last of [4, 5]) {} ${say('last')}`), ['5'])
  fails('const x = 1; x = 2', /constante/)
  fails('y = 2', /decláralo/)
})

test('ordenar, unir y redondear funcionan como se espera', () => {
  assert.deepEqual(written(`const a = [{z: 3}, {z: 1}, {z: 2}]; a.sort((p, q) => p.z - q.z); ${say("a.map((p) => p.z).join('')")}`), ['123'])
  assert.deepEqual(written(`const a = [10, 9, 1]; ${say("a.sort().join(' ')")}`), ['1 9 10'])
  assert.deepEqual(written(`const a = [1]; const b = a.concat([2], 3); ${say("a.length + '/' + b.length")}`), ['1/3'])
  assert.deepEqual(written(say('(3.14159).toFixed(2)')), ['3.14'])
  assert.deepEqual(written(`const a = ['', '', 'x']; ${say("a.join('-')")}`), ['--x'])
})

test('un guion no puede llenar la memoria copiando datos', () => {
  const big = 'const a = []; for (let i = 0; i < 19000; i++) a.push(0); const keep = [];'
  fails(`${big} while (true) keep.push(a.slice())`, /pasos/)
  fails(`${big} while (true) keep.push([...a])`, /pasos/)
  fails(`${big} while (true) keep.push(a.concat())`, /pasos/)
  fails("const keep = []; let i = 0; while (true) { keep.push('x'.repeat(1000) + i); i++ }", /pasos|elementos/)
  fails("const a = [1, 2]; const b = a < 1", /compara/)
})

test('un objeto del guion no se hace pasar por algo del intérprete', () => {
  fails("const f = { tipo: 'nativa', llamar: 1 }; f()", /no es una función/)
  fails("g.fillStyle = { tipo: 'anfitrion', nombre: 'degradado', real: 'x' }", /color o un degradado/)
})

test('los avisos de salirse del cuadro cuentan con translate', () => {
  assert.deepEqual(probarPieza("g.translate(500, 500); circulo(0, 0, 100, '#ffffff')", { ancho: 1000, alto: 1000 }).avisos, [])
  assert.deepEqual(probarPieza("g.save(); g.translate(5000, 0); circulo(0, 500, 10, '#ffffff'); g.restore()", { ancho: 1000, alto: 1000 }).avisos, ['Todo lo que dibuja queda fuera del cuadro.'])
})

test('escribir o medir textos enormes sin parar también tiene tope', () => {
  fails("const s = 'x'.repeat(1000).padEnd(10000, 'y'); while (true) g.fillText(s, 0, 0)", /letras/)
  fails("const s = 'x'.repeat(1000).padEnd(10000, 'y'); while (true) partir(s, 100, 20)", /pasos|letras/)
})

test('linea traza de un punto a otro; sin color ni grosor usa blanco y 2', () => {
  const r = probarPieza('linea(0, 0, W, H, color, 4)\nlinea(10, 10, 200, 40)\nlinea(0, H, W, 0, rgba(color, 0.5), 3)', { ancho: 1778, alto: 1000, colores: ['#ff3366'] })
  assert.equal(r.ok, true, r.error?.mensaje)
  assert.ok(r.dibujos >= 3, `dibujos ${r.dibujos}`)
})

test('los colores con transparencia valen en rgba y mezclarColor: lo invisible sigue invisible', () => {
  const r = probarPieza("g.fillStyle = rgba('#00000000', 0.8); g.fillRect(0, 0, W, H); g.fillStyle = mezclarColor('#ff000080', '#00f', 0.5); g.fillRect(0, 0, W, H); circulo(W / 2, H / 2, 40, rgba('#fff8', 1))", { ancho: 1000, alto: 1000 })
  assert.equal(r.ok, true, r.error?.mensaje)
  fails("g.fillStyle = rgba('#12345', 1); g.fillRect(0, 0, W, H)", /no es un color/)
})
