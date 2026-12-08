import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import type { LogoLimpio } from './logo-fondo.ts'
import { call } from './tools.ts'
import * as video from './video.ts'

const folder = mkdtempSync(join(tmpdir(), 'primecut-logo-'))
process.on('exit', () => rmSync(folder, { recursive: true, force: true }))

const hasFfmpeg = () => spawnSync(video.tool('ffmpeg'), ['-version']).status === 0

/** Un logo de prueba en JPG: fondo, un recuadro rojo y, dentro, un hueco del color del fondo. */
function logo(name: string, fondo: string): string {
  const file = join(folder, name)
  const filtro = `drawbox=x=100:y=75:w=200:h=150:color=0xd81b3c:t=fill,drawbox=x=170:y=120:w=60:h=60:color=${fondo}:t=fill`
  const out = spawnSync(video.tool('ffmpeg'), ['-hide_banner', '-y', '-f', 'lavfi', '-i', `color=c=${fondo}:s=400x300`, '-vf', filtro, '-frames:v', '1', '-q:v', '3', file])
  assert.equal(out.status, 0, out.stderr.toString())
  return file
}

/** El canal alfa de un píxel del PNG. */
function alfa(png: string, x: number, y: number): number {
  const out = spawnSync(video.tool('ffmpeg'), ['-hide_banner', '-i', png, '-vf', `crop=1:1:${x}:${y}`, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'])
  assert.equal(out.status, 0, out.stderr.toString())
  return out.stdout[3]
}

test('logo sin fondo: quita el fondo liso de un JPG desde los bordes, recorta y dice sus colores', { skip: !hasFfmpeg() && 'sin ffmpeg' }, () => {
  const jpg = logo('marca.jpg', '0xffffff')
  const limpio = call('primecut_logo_sin_fondo', { archivo: jpg }) as LogoLimpio
  assert.equal(limpio.fondoQuitado, true)
  assert.match(limpio.fondo ?? '', /^#f[c-f]f[c-f]f[c-f]$/)
  assert.ok(existsSync(limpio.ruta) && limpio.ruta.endsWith('marca-sin-fondo.png'), limpio.ruta)
  // Recortado al recuadro de 200 × 150, con un poco de aire.
  assert.ok(limpio.ancho >= 200 && limpio.ancho <= 220, String(limpio.ancho))
  assert.ok(limpio.alto >= 150 && limpio.alto <= 170, String(limpio.alto))
  assert.ok(limpio.colores.length >= 1)
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(limpio.colores[0].slice(i, i + 2), 16))
  assert.ok(r > 180 && g < 80 && b < 100, limpio.colores[0])
  // Las esquinas (fondo) quedan transparentes; el rojo y el hueco de dentro se quedan.
  const aire = Math.round((limpio.ancho - 200) / 2)
  assert.equal(alfa(limpio.ruta, 0, 0), 0)
  assert.equal(alfa(limpio.ruta, aire + 20, aire + 20), 255)
  assert.equal(alfa(limpio.ruta, Math.round(limpio.ancho / 2), Math.round(limpio.alto / 2)), 255)
  assert.match(limpio.nota, /huecos/)

  // Con «huecos», también lo encerrado del color del fondo.
  const conHuecos = call('primecut_logo_sin_fondo', { archivo: jpg, salida: join(folder, 'huecos.png'), huecos: true }) as LogoLimpio
  assert.equal(alfa(conHuecos.ruta, Math.round(conHuecos.ancho / 2), Math.round(conHuecos.alto / 2)), 0)
  assert.equal(alfa(conHuecos.ruta, aire + 20, aire + 20), 255)
})

test('logo sin fondo: sobre negro también, y una foto (fondo no liso) no se toca', { skip: !hasFfmpeg() && 'sin ffmpeg' }, () => {
  const negro = call('primecut_logo_sin_fondo', { archivo: logo('negro.jpg', '0x000000') }) as LogoLimpio
  assert.equal(negro.fondoQuitado, true)
  assert.match(negro.fondo ?? '', /^#0[0-3]0[0-3]0[0-3]$/)
  // Ruido de colores en el borde: como una foto.
  const foto = join(folder, 'foto.jpg')
  assert.equal(spawnSync(video.tool('ffmpeg'), ['-hide_banner', '-y', '-f', 'lavfi', '-i', 'testsrc2=s=320x240', '-frames:v', '1', foto]).status, 0)
  const tal = call('primecut_logo_sin_fondo', { archivo: foto }) as LogoLimpio
  assert.equal(tal.fondoQuitado, false)
  assert.match(tal.nota, /no es liso/)
  assert.throws(() => call('primecut_logo_sin_fondo', { archivo: foto, salida: join(folder, 'x.jpg') }), /\.png/)
})
