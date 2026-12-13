import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CSP_GUION, documentoConGuion, esMensajeGuion, FECHA_GUION, guionPermitido, instalarReloj, PASO_GUION, tieneGuion, type VentanaReloj } from './htmlguion.ts'

/** Una ventana falsa con lo que toca el reloj. */
function ventana(): VentanaReloj {
  const nula = () => 0
  return {
    performance: { now: () => 12345 } as unknown as Performance,
    Date,
    Math: Object.create(Math) as Math,
    setTimeout: nula as unknown as VentanaReloj['setTimeout'],
    setInterval: nula as unknown as VentanaReloj['setInterval'],
    clearTimeout: nula,
    clearInterval: nula,
    requestAnimationFrame: nula,
    cancelAnimationFrame: nula,
  }
}

/** El reloj tal y como va dentro del marco: desde su texto, sin nada de este archivo. */
const relojComoTexto = new Function(`return ${instalarReloj.toString()}`)() as typeof instalarReloj

test('el reloj va con el segundo del video: performance.now, Date y requestAnimationFrame', () => {
  const w = ventana()
  const vistos: number[] = []
  const reloj = relojComoTexto(w, () => {}, () => {})
  const cuadro = (instante: number) => {
    vistos.push(instante)
    w.requestAnimationFrame(cuadro)
  }
  w.requestAnimationFrame(cuadro)
  reloj.empezar()
  assert.equal(w.performance.now(), 0)
  assert.equal(w.Date.now(), FECHA_GUION)
  reloj.avanzar(50)
  assert.equal(w.performance.now(), 50)
  assert.equal(new w.Date().getTime(), FECHA_GUION + 50)
  // Un cuadro en 0 y luego cada 1/60 s: 16,7, 33,3 y 50.
  assert.deepEqual(
    vistos.map((v) => Math.round(v * 10) / 10),
    [0, 16.7, 33.3, 50],
  )
  // Una fecha con valores sigue siendo esa fecha.
  assert.equal(new w.Date(2020, 0, 1).getFullYear(), 2020)
})

test('los temporizadores saltan a su hora, en orden, y los intervalos se repiten hasta que se quitan', () => {
  const w = ventana()
  const lista: string[] = []
  const reloj = relojComoTexto(w, () => {}, () => {})
  w.setTimeout(() => lista.push(`b@${w.performance.now()}`), 30)
  w.setTimeout(() => lista.push(`a@${w.performance.now()}`), 10)
  const cada = w.setInterval(() => {
    lista.push(`i@${w.performance.now()}`)
    if (lista.filter((x) => x.startsWith('i')).length === 3) w.clearInterval(cada)
  }, 20)
  const quitado = w.setTimeout(() => lista.push('nunca'), 5)
  w.clearTimeout(quitado)
  reloj.empezar()
  reloj.avanzar(200)
  assert.deepEqual(lista, ['a@10', 'i@20', 'b@30', 'i@40', 'i@60'])
})

test('llegar a un instante de un salto o a pasos da lo mismo, y el azar se repite', () => {
  const recorrido = (saltos: number[]) => {
    const w = ventana()
    let x = 0
    const azar: number[] = []
    const reloj = relojComoTexto(w, () => {}, () => {})
    const cuadro = () => {
      x += 3
      azar.push(w.Math.random())
      w.requestAnimationFrame(cuadro)
    }
    w.requestAnimationFrame(cuadro)
    reloj.empezar()
    for (const s of saltos) reloj.avanzar(s)
    return { x, azar }
  }
  const deUnSalto = recorrido([1000])
  const aPasos = recorrido([41.7, 83.3, 125, 400, 999.9, 1000])
  assert.deepEqual(aPasos, deUnSalto)
  assert.equal(deUnSalto.x, 3 * (1 + Math.floor(1000 / PASO_GUION + 1e-6)))
  assert.ok(deUnSalto.azar.every((n) => n >= 0 && n < 1))
})

test('un fallo del guion se avisa y el reloj sigue; un setTimeout(…, 0) sin fin no lo cuelga', () => {
  const w = ventana()
  const errores: string[] = []
  const reloj = relojComoTexto(w, () => {}, (texto) => errores.push(texto))
  w.setTimeout(() => {
    throw new Error('roto')
  }, 5)
  const otraVez = () => w.setTimeout(otraVez, 0)
  otraVez()
  reloj.empezar()
  reloj.avanzar(100)
  assert.deepEqual(errores, ['roto'])
  assert.equal(w.performance.now(), 100)
})

test('qué trae guion y qué bibliotecas se pueden cargar', () => {
  assert.equal(tieneGuion('<p>a</p><SCRIPT>x()</SCRIPT>'), true)
  assert.equal(tieneGuion('<p>script</p>'), false)
  assert.equal(guionPermitido('https://unpkg.com/animejs@3/lib/anime.min.js'), true)
  assert.equal(guionPermitido('https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js'), true)
  assert.equal(guionPermitido('http://unpkg.com/x.js'), false)
  assert.equal(guionPermitido('https://unpkg.com.ejemplo.com/x.js'), false)
  assert.equal(guionPermitido('gsap.min.js'), false)
})

test('el documento del marco no deja salir a internet y pone el reloj antes que el HTML', () => {
  const doc = documentoConGuion({ ancho: 1920, alto: 1080, letras: '', cabeza: '', cuerpo: '<p id="hola">a</p><script>x()</script>' })
  assert.match(CSP_GUION, /default-src 'none'/)
  assert.doesNotMatch(CSP_GUION, /https?:|connect-src \*/)
  assert.ok(doc.includes(CSP_GUION))
  assert.ok(doc.indexOf('instalar') < doc.indexOf('<p id="hola">'))
  assert.match(doc, /width:1920px;height:1080px/)
  assert.equal(esMensajeGuion({ primecut: 'html', tipo: 'cuadro' }), true)
  assert.equal(esMensajeGuion({ primecut: 'otro', tipo: 'cuadro' }), false)
  assert.equal(esMensajeGuion('html'), false)
})
