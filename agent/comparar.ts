/**
 * El original y el proyecto en los mismos cuadros: lado a lado con lo que cambia entre los dos (primecut_comparar) o
 * solo los números (primecut_fidelidad). Cada pareja es el cuadro del original más cercano y el proyecto pintado en el
 * instante exacto en que lo pinta la exportación (n / fps): así lo que se ve aquí es lo que saldrá. Antes se pedían los
 * segundos redondeados y FFmpeg daba el cuadro siguiente del original la mitad de las veces.
 */
import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdtempSync, rmSync } from 'node:fs'
import { basename, extname, join } from 'node:path'
import { load, seconds, SIZES, UsageError, type Session } from './core.ts'
import { cheatFindings } from './cheat.ts'
import { frames } from './render.ts'
import { cropFilter, seekArgs, tile, timesFor, tool, videoInfo, workFolder } from './video.ts'

const fail = (message: string): never => {
  throw new UsageError(message)
}
const round = (v: number, digits = 3) => Math.round(v * 10 ** digits) / 10 ** digits

/** Saca de lo que escribe FFmpeg el número que sigue a `key:`. */
export function readMetric(output: string, key: 'All' | 'average'): number | undefined {
  const found = new RegExp(`${key}:(inf|[0-9.]+)`).exec(output)
  if (!found) return undefined
  return found[1] === 'inf' ? 100 : Number(found[1])
}

/** SSIM y PSNR de dos imágenes del mismo tamaño. */
export function similarity(a: string, b: string): { ssim: number; psnr: number } {
  const run = (filter: string) => spawnSync(tool('ffmpeg'), ['-hide_banner', '-nostdin', '-i', a, '-i', b, '-lavfi', filter, '-f', 'null', '-'], { encoding: 'utf8' })
  const ssim = run('[0:v][1:v]ssim')
  if (ssim.error) throw new UsageError('No encuentro ffmpeg. Instala FFmpeg o define la variable FFMPEG.')
  const psnr = run('[0:v][1:v]psnr')
  return { ssim: readMetric(`${ssim.stderr}`, 'All') ?? 0, psnr: readMetric(`${psnr.stderr}`, 'average') ?? 0 }
}

export function verdict(ssim: number): string {
  if (ssim >= 0.92) return 'muy fiel'
  if (ssim >= 0.8) return 'parecida: faltan detalles'
  if (ssim >= 0.6) return 'se parece en lo grande, pero hay diferencias claras'
  return 'distinta'
}

/** Una zona «x,y,ancho,alto» (0 a 1) del cuadro del proyecto, para mirar de cerca la misma parte en los dos. */
export interface Zone {
  x: number
  y: number
  w: number
  h: number
}

export function zoneOf(text: string | undefined): Zone {
  if (!text) return { x: 0, y: 0, w: 1, h: 1 }
  const [x, y, w, h] = text.split(',').map(Number)
  if (![x, y, w, h].every(Number.isFinite) || w <= 0 || h <= 0 || x < 0 || y < 0 || x + w > 1.001 || y + h > 1.001)
    fail('La zona es «x,y,ancho,alto» en partes del cuadro, de 0 a 1. Por ejemplo 0.25,0.3,0.5,0.4.')
  return { x, y, w, h }
}

const zoneFilter = (z: Zone) => (z.w >= 0.999 && z.h >= 0.999 ? [] : [`crop=iw*${z.w}:ih*${z.h}:iw*${z.x}:ih*${z.y}`])

export interface Moments {
  /** Cuándo pinta el proyecto cada cuadro (n / fps del proyecto, sin redondear). */
  times: number[]
  /** Los cuadros del proyecto. */
  own: number[]
  fps: number
  refFps: number
}

/**
 * Los instantes que se comparan: los cuadros pedidos del original («cuadros») o los segundos, llevados al cuadro del
 * proyecto más cercano. Sin decir nada, más cuantos más segundos tiene (de 12 a 40).
 */
export function momentsFor(session: Session, refFps: number, most: number, how: { times?: number[]; frames?: number[]; from?: number; to?: number; every?: number; count?: number }, fallbackCount: number): Moments {
  const fps = Number(session.rest?.fps) || refFps || 30
  const last = Math.max(0, most - 0.5 / fps)
  const wanted = how.frames?.length ? how.frames.map((n) => n / (refFps || fps)) : timesFor(most, { ...how, count: how.count ?? fallbackCount })
  const own = [...new Set(wanted.map((t) => Math.round(Math.max(0, Math.min(last, t)) * fps)))].sort((a, b) => a - b)
  if (own.length > 40) fail('Máximo 40 cuadros de una vez: pide un tramo más corto o menos cuadros.')
  return { times: own.map((n) => n / fps), own, fps, refFps }
}

/** Cuántas parejas mirar sin que lo digan: dos por segundo, entre `least` y 40. */
export const countFor = (most: number, least: number) => Math.max(least, Math.min(40, Math.ceil(most * 2)))

interface PairMetrics {
  ssim: number
  dif: number
}

/** SSIM y diferencia media (0 a 255) entre el cuadro del original y el tuyo, ya puestos al mismo tamaño y en gris. */
function pairMetrics(input: string[], reference: string, mine: string): PairMetrics {
  const graph = `[0:v]${reference},format=gray,split[a1][a2];[1:v]${mine},format=gray,split[b1][b2];[a1][b1]ssim[out];[a2][b2]blend=all_mode=difference,signalstats,metadata=mode=print:key=lavfi.signalstats.YAVG,nullsink`
  const out = spawnSync(tool('ffmpeg'), ['-hide_banner', '-nostdin', ...input, '-filter_complex', graph, '-map', '[out]', '-frames:v', '1', '-f', 'null', '-'], { encoding: 'utf8' })
  if (out.error) fail('No encuentro ffmpeg. Instala FFmpeg o define la variable FFMPEG.')
  const log = `${out.stderr}`
  const dif = /YAVG=([\d.]+)/.exec(log)
  return { ssim: round(readMetric(log, 'All') ?? 0), dif: dif ? round(Number(dif[1]), 1) : 255 }
}

const label = (text: string, color = 'yellow') =>
  `drawtext=fontfile='C\\:/Windows/Fonts/arial.ttf':text='${text}':x=4:y=4:fontsize=15:fontcolor=${color}:box=1:boxcolor=black@0.8:boxborderw=3`

function ffmpeg(args: string[]): boolean {
  return spawnSync(tool('ffmpeg'), ['-hide_banner', '-nostdin', '-y', ...args], { stdio: 'ignore' }).status === 0
}

export interface Pair {
  /** Cuadro del original (contando desde 0). */
  cuadro: number
  segundo: number
  ssim: number
  /** Diferencia media de 0 a 255: menos de 3 es casi igual; más de 15, otra cosa. */
  dif: number
}

interface Compared {
  pairs: Pair[]
  folder: string
  cells: string[]
}

/**
 * Cada pareja: mide y, si `draw`, compone su fila (original | tuyo | diferencia ×4) en `folder`. `crop` recorta solo el
 * original (una pantalla grabada); `zone`, la misma parte de los dos.
 */
function comparePairs(project: string, video: string, how: { moments: Moments; width: number; height: number; crop?: string; zone: Zone; draw: boolean; difference: boolean; renderWidth: number }): Compared {
  const info = videoInfo(video)
  const made = frames(project, { times: how.moments.times }, how.renderWidth)
  const cells: string[] = []
  try {
    const fit = `scale=${how.width}:${how.height}:force_original_aspect_ratio=decrease,pad=${how.width}:${how.height}:(ow-iw)/2:(oh-ih)/2:color=0x444444,setsar=1`
    const refChain = [...cropFilter(how.crop), ...zoneFilter(how.zone), fit].join(',')
    const mineChain = [...zoneFilter(how.zone), fit].join(',')
    const pairs = made.files.map((file, i): Pair => {
      const at = how.moments.times[i]
      const refFps = how.moments.refFps || how.moments.fps
      const input = [...seekArgs(at, refFps), '-i', info.archivo, '-i', file]
      const pair = { cuadro: Math.round(at * refFps), segundo: round(at), ...pairMetrics(input, refChain, mineChain) }
      if (how.draw) {
        const target = join(made.folder, `p${String(i + 1).padStart(3, '0')}.png`)
        const top = `cuadro ${pair.cuadro} · ${at.toFixed(3)} s · original`
        const side = `tuyo · dif ${pair.dif} · SSIM ${pair.ssim.toFixed(3)}`
        const graph = (words: boolean) => {
          const say = (text: string, color?: string) => (words ? [label(text, color)] : [])
          const ref = `[0:v]${[refChain, 'split[r1][r2]'].join(',')}`
          const mine = `[1:v]${[mineChain, 'split[m1][m2]'].join(',')}`
          const left = `[r1]${[...say(top), 'format=rgb24', 'pad=iw+2:ih:0:0:color=red'].join(',')}[ra]`
          if (!how.difference) return `${ref};${mine};${left};[m1]${[...say(side), 'format=rgb24'].join(',')}[ma];[r2]nullsink;[m2]nullsink;[ra][ma]hstack`
          const right = `[m1]${[...say(side), 'format=rgb24', 'pad=iw+2:ih:0:0:color=0x444444'].join(',')}[ma]`
          const diff = `[r2]format=gray[rg];[m2]format=gray[mg];[rg][mg]blend=all_mode=difference,lut=y='min(255,val*4)',format=rgb24${words ? `,${label('diferencia x4 (blanco = distinto)', 'cyan')}` : ''}[da]`
          return `${ref};${mine};${left};${right};${diff};[ra][ma][da]hstack=inputs=3`
        }
        if (!ffmpeg([...input, '-frames:v', '1', '-filter_complex', graph(true), target]) && !ffmpeg([...input, '-frames:v', '1', '-filter_complex', graph(false), target]))
          fail(`No pude comparar el cuadro ${pair.cuadro}.`)
        cells.push(target)
      }
      return pair
    })
    return { pairs, folder: made.folder, cells }
  } catch (error) {
    rmSync(made.folder, { recursive: true, force: true })
    throw error
  }
}

const summary = (pairs: Pair[]) => {
  const mean = (pick: (p: Pair) => number) => round(pairs.reduce((sum, p) => sum + pick(p), 0) / (pairs.length || 1))
  const worst = [...pairs].sort((a, b) => b.dif - a.dif).slice(0, 3)
  return { ssimMedio: mean((p) => p.ssim), difMedia: round(mean((p) => p.dif), 1), peoresCuadros: worst.map((p) => p.cuadro) }
}

const CHEAT = 'Hay fotos que parecen recortes del propio video de referencia: no son editables. Reconstruye esos elementos con capas del catálogo.'

/** El original, tu proyecto y la diferencia en los mismos cuadros, con sus números. */
export function compare(
  project: string,
  video: string,
  how: { times?: number[]; frames?: number[]; from?: number; to?: number; every?: number; count?: number; crop?: string; zone?: string; width?: number; difference?: boolean } = {},
) {
  const session = load(project)
  const posiblesRecortes = cheatFindings(project, video, session)
  const info = videoInfo(video)
  const [w, h] = SIZES[session.format] ?? [1080, 1920]
  const zone = zoneOf(how.zone)
  const aspect = (w * zone.w) / (h * zone.h)
  const difference = how.difference !== false
  const width = Math.max(120, Math.min(640, Math.round(how.width ?? (aspect >= 1 ? 320 : 200))))
  const height = Math.max(2, Math.round(width / aspect / 2) * 2)
  // Solo hasta donde llegan los dos.
  const most = Math.min(seconds(session), info.segundosDeImagen)
  const moments = momentsFor(session, info.fotogramasPorSegundo, most, how, 9)
  // Con zona se pinta más grande, para que lo ampliado tenga detalle.
  const renderWidth = Math.min(2160, Math.max(width * 2, Math.round((width * 1.5) / zone.w)))
  const done = comparePairs(project, video, { moments, width, height, crop: how.crop, zone, draw: true, difference, renderWidth })
  try {
    // Seis parejas por hoja: en vertical caben dos por fila; en horizontal, una.
    const perRow = aspect >= 1 ? 1 : 2
    const perPage = 6
    const own = basename(session.file, extname(session.file)).replace(/[^\w.-]+/g, '_')
    const images: string[] = []
    for (let page = 0; page * perPage < done.cells.length; page++) {
      const part = done.cells.slice(page * perPage, (page + 1) * perPage)
      const folder = mkdtempSync(join(done.folder, 'h-'))
      part.forEach((cell, i) => copyFileSync(cell, join(folder, `c${String(i + 1).padStart(3, '0')}.png`)))
      const first = done.pairs[page * perPage].cuadro
      const last = done.pairs[Math.min(done.pairs.length, (page + 1) * perPage) - 1].cuadro
      images.push(tile(folder, part.length, Math.min(perRow, part.length), join(workFolder(info.archivo), `comparacion-${own}-c${first}-c${last}.jpg`)))
    }
    return {
      imagenes: images,
      pares: done.pairs,
      ...summary(done.pairs),
      ...(posiblesRecortes.length ? { posiblesRecortes, aviso: CHEAT } : {}),
      nota:
        `En cada fila: el cuadro del original, tu proyecto pintado en el instante en que lo pinta la exportación (${moments.fps} cuadros por segundo)` +
        `${difference ? ' y la diferencia ×4 (blanco = distinto; un contorno doble es algo corrido)' : ''}. «dif» va de 0 a 255: menos de 3 es casi igual. ` +
        'Con «zona» se amplía la misma parte de los dos; con «cuadros», se piden cuadros exactos del original (mira primecut_cadencia).',
    }
  } finally {
    rmSync(done.folder, { recursive: true, force: true })
  }
}

/** Cuánto se parece, con números: SSIM y diferencia media en cada cuadro, sin hoja. */
export function fidelity(project: string, video: string, how: { times?: number[]; frames?: number[]; from?: number; to?: number; every?: number; count?: number; crop?: string; zone?: string } = {}) {
  const session = load(project)
  const posiblesRecortes = cheatFindings(project, video, session)
  const info = videoInfo(video)
  const [w, h] = SIZES[session.format] ?? [1080, 1920]
  const zone = zoneOf(how.zone)
  const aspect = (w * zone.w) / (h * zone.h)
  const width = aspect >= 1 ? 480 : 270
  const height = Math.max(2, Math.round(width / aspect / 2) * 2)
  const most = Math.min(seconds(session), info.segundosDeImagen)
  // Dos cuadros por segundo de lo pedido (un tramo o todo), y nunca menos de 12.
  const span = Math.max(0, Math.min(most, how.to ?? most) - Math.max(0, how.from ?? 0))
  const moments = momentsFor(session, info.fotogramasPorSegundo, most, how, countFor(span || most, 12))
  const done = comparePairs(project, video, { moments, width, height, crop: how.crop, zone, draw: false, difference: false, renderWidth: Math.min(2160, Math.round(width / zone.w)) })
  rmSync(done.folder, { recursive: true, force: true })
  const { ssimMedio, difMedia, peoresCuadros } = summary(done.pairs)
  return {
    ssimMedio,
    difMedia,
    veredicto: verdict(ssimMedio),
    peoresCuadros,
    // En el mismo orden que peoresCuadros (el peor primero).
    peoresSegundos: peoresCuadros.map((n) => done.pairs.find((p) => p.cuadro === n)!.segundo),
    porCuadro: done.pairs,
    ...(posiblesRecortes.length ? { posiblesRecortes, aviso: CHEAT } : {}),
    nota: 'Si el original lleva fotos o videos que tú no tienes, esos cuadros bajan aunque el montaje esté bien: míralos con primecut_comparar antes de «corregirlos».',
  }
}
