/**
 * Un logo con fondo liso (un JPG sobre blanco, una captura sobre negro o de color) pasa a PNG con transparencia
 * para ponerlo encima de cualquier fondo del video (primecut_logo_sin_fondo):
 * - El fondo se quita desde los bordes hacia dentro (relleno por inundación): los blancos de dentro del logo (letras
 *   blancas sobre una forma) se quedan; con `huecos` también se quita lo encerrado de ese color (el hueco de una «O»).
 * - La orilla queda suave según lo cerca que está cada píxel del color del fondo, y se le quita el tinte del fondo
 *   (sin halo blanco sobre un fondo oscuro).
 * - Se recorta a lo que ocupa el logo, con un poco de aire.
 * - Dice sus colores, para que el video vaya con la marca.
 * Si el fondo no es liso (una foto), no lo toca y lo dice. Sin dependencias: píxeles con FFmpeg.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, statSync } from 'node:fs'
import { basename, dirname, extname, join, resolve } from 'node:path'
import { UsageError } from './core.ts'
import { tool, videoInfo } from './video.ts'

const fail = (message: string): never => {
  throw new UsageError(message)
}
const hex = (c: readonly number[]) => `#${c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`
const median = (list: number[]) => {
  const s = [...list].sort((a, b) => a - b)
  return s[Math.floor(s.length / 2)] ?? 0
}

/** El lado más largo con el que se trabaja: un logo no necesita más y así va rápido. */
const LADO = 2000
/** Cuánto puede parecerse un color al fondo (distancia RGB, 0–441) para quitarse. */
const TOLERANCIA = 40

export interface LogoLimpio {
  ruta: string
  fondoQuitado: boolean
  /** El color que se quitó, si se quitó. */
  fondo?: string
  ancho: number
  alto: number
  /** Los colores del logo, del más presente al menos: para el texto, las formas o el fondo del video. */
  colores: string[]
  /** Sobre qué fondo se lee: un logo con mucho negro, sobre claro; con mucho blanco, sobre oscuro. */
  seLeeSobre: 'oscuro' | 'claro' | 'cualquiera'
  nota: string
}

function leer(archivo: string, ancho: number, alto: number): Buffer {
  const out = spawnSync(tool('ffmpeg'), ['-hide_banner', '-nostdin', '-i', archivo, '-frames:v', '1', '-vf', `scale=${ancho}:${alto}:flags=lanczos`, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], {
    maxBuffer: 256 * 1024 * 1024,
  })
  if (out.error) fail('No encuentro ffmpeg. Instala FFmpeg o define la variable FFMPEG.')
  if (out.status !== 0 || out.stdout.length < ancho * alto * 4) fail(`No pude leer la imagen ${archivo}: ${out.stderr.toString().trim().split('\n').at(-1) ?? ''}`)
  return out.stdout.subarray(0, ancho * alto * 4)
}

function escribir(salida: string, pixeles: Buffer, ancho: number, alto: number): void {
  const out = spawnSync(tool('ffmpeg'), ['-hide_banner', '-nostdin', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${ancho}x${alto}`, '-i', '-', '-frames:v', '1', salida], {
    input: pixeles,
    maxBuffer: 64 * 1024 * 1024,
  })
  if (out.error) fail('No encuentro ffmpeg. Instala FFmpeg o define la variable FFMPEG.')
  if (out.status !== 0) fail(`No pude guardar ${salida}: ${out.stderr.toString().trim().split('\n').at(-1) ?? ''}`)
}

/** Los colores con más presencia entre los píxeles que se ven (agrupados de 16 en 16 por canal). */
function coloresDe(p: Buffer): { colores: string[]; oscuro: number; claro: number } {
  const cuenta = new Map<number, { n: number; r: number; g: number; b: number }>()
  let total = 0
  let oscuros = 0
  let claros = 0
  for (let i = 0; i < p.length; i += 4) {
    if (p[i + 3] < 200) continue
    const [r, g, b] = [p[i], p[i + 1], p[i + 2]]
    const k = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4)
    const c = cuenta.get(k) ?? { n: 0, r: 0, g: 0, b: 0 }
    c.n++
    c.r += r
    c.g += g
    c.b += b
    cuenta.set(k, c)
    total++
    const luz = 0.2126 * r + 0.7152 * g + 0.0722 * b
    if (luz < 70) oscuros++
    else if (luz > 200) claros++
  }
  const colores = [...cuenta.values()]
    .filter((c) => c.n / Math.max(1, total) > 0.03)
    .sort((a, b) => b.n - a.n)
    .slice(0, 4)
    .map((c) => hex([c.r / c.n, c.g / c.n, c.b / c.n]))
  return { colores, oscuro: oscuros / Math.max(1, total), claro: claros / Math.max(1, total) }
}

export function logoSinFondo(archivo: string, salida?: string, tolerancia = TOLERANCIA, huecos = false): LogoLimpio {
  const full = resolve(archivo)
  if (!existsSync(full) || !statSync(full).isFile()) fail(`No existe el archivo ${full}.`)
  if (/\.svg$/i.test(full)) fail('Un SVG ya es transparente: úsalo tal cual (primecut_logo o una capa de imagen).')
  const t = Math.max(5, Math.min(120, tolerancia))
  const info = videoInfo(full)
  const escala = Math.min(1, LADO / Math.max(info.ancho, info.alto, 1))
  const W = Math.max(1, Math.round(info.ancho * escala))
  const H = Math.max(1, Math.round(info.alto * escala))
  const p = Buffer.from(leer(full, W, H))
  const destino = resolve(salida ?? join(dirname(full), `${basename(full, extname(full))}-sin-fondo.png`))
  if (!/\.png$/i.test(destino)) fail('La salida tiene que ser un .png (la transparencia no cabe en un JPG).')

  // El borde de la imagen: si casi todo es del mismo color y opaco, ese es el fondo.
  const borde: number[] = []
  for (let x = 0; x < W; x++) borde.push(x, (H - 1) * W + x)
  for (let y = 1; y < H - 1; y++) borde.push(y * W, y * W + W - 1)
  const transparentes = borde.filter((i) => p[i * 4 + 3] < 128).length
  const fondo = [0, 1, 2].map((c) => median(borde.map((i) => p[i * 4 + c])))
  const lejos = (i: number) => Math.hypot(p[i * 4] - fondo[0], p[i * 4 + 1] - fondo[1], p[i * 4 + 2] - fondo[2])
  const liso = borde.filter((i) => lejos(i) <= t).length / borde.length

  const recortar = (motivo: string, quitado: boolean): LogoLimpio => {
    // Lo que ocupa el logo, con un 4 % de aire.
    let [x0, y0, x1, y1] = [W, H, -1, -1]
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++)
        if (p[(y * W + x) * 4 + 3] > 8) {
          if (x < x0) x0 = x
          if (x > x1) x1 = x
          if (y < y0) y0 = y
          if (y > y1) y1 = y
        }
    if (x1 < 0) fail('No queda nada del logo: el fondo y el logo son del mismo color. Prueba con menos «tolerancia».')
    const aire = Math.round(Math.max(x1 - x0, y1 - y0) * 0.04)
    ;[x0, y0, x1, y1] = [Math.max(0, x0 - aire), Math.max(0, y0 - aire), Math.min(W - 1, x1 + aire), Math.min(H - 1, y1 + aire)]
    const w = x1 - x0 + 1
    const h = y1 - y0 + 1
    const recorte = Buffer.alloc(w * h * 4)
    for (let y = 0; y < h; y++) p.copy(recorte, y * w * 4, ((y0 + y) * W + x0) * 4, ((y0 + y) * W + x1 + 1) * 4)
    escribir(destino, recorte, w, h)
    const { colores, oscuro, claro } = coloresDe(recorte)
    return {
      ruta: destino,
      fondoQuitado: quitado,
      ...(quitado ? { fondo: hex(fondo) } : {}),
      ancho: w,
      alto: h,
      colores,
      // Lo que tiene mucho negro se pierde en un fondo oscuro, y lo que tiene mucho blanco, en uno claro.
      seLeeSobre: oscuro > 0.2 && claro < 0.2 ? 'claro' : claro > 0.2 && oscuro < 0.2 ? 'oscuro' : 'cualquiera',
      nota: motivo,
    }
  }

  if (transparentes > borde.length * 0.5) return recortar('Ya tenía el fondo transparente: solo se recortó a lo que ocupa.', false)
  if (liso < 0.8)
    return recortar(
      'El fondo no es liso (parece una foto): no se quitó. Ponlo dentro de una forma o tarjeta, o pide a la persona el logo en PNG transparente o SVG.',
      false,
    )

  // Relleno desde los bordes: se quita lo que se parece al fondo y está unido a él.
  const fuera = new Uint8Array(W * H)
  const cola = new Int32Array(W * H)
  let fin = 0
  for (const i of borde)
    if (!fuera[i] && lejos(i) <= t) {
      fuera[i] = 1
      cola[fin++] = i
    }
  for (let k = 0; k < fin; k++) {
    const i = cola[k]
    const x = i % W
    const y = (i - x) / W
    const vecinos = [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1]
    for (const n of vecinos)
      if (n >= 0 && !fuera[n] && lejos(n) <= t) {
        fuera[n] = 1
        cola[fin++] = n
      }
  }
  // Lo del color del fondo que queda encerrado: el hueco de una «O» o letras blancas sobre una forma. Con «huecos»
  // también se quita; si no, se queda y se avisa.
  let encerrado = 0
  for (let i = 0; i < W * H; i++)
    if (!fuera[i] && p[i * 4 + 3] > 128 && lejos(i) <= t) {
      encerrado++
      if (huecos) fuera[i] = 1
    }
  const parteEncerrada = encerrado / (W * H)
  // La orilla: los píxeles que tocan el fondo se vuelven medio transparentes según lo que se parecen a él, y se les
  // quita el color del fondo que llevan mezclado.
  const ancho = t * 2
  for (let i = 0; i < W * H; i++) {
    if (fuera[i]) {
      p[i * 4 + 3] = 0
      continue
    }
    const x = i % W
    const toca = (x > 0 && fuera[i - 1]) || (x < W - 1 && fuera[i + 1]) || (i >= W && fuera[i - W]) || (i < W * (H - 1) && fuera[i + W])
    if (!toca) continue
    const a = Math.max(0, Math.min(1, (lejos(i) - t * 0.5) / ancho))
    if (a <= 0.02) {
      p[i * 4 + 3] = 0
      continue
    }
    for (let c = 0; c < 3; c++) p[i * 4 + c] = Math.max(0, Math.min(255, Math.round((p[i * 4 + c] - fondo[c] * (1 - a)) / a)))
    p[i * 4 + 3] = Math.round(p[i * 4 + 3] * a)
  }
  const usar = 'Úsalo con su ruta (capa de imagen o primecut_logo) y mira cómo queda con primecut_ver_cuadros.'
  const sobre =
    huecos || parteEncerrada < 0.002
      ? ''
      : ` Dentro quedan zonas del color del fondo (${Math.round(parteEncerrada * 1000) / 10} % de la imagen): si son el hueco de una letra, repite con «huecos»: true; si son letras o dibujo de ese color, déjalo así.`
  return recortar(`Se quitó el fondo ${hex(fondo)} desde los bordes${huecos ? ', también lo encerrado de ese color' : ''}.${sobre} ${usar}`, true)
}
