import assert from 'node:assert/strict'
import { test } from 'node:test'
import { estiloEnInstante, familiasDeHtml, htmlSeMueve, idDeFamilia, limpiarHtml, marcoHtml, pesosDeHtml, retrasos, revisarHtml, LIMITE_HTML } from './htmllayer.ts'

test('al limpiar el HTML se quitan guiones, marcos, eventos y enlaces javascript:, y se avisa de cada cosa', () => {
  const { html, avisos } = limpiarHtml(
    '<div onclick="alert(1)">Hola</div><script>alert(2)</script><iframe src="x"></iframe><a href="javascript:alert(3)">a</a><link rel="stylesheet" href="a.css"><style>@import url(x.css);</style>',
  )
  assert.doesNotMatch(html, /script|iframe|onclick|javascript:|<link/i)
  assert.match(html, /<div>Hola<\/div>/)
  assert.ok(avisos.some((a) => /guiones|<script>/i.test(a)))
  assert.ok(avisos.some((a) => /@import/.test(a)))
  // Lo que está bien no se toca ni avisa.
  assert.deepEqual(limpiarHtml('<p class="a">Hola</p>'), { html: '<p class="a">Hola</p>', avisos: [] })
})

test('revisar el HTML: vacío, demasiado largo o sin etiquetas', () => {
  assert.match(revisarHtml('  ') ?? '', /vacía/)
  assert.match(revisarHtml('solo texto') ?? '', /etiqueta/)
  assert.match(revisarHtml(`<p>${'x'.repeat(LIMITE_HTML)}</p>`) ?? '', /largo/)
  assert.equal(revisarHtml('<h1>Hola</h1>'), undefined)
})

test('el marco se escribe para 1080 de alto con el ancho de su formato', () => {
  assert.deepEqual(marcoHtml(1920, 1080), { ancho: 1920, alto: 1080 })
  assert.deepEqual(marcoHtml(540, 960), { ancho: 608, alto: 1080 })
})

test('los retrasos de CSS se leen en segundos, con milisegundos y varias animaciones', () => {
  assert.deepEqual(retrasos('0.2s, 300ms'), [0.2, 0.3])
  assert.deepEqual(retrasos('-1s'), [-1])
  assert.deepEqual(retrasos(''), [])
})

test('el CSS de un instante congela cada animación en su segundo, también las de ::before', () => {
  const css = estiloEnInstante(
    [
      { indice: 0, retrasos: [0.5] },
      { indice: 1, pseudo: '::before', retrasos: [0, 1] },
    ],
    2,
  )
  assert.match(css, /\*::before[^{]*\{transition:none!important;animation-play-state:paused!important\}/)
  assert.match(css, /\[data-pc="0"\]\{animation-delay:-1\.5s!important/)
  assert.match(css, /\[data-pc="1"\]::before\{animation-delay:-2s,-1s!important/)
})

test('las letras del HTML: familias sin las genéricas, pesos con 400 y 700 y su nombre en el catálogo', () => {
  const codigo = '<style>h1{font-family:"DM Sans", sans-serif;font-weight:800}p{font-family:Inter,system-ui;font-weight:bold}</style><h1>a</h1>'
  assert.deepEqual(familiasDeHtml(codigo), ['DM Sans', 'Inter'])
  assert.deepEqual(pesosDeHtml(codigo), [400, 700, 800])
  assert.equal(idDeFamilia('DM Sans'), 'dm-sans')
  assert.equal(idDeFamilia('Space Grotesk'), 'space-grotesk')
})

test('se sabe si el HTML se mueve: con animaciones sí, quieto no', () => {
  assert.equal(htmlSeMueve('<style>p{animation:a 1s}</style><p>a</p>'), true)
  assert.equal(htmlSeMueve('<p style="color:red">a</p>'), false)
})
