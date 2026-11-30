import assert from 'node:assert/strict'
import { test } from 'node:test'
import { exportName, plainDetail } from './export-name.ts'

const video = { name: 'Viaje a Samaná.mp4', path: 'C:\\Videos\\Viaje a Samaná.mp4' }
const canvas = { name: 'Base 16x9 - imagen.png', path: 'C:\\Users\\x\\Documents\\Prime Cut Pro\\Generados\\Base 16x9 - imagen.png', image: true }

test('el nombre sale del proyecto o del video, sin extensiones ni signos prohibidos', () => {
  assert.equal(exportName('Anuncio de verano', [video]), 'Anuncio de verano')
  assert.equal(exportName('Proyecto 29 nov, 13:16', [canvas, video]), 'Viaje a Samaná (editado)')
  assert.equal(exportName(null, [canvas]), 'Mi video')
  assert.equal(exportName('Lanzamiento: parte 1', [canvas]), 'Lanzamiento- parte 1')
})

test('el aviso no enseña el codificador', () => {
  assert.equal(plainDetail('1920×1080 · h264_qsv'), '1920×1080')
  assert.equal(plainDetail('solo audio'), 'solo audio')
})
