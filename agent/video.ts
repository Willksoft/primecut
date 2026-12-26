/**
 * Mirar un video de referencia para poder recrearlo: sus medidas, dónde corta, dónde suena fuerte,
 * hojas de cuadros con su segundo, colores exactos y su audio. Todo con FFmpeg.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, extname, join, resolve } from 'node:path'
import { APP_FOLDER, ROOT, UsageError } from './core.ts'

const fail = (message: string): never => {
  throw new UsageError(message)
}
const round = (v: number) => Math.round(v * 1000) / 1000

/** FFmpeg: el indicado, el que va con la aplicación o el del equipo. */
export function tool(name: 'ffmpeg' | 'ffprobe'): string {
  const near = [process.env[name.toUpperCase()], join(ROOT, 'app', `${name}.exe`), join(APP_FOLDER, `${name}.exe`), join(APP_FOLDER, name), join(process.env.LOCALAPPDATA ?? '', 'Programs', 'Prime Cut Pro', `${name}.exe`)]
  return near.find((p) => p && existsSync(p)) ?? name
}

function run(name: 'ffmpeg' | 'ffprobe', args: string[]) {
  const out = spawnSync(tool(name), args, { maxBuffer: 256 * 1024 * 1024 })
  if (out.error) fail(`No encuentro ${name}. Instala FFmpeg o define la variable ${name.toUpperCase()}.`)
  return out
}

function ffmpeg(args: string[]) {
  const out = run('ffmpeg', ['-hide_banner', '-nostdin', '-y', ...args])
  if (out.status !== 0) fail(`FFmpeg no pudo: ${out.stderr.toString().trim().split('\n').slice(-3).join(' ')}`)
  return out
}

const existing = (path: string) => {
  const full = resolve(path)
  if (!existsSync(full) || !statSync(full).isFile()) fail(`No existe el archivo ${full}.`)
  return full
}

/** Donde se dejan las hojas de cuadros de un video. */
export function workFolder(of: string, wanted?: string): string {
  const folder = wanted ? resolve(wanted) : join(tmpdir(), 'primecut-agente', basename(of, extname(of)).replace(/[^\w.-]+/g, '_'))
  mkdirSync(folder, { recursive: true })
  return folder
}

export interface VideoInfo {
  archivo: string
  ancho: number
  alto: number
  segundos: number
  /** Lo que dura la imagen: puede acabar antes que el sonido, y después ya no hay cuadros que sacar. */
  segundosDeImagen: number
  fotogramasPorSegundo: number
  audio: boolean
}

/** Lo que ffprobe cuenta de un archivo (solo lo que se pide arriba). */
interface Probe {
  streams?: { codec_type?: string; width?: number; height?: number; avg_frame_rate?: string; duration?: string; side_data_list?: { rotation?: number }[] }[]
  format?: { duration?: string }
}

export function videoInfo(path: string): VideoInfo {
  const full = existing(path)
  const out = run('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,width,height,avg_frame_rate,duration:stream_side_data=rotation:format=duration', '-of', 'json', full])
  if (out.status !== 0) fail(`No pude leer ${full}.`)
  const data = JSON.parse(out.stdout.toString()) as Probe
  const video = data.streams?.find((s) => s.codec_type === 'video') ?? fail('Ese archivo no tiene imagen.')
  const [top, bottom] = String(video.avg_frame_rate ?? '0/1').split('/').map(Number)
  const turned = Math.abs(Number(video.side_data_list?.find((d) => d.rotation !== undefined)?.rotation ?? 0)) % 180 === 90
  return {
    archivo: full,
    ancho: (turned ? video.height : video.width) ?? 0,
    alto: (turned ? video.width : video.height) ?? 0,
    segundos: round(Number(data.format?.duration ?? 0)),
    segundosDeImagen: round(Math.min(Number(video.duration) || Infinity, Number(data.format?.duration ?? 0))),
    fotogramasPorSegundo: bottom ? Math.round((top / bottom) * 100) / 100 : 0,
    audio: data.streams?.some((s) => s.codec_type === 'audio') ?? false,
  }
}

/** Los cuadros por segundo de cada archivo ya mirado: no se pregunta a ffprobe cada vez. */
const rates = new Map<string, number>()

/** Los cuadros por segundo de un video (0 si es una imagen o no se sabe). */
export function fpsOf(path: string): number {
  const full = resolve(path)
  const known = rates.get(full)
  if (known !== undefined) return known
  const fps = /\.(png|jpe?g|webp|avif|bmp|tiff?|svg)$/i.test(full) ? 0 : videoInfo(full).fotogramasPorSegundo
  rates.set(full, fps)
  return fps
}

/**
 * Lo que se pasa a FFmpeg para sacar el cuadro más cercano al segundo `at`: medio cuadro antes. FFmpeg da el primer
 * cuadro que empieza en ese segundo o después, y los segundos llegan redondeados: a 60 cuadros por segundo, 10,067 cae
 * justo después del cuadro 604 (10,0667) y salía el 605. Con un video de prueba, la mitad de los cuadros salían corridos.
 */
export function seekArgs(at: number, fps: number): string[] {
  const back = fps > 0 ? 0.5 / fps : 0
  return ['-ss', String(Math.max(0, Math.round((at - back) * 1e6) / 1e6))]
}

/** El número del cuadro (desde 0) más cercano a un segundo. */
export const frameNumber = (at: number, fps: number): number => (fps > 0 ? Math.round(at * fps) : 0)

/** «x,y,ancho,alto» en partes del cuadro (0 a 1): la zona que interesa. */
export function cropFilter(crop?: string): string[] {
  if (!crop) return []
  const [x, y, w, h] = crop.split(',').map(Number)
  if (![x, y, w, h].every(Number.isFinite) || w <= 0 || h <= 0 || x < 0 || y < 0 || x + w > 1.001 || y + h > 1.001)
    fail('El recorte es «x,y,ancho,alto» en partes del cuadro, de 0 a 1. Por ejemplo 0.16,0.11,0.68,0.47.')
  // «exact»: en yuv420p, sin él, FFmpeg lleva esquina y tamaño al par de abajo (1 px de error al medir dentro).
  return [`crop=iw*${w}:ih*${h}:iw*${x}:ih*${y}:exact=1`]
}

/** Dónde cambia de golpe la imagen. Un umbral más bajo (0.12) ve también los cambios grandes de color. */
export function cuts(path: string, crop?: string, threshold = 0.18): number[] {
  const out = ffmpeg(['-i', existing(path), '-vf', [...cropFilter(crop), `select='gt(scene,${threshold})'`, 'showinfo'].join(','), '-an', '-f', 'null', '-'])
  return [...out.stderr.toString().matchAll(/pts_time:([\d.]+)/g)].map((m) => round(Number(m[1])))
}

export interface ChangePoint {
  at: number
  fuerza: number
}

/**
 * Cuánto cambia la imagen entre un cuadro y el siguiente, a pocos cuadros por segundo y en gris.
 * Ve también los cambios suaves (fundidos, barridos, contenido que cambia sobre el mismo fondo),
 * que `cuts` no siempre marca. `fuerza` es la diferencia media de 0 a 255.
 */
export function changeSignal(path: string, crop?: string, every = 4): ChangePoint[] {
  const full = existing(path)
  const width = 48
  const height = 48
  const size = width * height
  const out = run('ffmpeg', ['-hide_banner', '-nostdin', '-i', full, '-vf', [...cropFilter(crop), `fps=${every}`, `scale=${width}:${height}`, 'format=gray'].join(','), '-f', 'rawvideo', '-'])
  if (out.status !== 0) fail(`FFmpeg no pudo medir los cambios de imagen: ${out.stderr.toString().trim().split('\n').slice(-2).join(' ')}`)
  const data = out.stdout
  const total = Math.floor(data.length / size)
  const points: ChangePoint[] = []
  let previous: Buffer | undefined
  for (let i = 0; i < total; i++) {
    const current = data.subarray(i * size, (i + 1) * size)
    if (previous) {
      let sum = 0
      for (let j = 0; j < size; j++) sum += Math.abs(current[j] - previous[j])
      points.push({ at: round(i / every), fuerza: Math.round((sum / size) * 10) / 10 })
    }
    previous = current
  }
  return points
}

/**
 * Los instantes donde más cambia la imagen, agrupando los cuadros de un mismo cambio (un fundido
 * ocupa varios) y separando los que van seguidos. `fuerza` sirve para elegir por dónde partir.
 */
export function changePeaks(points: ChangePoint[], options: { fuerzaMinima?: number; prominencia?: number; separacion?: number } = {}): ChangePoint[] {
  const min = options.fuerzaMinima ?? 2.5
  const prom = options.prominencia ?? 1.4
  const gap = options.separacion ?? 1.1
  // Una media de tres muestras: quita el ruido de un solo cuadro y mantiene los fundidos.
  const smooth = points.map((p, i) => {
    const around = [points[i - 1], p, points[i + 1]].filter((x): x is ChangePoint => x !== undefined)
    return { at: p.at, fuerza: around.reduce((sum, x) => sum + x.fuerza, 0) / around.length }
  })
  const peaks: ChangePoint[] = []
  for (let i = 1; i < smooth.length - 1; i++) {
    const point = smooth[i]
    if (point.fuerza < min) continue
    let left = Infinity
    let right = Infinity
    for (let j = i - 1; j >= 0 && smooth[i].at - smooth[j].at <= 1.5; j--) left = Math.min(left, smooth[j].fuerza)
    for (let j = i + 1; j < smooth.length && smooth[j].at - smooth[i].at <= 1.5; j++) right = Math.min(right, smooth[j].fuerza)
    if (point.fuerza - Math.max(left, right) < prom) continue
    const last = peaks.at(-1)
    if (last && point.at - last.at < gap) {
      if (point.fuerza > last.fuerza) peaks[peaks.length - 1] = point
    } else peaks.push(point)
  }
  return peaks
}

/** Los golpes de sonido: sirven para hacer coincidir las entradas con la música. */
export function hits(path: string): number[] {
  const out = ffmpeg(['-i', existing(path), '-vn', '-ac', '1', '-ar', '8000', '-f', 's16le', '-'])
  const samples = out.stdout
  const size = 160
  const energy: number[] = []
  for (let start = 0; start + size * 2 <= samples.length; start += size * 2) {
    let sum = 0
    for (let i = 0; i < size; i++) sum += (samples.readInt16LE(start + i * 2) / 32768) ** 2
    energy.push(Math.sqrt(sum / size))
  }
  const rise = energy.map((v, i) => Math.max(0, v - (energy[i - 1] ?? 0)))
  const mean = rise.reduce((a, b) => a + b, 0) / (rise.length || 1)
  const spread = Math.sqrt(rise.reduce((a, b) => a + (b - mean) ** 2, 0) / (rise.length || 1))
  const found: { at: number; force: number }[] = []
  rise.forEach((v, i) => {
    if (v < mean + spread * 2 || v < 0.01) return
    const at = (i * size) / 8000
    const last = found.at(-1)
    if (last && at - last.at < 0.18) {
      if (v > last.force) Object.assign(last, { at, force: v })
    } else found.push({ at, force: v })
  })
  return found.sort((a, b) => b.force - a.force).slice(0, 40).map((h) => round(h.at)).sort((a, b) => a - b)
}

/** Rótulo con el segundo, si este FFmpeg sabe escribir. */
const label = (text: string) =>
  `drawtext=fontfile='C\\:/Windows/Fonts/arial.ttf':text='${text}':x=4:y=4:fontsize=15:fontcolor=yellow:box=1:boxcolor=black@0.8:boxborderw=3`

/** Guarda un cuadro con su rótulo; sin él si no se puede escribir. */
function still(args: string[], filters: string[], text: string, target: string): void {
  const attempt = run('ffmpeg', ['-hide_banner', '-nostdin', '-y', ...args, '-frames:v', '1', '-vf', [...filters, label(text)].join(','), target])
  if (attempt.status !== 0 || !existsSync(target)) ffmpeg([...args, '-frames:v', '1', '-vf', filters.join(',') || 'null', target])
}

/** Un cuadro del video en un instante, sin rótulo (para leerlo con OCR o mirarlo de cerca). */
export function frameAt(path: string, at: number, target: string, filters: string[] = []): string {
  const full = existing(path)
  mkdirSync(dirname(target), { recursive: true })
  ffmpeg([...seekArgs(at, fpsOf(full)), '-i', full, '-frames:v', '1', ...(filters.length ? ['-vf', filters.join(',')] : []), target])
  return target
}

/** Junta los cuadros numerados de `folder` en una rejilla. */
export function tile(folder: string, count: number, columns: number, target: string): string {
  const rows = Math.ceil(count / columns)
  ffmpeg(['-framerate', '1', '-i', join(folder, 'c%03d.png'), '-vf', `tile=${columns}x${rows}:padding=4:color=0x444444`, '-frames:v', '1', '-q:v', '3', target])
  return target
}

/** Los segundos que se enseñan: los pedidos, o repartidos entre `from` y `to`. */
export function timesFor(total: number, how: { times?: number[]; from?: number; to?: number; every?: number; count?: number }): number[] {
  const last = Math.max(0, total - 0.05)
  if (how.times?.length) return how.times.map((t) => round(Math.max(0, Math.min(last, t))))
  const from = Math.max(0, Math.min(last, how.from ?? 0))
  const to = Math.max(from, Math.min(last, how.to ?? last))
  const count = how.every && how.every > 0 ? Math.floor((to - from) / how.every + 1e-6) + 1 : (how.count ?? 24)
  if (count > 80) fail('Son demasiados cuadros de una vez: máximo 80. Pide un tramo más corto o un paso mayor.')
  const step = how.every && how.every > 0 ? how.every : count > 1 ? (to - from) / (count - 1) : 0
  return Array.from({ length: Math.max(1, count) }, (_, i) => round(from + step * i))
}

/**
 * Los cuadros que se enseñan, por número: los pedidos (`frames`), uno de cada `stepFrames` entre `from` y `to` (1 = todos,
 * para ver una transición o un gesto cuadro a cuadro) o los de los segundos de siempre.
 */
function framesFor(info: VideoInfo, how: { times?: number[]; frames?: number[]; stepFrames?: number; from?: number; to?: number; every?: number; count?: number }): number[] {
  const fps = info.fotogramasPorSegundo || 30
  const lastFrame = Math.max(0, Math.floor((info.segundosDeImagen - 0.5 / fps) * fps))
  const clamp = (n: number) => Math.max(0, Math.min(lastFrame, Math.round(n)))
  let list: number[]
  if (how.frames?.length) list = how.frames.map(clamp)
  else if (how.stepFrames && how.stepFrames >= 1) {
    const first = clamp((how.from ?? 0) * fps)
    const end = clamp((how.to ?? info.segundosDeImagen) * fps)
    const step = Math.round(how.stepFrames)
    list = Array.from({ length: Math.floor((end - first) / step) + 1 }, (_, i) => first + i * step)
  } else list = timesFor(info.segundosDeImagen, how).map((t) => clamp(t * fps))
  if (list.length > 80) fail('Son demasiados cuadros de una vez: máximo 80. Pide un tramo más corto o un paso mayor.')
  return list
}

/** Una o varias hojas de cuadros del video, cada uno con su número de cuadro y su segundo. */
export function sheet(
  path: string,
  how: { times?: number[]; frames?: number[]; stepFrames?: number; from?: number; to?: number; every?: number; count?: number; crop?: string; width?: number; columns?: number; folder?: string } = {},
): { imagenes: string[]; segundos: number[]; cuadros: number[]; cuadrosPorSegundo: number } {
  const info = videoInfo(path)
  const fps = info.fotogramasPorSegundo || 30
  const numbers = framesFor(info, how)
  const times = numbers.map((n) => n / fps)
  const width = Math.max(80, Math.min(960, Math.round(how.width ?? 270)))
  const columns = Math.max(1, Math.min(12, Math.round(how.columns ?? 6)))
  const folder = workFolder(info.archivo, how.folder)
  const images: string[] = []
  const per = columns * 5
  for (let page = 0; page * per < times.length; page++) {
    const part = times.slice(page * per, (page + 1) * per)
    const frames = mkdtempSync(join(tmpdir(), 'primecut-cuadros-'))
    try {
      part.forEach((at, i) =>
        still([...seekArgs(at, fps), '-i', info.archivo], [...cropFilter(how.crop), `scale=${width}:-2`], `${numbers[page * per + i]} · ${at.toFixed(3)} s`, join(frames, `c${String(i + 1).padStart(3, '0')}.png`)),
      )
      const name = `cuadros-${numbers[page * per]}-${numbers[page * per + part.length - 1]}-${page + 1}.jpg`
      images.push(tile(frames, part.length, Math.min(columns, part.length), join(folder, name)))
    } finally {
      rmSync(frames, { recursive: true, force: true })
    }
  }
  return { imagenes: images, segundos: times.map(round), cuadros: numbers, cuadrosPorSegundo: fps }
}

/** El color exacto en unos puntos («x,y» de 0 a 1) de un instante. */
export function colorsAt(path: string, at: number, points: string[], crop?: string): { punto: string; color: string }[] {
  const full = existing(path)
  return points.map((point) => {
    const [x, y] = point.split(',').map(Number)
    if (![x, y].every((v) => Number.isFinite(v) && v >= 0 && v <= 1)) fail('Cada punto es «x,y» de 0 a 1.')
    // Un cuadrado pequeño promediado: un píxel suelto engaña por la compresión.
    const filters = [...cropFilter(crop), `crop=8:8:min(max(iw*${x}-4\\,0)\\,iw-8):min(max(ih*${y}-4\\,0)\\,ih-8)`, 'scale=1:1:flags=area']
    const out = ffmpeg([...seekArgs(at, fpsOf(full)), '-i', full, '-frames:v', '1', '-vf', filters.join(','), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'])
    if (out.stdout.length < 3) fail('No hay imagen en ese segundo.')
    return { punto: point, color: `#${[...out.stdout.subarray(0, 3)].map((v) => v.toString(16).padStart(2, '0')).join('')}` }
  })
}

/** Guarda el audio del video en un archivo aparte, junto al proyecto. */
export function extractAudio(video: string, target: string): { audio: string; segundos: number } {
  const info = videoInfo(video)
  if (!info.audio) fail('Ese video no tiene sonido.')
  const full = resolve(target.toLowerCase().endsWith('.m4a') ? target : `${target}.m4a`)
  if (existsSync(full)) fail(`Ya existe ${full}.`)
  mkdirSync(dirname(full), { recursive: true })
  ffmpeg(['-i', info.archivo, '-vn', '-c:a', 'aac', '-b:a', '192k', full])
  return { audio: full, segundos: info.segundos }
}
