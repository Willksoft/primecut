import assert from 'node:assert/strict'
import { test } from 'node:test'
import { approxWidth, importSvg } from './svg-import.ts'
import { parsePathData, pathBounds } from './svg-path.ts'
import { parseXml, SvgXmlError } from './svg-xml.ts'

const CARD = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 400 300">
  <defs>
    <linearGradient id="fondo" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e8eefc"/>
    </linearGradient>
    <clipPath id="recorte"><rect x="20" y="20" width="360" height="260" rx="16"/></clipPath>
  </defs>
  <g id="Tarjeta" clip-path="url(#recorte)">
    <rect x="20" y="20" width="360" height="260" rx="16" fill="url(#fondo)" stroke="#d8deea" stroke-width="2"/>
    <text x="40" y="70" font-family="Arial" font-size="24" fill="#111827">Hola</text>
    <g id="Boton" transform="translate(40 220)">
      <rect width="120" height="40" rx="8" fill="#2563eb"/>
      <text x="60" y="25" text-anchor="middle" font-family="Arial" font-size="16" font-weight="bold" fill="#ffffff">Enviar</text>
    </g>
    <path d="M330 60a14 14 0 1 0 0.01 0Z" fill="#f59e0b"/>
  </g>
</svg>`

test('una tarjeta de Figma se convierte en capas con sus nombres, colores y medidas', () => {
  const result = importSvg(CARD, { aspect: 16 / 9 })
  assert.equal(result.width, 400)
  assert.equal(result.height, 300)
  // La escala: el lado largo ocupa el 90 % del alto del cuadro.
  const s = 0.9 / 400
  const layers = result.layers
  assert.equal(layers.length, 5)
  assert.deepEqual(layers.map((l) => l.name), ['Tarjeta: Rectángulo', 'Tarjeta: Texto', 'Tarjeta: Boton: Rectángulo', 'Tarjeta: Boton: Texto', 'Tarjeta: Trazado'])

  const card = layers[0]
  assert.equal(card.title.shape!.kind, 'rect')
  assert.ok(Math.abs(card.title.shape!.width - 360 * s) < 1e-9)
  assert.ok(Math.abs(card.title.shape!.height - 260 * s) < 1e-9)
  assert.ok(Math.abs(card.title.shape!.corner! - (2 * 16) / 260) < 1e-9)
  // Degradado lineal de arriba abajo.
  assert.equal(card.title.color, '#ffffff')
  assert.equal(card.title.shape!.color2, '#e8eefc')
  assert.equal(card.title.shape!.paint, 'angulo')
  assert.equal(card.title.shape!.angle, 90)
  assert.equal(card.title.outline, '#d8deea')
  assert.ok(card.title.shape!.stroke! > 0)

  const hello = layers[1]
  assert.equal(hello.title.text, 'Hola')
  assert.equal(hello.title.font, 'arial')
  assert.ok(Math.abs(hello.title.size - 24 * s) < 1e-9)
  assert.equal(hello.title.color, '#111827')
  assert.ok(Math.abs(hello.title.x - (0.5 + ((40 + approxWidth('Hola', 24) * 0.5) - 200) * s / (16 / 9))) < 1e-9)

  const button = layers[2]
  assert.ok(Math.abs(button.title.x - (0.5 + (100 - 200) * s / (16 / 9))) < 1e-9)
  assert.ok(Math.abs(button.title.y - (0.5 + (240 - 150) * s)) < 1e-9)
  assert.equal(button.title.color, '#2563eb')

  const send = layers[3]
  assert.equal(send.title.text, 'Enviar')
  assert.equal(send.title.align, 'center')
  assert.equal(send.title.color, '#ffffff')
  assert.equal(send.title.bold, true)

  // El icono es un trazado cerrado con su curva.
  const icon = layers[4]
  assert.equal(icon.title.shape!.kind, 'free')
  assert.ok(icon.title.shape!.contours!.length >= 1)
  assert.equal(icon.title.shape!.fill, undefined)
  assert.equal(icon.title.color, '#f59e0b')
  assert.equal(result.warnings.length, 0, result.warnings.join(' | '))
})

test('los arcos del trazado se convierten en curvas y la caja es la de verdad', () => {
  const contours = parsePathData('M10 50a40 40 0 1 0 80 0a40 40 0 1 0 -80 0Z')
  assert.equal(contours.length, 1)
  assert.equal(contours[0].closed, true)
  const box = pathBounds(contours)!
  assert.ok(Math.abs(box.minX - 10) < 0.6, `${box.minX}`)
  assert.ok(Math.abs(box.maxX - 90) < 0.6, `${box.maxX}`)
  assert.ok(Math.abs(box.minY - 10) < 0.6, `${box.minY}`)
  assert.ok(Math.abs(box.maxY - 90) < 0.6, `${box.maxY}`)
})

test('los subtrazados conservan los huecos y el sentido de relleno', () => {
  const result = importSvg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M2 2h20v20H2Zm6 6v8h8V8Z" fill-rule="evenodd" fill="#000"/></svg>')
  assert.equal(result.layers.length, 1)
  assert.equal(result.layers[0].title.shape!.contours!.length, 2)
  assert.equal(result.layers[0].title.shape!.fillRule, 'evenodd')
})

test('las imágenes solo entran si vienen incrustadas en el propio SVG', () => {
  const data = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAFgwJ/lEzJ7wAAAABJRU5ErkJggg=='
  const result = importSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><image href="${data}" x="1" y="1" width="8" height="8"/></svg>`)
  assert.equal(result.layers.length, 1)
  assert.equal(result.layers[0].source, 'imagen')
  assert.equal(result.layers[0].image?.mime, 'image/png')
  assert.ok(result.layers[0].image!.base64.length > 10)

  const external = importSvg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><image href="https://ejemplo.com/foto.png" width="8" height="8"/></svg>')
  assert.equal(external.layers.length, 0)
  assert.ok(external.warnings.some((w) => /fuera/i.test(w)))
})

test('un SVG de fuera no ejecuta scripts, no admite entidades y avisa de lo que no puede', () => {
  assert.throws(() => parseXml('<!DOCTYPE svg [<!ENTITY x "y">]><svg/>'), SvgXmlError)
  assert.throws(() => parseXml('<svg>&peligro;</svg>'), SvgXmlError)
  const result = importSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">
    <script>alert('no')</script>
    <mask id="m"><rect width="10" height="10"/></mask>
    <foreignObject width="10" height="10"><div>hola</div></foreignObject>
    <rect width="4" height="4" fill="#123456"/>
  </svg>`)
  assert.equal(result.layers.length, 1)
  assert.ok(result.warnings.some((w) => /foreignobject/i.test(w)))
  assert.ok(result.warnings.some((w) => /mask/i.test(w)))
})

test('lo que no cabe en las pistas se agrupa en compuestos editables', async () => {
  const { placeSvgLayers } = await import('./svg-import.ts')
  const { newClip } = await import('./timeline.ts')
  const { TITLE } = await import('./title.ts')
  const layers = Array.from({ length: 70 }, (_, i) => ({
    name: `Capa ${i}`,
    title: { text: '', size: 0.1, color: '#ffffff', box: false, bold: false, align: 'center' as const, x: 0.5, y: 0.5, flat: true, shape: { kind: 'rect', width: 0.1, height: 0.1 } },
    source: 'forma' as const,
  }))
  const placed = placeSvgLayers(layers, { at: 1, seconds: 4 }, (title, name) => ({ ...newClip(TITLE, 4), from: 0, to: 4, muted: true, at: 1, lane: 1, name, title }))
  assert.equal(placed.groups, 2)
  assert.equal(placed.items.length, 2)
  assert.equal(placed.items.reduce((sum, item) => sum + (item.inner?.items.length ?? 0), 0), 70)
  // Dentro de cada compuesto, cada capa conserva su sitio: no se apilan todas en la misma pista.
  for (const item of placed.items) {
    const lanes = item.inner!.items.map((inner) => inner.lane)
    assert.equal(new Set(lanes).size, lanes.length)
  }
})
