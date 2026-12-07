/**
 * Ver lo montado: la aplicación abre el proyecto fuera de la pantalla, guarda como imagen los
 * segundos pedidos (tal como los pinta el visor, sin exportar el video) y se cierra. Con FFmpeg se
 * juntan en una hoja. Ponerlos al lado del video de referencia es cosa de comparar.ts.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { animationTime, motionOf } from '../ui/src/model/anim.ts'
import { length } from '../ui/src/model/timeline.ts'
import { appCommands, load, ordered, seconds, UsageError, type Session } from './core.ts'
import { framesFromPainter } from './painter.ts'
import { tile, timesFor, tool } from './video.ts'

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

/**
 * Por qué se cayó la aplicación, en palabras, a partir de lo que escribió. Lo más común: a la carpeta compilada le
 * faltan bibliotecas (la limpieza de archivos temporales de Windows borra las que traen fechas antiguas).
 */
export function crashReason(stderr: string, app: string): string | undefined {
  const missing = /Could not load file or assembly '([^',]+)/.exec(stderr)?.[1]
  if (missing) return `a la aplicación le falta ${missing}.dll (${dirname(app)}). Vuelve a compilarla en esa carpeta (dotnet build ... -o); si está en la carpeta temporal, la limpieza de Windows le borra archivos: mejor una carpeta fija`
  const dotnet = /You must install or update \.NET[^\n]*\n[\s\S]*?Framework: '([^']+)', version '([^']+)'/.exec(stderr)
  if (dotnet) return `falta ${dotnet[1]} ${dotnet[2]}: la variable DOTNET_ROOT apunta a otro .NET. Lánzala con el dotnet.exe de Program Files o quita esa variable`
  const crash = /Unhandled exception\.\s*([^\r\n]+)/.exec(stderr)?.[1]
  return crash ? `la aplicación falló: ${crash.slice(0, 300)}` : undefined
}

/**
 * Los cuadros sueltos, en una carpeta temporal que hay que borrar. Los instantes pedidos se pintan tal cual (sin
 * redondear): quien compara con la exportación pide n / fps exacto.
 */
export function frames(project: string, how: { times?: number[]; from?: number; to?: number; count?: number }, width: number): Frames {
  const session = load(project)
  const total = seconds(session)
  const times = how.times?.length ? how.times.map((t) => Math.max(0, Math.min(Math.max(0, total - 0.05), t))) : timesFor(total, { ...how, count: how.count ?? 12 })
  if (times.length > 40) fail('Máximo 40 cuadros de una vez.')
  const [exe, args] = renderer()
  // Primero se prueba el pintor que sigue abierto (mucho más rápido); si no, se arranca cada vez.
  const painted = framesFromPainter(exe, args, session.file, { times, width })
  if (painted) return painted
  const folder = mkdtempSync(join(tmpdir(), 'primecut-ver-'))
  const order = join(folder, 'pedido.json')
  writeFileSync(order, JSON.stringify({ project: session.file, times, width, out: folder }))
  // Lo que la aplicación escriba al caerse se guarda: sin eso, el error era «se cerró sin avisar» y no había pista.
  const run = spawnSync(exe, [...args, '--cuadros', order], { timeout: 270_000, stdio: ['ignore', 'ignore', 'pipe'], encoding: 'utf8', maxBuffer: 4 << 20 })
  const report = join(folder, 'resultado.json')
  const result = existsSync(report) ? JSON.parse(readFileSync(report, 'utf8')) : null
  if (run.error || !result?.ok) {
    rmSync(folder, { recursive: true, force: true })
    const stuck = (run.error as NodeJS.ErrnoException | undefined)?.code === 'ETIMEDOUT'
    const why = stuck ? `la aplicación no respondió (${exe}). Mira primecut_diagnostico y que PRIMECUT_APP apunte a una aplicación que abra con doble clic` : (run.error?.message ?? crashReason(`${run.stderr ?? ''}`, args[0] ?? exe))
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

const two = (n: number) => Number(n.toFixed(2))
const short = (text: string) => (text.length > 28 ? `${text.slice(0, 27)}…` : text)

/**
 * Los textos que en esos instantes aún entran o ya salen: se dibujan a medias a propósito. Sin decirlo, una IA los
 * tomó por cortados y les quitó la entrada (prueba «Widgets» de DeepSeek), aunque el original sí la tenía.
 */
export function halfway(s: Session, times: number[]): string | undefined {
  const found: string[] = []
  ordered(s).forEach((item, i) => {
    const title = item.title
    if (!title?.text || title.shape || title.graphic) return
    const span = animationTime(title, length(item))
    const end = item.at + length(item)
    const entered = item.at + (title.animTune?.in?.delay ?? 0) + span
    const entering = motionOf(title.animIn) ? times.filter((t) => t >= item.at && t < entered - 0.001) : []
    const leaving = motionOf(title.animOut) ? times.filter((t) => t > end - span + 0.001 && t < end) : []
    const who = `capa ${i + 1} «${short(title.text.replace(/\s+/g, ' '))}»`
    if (entering.length) found.push(`${who} aún entra en ${entering.map(two).join(', ')} s (acaba en ${two(entered)})`)
    if (leaving.length) found.push(`${who} ya sale en ${leaving.map(two).join(', ')} s (desde ${two(end - span)})`)
  })
  if (!found.length) return undefined
  const more = found.length > 6 ? `; y ${found.length - 6} más` : ''
  return `A medias a propósito, no cortado: ${found.slice(0, 6).join('; ')}${more}. Si en el original ya se ve entero en ese instante, acorta su «tiempoAnim» o adelanta la capa; no le quites la entrada.`
}

/** Hoja con los cuadros del proyecto en los segundos pedidos. */
export function projectSheet(project: string, how: { times?: number[]; from?: number; to?: number; count?: number; width?: number; columns?: number; folder?: string } = {}) {
  const width = Math.max(120, Math.min(960, Math.round(how.width ?? 300)))
  const made = frames(project, how, width)
  const medias = halfway(load(project), made.times)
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
    return { imagenes: [target], segundos: made.times, ...(medias ? { aMedias: medias } : {}) }
  } finally {
    rmSync(made.folder, { recursive: true, force: true })
  }
}

