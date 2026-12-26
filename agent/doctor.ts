/**
 * Diagnóstico: comprueba todo lo que las órdenes necesitan y, de lo que falla, dice para qué sirve y
 * cómo arreglarlo. Es lo primero que debe llamar un agente cuando algo no responde.
 */
import { spawnSync } from 'node:child_process'
import { accessSync, constants, existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { BRANDS } from './brand.ts'
import { appCommands, ROOT, projectFolder, soundFolder } from './core.ts'
import { modelFile } from './cutout.ts'
import { DOWNLOADS } from './fetch.ts'
import { pipePath } from './live.ts'
import { renderer } from './render.ts'
import { editorStates } from './setup.ts'
import { tool } from './video.ts'

export interface Check {
  que: string
  ok: boolean
  detalle: string
  /** Para qué se usa; si falta, qué órdenes no funcionan. */
  sirveParaLo: string
  /** Si es solo para algunas órdenes, no cuenta contra «todoBien». */
  opcional?: boolean
  arreglo?: string
}

const first = (text: string) => text.split(/\r?\n/).find((l) => l.trim())?.trim() ?? ''

/** La carpeta existe y se puede escribir, o su primera carpeta superior que exista. */
function writable(folder: string): boolean {
  let at = folder
  while (!existsSync(at)) {
    const up = dirname(at)
    if (up === at) return false
    at = up
  }
  try {
    accessSync(at, constants.W_OK)
    return true
  } catch {
    return false
  }
}

export function diagnose(): { todoBien: boolean; resumen: string; comprobaciones: Check[] } {
  const checks: Check[] = []
  const add = (check: Check) => checks.push(check)

  const major = Number(process.versions.node.split('.')[0])
  add({ que: 'Node 24 o posterior', ok: major >= 24, detalle: `Node ${process.versions.node}`, sirveParaLo: 'todas las órdenes', arreglo: 'Instala Node 24 LTS desde nodejs.org o usa el que prepara Prime Cut Pro (Configuración → Agentes → «Descargar»).' })

  for (const name of ['ffmpeg', 'ffprobe'] as const) {
    const run = spawnSync(tool(name), ['-version'], { encoding: 'utf8' })
    const ok = !run.error && run.status === 0
    add({ que: name === 'ffmpeg' ? 'FFmpeg' : 'FFprobe', ok, detalle: ok ? first(run.stdout) : 'No lo encuentro', sirveParaLo: 'analizar videos de referencia, hoja de cuadros, comparar y medir fidelidad', opcional: true, arreglo: 'Instálalo (winget install Gyan.FFmpeg) o define la variable de entorno FFMPEG y FFPROBE con su ruta.' })
  }

  const curl = spawnSync('curl', ['--version'], { encoding: 'utf8' })
  add({ que: 'curl', ok: !curl.error && curl.status === 0, detalle: curl.error ? 'No lo encuentro' : first(curl.stdout), sirveParaLo: 'primecut_traer (descargar recursos)', opcional: true, arreglo: 'Viene con Windows 10 y 11; si falta, instálalo o pásale a la persona la ruta de los archivos.' })

  const commands = appCommands()
  add({ que: 'La aplicación está donde se puede encontrar', ok: commands.length > 0, detalle: commands[0] ? [commands[0][0], ...commands[0][1]].join(' ') : 'No encuentro Prime Cut Pro compilado ni instalado', sirveParaLo: 'ver cuadros, comparar, medir fidelidad, exportar y acciones', opcional: true, arreglo: 'Instálala, o compílala con run.cmd, o define PRIMECUT_APP con la ruta del .exe.' })
  let rendering = ''
  try {
    renderer()
  } catch (e) {
    rendering = (e as Error).message
  }
  if (commands.length)
    add({ que: 'La aplicación sabe trabajar sin ventana', ok: !rendering, detalle: rendering || 'Sí', sirveParaLo: 'primecut_ver_cuadros, primecut_comparar, primecut_fidelidad', opcional: true, arreglo: 'Es una versión antigua: ciérrala y ábrela con run.cmd para compilarla de nuevo, o instala la última.' })

  const model = modelFile()
  add({
    que: 'Modelo de «Quitar fondo» (recortar personas)',
    ok: Boolean(model),
    detalle: model ?? 'No encuentro models/modnet.onnx junto a la aplicación',
    sirveParaLo: 'primecut_quitar_fondo (analizar a una persona); ver, ajustar y poner capas «detras» de ella no lo necesita una vez analizado',
    opcional: true,
    arreglo: 'Instala la última versión de Prime Cut Pro (trae el modelo) o compílala con run.cmd: el modelo está en assets/modelos/modnet.onnx.',
  })

  const live = existsSync(pipePath())
  add({ que: 'Control de la ventana abierta', ok: live, detalle: live ? 'La aplicación está abierta y deja que la manejes' : 'No hay conexión', sirveParaLo: '«proyecto: abierto» y primecut_en_vivo', opcional: true, arreglo: 'Pide a la persona que abra Prime Cut Pro; viene encendido en Configuración → Agentes («Permitir que una IA use esta aplicación»). Mientras tanto, trabaja sobre archivos .primecut.' })

  for (const [que, folder, sirve] of [
    ['Carpeta de proyectos', projectFolder(), 'crear y guardar proyectos (primecut_nuevo, primecut_proyectos)'],
    ['Carpeta de sonidos', soundFolder(), 'la biblioteca de sonidos de las piezas'],
    ['Carpeta de marcas', BRANDS(), 'primecut_marca'],
    ['Carpeta de recursos', DOWNLOADS(), 'primecut_traer'],
  ] as const)
    add({ que, ok: writable(folder), detalle: `${folder}${existsSync(folder) ? '' : ' (se crea al usarla)'}`, sirveParaLo: sirve, arreglo: 'Cambia los permisos de esa carpeta o indica otra con la variable PRIMECUT_PROJECTS, PRIMECUT_SOUNDS, PRIMECUT_BRANDS o PRIMECUT_RESOURCES.' })

  const editors = editorStates().filter((e) => e.instalado)
  add({
    que: 'Programas con IA conectados a Prime Cut Pro',
    ok: editors.some((e) => e.conectado),
    detalle: editors.length ? editors.map((e) => `${e.nombre}: ${e.conectado ? 'conectado' : 'sin conectar'}`).join(', ') : 'No encuentro ninguno',
    sirveParaLo: 'que un editor con IA vea las herramientas primecut_* (si ya las estás usando, esto no importa)',
    opcional: true,
    arreglo: 'Configuración → Agentes → «Conectar», o: node agent/cli.ts config <editor> --escribir',
  })

  let version = ''
  try {
    version = JSON.parse(readFileSync(join(ROOT, 'ui', 'package.json'), 'utf8')).version
  } catch {
    // La aplicación instalada no trae el código de la interfaz.
  }
  const failing = checks.filter((c) => !c.ok)
  const blocking = failing.filter((c) => !c.opcional)
  return {
    todoBien: blocking.length === 0,
    resumen: blocking.length
      ? `Falta lo necesario: ${blocking.map((c) => c.que).join(', ')}.`
      : failing.length
        ? `Lo básico funciona. Sin disponer de: ${failing.map((c) => c.que).join('; ')} (mira «arreglo» en cada uno).`
        : 'Todo en orden.',
    // El arreglo solo se enseña de lo que falla.
    comprobaciones: [...(version ? [{ que: 'Versión de Prime Cut Pro', ok: true, detalle: version, sirveParaLo: 'informar de un problema' }] : []), ...checks].map(({ arreglo, ...rest }) => (rest.ok ? rest : { ...rest, arreglo })),
  }
}
