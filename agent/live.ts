/**
 * La aplicación abierta: se le habla por su canal (una tubería con nombre, solo de este usuario) y
 * hay que tenerlo encendido en Configuración → Agentes. Con «abierto» como proyecto, cualquier herramienta
 * trabaja sobre lo que la persona tiene en pantalla: se lee, se cambia en una copia y se devuelve.
 */
import { spawnSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { UsageError } from './core.ts'

const fail = (message: string): never => {
  throw new UsageError(message)
}

export const OPEN = 'abierto'

export const pipePath = () => `\\\\.\\pipe\\${process.env.PRIMECUT_PIPE || 'PrimeCutPro.IA'}`

/** Va aparte (otro proceso) para que las herramientas sigan respondiendo de una vez. */
const CLIENT = `
const net = require('net')
let input = ''
process.stdin.setEncoding('utf8')
process.stdin.on('data', (d) => (input += d)).on('end', () => {
  let tries = 0
  const go = () => {
    let got = ''
    const socket = net.connect(process.argv[1])
    socket.setEncoding('utf8')
    socket.on('connect', () => socket.write(input + '\\n'))
    socket.on('data', (d) => {
      got += d
      if (got.endsWith('\\n')) {
        process.stdout.write(got)
        socket.end()
      }
    })
    socket.on('error', (e) => {
      // Entre una orden y la siguiente la tubería tarda un instante en volver.
      if (!got && ['ENOENT', 'EBUSY', 'ECONNREFUSED', 'EPIPE'].includes(e.code) && tries++ < 20) setTimeout(go, 250)
      else if (!got.endsWith('\\n')) process.stdout.write(JSON.stringify({ ok: false, error: e.code === 'ENOENT' ? 'CERRADA' : e.message }))
    })
  }
  go()
})
`

const CLOSED =
  'No puedo hablar con la aplicación. Pide a la persona que abra Prime Cut Pro y encienda Configuración → Agentes → «Permitir que una IA use esta aplicación». Sin eso, trabaja sobre un archivo .primecut.'

/** Lo que la aplicación contesta: JSON de fuera, que cada llamada describe con el tipo de lo que espera (`ask<{ imagen: string }>(…)`). */
export type Reply = Record<string, unknown>

/** Manda una orden a la aplicación abierta y devuelve sus datos. */
export function ask<T extends object = Reply>(order: Record<string, unknown>, minutes = 3): T {
  const run = spawnSync(process.execPath, ['-e', CLIENT, pipePath()], {
    input: JSON.stringify(order),
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
    timeout: minutes * 60_000,
  })
  if (run.error) fail(`La aplicación no contestó: ${run.error.message}`)
  let answer: { ok: boolean; datos?: unknown; error?: string }
  try {
    answer = JSON.parse(run.stdout)
  } catch {
    return fail(CLOSED)
  }
  if (!answer.ok) fail(answer.error === 'CERRADA' ? CLOSED : (answer.error ?? 'La aplicación no pudo hacerlo.'))
  return answer.datos as T
}

/** Donde quedan la copia de trabajo, los lienzos que cree y las capturas: no se borra. */
export function liveFolder(name: string): string {
  const base = process.env.PRIMECUT_LIVE_FOLDER || join(process.env.LOCALAPPDATA || join(homedir() || tmpdir(), 'AppData', 'Local'), 'Prime Cut Pro', 'ia')
  const folder = join(base, name.replace(/[^\w-]/g, '') || 'abierto')
  mkdirSync(folder, { recursive: true })
  return folder
}

const copies = new Set<string>()

/** ¿Es la copia de trabajo del proyecto abierto? Entonces sus acciones se hacen en la ventana. */
export const isLive = (path: string) => copies.has(path)

/** Ejecuta una herramienta sobre el proyecto abierto y le devuelve lo que haya cambiado. */
export function onOpen<T>(run: (file: string) => T): T {
  const state = ask<{ datos?: unknown; id: string; version: string }>({ orden: 'estado' })
  if (!state.datos) fail('La aplicación está en el inicio: abre un proyecto (primecut_en_vivo, orden «abrir» o «nuevo»).')
  const file = join(liveFolder(state.id), 'abierto.primecut')
  const before = JSON.stringify(state.datos)
  writeFileSync(file, before)
  copies.add(file)
  try {
    const result = run(file)
    const after = readFileSync(file, 'utf8')
    if (after !== before) ask({ orden: 'poner', base: state.version, proyecto: JSON.parse(after) }, 10)
    // Quien lo pidió habla de «abierto», no de la copia.
    return JSON.parse((JSON.stringify(result) ?? 'null').replaceAll(JSON.stringify(file).slice(1, -1), OPEN))
  } finally {
    copies.delete(file)
  }
}

/** Una orden suelta sobre la ventana, tal como la entiende la aplicación. */
export function command(order: Record<string, unknown> & { orden: string }): unknown {
  const minutes = ['abrir', 'nuevo', 'abrirArchivo'].includes(order.orden) ? 6 : 3
  if (order.orden === 'captura') {
    const shot = ask<{ imagen: string; ancho: number; alto: number }>(order)
    const file = join(liveFolder('capturas'), 'ventana.jpg')
    writeFileSync(file, Buffer.from(shot.imagen, 'base64'))
    return { imagenes: [file], ancho: shot.ancho, alto: shot.alto, nota: 'Las coordenadas de clic y arrastrar son puntos de esta imagen.' }
  }
  const data = ask<{ datos?: unknown; version?: unknown }>(order, minutes)
  if (order.orden === 'estado') {
    const { datos: _, version: __, ...rest } = data
    return rest
  }
  return data ?? { hecho: true }
}
