import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { chosenSize } from '../ui/src/model/graphics.ts'
import * as core from './core.ts'
import { applyLayers } from './layers.ts'
import { specOf } from './layers-dress.ts'
import { crearPieza } from './ownpiece.ts'
import * as video from './video.ts'

const folder = mkdtempSync(join(tmpdir(), 'primecut-piezas-'))
process.on('exit', () => rmSync(folder, { recursive: true, force: true }))

test('una búsqueda larga no esconde la única pieza de la marca pedida', () => {
  const found = core.catalog('whatsapp telefono chat mensaje icono', '', 5).piezas.map((p) => p.tipo)
  assert.equal(found[0], 'nv-appicon')
  assert.equal(core.catalog('campo de estrellas fondo oscuro particulas', '', 5).piezas[0].tipo, 'nv-dotfield')
})

test('«fondoDeLaPieza»: false deja la pieza sin su fondo y se vuelve a leer igual', () => {
  const file = join(folder, 'icono.primecut')
  const s = core.newProject(file, { format: '1:1', seconds: 3 })
  applyLayers(s, [{ tipo: 'pieza', pieza: 'nv-appicon', app: 'whatsapp', fondoDeLaPieza: false }])
  assert.equal((specOf(s, 1) as { fondoDeLaPieza?: boolean }).fondoDeLaPieza, false)
  applyLayers(s, [{ editar: 1, fondoDeLaPieza: true }])
  assert.equal((specOf(s, 1) as { fondoDeLaPieza?: boolean }).fondoDeLaPieza, undefined)
})

test('al dibujar a mano una pieza que ya existe, se dice cuál es', () => {
  const file = join(folder, 'propia.primecut')
  core.newProject(file, { format: '1:1', seconds: 3 })
  const made = crearPieza({ proyecto: file, nombre: 'Icono WhatsApp' }) as { yaEnElCatalogo?: string[] }
  assert.ok(made.yaEnElCatalogo?.[0].startsWith('nv-appicon'), JSON.stringify(made.yaEnElCatalogo))
})

test('la imagen que acaba antes que el sonido se mide por la imagen', (t) => {
  if (spawnSync(video.tool('ffmpeg'), ['-version']).status !== 0) return t.skip('sin FFmpeg')
  const file = join(folder, 'corta.mp4')
  spawnSync(video.tool('ffmpeg'), ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=red:s=64x64:r=30:d=1', '-f', 'lavfi', '-i', 'sine=d=1.4', '-c:v', 'mpeg4', '-c:a', 'aac', file])
  const info = video.videoInfo(file)
  assert.ok(info.segundos > 1.3, `dura ${info.segundos}`)
  assert.ok(info.segundosDeImagen <= 1.01, `imagen ${info.segundosDeImagen}`)
  assert.ok(video.timesFor(info.segundosDeImagen, { times: [5] })[0] < 1)
})

test('«tamano» cuenta en las piezas que se encuadran solas, y lo que dejó el panel no cambia nada', () => {
  const file = join(folder, 'tamano.primecut')
  const s = core.newProject(file, { format: '1:1', seconds: 3 })
  applyLayers(s, [{ tipo: 'pieza', pieza: 'se-orb' }])
  const graphic = core.ordered(s)[0].title!.graphic!
  assert.equal(chosenSize({ ...graphic, size: 0.75 }), 1)
  applyLayers(s, [{ editar: 1, tamano: 1.8 }])
  assert.equal(chosenSize(core.ordered(s)[0].title!.graphic!), 1.8)
  assert.equal((specOf(s, 1) as { tamano?: number }).tamano, 1.8)
})
