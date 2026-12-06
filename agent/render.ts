/**
 * Ver lo montado: la aplicación abre el proyecto fuera de la pantalla, guarda como imagen los
 * segundos pedidos (tal como los pinta el visor, sin exportar el video) y se cierra. Con FFmpeg se
 * juntan en una hoja, o se ponen al lado de los mismos segundos del video de referencia.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, extname, join, resolve } from 'node:path'
import { appCommands, load, seconds, SIZES, UsageError } from './core.ts'
import { cheatFindings } from './cheat.ts'
import { framesFromPainter } from './painter.ts'
import { cropFilter, tile, timesFor, tool, videoInfo, workFolder } from './video.ts'

const fail = (message: string): never => {
  throw new UsageError(message)
}

/**
 * La aplicación que sabe trabajar sin ventana (`wanted`: el mensaje que tiene que entender):
 * una compilación antigua abriría la ventana normal.
 */
export function renderer(wanted = 'stillsJob'): [string, string[]] {
  const marker = Buffer.from(wanted, 'utf16le')
  const found = appCommands().find(([exe, args]) => {
    // La empaquetada es un solo .exe que lleva el código dentro; la compilada, un .dll aparte.
    const beside = exe.replace(/\.exe$/i, '.dll')
    const library = args[0] ?? (existsSync(beside) ? beside : exe)
    return existsSync(library) && readFileSync(library).includes(marker)
  })
  return found ?? fail('La aplicación compilada es antigua o no está: ciérrala y ábrela con run.cmd para compilarla de nuevo (o indica PRIMECUT_APP).')
}

interface Frames {
  folder: string
  files: string[]
  times: number[]
}

/** Los cuadros sueltos, en una carpeta temporal que hay que borrar. */
export function frames(project: string, how: { times?: number[]; from?: number; to?: number; count?: number }, width: number): Frames {
  const session = load(project)
  const times = timesFor(seconds(session), { ...how, count: how.count ?? 12 })
  if (times.length > 40) fail('Máximo 40 cuadros de una vez.')
  const [exe, args] = renderer()
  // Primero se prueba el pintor que sigue abierto (mucho más rápido); si no, se arranca cada vez.
  const painted = framesFromPainter(exe, args, session.file, { times, width })
  if (painted) return painted
  const folder = mkdtempSync(join(tmpdir(), 'primecut-ver-'))
  const order = join(folder, 'pedido.json')
  writeFileSync(order, JSON.stringify({ project: session.file, times, width, out: folder }))
  const run = spawnSync(exe, [...args, '--cuadros', order], { timeout: 270_000, stdio: 'ignore' })
  const report = join(folder, 'resultado.json')
  const result = existsSync(report) ? JSON.parse(readFileSync(report, 'utf8')) : null
  if (run.error || !result?.ok) {
    rmSync(folder, { recursive: true, force: true })
    const stuck = (run.error as NodeJS.ErrnoException | undefined)?.code === 'ETIMEDOUT'
    const why = stuck ? `la aplicación no respondió (${exe}). Mira primecut_diagnostico y que PRIMECUT_APP apunte a una aplicación que abra con doble clic` : run.error?.message
    fail(`No se pudieron sacar los cuadros: ${result?.error || why || 'la aplicación se cerró sin avisar'}`)
  }
  const files = times.map((_, i) => join(folder, `cuadro-${String(i + 1).padStart(3, '0')}.png`))
  const missing = files.find((f) => !existsSync(f))
  if (missing) fail(`Falta ${basename(missing)}.`)
  return { folder, files, times }
}

const label = (text: string) =>
  `drawtext=fontfile='C\\:/Windows/Fonts/arial.ttf':text='${text}':x=4:y=4:fontsize=15:fontcolor=yellow:box=1:boxcolor=black@0.8:boxborderw=3`

function ffmpeg(args: string[]): boolean {
  return spawnSync(tool('ffmpeg'), ['-hide_banner', '-nostdin', '-y', ...args], { stdio: 'ignore' }).status === 0
}

/** Hoja con los cuadros del proyecto en los segundos pedidos. */
export function projectSheet(project: string, how: { times?: number[]; from?: number; to?: number; count?: number; width?: number; columns?: number; folder?: string } = {}) {
  const width = Math.max(120, Math.min(960, Math.round(how.width ?? 300)))
  const made = frames(project, how, width)
  try {
    const numbered = mkdtempSync(join(made.folder, 'h-'))
    made.files.forEach((file, i) => {
      const target = join(numbered, `c${String(i + 1).padStart(3, '0')}.png`)
      if (!ffmpeg(['-i', file, '-vf', label(`${made.times[i].toFixed(2)} s`), target])) ffmpeg(['-i', file, target])
    })
    const folder = how.folder ? resolve(how.folder) : join(dirname(resolve(project)), 'revision')
    mkdirSync(folder, { recursive: true })
    const target = join(folder, `proyecto-${made.times[0].toFixed(2)}-${made.times.at(-1)!.toFixed(2)}.jpg`)
    // Como en la hoja del video: hasta 12 por fila, 6 si no se dice.
    const columns = Math.min(Math.max(1, Math.min(12, Math.round(how.columns ?? 6))), made.files.length)
    tile(numbered, made.files.length, columns, target)
    return { imagenes: [target], segundos: made.times }
  } finally {
    rmSync(made.folder, { recursive: true, force: true })
  }
}

/** El original a la izquierda y el proyecto a la derecha, en los mismos segundos. */
export function compare(project: string, video: string, how: { times?: number[]; from?: number; to?: number; count?: number; crop?: string; width?: number } = {}) {
  const session = load(project)
  const posiblesRecortes = cheatFindings(project, video, session)
  const info = videoInfo(video)
  const [w, h] = SIZES[session.format] ?? [1080, 1920]
  const width = Math.max(120, Math.min(480, Math.round(how.width ?? 240)))
  const height = Math.round((width * h) / w / 2) * 2
  // Solo hasta donde llegan los dos.
  const most = Math.min(seconds(session), info.segundosDeImagen)
  const wanted = timesFor(most, { ...how, count: how.count ?? 9 })
  const made = frames(project, { times: wanted }, width * 2)
  try {
    const numbered = mkdtempSync(join(made.folder, 'p-'))
    const fit = `scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2:color=0x444444,setsar=1`
    made.files.forEach((file, i) => {
      const at = made.times[i]
      const target = join(numbered, `c${String(i + 1).padStart(3, '0')}.png`)
      const graph = (words: boolean) =>
        `[0:v]${[...cropFilter(how.crop), fit, ...(words ? [label(`${at.toFixed(2)} s original`)] : [])].join(',')}[a];` +
        `[1:v]${[fit, ...(words ? [label('tuyo')] : [])].join(',')}[b];[a]pad=iw+2:ih:0:0:color=red[c];[c][b]hstack`
      const input = ['-ss', String(at), '-i', info.archivo, '-i', file, '-frames:v', '1', '-filter_complex']
      if (!ffmpeg([...input, graph(true), target]) && !ffmpeg([...input, graph(false), target])) fail(`No pude comparar el segundo ${at}.`)
    })
    // Con el nombre del proyecto: dos montajes del mismo video no se pisan la hoja.
    const own = basename(session.file, extname(session.file)).replace(/[^\w.-]+/g, '_')
    const target = join(workFolder(info.archivo), `comparacion-${own}-${made.times[0].toFixed(2)}-${made.times.at(-1)!.toFixed(2)}.jpg`)
    tile(numbered, made.files.length, Math.min(3, made.files.length), target)
    return {
      imagenes: [target],
      segundos: made.times,
      ...(posiblesRecortes.length ? { posiblesRecortes, aviso: 'Hay fotos que parecen recortes del propio video de referencia: no son editables. Reconstruye esos elementos con capas del catálogo.' } : {}),
      nota: 'En cada pareja, el original está a la izquierda y tu proyecto a la derecha.',
    }
  } finally {
    rmSync(made.folder, { recursive: true, force: true })
  }
}
