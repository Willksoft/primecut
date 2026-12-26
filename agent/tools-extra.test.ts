import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import * as core from './core.ts'
import { renderer } from './render.ts'
import { call } from './tools.ts'
import { resetSystemFonts } from './systemfonts.ts'
import { follow } from './track.ts'
import * as video from './video.ts'

const folder = mkdtempSync(join(tmpdir(), 'primecut-extra-'))
process.on('exit', () => rmSync(folder, { recursive: true, force: true }))

const hasFfmpeg = () => spawnSync(video.tool('ffmpeg'), ['-version']).status === 0

/** Una imagen PPM con lo que pinte `draw` (sin dependencias para las pruebas). */
function ppm(path: string, width: number, height: number, draw: (x: number, y: number) => [number, number, number]): void {
  const header = Buffer.from(`P6\n${width} ${height}\n255\n`)
  const pixels = Buffer.alloc(width * height * 3)
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const [r, g, b] = draw(x, y)
      const at = (y * width + x) * 3
      pixels[at] = r
      pixels[at + 1] = g
      pixels[at + 2] = b
    }
  writeFileSync(path, Buffer.concat([header, pixels]))
}

const ffmpeg = (args: string[]) => spawnSync(video.tool('ffmpeg'), ['-hide_banner', '-loglevel', 'error', '-y', ...args], { encoding: 'utf8' })

test('una clave que solo cambia la opacidad hereda sitio, tamaño y giro de la capa', () => {
  const image = join(folder, 'foto.png')
  writeFileSync(image, core.blackPng(10, 10))
  const file = join(folder, 'claves.primecut')
  core.newProject(file, { format: '16:9', seconds: 4 })
  call('primecut_capas', {
    proyecto: file,
    capas: [
      { tipo: 'foto', archivo: image, x: 0.25, y: 0.25, escala: 0.4, giro: 12, en: 0, hasta: 2, claves: [{ en: 0, opacidad: 0.2 }, { en: 1, opacidad: 1 }] },
      { tipo: 'video', archivo: image, x: 0.3, y: 0.7, escala: 1.5, giro: 5, en: 0, hasta: 2, claves: [{ en: 0, opacidad: 0.5 }, { en: 1, x: 0.6 }] },
    ],
  })
  const saved = core.load(file)
  const photo = saved.items.find((i) => i.name !== undefined || i.mediaId === image) ?? saved.items[0]
  const keys = photo.keys!
  assert.deepEqual([keys[0].x, keys[0].y, keys[0].zoom, keys[0].rotate], [-0.25, -0.25, 0.4, 12])
  assert.equal(keys[1].x, -0.25)
  assert.equal(keys[1].y, -0.25)
  // La segunda capa hereda también y el segundo x se mide desde el centro del cuadro.
  const other = saved.items[1].keys!
  assert.deepEqual([other[0].x, other[0].y, other[0].zoom, other[0].rotate], [-0.2, 0.2, 1.5, 5])
  assert.equal(other[1].x, 0.1)
  // La pista principal también conserva lo que no dicen las claves.
  call('primecut_agregar_medio', { proyecto: file, archivo: image, donde: 'principal' })
  call('primecut_capas', { proyecto: file, capas: [{ principal: 1, x: 0.7, y: 0.6, escala: 1.2, giro: 8, claves: [{ en: 0, opacidad: 0.4 }, { en: 1, opacidad: 1 }] }] })
  const clip = core.load(file).clips[0]
  assert.deepEqual([clip.keys![0].x, clip.keys![0].y, clip.keys![0].zoom, clip.keys![0].rotate], [0.2, 0.1, 1.2, 8])
})

test('con velocidad, las claves caen en el segundo del video que se pidió y se leen igual', (t) => {
  if (!hasFfmpeg()) return t.skip('sin FFmpeg')
  const movie = join(folder, 'largo.mp4')
  ffmpeg(['-f', 'lavfi', '-i', 'color=black:s=64x36:r=25:d=8', '-pix_fmt', 'yuv420p', movie])
  const file = join(folder, 'claves-lentas.primecut')
  core.newProject(file, { format: '16:9', seconds: 6 })
  const claves = [{ en: 2, escala: 1 }, { en: 4, escala: 2 }]
  call('primecut_capas', { proyecto: file, capas: [{ tipo: 'video', archivo: movie, desde: 3, en: 2, hasta: 4, velocidad: 0.5, claves, animar: { x: [[2, 0], [4, 0.2]] } }] })
  const item = core.load(file).items[0]
  // La aplicación guarda las claves en segundos del original: 2 s de video a media velocidad son 1 s del archivo.
  assert.deepEqual(item.keys!.map((k) => k.at), [3, 4])
  assert.deepEqual(item.channels!.x!.keys.map(([at]) => at), [3, 4])
  const read = call('primecut_ver', { proyecto: file, capa: 1 })
  assert.match(JSON.stringify(read), /"velocidad":0\.5/)
  assert.match(JSON.stringify(read), /"claves":\[\{"en":2,[^\]]*\{"en":4,/)
})

test('con la biblioteca llena, guardar lo dice en vez de contestar «guardado» y perderlo', () => {
  const before = process.env.PRIMECUT_LIBRARY
  const pipe = process.env.PRIMECUT_PIPE
  // Ni la biblioteca de la persona ni la aplicación que tenga abierta.
  process.env.PRIMECUT_LIBRARY = join(folder, 'llena', 'biblioteca.json')
  process.env.PRIMECUT_PIPE = `PrimeCutPro.NoExiste.${process.pid}`
  try {
    const file = join(folder, 'llena.primecut')
    core.newProject(file, { format: '9:16', seconds: 3 })
    call('primecut_capas', { proyecto: file, capas: [{ tipo: 'texto', nombre: 'Titular', texto: 'Hola', en: 0, hasta: 2 }] })
    const save = (nombre: string) => call('primecut_biblioteca', { accion: 'guardarElemento', nombre, proyecto: file, capas: ['Titular'] })
    save('Uno')
    const library = JSON.parse(readFileSync(process.env.PRIMECUT_LIBRARY, 'utf8')) as { elementos: { id: string; name: string }[] }
    library.elementos = Array.from({ length: 300 }, (_, i) => ({ ...library.elementos[0], id: `mi-${i}`, name: `E${i}` }))
    writeFileSync(process.env.PRIMECUT_LIBRARY, JSON.stringify(library))
    assert.throws(() => save('El que no cabe'), /No queda sitio en «elementos»/)
    assert.doesNotMatch(readFileSync(process.env.PRIMECUT_LIBRARY, 'utf8'), /El que no cabe/)
  } finally {
    if (before === undefined) delete process.env.PRIMECUT_LIBRARY
    else process.env.PRIMECUT_LIBRARY = before
    if (pipe === undefined) delete process.env.PRIMECUT_PIPE
    else process.env.PRIMECUT_PIPE = pipe
  }
})

test('medir encuentra un rectángulo y un círculo de medidas conocidas', (t) => {
  if (!hasFfmpeg()) return t.skip('sin FFmpeg')
  const image = join(folder, 'medidas.ppm')
  ppm(image, 400, 300, (x, y) => {
    const rect = x >= 40 && x < 120 && y >= 60 && y < 120
    const circle = (x - 300) ** 2 + (y - 150) ** 2 <= 40 ** 2
    return rect || circle ? [255, 255, 255] : [0, 0, 0]
  })
  const result = call('primecut_medir', { referencia: image, areaMinima: 0.0005 }) as { fondo: string; elementos: { x: number; y: number; ancho: number; alto: number; tipo: string }[]; imagenes: string[] }
  assert.equal(result.fondo, '#000000')
  assert.equal(result.elementos.length, 2)
  const rect = result.elementos.find((e) => e.x < 0.5)!
  const circle = result.elementos.find((e) => e.x > 0.5)!
  assert.ok(Math.abs(rect.x - 0.2) < 0.01 && Math.abs(rect.y - 0.3) < 0.01, `rect ${rect.x},${rect.y}`)
  assert.ok(Math.abs(rect.ancho - 80 / 300) < 0.02 && Math.abs(rect.alto - 60 / 300) < 0.02)
  assert.equal(rect.tipo, 'tarjeta')
  assert.ok(Math.abs(circle.x - 0.75) < 0.01 && Math.abs(circle.y - 0.5) < 0.01)
  assert.ok(Math.abs(circle.ancho - 80 / 300) < 0.02 && Math.abs(circle.alto - 80 / 300) < 0.02)
  assert.equal(circle.tipo, 'circulo')
  assert.ok(existsSync(result.imagenes[0]))
})

test('seguir encuentra un cuadrado que se mueve y crece', (t) => {
  if (!hasFfmpeg()) return t.skip('sin FFmpeg')
  const frames = join(folder, 'cuadros-seguir')
  mkdirSync(frames, { recursive: true })
  for (let i = 0; i < 30; i++) {
    const x0 = 40 + i * 3
    const y0 = 100
    const size = 40 + i
    ppm(join(frames, `f${String(i + 1).padStart(3, '0')}.ppm`), 320, 240, (x, y) => (x >= x0 && x < x0 + size && y >= y0 && y < y0 + size ? [255, 255, 255] : [0, 0, 0]))
  }
  const movie = join(folder, 'seguir.mp4')
  assert.equal(ffmpeg(['-framerate', '15', '-i', join(frames, 'f%03d.ppm'), '-pix_fmt', 'yuv420p', movie]).status, 0)
  const result = follow(movie, {
    desde: 0,
    hasta: 2,
    recuadro: { x: 60 / 320, y: 120 / 240, ancho: 40 / 240, alto: 40 / 240 },
    errorMaximo: 0.02,
    escalas: [0.7, 0.9, 1, 1.2, 1.4, 1.6, 1.8],
  })
  assert.equal(result.perdidoEn, undefined)
  assert.ok(result.claves.length > 2 && result.claves.length < 30, `claves ${result.claves.length}`)
  assert.ok(Math.abs(result.claves[0].x - 60 / 320) < 0.03)
  const last = result.claves.at(-1)!
  assert.ok(last.x > 0.45 && last.x < 0.65, `última x ${last.x}`)
  assert.ok(last.escala > 1.3, `última escala ${last.escala}`)
})

test('el catálogo responde compacto, dice qué falta y la búsqueda entiende palabras visuales', () => {
  const compact = call('primecut_catalogo', { que: 'formas' }) as { resultado: unknown[]; total: number; faltan: number; comoAfinar: string }
  assert.ok(Array.isArray(compact.resultado))
  assert.ok(JSON.stringify(compact).length <= 6200, `${JSON.stringify(compact).length}`)
  assert.ok(compact.faltan > 0 && compact.resultado.length > 0)
  assert.match(compact.comoAfinar, /completo/)
  const full = call('primecut_catalogo', { que: 'formas', completo: true }) as unknown[]
  assert.ok(Array.isArray(full) && full.length > 600)
  const orbe = call('primecut_catalogo', { que: 'piezas', buscar: 'orbe' }) as { piezas: { tipo: string }[] }
  assert.ok(orbe.piezas.some((p) => p.tipo === 'se-orb'), 'orbe encuentra se-orb')
  const esfera = call('primecut_catalogo', { que: 'piezas', buscar: 'esfera' }) as { piezas: { tipo: string }[] }
  assert.ok(esfera.piezas.some((p) => p.tipo === 'se-orb'))
  const anillo = call('primecut_catalogo', { que: 'piezas', buscar: 'anillo de idiomas' }) as { piezas: { tipo: string }[] }
  assert.ok(anillo.piezas.some((p) => p.tipo === 'nv-ringwords'), 'las palabras de relleno no estorban')
  const marca = call('primecut_catalogo', { que: 'piezas', buscar: 'logo xyzzy' }) as { piezas: unknown[]; nota?: string }
  assert.ok(marca.piezas.length > 0)
  assert.match(marca.nota ?? '', /en parte/)
  const nada = call('primecut_catalogo', { que: 'piezas', buscar: 'xyzzy' }) as { total: number; nota?: string }
  assert.equal(nada.total, 0)
  assert.match(nada.nota ?? '', /primecut_crear_pieza/)
})

test('una búsqueda sin nada en una lista lo dice, enseña la lista y las piezas que sí lo tienen', () => {
  // En la prueba «Widgets», «malla» en rellenos devolvía «undefined» y la IA creyó que no había degradado en malla.
  const malla = call('primecut_catalogo', { que: 'rellenos', buscar: 'malla' }) as { total: number; nota: string; piezas?: { tipo: string }[]; hay: unknown }
  assert.equal(malla.total, 0)
  assert.match(malla.nota, /Nada en «rellenos» tiene «malla»/)
  assert.equal(malla.piezas?.[0]?.tipo, 'nv-mesh')
  assert.ok(Array.isArray(malla.hay) && malla.hay.includes('degradado'))
  for (const que of ['sonidos', 'formas', 'curvas']) {
    const vacio = call('primecut_catalogo', { que, buscar: 'zzqqxx' }) as { total?: number; nota?: string }
    assert.equal(typeof vacio, 'object', que)
    assert.equal(vacio.total, 0, que)
    assert.ok((vacio.nota ?? '').length > 10, que)
  }
})

test('la guía de herramientas es una lista corta y el detalle solo se pide', () => {
  const list = call('primecut_guia', { tema: 'herramientas' }) as { herramientas: string }
  assert.match(list.herramientas, /## primecut_medir/)
  assert.ok(list.herramientas.length < 12000, `${list.herramientas.length}`)
  assert.ok(!list.herramientas.includes('`areaMinima`'))
  const detail = call('primecut_guia', { tema: 'herramientas', herramienta: 'primecut_medir' }) as { herramientas: string }
  assert.match(detail.herramientas, /## primecut_medir[\s\S]*areaMinima/)
})

test('la guía de recrear es corta y manda no usar recortes', () => {
  const recrear = call('primecut_guia', { tema: 'recrear' }) as { recrear: string }
  assert.ok(recrear.recrear.length < 5000, `${recrear.recrear.length}`)
  assert.match(recrear.recrear, /recortes/i)
  assert.match(recrear.recrear, /FALTA:/)
  assert.match(recrear.recrear, /primecut_medir/)
  // El ritmo primero y los ajustes con números: medir cada imagen una vez y no a ojo.
  assert.match(recrear.recrear, /primecut_cadencia[\s\S]*primecut_ajustar/)
})

test('revisar marca como error una foto que es un recorte del video de referencia, y no una distinta', (t) => {
  if (!hasFfmpeg()) return t.skip('sin FFmpeg')
  const reference = join(folder, 'referencia.mp4')
  assert.equal(ffmpeg(['-f', 'lavfi', '-i', 'testsrc2=s=320x180:r=15:d=2', '-pix_fmt', 'yuv420p', reference]).status, 0)
  const positive = join(folder, 'recorte.png')
  assert.equal(ffmpeg(['-ss', '1', '-i', reference, '-frames:v', '1', '-vf', 'crop=180:180:70:0', positive]).status, 0)
  const negative = join(folder, 'otra.png')
  ppm(join(folder, 'otra.ppm'), 180, 180, (x, y) => [(x * 255) / 180, (y * 255) / 180, ((x + y) * 255) / 360])
  assert.equal(ffmpeg(['-i', join(folder, 'otra.ppm'), '-frames:v', '1', negative]).status, 0)
  const check = (image: string) => {
    const file = join(folder, `revisar-${image.endsWith('recorte.png') ? 'positivo' : 'negativo'}.primecut`)
    core.newProject(file, { format: '16:9', seconds: 2 })
    call('primecut_capas', { proyecto: file, capas: [{ tipo: 'foto', nombre: 'Foto', archivo: image, x: 0.5, y: 0.5, en: 0, hasta: 2 }] })
    return call('primecut_revisar', { proyecto: file, referencia: reference }) as { hallazgos: { nivel: string; que: string }[] }
  }
  assert.ok(check(positive).hallazgos.some((h) => h.nivel === 'error' && /recorte del propio video/i.test(h.que)))
  assert.ok(!check(negative).hallazgos.some((h) => /recorte del propio video/i.test(h.que)))
})

test('el muestrario dibuja las piezas con la aplicación sin ventana', (t) => {
  try {
    renderer()
  } catch {
    return t.skip('sin aplicación compilada')
  }
  const result = call('primecut_muestrario', { piezas: ['se-orb', 'tx-swarm'], fondo: '#101014' }) as { imagenes: string[]; piezas: { tipo: string }[] }
  assert.equal(result.piezas.length, 2)
  assert.ok(existsSync(result.imagenes[0]))
})

test('un .exe que necesita el .NET del equipo no se lanza solo (obedecería a DOTNET_ROOT)', () => {
  const dotnet = join(process.env.ProgramFiles ?? 'C:\\Program Files', 'dotnet', 'dotnet.exe')
  const app = join(folder, 'app')
  mkdirSync(app, { recursive: true })
  const exe = join(app, 'Prime Cut Pro.exe')
  writeFileSync(exe, 'x')
  const before = process.env.PRIMECUT_APP
  process.env.PRIMECUT_APP = exe
  try {
    // Publicada en un solo archivo: se lanza tal cual.
    assert.deepEqual(core.appCommands()[0], [exe, []])
    // Con la carpeta en vez del programa, lo encuentra dentro; una carpeta sin él no se toma por el programa.
    process.env.PRIMECUT_APP = app
    assert.deepEqual(core.appCommands()[0], [exe, []])
    process.env.PRIMECUT_APP = folder
    assert.ok(core.appCommands().every(([program]) => program !== folder))
    process.env.PRIMECUT_APP = exe
    writeFileSync(join(app, 'Prime Cut Pro.dll'), 'x')
    writeFileSync(join(app, 'Prime Cut Pro.runtimeconfig.json'), JSON.stringify({ runtimeOptions: { frameworks: [{ name: 'Microsoft.WindowsDesktop.App', version: '10.0.0' }] } }))
    const [program, args] = core.appCommands()[0]
    if (existsSync(dotnet)) assert.deepEqual([program, args], [dotnet, [join(app, 'Prime Cut Pro.dll')]])
    else assert.equal(program, exe)
  } finally {
    if (before === undefined) delete process.env.PRIMECUT_APP
    else process.env.PRIMECUT_APP = before
  }
})

test('las claves contadas desde la capa se avisan y un efecto suelto vale como entrada', () => {
  const file = join(folder, 'relativas.primecut')
  core.newProject(file, { format: '1:1', seconds: 10 })
  const layer = { tipo: 'texto', texto: 'Hola', en: 6, hasta: 9 }
  assert.throws(() => call('primecut_capas', { proyecto: file, capas: [{ ...layer, claves: [{ en: 0, opacidad: 0 }, { en: 0.5, opacidad: 1 }] }] }), /segundos del video.*súmales 6/s)
  call('primecut_capas', { proyecto: file, capas: [{ ...layer, entrada: 'pop', claves: [{ en: 6, opacidad: 0 }, { en: 6.5, opacidad: 1 }] }] })
  assert.equal(core.load(file).items[0].title!.animIn, 'pop|all|forward')
})

test('con muchas capas, al cambiar una solo vuelven la cambiada y cómo quedan los números', () => {
  const file = join(folder, 'largo.primecut')
  core.newProject(file, { format: '16:9', seconds: 40, overwrite: true })
  type Reply = { proyecto: { totalCapas?: number; capas: { capa: number }[]; renumeradas?: string[]; quitadasEranLas?: number[] } }
  let made = {} as Reply
  for (let i = 0; i < 12; i++) made = call('primecut_agregar_texto', { proyecto: file, texto: `Texto ${i + 1}`, en: i * 2, segundos: 1.5 }) as Reply
  assert.equal(made.proyecto.totalCapas, 12)
  assert.deepEqual(made.proyecto.capas.map((l) => l.capa), [12])
  const changed = call('primecut_cambiar', { proyecto: file, capa: 5, texto: 'Otro' }) as Reply
  assert.deepEqual(changed.proyecto.capas.map((l) => l.capa), [5])
  assert.equal(changed.proyecto.renumeradas, undefined)
  const removed = call('primecut_quitar', { proyecto: file, capa: 1 }) as Reply
  assert.deepEqual(removed.proyecto.quitadasEranLas, [1])
  assert.deepEqual(removed.proyecto.renumeradas, ['2-12 → 1-11'])
})

test('quitar acepta nombres y varias capas de una vez, sin descuadrar la numeración', () => {
  const file = join(folder, 'quitar.primecut')
  call('primecut_nuevo', { proyecto: file, formato: '1:1', segundos: 4 })
  call('primecut_capas', { proyecto: file, capas: ['Uno', 'Dos', 'Tres', 'Cuatro'].map((nombre, i) => ({ tipo: 'texto', texto: nombre, nombre, en: i, hasta: i + 1 })) })
  const removed = call('primecut_quitar', { proyecto: file, capas: ['Uno', 3] }) as { quitadas: string[] }
  assert.deepEqual(removed.quitadas.sort(), ['Tres', 'Uno'])
  assert.equal((call('primecut_ver', { proyecto: file }) as { capas: unknown[] }).capas.length, 2)
  assert.throws(() => call('primecut_quitar', { proyecto: file, capa: 'Nada' }), /No hay ninguna capa/)
})

test('una letra propia se importa, sale en el catálogo y vale en un texto', () => {
  const previous = process.env.PRIMECUT_FONTS
  process.env.PRIMECUT_FONTS = join(folder, 'letras-propias')
  try {
    const font = join(folder, 'Mi Letra Bold.ttf')
    // Cabecera TrueType: la importación valida el tipo; el nombre y el peso salen del archivo.
    writeFileSync(font, Buffer.from([0, 1, 0, 0, 0, 0, 0, 0]))
    const made = call('primecut_biblioteca', { accion: 'importarLetra', archivo: font }) as { fuente: string; letra: { name: string; weight: number } }
    assert.match(made.fuente, /^own:[a-f0-9]{16}:700:Mi Letra Bold$/)
    assert.equal(made.letra.name, 'Mi Letra Bold')
    assert.equal(made.letra.weight, 700)

    const catalog = call('primecut_catalogo', { que: 'fuentes', buscar: 'Mi Letra' }) as { total: number; fuentes: { fuente: string }[] }
    assert.ok(catalog.total >= 1)
    assert.ok(catalog.fuentes.some((f) => f.fuente === made.fuente), 'sale en el catálogo de fuentes')

    const file = join(folder, 'letra.primecut')
    core.newProject(file, { format: '16:9', seconds: 2 })
    call('primecut_capas', { proyecto: file, capas: [{ tipo: 'texto', texto: 'Hola', fuente: made.fuente, en: 0, hasta: 2 }] })
    assert.equal(core.load(file).items[0].title!.font, made.fuente)
  } finally {
    if (previous === undefined) delete process.env.PRIMECUT_FONTS
    else process.env.PRIMECUT_FONTS = previous
  }
})

test('las letras instaladas salen en el catálogo y las que no están se rechazan con parecidas', () => {
  const previous = process.env.PRIMECUT_SYSTEM_FONTS
  process.env.PRIMECUT_SYSTEM_FONTS = JSON.stringify([
    { name: 'Arial', weights: [400, 700], italic: true },
    { name: 'Segoe UI', weights: [400, 600], italic: false },
  ])
  resetSystemFonts()
  try {
    const catalog = call('primecut_catalogo', { que: 'fuentes', buscar: 'Arial' }) as { total: number; fuentes: { fuente: string; pesos?: number[]; cursiva?: boolean }[] }
    assert.ok(catalog.total >= 2)
    assert.deepEqual(catalog.fuentes.find((f) => f.fuente === 'sys:Arial')?.pesos, [400, 700])

    // Las de los proyectos listos van primero, con cuáles la usan, y cada familia una vez. Una de Windows que usa
    // un proyecto pero este equipo no tiene («Segoe UI Symbol» aquí) no sale: se rechazaría al usarla.
    type Letra = { fuente: string; grupo?: string; proyectos?: string[]; pesosUsados?: number[] }
    const every = (call('primecut_catalogo', { que: 'fuentes', completo: true, limite: 5000 }) as { fuentes: Letra[] }).fuentes
    const rest = every.findIndex((f) => f.grupo !== 'De los proyectos')
    assert.ok(rest > 3 && every.slice(rest).every((f) => f.grupo !== 'De los proyectos'), 'las de los proyectos, primero y juntas')
    const poppins = every.find((f) => f.fuente.startsWith('web:poppins:'))
    assert.ok(poppins?.grupo === 'De los proyectos' && poppins.proyectos!.length >= 2 && poppins.pesosUsados!.includes(700), JSON.stringify(poppins))
    assert.ok(!every.some((f) => f.fuente === 'sys:Segoe UI Symbol'))
    assert.equal(every.filter((f) => f.fuente === 'inter').length, 1, 'la de la aplicación que usa un proyecto no se repite')

    const file = join(folder, 'instaladas.primecut')
    core.newProject(file, { format: '16:9', seconds: 2 })
    call('primecut_capas', { proyecto: file, capas: [{ tipo: 'texto', texto: 'Hola', fuente: 'sys:Arial', peso: 700, en: 0, hasta: 2 }] })
    assert.equal(core.load(file).items[0].title!.font, 'sys:Arial')
    assert.throws(
      () => call('primecut_capas', { proyecto: file, capas: [{ tipo: 'texto', texto: 'Hola', fuente: 'sys:Arial Narow', en: 0, hasta: 2 }] }),
      /Arial Narow[\s\S]*Parecidas: «Arial»/,
    )
    assert.throws(
      () => call('primecut_capas', { proyecto: file, capas: [{ tipo: 'texto', texto: 'Hola', fuente: 'sys:Arial', peso: 500, en: 0, hasta: 2 }] }),
      /400, 700/,
    )
    assert.throws(
      () => call('primecut_capas', { proyecto: file, capas: [{ tipo: 'texto', texto: 'Hola', fuente: 'sys:Segoe UI', cursiva: true, en: 0, hasta: 2 }] }),
      /cursiva/,
    )
  } finally {
    if (previous === undefined) delete process.env.PRIMECUT_SYSTEM_FONTS
    else process.env.PRIMECUT_SYSTEM_FONTS = previous
    resetSystemFonts()
  }
})

test('un icono pequeño sigue siendo de línea y un tamaño fijo manda sobre su animación', () => {
  const file = join(folder, 'iconos.primecut')
  call('primecut_nuevo', { proyecto: file, formato: '1:1', segundos: 3 })
  call('primecut_capas', { proyecto: file, capas: [{ tipo: 'forma', nombre: 'Dibujo', puntos: [[-0.5, 0], [0.5, 0.2], [0, 0.5]], ancho: 0.4, alto: 0.1, en: 0, hasta: 3, animar: { ancho: [[0, 0.1], [1, 0.4]], alto: [[0, 0.02], [1, 0.1]] } }] })
  const edited = call('primecut_capas', { proyecto: file, capas: [{ editar: 'Dibujo', forma: 'icon-phone', ancho: 0.05 }] }) as { aviso?: string }
  assert.match(edited.aviso ?? '', /manda el valor fijo/)
  const icon = call('primecut_ver', { proyecto: file, capa: 'Dibujo' }) as { ancho: number; alto: number; grosor: number; vacia?: boolean; animar?: Record<string, unknown> }
  assert.equal(icon.ancho, 0.05)
  assert.equal(icon.alto, 0.05)
  assert.ok(Math.abs(icon.grosor / icon.ancho - 2 / 24) < 0.005, String(icon.grosor))
  assert.equal(icon.vacia, true)
  assert.equal(icon.animar?.ancho, undefined)
  call('primecut_capas', { proyecto: file, capas: [{ editar: 'Dibujo', ancho: 0.1, alto: 0.1 }] })
  const several = call('primecut_ver', { proyecto: file, capas: ['Dibujo'] }) as { capas: { grosor: number }[] }
  assert.ok(Math.abs(several.capas[0].grosor - icon.grosor * 2) < 1e-4)
  call('primecut_capas', { proyecto: file, capas: [{ editar: 'Dibujo', forma: 'rect' }] })
  const square = call('primecut_ver', { proyecto: file, capa: 'Dibujo' }) as { forma: string; puntos?: unknown }
  assert.equal(square.forma, 'rect')
  assert.equal(square.puntos, undefined)
})

test('al cambiar los tiempos de una capa no salta arriba del todo, y borrar lo medido de una pieza avisa', () => {
  const file = join(folder, 'orden.primecut')
  call('primecut_nuevo', { proyecto: file, formato: '1:1', segundos: 8 })
  const forma = (nombre: string, en: number, hasta: number, pista: number) => ({ tipo: 'forma', nombre, en, hasta, pista })
  call('primecut_capas', { proyecto: file, capas: [forma('Fondo A', 0, 3, 1), forma('Fondo B', 3, 6, 1), forma('Delante', 0, 8, 2)] })
  const lane = (nombre: string) => core.load(file).items.find((i) => i.name === nombre)!.lane
  // Empieza antes y pisa a la anterior: queda encima de ella y debajo de lo que ya tenía delante.
  call('primecut_capas', { proyecto: file, capas: [{ editar: 'Fondo B', en: 2, hasta: 6 }] })
  assert.ok(lane('Fondo A') < lane('Fondo B') && lane('Fondo B') < lane('Delante'), [lane('Fondo A'), lane('Fondo B'), lane('Delante')].join(' '))
  call('primecut_capas', { proyecto: file, capas: [{ editar: 'Fondo B', en: 3, hasta: 6 }, forma('Fondo C', 6, 8, 1)] })
  // Se alarga sobre la siguiente: queda debajo de ella.
  call('primecut_capas', { proyecto: file, capas: [{ editar: 'Fondo A', en: 0, hasta: 4 }] })
  assert.ok(lane('Fondo A') < lane('Delante'))
  call('primecut_capas', { proyecto: file, capas: [{ editar: 'Fondo C', en: 5, hasta: 8 }] })
  assert.ok(lane('Fondo C') < lane('Delante'))
  call('primecut_capas', { proyecto: file, capas: [{ tipo: 'pieza', nombre: 'Puntos', pieza: 'nv-dotfield', diseno: 'malla', segundoTexto: 'n 0 ' + 'ABAa'.repeat(100), en: 0, hasta: 3 }] })
  const erased = call('primecut_capas', { proyecto: file, capas: [{ editar: 'Puntos', segundoTexto: '' }] }) as { aviso?: string }
  assert.match(erased.aviso ?? '', /lo medido del video/)
})

test('si al editar cambia la numeración de las capas, se avisa', () => {
  const file = join(folder, 'numeros.primecut')
  call('primecut_nuevo', { proyecto: file, formato: '1:1', segundos: 6 })
  call('primecut_capas', { proyecto: file, capas: [{ tipo: 'forma', nombre: 'Una', en: 0, hasta: 2 }, { tipo: 'forma', nombre: 'Dos', en: 1, hasta: 3 }] })
  const still = call('primecut_capas', { proyecto: file, capas: [{ editar: 'Una', color: '#ff0000' }] }) as { aviso?: string }
  assert.doesNotMatch(still.aviso ?? '', /cambiado de número/)
  const moved = call('primecut_capas', { proyecto: file, capas: [{ editar: 'Una', en: 4, hasta: 6 }] }) as { aviso?: string }
  assert.match(moved.aviso ?? '', /cambiado de número/)
})

test('los nombres que enseña la guía «tecnicas» existen: piezas, animaciones, efectos, recorridos y transiciones', () => {
  // Si alguien renombra una pieza o un efecto, la guía se quedaría enseñando nombres que se rechazan.
  const guide = readFileSync(join(import.meta.dirname, 'skills', 'primecut', 'tecnicas.md'), 'utf8')
  const pieces = ['low-bar', 'low-box', 'low-line', 'low-glass', 'low-tag', 'pn-logo', 'mf-logo', 'mo-logoburst', 'logo', 'ct-logo', 'cta', 'counter', 'mo-odometer', 'progress', 'wf-progress', 'underline', 'mo-marker', 'sub-subrayado', 'sub-one', 'sub-karaoke', 'sub-build', 'sub-viral', 'fx-emitter', 'dots', 'nv-dotfield', 'bubbles', 'bg-dotgrid']
  const entries = ['pop-word', 'up-word', 'type', 'step|char|forward', 'scramble', 'flicker', 'stamp', 'glitch', 'back-up']
  const effects = ['Zoom de impacto', 'Glitch', 'Colores separados', 'Flash', 'Golpe de luz', 'Temblor', 'Zoom con temblor', 'Centro borroso', 'Orillas borrosas']
  const transitions = ['k-whipleft', 'k-whipright', 'k-whipup', 'k-zoompunch', 'k-camflashzoom', 'k-glitch', 'k-datamosh', 'k-vhsjump', 'k-cortinaLado', 'k-persiana', 'k-shutter', 'k-lightsweepl', 'k-lightgold']
  for (const name of [...pieces, ...entries, ...transitions, 'blur-up', 'rise', 'r-in-bounce', 'r-shake', 'a-moved', 'a-dolly'])
    assert.ok(guide.includes(`\`${name}\``) || guide.includes(`"${name}"`), `la guía ya no nombra ${name}`)
  for (const name of effects) assert.ok(guide.includes(`«${name}»`), `la guía ya no nombra «${name}»`)
  const known = JSON.stringify(call('primecut_catalogo', { que: 'transiciones', completo: true }))
  for (const id of transitions) assert.ok(known.includes(`"${id}"`), `no existe la transición ${id}`)
  const file = join(folder, 'tecnicas.primecut')
  call('primecut_nuevo', { proyecto: file, formato: '9:16', segundos: 2 })
  const span = { en: 0, hasta: 2 }
  const capas = [
    { tipo: 'forma', nombre: 'Barra', ...span, forma: 'rect', ancho: 0.4, alto: 0.05, valores: { anclaX: -0.3556 }, animar: { escalaX: [[0, 0.05], [1, 1]] } },
    ...entries.map((entrada) => ({ tipo: 'texto', ...span, texto: 'Uno dos', entrada })),
    { tipo: 'texto', ...span, texto: 'Uno dos', entrada: { efecto: 'blur-up', por: 'palabra' }, salida: { efecto: 'rise', por: 'linea' } },
    { tipo: 'texto', ...span, texto: '120', cifras: true, enfasis: 'heartbeat', enfasisEn: 1, ajustes: { entrada: { escalonado: 0.08 } } },
    { tipo: 'texto', ...span, texto: 'Uno', enfasis: 'pulse', animar: { espaciado: [[0, 0.4], [1.5, 0.05, [0.16, 1, 0.3, 1]]] } },
    { tipo: 'texto', ...span, texto: 'Dos', enfasis: 'shake', mascara: { forma: 'rect', ancho: 1, alto: 0.3 }, animar: { mascaraAncho: [[0, 0], [1, 1]] } },
    { tipo: 'forma', ...span, forma: 'rect', ancho: 0.01, alto: 0.06, bucle: 'blink', trayecto: 'r-in-bounce' },
    { tipo: 'forma', ...span, forma: 'circle', ancho: 0.2, alto: 0.2, vacia: true, trayecto: 'r-shake', curva: 'vuelve', animar: { recorteFin: [[0, 0], [1, 1]] } },
    { tipo: 'forma', ...span, forma: 'rect', ancho: 0.2, alto: 0.2, sigue: 'Barra', curva: 'muelle', orientar: true, claves: [{ en: 0, x: 0.3 }, { en: 0.5, x: 0.7, recorrido: 'curva', bezier: [0.34, 1.56, 0.64, 1] }] },
    { tipo: 'ajuste', en: 0, hasta: 0.5, efectos: [{ efecto: 'a-moved', fuerza: 1 }], animar: { 'fuerza:a-moved': [[0, 0], [0.25, 1], [0.5, 0]] } },
    { tipo: 'ajuste', en: 0.5, hasta: 1, efectos: [{ efecto: 'a-dolly', fuerza: 1 }] },
    { tipo: 'ajuste', en: 1, hasta: 2, efectos: effects },
    ...pieces.map((pieza) => ({ tipo: 'pieza', ...span, pieza })),
  ]
  const probado = call('primecut_capas', { proyecto: file, capas, probar: true }) as { creadas: number; probado?: boolean }
  assert.equal(probado.probado, true)
  assert.equal(probado.creadas, capas.length)
})
