import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { shiftPair, zoneFilter } from './comparar.ts'
import { compareInk, inkOf, inkPair, inkSummary, type InkComparison, type Tinta } from './tinta.ts'
import * as video from './video.ts'

const folder = mkdtempSync(join(tmpdir(), 'primecut-tinta-'))
process.on('exit', () => rmSync(folder, { recursive: true, force: true }))

const hasFfmpeg = () => spawnSync(video.tool('ffmpeg'), ['-version']).status === 0
const ffmpeg = (args: string[]) => spawnSync(video.tool('ffmpeg'), ['-hide_banner', '-loglevel', 'error', '-y', ...args], { encoding: 'utf8' })

type Caja = [x: number, y: number, ancho: number, alto: number, color: string]
const rgbOf = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))

/** Una imagen RGB de un color con cajas encima; un borde a medio píxel tapa ese píxel a medias (como el suavizado). */
function imagen(w: number, h: number, fondo: string, cajas: Caja[]): Uint8Array {
  const img = new Uint8Array(w * h * 3)
  const bg = rgbOf(fondo)
  for (let i = 0; i < w * h; i++) img.set(bg, i * 3)
  for (const [bx, by, bw, bh, color] of cajas) {
    const c = rgbOf(color)
    for (let y = Math.floor(by); y < Math.ceil(by + bh); y++)
      for (let x = Math.floor(bx); x < Math.ceil(bx + bw); x++) {
        const k = Math.max(0, Math.min(x + 1, bx + bw) - Math.max(x, bx)) * Math.max(0, Math.min(y + 1, by + bh) - Math.max(y, by))
        for (let ch = 0; ch < 3; ch++) img[(y * w + x) * 3 + ch] = Math.round(img[(y * w + x) * 3 + ch] * (1 - k) + c[ch] * k)
      }
  }
  return img
}

/** El reparto de n píxeles enteros seguidos: el de una caja de n de ancho medida en los centros de sus píxeles. */
const reparto = (n: number) => Math.sqrt((n * n - 1) / 12)
const cerca = (a: number, b: number, margen: number, que: string) => assert.ok(Math.abs(a - b) <= margen, `${que}: ${a} y no ${b}`)

test('tinta: área, centro y reparto de un texto oscuro, a subpíxel y con la esquina de la zona sumada', () => {
  const t = inkOf(imagen(100, 80, '#f1ede3', [[30, 40, 20, 10, '#070707']]), 100, 80, [100, 200])
  assert.ok(t)
  cerca(t.area, 200, 1, 'área')
  cerca(t.x, 140, 0.01, 'x')
  cerca(t.y, 245, 0.01, 'y')
  cerca(t.dx, reparto(20), 0.01, 'reparto en x')
  cerca(t.dy, reparto(10), 0.01, 'reparto en y')
  assert.equal(t.fondo, '#f1ede3')
  assert.equal(t.color, '#070707')
  // Un cuarto de píxel más a la derecha: el centro también, sin depender del suavizado del borde.
  const corrida = inkOf(imagen(100, 80, '#f1ede3', [[30.25, 40, 20, 10, '#070707']]), 100, 80)
  assert.ok(corrida)
  cerca(corrida.x, 40.25, 0.02, 'x a subpíxel')
  // Sin texto (o casi sin contraste) no inventa.
  assert.equal(inkOf(imagen(100, 80, '#f1ede3', []), 100, 80), undefined)
  assert.equal(inkOf(imagen(100, 80, '#f1ede3', [[30, 40, 20, 10, '#e9e5db']]), 100, 80), undefined)
  // Un texto que no cabe en la zona: se dice y sus números no cuentan en la mediana.
  assert.equal(t.cortada, undefined)
  const cortada = inkOf(imagen(100, 80, '#f1ede3', [[80, 40, 20, 10, '#070707']]), 100, 80)
  assert.ok(cortada?.cortada)
  const mal = compareInk(cortada, t, [1080, 1920])
  assert.match(mal.aviso ?? '', /el original.*toca el borde/)
  assert.equal(inkSummary([mal]), undefined)
})

test('tinta: un cristal de color detrás no cuenta como tinta; el texto claro y el de color también se miden', () => {
  const solo = inkOf(imagen(120, 80, '#f1ede3', [[30, 40, 20, 10, '#070707']]), 120, 80)
  const conCristal = inkOf(imagen(120, 80, '#f1ede3', [[70, 20, 35, 40, '#7083fe'], [30, 40, 20, 10, '#070707']]), 120, 80)
  assert.ok(solo && conCristal)
  cerca(conCristal.area, solo.area, 2, 'área con el cristal al lado')
  cerca(conCristal.x, solo.x, 0.05, 'x con el cristal al lado')
  const claro = inkOf(imagen(100, 80, '#101418', [[30, 40, 20, 10, '#ffffff']]), 100, 80)
  const naranja = inkOf(imagen(100, 80, '#ffffff', [[30, 40, 20, 10, '#ff7a18']]), 100, 80)
  for (const [t, que] of [[claro, 'blanco sobre oscuro'], [naranja, 'naranja sobre blanco']] as const) {
    assert.ok(t, que)
    cerca(t.area, 200, 1, `${que}: área`)
    cerca(t.x, 40, 0.01, `${que}: x`)
    cerca(t.dy, reparto(10), 0.01, `${que}: reparto`)
  }
})

test('tinta: entre el original y lo tuyo da la letra, cuánto moverlo, el ancho y el grosor; y la mediana de varios cuadros', () => {
  const original = inkOf(imagen(200, 120, '#ffffff', [[30, 40, 66, 33, '#000000']]), 200, 120)
  const tuyo = inkOf(imagen(200, 120, '#ffffff', [[28, 41, 60, 30, '#000000']]), 200, 120)
  assert.ok(original && tuyo)
  const c = compareInk(original, tuyo, [1080, 1920])
  cerca(c.letra, 1.1, 0.002, 'letra')
  cerca(c.mover.px, 5, 0.05, 'mover en x (px)')
  cerca(c.mover.py, 0.5, 0.05, 'mover en y (px)')
  cerca(c.mover.x, 5 / 1080, 0.0001, 'mover en x (capa)')
  cerca(c.ancho, 1, 0.003, 'ancho')
  cerca(c.grosor, 1, 0.003, 'grosor')
  // El original más ancho a igual alto: «ancho» lo dice y la letra no cambia.
  const ancho = compareInk(inkOf(imagen(200, 120, '#ffffff', [[30, 40, 66, 30, '#000000']]), 200, 120) as Tinta, tuyo, [1080, 1920])
  cerca(ancho.letra, 1, 0.002, 'letra con el original más ancho')
  cerca(ancho.ancho, 1.1, 0.002, 'ancho con el original más ancho')
  const varios = inkSummary([c, { ...c, letra: 1.2 }, { ...c, letra: 1.12 }] as InkComparison[])
  assert.ok(varios)
  assert.equal(varios.cuadros, 3)
  assert.equal(varios.letra, 1.12)
  assert.equal(inkSummary([]), undefined)
})

test('comparar mide en los mismos píxeles del original (yuv420p) y de lo tuyo (PNG): sin 1 px de error en zonas impares', (t) => {
  if (!hasFfmpeg()) return t.skip('sin ffmpeg')
  const caja = 'drawbox=x=101:y=77:w=41:h=21:color=0x070707:t=fill'
  const original = join(folder, 'original.mkv')
  const tuyo = join(folder, 'tuyo.png')
  assert.equal(ffmpeg(['-f', 'lavfi', '-i', `color=c=0xf1ede3:s=320x240:d=0.3:r=10,${caja}`, '-c:v', 'ffv1', '-pix_fmt', 'yuv420p', original]).status, 0)
  assert.equal(ffmpeg(['-f', 'lavfi', '-i', `color=c=0xf1ede3:s=320x240,${caja}`, '-frames:v', '1', tuyo]).status, 0)
  // La esquina de la zona en 95, 75 (impares): sin «exact», FFmpeg recortaba el original desde 94, 74.
  const zona = { x: 0.296875, y: 0.3125, w: 0.25, h: 0.25 }
  const input = ['-i', original, '-i', tuyo]
  const recorte = zoneFilter(zona).join(',')
  const corrido = shiftPair(input, recorte, recorte, [80, 60])
  assert.ok(corrido, 'mide cuánto mover')
  cerca(corrido.x * 80, 0, 0.3, 'mover en x (px)')
  cerca(corrido.y * 60, 0, 0.3, 'mover en y (px)')
  const tinta = inkPair(input, '', [320, 240], zona)
  assert.ok(tinta && 'letra' in tinta, JSON.stringify(tinta))
  cerca(tinta.original.x, 121.5, 0.05, 'centro del original en x')
  cerca(tinta.original.y, 87.5, 0.05, 'centro del original en y')
  cerca(tinta.mover.px, 0, 0.05, 'mover por la tinta en x')
  cerca(tinta.mover.py, 0, 0.05, 'mover por la tinta en y')
  cerca(tinta.letra, 1, 0.01, 'letra')
  // Una zona sin el texto en lo tuyo: lo dice en vez de dar números.
  assert.deepEqual(inkPair(input, '', [320, 240], { x: 0.6, y: 0.6, w: 0.3, h: 0.3 }), { sinTinta: 'los dos' })
})
