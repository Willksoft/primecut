/**
 * Pruebas del sistema propio de video con código: capas HTML por primecut_capas, composiciones .mjs que se
 * convierten en proyectos, un video por fila de una tabla y que no se pise lo que alguien cambió después.
 */
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

const folder = mkdtempSync(join(tmpdir(), 'primecut-codigo-'))
process.on('exit', () => rmSync(folder, { recursive: true, force: true }))
// El registro de lo hecho desde código va aparte: la prueba no toca el de la persona.
process.env.PRIMECUT_CODIGO_REGISTRO = join(folder, 'registro.json')

const core = await import('./core.ts')
const { call } = await import('./tools.ts')
const { leerComposicion, unVideo, variosVideos } = await import('./codigo.ts')

const graficos = (file: string) => core.load(file).items.map((i) => i.title?.graphic).filter((g) => g !== undefined)

test('una capa HTML se pone con html y css, y se cambia con editar', () => {
  const file = join(folder, 'capas.primecut')
  core.newProject(file, { format: '16:9', seconds: 4, overwrite: true })
  call('primecut_capas', { proyecto: file, capas: [{ html: '<h1>Hola</h1>', css: 'h1{animation:a 1s}@keyframes a{from{opacity:0}}', en: 0, hasta: 3 }] })
  const [html] = graficos(file)
  assert.equal(html?.kind, 'html')
  assert.equal(html?.code, '<style>\nh1{animation:a 1s}@keyframes a{from{opacity:0}}\n</style>\n<h1>Hola</h1>')
  call('primecut_capas', { proyecto: file, capas: [{ editar: 1, html: '<p>Otro</p>' }] })
  assert.equal(graficos(file)[0]?.code, '<p>Otro</p>')
  // Lo que no es HTML no se guarda.
  assert.throws(() => call('primecut_capas', { proyecto: file, capas: [{ editar: 1, html: 'sin etiquetas' }] }), /no parece HTML/)
})

test('la composición se comprueba: capas, formato, segundos y claves que no existen', () => {
  assert.throws(() => leerComposicion({ capas: [] }, 'a.mjs'), /falta «capas»/)
  assert.throws(() => leerComposicion({ capas: [{}], formato: '3:2' }, 'a.mjs'), /formato/)
  assert.throws(() => leerComposicion({ capas: [{}], segundos: 0 }, 'a.mjs'), /mayor que 0/)
  assert.throws(() => leerComposicion({ capas: [{}], duracion: 3 }, 'a.mjs'), /«duracion»/)
  assert.throws(() => leerComposicion({ capas: ['texto'] }, 'a.mjs'), /capa 1/)
  assert.deepEqual(leerComposicion({ formato: '9:16', segundos: 5, capas: [{ texto: 'Hola' }] }, 'a.mjs').capas, [{ texto: 'Hola' }])
})

test('un módulo .mjs se convierte en proyecto, y no se pisa si se cambió después', async () => {
  const modulo = join(folder, 'intro.video.mjs')
  writeFileSync(modulo, "export default { nombre: 'Intro', formato: '9:16', segundos: 5, capas: [{ texto: 'Hola', en: 0, hasta: 5 }, { html: '<h1>Código</h1>', en: 1, hasta: 4 }] }\n")
  const hecho = await unVideo({ archivo: modulo })
  assert.equal(hecho.proyecto, join(folder, 'intro.primecut'))
  assert.equal(hecho.capas, 2)
  assert.equal(hecho.formato, '9:16')
  assert.equal(hecho.segundos, 5)
  // Rehacerlo desde el código: sí, porque nadie lo tocó.
  writeFileSync(modulo, "export default { nombre: 'Intro', formato: '9:16', segundos: 6, capas: [{ texto: 'Hola otra vez', en: 0, hasta: 6 }] }\n")
  assert.equal((await unVideo({ archivo: modulo })).capas, 1)
  // Alguien lo cambia (en la aplicación o a mano): ya no se pisa sin pedirlo.
  writeFileSync(hecho.proyecto, readFileSync(hecho.proyecto, 'utf8').replace('Hola otra vez', 'Cambiado a mano'))
  await assert.rejects(unVideo({ archivo: modulo }), /no lo piso/)
  assert.equal((await unVideo({ archivo: modulo, sobrescribir: true })).capas, 1)
  // Una capa que falla deja el proyecto como estaba.
  const antes = readFileSync(hecho.proyecto, 'utf8')
  writeFileSync(modulo, "export default { capas: [{ tipo: 'forma', forma: 'no-existe' }] }\n")
  await assert.rejects(unVideo({ archivo: modulo }), /no-existe/)
  assert.equal(readFileSync(hecho.proyecto, 'utf8'), antes)
})

test('con una función y una tabla sale un video por fila, con el nombre de la columna «archivo»', async () => {
  const modulo = join(folder, 'promo.mjs')
  writeFileSync(modulo, "export default ({ datos, indice, total }) => ({ nombre: `${datos.titular} ${indice + 1}/${total}`, capas: [{ texto: datos.titular, en: 0, hasta: 3 }] })\n")
  const hechos = await variosVideos({ archivo: modulo, filas: [{ titular: 'Uno', archivo: 'primero' }, { titular: 'Dos' }] })
  assert.equal(hechos.videos, 2)
  assert.deepEqual(
    hechos.proyectos.map((p) => [p.proyecto, p.nombre]),
    [
      [join(folder, 'promo', 'primero.primecut'), 'Uno 1/2'],
      [join(folder, 'promo', 'Dos 2-2.primecut'), 'Dos 2/2'],
    ],
  )
})

test('la orden primecut_codigo hace lo mismo y no vigila desde el MCP', async () => {
  const modulo = join(folder, 'orden.mjs')
  writeFileSync(modulo, "export default { capas: [{ texto: 'Hola', en: 0, hasta: 2 }] }\n")
  const hecho = (await call('primecut_codigo', { archivo: modulo })) as { proyecto: string; siguiente: string }
  assert.equal(hecho.proyecto, join(folder, 'orden.primecut'))
  assert.match(hecho.siguiente, /primecut_ver_cuadros/)
  await assert.rejects(async () => call('primecut_codigo', { archivo: modulo, vigilar: true }), /consola/)
})
