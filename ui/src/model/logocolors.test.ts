import assert from 'node:assert/strict'
import { test } from 'node:test'
import { colorsFromLogo, luma, paletteOf, paletteOfSvg, pieceColorsFromLogo, readsOn } from './logocolors.ts'

/** Una imagen de prueba: tantos píxeles de cada color (RGBA). */
const pixels = (...parts: [rgba: number[], n: number][]) => parts.flatMap(([c, n]) => Array.from({ length: n }, () => c).flat())

test('los colores de un logo: los que más se ven, sin los transparentes, y si tiene mucho negro o blanco', () => {
  const logo = paletteOf(pixels([[216, 27, 60, 255], 60], [[20, 20, 20, 255], 30], [[0, 0, 0, 0], 500]))
  assert.equal(logo.colors[0], '#d81b3c')
  assert.equal(logo.colors.length, 2)
  assert.ok(logo.dark > 0.3 && logo.light === 0)
  assert.equal(readsOn(logo), 'claro')
})

test('los colores de un SVG salen de sus rellenos y trazos', () => {
  const logo = paletteOfSvg('<svg><circle fill="#d81b3c"/><path fill="#D81B3C" stroke="#fff"/><rect style="fill:#123456"/></svg>')
  assert.deepEqual(logo.colors, ['#d81b3c', '#ffffff', '#123456'])
})

test('una intro toma el color del logo como acento y deja fondo y texto que se lean', () => {
  // Logo rojo con letras negras sobre un fondo oscuro: el fondo pasa a claro y el texto a oscuro.
  const red = paletteOf(pixels([[216, 27, 60, 255], 50], [[15, 15, 15, 255], 50]))
  const [accent, back, text] = colorsFromLogo(red, ['#00b4ff', '#0f1b2d', '#ffffff'])
  assert.equal(accent, '#d81b3c')
  assert.ok(luma(back) > 150, back)
  assert.ok(luma(text) < 110, text)
  // Logo blanco y verde sobre un fondo claro: el fondo pasa a oscuro y el texto a claro.
  const white = paletteOf(pixels([[255, 255, 255, 255], 50], [[30, 180, 90, 255], 50]))
  const [a2, b2, t2] = colorsFromLogo(white, ['#ff3b5c', '#ffffff', '#111111'])
  assert.equal(a2, '#1eb45a')
  assert.ok(luma(b2) < 60 && luma(t2) > 150)
  // Si el acento se pierde en el fondo, el fondo cambia.
  const [, b3] = colorsFromLogo(paletteOf(pixels([[255, 90, 54, 255], 10])), ['#000000', '#ff5a36', '#ffffff'])
  assert.notEqual(b3, '#ff5a36')
  // Un logo gris no trae acento: se queda el de la pieza.
  assert.equal(colorsFromLogo(paletteOf(pixels([[128, 128, 128, 255], 10])), ['#00b4ff', '#ffffff', '#111111'])[0], '#00b4ff')
})

test('en las intros cambian los tres colores; en las demás piezas con logo, solo el acento', () => {
  const red = paletteOf(pixels([[216, 27, 60, 255], 10]))
  assert.equal(pieceColorsFromLogo('li-confeti', ['#2f6bff', '#ffd23f', '#14151a'], red)[0], '#d81b3c')
  assert.deepEqual(pieceColorsFromLogo('lg-card', ['#2f6bff', '#ffd23f', '#14151a', '#000000'], red), ['#d81b3c', '#ffd23f', '#14151a', '#000000'])
  assert.deepEqual(pieceColorsFromLogo('li-confeti', ['#2f6bff'], { colors: [], dark: 0, light: 0 }), ['#2f6bff'])
})
