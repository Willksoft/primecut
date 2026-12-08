/**
 * Pruebas de la orden de internet (web.ts) sin red: páginas y catálogo de letras de muestra.
 */
import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseWebFont } from '../ui/src/model/title.ts'
import { direccion, enlacesDeHtml, fichaDeLetra, fuentes, leer, PARA_MOTION, resultadosDeDuck, textoDeHtml } from './web.ts'
import { call } from './tools.ts'

const cache = mkdtempSync(join(tmpdir(), 'primecut-web-'))
process.env.PRIMECUT_CACHE = cache
after(() => rmSync(cache, { recursive: true, force: true }))

const letra = (id: string, family: string, category: string, weights: number[], extra: Record<string, unknown> = {}) => ({
  id,
  family,
  subsets: ['latin', 'latin-ext'],
  defSubset: 'latin',
  weights,
  styles: ['normal', 'italic'],
  category,
  license: 'OFL-1.1',
  ...extra,
})
writeFileSync(
  join(cache, 'fontsource.json'),
  JSON.stringify([
    letra('inter', 'Inter', 'sans-serif', [100, 200, 300, 400, 500, 600, 700, 800, 900], { variable: true }),
    letra('bebas-neue', 'Bebas Neue', 'display', [400], { styles: ['normal'], subsets: ['latin'] }),
    letra('barlow-condensed', 'Barlow Condensed', 'sans-serif', [100, 300, 400, 600, 800, 900]),
    letra('playfair-display', 'Playfair Display', 'serif', [400, 700, 900]),
    letra('material-icons', 'Material Icons', 'icons', [400]),
    { id: '../mala', family: 'Mala', weights: [400], styles: ['normal'], subsets: ['latin'], category: 'serif' },
  ]),
)

test('direcciones: solo http(s) de fuera, nunca el equipo ni la red de casa', () => {
  assert.equal(direccion('https://fonts.google.com/').hostname, 'fonts.google.com')
  for (const mala of ['http://localhost:3000', 'http://127.0.0.1/x', 'http://192.168.1.1/', 'http://[::1]/', 'file:///C:/Windows/win.ini', 'ftp://x.com/a', 'no es una dirección'])
    assert.throws(() => direccion(mala), Error, mala)
  assert.throws(() => leer('http://localhost:8080/secreto'), Error)
})

test('una página se queda en su texto: títulos, listas y tablas, sin menús ni scripts', () => {
  const html = `<html><head><title>Kinetic type &amp; más</title><script>alert(1)</script><style>p{}</style></head>
    <body><nav><a href="/">Inicio</a><a href="/precios">Precios</a></nav>
    <main><h1>Tipografía cinética</h1><p>El texto entra palabra a palabra con&nbsp;rebote.</p>
    <ul><li>Escala</li><li>Desenfoque de movimiento</li></ul>
    <table><tr><td>Bebas</td><td>titulares</td></tr></table>
    <p>${'Más detalle sobre el ritmo y la curva de la animación. '.repeat(40)}</p></main>
    <footer>© 2026</footer></body></html>`
  const { titulo, texto } = textoDeHtml(html)
  assert.equal(titulo, 'Kinetic type & más')
  assert.match(texto, /# Tipografía cinética/)
  assert.match(texto, /con rebote/)
  assert.match(texto, /- Escala/)
  assert.match(texto, /Bebas \| titulares/)
  assert.doesNotMatch(texto, /alert|Precios|© 2026/)
  const enlaces = enlacesDeHtml(html, 'https://ejemplo.com/blog/')
  assert.ok(enlaces.some((e) => e.url === 'https://ejemplo.com/precios' && e.texto === 'Precios'))
})

test('los resultados del buscador salen con su dirección real y sin anuncios', () => {
  const html = `
    <div class="result results_links result--ad"><a class="result__a" href="https://duckduckgo.com/y.js?ad=1">Anuncio</a></div>
    <div class="result results_links"><h2><a rel="nofollow" class="result__a" href="//duckduckgo.com/l/?uddg=https%3A%2F%2Fwww.schoolofmotion.com%2Fblog%2Fkinetic&amp;rut=x">Kinetic <b>Typography</b></a></h2>
    <a class="result__snippet" href="#">How to animate <b>type</b> in After Effects.</a></div>
    <div class="result results_links"><a class="result__a" href="https://helpx.adobe.com/after-effects.html">Adobe</a><div class="result__snippet">Guía oficial</div></div>`
  const r = resultadosDeDuck(html)
  assert.equal(r.length, 2)
  assert.deepEqual(r[0], { titulo: 'Kinetic Typography', url: 'https://www.schoolofmotion.com/blog/kinetic', resumen: 'How to animate type in After Effects.' })
  assert.equal(r[1].url, 'https://helpx.adobe.com/after-effects.html')
  assert.equal(r[1].resumen, 'Guía oficial')
})

test('letras libres: sin búsqueda, las de motion primero; cada una con su «fuente» válido para las capas', () => {
  const sin = fuentes()
  assert.equal(sin.fuentes[0].nombre, 'Inter')
  assert.ok(sin.fuentes.every((f) => f.para), 'sin búsqueda solo salen las recomendadas')
  assert.ok(!sin.fuentes.some((f) => f.nombre === 'Material Icons'))
  for (const f of sin.fuentes) assert.ok(parseWebFont(f.fuente), f.fuente)
  // El nombre exacto gana a uno parecido que el buscador puntúe antes.
  assert.equal(fuentes({ buscar: 'barlow condensed' }).fuentes[0].nombre, 'Barlow Condensed')
  const bebas = fuentes({ buscar: 'bebas' }).fuentes[0]
  assert.equal(bebas.nombre, 'Bebas Neue')
  assert.match(bebas.aviso ?? '', /latin-ext/)
  const cond = fuentes({ buscar: 'condensed', pesoMinimo: 800 })
  assert.deepEqual(cond.fuentes.map((f) => f.nombre), ['Barlow Condensed'])
  assert.deepEqual(fuentes({ categoria: 'con remates' }).fuentes.map((f) => f.nombre), ['Playfair Display'])
  assert.throws(() => fuentes({ categoria: 'gótica' }), /categoria/)
  const inter = fichaDeLetra({ id: 'inter', family: 'Inter', subsets: ['latin'], defSubset: 'latin', weights: [300, 500, 900], styles: ['normal'], category: 'sans-serif' })
  assert.deepEqual(parseWebFont(inter.fuente)?.regular, 300)
  assert.equal(new Set(PARA_MOTION.map((m) => m.id)).size, PARA_MOTION.length)
})

test('la orden primecut_web: fuentes por la puerta de siempre y errores claros', () => {
  const r = call('primecut_web', { accion: 'fuentes', buscar: 'playfair' }) as { fuentes: { fuente: string }[] }
  assert.match(r.fuentes[0].fuente, /^web:playfair-display:/)
  assert.throws(() => call('primecut_web', { accion: 'leer' }), /url/)
  assert.throws(() => call('primecut_web', { accion: 'bailar' }), /buscar, leer, fuentes/)
})
