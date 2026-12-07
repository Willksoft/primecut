import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { correction, draft, formatFor, lanes, readingAt, weightAfter } from './borrador.ts'
import { lattice, type Vec } from './borrador-puntos.ts'
import { solidCore } from './borrador-figuras.ts'
import { doubled, follow, tidy, whereWas, wholeText, type Lectura, type PistaTexto } from './borrador-textos.ts'
import * as core from './core.ts'
import { isFluid, withoutCards } from './borrador-degradado.ts'
import { applyLayers } from './layers.ts'
import { specOf } from './layers-dress.ts'
import { endAt, exactCut, followShapes, simplify, strokeOf, type Cuadros, type Muestra } from './rastreo.ts'
import * as video from './video.ts'

const folder = mkdtempSync(join(tmpdir(), 'primecut-borrador-'))
process.on('exit', () => rmSync(folder, { recursive: true, force: true }))

test('el formato del borrador es el que más se parece al video', () => {
  assert.equal(formatFor(1), '1:1')
  assert.equal(formatFor(720 / 1280), '9:16')
  assert.equal(formatFor(1920 / 1080), '16:9')
  assert.equal(formatFor(0.82), '4:5')
})

test('las capas se apilan por orden y las que no se tocan comparten pistas', () => {
  const at = (nombre: string, from: number, to: number, x: number) => ({ spec: { nombre }, from, to, box: { x, y: 0.5, ancho: 0.2, alto: 0.2 } })
  const made = lanes([at('abajo', 0, 4, 0.5), at('encima', 1, 3, 0.52), at('lejos', 1, 3, 0.1), at('luego', 4, 6, 0.5)], 1)
  assert.deepEqual(made.map((s) => [s.nombre, s.pista]), [['abajo', 1], ['encima', 2], ['lejos', 3], ['luego', 1]])
})

test('la letra se corrige por el ancho si se leyó el rótulo entero y por el alto si no', () => {
  const track = { texto: 'WhatsApp', x: 0.5, y: 0.5, ancho: 0.4, alto: 0.1 } as PistaTexto
  const whole = correction(track, { texto: 'WhatsApp', x: 0.48, y: 0.52, ancho: 0.32, alto: 0.09 })
  assert.equal(Math.round(whole.factor * 100), 125)
  assert.equal(Math.round(whole.dx * 100), 2)
  assert.equal(Math.round(whole.dy * 100), -2)
  const half = correction(track, { texto: 'What', x: 0.3, y: 0.5, ancho: 0.2, alto: 0.08 })
  assert.equal(Math.round(half.factor * 100), 125)
  assert.equal(half.dx, 0)
})

test('al desplazarse una lista, cada rótulo sigue al que dice lo mismo', () => {
  const read = (texto: string, y: number) => ({ texto, x: 0.24, y, ancho: texto.length * 0.008, alto: 0.018, en: 0, cuadro: 0 }) as Lectura
  const open = [[read('Prompt', 0.497)]]
  const lines = [read('Prompt', 0.423), read('System Prompt', 0.546)]
  assert.deepEqual([...follow(open, lines, 1)], [0])
  assert.equal(open[0].at(-1)!.y, 0.423)
})

test('un rótulo largo que sale disparado sigue siendo el mismo', () => {
  const read = (texto: string, y: number, en: number) => ({ texto, x: 0.32, y, ancho: 0.29, alto: 0.04, en, cuadro: 0 }) as Lectura
  assert.deepEqual([...follow([[read('IIElevenLabs', 0.497, 3.33)]], [read('IIElevenLabs', 0.389, 3.67)], 1)], [0])
  // Si hace rato que no se ve, es otra aparición.
  assert.deepEqual([...follow([[read('IIElevenLabs', 0.497, 2)]], [read('IIElevenLabs', 0.389, 3.67)], 1)], [])
})

test('una conversación que sube de golpe sigue siendo la misma, rótulo a rótulo', () => {
  const read = (texto: string, y: number, en: number) => ({ texto, x: 0.4, y, ancho: 0.3, alto: 0.03, en, cuadro: 0 }) as Lectura
  const open = [[read('Your total balance', 0.4, 2)], [read('Would you like to pay', 0.48, 2)]]
  assert.equal(follow(open, [read('Your total balance', 0.15, 2.33), read('Would you like to pay', 0.2, 2.33)], 1).size, 2)
  // Uno solo que salta lejos puede ser otra cosa.
  assert.equal(follow([[read('Your total balance', 0.4, 2)]], [read('Your total balance', 0.15, 2.33)], 1).size, 0)
})

test('dos renglones que suben juntos no son el mismo rótulo aunque uno pase por donde estaba el otro', () => {
  const track = (y: number, moved: number) => ({ desde: 2, hasta: 3, x: 0.4, y: moved, ancho: 0.3, alto: 0.022, serie: [{ en: 2, texto: '', x: 0.4, y, ancho: 0.3, alto: 0.022 }, { en: 2.2, texto: '', x: 0.4, y: moved, ancho: 0.3, alto: 0.022 }] }) as PistaTexto
  assert.equal(doubled(track(0.3, 0.25), track(0.35, 0.3), 1), false)
  assert.equal(doubled(track(0.3, 0.25), track(0.301, 0.251), 1), true)
})

test('cada punto del recorrido se corrige con la lectura de su momento, no con la anterior', () => {
  const serie = [{ en: 3.33 }, { en: 3.44 }, { en: 3.56 }, { en: 3.667 }]
  assert.equal(readingAt(serie, 3.667)?.en, 3.667)
  assert.equal(readingAt(serie, 3.55)?.en, 3.56)
  assert.equal(readingAt(serie, 3.22), undefined)
  assert.equal(readingAt(serie, 4.2), undefined)
})

test('el grosor baja si el trazo dibujado es más grueso que el del video y sube si es más fino', () => {
  assert.equal(weightAfter(800, 0.2, 0.3), 500)
  assert.equal(weightAfter(400, 0.3, 0.25), 500)
  assert.equal(weightAfter(600, 0.3, 0.3), 600)
  assert.equal(weightAfter(300, 0.1, 0.4), 300)
})

test('el trazo se mide igual aunque la caja leída sea más holgada', () => {
  const [width, height] = [100, 100]
  const data = Buffer.alloc(width * height * 3, 255)
  // Dos palos verticales de 6 píxeles de grueso y 40 de alto.
  for (let y = 30; y < 70; y++) for (const x0 of [30, 50]) for (let x = x0; x < x0 + 6; x++) data.fill(0, (y * width + x) * 3, (y * width + x) * 3 + 3)
  const c = { fps: 1, width, height, aspect: 1, frame: { x0: 0, y0: 0, cw: 1, ch: 1, cropWidth: width, cropHeight: height, fullHeight: height }, data, count: 1 } as Cuadros
  const tight = strokeOf(c, 0, { x: 0.43, y: 0.5, ancho: 0.32, alto: 0.46 })
  const loose = strokeOf(c, 0, { x: 0.43, y: 0.5, ancho: 0.5, alto: 0.6 })
  assert.ok(tight > 0 && Math.abs(tight - loose) < tight * 0.05, `${tight} ${loose}`)
})

test('en una pieza, «entrada» y «salida» sustituyen la llegada y la despedida de fábrica', () => {
  const file = join(folder, 'piezas.primecut')
  const s = core.newProject(file, { format: '1:1', seconds: 2 })
  applyLayers(s, [
    { tipo: 'pieza', pieza: 'nv-orb', nombre: 'De fábrica', en: 0, hasta: 2 },
    { tipo: 'pieza', pieza: 'nv-orb', nombre: 'Quieta', en: 0, hasta: 2, entrada: 'ninguna', salida: 'ninguna', pista: 2 },
  ])
  const [own, still] = ['De fábrica', 'Quieta'].map((name) => core.ordered(s).find((item) => item.name === name)!.title!.graphic!)
  assert.equal(own.enter, 'golpe')
  assert.equal(still.enter, undefined)
  assert.equal(still.leave, undefined)
})

test('de unos puntos en rejilla salen sus dos pasos, y de puntos sueltos no sale rejilla', () => {
  const [u, v]: [Vec, Vec] = [[0.15, 0.012], [-0.008, 0.085]]
  const dots: Vec[] = []
  for (let i = -3; i <= 3; i++) for (let j = -5; j <= 5; j++) dots.push([i * u[0] + j * v[0], i * u[1] + j * v[1]])
  const grid = lattice(dots)!
  assert.ok(Math.hypot(grid.u[0] - u[0], grid.u[1] - u[1]) < 1e-6 && Math.hypot(grid.v[0] - v[0], grid.v[1] - v[1]) < 1e-6, JSON.stringify(grid))
  assert.equal(lattice(dots.slice(0, 5)), undefined)
})

test('de un rótulo vale lo que más veces se leyó, no una lectura suelta con una letra de más', () => {
  assert.equal(wholeText(['youareasophisticated', 'youareasophisticated', 'yoiiareasophisticated']), 'youareasophisticated')
  assert.equal(wholeText(['whats', 'whatsapp']), 'whatsapp')
})

test('las lecturas a medio escribir también dicen por dónde iba el rótulo', () => {
  const read = (texto: string, x: number, ancho: number, y: number) => ({ texto, x, ancho, y })
  const whole = read('interests, budget, and schedule', 0.46, 0.4, 0.54)
  const found = whereWas([read('interests,', 0.33, 0.14, 0.566), whole, read('otra cosa distinta', 0.2, 0.2, 0.1)], whole, false, 1)
  assert.deepEqual(found.map((r) => [Math.round(r.x * 100), r.y]), [[46, 0.566], [46, 0.54]])
})

test('lo que el lector pone por un icono se quita de un rótulo', () => {
  assert.equal(tidy('& secure.ejemplo.com'), 'secure.ejemplo.com')
  assert.equal(tidy('19:42 u'), '19:42')
  assert.equal(tidy('19:42 horas'), '19:42 horas')
})

test('de una mancha en forma de L sale su cuadro macizo, aunque tenga letras dentro', () => {
  const [width, height] = [100, 100]
  const data = Buffer.alloc(width * height * 3, 240)
  const paint = (x0: number, y0: number, x1: number, y1: number, rgb: number[]) => {
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) data.set(rgb, (y * width + x) * 3)
  }
  paint(10, 20, 40, 60, [55, 159, 243])
  paint(10, 62, 80, 66, [55, 159, 243])
  paint(20, 36, 30, 40, [255, 255, 255])
  const c = { fps: 1, width, height, aspect: 1, frame: { x0: 0, y0: 0, cw: 1, ch: 1, cropWidth: width, cropHeight: height, fullHeight: height }, data, count: 1 } as Cuadros
  const box = solidCore(c, 0, { x: 0.45, y: 0.43, ancho: 0.7, alto: 0.46 }, '#379ff3')!
  assert.ok(Math.abs(box.x - 0.25) < 0.02 && Math.abs(box.y - 0.4) < 0.02 && Math.abs(box.ancho - 0.3) < 0.03 && Math.abs(box.alto - 0.4) < 0.03, JSON.stringify(box))
})

test('simplificar deja solo los puntos que cambian el camino', () => {
  const line = [0, 1, 2, 3].map((en) => ({ en, v: [en * 0.1] }))
  assert.equal(simplify(line, 0.01).length, 2)
  const turn = [{ en: 0, v: [0] }, { en: 1, v: [0] }, { en: 2, v: [0.5] }]
  assert.equal(simplify(turn, 0.01).length, 3)
})

test('el borrador saca de un video el fondo, la figura que se mueve y cuándo aparece', (t) => {
  if (spawnSync(video.tool('ffmpeg'), ['-version']).status !== 0) return t.skip('sin FFmpeg')
  const source = join(folder, 'caja.mp4')
  const made = spawnSync(video.tool('ffmpeg'), [
    '-hide_banner', '-loglevel', 'error', '-y',
    '-f', 'lavfi', '-i', 'color=c=0xe9e9e9:s=320x320:r=30:d=3',
    '-f', 'lavfi', '-i', 'color=c=0xc02020:s=80x48:r=30:d=3',
    '-filter_complex', "[0][1]overlay=x='20+60*t':y=136:enable='gte(t,1)'", '-pix_fmt', 'yuv420p', '-c:v', 'mpeg4', '-q:v', '2', source,
  ], { encoding: 'utf8' })
  assert.equal(made.status, 0, made.stderr)
  const file = join(folder, 'caja.primecut')
  const report = draft(source, file, { ajustar: false })
  assert.equal(report.formato, '1:1')
  assert.equal(report.fondos, 1)
  const s = core.load(file)
  const specs = core.ordered(s).map((_, i) => specOf(s, i + 1) as { tipo: string; nombre?: string; en: number; hasta: number; ancho?: number; claves?: { x: number }[] })
  const box = specs.find((spec) => spec.nombre === 'Figura 1')
  assert.ok(box, JSON.stringify(specs.map((spec) => spec.nombre)))
  assert.ok(Math.abs(box.en - 1) <= 0.2, `entra en ${box.en}`)
  assert.ok(Math.abs((box.ancho ?? 0) - 0.25) < 0.03, `mide ${box.ancho}`)
  assert.ok(box.claves && box.claves.at(-1)!.x - box.claves[0].x > 0.25, JSON.stringify(box.claves))
})

const hasFfmpeg = () => spawnSync(video.tool('ffmpeg'), ['-version']).status === 0

test('un corte seco se afina al cuadro y lo que acababa en él deja de tapar la escena nueva', { skip: !hasFfmpeg() }, () => {
  const file = join(folder, 'corte.mp4')
  const made = spawnSync(video.tool('ffmpeg'), ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'color=black:s=160x160:r=30:d=1.1', '-f', 'lavfi', '-i', 'color=white:s=160x160:r=30:d=1', '-filter_complex', 'concat=n=2:v=1:a=0', '-pix_fmt', 'yuv420p', file])
  assert.equal(made.status, 0)
  assert.equal(exactCut(file, 1.25), 1.1)
  assert.equal(exactCut(file, 0.5), undefined)
  const moved = [{ antes: 1.25, ahora: 1.1 }]
  assert.equal(endAt(1.25, moved), 1.1)
  assert.equal(endAt(1.6, moved), 1.6)
  assert.equal(endAt(1.05, moved), 1.05)
})

test('una lista que se desliza deprisa se sigue entera: cada tarjeta es una sola figura', () => {
  const cards = [{ y: 0.55, ancho: 0.5, color: '#ffffff' }, { y: 0.7, ancho: 0.34, color: '#d0fdcc' }, { y: 0.85, ancho: 0.2, color: '#379ff3' }]
  const list = [0, 1, 2, 3].map((n) => ({
    en: n / 6,
    fondo: '#e9e9e9',
    llenos: [1, 1, 1],
    elementos: cards.map((card, i) => ({ n: i + 1, x: 0.5, y: card.y - n * 0.16, ancho: card.ancho, alto: 0.07, colorDominante: card.color, esquinas: 0.2, tipo: 'rect' })),
  })) as unknown as Muestra[]
  const tracks = followShapes(list, 1)
  assert.deepEqual(tracks.map((t) => t.puntos.length), [4, 4, 4])
})

test('un degradado vivo se reconoce aunque lleve burbujas blancas encima, y un fondo liso no', () => {
  const mix = Array.from({ length: 25 }, (_, i) => `#${(120 + (i % 5) * 18).toString(16)}90${(210 - Math.floor(i / 5) * 30).toString(16).padStart(2, '0')}`)
  assert.equal(isFluid(mix), true)
  const bubbles = mix.map((color, i) => (i === 7 || i === 12 ? '#fdfdfd' : color))
  assert.equal(isFluid(bubbles), true)
  assert.equal(withoutCards(bubbles).includes('#fdfdfd'), false)
  assert.equal(isFluid(Array(25).fill('#e9e9e9')), false)
  assert.equal(isFluid(mix.map((color, i) => (i % 2 ? '#101010' : color))), false)
})
