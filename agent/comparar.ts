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
import { desfase } from './desfase.ts'
import { frames, halfway } from './render.ts'
import { inkPair, inkSummary, type InkComparison } from './tinta.ts'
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

// «exact»: sin él, en un video yuv420p (el original) FFmpeg lleva la esquina y el tamaño del recorte al par de abajo y
// en tu cuadro (PNG) no: las dos zonas quedaban corridas hasta 1 px y «mover» lo daba como si fuera tuyo.
export const zoneFilter = (z: Zone) => (z.w >= 0.999 && z.h >= 0.999 ? [] : [`crop=iw*${z.w}:ih*${z.h}:iw*${z.x}:ih*${z.y}:exact=1`])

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

/**
 * SSIM y diferencia media (0 a 255) entre el cuadro del original y el tuyo, ya puestos al mismo tamaño y en gris.
 * Solo el primer cuadro de cada uno: sin `trim`, el filtro seguía con los cuadros siguientes del original (contra tu
 * imagen repetida) y los promediaba; en el último cuadro antes de un corte, el SSIM bajaba a la mitad.
 */
export function pairMetrics(input: string[], reference: string, mine: string): PairMetrics {
  const graph = `[0:v]trim=end_frame=1,${reference},format=gray,split[a1][a2];[1:v]trim=end_frame=1,${mine},format=gray,split[b1][b2];[a1][b1]ssim[out];[a2][b2]blend=all_mode=difference,signalstats,metadata=mode=print:key=lavfi.signalstats.YAVG,nullsink`
  const out = spawnSync(tool('ffmpeg'), ['-hide_banner', '-nostdin', ...input, '-filter_complex', graph, '-map', '[out]', '-frames:v', '1', '-f', 'null', '-'], { encoding: 'utf8' })
  if (out.error) fail('No encuentro ffmpeg. Instala FFmpeg o define la variable FFMPEG.')
  const log = `${out.stderr}`
  const dif = /YAVG=([\d.]+)/.exec(log)
  return { ssim: round(readMetric(log, 'All') ?? 0), dif: dif ? round(Number(dif[1]), 1) : 255 }
}

/** Lado mayor (px) de las dos imágenes grises en las que se busca cuánto está corrido lo tuyo. */
const LADO = 384
/** Por debajo de este parecido de bordes no es el mismo dibujo en los dos: no se da «mover». */
const PICO_MINIMO = 0.3

/**
 * Cuánto mover lo tuyo para que caiga en el original dentro de la zona (`size`: la zona en píxeles del cuadro), en
 * partes de la zona (x, y), con su parecido. Sin estirar: una zona estrecha estirada a un cuadrado emborronaba las
 * letras y la medida salía con ruido.
 */
export function shiftPair(input: string[], reference: string, mine: string, size: [number, number]) {
  const scale = Math.min(1, LADO / Math.max(...size))
  const [w, h] = size.map((v) => Math.max(16, Math.round(v * scale)))
  const sized = `scale=${w}:${h}:flags=area,format=gray`
  const graph = `[0:v]trim=end_frame=1,${reference},${sized}[a];[1:v]trim=end_frame=1,${mine},${sized}[b];[a][b]vstack`
  const out = spawnSync(tool('ffmpeg'), ['-hide_banner', '-nostdin', '-v', 'error', ...input, '-filter_complex', graph, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], { maxBuffer: 8 << 20 })
  if (out.status !== 0 || out.stdout.length < 2 * w * h) return undefined
  const found = desfase(out.stdout.subarray(0, w * h), out.stdout.subarray(w * h, 2 * w * h), w, h)
  return found && found.pico >= PICO_MINIMO ? { x: found.dx / w, y: found.dy / h, pico: found.pico } : undefined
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
  /**
   * Con zona: lo que hay que sumar a la x y la y de la capa que está ahí para que caiga en el original (unidades de
   * capa, de 0 a 1 del ancho y del alto), lo mismo en píxeles del cuadro, y el pico de la correlación (0 a 1).
   */
  mover?: { x: number; y: number; px: number; py: number; pico: number }
  /** Con «tinta»: el texto de la zona medido en los dos y lo que cambiar en el tuyo (o qué imagen no lo tiene). */
  tinta?: InkComparison | { sinTinta: string }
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
function comparePairs(project: string, video: string, how: { moments: Moments; width: number; height: number; crop?: string; zone: Zone; draw: boolean; difference: boolean; renderWidth: number; size: [number, number]; ink?: boolean }): Compared {
  const info = videoInfo(video)
  const made = frames(project, { times: how.moments.times }, how.renderWidth)
  const cells: string[] = []
  try {
    const fit = `scale=${how.width}:${how.height}:force_original_aspect_ratio=decrease,pad=${how.width}:${how.height}:(ow-iw)/2:(oh-ih)/2:color=0x444444,setsar=1`
    const refChain = [...cropFilter(how.crop), ...zoneFilter(how.zone), fit].join(',')
    const mineChain = [...zoneFilter(how.zone), fit].join(',')
    // Cuánto mover solo tiene sentido en una zona con una cosa: en todo el cuadro cada capa va por su lado.
    const zoned = zoneFilter(how.zone).length > 0
    const pairs = made.files.map((file, i): Pair => {
      const at = how.moments.times[i]
      const refFps = how.moments.refFps || how.moments.fps
      const input = [...seekArgs(at, refFps), '-i', info.archivo, '-i', file]
      const pair: Pair = { cuadro: Math.round(at * refFps), segundo: round(at), ...pairMetrics(input, refChain, mineChain) }
      const [w, h] = how.size
      const shift = zoned ? shiftPair(input, [...cropFilter(how.crop), ...zoneFilter(how.zone)].join(','), zoneFilter(how.zone).join(','), [w * how.zone.w, h * how.zone.h]) : undefined
      if (shift) {
        const x = shift.x * how.zone.w
        const y = shift.y * how.zone.h
        pair.mover = { x: round(x, 4), y: round(y, 4), px: round(x * w, 1), py: round(y * h, 1), pico: round(shift.pico, 2) }
      }
      if (how.ink) {
        const ink = inkPair(input, cropFilter(how.crop).join(','), how.size, how.zone)
        if (ink) pair.tinta = ink
      }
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

const INK_CUT = 'En todos los cuadros el texto toca el borde de la zona: amplíala para que quepa entero en los dos, con fondo alrededor y sin otra cosa dentro.'

/** Cómo usar los números de «tinta» (`unit`: los px de letra por cada 1 de «letra» en este formato). */
const inkNote = (unit: number) =>
  '«tinta»: el texto de la zona medido en los dos (área, centro y reparto, en px del cuadro); arriba, la mediana de los cuadros. ' +
  'Multiplica la «letra» de tu texto por «letra» y suma «mover» a su x e y a la vez; vuelve a comparar (la segunda vuelta afina). ' +
  '«grosor»: el peso que lo deja más cerca de 1 (un paso de 100 lo cambia cerca de un 19 %; la aplicación pinta algo más de tinta que un video comprimido, y 0,9 suele ser el mismo peso). Después, «anchoPx» (lo que el original es más ancho): ' +
  `suma a «espaciado» anchoPx ÷ √(letras² − 1) ÷ (letra × ${unit}) emes. Si el texto no es el mismo en los dos, no vale.`

/** El original, tu proyecto y la diferencia en los mismos cuadros, con sus números. */
export function compare(
  project: string,
  video: string,
  how: { times?: number[]; frames?: number[]; from?: number; to?: number; every?: number; count?: number; crop?: string; zone?: string; width?: number; difference?: boolean; ink?: boolean } = {},
) {
  if (how.ink && !how.zone) fail('«tinta» mide el texto de una «zona»: ciñe una a ese texto, con fondo liso alrededor y sin nada más dentro.')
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
  // Con zona se pinta más grande, para que lo ampliado tenga detalle; la tinta se mide en los píxeles del cuadro entero.
  const renderWidth = Math.min(2160, Math.max(width * 2, Math.round((width * 1.5) / zone.w), how.ink ? w : 0))
  const done = comparePairs(project, video, { moments, width, height, crop: how.crop, zone, draw: true, difference, renderWidth, size: [w, h], ink: how.ink })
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
    const inks = done.pairs.map((p) => p.tinta).filter((t): t is InkComparison => t !== undefined && 'letra' in t)
    const medias = halfway(session, moments.times)
    return {
      imagenes: images,
      pares: done.pairs,
      ...summary(done.pairs),
      ...(medias ? { aMedias: medias } : {}),
      ...(how.ink ? { tinta: inkSummary(inks) ?? (inks.length ? INK_CUT : 'No hay texto en la zona de los dos en ningún cuadro: ciñe la zona al texto, con fondo alrededor.') } : {}),
      ...(posiblesRecortes.length ? { posiblesRecortes, aviso: CHEAT } : {}),
      nota:
        `En cada fila: el cuadro del original, tu proyecto pintado en el instante en que lo pinta la exportación (${moments.fps} cuadros por segundo)` +
        `${difference ? ' y la diferencia ×4 (blanco = distinto; un contorno doble es algo corrido)' : ''}. «dif» va de 0 a 255: menos de 3 es casi igual. ` +
        'Con «zona» se amplía la misma parte de los dos; con «cuadros», se piden cuadros exactos del original (mira primecut_cadencia).' +
        `${done.pairs.some((p) => p.mover) ? ' «mover»: lo que hay que sumar a la x y la y de la capa de esa zona (pico de 0 a 1: menos de 0,2 es dudoso; con varias cosas en la zona, manda la más marcada).' : ''}` +
        `${inks.length ? ` ${inkNote(Math.round(Math.min(h, 1.2 * w)))}` : ''}`,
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
  const done = comparePairs(project, video, { moments, width, height, crop: how.crop, zone, draw: false, difference: false, renderWidth: Math.min(2160, Math.round(width / zone.w)), size: [w, h] })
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
