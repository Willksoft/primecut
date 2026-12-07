import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import * as core from './core.ts'
import { ocrMany, type OcrResult } from './ocr.ts'
import { renderer } from './render.ts'
import { againstReference } from './review-referencia.ts'
import { compareTexts, mergeReadings, textMoments, textScore, worthChecking, FOUND } from './textos.ts'
import { call } from './tools.ts'
import * as video from './video.ts'

const folder = mkdtempSync(join(tmpdir(), 'primecut-textos-'))
process.on('exit', () => rmSync(folder, { recursive: true, force: true }))

const line = (texto: string, alto = 0.03) => ({ texto, x: 0.5, y: 0.5, ancho: 0.4, alto })
const read = (...textos: string[]): OcrResult => ({ disponible: true, nota: '', textos: textos.map((t) => line(t)) })

test('cada escena se lee en varios momentos: más cuanto más dura, el último casi al final', () => {
  assert.deepEqual(textMoments({ desde: 0, hasta: 1 }), [0.5])
  const long = textMoments({ desde: 6.25, hasta: 10.5 })
  assert.equal(long.length, 4)
  assert.ok(long.some((at) => at > 9 && at < 9.5), long.join(' '))
  assert.ok(long.every((at) => at > 6.25 && at < 10.5))
})

test('un texto se reconoce partido en líneas o con letras confundidas, y uno distinto no', () => {
  assert.ok(textScore('Your total balance due is $240 and', ['Your total balance', 'due is $240 and payment']) >= FOUND)
  assert.ok(textScore('IIElevenLabs', ['llElevenLabs']) >= FOUND)
  assert.ok(textScore('ngua es', ['32 Languages']) >= FOUND)
  assert.ok(textScore('Respond', ['Act']) < FOUND)
  assert.ok(textScore('Act', ['contract']) < FOUND)
  assert.ok(textScore('WhatsApp', []) < FOUND)
  // Un logo redondo pegado a una palabra corta se lee como una letra más (prueba «Widgets»: la marca y «cue»).
  assert.ok(textScore('ecue', ['cue']) >= FOUND)
  assert.ok(textScore('cue', ['ecue']) < FOUND)
  assert.ok(textScore('Acts', ['ac']) < FOUND)
})

test('las lecturas de una escena se juntan: cada texto una vez y en su versión completa', () => {
  const scene = mergeReadings([1, 2], [read('Hey, welc'), read('Hey, welcome to QuickCrate', 'Server')])
  assert.deepEqual(scene.lineas.map((l) => [l.texto, l.en, l.veces]), [['Hey, welcome to QuickCrate', 2, 2], ['Server', 2, 1]])
})

test('los restos de un dibujo mal leído y la letra diminuta no se comprueban', () => {
  assert.ok(worthChecking(line('WhatsApp')))
  assert.ok(worthChecking(line('+1 (555) 140-7011')))
  assert.ok(!worthChecking(line('e cBbp3a')))
  assert.ok(!worthChecking(line('@ % |')))
  assert.ok(!worthChecking(line('WhatsApp', 0.006)))
})

test('la comparación distingue lo que falta, lo que no se lee y lo que va a destiempo', () => {
  const scene = mergeReadings([1, 2], [read('Hola mundo', 'Texto tapado'), read('Falta del todo', 'Llega tarde')])
  const seen = new Map([[1, ['Hola mundo']], [2, ['nada']]])
  const layers = [
    { capa: 1, desde: 0, hasta: 3, textos: ['Hola mundo'] },
    { capa: 2, desde: 0, hasta: 3, textos: ['Texto tapado'] },
    { capa: 3, desde: 5, hasta: 8, textos: ['Llega tarde'] },
  ]
  const result = compareTexts([scene], seen, layers)
  assert.equal(result.delVideo, 4)
  assert.equal(result.legibles, 1)
  assert.deepEqual(result.fallas.map((f) => [f.texto, f.tipo, f.capa]), [
    ['Texto tapado', 'ilegible', 2],
    ['Falta del todo', 'falta', undefined],
    ['Llega tarde', 'destiempo', 3],
  ])
})

test('revisar con referencia dibuja el proyecto y avisa del texto del video que no está', (t) => {
  try {
    renderer()
  } catch {
    return t.skip('sin aplicación compilada')
  }
  const reference = join(folder, 'rotulos.mp4')
  const words = (text: string, y: number) => `drawtext=fontfile='C\\:/Windows/Fonts/arial.ttf':text='${text}':x=(w-tw)/2:y=${y}:fontsize=64:fontcolor=black`
  const made = spawnSync(video.tool('ffmpeg'), ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=white:s=1280x720:d=1:r=10', '-vf', `${words('OFERTA ESPECIAL', 180)},${words('Solamente manana', 460)}`, '-pix_fmt', 'yuv420p', reference])
  if (made.status !== 0 || !existsSync(reference)) return t.skip('sin FFmpeg que escriba texto')
  if (!ocrMany(reference, [0.5])[0].textos?.length) return t.skip('sin OCR de Windows')

  const project = join(folder, 'rotulos.primecut')
  core.newProject(project, { format: '16:9', seconds: 1 })
  call('primecut_capas', { proyecto: project, capas: [{ tipo: 'forma', nombre: 'Fondo', color: '#ffffff', x: 0.5, y: 0.5, ancho: 1.8, alto: 1.02 }, { tipo: 'texto', texto: 'OFERTA ESPECIAL', color: '#000000', x: 0.5, y: 0.3, letra: 0.09 }] })
  const result = againstReference(project, reference, [{ desde: 0, hasta: 1 }], { composicion: false })
  assert.deepEqual(result.textos, { delVideo: 2, legibles: 1 }, JSON.stringify(result.hallazgos))
  assert.equal(result.hallazgos.length, 1)
  assert.match(result.hallazgos[0].que, /FALTA.*Solamente/)
})
