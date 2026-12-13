import assert from 'node:assert/strict'
import { test } from 'node:test'
import { estiloEnInstante, familiasDeHtml, htmlSeMueve, idDeFamilia, limpiarHtml, marcoHtml, pesosDeHtml, retrasos, revisarHtml, LIMITE_HTML } from './htmllayer.ts'

test('al limpiar el HTML se quitan marcos, enlaces javascript: y <link>, y se avisa de cada cosa; los guiones se quedan', () => {
  const { html, avisos } = limpiarHtml(
    '<div onclick="go()">Hola</div><script>alert(2)</script><iframe src="x"></iframe><a href="javascript:alert(3)">a</a><link rel="stylesheet" href="a.css"><style>@import url(x.css);</style>',
  )
  assert.doesNotMatch(html, /iframe|javascript:|<link/i)
  assert.match(html, /<div onclick="go\(\)">Hola<\/div><script>alert\(2\)<\/script>/)
  assert.ok(avisos.some((a) => /marcos/.test(a)))
  assert.ok(avisos.some((a) => /@import/.test(a)))
  // Lo que está bien no se toca ni avisa.
  assert.deepEqual(limpiarHtml('<p class="a">Hola</p>'), { html: '<p class="a">Hola</p>', avisos: [] })
})

test('las bibliotecas solo se cargan por https de los sitios permitidos; las demás se quitan con aviso', () => {
  const bueno = '<script src="https://cdn.jsdelivr.net/npm/gsap@3/dist/gsap.min.js"></script>'
  assert.deepEqual(limpiarHtml(bueno), { html: bueno, avisos: [] })
  for (const malo of ['<script src="http://cdn.jsdelivr.net/x.js"></script>', '<script src="https://ejemplo.com/x.js"></script>', "<script src='gsap.js'></script>"]) {
    const { html, avisos } = limpiarHtml(`<p>a</p>${malo}`)
    assert.equal(html, '<p>a</p>', malo)
    assert.match(avisos[0] ?? '', /Se quitó el guion/)
  }
  assert.ok(limpiarHtml('<script type="module">import x from "https://esm.sh/x"</script>').avisos.some((a) => /module/.test(a)))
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
  // Con guion puede cambiar en cualquier cuadro.
  assert.equal(htmlSeMueve('<p>a</p><script>document.body.dataset.x = 1</script>'), true)
})
