/**
 * Prueba de punta a punta del control de la aplicación abierta: arranca la autoprueba «ia» (otro
 * perfil, no toca tus proyectos) y la maneja desde fuera como lo haría una IA.
 *
 *   node agent/live.e2e.ts [carpeta donde dejar capturas]
 */
import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const folder = process.argv[2] ? resolve(process.argv[2]) : mkdtempSync(join(tmpdir(), 'primecut-ia-'))
mkdirSync(folder, { recursive: true })
process.env.PRIMECUT_PIPE = `PrimeCutPro.Prueba.${process.pid}`
process.env.PRIMECUT_LIVE_FOLDER = join(folder, 'copias')

const { call } = await import('./tools.ts')
const live = await import('./live.ts')
const { renderer } = await import('./render.ts')
const { tool } = await import('./video.ts')

const video = join(folder, 'prueba.mp4')
spawnSync(tool('ffmpeg'), ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc2=size=640x360:rate=30', '-t', '3', '-pix_fmt', 'yuv420p', video])
const report = join(folder, 'informe.json')
const [exe, args] = renderer('taskJob')
const app = spawn(exe, [...args, '--selftest', 'ia', report, video], { stdio: 'ignore' })
const closed = new Promise((done) => app.on('exit', done))

const results: [string, true | string][] = []
const check = async (name: string, work: () => unknown) => {
  try {
    await work()
    results.push([name, true])
  } catch (e) {
    results.push([name, (e as Error).message.slice(0, 400)])
  }
  console.log(results.at(-1)![1] === true ? '✔' : '✖', name, results.at(-1)![1] === true ? '' : results.at(-1)![1])
}

/** Lo que estas pruebas leen de las respuestas de la ventana abierta. */
interface Control {
  nombre: string
  x: number
  y: number
  tipo: string
}

interface LiveResult {
  proyecto?: string
  pantalla?: string
  cursor?: number
  capasElegidas?: unknown[]
  reproduciendo?: boolean
  avisos?: string[]
  controles?: Control[]
  imagenes?: string[]
  ancho?: number
  alto?: number
}

interface Capture extends LiveResult {
  imagenes: string[]
  ancho: number
  alto: number
}

interface ProjectEntry {
  nombre?: string
}

const live_ = (orden: string, more: Record<string, unknown> = {}): LiveResult => call('primecut_en_vivo', { orden, ...more }) as LiveResult
const shot = (name: string) => {
  const taken = live_('captura') as Capture
  copyFileSync(taken.imagenes[0], join(folder, `${name}.jpg`))
  return taken
}
/** El proyecto abierto, tal como lo cuenta la aplicación (solo lo que estas pruebas leen). */
interface OpenProject {
  items?: { name?: string; title?: { text?: string } }[]
  media: string[]
}
const project = (): OpenProject => live.ask<{ datos: OpenProject }>({ orden: 'estado' }).datos
const items = () => project().items ?? []
const controls = () => live_('controles').controles ?? []
const pause = (ms: number) => new Promise((done) => setTimeout(done, ms))

try {
  for (let i = 0; ; i++) {
    await pause(1000)
    try {
      if (live_('estado').pantalla === 'editor' && live_('estado').proyecto) break
    } catch (e) {
      if (i > 90) throw e
    }
  }

  await check('estado del proyecto abierto', () => assert.equal(live_('estado').proyecto, 'Prueba de la IA'))
  await check('las herramientas de siempre escriben en lo abierto', async () => {
    call('primecut_agregar_medio', { proyecto: 'abierto', archivo: video, donde: 'principal' })
    const done = call('primecut_capas', {
      proyecto: 'abierto',
      capas: [
        { tipo: 'forma', nombre: 'Caja', en: 0, hasta: 3, forma: 'rect', ancho: 0.8, alto: 0.3, color: '#5b2cff' },
        { tipo: 'texto', nombre: 'Título', en: 0, hasta: 3, texto: 'Hecho por la IA', letra: 0.09 },
      ],
    }) as { capas: number }
    assert.equal(done.capas, 2)
    await pause(800)
    assert.deepEqual(items().map((i) => i.name).sort(), ['Caja', 'Título'])
    assert.equal((call('primecut_ver', { proyecto: 'abierto' }) as { capas: unknown[] }).capas.length, 2)
  })
  await check('deshacer y rehacer', async () => {
    live_('deshacer')
    assert.equal(items().length, 0)
    live_('rehacer')
    assert.equal(items().length, 2)
  })
  await check('ir a un segundo y elegir una capa', () => {
    live_('ir', { en: 1.5 })
    live_('seleccionar', { capas: ['Título'] })
    const state = live_('estado')
    assert.equal(state.cursor, 1.5)
    assert.equal(state.capasElegidas?.length, 1)
  })
  await check('captura con un punto por punto de la página', () => {
    const taken = shot('1-montado')
    const probe = spawnSync(tool('ffprobe'), ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', taken.imagenes[0]], { encoding: 'utf8' })
    const [w, h] = probe.stdout.trim().split(',').map(Number)
    assert.ok(Math.abs(w - taken.ancho) <= 2 && Math.abs(h - taken.alto) <= 2, `imagen ${w}×${h}, página ${taken.ancho}×${taken.alto}`)
  })
  await check('controles visibles, sin el de la IA', () => {
    const names = controls().map((c) => c.nombre)
    assert.ok(names.includes('Exportar') || names.some((n) => n.startsWith('Exportar')), names.slice(0, 20).join(' | '))
    assert.ok(!names.some((n) => /IA/.test(n) && /apagar|control/i.test(n)))
  })
  await check('pulsar un botón por su nombre', async () => {
    live_('pulsar', { nombre: 'Efectos' })
    await pause(1200)
    assert.ok(controls().some((c) => c.nombre.startsWith('Buscar en Efectos')), 'no salió el panel de efectos: ' + controls().map((c) => c.nombre).join(' | '))
  })
  await check('desplazar el panel hasta lo que no cabe', async () => {
    // La categoría se elige en el desplegable de filtros, que ahora está en la cabecera.
    live_('pulsar', { nombre: 'Filtros' })
    await pause(400)
    live_('pulsar', { nombre: 'Cámara' })
    await pause(700)
    const search = controls().find((c) => c.nombre.startsWith('Buscar en Efectos'))!
    // La lista llega por tramos según se baja; lo que aún no está se busca, como haría una persona.
    live_('clic', { x: search.x, y: search.y })
    await pause(200)
    live_('escribir', { texto: 'Ojo de pez' })
    await pause(700)
    // La ficha queda debajo de «Luz fija»: se baja por el panel hasta verla.
    for (let i = 0; i < 20 && !controls().some((c) => c.nombre === 'Ojo de pez'); i++) live_('rueda', { x: search.x, y: 200, cuanto: 300 })
    shot('2-efectos')
    assert.ok(controls().some((c) => c.nombre === 'Ojo de pez'), controls().map((c) => `${c.nombre} [${c.tipo}]`).join(' | '))
  })
  await check('arrastrar una ficha de la biblioteca sobre una capa del timeline', async () => {
    const tile = controls().find((c) => c.nombre === 'Ojo de pez')!
    const before = JSON.stringify(project())
    const taken = shot('3-antes-de-arrastrar')
    // Sobre la pista principal, que en esta ventana queda a dos tercios de alto del timeline.
    live_('arrastrar', { x: tile.x, y: tile.y, aX: 236, aY: Math.round(taken.alto * 0.66) })
    await pause(1200)
    shot('4-despues-de-arrastrar')
    assert.notEqual(JSON.stringify(project()), before)
    assert.match(JSON.stringify(project()), /a-fisheye/)
  })
  await check('el teclado: Espacio reproduce y pausa', async () => {
    live_('seleccionar')
    live_('pulsar', { nombre: 'Medios' })
    live_('ir', { en: 0 })
    live_('tecla', { texto: 'Space' })
    await pause(700)
    assert.equal(live_('estado').reproduciendo, true)
    live_('tecla', { texto: 'Space' })
    await pause(300)
    assert.equal(live_('estado').reproduciendo, false)
  })
  await check('no puede tocar su propio interruptor', async () => {
    live_('pulsar', { nombre: 'Configuración' })
    await pause(500)
    live_('pulsar', { nombre: 'Agentes' })
    await pause(500)
    const taken = shot('5-ajustes-ia')
    // El permiso está en un apartado reservado a la persona: no aparece ni se puede pulsar por su nombre.
    assert.ok(!controls().some((c) => /^(Permitir|Apagar el control)/.test(c.nombre)))
    assert.throws(() => live_('pulsar', { nombre: 'Permitir que una IA use esta aplicación' }), /No veo ningún control|solo lo puede tocar/)
    assert.ok(taken.ancho > 0)
    live_('pulsar', { nombre: 'Apariencia' })
    await pause(500)
    shot('5b-apariencia')
  })
  await check('el clic acierta con la interfaz reducida', async () => {
    live_('pulsar', { nombre: '85 %' })
    await pause(900)
    shot('6a-al-85')
    live_('pulsar', { nombre: 'Cerrar' })
    await pause(600)
    shot('6b-cerrado')
    live_('pulsar', { nombre: 'Efectos' })
    await pause(900)
    assert.ok(controls().some((c) => c.nombre.startsWith('Buscar en Efectos')), 'no cambió a Efectos')
    live_('pulsar', { nombre: 'Formas' })
    await pause(900)
    assert.ok(!controls().some((c) => c.nombre.startsWith('Buscar en Efectos')), 'no cambió a Formas')
    shot('6-reducida')
  })
  await check('las acciones de la aplicación sobre lo abierto', async () => {
    const before = items().length
    call('primecut_acciones', { proyecto: 'abierto', acciones: [{ accion: 'borrar', capas: ['Caja'] }] })
    await pause(500)
    assert.equal(items().length, before - 1)
  })
  await check('importar archivos sin ventanas de Windows', async () => {
    const extra = join(folder, 'extra.mp4')
    spawnSync(tool('ffmpeg'), ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc=size=320x180:rate=30', '-t', '1', '-pix_fmt', 'yuv420p', extra])
    live_('importar', { rutas: [extra] })
    await pause(1500)
    assert.ok(project().media.some((m: string) => m.toLowerCase().endsWith('extra.mp4')), JSON.stringify(project().media))
  })
  await check('la IA no puede abrir ventanas de Windows', async () => {
    live_('pulsar', { nombre: 'Importar' })
    await pause(900)
    assert.match((live_('estado').avisos ?? []).join(' '), /no puede usar ventanas de Windows/)
  })
  await check('lista de proyectos', () => assert.ok((call('primecut_en_vivo', { orden: 'proyectos' }) as ProjectEntry[]).some((p) => p.nombre === 'Prueba de la IA')))
  await check('abrir otro proyecto desde un archivo', async () => {
    const other = join(folder, 'otro.primecut')
    call('primecut_nuevo', { proyecto: other, formato: '9:16', segundos: 4, sobrescribir: true })
    live_('abrirArchivo', { ruta: other })
    await pause(1500)
    assert.equal(live_('estado').proyecto, 'otro')
    shot('7-otro-proyecto')
  })
} finally {
  try {
    // El marcador «fin» le dice a la autoprueba que ya está.
    live.onOpen((file) => {
      const data = JSON.parse(readFileSync(file, 'utf8'))
      data.markers = [{ at: 0, name: 'fin' }]
      writeFileSync(file, JSON.stringify(data))
    })
    await pause(1500)
    await check('apagado el control, la aplicación no contesta', () => assert.throws(() => live_('estado'), /No puedo hablar/))
  } catch (e) {
    console.log('no se pudo cerrar la prueba:', (e as Error).message)
    app.kill()
  }
  await Promise.race([closed, pause(30_000).then(() => app.kill())])
}

try {
  console.log('aplicación:', readFileSync(report, 'utf8'))
} catch {
  console.log('la aplicación no dejó informe')
}
const failed = results.filter(([, ok]) => ok !== true)
console.log(`${results.length - failed.length}/${results.length} · capturas en ${folder}`)
process.exitCode = failed.length ? 1 : 0
