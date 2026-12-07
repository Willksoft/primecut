/**
 * Seguir un elemento de un video cuadro a cuadro, sin dependencias: se queda con la plantilla del
 * recuadro que se le da y la busca en los cuadros siguientes a varias escalas (para lo que crece o
 * se acerca). Devuelve claves listas para una capa, simplificadas donde la interpolación ya explica
 * el movimiento, y dice desde qué segundo lo perdió.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { simplify } from '../ui/src/model/keyframes.ts'
import { UsageError } from './core.ts'
import { seekArgs, tool, videoInfo } from './video.ts'

const fail = (message: string): never => {
  throw new UsageError(message)
}
const round = (v: number, digits = 4) => Math.round(v * 10 ** digits) / 10 ** digits

export interface FollowKey {
  en: number
  x: number
  y: number
  escala: number
  opacidad: number
}

export interface FollowResult {
  archivo: string
  desde: number
  hasta: number
  cuadros: number
  seguidoHasta: number
  perdidoEn?: number
  claves: FollowKey[]
  nota: string
}

/** La plantilla: una rejilla pequeña de muestras y el hueco que ocupa en el video (en sus píxeles). */
interface Template {
  scale: number
  width: number
  height: number
  columns: number
  rows: number
  values: Float64Array
  mean: number
  variance: number
}

/** La plantilla del primer cuadro: como mucho 28 muestras por lado. */
function templateOf(frame: Uint8Array, width: number, height: number, box: { x: number; y: number; w: number; h: number }): Template {
  const left = Math.max(0, Math.min(width - 1, Math.round(box.x - box.w / 2)))
  const top = Math.max(0, Math.min(height - 1, Math.round(box.y - box.h / 2)))
  const right = Math.max(left + 1, Math.min(width, Math.round(box.x + box.w / 2)))
  const bottom = Math.max(top + 1, Math.min(height, Math.round(box.y + box.h / 2)))
  const [wide, tall] = [right - left, bottom - top]
  if (wide < 2 || tall < 2) fail('El recuadro es demasiado pequeño: dale al menos unos píxeles.')
  const k = Math.min(1, 28 / Math.max(wide, tall))
  const [columns, rows] = [Math.max(3, Math.round(wide * k)), Math.max(3, Math.round(tall * k))]
  const values = new Float64Array(columns * rows)
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < columns; x++) values[y * columns + x] = frame[(top + Math.floor(((y + 0.5) * tall) / rows)) * width + left + Math.floor(((x + 0.5) * wide) / columns)]
  let mean = 0
  for (const value of values) mean += value
  mean /= values.length
  let variance = 0
  for (const value of values) variance += (value - mean) ** 2
  return { scale: 1, width: wide, height: tall, columns, rows, values, mean, variance: variance / values.length }
}

/** La misma plantilla ocupando más o menos: la del objeto cuando crece o se aleja. */
const scaled = (base: Template, scale: number): Template => ({ ...base, scale, width: base.width * scale, height: base.height * scale })

/** Puntuación de -1 a 1 de lo bien que encaja la plantilla con su centro en ese sitio. */
function scoreAt(frame: Uint8Array, frameWidth: number, frameHeight: number, tpl: Template, centerX: number, centerY: number): number {
  const left = centerX - tpl.width / 2
  const top = centerY - tpl.height / 2
  if (left < -0.5 || top < -0.5 || left + tpl.width > frameWidth + 0.5 || top + tpl.height > frameHeight + 0.5) return -1
  let sum = 0
  let sum2 = 0
  let cross = 0
  const n = tpl.values.length
  for (let y = 0; y < tpl.rows; y++) {
    const line = Math.max(0, Math.min(frameHeight - 1, Math.floor(top + ((y + 0.5) * tpl.height) / tpl.rows))) * frameWidth
    for (let x = 0; x < tpl.columns; x++) {
      const pixel = frame[line + Math.max(0, Math.min(frameWidth - 1, Math.floor(left + ((x + 0.5) * tpl.width) / tpl.columns)))]
      sum += pixel
      sum2 += pixel * pixel
      cross += pixel * tpl.values[y * tpl.columns + x]
    }
  }
  const own = sum2 - (sum * sum) / n
  const ownVariance = tpl.variance * n
  if (own <= 1e-6 || ownVariance <= 1e-6) return 0
  const numerator = cross - tpl.mean * sum
  return Math.max(-1, Math.min(1, numerator / Math.sqrt(own * ownVariance)))
}

/**
 * Sigue el recuadro desde `desde` hasta `hasta`. `recuadro` usa las unidades de una capa: x e y son
 * el centro (0 a 1 del ancho y del alto) y ancho y alto van en fracción del ALTO del video.
 */
export function follow(
  video: string,
  how: { desde?: number; hasta?: number; recuadro?: { x?: number; y?: number; ancho?: number; alto?: number }; errorMaximo?: number; escalas?: number[]; busqueda?: number } = {},
): FollowResult {
  const full = resolve(video)
  if (!existsSync(full) || !statSync(full).isFile()) fail(`No existe el archivo ${full}.`)
  const info = videoInfo(full)
  if (info.segundos <= 0) fail('Ese archivo no es un video con imagen.')
  const from = Math.max(0, Math.min(info.segundos - 0.02, how.desde ?? 0))
  const to = Math.max(from + 0.02, Math.min(info.segundos, how.hasta ?? info.segundos))
  const box = how.recuadro ?? {}
  if (![box.x, box.y, box.ancho, box.alto].every((v) => typeof v === 'number' && Number.isFinite(v))) fail('Dame «recuadro»: {x, y, ancho, alto} como en una capa.')
  const analysisWidth = 240
  const analysisHeight = Math.max(2, Math.round((analysisWidth * info.alto) / info.ancho / 2) * 2)
  const fps = Math.max(1, Math.min(30, Math.round(info.fotogramasPorSegundo || 30)))
  const seconds = to - from
  const out = spawnSync(
    tool('ffmpeg'),
    ['-hide_banner', '-nostdin', ...seekArgs(from, info.fotogramasPorSegundo), '-t', String(seconds), '-i', full, '-vf', `scale=${analysisWidth}:${analysisHeight},fps=${fps}`, '-pix_fmt', 'gray', '-f', 'rawvideo', '-'],
    { maxBuffer: 1024 * 1024 * 1024 },
  )
  if (out.status !== 0) fail(`No pude leer los cuadros de ${full}: ${out.stderr.toString().trim().split('\n').slice(-2).join(' ')}`)
  const frameSize = analysisWidth * analysisHeight
  const frames = Math.floor(out.stdout.length / frameSize)
  if (frames < 2) fail('No hay cuadros suficientes en ese tramo del video.')
  const initialX = (box.x as number) * analysisWidth
  const initialY = (box.y as number) * analysisHeight
  const initialW = Math.max(3, (box.ancho as number) * analysisHeight)
  const initialH = Math.max(3, (box.alto as number) * analysisHeight)
  const base = templateOf(out.stdout.subarray(0, frameSize), analysisWidth, analysisHeight, { x: initialX, y: initialY, w: initialW, h: initialH })
  if (base.variance < 4) fail('El recuadro es de un color liso: hazlo un poco más grande, que entre el borde del elemento.')
  // Sin «escalas», se prueba alrededor del tamaño del cuadro anterior: así crece o encoge sin límite.
  const fixed = (how.escalas ?? []).filter((s) => s > 0.1 && s < 4)
  const steps = [0.92, 0.96, 0.98, 1, 1.02, 1.04, 1.08]
  const search = Math.max(4, Math.round((how.busqueda ?? 0.18) * analysisWidth))
  const threshold = 0.5
  let centerX = initialX
  let centerY = initialY
  let size = 1
  const keys: FollowKey[] = [{ en: round(from, 3), x: round(centerX / analysisWidth), y: round(centerY / analysisHeight), escala: 1, opacidad: 1 }]
  let seguidoHasta = from
  let perdidoEn: number | undefined
  for (let frame = 1; frame < frames; frame++) {
    const at = from + frame / fps
    const data = out.stdout.subarray(frame * frameSize, (frame + 1) * frameSize)
    const sizes = fixed.length ? [...new Set([...fixed, size])] : steps.map((k) => Math.max(0.1, Math.min(8, size * k)))
    // El tamaño de antes va primero: solo se cambia si otro encaja claramente mejor.
    const templates = sizes.sort((a, b) => Math.abs(a - size) - Math.abs(b - size)).map((scale) => scaled(base, scale))
    let best = { score: -Infinity, x: centerX, y: centerY, scale: size }
    const offer = (tpl: Template, x: number, y: number) => {
      const score = scoreAt(data, analysisWidth, analysisHeight, tpl, x, y)
      // Alejarse del sitio anterior cuesta un poco: evita saltos a algo parecido.
      const value = score - (Math.hypot(x - centerX, y - centerY) / analysisWidth) * 0.08 - Math.abs(Math.log(tpl.scale / size)) * 0.03
      if (value > best.score) best = { score: value, x, y, scale: tpl.scale }
    }
    for (const tpl of templates) for (let dy = -search; dy <= search; dy += 3) for (let dx = -search; dx <= search; dx += 3) offer(tpl, centerX + dx, centerY + dy)
    // Afina alrededor del mejor sitio, a medio píxel.
    const near = { ...best }
    for (const tpl of templates) for (let dy = -2; dy <= 2; dy += 0.5) for (let dx = -2; dx <= 2; dx += 0.5) offer(tpl, near.x + dx, near.y + dy)
    if (!Number.isFinite(best.score) || best.score < threshold) {
      perdidoEn = round(at, 2)
      break
    }
    centerX = best.x
    centerY = best.y
    size = best.scale
    seguidoHasta = at
    keys.push({ en: round(at, 3), x: round(centerX / analysisWidth), y: round(centerY / analysisHeight), escala: round(size, 3), opacidad: 1 })
  }
  // Fuera lo que la interpolación lineal ya explica (con el error que se permita).
  const simplified = simplify(
    keys.map((k) => ({ at: k.en, x: k.x, y: k.y, zoom: k.escala, rotate: 0, opacity: k.opacidad })),
    Math.max(0.0005, how.errorMaximo ?? 0.005),
  )
  const claves = simplified.map((k) => ({ en: round(k.at, 3), x: round(k.x), y: round(k.y), escala: round(k.zoom, 3), opacidad: round(k.opacity, 3) }))
  return {
    archivo: full,
    desde: round(from, 2),
    hasta: round(to, 2),
    cuadros: keys.length,
    seguidoHasta: round(seguidoHasta, 2),
    ...(perdidoEn !== undefined ? { perdidoEn } : {}),
    claves,
    nota: 'Pega «claves» en la capa (empieza en el primer cuadro del tramo) y pon el mismo «en» que «desde». x e y son el centro; «escala» es respecto al recuadro del principio.',
  }
}
