import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fit } from './ajustar.ts'
import { call } from './tools.ts'
import * as video from './video.ts'

const folder = mkdtempSync(join(tmpdir(), 'primecut-ajustar-'))
process.on('exit', () => rmSync(folder, { recursive: true, force: true }))

const hasFfmpeg = () => spawnSync(video.tool('ffmpeg'), ['-version']).status === 0

type Rgb = [number, number, number]
const rgbOf = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb
const mix = (a: Rgb, b: Rgb, t: number): Rgb => a.map((v, i) => v + (b[i] - v) * t) as Rgb

/** Un degradado en tramos lineales: [posición, color] ordenados; fuera de los extremos, el color de la punta. */
const ramp = (stops: [number, string][]) => (y: number): Rgb => {
  if (y <= stops[0][0]) return rgbOf(stops[0][1])
  for (let i = 0; i < stops.length - 1; i++)
    if (y <= stops[i + 1][0]) return mix(rgbOf(stops[i][1]), rgbOf(stops[i + 1][1]), (y - stops[i][0]) / (stops[i + 1][0] - stops[i][0]))
  return rgbOf(stops[stops.length - 1][1])
}

/** erf de Abramowitz y Stegun (error < 2e-7): para dibujar bordes con desenfoque gaussiano exacto. */
function erf(x: number): number {
  const t = 1 / (1 + 0.3275911 * Math.abs(x))
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x)
  return x >= 0 ? y : -y
}
/** Lo que cubre un borde desenfocado con sigma `s` a la distancia `d` (dentro, negativo). */
const cover = (d: number, s: number) => 0.5 * (1 - erf(d / (s * Math.SQRT2)))

/** Una imagen (o un video sin pérdidas a 60 cuadros si son varias) pintando cada píxel por su centro. */
function paint(name: string, w: number, h: number, frames: ((x: number, y: number) => Rgb)[]): string {
  const file = join(folder, name)
  const data = Buffer.alloc(w * h * 3 * frames.length)
  frames.forEach((pixel, f) => {
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const c = pixel(x + 0.5, y + 0.5)
        for (let k = 0; k < 3; k++) data[((f * h + y) * w + x) * 3 + k] = Math.max(0, Math.min(255, Math.round(c[k])))
      }
  })
  const out = frames.length > 1 ? ['-r', '60', '-c:v', 'ffv1', '-pix_fmt', 'gbrp'] : ['-frames:v', '1']
  const made = spawnSync(video.tool('ffmpeg'), ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${w}x${h}`, '-r', '60', '-i', '-', ...out, file], { input: data })
  assert.equal(made.status, 0, made.stderr.toString())
  return file
}

const near = (actual: number, expected: number, tolerance: number, what: string) => assert.ok(Math.abs(actual - expected) <= tolerance, `${what}: ${actual} y no ${expected} (±${tolerance})`)
const close = (actual: string, expected: string, tolerance: number, what: string) =>
  rgbOf(actual).forEach((v, i) => near(v, rgbOf(expected)[i], tolerance, `${what} ${actual} frente a ${expected}`))

test('degradado: sus paradas y colores, y cuánto se estira y se desplaza en cada cuadro', (t) => {
  if (!hasFfmpeg()) return t.skip('sin FFmpeg')
  const texture = ramp([
    [0, '#102040'],
    [80, '#6040a0'],
    [200, '#f0a060'],
    [240, '#f0f0f0'],
  ])
  // Cuadro 0, el de referencia; luego se encoge y baja, y luego crece y sube: el píxel y enseña la textura en a·y + b.
  const moves: [number, number][] = [
    [1, 0],
    [0.9, 20],
    [1.1, -10],
    [1, 0],
  ]
  // Con una línea fina de retícula que no se mueve: no es una parada ni cuenta para el movimiento.
  const file = paint('degradado.nut', 160, 240, moves.map(([a, b]) => (_x, y) => (Math.floor(y) === 150 ? mix(texture(a * y + b), [255, 255, 255], 0.3) : texture(a * y + b))))
  type Hecho = {
    paradas: { px: number; color: string }[]
    error: number
    capas: { y: number; alto: number; color: string; claves?: { en: number; y: number; escala: number }[]; curva?: string }[]
    movimiento: { escala: number; desplaza: number }[]
  }
  const done = fit(file, { que: 'degradado', cuadros: [0, 1, 2], zona: '0,0,0.25,1' }) as Hecho
  assert.equal(done.paradas.length, 4, JSON.stringify(done.paradas))
  near(done.paradas[1].px, 80, 1.5, 'parada 2')
  near(done.paradas[2].px, 200, 1.5, 'parada 3')
  close(done.paradas[1].color, '#6040a0', 4, 'color 2')
  close(done.paradas[2].color, '#f0a060', 4, 'color 3')
  assert.ok(done.error < 1.5, `error ${done.error}`)
  // Las bandas cubren de arriba abajo, cada una con su degradado y sus claves.
  assert.equal(done.capas.length, 3)
  near(done.capas[0].y - done.capas[0].alto / 2, 0, 0.002, 'la primera empieza arriba')
  const last = done.capas[2]
  near(last.y + last.alto / 2, 1, 0.002, 'la última acaba abajo')
  near(done.movimiento[0].escala, 1 / 0.9, 0.004, 'escala del cuadro 1')
  near(done.movimiento[0].desplaza, -20 / 0.9 / 240, 0.003, 'desplazamiento del cuadro 1')
  near(done.movimiento[1].escala, 1 / 1.1, 0.004, 'escala del cuadro 2')
  near(done.movimiento[1].desplaza, 10 / 1.1 / 240, 0.003, 'desplazamiento del cuadro 2')
  assert.equal(done.capas[1].claves?.length, 3)
  // Cada imagen medida se queda quieta hasta la siguiente y salta medio cuadro antes («constante» es lineal: no se queda).
  assert.equal(done.capas[1].curva, 'mantener')
  assert.deepEqual(done.capas[1].claves?.map((k) => k.en), [0, 0.0083, 0.025])
  const seguido = fit(file, { que: 'degradado', cuadros: [0, 1, 2], zona: '0,0,0.25,1', curva: 'constante' }) as Hecho
  assert.equal(seguido.capas[1].curva, 'constante')
  assert.deepEqual(seguido.capas[1].claves?.map((k) => k.en), [0, 0.0167, 0.0333])
  assert.throws(() => fit(file, { que: 'degradado', curva: 'quieta' }), /mantener/)
})

test('círculo: centro y radio a subpíxel aunque haya otras líneas, su difuminado y su relleno', (t) => {
  if (!hasFfmpeg()) return t.skip('sin FFmpeg')
  const [cx, cy, r, s] = [213.4, 160.7, 92.3, 2]
  const back = ramp([
    [0, '#101828'],
    [300, '#202a40'],
  ])
  const fill = ramp([
    [0, '#ff5030'],
    [0.5, '#c02060'],
    [1, '#401060'],
  ])
  const file = paint('circulo.png', 400, 300, [
    (x, y) => {
      let c = back(y)
      // Una línea clara arriba y una vertical a la derecha, como una retícula, y un bloque oscuro abajo a la izquierda.
      if (Math.floor(y) === 40) c = mix(c, [255, 255, 255], 0.3)
      if (Math.floor(x) === 360) c = mix(c, [255, 255, 255], 0.3)
      if (x < 70 && y > 250) c = [5, 5, 5]
      const a = cover(Math.hypot(x - cx, y - cy) - r, s)
      return mix(c, fill((y - (cy - r)) / (2 * r)), a)
    },
  ])
  type Hecho = { circulos: { centroPx: [number, number]; radioPx: number; desenfoque: number; relleno: { color: string; color3: string; color2: string } }[]; capa: Record<string, unknown> }
  const done = fit(file, { que: 'circulo' }) as Hecho
  const [found] = done.circulos
  near(found.centroPx[0], cx, 0.2, 'centro x')
  near(found.centroPx[1], cy, 0.2, 'centro y')
  near(found.radioPx, r, 0.25, 'radio')
  near(found.desenfoque, Math.sqrt(s * s - 0.36) / 300, 0.0012, 'desenfoque')
  close(found.relleno.color, '#ff5030', 10, 'arriba')
  close(found.relleno.color3, '#c02060', 8, 'en medio')
  close(found.relleno.color2, '#401060', 10, 'abajo')
  assert.equal(done.capa.forma, 'circle')
  assert.equal(done.capa.relleno, 'degradado')
  near(done.capa.ancho as number, (2 * r) / 300, 0.002, 'ancho de la capa')
})

test('círculo: una esfera borrosa que se sale del cuadro, con una retícula entera y letras delante', (t) => {
  // Así es la esfera de «Atención»: las letras blancas y nítidas subían el umbral por encima del borde blando de la
  // esfera, y las rayas largas de la retícula daban más puntos que ella: salía un círculo enorme que imitaba una recta.
  if (!hasFfmpeg()) return t.skip('sin FFmpeg')
  const [cx, cy, r, s] = [290.6, 330.2, 170.4, 6]
  const back = ramp([
    [0, '#300453'],
    [360, '#6a3cb5'],
  ])
  // Palabras de trazo fino: barras blancas de 2 a 4 px.
  const letra = (x: number, y: number) =>
    (y >= 70 && y < 100 && x >= 20 && x < 130 && x % 9 < 2) || (y >= 150 && y < 195 && x >= 20 && x < 120 && x % 12 < 4) || (y >= 250 && y < 268 && x >= 24 && x < 70 && x % 6 < 2)
  const file = paint('esfera.png', 480, 360, [
    (x, y) => {
      const a = cover(Math.hypot(x - cx, y - cy) - r, s)
      let c = mix(back(y), [215, 125, 236], a)
      for (const row of [60, 118, 205, 290]) if (Math.floor(y) === row) c = mix(c, [255, 255, 255], 0.35)
      for (const col of [20, 140, 168]) if (Math.floor(x) === col) c = mix(c, [255, 255, 255], 0.35)
      return letra(Math.floor(x), Math.floor(y)) ? [250, 250, 252] : c
    },
  ])
  const [found] = (fit(file, { que: 'circulo', canal: 'rojo' }) as { circulos: { centroPx: [number, number]; radioPx: number; desenfoque: number }[] }).circulos
  near(found.centroPx[0], cx, 0.6, 'centro x')
  near(found.centroPx[1], cy, 0.6, 'centro y')
  near(found.radioPx, r, 0.6, 'radio')
  near(found.desenfoque, Math.sqrt(s * s - 0.36) / 360, 0.002, 'desenfoque')
})

test('líneas: las de una retícula a subpíxel con su opacidad, y las cortas no cuentan', (t) => {
  if (!hasFfmpeg()) return t.skip('sin FFmpeg')
  const back = ramp([
    [0, '#282828'],
    [240, '#505050'],
  ])
  const file = paint('lineas.png', 320, 240, [
    (x, y) => {
      let c = back(y)
      const row = Math.floor(y)
      if (row === 60) c = mix(c, [255, 255, 255], 0.25)
      // Una línea a caballo entre dos filas (centrada en 121,0) y una vertical en la columna 200.
      if (row === 120 || row === 121) c = mix(c, [255, 255, 255], 0.125)
      if (Math.floor(x) === 200) c = mix(c, [255, 255, 255], 0.3)
      // Un trazo corto, como una letra.
      if (row === 180 && x > 10 && x < 60) c = mix(c, [255, 255, 255], 0.5)
      return c
    },
  ])
  type Hecho = { cuadros: { horizontales: { px: number; opacidad: number; cubre: number }[]; verticales: { px: number }[]; cortas?: number }[] }
  const [found] = (fit(file, { que: 'lineas' }) as Hecho).cuadros
  assert.deepEqual(found.horizontales.length, 2, JSON.stringify(found.horizontales))
  near(found.horizontales[0].px, 60.5, 0.15, 'línea de la fila 60')
  near(found.horizontales[0].opacidad, 0.25, 0.04, 'su opacidad')
  near(found.horizontales[1].px, 121, 0.15, 'línea a caballo')
  assert.ok(found.horizontales.every((l) => l.cubre > 0.9))
  assert.equal(found.verticales.length, 1, JSON.stringify(found.verticales))
  near(found.verticales[0].px, 200.5, 0.15, 'línea vertical')
  assert.ok((found.cortas ?? 0) >= 1, 'el trazo corto se cuenta aparte')
  // Solo las horizontales, si se pide.
  const [only] = (fit(file, { que: 'lineas', direccion: 'horizontal' }) as Hecho).cuadros
  assert.equal(only.verticales, undefined)
})

test('bordes: el de arriba y el de abajo de una tarjeta a subpíxel, con su desenfoque, y la herramienta responde', (t) => {
  if (!hasFfmpeg()) return t.skip('sin FFmpeg')
  const [top, bottom, s] = [70.3, 150.8, 1.5]
  const file = paint('tarjeta.png', 300, 200, [
    (_x, y) => mix([32, 32, 32], [240, 240, 240], cover(top - y, s) * cover(y - bottom, s)),
  ])
  type Hecho = { cuadros: { bordes: { px: number; salto: number; desenfoque: number; de: string; a: string }[] }[] }
  const [found] = (fit(file, { que: 'bordes', zona: '0.4,0,0.05,1' }) as Hecho).cuadros
  assert.equal(found.bordes.length, 2, JSON.stringify(found.bordes))
  near(found.bordes[0].px, top, 0.15, 'borde de arriba')
  near(found.bordes[1].px, bottom, 0.15, 'borde de abajo')
  assert.ok(found.bordes[0].salto > 150 && found.bordes[1].salto < -150)
  near(found.bordes[0].desenfoque, Math.sqrt(s * s - 0.36) / 200, 0.0015, 'desenfoque')
  close(found.bordes[0].de, '#202020', 3, 'fondo')
  close(found.bordes[0].a, '#f0f0f0', 3, 'tarjeta')
  // Por la herramienta, con los nombres de siempre; y lo que no se entiende se dice.
  const viaTool = call('primecut_ajustar', { que: 'bordes', video: file, zona: '0.4,0,0.05,1' }) as Hecho
  assert.equal(viaTool.cuadros[0].bordes.length, 2)
  assert.throws(() => call('primecut_ajustar', { que: 'estrella', video: file }), /degradado, circulo, lineas, bordes/)
  assert.throws(() => call('primecut_ajustar', { que: 'bordes', video: file, zona: '0.9,0,0.5,1' }), /zona/)
})
