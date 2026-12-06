/**
 * Comparar la composición con el video de referencia, medida a medida: lo grande que en tu proyecto
 * falta, sale a otro tamaño o en otro sitio, y el color de los bordes (el fondo). Los textos se
 * comparan aparte (textos.ts).
 */
import { spawnSync } from 'node:child_process'
import { statSync } from 'node:fs'
import { UsageError } from './core.ts'
import { measure, type Found } from './measure.ts'
import { fpsOf, seekArgs, tool } from './video.ts'

export type Rgb = [number, number, number]

export interface Vista {
  elementos: Found[]
  /** Las doce casillas del borde del cuadro (rejilla de 4×4), de izquierda a derecha. */
  borde: Rgb[]
}

export interface Momento {
  escena: number
  en: number
  video: Vista
  tuyo: Vista
}

export type TipoDeFalla = 'falta' | 'tamano' | 'sitio' | 'fondo'

export interface FallaDeForma {
  tipo: TipoDeFalla
  escena: number
  en: number[]
  video?: Found
  tuyo?: Found
  colores?: { video: string; tuyo: string }
  /** Cuánto pesa: la fracción del cuadro a la que afecta. */
  peso: number
}

/** Lo que se compara: ni migas ni lo que ocupa casi todo el cuadro (eso es el fondo). */
const SMALL = 0.012
const HUGE = 0.55
const MOST_PER_MOMENT = 4

const areaOf = (e: Found) => e.ancho * e.alto

/** La caja en partes del cuadro: `ancho` viene en fracción del alto. */
function box(e: Found, aspect: number) {
  const width = e.ancho / aspect
  return { left: e.x - width / 2, right: e.x + width / 2, top: e.y - e.alto / 2, bottom: e.y + e.alto / 2 }
}

function overlap(a: Found, b: Found, aspect: number): number {
  const [p, q] = [box(a, aspect), box(b, aspect)]
  const shared = Math.max(0, Math.min(p.right, q.right) - Math.max(p.left, q.left)) * Math.max(0, Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top))
  const total = (p.right - p.left) * (p.bottom - p.top) + (q.right - q.left) * (q.bottom - q.top) - shared
  return total > 0 ? shared / total : 0
}

const rgbOf = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb
const hexOf = (c: Rgb) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`
const colorDistance = (a: Rgb, b: Rgb) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

function significant(view: Vista): Found[] {
  return view.elementos
    .filter((e) => e.tipo !== 'linea' && e.dentroDe === undefined && areaOf(e) >= SMALL && areaOf(e) <= HUGE)
    .sort((a, b) => areaOf(b) - areaOf(a))
    .slice(0, MOST_PER_MOMENT)
}

type Single = { tipo: TipoDeFalla; video: Found; tuyo?: Found }

/** Lo que le pasa en tu cuadro a un elemento del video; nada si está donde y como toca. */
function judge(wanted: Found, mine: Found[], aspect: number): Single | undefined {
  if (mine.some((e) => overlap(wanted, e, aspect) >= 0.45)) return undefined
  const ratio = (e: Found) => Math.abs(Math.log(areaOf(e) / areaOf(wanted)))
  const closest = (list: Found[]) => [...list].sort((a, b) => ratio(a) - ratio(b))[0]
  const near = closest(mine.filter((e) => e.tipo !== 'linea' && Math.hypot(e.x - wanted.x, e.y - wanted.y) < 0.15))
  if (near) {
    const scale = Math.sqrt(areaOf(near) / areaOf(wanted))
    if (scale < 0.7 || scale > 1.4) return { tipo: 'tamano', video: wanted, tuyo: near }
    return { tipo: 'sitio', video: wanted, tuyo: near }
  }
  const moved = closest(mine.filter((e) => ratio(e) < 0.45 && colorDistance(rgbOf(e.colorDominante), rgbOf(wanted.colorDominante)) < 60))
  return moved ? { tipo: 'sitio', video: wanted, tuyo: moved } : { tipo: 'falta', video: wanted }
}

function background(moment: Momento): { video: string; tuyo: string } | undefined {
  const distances = moment.video.borde.map((cell, i) => colorDistance(cell, moment.tuyo.borde[i] ?? cell)).sort((a, b) => a - b)
  if (!distances.length || distances[Math.floor(distances.length / 2)] <= 40) return undefined
  const mean = (cells: Rgb[]) => [0, 1, 2].map((c) => cells.reduce((sum, cell) => sum + cell[c], 0) / cells.length) as Rgb
  return { video: hexOf(mean(moment.video.borde)), tuyo: hexOf(mean(moment.tuyo.borde)) }
}

/**
 * Las diferencias de composición, juntando las que se repiten en varios momentos de una escena: una
 * que solo sale una vez suele ser una animación a medias. `aspect` es ancho entre alto del cuadro.
 */
export function compareLayout(moments: Momento[], aspect: number): FallaDeForma[] {
  const found: FallaDeForma[] = []
  for (const moment of moments) {
    const colors = background(moment)
    if (colors) {
      const same = found.find((f) => f.tipo === 'fondo' && f.escena === moment.escena)
      if (same) same.en.push(moment.en)
      else found.push({ tipo: 'fondo', escena: moment.escena, en: [moment.en], colores: colors, peso: 1 })
    }
    for (const wanted of significant(moment.video)) {
      const issue = judge(wanted, moment.tuyo.elementos, aspect)
      if (!issue) continue
      const same = found.find((f) => f.escena === moment.escena && f.tipo === issue.tipo && f.video && !f.en.includes(moment.en) && overlap(f.video, wanted, aspect) > 0.3)
      if (same) same.en.push(moment.en)
      else found.push({ ...issue, escena: moment.escena, en: [moment.en], peso: areaOf(wanted) })
    }
  }
  return found.sort((a, b) => b.en.length - a.en.length || b.peso - a.peso)
}

/** Las casillas del borde de un cuadro (de un video en un segundo, o de una imagen). */
function border(source: string, at?: number): Rgb[] {
  const out = spawnSync(tool('ffmpeg'), ['-hide_banner', '-nostdin', ...(at === undefined ? [] : seekArgs(at, fpsOf(source))), '-i', source, '-frames:v', '1', '-vf', 'scale=4:4:flags=area', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'])
  if (out.status !== 0 || out.stdout.length < 48) throw new UsageError(`No pude mirar el fondo de ${source}.`)
  return Array.from({ length: 16 }, (_, i) => i)
    .filter((i) => i < 4 || i >= 12 || i % 4 === 0 || i % 4 === 3)
    .map((i) => [out.stdout[i * 3], out.stdout[i * 3 + 1], out.stdout[i * 3 + 2]])
}

/** Lo medido del video en esta sesión: la segunda revisión no lo repite. */
const known = new Map<string, Vista>()

export function viewOfVideo(reference: string, at: number): Vista {
  const stamp = statSync(reference)
  const key = `${reference}|${stamp.size}|${stamp.mtimeMs}|${at}`
  const view = known.get(key) ?? { elementos: measure(reference, { en: at, maximo: 12, sinHoja: true }).elementos, borde: border(reference, at) }
  known.set(key, view)
  return view
}

export function viewOfImage(image: string): Vista {
  return { elementos: measure(image, { maximo: 12, sinHoja: true }).elementos, borde: border(image) }
}
