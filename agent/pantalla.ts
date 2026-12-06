/**
 * Videos que graban una pantalla (un portátil o un móvil filmados, una ventana): el cuadro casi no
 * cambia y todo pasa dentro de una zona. Aquí se encuentra esa zona y sus cortes, que el cuadro
 * entero no ve: en un reel grabado con el móvil salían 2 cortes en 32 s y dentro de la pantalla, 14.
 */
import { spawnSync } from 'node:child_process'
import { statSync } from 'node:fs'
import { resolve } from 'node:path'
import { cuts, tool } from './video.ts'

export interface ZonaQueCambia {
  /** Esquina de arriba a la izquierda, ancho y alto, en partes del cuadro (0 a 1). */
  x: number
  y: number
  ancho: number
  alto: number
  /** Cuánto cambia de media cada cuadro dentro y fuera de la zona (0 a 255). */
  dentro: number
  fuera: number
}

export interface PantallaGrabada {
  zona: ZonaQueCambia
  /** La zona como «x,y,ancho,alto», para el «recorte» de las demás órdenes. */
  recorte: string
  /** Dónde corta lo de dentro (el primer cuadro de cada escena). */
  cortes: number[]
}

/** La rejilla en que se mira el video: basta para encontrar una pantalla y es rápida. */
const LADO = 64
const r3 = (v: number) => Math.round(v * 1000) / 1000

/** El tramo seguido más largo con bastante actividad; se perdona un hueco de una celda. */
export function longestRun(fractions: number[], least = 0.2): [number, number] {
  let best: [number, number] = [0, -1]
  let start = -1
  let last = -1
  for (let i = 0; i <= fractions.length; i++) {
    const on = i < fractions.length && fractions[i] >= least
    if (on) {
      if (start < 0) start = i
      last = i
    } else if (start >= 0 && i - last > 1) {
      if (last - start > best[1] - best[0]) best = [start, last]
      start = -1
    }
  }
  if (start >= 0 && last - start > best[1] - best[0]) best = [start, last]
  return best
}

/**
 * Dónde cambia la imagen a lo largo del video, si el resto del cuadro se queda casi quieto. `activity`
 * es, por celda de una rejilla `lado`×`lado`, la diferencia media entre cuadros seguidos.
 */
export function zoneOfActivity(activity: ArrayLike<number>, lado = LADO): ZonaQueCambia | undefined {
  const size = lado * lado
  const sorted = Array.from(activity).sort((a, b) => a - b)
  const top = sorted[Math.floor(size * 0.98)] ?? 0
  // Casi nada cambia: no hay zona que buscar.
  if (top < 3) return undefined
  const limit = top * 0.4
  const rows = Array.from({ length: lado }, (_, y) => {
    let n = 0
    for (let x = 0; x < lado; x++) if (activity[y * lado + x] >= limit) n++
    return n / lado
  })
  const [y0, y1] = longestRun(rows)
  if (y1 < y0) return undefined
  const cols = Array.from({ length: lado }, (_, x) => {
    let n = 0
    for (let y = y0; y <= y1; y++) if (activity[y * lado + x] >= limit) n++
    return n / (y1 - y0 + 1)
  })
  const [x0, x1] = longestRun(cols)
  if (x1 < x0) return undefined
  let [inside, inN, outside, outN] = [0, 0, 0, 0]
  for (let y = 0; y < lado; y++)
    for (let x = 0; x < lado; x++) {
      const v = activity[y * lado + x]
      if (y >= y0 && y <= y1 && x >= x0 && x <= x1) [inside, inN] = [inside + v, inN + 1]
      else [outside, outN] = [outside + v, outN + 1]
    }
  const zona: ZonaQueCambia = { x: r3(x0 / lado), y: r3(y0 / lado), ancho: r3((x1 - x0 + 1) / lado), alto: r3((y1 - y0 + 1) / lado), dentro: r3(inside / Math.max(1, inN)), fuera: r3(outside / Math.max(1, outN)) }
  // Una zona que ocupa casi todo es el video entero; una diminuta, algo que se mueve; con el resto
  // cambiando también, no es una pantalla dentro de un decorado quieto.
  const area = zona.ancho * zona.alto
  if (area < 0.05 || area > 0.75 || zona.fuera > zona.dentro * 0.3) return undefined
  return zona
}

/** Lo que cambia cada celda de una rejilla pequeña, de media, entre cuadros seguidos (`every` por segundo). */
export function activityOf(path: string, every = 4, lado = LADO): Float64Array | undefined {
  const out = spawnSync(tool('ffmpeg'), ['-hide_banner', '-nostdin', '-i', resolve(path), '-an', '-vf', `fps=${every},scale=${lado}:${lado},format=gray`, '-f', 'rawvideo', '-'], { maxBuffer: 256 * 1024 * 1024 })
  const size = lado * lado
  const total = Math.floor((out.stdout?.length ?? 0) / size)
  if (out.status !== 0 || total < 3) return undefined
  const activity = new Float64Array(size)
  for (let i = 1; i < total; i++) {
    const before = out.stdout.subarray((i - 1) * size, i * size)
    const now = out.stdout.subarray(i * size, (i + 1) * size)
    for (let j = 0; j < size; j++) activity[j] += Math.abs(now[j] - before[j])
  }
  for (let j = 0; j < size; j++) activity[j] /= total - 1
  return activity
}

/** Los cortes seguidos (un fundido o un barrido ocupan varios cuadros) cuentan como uno: el primero. */
export function collapseCuts(times: number[], gap = 0.2): number[] {
  const out: number[] = []
  let previous = -Infinity
  for (const t of [...times].sort((a, b) => a - b)) {
    if (t - previous > gap) out.push(t)
    previous = t
  }
  return out
}

/** La zona como «x,y,ancho,alto» que entienden los recortes. */
export const zoneCrop = (z: ZonaQueCambia): string => {
  const x = Math.max(0, Math.min(0.98, z.x))
  const y = Math.max(0, Math.min(0.98, z.y))
  return [x, y, Math.min(z.ancho, 1 - x), Math.min(z.alto, 1 - y)].map(r3).join(',')
}

const memory = new Map<string, PantallaGrabada | null>()

/**
 * Si el video graba una pantalla: su zona y los cortes de dentro. Solo lo es si dentro corta
 * claramente más que en el cuadro entero; si no, no se dice nada.
 */
export function filmedScreen(path: string): PantallaGrabada | undefined {
  const full = resolve(path)
  const key = `${full}|${statSync(full).mtimeMs}`
  const known = memory.get(key)
  if (known !== undefined) return known ?? undefined
  let found: PantallaGrabada | undefined
  const activity = activityOf(full)
  const zona = activity && zoneOfActivity(activity)
  if (zona) {
    const recorte = zoneCrop(zona)
    const inside = collapseCuts(cuts(full, recorte, 0.1)).filter((t) => t > 0.1)
    const whole = collapseCuts(cuts(full, undefined, 0.18)).filter((t) => t > 0.1)
    if (inside.length >= Math.max(2, whole.length + 2)) found = { zona, recorte, cortes: inside }
  }
  memory.set(key, found ?? null)
  return found
}

/** Lo que se le cuenta a quien recrea un video que graba una pantalla. */
export const NOTA_PANTALLA =
  'Es una pantalla grabada: fuera de la zona el cuadro casi no cambia (el decorado: pared, rótulo, teclado, marco) y todo pasa dentro. Monta el decorado una vez para todo el video y el contenido de cada escena DENTRO de la zona, por los cortes de dentro. Para mirarla de cerca usa su «recorte» en primecut_cuadros_video y primecut_comparar.'
