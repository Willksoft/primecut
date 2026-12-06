/**
 * Pruebas de las piezas propias que hacían falta al recrear un reel: editarlas por su nombre (el
 * número cambia al mover capas), que el error diga cuáles lo son y ponerles fotos del catálogo.
 */
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import * as core from './core.ts'
import { fotosDePieza, samplePhotos } from './layers-vocabulary.ts'
import { call } from './tools.ts'

const folder = mkdtempSync(join(tmpdir(), 'primecut-piezas-'))
process.on('exit', () => rmSync(folder, { recursive: true, force: true }))

const graphicOf = (file: string, name: string) => core.load(file).items.find((i) => i.name === name)?.title?.graphic

test('una pieza propia se edita por su nombre, aunque haya cambiado de número', () => {
  const file = join(folder, 'nombre.primecut')
  core.newProject(file, { format: '9:16', seconds: 4, overwrite: true })
  call('primecut_crear_pieza', { proyecto: file, nombre: 'Mi pieza', codigo: 'circulo(W * 0.5, H * 0.5, 120, color)' })
  // Otra capa delante: la pieza ya no es la 1.
  call('primecut_capas', { proyecto: file, capas: [{ tipo: 'forma', forma: 'rect', nombre: 'Caja', en: 0, hasta: 4 }] })
  call('primecut_crear_pieza', { proyecto: file, editar: 'Mi pieza', codigo: 'circulo(10, 10, 5, color)' })
  assert.equal(graphicOf(file, 'Mi pieza')?.code, 'circulo(10, 10, 5, color)')
  // Una capa que no es pieza propia: el error dice cuáles lo son.
  assert.throws(() => call('primecut_crear_pieza', { proyecto: file, editar: 'Caja', codigo: 'circulo(0, 0, 5, color)' }), /no es una pieza propia[\s\S]*«Mi pieza»/)
})

test('las fotos de una pieza pueden ser del catálogo; una que no existe se explica', () => {
  assert.throws(() => fotosDePieza('muestra:x'), /es una lista/)
  assert.throws(() => fotosDePieza(['muestra:no-existe-nunca']), /No existe la foto de ejemplo/)
  assert.throws(() => fotosDePieza(['mi-img:no-existe-nunca']), /No existe la foto propia/)
  assert.deepEqual(fotosDePieza(['C:/fotos/a.png']), ['C:/fotos/a.png'])
  const [sample] = samplePhotos()
  assert.ok(sample, 'hay fotos de ejemplo en ui/public/muestras')
  const file = join(folder, 'fotos.primecut')
  core.newProject(file, { format: '9:16', seconds: 3, overwrite: true })
  call('primecut_crear_pieza', { proyecto: file, nombre: 'Con foto', codigo: 'foto(0, 0, 0, W, H, 24)', fotos: [sample] })
  assert.deepEqual(graphicOf(file, 'Con foto')?.images, [sample])
})
