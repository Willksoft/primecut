/**
 * Anti-trampa: una foto del proyecto no puede ser un recorte del propio video de referencia. La
 * imagen se busca en los cuadros del video, alrededor del sitio y del tiempo en que está puesta,
 * con margen de posición y de tamaño. Así se detecta el atajo de pegar un recorte en vez de
 * reconstruir el elemento editable.
 */
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { fullPose } from '../ui/src/model/channels.ts'
import { PIEZA_PROPIA } from '../ui/src/model/ownpiece.ts'
import { geometry } from '../ui/src/model/compose.ts'
import { length, sourceAt } from '../ui/src/model/timeline.ts'
import type { Item } from '../ui/src/model/connected.ts'
import * as core from './core.ts'
import { kindOf } from './layers-common.ts'
import { tool, videoInfo } from './video.ts'
import type { Finding } from './review.ts'

const round = (v: number) => Math.round(v * 1000) / 1000

/** Lado mayor de los cuadros que se comparan y de la plantilla de cada foto. */
const FRAME = 360
const SIDE = 40
/** ¿Es un recorte? Muy parecido de forma (correlación), o algo menos pero casi los mismos píxeles (0-255). */
const isCrop = (alike: number, far: number) => (alike >= 0.9 && far <= 18) || (alike >= 0.78 && far <= 11)

interface Frames {
  width: number
  height: number
  fps: number
  data: Buffer
  count: number
}

/** La foto reducida: sus píxeles opacos y dónde caen (0 a 1 dentro de ella). */
interface Template {
  at: [number, number][]
  values: Float64Array
  mean: [number, number, number]
  spread: number
  cell: [number, number]
}

function readFrames(video: string, width: number, height: number, seconds: number): Frames | undefined {
  const k = Math.min(1, FRAME / Math.max(width, height))
  const w = Math.max(2, Math.round((width * k) / 2) * 2)
  const h = Math.max(2, Math.round((height * k) / 2) * 2)
  // Como mucho unos 300 cuadros en memoria.
  const fps = Math.min(5, 300 / Math.max(1, seconds))
  const out = spawnSync(tool('ffmpeg'), ['-hide_banner', '-nostdin', '-v', 'error', '-i', video, '-vf', `fps=${fps},scale=${w}:${h}`, '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-'], { maxBuffer: 400 * 1024 * 1024 })
  if (out.status !== 0) return undefined
  return { width: w, height: h, fps, data: out.stdout, count: Math.floor(out.stdout.length / (w * h * 3)) }
}

function template(image: string, width: number, height: number): Template | undefined {
  const k = SIDE / Math.max(width, height)
  const w = Math.max(8, Math.round(width * k))
  const h = Math.max(8, Math.round(height * k))
  const out = spawnSync(tool('ffmpeg'), ['-hide_banner', '-nostdin', '-v', 'error', '-i', image, '-frames:v', '1', '-vf', `scale=${w}:${h}:flags=area`, '-pix_fmt', 'rgba', '-f', 'rawvideo', '-'], { maxBuffer: 4 * 1024 * 1024 })
  if (out.status !== 0 || out.stdout.length < w * h * 4) return undefined
  const at: [number, number][] = []
  const colors: number[] = []
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      if (out.stdout[i + 3] < 220) continue
      at.push([(x + 0.5) / w, (y + 0.5) / h])
      colors.push(out.stdout[i], out.stdout[i + 1], out.stdout[i + 2])
    }
  if (at.length < 40) return undefined
  const mean: [number, number, number] = [0, 0, 0]
  colors.forEach((v, i) => (mean[i % 3] += v / at.length))
  const values = Float64Array.from(colors)
  const spread = Math.sqrt(colors.reduce((sum, v, i) => sum + (v - mean[i % 3]) ** 2, 0) / colors.length)
  return { at, values, mean, spread, cell: [1 / w, 1 / h] }
}

/** Cuánto se parece la foto a la zona `box` (en píxeles) de un cuadro: correlación y diferencia media. */
function match(frames: Frames, index: number, t: Template, box: { x: number; y: number; w: number; h: number }, sampled: Float64Array): { alike: number; far: number } {
  const { width, height, data } = frames
  const base = index * width * height * 3
  const dx = box.w * t.cell[0] * 0.25
  const dy = box.h * t.cell[1] * 0.25
  const mean = [0, 0, 0]
  for (let n = 0; n < t.at.length; n++) {
    const cx = box.x + t.at[n][0] * box.w
    const cy = box.y + t.at[n][1] * box.h
    let r = 0
    let g = 0
    let b = 0
    // Cuatro muestras por celda, para que un texto fino no baile según dónde caiga el punto.
    for (let s = 0; s < 4; s++) {
      const x = Math.max(0, Math.min(width - 1, Math.floor(cx + (s % 2 ? dx : -dx))))
      const y = Math.max(0, Math.min(height - 1, Math.floor(cy + (s > 1 ? dy : -dy))))
      const i = base + (y * width + x) * 3
      r += data[i]
      g += data[i + 1]
      b += data[i + 2]
    }
    sampled[n * 3] = r / 4
    sampled[n * 3 + 1] = g / 4
    sampled[n * 3 + 2] = b / 4
    mean[0] += r / 4
    mean[1] += g / 4
    mean[2] += b / 4
  }
  for (let c = 0; c < 3; c++) mean[c] /= t.at.length
  let cross = 0
  let mine = 0
  let theirs = 0
  let far = 0
  for (let i = 0; i < t.values.length; i++) {
    const a = t.values[i] - t.mean[i % 3]
    const z = sampled[i] - mean[i % 3]
    cross += a * z
    mine += a * a
    theirs += z * z
    far += Math.abs(t.values[i] - sampled[i])
  }
  return { alike: mine > 0 && theirs > 0 ? cross / Math.sqrt(mine * theirs) : 0, far: far / t.values.length }
}

/** El mejor parecido de una foto del proyecto con el video, cerca de donde y cuando está puesta. */
function search(frames: Frames, item: Item, t: Template, image: { width: number; height: number }, canvas: { width: number; height: number }): { alike: number; far: number; at: number } {
  const duration = length(item)
  const sampled = new Float64Array(t.values.length)
  let best = { alike: 0, far: 255, at: 0 }
  const first = Math.max(0, Math.floor((item.at - 0.6) * frames.fps))
  const last = Math.min(frames.count - 1, Math.ceil((item.at + duration + 0.6) * frames.fps))
  const score = (m: { alike: number; far: number }) => m.alike - m.far / 400
  const places: { index: number; box: { x: number; y: number; w: number; h: number }; value: number }[] = []
  const tryAt = (index: number, box: { x: number; y: number; w: number; h: number }) => {
    const found = match(frames, index, t, box, sampled)
    if (score(found) > score(best)) best = { ...found, at: index / frames.fps }
    return score(found)
  }
  for (let index = first; index <= last; index++) {
    // La pose de la capa en ese momento (fuera de su tramo, la del extremo).
    const local = Math.max(0, Math.min(duration - 0.001, index / frames.fps - item.at))
    const pose = fullPose(item, sourceAt(item, local))
    if (Math.abs(pose.rotate) > 1) continue
    const placed = geometry(image, canvas, { ...item.look, x: pose.x, y: pose.y, zoom: pose.zoom, rotate: pose.rotate })
    const w = placed.width * frames.width
    const h = placed.height * frames.height
    if (w < 10 || h < 10 || w > frames.width * 2.5 || h > frames.height * 2.5) continue
    const box = { x: placed.x * frames.width - w / 2, y: placed.y * frames.height - h / 2, w, h }
    places.push({ index, box, value: tryAt(index, box) })
  }
  // Alrededor de los mejores momentos se prueba a mover y a cambiar de tamaño.
  const moves = [-0.03, -0.018, -0.009, 0, 0.009, 0.018, 0.03]
  for (const { index, box } of places.sort((a, b) => b.value - a.value).slice(0, 5))
    for (const grow of [0.94, 0.97, 1, 1.03, 1.06])
      for (const mx of moves)
        for (const my of moves) {
          const w = box.w * grow
          const h = box.h * grow
          tryAt(index, { x: box.x + (box.w - w) / 2 + mx * frames.width, y: box.y + (box.h - h) / 2 + my * frames.height, w, h })
        }
  return best
}

/** Los recortes del video de referencia que se colaron como fotos del proyecto, como errores. */
export function cheatFindings(file: string, referencia: string, session?: core.Session): Finding[] {
  const found: Finding[] = []
  if (!existsSync(referencia)) return found
  const info = videoInfo(referencia)
  if (!info.ancho || !info.alto) return found
  const s = session ?? core.load(file)
  const [width, height] = core.SIZES[s.format] ?? [1920, 1080]
  const checks: { item: Item; image: string; index: number; label: string }[] = []
  core.ordered(s).forEach((item: Item, index) => {
    if (item.hidden) return
    if (kindOf(s, item) === 'foto' && item.mediaId && existsSync(item.mediaId)) checks.push({ item, image: item.mediaId, index, label: 'La imagen de esta capa' })
    // También las fotos que enseña un guion de una pieza propia: no pueden ser recortes del original.
    const graphic = item.title?.graphic
    if (graphic?.kind === PIEZA_PROPIA) {
      ;(graphic.images ?? []).forEach((image, n) => {
        if (image && existsSync(image)) checks.push({ item: { ...item, mediaId: image, look: { x: 0, y: 0, zoom: 1 } }, image, index, label: `La foto ${n + 1} del guion de esta capa` })
      })
    }
  })
  if (!checks.length) return found
  const frames = readFrames(referencia, info.ancho, info.alto, info.segundos || 1)
  if (!frames || !frames.count) return found
  for (const { item, image, index, label } of checks) {
    const size = videoInfo(image)
    if (!size.ancho || !size.alto) continue
    const t = template(image, size.ancho, size.alto)
    // Una foto casi lisa se parece a muchas zonas sin ser un recorte.
    if (!t || t.spread < 6) continue
    const best = search(frames, item, t, { width: size.ancho, height: size.alto }, { width, height })
    if (isCrop(best.alike, best.far))
      found.push({
        nivel: 'error',
        capa: index + 1,
        que: `${label} es un recorte del propio video de referencia (parecido ${round(best.alike)} en el segundo ${round(best.at)}).`,
        arreglo: 'No uses recortes ni fotogramas del video: reconstruye el elemento con textos, formas, piezas, materiales o fotos del catálogo para que se pueda editar.',
      })
  }
  return found
}
