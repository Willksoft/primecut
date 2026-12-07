import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import * as core from './core.ts'
import { handle } from './mcp.ts'
import { GATE, toolsForList } from './mcp-compact.ts'
import { call, TOOLS } from './tools.ts'
import * as video from './video.ts'

const folder = mkdtempSync(join(tmpdir(), 'primecut-estudiar-'))
process.on('exit', () => rmSync(folder, { recursive: true, force: true }))

const hasFfmpeg = () => spawnSync(video.tool('ffmpeg'), ['-version']).status === 0
const ffmpeg = (args: string[]) => spawnSync(video.tool('ffmpeg'), ['-hide_banner', '-loglevel', 'error', '-y', ...args], { encoding: 'utf8' })

/** Dos planos bien distintos para que haya un corte claro. */
function twoSceneVideo(): string {
  const file = join(folder, 'dos-escenas.mp4')
  const made = ffmpeg([
    '-f', 'lavfi', '-i', 'testsrc2=s=320x180:d=1.2:r=10',
    '-f', 'lavfi', '-i', 'smptebars=s=320x180:d=1.2:r=10',
    '-filter_complex', '[0:v][1:v]concat=n=2:v=1:a=0[v]',
    '-map', '[v]', '-pix_fmt', 'yuv420p', file,
  ])
  assert.equal(made.status, 0, made.stderr)
  return file
}

test('el perfil compacto enseña poco, la puerta lista y ejecuta todo y --todas vuelve a la lista completa', () => {
  const answer = (id: number) => handle({ id, method: 'tools/list' }) as { result?: { tools?: { name: string }[] } }
  const compact = answer(1).result!.tools!
  assert.equal(compact.length, toolsForList(TOOLS).length)
  assert.equal(toolsForList(TOOLS, true).length, TOOLS.length)
  assert.ok(compact.some((t) => t.name === GATE))
  assert.ok(!compact.some((t) => t.name === 'primecut_biblioteca'), 'las largas van detrás de la puerta')
  // 24.000 desde que mirar la referencia, su cadencia y comparar están a la vista (antes, 22.000).
  assert.ok(JSON.stringify(answer(2)).length < 24_000, 'tools/list por debajo de 24.000 caracteres')

  const list = call(GATE, {}) as { total: number; ordenes: { nombre: string; linea: string }[] }
  assert.equal(list.total, TOOLS.length - 1)
  assert.ok(list.ordenes.some((o) => o.nombre === 'primecut_biblioteca'))
  assert.ok(list.ordenes.every((o) => o.linea.length > 10))

  const detail = call(GATE, { orden: 'primecut_biblioteca' }) as { detalle: string }
  assert.match(detail.detalle, /primecut_biblioteca/)

  const file = join(folder, 'puerta.primecut')
  core.newProject(file, { format: '16:9', seconds: 2 })
  const seen = call(GATE, { orden: 'primecut_ver', datos: { proyecto: file } }) as { capas: number; segundos: number }
  assert.equal(seen.segundos, 2)
  // Una orden que no sale en la lista (detrás de la puerta) se llama igual por su nombre.
  assert.ok(Array.isArray((call('primecut_proyectos', {}) as { proyectos?: unknown[] }).proyectos))
  assert.throws(() => call(GATE, { orden: 'no-existe' }), /No existe la orden/)
})

test('estudiar devuelve escenas, fondo, elementos, movimiento y cuadros en menos de 9.000 caracteres', (t) => {
  if (!hasFfmpeg()) return t.skip('sin FFmpeg')
  const reference = twoSceneVideo()
  const study = call('primecut_estudiar', { video: reference, seguir: true, ocr: false }) as {
    duracion: number
    escenas: { n: number; desde: number; hasta: number; fondo: string; elementos: unknown[] }[]
    cuadros: { imagenes: string[] }
    golpesDeSonido: number[]
    ocr: { disponible: boolean; nota: string }
  }
  assert.equal(study.escenas.length, 2)
  assert.ok(study.escenas[0].hasta <= study.escenas[1].desde + 0.05)
  assert.notEqual(study.escenas[0].fondo, study.escenas[1].fondo)
  assert.ok(study.escenas.every((s) => s.elementos.length > 0))
  assert.ok(existsSync(study.cuadros.imagenes[0]))
  assert.deepEqual(study.golpesDeSonido, [])
  assert.equal(typeof study.ocr.disponible, 'boolean')
  assert.ok(JSON.stringify(study).length < 9000, `el estudio ocupa ${JSON.stringify(study).length}`)

  const one = call('primecut_estudiar', { video: reference, escena: 1, ocr: false }) as { escenas: { n: number }[] }
  assert.deepEqual(one.escenas.map((s) => s.n), [1])
})

test('repartir en escenas y volver a unirlas conserva duración y medios, como compuesto y suelto', (t) => {
  if (!hasFfmpeg()) return t.skip('sin FFmpeg')
  const reference = twoSceneVideo()
  const part = call('primecut_escenas', { video: reference, carpeta: join(folder, 'escenas') }) as {
    formato: string
    fps: number
    escenas: { proyecto: string; encargo: string; desde: number; hasta: number }[]
  }
  assert.equal(part.escenas.length, 2)
  assert.ok(part.escenas.every((s) => existsSync(s.proyecto)))
  assert.ok(part.escenas.every((s) => s.encargo.includes('primecut_estudiar')))
  const first = core.load(part.escenas[0].proyecto)
  assert.equal(first.rest?.fps, part.fps)

  // Una foto propia dentro de una escena tiene que sobrevivir a la unión.
  const photo = join(folder, 'foto.png')
  writeFileSync(photo, core.blackPng(8, 8))
  call('primecut_capas', { proyecto: part.escenas[0].proyecto, capas: [{ tipo: 'foto', archivo: photo, x: 0.5, y: 0.5, en: 0, hasta: 1 }] })

  const merged = join(folder, 'unido.primecut')
  const result = call('primecut_unir', { proyecto: merged, escenas: part.escenas.map((s) => s.proyecto) }) as { segundos: number; escenas: { compuesto: boolean }[]; capas: number }
  assert.ok(result.segundos > 2.3 && result.segundos < 2.5, `${result.segundos}`)
  assert.ok(result.escenas.every((s) => s.compuesto))
  const saved = core.load(merged)
  assert.equal(saved.items.length, 2)
  assert.ok(saved.items.every((i) => i.inner && i.name))
  assert.ok(saved.media.includes(photo), 'la foto sigue enlazada')

  const loose = join(folder, 'suelto.primecut')
  call('primecut_unir', { proyecto: loose, escenas: part.escenas.map((s) => s.proyecto), sueltas: true })
  const flat = core.load(loose)
  assert.equal(flat.items.length, 1, 'solo queda la capa de la foto encima')
  assert.ok(core.seconds(flat) > 2.3 && core.seconds(flat) < 2.5, `${core.seconds(flat)}`)
  assert.ok(flat.media.includes(photo))
})

test('las esquinas medidas valen tal cual en una capa: 0 recto, 1 píldora', (t) => {
  if (!hasFfmpeg()) return t.skip('sin FFmpeg')
  // Una píldora y un rectángulo recto, negros sobre blanco.
  const [width, height] = [320, 180]
  const pixels = Buffer.alloc(width * height * 3, 255)
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const pill = Math.hypot(x - Math.max(60, Math.min(110, x)), y - 50) <= 25
      const card = x >= 180 && x < 280 && y >= 100 && y < 150
      if (pill || card) pixels.fill(0, (y * width + x) * 3, (y * width + x) * 3 + 3)
    }
  const raw = join(folder, 'esquinas.ppm')
  writeFileSync(raw, Buffer.concat([Buffer.from(`P6\n${width} ${height}\n255\n`), pixels]))
  const image = join(folder, 'esquinas.png')
  assert.equal(ffmpeg(['-i', raw, '-frames:v', '1', image]).status, 0)
  const found = (call('primecut_medir', { video: image }) as { elementos: { x: number; esquinas: number }[] }).elementos
  assert.equal(found.length, 2, JSON.stringify(found))
  const [pill, card] = [...found].sort((a, b) => a.x - b.x)
  assert.ok(pill.esquinas >= 0.8, `píldora ${pill.esquinas}`)
  assert.ok(card.esquinas <= 0.1, `recto ${card.esquinas}`)
})
