import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { cadence, rhythmSegments } from './cadencia.ts'
import { handle } from './mcp.ts'
import * as video from './video.ts'

const folder = mkdtempSync(join(tmpdir(), 'primecut-cadencia-'))
process.on('exit', () => rmSync(folder, { recursive: true, force: true }))

const hasFfmpeg = () => spawnSync(video.tool('ffmpeg'), ['-version']).status === 0

/** Un video de 64×64 a 60 cuadros por segundo, sin pérdidas, cuyo gris en cada cuadro N es `level` (expresión de geq). */
function grayVideo(name: string, seconds: number, level: string): string {
  const file = join(folder, name)
  const source = `color=c=black:s=64x64:r=60:d=${seconds},format=yuv444p,geq=lum='${level}':cb=128:cr=128`
  const made = spawnSync(video.tool('ffmpeg'), ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', source, '-c:v', 'ffv1', file])
  assert.equal(made.status, 0, made.stderr.toString())
  return file
}

/** El gris de cada cuadro del video, leído de corrido (sin buscar). */
function grays(file: string): number[] {
  const out = spawnSync(video.tool('ffmpeg'), ['-hide_banner', '-loglevel', 'error', '-i', file, '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], { maxBuffer: 64 * 1024 * 1024 })
  return Array.from({ length: out.stdout.length / 4096 }, (_, i) => out.stdout[i * 4096 + 2080])
}

test('se busca medio cuadro antes, para caer en el cuadro más cercano', () => {
  assert.deepEqual(video.seekArgs(1, 60), ['-ss', '0.991667'])
  assert.deepEqual(video.seekArgs(0, 60), ['-ss', '0'])
  assert.deepEqual(video.seekArgs(2.5, 0), ['-ss', '2.5'])
  assert.equal(video.frameNumber(0.983, 60), 59)
})

test('cada cuadro pedido por su segundo redondeado sale exacto, y la hoja dice su número', (t) => {
  if (!hasFfmpeg()) return t.skip('sin FFmpeg')
  // Cada cuadro, un gris distinto: con -ss justo en el segundo redondeado, la mitad salían con el cuadro siguiente.
  // En .nut los tiempos son exactos (n/60), como en los mp4 de Instagram; en .mkv van redondeados al milésimo y el
  // fallo no se vería.
  const file = grayVideo('numerado.nut', 1, '16+N*3')
  const levels = grays(file)
  assert.equal(levels.length, 60)
  for (const n of [1, 7, 10, 13, 16, 19, 30, 44, 58]) {
    const target = join(folder, `c${n}.pgm`)
    video.frameAt(file, Math.round((n / 60) * 1000) / 1000, target, ['format=gray'])
    const image = readFileSync(target)
    const value = image[image.length - 4096 + 2080]
    const nearest = levels.reduce((best, level, i) => (Math.abs(level - value) < Math.abs(levels[best] - value) ? i : best), 0)
    assert.equal(nearest, n, `pedido el cuadro ${n}, salió el ${nearest}`)
  }
  // (.nut da como duración el principio del último cuadro: ese no se pide.)
  const sheet = video.sheet(file, { frames: [0, 30, 58], folder })
  assert.deepEqual(sheet.cuadros, [0, 30, 58])
  assert.equal(sheet.cuadrosPorSegundo, 60)
  assert.deepEqual(sheet.segundos, [0, 0.5, 0.967])
})

test('los tramos de ritmo separan 24 de 16 imágenes por segundo y no parten el vaivén de 2 y 3', () => {
  const lengths = [...Array<number[]>(10).fill([3, 2]).flat(), ...Array<number[]>(6).fill([4, 4, 4, 3]).flat()]
  assert.deepEqual(rhythmSegments(lengths), [[0, 20], [20, 44]])
  assert.deepEqual(rhythmSegments([2, 3, 2, 2, 3, 2, 3, 3, 2, 2]), [[0, 10]])
  // Una pausa larga entre imágenes de un cuadro queda como tramo propio.
  assert.deepEqual(rhythmSegments([1, 1, 1, 1, 1, 30, 1, 1, 1, 1]), [[0, 5], [5, 6], [6, 10]])
})

test('la cadencia encuentra cada imagen nueva, su ritmo y el corte', (t) => {
  if (!hasFfmpeg()) return t.skip('sin FFmpeg')
  // Un segundo animado a 15 imágenes por segundo (cada una 4 cuadros) y, tras un salto grande, medio segundo a 60.
  // Los grises, entre 16 y 235 (lo legal en video): por encima se aplastan todos en el mismo blanco.
  const file = grayVideo('ritmo.nut', 1.5,'if(lt(N,60),20+floor(N/4)*10,230-(N-60)*7)')
  const found = cadence(file, { hasta: 1.4 })
  assert.equal(found.cuadrosPorSegundo, 60)
  // Las 25 imágenes de un cuadro, juntas: en un video filmado serían miles de «+1».
  const expected = [...Array.from({ length: 15 }, (_, i) => `${i * 4}+4`), '60+1×25']
  assert.equal(found.imagenes, expected.join(' '))
  assert.deepEqual(found.cortes, [{ segundo: 1, cuadro: 60 }])
  assert.deepEqual(
    found.ritmo.map((r) => [r.desde, r.hasta, r.imagenesPorSegundo]),
    [
      [0, 1, 15],
      [1, 1.417, 60],
    ],
  )
  assert.match(found.ritmo[0].patron, /^4-4-4/)
  // Un tramo: solo lo pedido.
  const part = cadence(file, { desde: 0.5, hasta: 0.75 })
  assert.equal(part.imagenes.split(' ')[0], '30+2')
  assert.throws(() => cadence(file, { umbral: 2 }), /umbral/)
})

test('la cadencia llega entera por el servidor MCP', (t) => {
  if (!hasFfmpeg()) return t.skip('sin FFmpeg')
  // Su «imagenes» es texto, no archivos: el servidor no puede tomarlo por imágenes que adjuntar (en la prueba 16 de
  // DeepSeek por OpenCode, las dos llamadas dieron «t.slice.map is not a function…» y se perdió el resultado).
  const file = grayVideo('mcp.nut', 0.5, '20+floor(N/4)*10')
  const reply = handle({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'primecut_cadencia', arguments: { video: file } } }) as {
    result: { isError?: boolean; content: { type: string; text: string }[] }
  }
  assert.notEqual(reply.result.isError, true, reply.result.content[0].text)
  assert.equal(reply.result.content.length, 1)
  assert.match((JSON.parse(reply.result.content[0].text) as { imagenes: string }).imagenes, /^0\+4 4\+4 /)
})
