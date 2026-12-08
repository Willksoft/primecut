import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { length } from '../ui/src/model/timeline.ts'
import { projectLibrary } from '../ui/src/model/library.ts'
import * as core from './core.ts'
import { sceneRanges, study } from './estudiar.ts'
import { call, reference } from './tools.ts'
import * as video from './video.ts'

const folder = mkdtempSync(join(tmpdir(), 'primecut-frenos-'))
process.on('exit', () => rmSync(folder, { recursive: true, force: true }))

const hasFfmpeg = () => spawnSync(video.tool('ffmpeg'), ['-version']).status === 0
const ffmpeg = (args: string[]) => spawnSync(video.tool('ffmpeg'), ['-hide_banner', '-loglevel', 'error', '-y', ...args], { encoding: 'utf8' })

/** Tres escenas sobre el mismo fondo claro, unidas con fundidos: lo que antes no se veía. */
function fadeVideo(): string {
  const file = join(folder, 'fundidos.mp4')
  const made = ffmpeg([
    '-f', 'lavfi', '-i', 'color=c=0xeeeeee:s=320x320:d=3:r=25',
    '-f', 'lavfi', '-i', 'color=c=0xeeeeee:s=320x320:d=3:r=25',
    '-f', 'lavfi', '-i', 'color=c=0xeeeeee:s=320x320:d=3:r=25',
    '-filter_complex',
    '[0:v]drawbox=x=40:y=40:w=100:h=100:color=red@1:t=fill,format=yuv420p[a];' +
      '[1:v]drawbox=x=180:y=40:w=100:h=100:color=blue@1:t=fill,format=yuv420p[b];' +
      '[2:v]drawbox=x=110:y=180:w=100:h=100:color=green@1:t=fill,format=yuv420p[c];' +
      '[a][b]xfade=transition=fade:duration=0.7:offset=2.3[ab];[ab][c]xfade=transition=fade:duration=0.7:offset=4.6[v]',
    '-map', '[v]', '-pix_fmt', 'yuv420p', file,
  ])
  assert.equal(made.status, 0, made.stderr)
  return file
}

function audioVideo(): string {
  const file = join(folder, 'con-sonido.mp4')
  const made = ffmpeg(['-f', 'lavfi', '-i', 'testsrc2=s=160x160:d=1:r=10', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=1', '-map', '0:v', '-map', '1:a', '-shortest', '-pix_fmt', 'yuv420p', file])
  assert.equal(made.status, 0, made.stderr)
  return file
}

test('estudiar ve los fundidos y parte las escenas largas, con varios cuadros por escena', (t) => {
  if (!hasFfmpeg()) return t.skip('sin FFmpeg')
  const file = fadeVideo()
  const ranges = sceneRanges(file)
  assert.equal(ranges.length, 3, ranges.map((r) => `${r.desde}-${r.hasta}`).join(' '))
  assert.ok(ranges[0].hasta > 2 && ranges[0].hasta < 3.3, `${ranges[0].hasta}`)
  assert.ok(ranges[1].hasta > 4.3 && ranges[1].hasta < 5.6, `${ranges[1].hasta}`)
  assert.ok(ranges.every((r) => r.hasta - r.desde <= 5.01), 'ninguna escena queda larga')

  const seen = study(file, { ocr: false, seguir: false, maxElementos: 2 })
  assert.equal(seen.escenas.length, 3)
  assert.ok(JSON.stringify(seen).length < 9000, `${JSON.stringify(seen).length}`)
  assert.ok(seen.cuadros.imagenes.length >= 1)
  for (const scene of seen.escenas) {
    const inside = seen.cuadros.segundos.filter((second) => second >= scene.desde - 0.01 && second <= scene.hasta + 0.01)
    assert.ok(inside.length >= 2, `escena ${scene.n}: ${inside.length} cuadros`)
  }
})

test('las guías no pasan de 8.000 caracteres y las piezas dan un índice corto por familias', () => {
  const guides = readdirSync(join(core.ROOT, 'agent/skills/primecut')).filter((f) => f.endsWith('.md'))
  for (const guide of guides) {
    const text = readFileSync(join(core.ROOT, 'agent/skills/primecut', guide), 'utf8').replace(/\r/g, '').replace(/^---[\s\S]*?---\s*/, '')
    assert.ok(text.length < 8000, `${guide} ocupa ${text.length}`)
  }
  const index = (call('primecut_guia', { tema: 'piezas' }) as { piezas: string }).piezas
  assert.ok(index.length < 6000, `el índice ocupa ${index.length}`)
  assert.match(index, /tx-swarm/)
  for (const { grupo } of core.groups()) {
    const family = (call('primecut_guia', { tema: 'piezas', grupo }) as { piezas: string }).piezas
    assert.ok(family.length < 8000, `${grupo} ocupa ${family.length}`)
  }
  assert.ok(reference().length < 8000, `la lista de órdenes ocupa ${reference().length}`)
})

test('una pista ocupada o fuera de rango no pierde la capa: va sola y se avisa', () => {
  const file = join(folder, 'pistas.primecut')
  core.newProject(file, { format: '16:9', seconds: 4, overwrite: true })
  const base = (nombre: string, extra: Record<string, unknown> = {}) => ({ tipo: 'forma', nombre, en: 0, hasta: 2, ...extra })
  call('primecut_capas', { proyecto: file, capas: [base('A', { pista: 3 })] })
  const below = call('primecut_capas', { proyecto: file, capas: [base('B', { debajo: 'A' })] }) as { aviso?: string }
  assert.equal(below.aviso, undefined)
  const above = call('primecut_capas', { proyecto: file, capas: [base('C', { encima: 'A' })] }) as { aviso?: string }
  assert.equal(above.aviso, undefined)
  const lanes = (): Record<string, number> => Object.fromEntries(core.load(file).items.map((item) => [item.name ?? '', item.lane]))
  assert.deepEqual(lanes(), { A: 3, B: 2, C: 4 })

  const busy = call('primecut_capas', { proyecto: file, capas: [base('D', { pista: 3 })] }) as { aviso?: string }
  assert.match(busy.aviso ?? '', /pista 3 estaba ocupada/)
  const out = call('primecut_capas', { proyecto: file, capas: [base('E', { pista: 99 })] }) as { aviso?: string }
  assert.match(out.aviso ?? '', /pista 99 no vale/)
  assert.ok(Object.values(lanes()).every((lane) => lane >= 1 && lane <= 64))
})

test('«debajo» de una capa la pone justo debajo aunque no haya pista libre: abre el hueco', () => {
  const file = join(folder, 'hueco.primecut')
  core.newProject(file, { format: '16:9', seconds: 4, overwrite: true })
  const base = (nombre: string, extra: Record<string, unknown> = {}) => ({ tipo: 'forma', nombre, en: 0, hasta: 2, ...extra })
  call('primecut_capas', { proyecto: file, capas: [base('fondo', { pista: 1 }), base('pastilla', { pista: 2 }), base('texto', { pista: 3 })] })
  const got = call('primecut_capas', { proyecto: file, capas: [base('tarjeta', { debajo: 'pastilla' }), base('brillo', { encima: 'fondo' })] }) as { aviso?: string }
  assert.equal(got.aviso, undefined)
  const order = core.load(file).items.sort((a, b) => a.lane - b.lane).map((item) => item.name)
  assert.deepEqual(order, ['fondo', 'brillo', 'tarjeta', 'pastilla', 'texto'])
})

test('el hueco se abre aunque la pista de arriba del todo esté ocupada en otro momento, y lo nuevo nunca queda debajo', () => {
  // En la prueba «Widgets» las pistas llegaron a la 64: «encima» de una tarjeta caía debajo de ella (la pista libre más
  // cercana) y el texto quedaba tapado; tampoco había forma de subirlo.
  const file = join(folder, 'hueco-arriba.primecut')
  core.newProject(file, { format: '16:9', seconds: 6, overwrite: true })
  const base = (nombre: string, extra: Record<string, unknown> = {}) => ({ tipo: 'forma', nombre, en: 0, hasta: 2, ...extra })
  const lanes = (): Record<string, number> => Object.fromEntries(core.load(file).items.map((item) => [item.name ?? '', item.lane]))
  call('primecut_capas', { proyecto: file, capas: [base('fondo', { pista: 1 }), base('tarjeta', { pista: 2 }), base('otra', { pista: 3 }), base('lejos', { pista: 64, en: 4, hasta: 5 })] })
  const above = call('primecut_capas', { proyecto: file, capas: [base('texto', { encima: 'tarjeta' })] }) as { aviso?: string }
  assert.equal(above.aviso, undefined)
  assert.deepEqual(lanes(), { fondo: 1, tarjeta: 2, texto: 3, otra: 4, lejos: 64 })

  // Arriba del todo, todo lleno a la vez: se baja lo que choca, en cadena, y el orden se mantiene.
  const full = join(folder, 'hueco-tope.primecut')
  core.newProject(full, { format: '16:9', seconds: 4, overwrite: true })
  call('primecut_capas', { proyecto: full, capas: ['A', 'B', 'C', 'D', 'E'].map((nombre, i) => base(nombre, { pista: 60 + i })) })
  const top = call('primecut_capas', { proyecto: full, capas: [base('texto', { encima: 'D' })] }) as { aviso?: string }
  assert.equal(top.aviso, undefined)
  const order = () => core.load(full).items.sort((a, b) => a.lane - b.lane).map((item) => `${item.name}:${item.lane}`)
  assert.deepEqual(order(), ['A:59', 'B:60', 'C:61', 'D:62', 'texto:63', 'E:64'])
  // Una capa nueva sin «encima» va encima de todo lo que coincide con ella aunque la 64 esté ocupada.
  const plain = call('primecut_capas', { proyecto: full, capas: [base('nueva')] }) as { aviso?: string }
  assert.equal(plain.aviso, undefined)
  assert.deepEqual(order(), ['A:58', 'B:59', 'C:60', 'D:61', 'texto:62', 'E:63', 'nueva:64'])
  // Y una capa que ya existía sube con «editar» y «encima»: así se arregla un texto tapado sin borrarlo.
  const raised = call('primecut_capas', { proyecto: full, capas: [{ editar: 'A', encima: 'nueva' }] }) as { aviso?: string }
  assert.doesNotMatch(raised.aviso ?? '', /No había|No quedan/)
  assert.deepEqual(order(), ['B:58', 'C:59', 'D:60', 'texto:61', 'E:62', 'nueva:63', 'A:64'])
})

test('audio_del_video acepta «salida» y un elemento acepta «nombre» y «hasta»', (t) => {
  if (!hasFfmpeg()) return t.skip('sin FFmpeg')
  const target = join(folder, 'audio.m4a')
  const got = call('primecut_audio_del_video', { video: audioVideo(), salida: target }) as { audio: string }
  assert.equal(got.audio, target)
  assert.ok(existsSync(target))

  const element = projectLibrary().elements[0]
  assert.ok(element, 'hay elementos de fábrica')
  const file = join(folder, 'elemento.primecut')
  core.newProject(file, { format: '16:9', seconds: 4, overwrite: true })
  call('primecut_capas', { proyecto: file, capas: [{ elemento: element.id, nombre: 'Grupo', hasta: 1.5 }] })
  const items = core.load(file).items
  assert.ok(items.length > 0)
  assert.ok(items.every((item) => item.name?.startsWith('Grupo')))
  assert.ok(items.every((item) => item.at + length(item) <= 1.51))
})

test('primecut_ver resume y el detalle queda para capa:N', () => {
  const file = join(folder, 'resumen.primecut')
  core.newProject(file, { format: '16:9', seconds: 4, overwrite: true })
  const capas = Array.from({ length: 30 }, (_, i) => ({ tipo: 'forma', nombre: `Capa ${i + 1}`, en: 0, hasta: 2, x: 0.5, y: 0.5 }))
  call('primecut_capas', { proyecto: file, capas })
  const summary = call('primecut_ver', { proyecto: file }) as { totalCapas: number; capas: { capa: number; tipo: string }[] }
  assert.equal(summary.totalCapas, 30)
  assert.equal(summary.capas.length, 30)
  assert.ok(JSON.stringify(summary).length < 10_000, `${JSON.stringify(summary).length}`)
  const one = call('primecut_ver', { proyecto: file, capa: 1 }) as { pista: number }
  assert.equal(typeof one.pista, 'number')
  const range = call('primecut_ver', { proyecto: file, desde: 0, hasta: 1 }) as { mostradas: number }
  assert.equal(range.mostradas, 30)
})
