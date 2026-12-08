/**
 * Lo de motion que se añadió al final: expresiones, recortes que unen o excluyen y por luminosidad, y la máscara
 * animada en fotos y videos. Todo llega a las IA igual que a la persona.
 */
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import * as core from './core.ts'
import { specOf } from './layers.ts'
import { call } from './tools.ts'
import { compose } from '../ui/src/model/compose.ts'

const folder = mkdtempSync(join(tmpdir(), 'primecut-motion-'))
after(() => rmSync(folder, { recursive: true, force: true }))

const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg=='

test('expresiones desde el agente: se guardan, se leen y lo mal escrito se dice', () => {
  const file = join(folder, 'expresiones.primecut')
  core.newProject(file, { format: '16:9', seconds: 4 })
  call('primecut_capas', { proyecto: file, capas: [{ tipo: 'forma', nombre: 'Punto', en: 0, hasta: 4, forma: 'circle', expresiones: { x: 'wiggle(2, 0.05)', giro: 'value + time * 90' } }] })
  const saved = core.load(file)
  const dot = saved.items.find((i) => i.name === 'Punto')!
  assert.equal(dot.channels!.x!.expr, 'wiggle(2, 0.05)')
  assert.equal(dot.channels!.x!.keys.length, 1)
  const read = specOf(saved, core.ordered(saved).findIndex((i) => i.name === 'Punto') + 1) as { expresiones?: Record<string, string> }
  assert.deepEqual(read.expresiones, { x: 'wiggle(2, 0.05)', giro: 'value + time * 90' })
  assert.throws(() => call('primecut_capas', { proyecto: file, capas: [{ editar: 'Punto', expresiones: { x: 'fetch("x")' } }] }), /no vale: No existe la función «fetch»/)
  call('primecut_capas', { proyecto: file, capas: [{ editar: 'Punto', expresiones: { x: null } }] })
  assert.equal(core.load(file).items.find((i) => i.name === 'Punto')!.channels?.x, undefined)
})

test('recortar con otra capa: unir, excluir y por luminosidad', () => {
  const file = join(folder, 'unir.primecut')
  core.newProject(file, { format: '16:9', seconds: 3 })
  call('primecut_capas', {
    proyecto: file,
    capas: [
      { tipo: 'forma', nombre: 'Círculo', en: 0, hasta: 3, forma: 'circle' },
      { tipo: 'forma', nombre: 'Cuadro', en: 0, hasta: 3, forma: 'rect', mascaraDeCapa: { capa: 'Círculo', modo: 'unir' } },
      { tipo: 'forma', nombre: 'Degradado', en: 0, hasta: 3, forma: 'rect' },
      { tipo: 'texto', nombre: 'Título', en: 0, hasta: 3, texto: 'Hola', mascaraDeCapa: { capa: 'Degradado', luminosidad: true } },
    ],
  })
  const saved = core.load(file)
  const square = saved.items.find((i) => i.name === 'Cuadro')!
  assert.equal(square.matte!.mode, 'unir')
  const title = saved.items.find((i) => i.name === 'Título')!
  assert.equal(title.matte!.luma, true)
  const read = specOf(saved, core.ordered(saved).findIndex((i) => i.name === 'Cuadro') + 1) as { mascaraDeCapa?: unknown }
  assert.deepEqual(read.mascaraDeCapa, { capa: 'Círculo', modo: 'unir' })
  // La capa compuesta lleva el modo al dibujo.
  const scene = compose(saved.clips, saved.items, { width: 1920, height: 1080 }, () => ({ width: 1920, height: 1080 }))
  const cut = scene.tracks.flat().find((l) => l.title?.cutout?.mode === 'unir')
  assert.ok(cut, 'el cuadro se dibuja unido al círculo')
  assert.throws(() => call('primecut_capas', { proyecto: file, capas: [{ editar: 'Cuadro', mascaraDeCapa: { capa: 'Círculo', modo: 'mezclar' } }] }), /dentro, fuera, unir o excluir/)
})

test('la máscara de una foto se anima y el visor la recibe con su reloj', () => {
  const file = join(folder, 'mascara.primecut')
  const photo = join(folder, 'foto.png')
  writeFileSync(photo, Buffer.from(PNG, 'base64'))
  core.newProject(file, { format: '16:9', seconds: 3 })
  call('primecut_capas', { proyecto: file, capas: [{ tipo: 'foto', nombre: 'Foto', archivo: photo, en: 0, hasta: 3, mascara: { forma: 'ellipse', ancho: 0.2, alto: 0.2 }, animar: { mascaraAncho: [[0, 0.2], [2, 1]] } }] })
  const saved = core.load(file)
  const item = saved.items.find((i) => i.name === 'Foto')!
  assert.equal(item.maskKeys!.width!.keys.length, 2)
  const scene = compose(saved.clips, saved.items, { width: 1920, height: 1080 }, () => ({ width: 1920, height: 1080 }))
  const layer = scene.tracks.flat().find((l) => l.maskMotion)
  assert.ok(layer, 'la capa lleva la máscara animada')
  assert.equal(layer!.maskMotion!.keys.width!.keys.length, 2)
})
