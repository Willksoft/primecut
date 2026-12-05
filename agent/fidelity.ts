/**
 * Cuánto se parece el proyecto a un video de referencia, con números: SSIM (estructura, de 0 a 1) y
 * PSNR (decibelios) entre cada cuadro que pinta la aplicación y el mismo segundo del original.
 * Sirve para saber qué segundos corregir primero; no sustituye a mirarlos con primecut_comparar.
 */
import { spawnSync } from 'node:child_process'
import { rmSync } from 'node:fs'
import { load, seconds, SIZES, UsageError } from './core.ts'
import { cheatFindings } from './cheat.ts'
import { frames } from './render.ts'
import { cropFilter, timesFor, tool, videoInfo } from './video.ts'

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

export function fidelity(project: string, video: string, how: { times?: number[]; from?: number; to?: number; count?: number; crop?: string } = {}) {
  const session = load(project)
  const posiblesRecortes = cheatFindings(project, video, session)
  const info = videoInfo(video)
  const [w, h] = SIZES[session.format] ?? [1080, 1920]
  const width = 360
  const height = Math.round((width * h) / w / 2) * 2
  const most = Math.min(seconds(session), info.segundosDeImagen)
  const wanted = timesFor(most, { ...how, count: how.count ?? 12 })
  const made = frames(project, { times: wanted }, width)
  try {
    const fit = `scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2:color=black,setsar=1`
    const rows = made.files.map((file, i) => {
      const at = made.times[i]
      const reference = file.replace(/\.png$/, '-ref.png')
      const mine = file.replace(/\.png$/, '-mio.png')
      const take = (args: string[]) => spawnSync(tool('ffmpeg'), ['-hide_banner', '-nostdin', '-y', ...args], { stdio: 'ignore' })
      take(['-ss', String(at), '-i', info.archivo, '-frames:v', '1', '-vf', [...cropFilter(how.crop), fit].join(','), reference])
      take(['-i', file, '-frames:v', '1', '-vf', fit, mine])
      return { segundo: round(at, 2), ...similarity(reference, mine) }
    })
    const mean = (pick: (r: (typeof rows)[number]) => number) => round(rows.reduce((sum, r) => sum + pick(r), 0) / (rows.length || 1))
    const average = mean((r) => r.ssim)
    const worst = [...rows].sort((a, b) => a.ssim - b.ssim).slice(0, 3)
    return {
      ssimMedio: average,
      psnrMedio: mean((r) => r.psnr),
      veredicto: verdict(average),
      peoresSegundos: worst.map((r) => r.segundo),
      porSegundo: rows.map((r) => ({ segundo: r.segundo, ssim: round(r.ssim), psnr: round(r.psnr, 1) })),
      ...(posiblesRecortes.length ? { posiblesRecortes, aviso: 'Hay fotos que parecen recortes del propio video de referencia: no son editables. Reconstruye esos elementos con capas del catálogo.' } : {}),
      nota: 'Compara con tamaño reducido. Si el original lleva fotos o videos que tú no tienes, esos segundos bajan aunque el montaje esté bien: míralos con primecut_comparar antes de «corregirlos».',
    }
  } finally {
    rmSync(made.folder, { recursive: true, force: true })
  }
}
