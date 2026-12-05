/**
 * El pintor abierto: una sola aplicación sin ventana atiende varios pedidos de cuadros seguidos, en
 * vez de arrancar de cero cada vez (unos 18 s). Habla por una tubería local (sin abrir puertos de
 * red) y deja el resultado en una carpeta temporal. Si falla o tarda, se cierra y se vuelve al modo
 * de siempre.
 */
import { spawn, type ChildProcess } from 'node:child_process'
import { closeSync, existsSync, mkdtempSync, openSync, readFileSync, rmSync, writeSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export interface PainterFrames {
  folder: string
  files: string[]
  times: number[]
}

interface Painter {
  child: ChildProcess
  exe: string
  args: string[]
  pipe: string
  fd: number | null
  seq: number
  broken: boolean
}

let painter: Painter | null = null
let disabledUntil = 0
let pipeCount = 0

/** Espera sin gastar CPU (Atomics.wait funciona en el hilo principal de Node). */
function sleepSync(ms: number): void {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms)
}

function waitFor(file: string, timeout: number): boolean {
  const end = Date.now() + timeout
  while (Date.now() < end) {
    if (existsSync(file)) return true
    sleepSync(50)
  }
  return existsSync(file)
}

/** Abre la tubería del pintor; si aún no existe, reintenta un poco (la aplicación está arrancando). */
function connectPipe(pipe: string, timeout: number): number | null {
  const end = Date.now() + timeout
  while (Date.now() < end) {
    try {
      return openSync(pipe, 'w')
    } catch {
      sleepSync(100)
    }
  }
  return null
}

function closePipe(current: Painter): void {
  if (current.fd === null) return
  try {
    closeSync(current.fd)
  } catch {
    // La tubería ya estaba cerrada.
  }
  current.fd = null
}

function stop(current: Painter | null): void {
  if (!current) return
  current.broken = true
  closePipe(current)
  try {
    current.child.kill()
  } catch {
    // El proceso ya no existe.
  }
  if (painter === current) painter = null
}

function start(exe: string, args: string[]): Painter | null {
  const name = `primecut-pintor-${process.pid}-${++pipeCount}`
  const pipe = `\\\\.\\pipe\\${name}`
  try {
    // Fuera de la carpeta de quien llama: así la aplicación no la retiene como directorio de trabajo.
    const child = spawn(exe, [...args, '--pintor', name], { stdio: ['ignore', 'ignore', 'ignore'], windowsHide: true, cwd: tmpdir() })
    // El pintor no retiene a quien lo abre: una orden de consola termina al acabar su trabajo y se
    // lo lleva (abajo); el servidor MCP sigue vivo por su propia entrada y lo reutiliza.
    child.unref()
    const started: Painter = { child, exe, args, pipe, fd: null, seq: 0, broken: false }
    child.on('error', () => {
      started.broken = true
    })
    child.on('exit', () => {
      started.broken = true
      closePipe(started)
      if (painter === started) painter = null
    })
    // Al terminar el servidor MCP, se cierra la tubería y la aplicación se va con ella.
    process.once('exit', () => {
      closePipe(started)
      try {
        child.kill()
      } catch {
        // Si ya no existe, no hay nada que cerrar.
      }
    })
    started.fd = connectPipe(pipe, 12_000)
    if (started.fd === null) {
      stop(started)
      return null
    }
    return started
  } catch {
    return null
  }
}

/** Los cuadros por el pintor abierto, o null para que se use el modo de siempre. */
export function framesFromPainter(exe: string, args: string[], project: string, how: { times: number[]; width: number }): PainterFrames | null {
  if (Date.now() < disabledUntil) return null
  if (painter && (painter.exe !== exe || painter.broken)) stop(painter)
  if (!painter) painter = start(exe, args)
  if (!painter || painter.broken || painter.fd === null) {
    disabledUntil = Date.now() + 5 * 60_000
    stop(painter)
    return null
  }
  const current = painter
  const fd = current.fd
  if (fd === null) {
    disabledUntil = Date.now() + 5 * 60_000
    stop(current)
    return null
  }
  const folder = mkdtempSync(join(tmpdir(), 'primecut-ver-'))
  const report = join(folder, 'resultado.json')
  const id = ++current.seq
  try {
    writeSync(fd, `${JSON.stringify({ id, project, times: how.times, width: how.width, out: folder })}\n`)
  } catch {
    rmSync(folder, { recursive: true, force: true })
    disabledUntil = Date.now() + 5 * 60_000
    stop(current)
    return null
  }
  // El primer pedido paga el arranque de la aplicación; después bastan unos segundos.
  const timeout = id === 1 ? 90_000 : 270_000
  if (!waitFor(report, timeout)) {
    rmSync(folder, { recursive: true, force: true })
    disabledUntil = Date.now() + 5 * 60_000
    stop(current)
    return null
  }
  try {
    const result = JSON.parse(readFileSync(report, 'utf8')) as { ok?: boolean }
    if (!result.ok) {
      rmSync(folder, { recursive: true, force: true })
      return null
    }
    const files = how.times.map((_, i) => join(folder, `cuadro-${String(i + 1).padStart(3, '0')}.png`))
    if (files.some((file) => !existsSync(file))) {
      rmSync(folder, { recursive: true, force: true })
      return null
    }
    return { folder, files, times: how.times }
  } catch {
    rmSync(folder, { recursive: true, force: true })
    return null
  }
}
