import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import * as core from './core.ts'
import { call } from './tools.ts'

const folder = mkdtempSync(join(tmpdir(), 'primecut-svg-'))
process.on('exit', () => rmSync(folder, { recursive: true, force: true }))

const CARD = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
  <defs><linearGradient id="fondo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e8eefc"/></linearGradient></defs>
  <g id="Tarjeta">
    <rect x="20" y="20" width="360" height="260" rx="16" fill="url(#fondo)" stroke="#d8deea" stroke-width="2"/>
    <text x="40" y="70" font-family="Arial" font-size="24" fill="#111827">Hola</text>
    <g id="Boton" transform="translate(40 220)">
      <rect width="120" height="40" rx="8" fill="#2563eb"/>
      <text x="60" y="25" text-anchor="middle" font-family="Arial" font-size="16" font-weight="bold" fill="#ffffff">Enviar</text>
    </g>
    <path d="M330 60a14 14 0 1 0 0.01 0Z" fill="#f59e0b"/>
  </g>
</svg>`

type Reply = { capas?: number; nombres?: string[]; compuestos?: number; avisos?: string[]; proyecto?: { totalCapas?: number } }

test('primecut_svg mete una tarjeta de Figma como capas editables', () => {
  const file = join(folder, 'tarjeta.primecut')
  core.newProject(file, { format: '16:9', seconds: 8 })
  const made = call('primecut_svg', { proyecto: file, texto: CARD, en: 1, segundos: 4 }) as Reply
  assert.equal(made.capas, 5)
  assert.deepEqual(made.nombres, ['Tarjeta: Rectángulo', 'Tarjeta: Texto', 'Tarjeta: Boton: Rectángulo', 'Tarjeta: Boton: Texto', 'Tarjeta: Trazado'])
  const saved = core.load(file)
  assert.equal(saved.items.length, 5)
  assert.ok(saved.items.every((item) => item.at === 1 && item.to === 4 && item.title))
  const card = saved.items[0].title!
  assert.equal(card.shape!.kind, 'rect')
  assert.equal(card.color, '#ffffff')
  assert.equal(card.shape!.color2, '#e8eefc')
  assert.equal(card.shape!.paint, 'angulo')
  assert.equal(card.outline, '#d8deea')
  const send = saved.items.find((item) => item.title!.text === 'Enviar')!
  assert.equal(send.title!.font, 'arial')
  assert.equal(send.title!.bold, true)
  assert.equal(send.title!.color, '#ffffff')
  assert.equal(send.title!.align, 'center')
  const icon = saved.items.at(-1)!.title!
  assert.equal(icon.shape!.kind, 'free')
  assert.ok(icon.shape!.contours!.length > 0)
  // El proyecto guardado se vuelve a abrir igual.
  const again = core.load(file)
  assert.equal(again.items.length, 5)
  assert.equal(again.items.at(-1)!.title!.shape!.contours!.length, icon.shape!.contours!.length)
})

test('primecut_svg lee un archivo .svg y agrupa lo que no cabe en las pistas', () => {
  const file = join(folder, 'muchas.primecut')
  core.newProject(file, { format: '16:9', seconds: 8 })
  const svg = join(folder, 'muchas.svg')
  const rects = Array.from({ length: 70 }, (_, i) => `<rect x="${(i % 10) * 10}" y="${Math.floor(i / 10) * 10}" width="8" height="8" fill="#3366cc"/>`).join('')
  writeFileSync(svg, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${rects}</svg>`)
  const made = call('primecut_svg', { proyecto: file, archivo: svg, en: 0, segundos: 3 }) as Reply
  assert.equal(made.capas, 70)
  assert.ok(made.compuestos && made.compuestos >= 2, `${made.compuestos}`)
  const saved = core.load(file)
  assert.equal(saved.items.length, made.compuestos)
  const inside = saved.items.reduce((sum, item) => sum + (item.inner?.items.length ?? 0), 0)
  assert.equal(inside, 70)
})

test('primecut_svg avisa de lo que no puede convertir', () => {
  const file = join(folder, 'avisos.primecut')
  core.newProject(file, { format: '9:16', seconds: 5 })
  const made = call('primecut_svg', {
    proyecto: file,
    en: 0,
    segundos: 2,
    texto: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><foreignObject width="5" height="5"><div>x</div></foreignObject><rect width="4" height="4"/><image href="https://ejemplo.com/a.png" width="4" height="4"/></svg>',
  }) as Reply
  assert.equal(made.capas, 1)
  assert.ok(made.avisos?.some((aviso) => /foreignobject/i.test(aviso)))
  assert.ok(made.avisos?.some((aviso) => /fuera/i.test(aviso)))
})
