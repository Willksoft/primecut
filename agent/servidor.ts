/**
 * `node agent/cli.ts servidor`: arranca la aplicación entera servida a un navegador de este equipo
 * (`Prime Cut Pro.exe --servidor`, ver src/PrimeCut.App/BrowserServer.cs) y dice su dirección. Es para las IA que
 * manejan un navegador: abren la dirección y usan el programa de verdad (proyectos, FFmpeg, exportar) con
 * `window.primecut`, como la demo web pero sin sus límites. La guía está en la misma dirección: /agentes.md.
 */
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { appCommand, UsageError } from './core.ts'

const fail = (message: string): never => {
  throw new UsageError(message)
}

/** Dónde deja la aplicación su dirección mientras sirve. */
export const NOTICE = join(process.env.LOCALAPPDATA || tmpdir(), 'Prime Cut Pro', 'servidor.json')

export interface Served {
  direccion: string
  puerto: number
  pid: number
}

/** Lo que dejó escrito la aplicación, si es legible. */
export function readNotice(text: string): Served | null {
  let data: unknown
  try {
    data = JSON.parse(text.replace(/^﻿/, ''))
  } catch {
    return null // A medio escribir o roto: como si no estuviera.
  }
  const { direccion, puerto, pid } = (data ?? {}) as Record<string, unknown>
  return typeof direccion === 'string' && typeof puerto === 'number' && typeof pid === 'number' ? { direccion, puerto, pid } : null
}

function alive(pid: number): boolean {
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false // Ese proceso ya no existe.
  }
}

function current(): Served | null {
  if (!existsSync(NOTICE)) return null
  const served = readNotice(readFileSync(NOTICE, 'utf8'))
  return served && alive(served.pid) ? served : null
}

function answer(served: Served, already: boolean): Record<string, unknown> {
  const base = served.direccion.replace(/\?.*$/, '')
  return {
    direccion: served.direccion,
    yaEstaba: already,
    guia: `${base}agentes.md (ábrela después de la dirección: necesita su cookie)`,
    uso: 'Abre la dirección en tu navegador y usa await window.primecut.orden({ orden: "estado" }). Las capturas y los clics, con tus herramientas del navegador.',
    parar: 'node agent/cli.ts servidor --parar (o cerrar la ventana «Prime Cut Pro · servidor para el navegador»)',
  }
}

/** Si hay un servidor en marcha y su dirección, sin arrancar nada. */
export function estadoServidor(): Record<string, unknown> {
  const running = current()
  return running ? answer(running, true) : { enMarcha: false, arrancar: 'primecut_servidor accion «arrancar» (o node agent/cli.ts servidor)' }
}

export async function servidor(argv: string[]): Promise<Record<string, unknown>> {
  const running = current()
  if (argv.includes('--parar')) {
    if (!running) return { parado: false, motivo: 'No había ningún servidor en marcha.' }
    process.kill(running.pid)
    rmSync(NOTICE, { force: true })
    return { parado: true }
  }
  if (running) return answer(running, true)

  const at = argv.indexOf('--puerto')
  const port = at >= 0 ? Number(argv[at + 1]) : 0
  if (!Number.isInteger(port) || port < 0 || port > 65535) fail('--puerto es un número entre 1 y 65535 (sin él, uno libre).')
  const [exe, args] = appCommand() ?? fail('No encuentro la aplicación. Instálala (primecutpro.vercel.app/descargar), compílala con run.cmd o indica PRIMECUT_APP.')
  mkdirSync(dirname(NOTICE), { recursive: true })
  rmSync(NOTICE, { force: true })
  // Independiente de quien la lanza: sigue sirviendo al terminar esta orden, hasta que se pare o se cierre su ventana.
  const child = spawn(exe, [...args, '--servidor', NOTICE, ...(port ? [String(port)] : [])], { detached: true, stdio: 'ignore', cwd: tmpdir() })
  child.unref()
  const until = Date.now() + 90_000
  while (Date.now() < until) {
    const served = current()
    if (served) return answer(served, false)
    if (child.exitCode !== null) fail(`La aplicación se cerró al arrancar (código ${child.exitCode}).`)
    await new Promise((done) => setTimeout(done, 400))
  }
  return fail('La aplicación no dijo su dirección en 90 s.')
}
