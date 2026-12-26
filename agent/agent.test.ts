import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { read } from './cli.ts'
import * as core from './core.ts'
import { handle } from './mcp.ts'
import { toolsForList } from './mcp-compact.ts'
import { specOf } from './layers.ts'
import { EDITORS, editorConfig, GUIDE_NAMES, guide, setup } from './setup.ts'
import { group } from '../ui/src/model/compound.ts'
import { applyMine } from '../ui/src/model/minelib.ts'
import { emptyLibrary } from '../ui/src/model/mylibrary.ts'
import { probarPieza } from '../ui/src/model/ownpiece.ts'
import { crc32, directory, localHeader } from '../ui/src/model/zip.ts'
import { ACCIONES, merge, prepare } from './task.ts'
import { call, TOOLS } from './tools.ts'
import * as video from './video.ts'
// Las pruebas de las herramientas nuevas (medir, seguir, muestrario, catálogo compacto, anti-trampa).
import './tools-extra.test.ts'

// ---------- Lo que devuelven las herramientas (JSON que las pruebas exploran) ----------

interface ClipJson {
  media: number
  from?: number
  to?: number
  canvas?: number
}

interface ProjectJson {
  media: string[]
  clips: ClipJson[]
  version?: number
  fps?: number
  resolution?: number
  format?: string
}

interface LibraryJson {
  version?: number
  elementos: unknown
  proyectos: { data: { media: string[] } }[]
}

interface EditorEstado {
  id: string
  instalado: boolean
  conectado: boolean
}

interface McpContent {
  type?: string
  text?: string
}

interface McpAnswer {
  result?: { protocolVersion?: string; isError?: boolean; tools?: unknown[]; content?: McpContent[]; serverInfo?: { name?: string } }
  error?: { code?: number }
}

interface CapasHechas {
  creadas: number
  capas: number
  pistaMasAlta: number
  segundos: number
}

interface ClaveVista {
  en: number
  x?: number
}

/** Una capa contada por primecut_ver. */
interface VistaCapa {
  capa?: number
  tipo?: string
  texto?: string
  pieza?: string
  logo?: string
  curva?: string
  claves?: ClaveVista[]
  colorClaves?: { color?: unknown }
  sigue?: string
  nombreDeCapa?: string
  compuesto?: number
  camara?: boolean | string
  nodos?: number
  lente?: string
  activa?: boolean
  tipoDeCamara?: unknown
  valores?: { lente?: number; apertura?: number }
  animar?: { profundidad?: { claves: unknown[]; curva?: string } }
}

interface VistaProyecto {
  capas: VistaCapa[]
  principal: unknown[]
}

interface PrincipalEntry {
  archivo?: string
  segundos?: number
  fondo?: boolean
}

interface AnalisisVideo {
  ancho: number
  alto: number
  audio: boolean
  cortes: number[]
  golpesDeSonido: number[]
  imagenes: string[]
}

interface ColorPunto {
  color: string
}

/** Una capa contada como se crea (specOf). */
interface SpecVista {
  animar: Record<string, unknown>
  valores: Record<string, unknown>
  claves: { recorrido?: unknown }[]
  orientar: unknown
  desenfoqueDeClaves?: boolean | number
  figuraClaves: unknown[][]
  animadores: { por?: string; cuando?: string; repetir: { forma?: string } }[]
  entrada: string
  bucle: string
  peso: number
  ajustes: unknown
  anclaje: string
  alineacion: string
  izquierda?: number
  x?: number
  sinTinte?: boolean
  cifras?: number
}

interface AnimadoresCatalogo {
  numeros: string[]
  unidades: string[]
  ondas: string[]
}

interface AnimacionesCatalogo {
  efectos: { editableConNumeros?: boolean }[]
}

interface BibliotecaCatalogo {
  elementos: { elemento: string; capas: number; grupo?: string }[]
  textos: { estiloDeProyecto: string }[]
  estilosDeDosTextos: { estiloDeDosTextos: string }[]
  estilosDeTextoPropios: { estiloDeProyecto: string; fusion?: string }[]
  estilosPropios: { estiloDeDosTextos: string }[]
}

interface CamarasCatalogo {
  tipos: { id: string }[]
  lentes: { lente: number }[]
  movimientos: { id: string }[]
  profundidadDeCampo: { id: string }[]
  propiedades: { propiedad: string }[]
  reglas: string
}

interface MaterialesCatalogo {
  hechos: { material: string }[]
}

interface FiltrosCatalogo {
  efectos: { lista: string[] }
}

interface Recorrido {
  trayecto: string
  grupo?: string
  id?: string
}

interface Curva {
  curva: string
}

interface Plantilla {
  id: string
}

interface SubtitulosCatalogo {
  resultado?: SubtitulosCatalogo
  plantillas?: { id: string; tipo: string; grupo: string }[]
}

interface PiezaResultado {
  disenos: unknown[]
  ladoDelIcono: string
  fuente: string | null
}

interface Guia {
  guia: string
  crear: string
  estandares: string
  lecciones: string
  ampliar: string
  piezas: string
  formato: string
}

interface ReferenciaResultado {
  oscura: boolean
  paleta: { porcentaje: number }[]
  degradado: { diseno: string; porque?: string; material: { tipo: string } }
  acento: string
  guardado: { guardado: { material: string } }
}

interface ResultadoBiblioteca {
  enLaAplicacion: string
  materiales: { material: string }[]
  guardado: { material?: string; efecto?: string; foto?: string; estiloDeDosTextos?: string; animado?: boolean; trayecto?: string; elemento?: string; grupo?: string; fusion?: string }
  estilosDeTextos: { estiloDeDosTextos: string }[]
  transiciones: { elemento: string }[]
  efectos: { nombre: string }[]
  efectosNuevos: unknown[]
  fotos: { foto: string; kb: number }[]
  medios: { tipo?: string; enElEquipo?: boolean; medio: string }[]
  archivosDelPaquete: number
  archivos: number
  sinArchivo: unknown[]
  importado: string
  aviso: string
  mb: number
  contiene: string
  plantillas: unknown[]
  resumen: string
}

interface MarcaResultado {
  colores: unknown[]
  fuente?: string
  tono?: string
  marcas: unknown[]
  cambiado: { textos: number }
}

interface Estimacion {
  estimacionSegundos: { desde: number; hasta: number }
  lasMasCaras: { capa: number }[]
}

interface LoteFallo {
  error: string
}

interface Hallazgo {
  que: string
  arreglo: string
  nivel: string
}

interface Revision {
  aprobado: boolean
  hallazgos: Hallazgo[]
}

interface VersionesResultado {
  versiones: { etiqueta?: string }[]
  capasAñadidas: { nombre: string }[]
  capasCambiadas: { cambios: { texto: string[] } }[]
  restaurada: boolean
}

interface VariantesResultado {
  versiones: number
  archivos: { archivo: string }[]
}

interface SinFondo {
  activo: boolean
  contraer: number
  plumado: number
  halo: number
}

interface QuitarFondoResultado {
  clips: { analizado: boolean; principal: number }[]
  estado: { clips: { sinFondo: SinFondo }[] }
}

interface PaqueteResultado {
  archivos: number
  faltan: unknown[]
  bytes: number
  proyecto: string
  carpeta: string
}

const spec = (s: core.Session, number_: number): SpecVista => specOf(s, number_) as unknown as SpecVista
const json = <T>(text: string): T => JSON.parse(text) as T
const biblioteca = (args: Record<string, unknown>): ResultadoBiblioteca => call('primecut_biblioteca', args) as ResultadoBiblioteca
const paquete = (args: Record<string, unknown>): PaqueteResultado => call('primecut_paquete', args) as PaqueteResultado
const montada = (args: Record<string, unknown>): { sinArchivo?: unknown } => call('primecut_desde_plantilla', args) as { sinArchivo?: unknown }

const folder = mkdtempSync(join(tmpdir(), 'primecut-agente-'))
const library = join(folder, 'sonidos')
process.env.PRIMECUT_SOUNDS = library
after(() => rmSync(folder, { recursive: true, force: true, maxRetries: 60, retryDelay: 500 }))

const logo = join(folder, 'logo.svg')
writeFileSync(logo, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>')
const project = join(folder, 'demo.primecut')

test('un proyecto nuevo trae su fondo negro por defecto, sin ningún archivo, y no pisa otro', () => {
  const s = core.newProject(project, { format: '9:16', seconds: 6 })
  assert.equal(core.seconds(s), 6)
  // El fondo no es un archivo: ni se escribe un «Base 9x16.png» ni el proyecto lo nombra.
  assert.deepEqual(readdirSync(folder).filter((f) => /^Base /.test(f)), [])
  const saved = json<ProjectJson>(readFileSync(project, 'utf8'))
  assert.deepEqual(saved.media, [])
  assert.deepEqual(saved.clips.map((c) => [c.media, c.to, c.canvas]), [[-1, 6, 6]])
  // Se ve como «fondo» en la lista de la pista principal.
  const seen = core.describe(core.load(project))
  assert.deepEqual(seen.principal, [{ en: 0, segundos: 6, fondo: true, archivo: '(fondo negro)' }])
  assert.deepEqual(seen.faltan, [])
  assert.throws(() => core.newProject(project), /Ya existe/)
  assert.throws(() => core.newProject(join(folder, 'otro.txt')), /primecut/)
  assert.throws(() => core.newProject(join(folder, 'b.primecut'), { format: '3:2' }), /Formato/)
})

test('añadir, cambiar y quitar capas se guarda y se vuelve a leer', () => {
  call('primecut_agregar_pieza', { proyecto: project, tipo: 'nt-stack', en: 1, segundos: 4, app: 'mensajes' })
  call('primecut_agregar_pieza', { proyecto: project, tipo: 'dk-sign', en: 5, segundos: 3, texto: 'Mi marca' })
  call('primecut_agregar_texto', { proyecto: project, texto: 'Hola\nmundo', en: 0, segundos: 2 })
  call('primecut_logo', { proyecto: project, logo })
  let seen = core.describe(core.load(project))
  assert.equal(seen.formato, '9:16')
  // El lienzo se alargó hasta la última pieza.
  assert.equal(seen.segundos, 8)
  assert.deepEqual((seen.capas as unknown as VistaCapa[]).map((c) => c.pieza ?? c.texto), ['Hola\nmundo', 'nt-stack', 'dk-sign'])
  assert.equal((seen.capas as unknown as VistaCapa[])[2].logo, 'logo.svg')
  assert.deepEqual(seen.faltan, [])

  call('primecut_cambiar', { proyecto: project, capa: 2, en: 2, colores: ['#ff0000'], filtro: 'Noir' })
  call('primecut_quitar', { proyecto: project, capa: 1 })
  seen = core.describe(core.load(project))
  assert.equal(seen.capas.length, 2)
  assert.equal(seen.capas[0].en, 2)
  const saved = core.load(project).items.find((i) => i.title?.graphic?.kind === 'nt-stack')!
  assert.deepEqual(saved.title!.graphic!.colors, ['#ff0000'])
  assert.equal(saved.filter?.id, 'noir')
  // El logo se guarda por su posición en la lista de archivos y vuelve a ser la ruta.
  assert.equal(core.load(project).items.find((i) => i.title?.graphic?.kind === 'dk-sign')!.title!.graphic!.logo, logo)
})

test('lo que no existe se dice claro y no cambia el archivo', () => {
  const before = readFileSync(project, 'utf8')
  assert.throws(() => call('primecut_agregar_pieza', { proyecto: project, tipo: 'no-existe' }), /No existe la pieza/)
  assert.throws(() => call('primecut_cambiar', { proyecto: project, capa: 9, en: 1 }), /No hay capa 9/)
  assert.throws(() => call('primecut_cambiar', { proyecto: project, capa: 1, colores: ['rojo'] }), /Color no válido/)
  // Nunca se supone el proyecto (podría tocar otro), pero el error dice con cuál se trabajaba.
  call('primecut_ver', { proyecto: project })
  assert.throws(() => call('primecut_ver', {}), (e: Error) => e.message.startsWith('Falta «proyecto»') && e.message.includes(`«${project}»`))
  assert.throws(() => call('primecut_ver', { proyecto: project, otra: 1 }), /no tiene el dato/)
  assert.throws(() => call('primecut_duracion', { proyecto: project, segundos: 'diez' }), /tiene que ser un número/)
  assert.equal(readFileSync(project, 'utf8'), before)
})

test('una plantilla se monta entera y avisa del audio que falta', () => {
  const made = core.fromTemplate('swiss', join(folder, 'suiza.primecut'))
  assert.equal(core.seconds(made.session), 13.933)
  assert.equal(core.load(made.session.file).items.length, 4)
  // El audio original va en el repositorio, aunque tu biblioteca esté vacía.
  assert.deepEqual(made.sinAudio, [])
  assert.ok(core.load(made.session.file).media.some((m) => m.includes('audios-plantillas')))
  assert.throws(() => core.fromTemplate('nada', join(folder, 'n.primecut')), /No existe la plantilla/)
  // Todas las plantillas se pueden montar.
  for (const ready of core.readyProjects()) core.fromTemplate(ready.id, join(folder, `p-${ready.id}.primecut`))
})

test('el catálogo se busca por palabras y grupo', () => {
  assert.ok(core.catalog('cristal reproductor').piezas.some((p) => p.tipo === 'lg-player'))
  assert.ok(core.catalog('', 'Notificaciones', 100).total >= 20)
  assert.equal(core.pieceInfo('dk-sign').logo, true)
})

test('las capas se crean y se cambian con todas sus propiedades', () => {
  const path = join(folder, 'capas.primecut')
  core.newProject(path, { format: '4:5', seconds: 3 })
  const made = call('primecut_capas', {
    proyecto: path,
    capas: [
      { tipo: 'forma', nombre: 'Fondo', en: 0, hasta: 3, ancho: 0.82, alto: 1.02, color: '#101010' },
      {
        tipo: 'texto', nombre: 'Título', en: 1, hasta: 3, texto: 'Hola', letra: 0.08, x: 0.4, y: 0.45, entrada: 'fade-word',
        claves: [{ en: 1, x: 0.2, opacidad: 0 }, { en: 1.5, x: 0.4, opacidad: 1 }, { en: 2, escala: 1.2 }], curva: 'frena',
        propiedades: { resplandor: { color: '#ffffff', alcance: 0.01 } }, colorClaves: { color: [[1, '#ff0000'], [2, '#ffffff']] },
      },
      { tipo: 'forma', nombre: 'Foto', en: 1, hasta: 3, forma: 'circle', ancho: 0.2, alto: 0.2, foto: 'muestra:lago-montana', propiedadClaves: { desenfoque: [[1, 0.02], [1.5, 0]] } },
      { tipo: 'ajuste', nombre: 'Ajuste', en: 2, hasta: 4, propiedades: { brillo: 0.2 } },
    ],
  }) as CapasHechas
  assert.deepEqual([made.creadas, made.capas, made.pistaMasAlta, made.segundos], [4, 4, 4, 4])
  const read_ = () => core.load(path).items
  const title = () => read_().find((i) => i.name === 'Título')!
  // Los segundos de las claves son los del video; dentro se guardan desde que entra la capa.
  assert.deepEqual(title().keys!.map((k) => [k.at, k.x, k.opacity, k.zoom]), [[0, -0.2, 0, 1], [0.5, 0, 1, 1], [1, 0, 1, 1.2]])
  assert.equal(title().keyEase, 'brake')
  assert.equal(title().title!.fx!.glow!.strength, 2)
  // Contada con las mismas palabras.
  const number = core.ordered(core.load(path)).findIndex((i) => i.name === 'Título') + 1
  const seen = call('primecut_ver', { proyecto: path, capa: number }) as VistaCapa
  assert.deepEqual([seen.tipo, seen.texto, seen.curva, seen.claves![0].en, seen.claves![0].x], ['texto', 'Hola', 'frena', 1, 0.2])
  assert.deepEqual(seen.colorClaves!.color, [[1, '#ff0000'], [2, '#ffffff']])

  // Cambiar una cosa deja las demás.
  call('primecut_capas', { proyecto: path, capas: [{ editar: 'Título', y: 0.3, colorClaves: { resplandor: [[1, '#00ff00']] } }] })
  assert.equal(title().title!.y, 0.3)
  assert.equal(title().title!.text, 'Hola')
  assert.deepEqual(Object.keys(title().title!.colorKeys!).sort(), ['color', 'glow.color'])
  assert.equal(title().keys!.length, 3)
  assert.throws(() => call('primecut_capas', { proyecto: path, capas: [{ editar: 'Título', escala: 2 }] }), /está animada/)

  // La letra de Google Fonts (`web:…`) vale en los textos, como en las máscaras.
  call('primecut_capas', { proyecto: path, capas: [{ tipo: 'texto', nombre: 'Letra web', en: 1, hasta: 2, texto: 'Hola', fuente: 'web:inter:latin:400-600:Inter' }] })
  assert.equal(read_().find((i) => i.name === 'Letra web')!.title!.font, 'web:inter:latin:400-600:Inter')
  call('primecut_capas', { proyecto: path, capas: [{ editar: 'Letra web', quitar: true }] })

  // La pieza «icon» deja elegir su icono (Lucide) con «icono».
  call('primecut_capas', { proyecto: path, capas: [{ tipo: 'pieza', nombre: 'Sobre', en: 1, hasta: 2, pieza: 'icon', icono: 'mail' }] })
  assert.equal(read_().find((i) => i.name === 'Sobre')!.title!.graphic!.icon, 'mail')
  call('primecut_capas', { proyecto: path, capas: [{ editar: 'Sobre', quitar: true }] })

  // Sin «tipo», si lo deja claro su dato propio («forma», «pieza» o solo «texto»): DeepSeek lo olvidaba y repetía la
  // lista entera. Con «archivo», o con «forma» y «pieza» a la vez, se sigue preguntando.
  call('primecut_capas', {
    proyecto: path,
    capas: [
      { nombre: 'Sin tipo forma', en: 1, hasta: 2, forma: 'rect', ancho: 0.2, alto: 0.1 },
      { nombre: 'Sin tipo pieza', en: 1, hasta: 2, pieza: 'icon', icono: 'mail' },
      { nombre: 'Sin tipo texto', en: 1, hasta: 2, texto: 'Hola' },
    ],
  })
  const untyped = (name: string) => read_().find((i) => i.name === name)!.title!
  assert.equal(untyped('Sin tipo forma').shape!.kind, 'rect')
  assert.equal(untyped('Sin tipo pieza').graphic!.icon, 'mail')
  assert.deepEqual([untyped('Sin tipo texto').text, untyped('Sin tipo texto').shape, untyped('Sin tipo texto').graphic], ['Hola', undefined, undefined])
  assert.throws(() => call('primecut_capas', { proyecto: path, capas: [{ en: 1, hasta: 2, archivo: 'foto.jpg' }] }), /Di el «tipo»/)
  assert.throws(() => call('primecut_capas', { proyecto: path, capas: [{ en: 1, hasta: 2, forma: 'rect', pieza: 'icon' }] }), /Di el «tipo»/)
  call('primecut_capas', { proyecto: path, capas: ['Sin tipo forma', 'Sin tipo pieza', 'Sin tipo texto'].map((editar) => ({ editar, quitar: true })) })

  // Un fallo en la lista no cambia nada.
  const before = readFileSync(path, 'utf8')
  assert.throws(() => call('primecut_capas', { proyecto: path, capas: [{ editar: 'Fondo', quitar: true }, { tipo: 'forma', en: 0, hasta: 1, forma: 'nada' }] }), /No existe la forma/)
  assert.throws(() => call('primecut_capas', { proyecto: path, capas: [{ tipo: 'texto', en: 0, hasta: 1, texto: 'x', ancho: 1 }] }), /no tiene «ancho»/)
  assert.throws(() => call('primecut_capas', { proyecto: path, capas: Array.from({ length: 70 }, () => ({ tipo: 'forma', en: 0, hasta: 1 })) }), /No caben/)
  assert.equal(readFileSync(path, 'utf8'), before)

  call('primecut_capas', { proyecto: path, capas: [{ editar: 'Fondo', quitar: true }] })
  call('primecut_ajustes', { proyecto: path, fps: 30, resolucion: 1080, formato: '9:16' })
  const data = json<ProjectJson>(readFileSync(path, 'utf8'))
  assert.deepEqual([data.fps, data.resolution, data.format, read_().length], [30, 1080, '9:16', 3])
  assert.deepEqual(core.describe(core.load(path)).faltan, [])
})

test('materiales y lo que la interfaz hace con un clip también se pueden pedir', () => {
  const path = join(folder, 'clips.primecut')
  core.newProject(path, { format: '16:9', seconds: 2 })
  const photo = join(folder, 'foto.png')
  writeFileSync(photo, core.blackPng(64, 36))
  call('primecut_agregar_medio', { proyecto: path, archivo: photo, donde: 'principal', segundos: 2 })
  call('primecut_agregar_medio', { proyecto: path, archivo: photo, donde: 'principal', segundos: 2 })
  call('primecut_capas', {
    proyecto: path,
    capas: [
      { principal: 2, transicion: { tipo: 'fade', segundos: 0.5 }, correccion: { exposicion: 0.3 }, croma: { color: '#00ff00' }, mascara: { forma: 'heart', difuminado: 20 }, fusion: 'screen' },
      { tipo: 'texto', nombre: 'Oro', en: 0, hasta: 2, texto: 'ORO', material: { acabado: 'oro', movimiento: 0.5 }, subtitulo: true },
      { tipo: 'forma', nombre: 'Gota', en: 0, hasta: 2, forma: 'circle', ancho: 0.3, alto: 0.3, material: { tipo: 'liquido', refraccion: 0.06 } },
    ],
  })
  const s = core.load(path)
  const clip = s.clips[1]
  assert.deepEqual([clip.transition, clip.color?.exposure, clip.chroma?.color, clip.mask?.shape, clip.blend], [{ id: 'fade', duration: 0.5 }, 0.3, '#00ff00', 'heart', 'screen'])
  const gold = s.items.find((i) => i.name === 'Oro')!.title!
  assert.deepEqual([gold.material!.kind, gold.material!.tint, gold.material!.speed, gold.subtitle], ['metal', '#ffcb5c', 0.5, true])
  assert.equal(s.items.find((i) => i.name === 'Gota')!.title!.material!.refraction, 0.06)

  // Cambiar un ajuste del material deja los demás; vacío lo quita.
  call('primecut_capas', { proyecto: path, capas: [{ editar: 'Oro', material: { reflejos: 1.5 } }, { tipo: 'forma', nombre: 'Azul', en: 0, hasta: 2, forma: 'rect', material: { diseno: 'cupula-azul', movimiento: 0 } }, { editar: 'Gota', material: null }, { principal: 2, transicion: null, segundos: 1 }] })
  const after = core.load(path)
  assert.deepEqual([after.items.find((i) => i.name === 'Oro')!.title!.material!.speed, after.items.find((i) => i.name === 'Oro')!.title!.material!.shine], [0.5, 1.5])
  assert.equal(after.items.find((i) => i.name === 'Gota')!.title!.material, undefined)

  // Máscaras de texto, libres y varias.
  call('primecut_capas', { proyecto: path, capas: [{ principal: 1, mascara: { texto: 'HOLA', fuente: 'impact', mas: [{ puntos: [[-0.5, -0.5], [0.5, -0.5], [0, 0.5]], suave: true, modo: 'subtract' }] } }] })
  const masked = core.load(path).clips[0].mask!
  assert.deepEqual([masked.shape, masked.text, masked.font, masked.more![0].shape, masked.more![0].mode, masked.more![0].points!.length], ['text', 'HOLA', 'impact', 'free', 'subtract', 3])
  assert.throws(() => call('primecut_capas', { proyecto: path, capas: [{ principal: 1, mascara: { puntos: [[0, 0]] } }] }), /al menos 3 puntos/)
  const blue = after.items.find((i) => i.name === 'Azul')!.title!.material!
  assert.deepEqual([blue.kind, blue.design, blue.speed], ['gradient', 'cupula-azul', 0])
  assert.deepEqual([after.clips[1].transition, after.clips[1].to - after.clips[1].from], [undefined, 1])
  assert.throws(() => call('primecut_capas', { proyecto: path, capas: [{ principal: 1, transicion: 'fade' }] }), /primer clip/)
  assert.throws(() => call('primecut_capas', { proyecto: path, capas: [{ principal: 9, volumen: 1 }] }), /No hay clip 9/)
  assert.throws(() => call('primecut_capas', { proyecto: path, capas: [{ editar: 'Oro', material: { tipo: 'madera' } }] }), /tipo de material/)

  // El material se anima y las piezas nuevas se eligen por diseño.
  call('primecut_capas', {
    proyecto: path,
    capas: [
      { editar: 'Oro', materialClaves: { relieve: [[0, 0.005], [1, 0.03]], color: [[0, '#ff0000'], [1, '#00ff00']] } },
      { tipo: 'pieza', nombre: 'Botón', en: 0, hasta: 2, pieza: 'ui-button', diseno: 'oro' },
    ],
  })
  const animated = core.load(path).items.find((i) => i.name === 'Oro')!.title!
  assert.deepEqual(animated.materialKeys!.depth!.keys, [[0, 0.005], [1, 0.03]])
  assert.deepEqual(animated.materialColors!.tint!.keys, [[0, '#ff0000'], [1, '#00ff00']])
  assert.equal(core.load(path).items.find((i) => i.name === 'Botón')!.title!.graphic!.style, 'oro')
  assert.throws(() => call('primecut_capas', { proyecto: path, capas: [{ editar: 'Botón', diseno: 'nada' }] }), /no tiene el diseño/)
  assert.ok((call('primecut_pieza', { tipo: 'ui-button' }) as PiezaResultado).disenos.length > 10)

  // Botones a medida: icono, lado y movimiento.
  call('primecut_capas', { proyecto: path, capas: [{ tipo: 'pieza', nombre: 'Llamar', en: 0, hasta: 2, pieza: 'btn-blob', texto: 'Llámanos', icono: 'mail', ladoDelIcono: 'derecha', movimientoDelIcono: 'rebota' }] })
  const call2 = core.load(path).items.find((i) => i.name === 'Llamar')!.title!
  assert.deepEqual([call2.text, call2.graphic!.icon, call2.graphic!.iconSide, call2.graphic!.move], ['Llámanos', 'mail', 'derecha', 'rebota'])
  call('primecut_capas', { proyecto: path, capas: [{ editar: 'Llamar', icono: 'none' }] })
  assert.equal(core.load(path).items.find((i) => i.name === 'Llamar')!.title!.graphic!.icon, 'none')
  assert.throws(() => call('primecut_capas', { proyecto: path, capas: [{ editar: 'Llamar', movimientoDelIcono: 'baila' }] }), /movimientoDelIcono/)
  assert.equal((call('primecut_pieza', { tipo: 'btn-blob' }) as PiezaResultado).ladoDelIcono, 'izquierda')

  // La letra de una pieza (motion graphics): del catálogo, de Google Fonts o de Windows; una que no existe se rechaza.
  call('primecut_capas', { proyecto: path, capas: [{ editar: 'Llamar', fuente: 'web:poppins:latin:400-700:Poppins' }] })
  assert.equal(core.load(path).items.find((i) => i.name === 'Llamar')!.title!.graphic!.font, 'web:poppins:latin:400-700:Poppins')
  assert.throws(() => call('primecut_capas', { proyecto: path, capas: [{ editar: 'Llamar', fuente: 'no-existe' }] }), /No existe la fuente/)
  call('primecut_capas', { proyecto: path, capas: [{ editar: 'Llamar', fuente: '' }] })
  assert.equal(core.load(path).items.find((i) => i.name === 'Llamar')!.title!.graphic!.font, undefined)

  call('primecut_ajustes', { proyecto: path, marcadores: [{ en: 1.5, nombre: 'Golpe' }] })
  assert.deepEqual(core.load(path).markers.map((m) => [m.at, m.name]), [[1.5, 'Golpe']])
  for (const que of ['materiales', 'transiciones', 'fusiones', 'mascaras', 'animacionesDeClip', 'curvasDeVelocidad']) assert.ok(call('primecut_catalogo', { que }), que)
})

test('las capas se enlazan: seguir, recortar y curvas propias', () => {
  const path = join(folder, 'enlaces.primecut')
  core.newProject(path, { format: '16:9', seconds: 4 })
  call('primecut_capas', {
    proyecto: path,
    capas: [
      // Se puede nombrar una capa que viene después en la lista.
      { tipo: 'texto', nombre: 'Rótulo', en: 0, hasta: 4, texto: 'Hola', x: 0.5, y: 0.7, sigue: 'Guía' },
      { tipo: 'forma', nombre: 'Guía', en: 0, hasta: 4, forma: 'circle', ancho: 0.2, alto: 0.2, x: 0.3, y: 0.5, claves: [{ en: 0, x: 0.3, bezier: [0.1, 0.9, 0.2, 1] }, { en: 2, x: 0.7, escala: 2 }] },
      { tipo: 'forma', nombre: 'Relleno', en: 0, hasta: 4, ancho: 1.7, alto: 1, mascaraDeCapa: { capa: 'Guía', invertir: true } },
    ],
  })
  const s = core.load(path)
  const [label, guide, filled] = ['Rótulo', 'Guía', 'Relleno'].map((n) => s.items.find((i) => i.name === n)!)
  assert.deepEqual([label.follow!.link, label.follow!.x, label.follow!.zoom], [guide.link, 0.3, 1])
  assert.deepEqual([filled.matte!.link, filled.matte!.invert], [guide.link, true])
  assert.deepEqual(guide.keys![0].curve, [0.1, 0.9, 0.2, 1])
  const number = core.ordered(s).findIndex((i) => i.name === 'Rótulo') + 1
  assert.equal((call('primecut_ver', { proyecto: path, capa: number }) as VistaCapa).sigue, 'Guía')
  assert.throws(() => call('primecut_capas', { proyecto: path, capas: [{ editar: 'Guía', sigue: 'Rótulo' }] }), /círculo/)
  call('primecut_capas', { proyecto: path, capas: [{ editar: 'Rótulo', sigue: null }, { editar: 'Relleno', mascaraDeCapa: null }] })
  const after = core.load(path)
  assert.equal(after.items.find((i) => i.name === 'Rótulo')!.follow, undefined)
  assert.equal(after.items.find((i) => i.name === 'Relleno')!.matte, undefined)
})

test('un video de referencia se analiza, y de él salen colores y audio', (t) => {
  if (spawnSync(video.tool('ffmpeg'), ['-version']).status !== 0) return t.skip('sin FFmpeg')
  const clip = join(folder, 'referencia.mp4')
  // Un segundo en rojo y otro en azul, con un pitido a mitad.
  const made = spawnSync(video.tool('ffmpeg'), ['-y', '-f', 'lavfi', '-i', 'color=red:s=320x240:d=1', '-f', 'lavfi', '-i', 'color=blue:s=320x240:d=1', '-f', 'lavfi', '-i', 'aevalsrc=if(between(t\\,1\\,1.2)\\,sin(2*PI*600*t)\\,0):d=2', '-filter_complex', '[0][1]concat=n=2[v]', '-map', '[v]', '-map', '2:a', clip])
  assert.equal(made.status, 0, made.stderr.toString().slice(-300))
  const seen = call('primecut_analizar_video', { video: clip, cuantos: 4 }) as AnalisisVideo
  assert.deepEqual([seen.ancho, seen.alto, seen.audio], [320, 240, true])
  assert.ok(Math.abs(seen.cortes[0] - 1) < 0.1, String(seen.cortes))
  assert.ok(seen.golpesDeSonido.some((h) => Math.abs(h - 1) < 0.1), String(seen.golpesDeSonido))
  assert.ok(existsSync(seen.imagenes[0]))
  const [first] = call('primecut_color', { video: clip, en: 0.2, puntos: ['0.5,0.5'] }) as ColorPunto[]
  assert.match(first.color, /^#f[0-9a-f]00/)
  const sound = call('primecut_audio_del_video', { video: clip, destino: join(folder, 'solo-audio') }) as { audio: string }
  assert.ok(existsSync(sound.audio))
  // El servidor devuelve la hoja como imagen, para que el agente la vea.
  const answer = handle({ id: 9, method: 'tools/call', params: { name: 'primecut_cuadros_video', arguments: { video: clip, segundos: [0.5, 1.5] } } }) as McpAnswer
  assert.equal(answer.result!.content![1].type, 'image')
  assert.throws(() => call('primecut_cuadros_video', { video: clip, recorte: '0.9,0,0.5,1' }), /recorte/)
})

test('la consola entiende números, listas y saltos de línea', () => {
  const tool = TOOLS.find((t) => t.name === 'primecut_cambiar')!
  assert.deepEqual(read(['a.primecut', '2', '--en=1,5', '--colores', '#fff|#000', '--texto', 'uno\\ndos'], tool, ['proyecto', 'capa']), {
    proyecto: 'a.primecut', capa: 2, en: 1.5, colores: ['#fff', '#000'], texto: 'uno\ndos',
  })
  assert.throws(() => read(['--nada', '1'], tool, []), /desconocida/)
  // Listas de números: con «|» (coma decimal), en JSON y, los cuadros, con comas o espacios.
  const compare = TOOLS.find((t) => t.name === 'primecut_comparar')!
  for (const raw of ['604,619,634', '604|619|634', '[604, 619, 634]', '604 619 634']) assert.deepEqual(read(['--cuadros', raw], compare, []), { cuadros: [604, 619, 634] }, raw)
  assert.deepEqual(read(['--segundos', '1,5|3'], compare, []), { segundos: [1.5, 3] })
  assert.deepEqual(read(['--segundos', '1,5,3'], compare, []), { segundos: [1, 5, 3] })
  assert.throws(() => read(['--cuadros', 'uno,dos'], compare, []), /no es una lista de números/)
  // Un sí o un no detrás de una opción de sí o no es su valor, no un dato suelto (antes «true» acababa en «buscar»).
  const catalog = TOOLS.find((t) => t.name === 'primecut_catalogo')!
  assert.deepEqual(read(['--que', 'transiciones', '--completo', 'true'], catalog, ['buscar']), { que: 'transiciones', completo: true })
  assert.deepEqual(read(['--completo', 'No', 'zoom'], catalog, ['buscar']), { completo: false, buscar: 'zoom' })
  assert.deepEqual(read(['--completo', 'zoom'], catalog, ['buscar']), { completo: true, buscar: 'zoom' })
})

test('la configuración de cada editor apunta al servidor y no escribe sin pedirlo', () => {
  assert.match(setup('codex', false), /\[mcp_servers\.primecut\]/)
  assert.match(setup('opencode', false), /"type": "local"/)
  assert.match(setup('vscode', false), /"servers"/)
  assert.throws(() => setup('otro', false), /desconocido/)
})

test('la ventana «Agentes» puede leer la configuración MCP de cada editor sin escribir', () => {
  for (const editor of [...EDITORS, 'otro']) {
    const data = editorConfig(editor)
    assert.ok(data.nombre, editor)
    assert.ok(data.archivo, editor)
    assert.ok(data.bloque.includes('primecut'), editor)
    assert.ok(data.formato === 'json' || data.formato === 'toml', editor)
  }
  const generic = editorConfig('otro')
  assert.equal(generic.nombre, 'Otro (cualquier cliente MCP)')
  assert.match(generic.bloque, /mcpServers/)
  assert.throws(() => editorConfig('no-existe'), /desconocido/)
  // La consola devuelve lo mismo en JSON, también para el genérico.
  const cli = join(core.ROOT, 'agent', 'cli.ts')
  for (const editor of ['codex', 'otro']) {
    const data = editorConfig(editor)
    const run = spawnSync(process.execPath, [cli, 'config', editor, '--datos'], { encoding: 'utf8' })
    assert.equal(run.status, 0, `${editor}: ${run.stderr}`)
    assert.deepEqual(json<typeof data>(run.stdout), data)
  }
})

test('las guías se leen por su nombre cerrado, también desde la consola', () => {
  for (const name of GUIDE_NAMES) {
    const data = guide(name)
    assert.ok(data.texto.length > 100, name)
  }
  const boot = guide('instrucciones').texto
  assert.match(boot, /Prime Cut Pro/)
  assert.match(boot, /primecut_guia/)
  assert.match(boot, /primecut_diagnostico/)
  assert.match(boot, /no exportes/i)
  assert.throws(() => guide('../README.md'), /desconocida/)
  const cli = join(core.ROOT, 'agent', 'cli.ts')
  const run = spawnSync(process.execPath, [cli, 'config', '--guia', 'instrucciones'], { encoding: 'utf8' })
  assert.equal(run.status, 0, run.stderr)
  const printed = json<{ nombre: string; texto: string }>(run.stdout)
  assert.equal(printed.nombre, guide('instrucciones').nombre)
  assert.equal(printed.texto, boot)
  const bad = spawnSync(process.execPath, [cli, 'config', '--guia', '../README.md'], { encoding: 'utf8' })
  assert.equal(bad.status, 1)
  assert.match(bad.stderr, /Guía desconocida/)
})

test('conectar un editor escribe su archivo, conserva lo demás y se ve conectado', () => {
  // En una carpeta propia: nunca en la configuración de quien ejecuta la prueba.
  const home = mkdtempSync(join(folder, 'casa-'))
  const run = (...args: string[]) =>
    spawnSync(process.execPath, [join(core.ROOT, 'agent', 'cli.ts'), 'config', ...args], { encoding: 'utf8', env: { ...process.env, USERPROFILE: home, HOME: home, APPDATA: join(home, 'datos') } })
  mkdirSync(join(home, '.codex'))
  writeFileSync(join(home, '.codex', 'config.toml'), 'model = "x"\n\n[mcp_servers.primecut]\ncommand = "viejo"\n\n[otra]\na = 1\n')
  writeFileSync(join(home, '.claude.json'), JSON.stringify({ mcpServers: { otro: { command: 'y' } }, tema: 'oscuro' }))
  const before = json<EditorEstado[]>(run('--estado').stdout)
  assert.deepEqual(before.filter((e) => e.instalado).map((e) => e.id).sort(), ['claude-code', 'codex'])
  assert.deepEqual(before.filter((e) => e.conectado).map((e) => e.id), ['codex'])
  assert.equal(run('claude-code', '--escribir').status, 0)
  assert.equal(run('codex', '--escribir').status, 0)
  const claude = json<{ tema?: string; mcpServers: Record<string, unknown> }>(readFileSync(join(home, '.claude.json'), 'utf8'))
  assert.equal(claude.tema, 'oscuro')
  assert.deepEqual(Object.keys(claude.mcpServers).sort(), ['otro', 'primecut'])
  const codex = readFileSync(join(home, '.codex', 'config.toml'), 'utf8')
  assert.equal(codex.split('[mcp_servers.primecut]').length, 2)
  assert.ok(codex.includes('model = "x"') && codex.includes('[otra]') && !codex.includes('viejo'))
  assert.equal(json<EditorEstado[]>(run('--estado').stdout).filter((e) => e.conectado).length, 2)
  // La de la Microsoft Store cambia de carpeta en cada versión: solo se repara lo que apuntaba a una de ellas.
  const store = 'C:/Program Files/WindowsApps/WillkSoft.PrimeCutPro_1.9.2.0_x64__abc/node/node.exe'
  claude.mcpServers.primecut = { command: store, args: [] }
  writeFileSync(join(home, '.claude.json'), JSON.stringify(claude))
  assert.match(run('--reparar').stdout, /\.claude\.json/)
  assert.ok(!readFileSync(join(home, '.claude.json'), 'utf8').includes('WindowsApps'))
  assert.equal(readFileSync(join(home, '.codex', 'config.toml'), 'utf8'), codex)
  assert.match(run('--reparar').stdout, /Nada que reparar/)
})

test('el protocolo MCP: presentación, lista de herramientas y errores', () => {
  const hello = handle({ id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05' } }) as McpAnswer
  assert.equal(hello.result!.protocolVersion, '2024-11-05')
  assert.equal(handle({ method: 'notifications/initialized' }), null)
  const listed = handle({ id: 2, method: 'tools/list' }) as McpAnswer
  // Por defecto va el perfil compacto (con la puerta); la lista completa se pide con --todas.
  assert.equal(listed.result!.tools!.length, toolsForList(TOOLS).length)
  assert.equal(toolsForList(TOOLS, true).length, TOOLS.length)
  assert.match(JSON.stringify(listed.result!.tools), /primecut_mas/)
  const bad = handle({ id: 3, method: 'tools/call', params: { name: 'primecut_pieza', arguments: { tipo: 'x' } } }) as McpAnswer
  assert.equal(bad.result!.isError, true)
  assert.equal((handle({ id: 4, method: 'otro' }) as McpAnswer).error!.code, -32601)
})

test('el servidor responde de verdad por la entrada y salida estándar', async () => {
  const child = spawn(process.execPath, [fileURLToPath(new URL('./mcp.ts', import.meta.url))], { stdio: ['pipe', 'pipe', 'pipe'] })
  const lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]()
  const ask = async (message: object): Promise<McpAnswer> => {
    child.stdin.write(`${JSON.stringify(message)}\n`)
    return json<McpAnswer>(String((await lines.next()).value))
  }
  try {
    assert.equal((await ask({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } })).result!.serverInfo!.name, 'primecut')
    const result = await ask({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'primecut_catalogo', arguments: { que: 'grupos' } } })
    const groups = json<{ grupo?: string }[]>(String(result.result!.content![0].text))
    assert.ok(groups.some((g) => g.grupo === 'Cristal'))
  } finally {
    child.kill()
  }
})

test('cualquier propiedad se anima con su curva y se vuelve a leer igual', () => {
  const file = join(folder, 'propiedades.primecut')
  core.newProject(file, { format: '16:9', seconds: 3 })
  call('primecut_capas', {
    proyecto: file,
    capas: [
      { tipo: 'forma', nombre: 'Anillo', en: 0, hasta: 3, forma: 'circle', ancho: 0.4, alto: 0.4, vacia: true, grosor: 0.02, animar: { recorteFin: [[0, 0, [0.16, 1, 0.3, 1]], [1, 1]], escalaX: [[0, 0.5], [2, 1]] }, valores: { copias: 4, anclaY: 0.1 } },
      { tipo: 'texto', nombre: 'Letras', en: 0, hasta: 3, texto: 'Hola', animar: { letra: [[0, 0.05], [1, 0.2]] } },
      // A saltos: cada clave se queda quieta hasta la siguiente («constante» es lineal y no se queda).
      { tipo: 'forma', nombre: 'Salta', en: 0, hasta: 3, forma: 'rect', claves: [{ en: 0, x: 0.3 }, { en: 1, x: 0.6 }], curva: 'mantener' },
    ],
  })
  const saved = core.load(file)
  const jumps = saved.items.find((i) => i.name === 'Salta')!
  assert.equal(jumps.keyEase, 'hold')
  assert.equal((spec(saved, core.ordered(saved).findIndex((i) => i.name === 'Salta') + 1) as unknown as { curva?: string }).curva, 'mantener')
  const ring = saved.items.find((i) => i.name === 'Anillo')!
  assert.deepEqual(ring.title!.propKeys!['shape.trimEnd']!.keys, [[0, 0, [0.16, 1, 0.3, 1]], [1, 1]])
  assert.deepEqual(ring.channels!.scaleX!.keys, [[0, 0.5], [2, 1]])
  assert.equal(ring.title!.shape!.repeatCount, 4)
  assert.equal(ring.look!.anchorY, 0.1)
  const number = core.ordered(saved).findIndex((i) => i.name === 'Anillo') + 1
  const read = spec(saved, number)
  assert.deepEqual(read.animar.recorteFin, [[0, 0, [0.16, 1, 0.3, 1]], [1, 1]])
  assert.equal(read.valores.copias, 4)
  assert.throws(() => call('primecut_capas', { proyecto: file, capas: [{ editar: 'Letras', animar: { ancho: [[0, 1]] } }] }), /no admite/)
})

test('un borde a puntos: largo 0, su hueco y las rayas que corren', () => {
  const file = join(folder, 'puntos.primecut')
  core.newProject(file, { format: '16:9', seconds: 3 })
  call('primecut_capas', {
    proyecto: file,
    capas: [{ tipo: 'forma', nombre: 'Aro de puntos', en: 0, hasta: 3, forma: 'circle', ancho: 0.6, alto: 0.6, vacia: true, grosor: 0.003, valores: { rayaLargo: 0, rayaHueco: 3 }, animar: { rayaDesplazar: [[0, 0], [3, 30]] } }],
  })
  const saved = core.load(file)
  const ring = saved.items.find((i) => i.name === 'Aro de puntos')!
  assert.equal(ring.title!.shape!.dashGap, 3)
  assert.equal(ring.title!.shape!.dashLength, 0)
  assert.deepEqual(ring.title!.propKeys!['shape.dashOffset']!.keys, [[0, 0], [3, 30]])
  const read = spec(saved, core.ordered(saved).findIndex((i) => i.name === 'Aro de puntos') + 1)
  assert.equal(read.valores.rayaHueco, 3)
  assert.deepEqual(read.animar.rayaDesplazar, [[0, 0], [3, 30]])
})

test('las trayectorias curvas, la orientación y el desenfoque se escriben y se leen', () => {
  const file = join(folder, 'recorridos.primecut')
  core.newProject(file, { format: '16:9', seconds: 3 })
  call('primecut_capas', {
    proyecto: file,
    capas: [{ tipo: 'forma', nombre: 'Avión', en: 0, hasta: 3, forma: 'circle', ancho: 0.1, alto: 0.1, x: 0.5, y: 0.5, orientar: true, desenfoqueDeClaves: true, claves: [{ en: 0, x: 0.2, recorrido: 'curva' }, { en: 1, x: 0.8, recorrido: [0.1, 0.2, -0.1, 0.2] }, { en: 2, x: 0.2 }] }],
  })
  const saved = core.load(file)
  const plane = saved.items.find((i) => i.name === 'Avión')!
  assert.equal(plane.orient, true)
  assert.equal(plane.motionBlur, true)
  assert.ok(plane.keys![0].path![1] < 0, 'sube al ir hacia la derecha')
  const read = spec(saved, core.ordered(saved).findIndex((i) => i.name === 'Avión') + 1)
  assert.deepEqual(read.claves[1].recorrido, [0.1, 0.2, -0.1, 0.2])
  assert.equal(read.orientar, true)
  assert.equal(read.desenfoqueDeClaves, true)
  // Con un número, cuánta estela: se guarda como la de la capa y se lee igual.
  call('primecut_capas', { proyecto: file, capas: [{ editar: 'Avión', desenfoqueDeClaves: 0.35 }] })
  const less = core.load(file)
  const slower = less.items.find((i) => i.name === 'Avión')!
  assert.equal(slower.motionBlur, true)
  assert.equal(slower.estela, 0.35)
  assert.equal(spec(less, core.ordered(less).findIndex((i) => i.name === 'Avión') + 1).desenfoqueDeClaves, 0.35)
  assert.throws(() => call('primecut_capas', { proyecto: file, capas: [{ editar: 'Avión', desenfoqueDeClaves: 9 }] }), /va de 0/)
})

test('la pluma, los deformadores y la máscara animada llegan desde el agente', () => {
  const file = join(folder, 'pluma.primecut')
  core.newProject(file, { format: '16:9', seconds: 3 })
  const square: [number, number][] = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]
  const diamond: [number, number][] = [[0, -0.5], [0.5, 0], [0, 0.5], [-0.5, 0]]
  call('primecut_capas', {
    proyecto: file,
    capas: [
      { tipo: 'forma', nombre: 'Figura', en: 0, hasta: 3, forma: 'free', puntos: square, cerrada: true, ancho: 0.3, alto: 0.3, figuraClaves: [[0, square], [1, diamond]], valores: { temblor: 0.01 }, animar: { retorcer: [[0, 0], [1, 90]] } },
      { tipo: 'texto', nombre: 'Letras', en: 0, hasta: 3, texto: 'Hola', mascara: { forma: 'rect', ancho: 0.5, alto: 1 }, animar: { mascaraAncho: [[0, 0], [1, 1]] } },
    ],
  })
  const saved = core.load(file)
  const figure = saved.items.find((i) => i.name === 'Figura')!
  assert.equal(figure.title!.pathKeys!.length, 2)
  assert.equal(figure.title!.shape!.wiggle, 0.01)
  const words = saved.items.find((i) => i.name === 'Letras')!
  assert.equal(words.maskKeys!.width!.keys.length, 2)
  const read = spec(saved, core.ordered(saved).findIndex((i) => i.name === 'Figura') + 1)
  assert.deepEqual(read.figuraClaves[1][1], diamond)
  assert.throws(() => call('primecut_capas', { proyecto: file, capas: [{ editar: 'Figura', tiradores: [null] }] }), /uno por punto/)
})

test('materiales, recorridos y animadores de letras por su nombre', () => {
  const file = join(folder, 'modulos.primecut')
  core.newProject(file, { format: '16:9', seconds: 4 })
  call('primecut_capas', {
    proyecto: file,
    capas: [
      { tipo: 'forma', nombre: 'Oro', en: 0, hasta: 4, material: 'metal-oro', trayecto: 'r-in-left' },
      { tipo: 'texto', nombre: 'Ola', en: 0, hasta: 4, texto: 'Hola mundo', animadores: ['an-rise', { por: 'palabra', forma: 'ola', y: -0.5, color: '#ffd60a' }] },
    ],
  })
  const saved = core.load(file)
  const gold = saved.items.find((i) => i.name === 'Oro')!
  assert.equal(gold.title!.material!.kind, 'metal')
  assert.ok(gold.keys![0].x < 0)
  const words = saved.items.find((i) => i.name === 'Ola')!
  assert.equal(words.title!.animators!.length, 2)
  assert.ok(words.title!.propKeys!['anim.0.offset'])
  const read = spec(saved, core.ordered(saved).findIndex((i) => i.name === 'Ola') + 1)
  assert.equal(read.animadores[1].por, 'palabra')
  assert.ok(read.animar.recorrido1)
  assert.throws(() => call('primecut_capas', { proyecto: file, capas: [{ editar: 'Oro', material: 'plomo' }] }), /No existe el material/)
  assert.ok((call('primecut_catalogo', { que: 'animacionesDeLetras' }) as unknown[]).length > 15)
})

test('animadores por unidad, entrada y salida atadas, bucle sin parar y todo con fotogramas clave', () => {
  const file = join(folder, 'animadores.primecut')
  core.newProject(file, { format: '16:9', seconds: 6 })
  call('primecut_capas', {
    proyecto: file,
    capas: [
      {
        tipo: 'texto', nombre: 'Titular', en: 0, hasta: 6, texto: 'Hola mundo bonito', entrada: 'grow|word|forward', salida: { efecto: 'blur', por: 'letra', orden: 'atras' }, bucle: 'wave',
        animadores: [
          { por: 'todo', cuando: 'entrada', opacidad: 0, y: 0.4, curva: 'sePasa', reparto: 0.3 },
          { por: 'letra', escalaX: 1.5, escalaY: 0.8, espaciado: 0.3, contorno: '#ff0000', color: '#00ff00', suavizado: 0.2, curvaDelReparto: 'suave', semilla: 4, orden: 'bordes' },
          { por: 'palabra', cuando: 'sinParar', repetir: { velocidad: 0.5, retraso: 1, forma: 'respira' }, giro: 6 },
          { ajuste: 'an-fade', modo: 'salida' },
        ],
        animar: { estirarAncho2: [[0, 1], [3, 2]] },
      },
      { tipo: 'forma', nombre: 'Caja', en: 0, hasta: 6, forma: 'rect', entrada: 'grow|char|forward', bucle: 'pulse', animadores: [{ por: 'todo', giro: 45 }] },
    ],
  })
  const saved = core.load(file)
  const title = saved.items.find((i) => i.name === 'Titular')!.title!
  assert.equal(title.animIn, 'grow|word|forward')
  assert.equal(title.animOut, 'blur|char|reverse')
  assert.equal(title.animators!.length, 4)
  assert.deepEqual(
    [title.animators![0].unit, title.animators![0].when, title.animators![0].curve, title.animators![0].share],
    ['all', 'in', 'back', 0.3],
  )
  assert.deepEqual([title.animators![1].scaleX, title.animators![1].order, title.animators![1].ease, title.animators![1].seed, title.animators![1].outline], [1.5, 'edges', 'smooth', 4, '#ff0000'])
  assert.deepEqual(title.animators![2].cycle, { speed: 0.5, spread: 1, shape: 'swell' })
  // «Salir» con un ajuste hecho: el selector va al revés y acaba donde acaba la capa.
  assert.equal(title.animators![3].offset, 1)
  assert.equal(title.propKeys!['anim.3.offset']!.keys.at(-1)?.[0], 6)
  assert.ok(title.propKeys!['anim.1.scaleX'])
  const read = spec(saved, core.ordered(saved).findIndex((i) => i.name === 'Titular') + 1)
  assert.equal(read.animadores[0].cuando, 'entrada')
  assert.equal(read.animadores[2].cuando, 'sinParar')
  assert.equal(read.animadores[2].repetir.forma, 'respira')
  assert.equal(read.animadores[1].por, 'letra')
  assert.ok(read.animar.estirarAncho2)
  // Una forma también entra, sale y se repite, entera.
  const box = saved.items.find((i) => i.name === 'Caja')!.title!
  assert.equal(box.animIn, 'grow|char|forward')
  assert.equal(box.animLoop, 'pulse')
  assert.equal(box.animators![0].unit, 'all')
  const readBox = spec(saved, core.ordered(saved).findIndex((i) => i.name === 'Caja') + 1)
  assert.equal(readBox.entrada, 'grow|char|forward')
  assert.equal(readBox.bucle, 'pulse')

  // Lo que ya tiene puesto se pasa a números; lo que no se puede, lo dice.
  call('primecut_capas', { proyecto: file, capas: [{ editar: 'Titular', animadores: [{ deEntrada: true }, { deBucle: true }] }] })
  const expanded = core.load(file).items.find((i) => i.name === 'Titular')!.title!
  assert.equal(expanded.animIn, undefined)
  assert.equal(expanded.animLoop, undefined)
  assert.equal(expanded.animOut, 'blur|char|reverse')
  assert.deepEqual(expanded.animators!.map((a) => [a.when, a.cycle ? 'bucle' : '', a.from]), [['in', '', 'grow|word|forward'], [undefined, 'bucle', 'wave']])
  assert.throws(
    () => call('primecut_capas', { proyecto: file, capas: [{ editar: 'Caja', entrada: 'flicker|char|forward', animadores: [{ deEntrada: true }] }] }),
    /fórmula propia/,
  )
  assert.throws(() => call('primecut_capas', { proyecto: file, capas: [{ editar: 'Titular', animadores: [{ cuando: 'nunca' }] }] }), /selector/)
  assert.throws(() => call('primecut_capas', { proyecto: file, capas: [{ editar: 'Titular', entrada: { efecto: 'no-existe' } }] }), /No existe la animación/)
  const guide = call('primecut_catalogo', { que: 'animadores' }) as AnimadoresCatalogo
  assert.ok(guide.numeros.includes('escalaX') && guide.unidades.includes('todo') && guide.ondas.includes('respira'))
  const vocabulary = call('primecut_catalogo', { que: 'animaciones', completo: true }) as AnimacionesCatalogo
  assert.ok(vocabulary.efectos.length > 200 && vocabulary.efectos.some((e) => e.editableConNumeros) && vocabulary.efectos.some((e) => !e.editableConNumeros))
})

test('lo de dentro de un compuesto se ve y se cambia sin deshacerlo', () => {
  const file = join(folder, 'dentro.primecut')
  core.newProject(file, { format: '16:9', seconds: 4 })
  call('primecut_capas', {
    proyecto: file,
    capas: [
      { tipo: 'texto', nombre: 'Uno', en: 0, hasta: 2, texto: 'uno' },
      { tipo: 'texto', nombre: 'Dos', en: 0, hasta: 2, texto: 'dos' },
    ],
  })
  const s = core.load(file)
  const made = group(s.clips, s.items, new Set(s.items.map((i) => i.id)))!
  core.save({ ...s, clips: made.clips, items: made.items })
  const outside = call('primecut_ver', { proyecto: file }) as VistaProyecto
  assert.deepEqual([outside.capas.length, outside.capas[0].compuesto], [1, 2])
  const inside = call('primecut_ver', { proyecto: file, dentro: '1' }) as VistaProyecto
  assert.deepEqual([inside.capas.map((c) => c.nombreDeCapa).sort(), inside.principal], [['Dos', 'Uno'], []])
  call('primecut_capas', { proyecto: file, dentro: '1', capas: [{ editar: 'Dos', texto: 'cambiado' }, { tipo: 'texto', nombre: 'Tres', en: 2, hasta: 3, texto: 'tres' }] })
  const back = core.load(file)
  const compound = back.items[0]
  assert.deepEqual(compound.inner!.items.map((i) => i.title!.text).sort(), ['cambiado', 'tres', 'uno'])
  // Se alargó con lo nuevo y no se guardó el lienzo de mirar.
  assert.deepEqual([compound.to, compound.inner!.clips.length, back.items.length], [3, 0, 1])
  assert.throws(() => call('primecut_capas', { proyecto: file, dentro: 'nada', capas: [{ editar: 'Uno', texto: 'x' }] }), /No hay ninguna capa/)
})

test('un «compuesto» nuevo junta sus capas con sus claves y su opacidad; una forma lleva varios contornos con huecos', () => {
  const file = join(folder, 'compuesto.primecut')
  core.newProject(file, { format: '16:9', seconds: 4 })
  const cuadrado = (r: number) => ({ puntos: [[-r, -r], [r, -r], [r, r], [-r, r]], cerrada: true })
  call('primecut_capas', {
    proyecto: file,
    capas: [
      {
        tipo: 'compuesto',
        nombre: 'Tarjeta',
        claves: [{ en: 1, opacidad: 1 }, { en: 2, opacidad: 0.4 }],
        curva: 'constante',
        capas: [
          { tipo: 'forma', nombre: 'Cuerpo', en: 1, hasta: 3, forma: 'free', contornos: [cuadrado(0.5), cuadrado(0.2)], huecos: true, suave: false },
          { tipo: 'texto', nombre: 'Nombre', en: 1.5, hasta: 3, texto: 'hola' },
        ],
      },
    ],
  })
  const s = core.load(file)
  assert.equal(s.items.length, 1)
  const compound = s.items[0]
  // Empieza con su primera capa; lo de dentro se cuenta desde ahí y las claves, desde que empieza.
  assert.deepEqual([compound.name, compound.at, compound.inner!.items.map((i) => i.at)], ['Tarjeta', 1, [0, 0.5]])
  assert.deepEqual(compound.keys!.map((k) => [k.at, k.opacity]), [[0, 1], [1, 0.4]])
  const shape = compound.inner!.items[0].title!.shape!
  assert.deepEqual([shape.kind, shape.contours?.length, shape.fillRule, shape.smooth], ['free', 2, 'evenodd', false])
  assert.throws(() => call('primecut_capas', { proyecto: file, capas: [{ tipo: 'compuesto', capas: [] }] }), /al menos una/)
  assert.throws(() => call('primecut_capas', { proyecto: file, capas: [{ tipo: 'compuesto', capas: [{ editar: 'Cuerpo', color: '#fff' }] }] }), /solo van capas nuevas/)
})

test('la biblioteca de los proyectos se ve y se usa', () => {
  const file = join(folder, 'biblioteca.primecut')
  core.newProject(file, { format: '16:9', seconds: 5 })
  const library = call('primecut_catalogo', { que: 'biblioteca', completo: true }) as BibliotecaCatalogo
  assert.ok(library.elementos.length > 40 && library.textos.length > 30)
  const element = library.elementos.find((e) => e.capas > 2)!
  const style = library.textos[0]
  const move = (call('primecut_catalogo', { que: 'recorridos', completo: true }) as Recorrido[]).find((m) => m.grupo === 'De plantillas')!
  call('primecut_capas', {
    proyecto: file,
    capas: [{ elemento: element.elemento, en: 1 }, { estiloDeProyecto: style.estiloDeProyecto, texto: 'Mío', en: 0, hasta: 2, trayecto: move.trayecto }],
  })
  const s = core.load(file)
  assert.equal(s.items.length, element.capas + 1)
  assert.equal(Math.min(...s.items.filter((i) => i.title?.text !== 'Mío').map((i) => i.at)), 1)
  const mine = s.items.find((i) => i.title?.text === 'Mío')!
  assert.ok(mine.keys!.length >= 2)
  assert.throws(() => call('primecut_capas', { proyecto: file, capas: [{ elemento: 'nada' }] }), /No existe el elemento/)
})

test('las acciones de la aplicación se preparan y su resultado conserva lo que ella no escribe', () => {
  const where = { file: join(folder, 'tareas.primecut'), name: 'Mi video' }
  const srt = join(folder, 'letras.srt')
  writeFileSync(srt, '1\n00:00:01,000 --> 00:00:02,500\nHola\n')
  const ready = prepare([{ accion: 'exportar' }, { accion: 'ponerSubtitulos', srt }, { accion: 'guardarSubtitulos', archivo: join(folder, 'salida.srt') }], where)
  assert.deepEqual(ready.orders[0], { accion: 'exportar', carpeta: join(folder, 'exportado'), nombre: 'Mi video' })
  assert.ok(existsSync(join(folder, 'exportado')))
  assert.deepEqual(ready.orders[1].lineas, [{ de: 1, a: 2.5, texto: 'Hola' }])
  assert.deepEqual(ready.write, [[2, join(folder, 'salida.srt')]])
  assert.throws(() => prepare([{ accion: 'volar' }], where), /No existe la acción/)
  assert.throws(() => prepare([{ accion: 'guardarSubtitulos', archivo: join(folder, 'otro.primecut') }], where), /\.srt/)
  assert.throws(() => prepare([], where), /Falta/)

  // Los nombres que anuncia el agente son exactamente los que entiende la aplicación.
  const app = readFileSync(join(core.ROOT, 'ui', 'src', 'task.ts'), 'utf8').split('const ACTIONS')[1]
  const known = [...app.matchAll(/^ {2}([a-zA-Z]\w*): \{/gm)].map((m) => m[1])
  assert.deepEqual([...known, 'guardarSubtitulos'].sort(), Object.keys(ACCIONES).sort())

  const merged = merge({ name: 'Mi video', mio: 1, markers: [1] }, { version: 1, media: [], clips: [], name: 'otro' }, 4)
  assert.deepEqual(merged, { name: 'Mi video', mio: 1, version: 1, media: [], clips: [], duration: 4 })
})

test('capas 3D y cámara: se crean, se leen igual y la cámara no es una capa de efectos', () => {
  const file = join(folder, 'tres-d.primecut')
  core.newProject(file, { format: '16:9', seconds: 5, overwrite: true })
  call('primecut_capas', {
    proyecto: file,
    capas: [
      { tipo: 'forma', nombre: 'Tarjeta', en: 0, hasta: 5, forma: 'rect', ancho: 0.3, alto: 0.4, valores: { profundidad: 1.2, giro3D: -20 } },
      { tipo: 'ajuste', nombre: 'Cámara', camara: true, en: 0, hasta: 5, valores: { enfoque: 3, apertura: 4 }, animar: { profundidad: [[0, 0], [5, 1.5]] } },
    ],
  })
  const s = core.load(file)
  assert.deepEqual([s.items[0].look?.z, s.items[0].look?.rotY], [1.2, -20])
  const cam = s.items.find((i) => i.cam)!
  assert.deepEqual([cam.look?.focus, cam.look?.aperture], [3, 4])
  assert.equal(cam.channels?.z?.keys.length, 2)
  const number = core.ordered(s).findIndex((i) => i.cam) + 1
  const seen = call('primecut_ver', { proyecto: file, capa: number }) as VistaCapa
  assert.equal(seen.camara, true)
})

test('cámaras: el catálogo lista tipos, lentes, movimientos y profundidad de campo con su id', () => {
  const list = call('primecut_catalogo', { que: 'camaras', completo: true }) as CamarasCatalogo
  assert.deepEqual(list.tipos.map((t) => t.id), ['un-nodo', 'dos-nodos'])
  assert.deepEqual(list.lentes.map((l) => l.lente), [24, 35, 50, 85, 135])
  for (const id of ['dolly-acercar', 'travelling-derecha', 'orbita-derecha', 'grua-arriba', 'vertigo-clasico', 'mano-suave', 'rack-cerca-a-lejos', 'paneo-derecha']) assert.ok(list.movimientos.some((m) => m.id === id), id)
  assert.ok(list.profundidadDeCampo.some((m) => m.id === 'retrato'))
  assert.ok(list.propiedades.some((p) => p.propiedad === 'lente') && list.propiedades.some((p) => p.propiedad === 'objetivoX'))
  assert.match(list.reglas, /pista más alta/)
  // El enum de la herramienta también la nombra.
  assert.ok((TOOLS.find((t) => t.name === 'primecut_catalogo')!.properties.que.enum as string[]).includes('camaras'))
})

test('cámaras: tipo, lente, movimiento, campo y activa se ponen, se leen igual y se guardan', () => {
  const file = join(folder, 'camaras.primecut')
  core.newProject(file, { format: '16:9', seconds: 8, overwrite: true })
  call('primecut_capas', {
    proyecto: file,
    capas: [
      { tipo: 'forma', nombre: 'Tarjeta', en: 0, hasta: 8, forma: 'rect', ancho: 0.3, alto: 0.4, valores: { profundidad: 1.2, giro3D: -20 } },
      { tipo: 'ajuste', camara: 'dos-nodos', lente: '35mm', movimiento: 'orbita-derecha', campo: 'retrato', en: 0, hasta: 8 },
      { tipo: 'ajuste', nombre: 'Plano largo', camara: true, lente: 135, movimiento: ['dolly-alejar', 'mano-suave'], en: 2, hasta: 6, activa: false, valores: { enfoque: 2 } },
    ],
  })
  const s = core.load(file)
  const [one, two] = s.items.filter((i) => i.cam)
  assert.equal(one.name, 'Cámara 1')
  assert.equal(one.look?.nodes, 2)
  assert.equal(one.look?.lens, 35)
  assert.equal(one.look?.aperture, 6)
  assert.deepEqual(Object.keys(one.channels!).sort(), ['x', 'z'])
  assert.equal(two.hidden, true)
  assert.equal(two.look?.lens, 135)
  assert.equal(two.look?.focus, 2)
  assert.ok(two.channels!.z && two.channels!.rotX && two.channels!.x)
  // Las claves llegan hasta donde dura la cámara (6 - 2 = 4 s) y no más.
  assert.ok(two.channels!.z.keys.at(-1)![0] <= 4 + 1e-6)
  const n = core.ordered(s).findIndex((i) => i === s.items.find((x) => x.cam && !x.hidden)) + 1
  const seen = call('primecut_ver', { proyecto: file, capa: n }) as VistaCapa
  assert.deepEqual([seen.camara, seen.nodos, seen.valores!.lente, seen.valores!.apertura], [true, 2, 35, 6])
  assert.ok(seen.animar!.profundidad!.claves.length > 2 && seen.animar!.profundidad!.curva === "constante")
  const off = call('primecut_ver', { proyecto: file, capa: core.ordered(s).findIndex((i) => i.hidden) + 1 }) as VistaCapa
  assert.equal(off.activa, false)
  // El resumen del proyecto las muestra con tipo, lente y si cuentan.
  const summary = call('primecut_ver', { proyecto: file }) as VistaProyecto
  const cams = summary.capas.filter((c) => c.camara)
  assert.deepEqual(cams.map((c) => [c.camara, c.lente, c.activa]), [['Cámara de dos nodos', '35 mm', true], ['Cámara de un nodo', '135 mm', false]])
  // Lo que se lee se puede volver a pasar tal cual y da lo mismo.
  const again = join(folder, 'camaras-2.primecut')
  core.newProject(again, { format: '16:9', seconds: 8, overwrite: true })
  const { capa: _, tipoDeCamara: __, ...rest } = seen
  call('primecut_capas', { proyecto: again, capas: [rest] })
  const copy = core.load(again).items[0]
  assert.deepEqual([copy.look, copy.channels], [one.look, one.channels])
  // Una orden que no vale en una capa que no es cámara, o con algo inventado, dice qué falta.
  assert.throws(() => call('primecut_capas', { proyecto: file, capas: [{ tipo: 'ajuste', lente: 35, en: 0, hasta: 2 }] }), /solo vale en una cámara/)
  assert.throws(() => call('primecut_capas', { proyecto: file, capas: [{ tipo: 'ajuste', camara: true, movimiento: 'vuelo', en: 0, hasta: 2 }] }), /No existe el movimiento «vuelo»/)
  assert.throws(() => call('primecut_capas', { proyecto: file, capas: [{ tipo: 'ajuste', camara: true, lente: 900, en: 0, hasta: 2 }] }), /de 10 a 300/)
  assert.throws(() => call('primecut_capas', { proyecto: file, capas: [{ tipo: 'ajuste', camara: true, nodos: 3, en: 0, hasta: 2 }] }), /1 o 2/)
  // Con dos nodos no hay inclinación ni giro propios: lo dice.
  assert.throws(() => call('primecut_capas', { proyecto: file, capas: [{ editar: 'Plano largo', nodos: 2, valores: { giro3D: 5 } }] }), /no admite «giro3D»/)
})

test('cámaras: la revisión avisa de dos encendidas a la vez y de una sin capas 3D', () => {
  const file = join(folder, 'camaras-revision.primecut')
  core.newProject(file, { format: '16:9', seconds: 6, overwrite: true })
  call('primecut_capas', {
    proyecto: file,
    capas: [
      { tipo: 'ajuste', nombre: 'A', camara: true, en: 0, hasta: 6 },
      { tipo: 'ajuste', nombre: 'B', camara: true, en: 2, hasta: 5 },
    ],
  })
  const notes = (f: string) => (call('primecut_revisar', { proyecto: f }) as Revision).hallazgos.filter((h) => /cámara/i.test(h.que))
  const first = notes(file)
  assert.ok(first.some((h) => /encendidas a la vez/.test(h.que) && h.nivel === 'nota'))
  assert.ok(first.some((h) => /ninguna capa tiene profundidad/.test(h.que)))
  // Apagar una quita el primer aviso; ponerle algo en 3D a una capa, el segundo.
  call('primecut_capas', {
    proyecto: file,
    capas: [
      { editar: 'B', activa: false },
      { tipo: 'forma', forma: 'rect', en: 0, hasta: 6, valores: { profundidad: 1 } },
    ],
  })
  assert.deepEqual(notes(file), [])
})

test('versiones desde una tabla: una por fila, el original intacto y los textos cambiados', () => {
  const base = join(folder, 'versiones.primecut')
  core.fromTemplate('tpl-lanzamiento', base, { overwrite: true })
  const csv = join(folder, 'tabla.csv')
  writeFileSync(csv, ['archivo;Titular;Bajada;Titular.color', 'Junio;Oferta de junio;Solo hoy;#ff4d66', 'Julio;"Rebajas; de julio";Hasta agotar;'].join('\n'))
  const done = call('primecut_variantes', { proyecto: base, tabla: csv }) as VariantesResultado
  assert.equal(done.versiones, 2)
  const text = (file: string, layer: string) => core.load(file).items.find((i) => i.name === layer)!.title!
  const june = text(done.archivos[0].archivo, 'Titular')
  assert.equal(june.text, 'Oferta de junio')
  assert.equal(june.color, '#ff4d66')
  assert.equal(text(done.archivos[1].archivo, 'Titular').text, 'Rebajas; de julio')
  assert.equal(text(done.archivos[1].archivo, 'Bajada').text, 'Hasta agotar')
  assert.equal(text(base, 'Titular').text, 'Algo nuevo')
  assert.throws(() => call('primecut_variantes', { proyecto: base, filas: [{ Inexistente: 'x' }] }), /Fila 1/)
  assert.throws(() => call('primecut_variantes', { proyecto: base }), /Falta la tabla/)
})

test('los proyectos de la persona se listan por su nombre', () => {
  const mine = mkdtempSync(join(folder, 'mios-'))
  writeFileSync(join(mine, 'a1.primecut'), JSON.stringify({ name: 'Anuncio de verano', duration: 12 }))
  writeFileSync(join(mine, 'roto.primecut'), '{')
  process.env.PRIMECUT_PROJECTS = mine
  const listed = call('primecut_proyectos', { buscar: 'verano' }) as ReturnType<typeof core.userProjects>
  delete process.env.PRIMECUT_PROJECTS
  assert.equal(listed.total, 1)
  assert.equal(listed.proyectos[0].archivo, join(mine, 'a1.primecut'))
})

test('los efectos de cámara y las zonas se ponen y se leen igual', () => {
  const zona = { forma: 'lineal', invertir: true, angulo: 0, desde: 0.2, desvanecer: 0.5 }
  const effects = core.effectsFrom(['Ojo de pez', { efecto: 'Orillas borrosas', fuerza: 0.5, zona }])
  assert.deepEqual(effects[1].zone, { kind: 'linear', invert: true, angle: 0, size: 0.2, fade: 0.5 })
  assert.deepEqual(core.effectsFrom(effects.map(core.effectWords)), effects)
  assert.equal(core.effectWords(effects[0]), 'a-fisheye')
  assert.throws(() => core.effectsFrom([{ efecto: 'Temblor', zona }]), /no admite zona/)
  assert.throws(() => core.effectsFrom([{ efecto: 'Orillas borrosas', zona: { forma: 'estrella' } }]), /zona\.forma/)
  assert.ok(core.looks('camara').efectos.lista.includes('Abombado'))
  // Los números del panel se ajustan por su nombre o su id, y se leen con su id.
  const [fluted] = core.effectsFrom([{ efecto: 'Cristal acanalado', ajustes: { 'Núm. de estrías': 1.5, flutep: 0.5 } }])
  assert.deepEqual(fluted.tune, { flutes: 1.5, flutep: 0.5 })
  assert.deepEqual(core.effectsFrom([core.effectWords(fluted)]), [fluted])
  assert.throws(() => core.effectsFrom([{ efecto: 'Cristal acanalado', ajustes: { zoom: 2 } }]), /no tiene «zoom»/)
  // Los efectos «Pro · …» traen controles con nombre: se piden por su nombre del panel o su id, y el ojo apaga el efecto.
  const [direction] = core.effectsFrom([{ efecto: 'Desenfoque direccional', valores: { Longitud: 70, Dirección: 45 }, apagado: true }])
  assert.deepEqual(direction.values, { length: 70, angle: 45 })
  assert.equal(direction.off, true)
  assert.deepEqual(core.effectsFrom([core.effectWords(direction)]), [direction])
  assert.equal(core.effectsFrom([{ efecto: 'Partículas', valores: { Tipo: 'Lluvia' } }])[0].values?.kind, 1)
  assert.throws(() => core.effectsFrom([{ efecto: 'Desenfoque direccional', valores: { Brillo: 3 } }]), /no tiene «Brillo»/)
  assert.throws(() => core.effectsFrom([{ efecto: 'Temblor', valores: { Longitud: 3 } }]), /no trae controles propios/)
  const listed = core.looks('Desenfoque direccional').efectos as { controles?: Record<string, string[]> }
  assert.ok(listed.controles?.['Desenfoque direccional']?.some((line) => line.startsWith('Longitud: 0 a 100')))
  // La fuerza de un efecto se anima también en una capa de ajuste: así se hacen los cambios de escena.
  const file = join(folder, 'cambio.primecut')
  core.newProject(file, { format: '16:9', seconds: 6 })
  call('primecut_capas', { proyecto: file, capas: [{ tipo: 'ajuste', en: 2.75, hasta: 3.25, efectos: ['a-dolly'], animar: { 'fuerza:a-dolly': [[2.75, 0], [3, 1], [3.25, 0]] } }] })
  assert.equal(core.load(file).items[0].effects![0].amountKeys!.keys.length, 3)
})

test('la skill y las configuraciones del repositorio están al día', () => {
  const root = (path: string) => readFileSync(join(core.ROOT, path), 'utf8')
  const skill = root('agent/skills/primecut/SKILL.md')
  assert.equal(root('.claude/skills/primecut/SKILL.md'), skill)
  assert.equal(root('.agents/skills/primecut/SKILL.md'), skill)
  // Todas las guías (también las nuevas) van idénticas en las tres copias, y cada una es corta.
  const guides = readdirSync(join(core.ROOT, 'agent/skills/primecut')).filter((f) => f.endsWith('.md'))
  for (const guide of guides) {
    for (const copy of ['.claude', '.agents']) assert.equal(root(`${copy}/skills/primecut/${guide}`), root(`agent/skills/primecut/${guide}`), `${copy}/${guide}`)
    // Sin los «\r» que pone Git en Windows al bajar el código: el límite es del texto, no de los saltos de línea.
    assert.ok(root(`agent/skills/primecut/${guide}`).replace(/\r/g, '').length < 8000, `${guide} pasa de 8.000 caracteres`)
  }
  const grow = root('agent/skills/primecut/ampliar.md')
  assert.equal(root('.claude/skills/primecut/ampliar.md'), grow)
  assert.equal(root('.agents/skills/primecut/ampliar.md'), grow)
  const standards = root('agent/skills/primecut/estandares.md')
  assert.equal(root('.claude/skills/primecut/estandares.md'), standards)
  assert.equal(root('.agents/skills/primecut/estandares.md'), standards)
  // Las tres guías llegan por la herramienta, y cada una es la suya.
  assert.match((call('primecut_guia', {}) as Guia).guia, /Prime Cut Pro para agentes/)
  assert.match((call('primecut_guia', { tema: 'estandares' }) as Guia).estandares, /Estándares de motion graphics/)
  assert.match((call('primecut_guia', { tema: 'lecciones' }) as Guia).lecciones, /Prompt maestro[\s\S]*detrás de la persona|Prompt maestro/)
  assert.match((call('primecut_guia', { tema: 'ampliar' }) as Guia).ampliar, /Crear en la aplicación lo que no existe/)
  assert.match((call('primecut_guia', { tema: 'crear' }) as Guia).crear, /Crear una pieza propia con código/)
  const promo = root('agent/skills/promo-primecut/SKILL.md')
  assert.equal(root('.claude/skills/promo-primecut/SKILL.md'), promo)
  assert.equal(root('.agents/skills/promo-primecut/SKILL.md'), promo)
  // Cada herramienta aparece en la guía.
  for (const tool of TOOLS) assert.ok(skill.includes(tool.name), tool.name)
  for (const path of ['.mcp.json', '.gemini/settings.json', '.cursor/mcp.json', '.vscode/mcp.json', 'opencode.json'])
    assert.match(JSON.stringify(JSON.parse(root(path))), /agent\/mcp\.ts/)
  assert.match(root('.codex/config.toml'), /agent\/mcp\.ts/)
})

test('las guías que viajan con la aplicación instalada están en el empaquetado, y las de código no', () => {
  const folder = new URL('./skills/primecut/', import.meta.url)
  const files = readdirSync(folder).filter((f) => f.endsWith('.md') && f !== 'SKILL.md')
  const packed = readFileSync(new URL('../tools/empaquetar-ia.mjs', import.meta.url), 'utf8')
  // Viaja todo lo de la carpeta menos lo que es para quien tiene el código (antes «problemas» no viajaba).
  const line = packed.match(/const GUIDES = readdirSync\(.*\)\.filter\(.*!\[([^\]]*)\]\.includes/)
  assert.ok(line, 'el empaquetado descubre las guías')
  assert.deepEqual([...line[1].matchAll(/'([a-z]+\.md|SKILL\.md)'/g)].map((m) => m[1]).sort(), ['SKILL.md', 'ampliar.md', 'desarrollo.md'])
  // Cada guía de la carpeta es un tema que responde.
  for (const file of files) assert.ok((call('primecut_guia', { tema: file.slice(0, -3) }) as Record<string, string>)[file.slice(0, -3)].length > 100, file)
  // Las guías generadas y las nuevas responden.
  assert.match((call('primecut_guia', { tema: 'piezas' }) as Guia).piezas, /tx-swarm/)
  assert.match((call('primecut_guia', { tema: 'formato' }) as Guia).formato, /"media": -1|`-1`/)
  assert.match((call('primecut_pieza', { tipo: 'btn-blob' }) as PiezaResultado).fuente ?? 'sin', /web:|sin/)
})

test('revisar encuentra lo que se escapa al mirar y deja pasar lo que está bien', () => {
  const file = join(folder, 'revision.primecut')
  core.newProject(file, { format: '9:16', seconds: 5, overwrite: true })
  call('primecut_capas', {
    proyecto: file,
    capas: [
      { tipo: 'texto', nombre: 'Titular', texto: 'Hola', en: 0, hasta: 3, x: 0.5, y: 0.4 },
      { tipo: 'texto', nombre: 'Titular', texto: 'Fuera', en: 0, hasta: 3, x: 1.5, y: 0.5 },
      { tipo: 'texto', nombre: 'Pequeño', texto: 'Letra chica', en: 1, hasta: 3, x: 0.5, y: 0.6, letra: 0.01 },
      { tipo: 'texto', nombre: 'Tarde', texto: 'Sobra', en: 4, hasta: 9, x: 0.5, y: 0.7 },
      { tipo: 'ajuste', nombre: 'Vacía', en: 0, hasta: 2 },
    ],
  })
  // El video crece solo con lo que se le pone; al acortarlo después, esa capa pasa del final.
  call('primecut_duracion', { proyecto: file, segundos: 5 })
  const out = call('primecut_revisar', { proyecto: file }) as Revision
  const said = (text: RegExp) => out.hallazgos.some((f) => text.test(f.que))
  assert.equal(out.aprobado, false)
  assert.ok(said(/fuera del cuadro/), 'texto fuera')
  assert.ok(said(/pequeña/), 'letra pequeña')
  assert.ok(said(/se corta/), 'pasa del final')
  assert.ok(said(/igual que la capa/) || said(/se llama igual/), 'nombre repetido')
  assert.ok(said(/sin efectos/), 'ajuste vacío')
  assert.ok(out.hallazgos.every((f) => f.arreglo.length > 5))
  // Errores y avisos primero.
  assert.ok(out.hallazgos.findIndex((f) => f.nivel === 'nota') === -1 || out.hallazgos.findIndex((f) => f.nivel === 'aviso') < out.hallazgos.findIndex((f) => f.nivel === 'nota'))

  const clean = join(folder, 'limpio.primecut')
  core.newProject(clean, { format: '9:16', seconds: 4, overwrite: true })
  call('primecut_capas', { proyecto: clean, capas: [{ tipo: 'texto', nombre: 'Solo', texto: 'Hola', en: 0, hasta: 4, x: 0.5, y: 0.5, entrada: 'fade' }] })
  assert.equal((call('primecut_revisar', { proyecto: clean }) as Revision).aprobado, true)
})

test('versiones: cada cambio deja una copia, se compara y se vuelve atrás', () => {
  const file = join(folder, 'historia.primecut')
  core.newProject(file, { format: '16:9', seconds: 4, overwrite: true })
  call('primecut_capas', { proyecto: file, capas: [{ tipo: 'texto', nombre: 'Titular', texto: 'Primero', en: 0, hasta: 4, x: 0.5, y: 0.5 }] })
  call('primecut_capas', { proyecto: file, capas: [{ editar: 'Titular', texto: 'Segundo' }, { tipo: 'texto', nombre: 'Extra', texto: 'Más', en: 1, hasta: 3, x: 0.5, y: 0.8 }] })
  const list = call('primecut_versiones', { proyecto: file }) as VersionesResultado
  assert.ok(list.versiones.length >= 2)
  // La 1 es la de antes del último cambio: tenía «Primero» y no «Extra».
  const changes = call('primecut_versiones', { proyecto: file, accion: 'comparar', version: '1' }) as VersionesResultado
  assert.deepEqual(changes.capasAñadidas.map((c) => c.nombre), ['Extra'])
  assert.equal(changes.capasCambiadas[0].cambios.texto[0], 'Primero')
  assert.equal(changes.capasCambiadas[0].cambios.texto[1], 'Segundo')
  call('primecut_versiones', { proyecto: file, accion: 'guardar', etiqueta: 'Antes de probar' })
  const back = call('primecut_versiones', { proyecto: file, accion: 'restaurar', version: '2' }) as VersionesResultado
  assert.ok(back.restaurada)
  const s = core.load(file)
  assert.ok(!s.items.some((i) => i.name === 'Extra'), 'la capa añadida ya no está')
  // Volver atrás deja lo de antes: se puede volver a lo último.
  const after = call('primecut_versiones', { proyecto: file }) as VersionesResultado
  assert.ok(after.versiones.some((v) => v.etiqueta === 'antes-de-restaurar'))
  assert.ok(after.versiones.some((v) => v.etiqueta === 'antes-de-probar'))
  assert.throws(() => call('primecut_versiones', { proyecto: file, accion: 'restaurar', version: 'no-existe' }), /No encuentro la versión/)
  // Las copias no aparecen como proyectos de la carpeta.
  assert.ok(!core.projectsIn(folder).some((f) => f.includes('.versiones')))
})

test('capas: una letra del catálogo libre (web:) vale en un texto', () => {
  const file = join(folder, 'webfont.primecut')
  core.newProject(file, { format: '9:16', seconds: 3, overwrite: true })
  call('primecut_capas', { proyecto: file, capas: [{ tipo: 'texto', en: 0, hasta: 2, texto: 'Hola', fuente: 'web:inter:latin:400-700:Inter' }] })
  assert.throws(() => call('primecut_capas', { proyecto: file, capas: [{ tipo: 'texto', en: 0, hasta: 2, texto: 'Hola', fuente: 'web:../mala' }] }), /No existe la fuente/)
})

test('marca: se guarda una vez y se aplica a las piezas y a los textos', () => {
  process.env.PRIMECUT_BRANDS = join(folder, 'marcas')
  const file = join(folder, 'marca.primecut')
  core.newProject(file, { format: '9:16', seconds: 4, overwrite: true })
  call('primecut_agregar_pieza', { proyecto: file, tipo: 'dk-sign', en: 0, segundos: 3, texto: 'Mi marca' })
  call('primecut_agregar_texto', { proyecto: file, texto: 'Hola', en: 0, segundos: 3 })
  assert.throws(() => call('primecut_marca', { accion: 'guardar', nombre: 'Cafe', colores: ['rojo'] }), /#rrggbb/)
  assert.throws(() => call('primecut_marca', { accion: 'guardar', nombre: 'Cafe', fuente: 'no-existe' }), /No existe la fuente/)
  call('primecut_marca', { accion: 'guardar', nombre: 'Café Luna', colores: ['#3b2a20', '#e8d5b7', '#c0392b'], colorTexto: '#ffffff', fuente: 'georgia', tono: 'cálido y cercano', logo })
  call('primecut_marca', { accion: 'guardar', nombre: 'Café Luna', tono: 'cercano' })
  const kept = call('primecut_marca', { accion: 'ver', nombre: 'Café Luna' }) as MarcaResultado
  assert.deepEqual([kept.colores.length, kept.fuente, kept.tono], [3, 'georgia', 'cercano'])
  assert.equal((call('primecut_marca', {}) as MarcaResultado).marcas.length, 1)
  const out = call('primecut_marca', { accion: 'aplicar', nombre: 'Café Luna', proyecto: file }) as MarcaResultado
  assert.ok(out.cambiado.textos >= 1)
  const text = core.load(file).items.find((i) => i.title && !i.title.graphic)!
  assert.deepEqual([text.title!.font, text.title!.color], ['georgia', '#ffffff'])
  call('primecut_marca', { accion: 'borrar', nombre: 'Café Luna' })
  assert.equal((call('primecut_marca', {}) as MarcaResultado).marcas.length, 0)
})

test('estimar da un tiempo razonable y señala los desenfoques como lo caro', async () => {
  const { costOf } = await import('./estimate.ts')
  assert.equal(costOf('a-zoomblur'), 'pesado')
  assert.notEqual(costOf('a-shake'), 'pesado')
  const file = join(folder, 'estimar.primecut')
  core.newProject(file, { format: '16:9', seconds: 10, overwrite: true })
  call('primecut_capas', { proyecto: file, capas: [{ tipo: 'ajuste', nombre: 'Zoom', en: 0, hasta: 10, efectos: ['a-zoomblur'] }] })
  const heavy = call('primecut_estimar', { proyecto: file }) as Estimacion
  const plain = join(folder, 'estimar-sin.primecut')
  core.newProject(plain, { format: '16:9', seconds: 10, overwrite: true })
  const light = call('primecut_estimar', { proyecto: plain }) as Estimacion
  assert.ok(heavy.estimacionSegundos.desde < heavy.estimacionSegundos.hasta)
  assert.ok(heavy.estimacionSegundos.hasta > light.estimacionSegundos.hasta, 'con el desenfoque tarda más')
  assert.equal(heavy.lasMasCaras[0].capa, 1)
  const small = call('primecut_estimar', { proyecto: file, ancho: 640, alto: 360 }) as Estimacion
  assert.ok(small.estimacionSegundos.hasta < heavy.estimacionSegundos.hasta, 'menos píxeles, menos tiempo')
})

test('traer rechaza lo que no es un medio de internet', async () => {
  const { isLocal } = await import('./fetch.ts')
  for (const host of ['localhost', '127.0.0.1', '10.1.2.3', '192.168.0.5', '172.20.0.1', '169.254.169.254', '[::1]', 'impresora', 'servidor.local'])
    assert.ok(isLocal(host), host)
  for (const host of ['example.com', '8.8.8.8', 'cdn.ejemplo.org']) assert.ok(!isLocal(host), host)
  assert.throws(() => call('primecut_traer', { url: 'ftp://example.com/a.png' }), /http/)
  assert.throws(() => call('primecut_traer', { url: 'no es una dirección' }), /no es válida/)
  assert.throws(() => call('primecut_traer', { url: 'http://127.0.0.1:8080/a.png' }), /equipo/)
  assert.throws(() => call('primecut_traer', { url: 'https://usuario:clave@example.com/a.png' }), /usuario/)
})

test('fidelidad: lee bien lo que escribe FFmpeg y compara imágenes', async (t) => {
  const { readMetric, similarity, verdict } = await import('./comparar.ts')
  assert.equal(readMetric('SSIM Y:0.9 U:0.9 V:0.9 All:0.912345 (10.5)', 'All'), 0.912345)
  assert.equal(readMetric('PSNR y:38 average:32.5 min:30', 'average'), 32.5)
  assert.equal(readMetric('PSNR average:inf', 'average'), 100)
  assert.equal(readMetric('nada', 'All'), undefined)
  assert.equal(verdict(0.97), 'muy fiel')
  assert.equal(verdict(0.3), 'distinta')
  if (spawnSync(video.tool('ffmpeg'), ['-version']).status !== 0) return t.skip('sin FFmpeg')
  const make = (name: string, source: string) => {
    const file = join(folder, name)
    spawnSync(video.tool('ffmpeg'), ['-y', '-f', 'lavfi', '-i', source, '-frames:v', '1', file], { stdio: 'ignore' })
    return file
  }
  const a = make('a.png', 'testsrc=s=160x120')
  const same = similarity(a, make('a2.png', 'testsrc=s=160x120'))
  const other = similarity(a, make('b.png', 'color=blue:s=160x120'))
  assert.ok(same.ssim > 0.99, `iguales: ${same.ssim}`)
  assert.ok(other.ssim < 0.6, `distintas: ${other.ssim}`)
  assert.ok(same.psnr > other.psnr)
  // El último cuadro antes de un corte (buscado a mitad de un grupo de H.264, como en un video de verdad): el SSIM es el
  // de ese cuadro y no la media con los siguientes, de otra escena (antes daba 0,66 comparándolo consigo mismo).
  const { pairMetrics } = await import('./comparar.ts')
  const corte = join(folder, 'corte.mp4')
  const hecho = spawnSync(video.tool('ffmpeg'), ['-nostdin', '-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc=s=320x180:r=60:d=1', '-f', 'lavfi', '-i', 'color=blue:s=320x180:r=60:d=0.5', '-filter_complex', '[0:v][1:v]concat=n=2:v=1', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', corte])
  if (hecho.status !== 0) return t.skip('FFmpeg sin H.264')
  const ultimo = join(folder, 'ultimo.png')
  spawnSync(video.tool('ffmpeg'), ['-nostdin', '-y', '-loglevel', 'error', ...video.seekArgs(59 / 60, 60), '-i', corte, '-frames:v', '1', ultimo])
  const pareja = pairMetrics([...video.seekArgs(59 / 60, 60), '-i', corte, '-i', ultimo], 'null', 'null')
  assert.ok(pareja.ssim > 0.98, `el cuadro antes del corte contra sí mismo: ${pareja.ssim}`)
})

test('lote pide qué exportar y sigue aunque uno falle', () => {
  assert.throws(() => call('primecut_lote', {}), /proyectos|carpeta/)
  const out = call('primecut_lote', { proyectos: [join(folder, 'no-existe-1.primecut'), join(folder, 'no-existe-2.primecut')] }) as LoteFallo[]
  assert.equal(out.length, 2)
  assert.ok(out.every((r) => /No existe/.test(r.error)))
  assert.throws(() => call('primecut_versiones', { proyecto: 'abierto' }), /Ctrl\+Z/)
})

test('el fondo por defecto: alargar capas y la duración siguen valiendo, y el primer video lo sustituye', () => {
  const path = join(folder, 'fondo.primecut')
  core.newProject(path, { seconds: 4 })
  call('primecut_agregar_texto', { proyecto: path, texto: 'Hola', en: 3, segundos: 5 })
  let s = core.load(path)
  // Se alargó hasta el final del texto y sigue siendo UN fondo, sin ningún archivo.
  assert.deepEqual(core.describe(s).principal, [{ en: 0, segundos: 8, fondo: true, archivo: '(fondo negro)' }])
  assert.deepEqual(s.media, [])
  call('primecut_duracion', { proyecto: path, segundos: 12 })
  assert.equal(core.seconds(core.load(path)), 12)
  assert.equal(readdirSync(folder).filter((f) => /^Base /.test(f)).length, 0)
  // Cambiar el formato no toca ningún archivo.
  call('primecut_ajustes', { proyecto: path, formato: '9:16' })
  assert.equal(core.load(path).format, '9:16')
  assert.equal(readdirSync(folder).filter((f) => /^Base /.test(f)).length, 0)
  // El primer video sustituye al fondo y, si una capa pasa de su final, vuelve negro detrás.
  const photo = join(folder, 'foto-fondo.png')
  writeFileSync(photo, core.blackPng(64, 36))
  call('primecut_agregar_medio', { proyecto: path, archivo: photo, donde: 'principal', segundos: 3 })
  s = core.load(path)
  assert.deepEqual(core.describe(s).principal.map((c: PrincipalEntry) => [c.archivo, c.segundos, Boolean(c.fondo)]), [['foto-fondo.png', 3, false], ['(fondo negro)', 5, true]])
})

test('«pista»: «principal» pone el fondo de una escena en la pista principal sin mover nada ni alargar el video', () => {
  const path = join(folder, 'principal.primecut')
  core.newProject(path, { seconds: 6 })
  call('primecut_capas', {
    proyecto: path,
    capas: [
      { tipo: 'forma', nombre: 'Fondo 1', en: 0, hasta: 3, forma: 'rect', ancho: 1, alto: 1, color: '#f4f1ea', pista: 'principal' },
      { tipo: 'texto', nombre: 'Título', en: 0.5, hasta: 5, texto: 'Hola' },
      { tipo: 'forma', nombre: 'Fondo 2', en: 4, hasta: 6, forma: 'rect', ancho: 1, alto: 1, color: '#16161a', pista: 'principal' },
    ],
  })
  let s = core.load(path)
  // La principal: forma, hueco, forma (el fondo negro se partió); lo que dura el video no cambia y el título sigue encima.
  assert.deepEqual(
    core.describe(s).principal.map((c) => [c.en, c.segundos, 'capa' in c ? c.capa : 'archivo' in c ? c.archivo : '']),
    [
      [0, 3, 'forma'],
      [3, 1, '(hueco)'],
      [4, 2, 'forma'],
    ],
  )
  assert.equal(core.seconds(s), 6)
  assert.deepEqual(core.describe(s).capas.map((c) => c.nombreDeCapa), ['Título'])
  // Se cambia como un clip de la principal, con lo suyo (el color de la forma).
  call('primecut_capas', { proyecto: path, capas: [{ principal: 1, color: '#ff0000' }] })
  s = core.load(path)
  assert.equal(s.clips[0].title?.color, '#ff0000')
  // Una capa ya puesta pasa a la principal; donde ya hay algo, lo dice.
  call('primecut_capas', { proyecto: path, capas: [{ tipo: 'forma', nombre: 'Banda', en: 3, hasta: 4, forma: 'rect', color: '#00ff00' }] })
  call('primecut_capas', { proyecto: path, capas: [{ editar: 'Banda', pista: 'principal' }] })
  assert.equal(core.load(path).clips.filter((c) => c.title).length, 3)
  assert.throws(() => call('primecut_capas', { proyecto: path, capas: [{ tipo: 'forma', en: 1, hasta: 2, forma: 'rect', pista: 'principal' }] }), /ya tiene otra capa/)
})

test('un proyecto antiguo con «Base 16x9.png» (esté el archivo o no) se abre, se ve el fondo y se guarda sin el archivo', () => {
  const path = join(folder, 'antiguo.primecut')
  const old = {
    version: 1,
    name: 'Antiguo',
    media: ['Base 16x9.png'],
    clips: [{ media: 0, from: 0, to: 6, volume: 1, muted: true, canvas: 6 }],
    items: [],
  }
  writeFileSync(path, JSON.stringify(old))
  let s = core.load(path)
  assert.deepEqual(core.describe(s).principal, [{ en: 0, segundos: 6, fondo: true, archivo: '(fondo negro)' }])
  assert.deepEqual(core.describe(s).faltan, [])
  call('primecut_agregar_texto', { proyecto: path, texto: 'Sigue valiendo', en: 0, segundos: 8 })
  const saved = json<ProjectJson>(readFileSync(path, 'utf8'))
  assert.deepEqual(saved.media, [])
  assert.deepEqual(saved.clips.map((c) => [c.media, c.canvas, c.to]), [[-1, 8, 8]])
  // Un proyecto sin ningún clip (como los que crea la aplicación al empezar) trae su fondo.
  const empty = join(folder, 'vacio.primecut')
  writeFileSync(empty, JSON.stringify({ version: 1, media: [], clips: [] }))
  s = core.load(empty)
  assert.deepEqual(core.describe(s).principal.map((c: PrincipalEntry) => c.fondo), [true])
})

test('un texto admite fuentes de Google Fonts («web:») y rechaza las que no existen', () => {
  const file = join(folder, 'fuentes.primecut')
  core.newProject(file, { format: '9:16', seconds: 3 })
  call('primecut_capas', { proyecto: file, capas: [{ tipo: 'texto', nombre: 'Web', en: 0, hasta: 3, texto: 'Hola', fuente: 'web:inter:latin:500-600:Inter' }] })
  assert.throws(() => call('primecut_capas', { proyecto: file, capas: [{ tipo: 'texto', en: 0, hasta: 3, texto: 'Hola', fuente: 'no-existe' }] }), /No existe la fuente/)
})

test('quitar el fondo: estado, ajustes, volver a poner el fondo y capas «detrás» de la persona, sin abrir la aplicación', () => {
  const path = join(folder, 'recorte.primecut')
  core.newProject(path, { format: '9:16', seconds: 4 })
  const photo = join(folder, 'persona.png')
  writeFileSync(photo, core.blackPng(64, 36))
  call('primecut_agregar_medio', { proyecto: path, archivo: photo, donde: 'principal', segundos: 4 })
  // Sin análisis, ajustar el borde no tiene sentido y lo dice.
  assert.throws(() => call('primecut_capas', { proyecto: path, capas: [{ principal: 1, sinFondo: { contraer: 10 } }] }), /primecut_quitar_fondo/)
  const status = call('primecut_quitar_fondo', { proyecto: path }) as QuitarFondoResultado
  assert.equal(status.clips[0].analizado, false)
  assert.equal(status.clips[0].principal, 1)

  // El análisis lo deja la aplicación: aquí se simula con un archivo de recorte.
  const matte = join(folder, 'persona - fondo 0123456789.png')
  writeFileSync(matte, core.blackPng(64, 36))
  const s = core.load(path)
  s.clips[0].cutout = { matte, of: photo, on: true, grow: 0, soft: 0, feather: 0, halo: 0 }
  s.media.push(matte)
  core.save(s)
  assert.equal((call('primecut_quitar_fondo', { proyecto: path }) as QuitarFondoResultado).clips[0].analizado, true)
  assert.equal(json<ProjectJson>(readFileSync(path, 'utf8')).media.includes(matte), true)

  const adjusted = call('primecut_quitar_fondo', { proyecto: path, accion: 'ajustar', principal: 1, contraer: 30, suavizar: 40, halo: 50 }) as QuitarFondoResultado
  assert.deepEqual([adjusted.estado.clips[0].sinFondo.activo, adjusted.estado.clips[0].sinFondo.contraer, adjusted.estado.clips[0].sinFondo.halo], [true, 30, 50])
  assert.equal((call('primecut_quitar_fondo', { proyecto: path, accion: 'ponerFondo', principal: 1 }) as QuitarFondoResultado).estado.clips[0].sinFondo.activo, false)
  // Lo ajustado se conserva al ponerlo y quitarlo.
  const back = (call('primecut_quitar_fondo', { proyecto: path, accion: 'ajustar', principal: 1, plumado: 10 }) as QuitarFondoResultado).estado.clips[0].sinFondo
  assert.deepEqual([back.activo, back.contraer, back.plumado], [false, 30, 10])

  // Un texto detrás de la persona.
  call('primecut_capas', { proyecto: path, capas: [{ tipo: 'texto', nombre: 'Titular', en: 0, hasta: 4, texto: 'DETRÁS', detras: true }] })
  assert.deepEqual(core.describe(core.load(path)).capas[0].detras, true)
  assert.equal(core.load(path).items[0].behind !== undefined, true)
  const found = (call('primecut_revisar', { proyecto: path }) as Revision).hallazgos.map((h) => h.que)
  assert.equal(found.some((t) => /detrás/.test(t)), false)
  // Sin análisis vigente debajo, «detrás» no tiene a quién y se avisa.
  call('primecut_quitar_fondo', { proyecto: path, accion: 'descartar', principal: 1 })
  assert.equal(core.load(path).clips[0].cutout, undefined)
  const warned = (call('primecut_revisar', { proyecto: path }) as Revision).hallazgos.map((h) => h.que)
  assert.equal(warned.some((t: string) => /detrás/.test(t)), true)
  // Quitar lo de «detrás» y comprobar lo que no vale.
  call('primecut_capas', { proyecto: path, capas: [{ editar: 'Titular', detras: null }] })
  assert.equal(core.load(path).items[0].behind, undefined)
  assert.throws(() => call('primecut_capas', { proyecto: path, capas: [{ tipo: 'sonido', archivo: photo, en: 0, hasta: 2, detras: true }] }), /sonido|detrás|detras/i)
  assert.throws(() => call('primecut_quitar_fondo', { proyecto: path, accion: 'quitar' }), /sobre qué clip/)
  assert.throws(() => call('primecut_quitar_fondo', { proyecto: path, accion: 'volar', principal: 1 }), /tiene que ser una de/)
  assert.ok(TOOLS.some((t) => t.name === 'primecut_quitar_fondo'))
  const { read: readArgs } = { read }
  assert.deepEqual(readArgs(['--principal', '1', '--contraer', '20'], TOOLS.find((t) => t.name === 'primecut_quitar_fondo')!, ['proyecto', 'accion']), { principal: 1, contraer: 20 })
})

test('los ajustes sencillos y la tipografía del editor de texto también se pueden pedir desde el agente', () => {
  const file = join(folder, 'ajustes.primecut')
  core.newProject(file, { format: '16:9', seconds: 4 })
  call('primecut_capas', {
    proyecto: file,
    capas: [
      {
        tipo: 'texto', nombre: 'Titular', texto: 'Hola mundo', en: 0, hasta: 3, entrada: 'blur-up',
        ajustes: { entrada: { intensidad: 1.5, retraso: 0.2, curva: 'elastic-out' }, bucle: { repeticiones: 3 }, enfasis: { intensidad: 2 } },
        peso: 800, caso: 'capitalizar', subrayado: true, anguloDegradado: 45,
        bucle: 'wave', enfasis: 'heartbeat', enfasisEn: 1.5, anclaje: 'abajoIzquierda', alineacion: 'justificar',
      },
      { tipo: 'texto', nombre: 'Reloj', texto: '23:59:19', en: 0, hasta: 3, cifras: true },
      { tipo: 'texto', nombre: 'Marcador', texto: '1 - 0', en: 0, hasta: 3, cifras: 0.65 },
    ],
  })
  const title = core.load(file).items.find((i) => i.title?.text === 'Hola mundo')!.title!
  // Cifras de ancho fijo: «true» son las de Geist (0,6 del alto de la letra); un número, ese ancho.
  assert.equal(core.load(file).items.find((i) => i.title?.text === '23:59:19')!.title!.figures, 0.6)
  assert.equal(core.load(file).items.find((i) => i.title?.text === '1 - 0')!.title!.figures, 0.65)
  assert.equal(title.figures, undefined)
  assert.deepEqual(title.animTune?.in, { intensity: 1.5, delay: 0.2, curve: 'elastic-out' })
  assert.equal(title.weight, 800)
  assert.equal(title.textCase, 'capitalize')
  assert.equal(title.underline, true)
  assert.equal(title.gradientAngle, 45)
  assert.equal(title.animEmphasis, 'heartbeat')
  assert.equal(title.emphasisAt, 1.5)
  assert.equal(title.anchor, 'bottom-left')
  assert.equal(title.align, 'justify')
  assert.deepEqual(title.animTune?.loop, { repeat: 3 })
  assert.deepEqual(title.animTune?.emphasis, { intensity: 2 })
  const saved = core.load(file)
  const seen = spec(saved, core.ordered(saved).findIndex((i) => i.name === 'Titular') + 1)
  assert.equal(seen.peso, 800)
  assert.deepEqual(seen.ajustes, title.animTune)
  assert.equal(seen.anclaje, 'abajoIzquierda')
  assert.equal(seen.alineacion, 'justificar')
  assert.equal(spec(saved, core.ordered(saved).findIndex((i) => i.name === 'Reloj') + 1).cifras, 0.6)
  assert.throws(() => call('primecut_capas', { proyecto: file, capas: [{ editar: 'Titular', ajustes: { entrada: { curva: 'no-existe' } } }] }), /No existe la curva/)
  assert.ok(call('primecut_catalogo', { que: 'curvasDeMovimiento' }))
})

test('un texto se sujeta por su borde izquierdo o derecho y se lee igual que se escribe', () => {
  const file = join(folder, 'sujeto.primecut')
  core.newProject(file, { format: '16:9', seconds: 4 })
  call('primecut_capas', {
    proyecto: file,
    capas: [
      // En sus claves, x es también el borde sujeto.
      { tipo: 'texto', nombre: 'Mensaje', texto: 'Igual que la semana pasada.', izquierda: 0.3, y: 0.5, en: 0, hasta: 3, claves: [{ en: 0, x: 0.3 }, { en: 1, x: 0.35 }] },
      { tipo: 'texto', nombre: 'Hora', texto: '9:00', derecha: 0.9, y: 0.4, en: 0, hasta: 3 },
    ],
  })
  const saved = core.load(file)
  const at = (name: string) => saved.items.find((i) => i.name === name)!
  assert.equal(at('Mensaje').title!.pin, 'left')
  assert.equal(at('Mensaje').title!.x, 0.3)
  assert.equal(at('Hora').title!.pin, 'right')
  const seen = spec(saved, core.ordered(saved).findIndex((i) => i.name === 'Mensaje') + 1)
  assert.equal(seen.izquierda, 0.3)
  assert.equal(seen.x, undefined)
  // Con «x» vuelve a ir centrado.
  call('primecut_capas', { proyecto: file, capas: [{ editar: 'Hora', x: 0.5 }] })
  assert.equal(core.load(file).items.find((i) => i.name === 'Hora')!.title!.pin, undefined)
  assert.throws(() => call('primecut_capas', { proyecto: file, capas: [{ editar: 'Mensaje', x: 0.5, izquierda: 0.2 }] }), /solo uno de los tres/)
})

test('un cristal sin tinte solo desenfoca, y se lee y se quita', () => {
  const file = join(folder, 'sin-tinte.primecut')
  core.newProject(file, { format: '16:9', seconds: 4 })
  call('primecut_capas', { proyecto: file, capas: [{ tipo: 'forma', nombre: 'Marco: cristal', forma: 'rect', ancho: 0.5, alto: 0.3, color: '#ffffff07', en: 0, hasta: 2, sinTinte: true }] })
  const saved = core.load(file)
  const marco = saved.items.find((i) => i.name === 'Marco: cristal')!
  assert.equal(marco.title!.clearGlass, true)
  assert.equal(spec(saved, core.ordered(saved).indexOf(marco) + 1).sinTinte, true)
  call('primecut_capas', { proyecto: file, capas: [{ editar: 'Marco: cristal', sinTinte: false }] })
  assert.equal(core.load(file).items.find((i) => i.name === 'Marco: cristal')!.title!.clearGlass, undefined)
})

test('los estilos de dos textos se piden por su nombre y salen como dos capas editables', () => {
  const file = join(folder, 'dos-textos.primecut')
  core.newProject(file, { format: '16:9', seconds: 6 })
  assert.ok((call('primecut_catalogo', { que: 'biblioteca', completo: true }) as BibliotecaCatalogo).estilosDeDosTextos.some((p) => p.estiloDeDosTextos === 'neon-berlin'))
  call('primecut_capas', { proyecto: file, capas: [{ estiloDeDosTextos: 'neon-berlin', texto: 'Roma', segundoTexto: 'Mi rótulo', animado: true, en: 1, hasta: 4 }] })
  const saved = core.load(file)
  const layers = saved.items.filter((i) => i.name?.startsWith('Neón Berlín'))
  assert.equal(layers.length, 2)
  assert.deepEqual(layers.map((i) => i.title!.text).sort(), ['Mi rótulo', 'Roma'])
  assert.ok(layers.every((i) => i.at === 1 && Math.abs(i.to - i.from - 3) < 1e-9 && i.title!.animIn))
  // Cada capa se edita por su nombre.
  call('primecut_capas', { proyecto: file, capas: [{ editar: 'Neón Berlín: título', color: '#ff0000' }] })
  assert.throws(() => call('primecut_capas', { proyecto: file, capas: [{ estiloDeDosTextos: 'no-existe' }] }), /No existe el estilo de dos textos/)
})

/** Una imagen de prueba (PPM, que ffmpeg lee) con el color que diga `paint` en cada punto, de 0 a 1. */
function sample(name: string, paint: (x: number, y: number) => [number, number, number]): string {
  const [w, h] = [160, 90]
  const body = Buffer.alloc(w * h * 3)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) paint(x / (w - 1), y / (h - 1)).forEach((v, c) => (body[(y * w + x) * 3 + c] = Math.round(Math.max(0, Math.min(255, v))))) 
  const file = join(folder, `${name}.ppm`)
  writeFileSync(file, Buffer.concat([Buffer.from(`P6\n${w} ${h}\n255\n`), body]))
  return file
}
const glow = (dark: [number, number, number], hot: [number, number, number], k: number): [number, number, number] => dark.map((d, c) => d + (hot[c] - d) * k) as [number, number, number]

test('una imagen de referencia se convierte en paleta, degradado y colores de texto', (t) => {
  if (spawnSync(video.tool('ffmpeg'), ['-version']).status !== 0) return t.skip('sin FFmpeg')
  const bottom = sample('brillo-abajo', (x, y) => glow([7, 6, 15], [255, 80, 200], Math.exp(-(((x - 0.5) / 0.35) ** 2) - ((((y - 1.1) / 0.3)) ** 2))))
  const found = call('primecut_referencia', { imagen: bottom }) as ReferenciaResultado
  assert.equal(found.oscura, true)
  assert.ok(found.paleta.length >= 3 && found.paleta[0].porcentaje > 30, JSON.stringify(found.paleta))
  assert.match(found.degradado.diseno, /^oscuro-brillo-/, `${found.degradado.diseno}: ${found.degradado.porque}`)
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(found.acento.slice(i, i + 2), 16))
  assert.ok(r > 140 && b > 100 && g < 120, found.acento)
  assert.equal(found.degradado.material.tipo, 'degradado')
  // Una imagen clara y de dos colores de arriba abajo es un degradado vertical.
  const vertical = sample('vertical', (_x, y) => glow([253, 79, 80], [153, 14, 165], y))
  const claro = call('primecut_referencia', { imagen: vertical }) as ReferenciaResultado
  assert.match(claro.degradado.diseno, /^galaxia-/)
  assert.throws(() => call('primecut_referencia', { imagen: join(folder, 'no-existe.png') }), /No existe/)
})

test('la biblioteca propia guarda materiales y estilos de textos, y se piden por su id', (t) => {
  if (spawnSync(video.tool('ffmpeg'), ['-version']).status !== 0) return t.skip('sin FFmpeg')
  process.env.PRIMECUT_LIBRARY = join(folder, 'mi-biblioteca', 'biblioteca.json')
  try {
    const image = sample('para-guardar', (x, y) => glow([7, 6, 15], [60, 220, 255], Math.exp(-(((x - 0.5) / 0.4) ** 2) - ((((y - 1.1) / 0.3)) ** 2))))
    const saved = call('primecut_referencia', { imagen: image, guardar: 'Mi brillo azul' }) as ReferenciaResultado
    assert.equal(saved.guardado.guardado.material, 'mi-mi-brillo-azul')
    assert.ok(existsSync(process.env.PRIMECUT_LIBRARY))
    const named = biblioteca({ accion: 'guardarMaterial', nombre: 'Cristal rosa', material: { tipo: 'cristal', color: '#ff88cc', color2: '#ffffff' } })
    assert.equal(named.enLaAplicacion.startsWith('Guardada en el archivo'), true)
    assert.ok(named.materiales.some((m) => m.material === 'mi-cristal-rosa'))
    // Sale en el catálogo y se aplica a una capa.
    assert.ok((call('primecut_catalogo', { que: 'materiales', completo: true }) as MaterialesCatalogo).hechos.some((m) => m.material === 'mi-cristal-rosa'))
    const file = join(folder, 'propia.primecut')
    core.newProject(file, { format: '16:9', seconds: 6 })
    call('primecut_capas', {
      proyecto: file,
      capas: [
        { tipo: 'texto', nombre: 'Titular', texto: 'HOLA', en: 1, hasta: 4, entrada: 'up|word|forward', material: 'mi-cristal-rosa', letra: 0.12 },
        { tipo: 'texto', nombre: 'Rótulo', texto: 'mundo', en: 1.5, hasta: 4, y: 0.62, letra: 0.04, color: '#ff0000' },
      ],
    })
    assert.equal(core.load(file).items.find((i) => i.name === 'Titular')!.title!.material!.kind, 'glass')
    const pack = biblioteca({ accion: 'guardarEstiloDeTextos', nombre: 'Mi cartel', proyecto: file, capas: ['Titular', 2] })
    assert.equal(pack.guardado.estiloDeDosTextos, 'mi-mi-cartel')
    assert.equal(pack.guardado.animado, true)
    // Se coloca en otro proyecto con otros textos, conservando cuándo entra cada uno.
    const other = join(folder, 'otra.primecut')
    core.newProject(other, { format: '16:9', seconds: 8 })
    call('primecut_capas', { proyecto: other, capas: [{ estiloDeDosTextos: 'mi-mi-cartel', texto: 'ADIÓS', segundoTexto: 'amigos', en: 2 }] })
    const placed = core.load(other).items.filter((i) => i.name?.startsWith('Mi cartel'))
    assert.deepEqual(placed.map((i) => i.title!.text).sort(), ['ADIÓS', 'amigos'])
    assert.deepEqual(placed.map((i) => i.at).sort(), [2, 2.5])
    assert.ok(placed.every((i) => i.title!.material === undefined || i.title!.material.kind === 'glass'))
    assert.ok((call('primecut_catalogo', { que: 'biblioteca', completo: true }) as BibliotecaCatalogo).estilosPropios.some((p) => p.estiloDeDosTextos === 'mi-mi-cartel'))
    const gone = biblioteca({ accion: 'quitar', id: 'mi-mi-cartel' })
    assert.ok(!gone.estilosDeTextos.some((p) => p.estiloDeDosTextos === 'mi-mi-cartel'))
    assert.throws(() => biblioteca({ accion: 'guardarEstiloDeTextos', nombre: 'Uno', proyecto: file, capas: ['Titular'] }), /al menos dos/)
  } finally {
    delete process.env.PRIMECUT_LIBRARY
  }
})

test('la biblioteca propia guarda transiciones, elementos, movimientos, estilos con fusión y plantillas, y se exporta e importa', () => {
  process.env.PRIMECUT_LIBRARY = join(folder, 'mi-biblioteca-2', 'biblioteca.json')
  try {
    const file = join(folder, 'fuente.primecut')
    core.newProject(file, { format: '9:16', seconds: 8 })
    call('primecut_capas', {
      proyecto: file,
      capas: [
        { tipo: 'ajuste', nombre: 'Transición zoom mío: efecto', en: 2, hasta: 2.6, efectos: [{ efecto: 'a-dolly', fuerza: 0 }], animar: { 'fuerza:a-dolly': [[2, 0], [2.3, 1], [2.6, 0]] } },
        { tipo: 'forma', nombre: 'Transición zoom mío: velo', forma: 'rect', ancho: 1, alto: 1, x: 0.5, y: 0.5, color: '#ffffff', en: 2, hasta: 2.6, claves: [{ en: 2, opacidad: 0 }, { en: 2.3, opacidad: 0.8 }, { en: 2.6, opacidad: 0 }] },
        { tipo: 'texto', nombre: 'Gigante', texto: 'MÁS', en: 1, hasta: 4, letra: 0.12, color: '#ffffff', fusion: 'difference', entrada: 'up|word|forward' },
        { tipo: 'texto', nombre: 'Rótulo', texto: 'rótulo', en: 1.2, hasta: 4, y: 0.62, letra: 0.04, color: '#ff0000', claves: [{ en: 1.2, y: 0.7, opacidad: 0 }, { en: 1.6, y: 0.62, opacidad: 1 }] },
      ],
    })
    // Una transición, un estilo con fusión y un movimiento.
    const transition = biblioteca({ accion: 'guardarTransicion', nombre: 'Zoom mío', proyecto: file, capas: ['Transición zoom mío: efecto', 'Transición zoom mío: velo'] })
    assert.equal(transition.guardado.elemento, 'mi-zoom-mio')
    assert.equal(transition.guardado.grupo, 'Transiciones')
    assert.equal(transition.transiciones.length, 1)
    const style = biblioteca({ accion: 'guardarEstiloDeTexto', nombre: 'Gigante diferencia', proyecto: file, capa: 'Gigante' })
    assert.equal(style.guardado.fusion, 'difference')
    const move = biblioteca({ accion: 'guardarMovimiento', nombre: 'Sube y aparece', proyecto: file, capa: 'Rótulo' })
    assert.equal(move.guardado.trayecto, 'mi-sube-y-aparece')
    const effect = biblioteca({ accion: 'guardarEfecto', nombre: 'Mi zoom', proyecto: file, capa: 'Transición zoom mío: efecto' })
    assert.equal(effect.efectos[0].nombre, 'Mi zoom')
    biblioteca({ accion: 'guardarPreajuste', nombre: 'Mi toque', proyecto: file, capa: 'Gigante' })
    biblioteca({ accion: 'guardarAcabado', nombre: 'Mi oro', colores: ['#f5d76e', '#b8860b'] })
    biblioteca({ accion: 'guardarCurva', nombre: 'Mi rampa', puntos: [0, 1, 0.5, 3, 1, 1] })
    const template = biblioteca({ accion: 'guardarPlantilla', nombre: 'Mi plantilla vertical', proyecto: file, nota: 'Zoom, gigante y rótulo' })
    assert.equal(template.plantillas.length, 1)
    assert.throws(() => biblioteca({ accion: 'guardarAcabado', nombre: 'Malo', colores: ['oro'] }), /#rrggbb/)

    // Salen en los catálogos y se piden por su id en otro proyecto.
    const catalog = call('primecut_catalogo', { que: 'biblioteca', completo: true }) as BibliotecaCatalogo
    assert.ok(catalog.elementos.some((e) => e.elemento === 'mi-zoom-mio' && e.grupo === 'Transiciones'))
    assert.ok(catalog.estilosDeTextoPropios.some((t) => t.estiloDeProyecto === 'mi-gigante-diferencia' && t.fusion === 'difference'))
    assert.ok((call('primecut_catalogo', { que: 'recorridos', completo: true }) as Recorrido[]).some((r) => r.trayecto === 'mi-sube-y-aparece'))
    assert.ok((call('primecut_catalogo', { que: 'materiales', completo: true }) as MaterialesCatalogo).hechos.some((m) => m.material === 'mi-mi-oro'))
    assert.ok((call('primecut_catalogo', { que: 'curvasDeVelocidad', completo: true }) as Curva[]).some((c) => c.curva === 'mi-mi-rampa'))
    assert.ok((call('primecut_plantillas', {}) as Plantilla[]).some((p) => p.id === 'mi-mi-plantilla-vertical'))
    const other = join(folder, 'destino.primecut')
    core.newProject(other, { format: '9:16', seconds: 10 })
    call('primecut_capas', {
      proyecto: other,
      capas: [{ elemento: 'mi-zoom-mio', en: 5 }, { estiloDeProyecto: 'mi-gigante-diferencia', texto: 'HOLA', en: 1, hasta: 4 }],
    })
    const placed = core.load(other)
    const adjustment = placed.items.find((i) => i.name === 'Transición zoom mío: efecto')!
    assert.equal(adjustment.at, 5, 'la transición entra donde se pide')
    assert.ok(adjustment.effects?.length)
    assert.equal(placed.items.find((i) => i.title?.text === 'HOLA')!.blend, 'difference', 'el texto conserva su fusión')
    const made = join(folder, 'desde-mi-plantilla.primecut')
    montada({ id: 'mi-mi-plantilla-vertical', proyecto: made })
    assert.ok(core.load(made).items.some((i) => i.title?.text === 'MÁS'))

    // Exportar deja un solo archivo; con otra biblioteca vacía, importarlo lo trae todo.
    const exported = join(folder, 'viaje', 'mi-biblioteca.json')
    const out = biblioteca({ accion: 'exportar', archivo: exported })
    assert.match(out.contiene, /1 transiciones.*1 movimientos.*1 efectos.*1 plantillas/)
    const data = json<LibraryJson>(readFileSync(exported, 'utf8'))
    assert.equal(data.version, 2)
    assert.ok(!JSON.stringify(data).includes(folder.replace(/\\/g, '\\\\')), 'ninguna ruta de tu equipo viaja')
    process.env.PRIMECUT_LIBRARY = join(folder, 'mi-biblioteca-3', 'biblioteca.json')
    assert.equal(biblioteca({ accion: 'listar' }).resumen, 'nada')
    const back = biblioteca({ accion: 'importar', archivo: exported })
    assert.match(back.importado, /1 transiciones/)
    assert.ok(back.transiciones.some((t) => t.elemento === 'mi-zoom-mio'))
    assert.throws(() => biblioteca({ accion: 'importar', archivo: join(folder, 'fuente.primecut') }), /nada que se pueda usar/)
    // Se quita por su id o su nombre.
    const gone = biblioteca({ accion: 'quitar', id: 'mi-zoom-mio' })
    assert.equal(gone.transiciones.length, 0)
    assert.equal(biblioteca({ accion: 'quitar', id: 'Mi zoom' }).efectos.length, 0)
  } finally {
    delete process.env.PRIMECUT_LIBRARY
    applyMine(emptyLibrary())
  }
})

test('un efecto nuevo con fórmulas, una curva y una foto propia se piden por su id y viajan en la biblioteca', (t) => {
  if (spawnSync(video.tool('ffmpeg'), ['-version']).status !== 0) return t.skip('sin FFmpeg')
  process.env.PRIMECUT_LIBRARY = join(folder, 'mi-biblioteca-4', 'biblioteca.json')
  try {
    const photo = join(folder, 'casa-roja.png')
    assert.equal(spawnSync(video.tool('ffmpeg'), ['-y', '-f', 'lavfi', '-i', 'color=red:s=640x360:d=1', '-frames:v', '1', photo]).status, 0)
    const saved = biblioteca({ accion: 'guardarImagen', nombre: 'Casa roja', archivo: photo })
    assert.equal(saved.guardado.foto, 'mi-img:casa-roja')
    assert.ok(saved.fotos[0].kb > 0)
    assert.throws(() => biblioteca({ accion: 'guardarImagen', nombre: 'Mala', archivo: join(folder, 'no-existe.png') }), /No existe|no es una foto/)

    // Un efecto nuevo: se valida, sale entre los efectos y se pone en una capa como los de fábrica.
    assert.throws(() => biblioteca({ accion: 'guardarEfectoNuevo', nombre: 'Malo', parametros: { zoom: 'process.exit(1)' } }), /no valen/)
    assert.throws(() => biblioteca({ accion: 'guardarEfectoNuevo', nombre: 'Sin nada', parametros: { inventado: '1' } }), /Ningún número/)
    const effect = biblioteca({ accion: 'guardarEfectoNuevo', nombre: 'Latido mío', parametros: { zoom: '1 + 0.3 * a * beat(t, 0.7, 5)', flash: '0.1 * a' } })
    assert.equal(effect.guardado.efecto, 'a-mi-latido-mio')
    assert.ok(JSON.stringify((call('primecut_catalogo', { que: 'filtros', buscar: 'latido' }) as FiltrosCatalogo).efectos.lista).includes('Latido mío'))
    const file = join(folder, 'con-efecto-nuevo.primecut')
    core.newProject(file, { format: '16:9', seconds: 6 })
    call('primecut_capas', {
      proyecto: file,
      capas: [
        { tipo: 'forma', nombre: 'Foto de la casa', forma: 'rect', ancho: 0.4, alto: 0.3, x: 0.5, y: 0.5, foto: 'mi-img:casa-roja', en: 0.5, hasta: 5 },
        { tipo: 'ajuste', nombre: 'Pulso', en: 1, hasta: 4, efectos: [{ efecto: 'a-mi-latido-mio', fuerza: 1 }] },
      ],
    })
    const loaded = core.load(file)
    assert.equal(loaded.items.find((i) => i.name === 'Pulso')!.effects![0].id, 'a-mi-latido-mio')
    assert.equal(loaded.items.find((i) => i.name === 'Foto de la casa')!.title!.shape!.photo, 'mi-img:casa-roja')
    assert.throws(() => call('primecut_capas', { proyecto: file, capas: [{ tipo: 'forma', nombre: 'Otra', forma: 'rect', foto: 'mi-img:no-existe', en: 0, hasta: 2 }] }), /No existe la foto propia/)

    // Una curva guardada se pide por su id.
    biblioteca({ accion: 'guardarCurva', nombre: 'Rampa', puntos: [0, 1, 0.5, 3, 1, 1] })
    assert.ok((call('primecut_catalogo', { que: 'curvasDeVelocidad', completo: true }) as Curva[]).some((c) => c.curva === 'mi-rampa'))

    // Una foto de tu equipo en un elemento o en una plantilla pasa a ser una foto de la biblioteca.
    const other = join(folder, 'foto-de-mi-equipo.primecut')
    core.newProject(other, { format: '16:9', seconds: 6 })
    call('primecut_capas', { proyecto: other, capas: [{ tipo: 'forma', nombre: 'Tarjeta: foto', forma: 'rect', ancho: 0.4, alto: 0.3, foto: photo, en: 0, hasta: 4 }] })
    const element = biblioteca({ accion: 'guardarElemento', nombre: 'Tarjeta con foto', proyecto: other, capas: ['Tarjeta: foto'] })
    assert.equal(element.fotos.length, 1, 'la misma foto no se repite')
    const template = biblioteca({ accion: 'guardarPlantilla', nombre: 'Plantilla con foto', proyecto: other })
    assert.equal(template.plantillas.length, 1)
    const stored = json<LibraryJson>(readFileSync(process.env.PRIMECUT_LIBRARY, 'utf8'))
    assert.ok(JSON.stringify(stored.elementos).includes('mi-img:casa-roja'))
    assert.ok(JSON.stringify(stored.proyectos).includes('mi-img:casa-roja'))
    assert.ok(!JSON.stringify(stored.elementos).includes('casa-roja.png') && !JSON.stringify(stored.proyectos).includes('casa-roja.png'), 'ninguna ruta de tu equipo')
    // Montar la plantilla trae la foto: la capa pide «mi-img:…» y la biblioteca la lleva.
    const made = join(folder, 'desde-plantilla-con-foto.primecut')
    montada({ id: 'mi-plantilla-con-foto', proyecto: made })
    assert.ok(core.load(made).items.some((i) => i.title?.shape?.photo === 'mi-img:casa-roja'))

    // Exportar e importar lleva también la foto y el efecto nuevo.
    const exported = join(folder, 'viaje-2', 'mi-biblioteca.json')
    biblioteca({ accion: 'exportar', archivo: exported })
    process.env.PRIMECUT_LIBRARY = join(folder, 'mi-biblioteca-5', 'biblioteca.json')
    const back = biblioteca({ accion: 'importar', archivo: exported })
    assert.match(back.importado, /1 efectos nuevos/)
    assert.match(back.importado, /1 fotos/)
    assert.ok(back.fotos.some((f) => f.foto === 'mi-img:casa-roja'))
    assert.equal(biblioteca({ accion: 'quitar', id: 'a-mi-latido-mio' }).efectosNuevos.length, 0)
  } finally {
    delete process.env.PRIMECUT_LIBRARY
    applyMine(emptyLibrary())
  }
})

test('una plantilla con video y sonido viaja en un paquete .zip y se monta entera en otra biblioteca', (t) => {
  if (spawnSync(video.tool('ffmpeg'), ['-version']).status !== 0) return t.skip('sin FFmpeg')
  const library = join(folder, 'paquete-a')
  process.env.PRIMECUT_LIBRARY = join(library, 'biblioteca.json')
  try {
    const clip = join(folder, 'toma-casa.mp4')
    const sound = join(folder, 'musica-casa.wav')
    assert.equal(spawnSync(video.tool('ffmpeg'), ['-y', '-f', 'lavfi', '-i', 'testsrc=s=320x240:d=2:r=10', '-f', 'lavfi', '-i', 'sine=d=2', '-shortest', '-pix_fmt', 'yuv420p', clip]).status, 0)
    assert.equal(spawnSync(video.tool('ffmpeg'), ['-y', '-f', 'lavfi', '-i', 'sine=frequency=440:d=2', sound]).status, 0)
    const file = join(folder, 'con-video.primecut')
    core.newProject(file, { format: '16:9', seconds: 6 })
    call('primecut_agregar_medio', { proyecto: file, archivo: clip, donde: 'encima', en: 1 })
    call('primecut_agregar_medio', { proyecto: file, archivo: sound, donde: 'audio', en: 0 })
    call('primecut_capas', { proyecto: file, capas: [{ tipo: 'texto', nombre: 'Titular', texto: 'MI CASA', en: 0.5, hasta: 5, letra: 0.1, color: '#ffffff' }] })

    const saved = biblioteca({ accion: 'guardarPlantilla', nombre: 'Casa con toma', proyecto: file })
    assert.equal(saved.medios.length, 2, 'el video y el sonido entran en la biblioteca')
    assert.deepEqual(saved.medios.map((m) => m.tipo).sort(), ['audio', 'video'])
    assert.ok(saved.medios.every((m) => m.enElEquipo && m.medio.startsWith('medios/')))
    const stored = json<LibraryJson>(readFileSync(join(library, 'biblioteca.json'), 'utf8'))
    assert.ok(stored.proyectos[0].data.media.every((m: string) => /^medios\/[\w.-]+$/.test(m)), 'solo rutas de la biblioteca, ninguna de tu equipo')
    assert.ok(!JSON.stringify(stored).includes(folder.replace(/\\/g, '\\\\')))
    // Guardar lo mismo otra vez no repite los archivos.
    assert.equal(biblioteca({ accion: 'guardarPlantilla', nombre: 'Casa con toma 2', proyecto: file }).medios.length, 2)
    // Un archivo suelto también se puede guardar.
    assert.equal(biblioteca({ accion: 'guardarMedio', nombre: 'Toma suelta', archivo: clip }).medios.length, 2, 'el mismo archivo no se copia dos veces')
    writeFileSync(join(folder, 'notas.txt'), 'hola')
    assert.throws(() => biblioteca({ accion: 'guardarMedio', nombre: 'Programa', archivo: join(folder, 'notas.txt') }), /no es un video/)

    // El JSON avisa de que no lleva los archivos; el paquete .zip sí.
    const soloJson = biblioteca({ accion: 'exportar', archivo: join(folder, 'paquete', 'solo.json') })
    assert.match(soloJson.aviso, /2 videos, sonidos o fotos grandes/)
    const zip = biblioteca({ accion: 'exportar', archivo: join(folder, 'paquete', 'mi-biblioteca.zip') })
    assert.equal(zip.archivos, 3)
    assert.ok(zip.mb > 0)
    const listed = spawnSync('tar', ['-tf', join(folder, 'paquete', 'mi-biblioteca.zip')], { encoding: 'utf8' })
    if (listed.status === 0) assert.equal(listed.stdout.split(/\r?\n/).filter(Boolean).length, 3, 'un programa de zip cualquiera lo abre')

    // En otro equipo (otra carpeta): se importa y trae los archivos; la plantilla se monta con su video y su sonido.
    const other = join(folder, 'paquete-b')
    process.env.PRIMECUT_LIBRARY = join(other, 'biblioteca.json')
    const sinArchivos = biblioteca({ accion: 'importar', archivo: join(folder, 'paquete', 'solo.json') })
    assert.equal(sinArchivos.sinArchivo.length, 2, 'con solo el JSON, dice qué falta')
    biblioteca({ accion: 'quitar', id: 'mi-casa-con-toma' })
    const back = biblioteca({ accion: 'importar', archivo: join(folder, 'paquete', 'mi-biblioteca.zip') })
    assert.equal(back.archivosDelPaquete, 2)
    assert.ok(back.medios.every((m) => m.enElEquipo))
    assert.equal(back.sinArchivo, undefined)
    const made = join(folder, 'montada.primecut')
    const mounted = montada({ id: 'mi-casa-con-toma', proyecto: made })
    assert.equal(mounted.sinArchivo, undefined)
    const project = core.load(made)
    assert.ok(project.items.some((i) => i.title?.text === 'MI CASA'))
    assert.ok(project.items.some((i) => i.lane > 0 && /\.mp4$/.test(i.mediaId) && existsSync(i.mediaId)), 'el video está en el proyecto y existe en este equipo')
    assert.ok(project.items.some((i) => i.lane < 0), 'el sonido también')

    // Un paquete con nombres peligrosos no escribe fuera de la carpeta «medios».
    const evil = join(folder, 'paquete', 'malo.zip')
    const payload = Buffer.from('x')
    const names = ['biblioteca.json', '../fuera.mp4', 'medios/../fuera2.mp4', 'medios/ok.mp4', 'medios/programa.exe']
    const body = Buffer.from(JSON.stringify({ version: 2, medios: [{ id: 'ok', name: 'ok', kind: 'video', file: 'medios/ok.mp4', bytes: 1 }, { id: 'x', name: 'x', kind: 'video', file: 'medios/../fuera.mp4', bytes: 1 }] }))
    const parts: Buffer[] = []
    const entries: { name: string; crc: number; size: number; offset: number }[] = []
    let offset = 0
    for (const name of names) {
      const data = name === 'biblioteca.json' ? body : payload
      const crc = crc32(data)
      const head = Buffer.from(localHeader(name, crc, data.length))
      entries.push({ name, crc, size: data.length, offset })
      parts.push(head, data)
      offset += head.length + data.length
    }
    parts.push(Buffer.from(directory(entries)))
    writeFileSync(evil, Buffer.concat(parts))
    const imported = biblioteca({ accion: 'importar', archivo: evil })
    assert.ok(existsSync(join(other, 'medios', 'ok.mp4')), 'lo bueno entra')
    assert.ok(!existsSync(join(other, 'fuera.mp4')) && !existsSync(join(other, '..', 'fuera.mp4')) && !existsSync(join(other, 'fuera2.mp4')) && !existsSync(join(other, 'medios', 'programa.exe')), 'lo malo no se escribe')
    assert.ok(!imported.medios.some((m) => m.medio.includes('..')))
  } finally {
    delete process.env.PRIMECUT_LIBRARY
    applyMine(emptyLibrary())
  }
})

test('un proyecto entero viaja en un solo paquete .primecutpack y se abre en otra carpeta con sus archivos', (t) => {
  if (spawnSync(video.tool('ffmpeg'), ['-version']).status !== 0) return t.skip('sin FFmpeg')
  const clip = join(folder, 'toma-paquete.mp4')
  const sound = join(folder, 'musica-paquete.wav')
  assert.equal(spawnSync(video.tool('ffmpeg'), ['-y', '-f', 'lavfi', '-i', 'testsrc=s=320x240:d=2:r=10', '-f', 'lavfi', '-i', 'sine=d=2', '-shortest', '-pix_fmt', 'yuv420p', clip]).status, 0)
  assert.equal(spawnSync(video.tool('ffmpeg'), ['-y', '-f', 'lavfi', '-i', 'sine=frequency=440:d=2', sound]).status, 0)
  const file = join(folder, 'para-paquete.primecut')
  core.newProject(file, { format: '16:9', seconds: 6 })
  call('primecut_agregar_medio', { proyecto: file, archivo: clip, donde: 'encima', en: 1 })
  call('primecut_agregar_medio', { proyecto: file, archivo: sound, donde: 'audio', en: 0 })
  call('primecut_capas', { proyecto: file, capas: [{ tipo: 'texto', nombre: 'Titular', texto: 'MI PAQUETE', en: 0.5, hasta: 5, color: '#ffffff' }] })

  const info = paquete({ accion: 'info', proyecto: file })
  assert.equal(info.archivos, 2)
  assert.deepEqual(info.faltan, [])
  assert.ok(info.bytes > 0)

  const pack = join(folder, 'salida', 'para-paquete.primecutpack')
  const made = paquete({ accion: 'exportar', proyecto: file, archivo: pack })
  assert.equal(made.archivos, 2)
  assert.ok(existsSync(pack))
  // Es un .zip de verdad: lo abre cualquier programa de zip y no lleva rutas de este equipo.
  const listed = spawnSync('tar', ['-tf', pack], { encoding: 'utf8' })
  if (listed.status === 0) {
    const names = listed.stdout.split(/\r?\n/).filter(Boolean).sort()
    assert.deepEqual(names, ['Medios/musica-paquete.wav', 'Medios/toma-paquete.mp4', 'proyecto.primecut'])
  }

  // «En otro equipo»: otra carpeta de proyectos. Se saca todo y el proyecto queda abierto con sus archivos.
  const other = join(folder, 'otro-equipo')
  mkdirSync(other, { recursive: true })
  process.env.PRIMECUT_PROJECTS = other
  try {
    const opened = paquete({ accion: 'importar', archivo: pack })
    assert.ok(existsSync(opened.proyecto) && opened.proyecto.startsWith(other))
    const project = core.load(opened.proyecto)
    assert.ok(project.items.some((i) => i.title?.text === 'MI PAQUETE'))
    assert.equal(project.media.length, 2)
    assert.ok(project.media.every((m) => existsSync(m)), 'todos sus archivos están en este equipo')
    assert.ok(project.media.every((m) => m.startsWith(other)), 'y son los del paquete, no los originales')
  } finally {
    delete process.env.PRIMECUT_PROJECTS
  }
})

test('un paquete con nombres peligrosos no escribe fuera de «Medios» ni saca programas', () => {
  const evil = join(folder, 'salida', 'malo.primecutpack')
  const names = ['proyecto.primecut', '../fuera.mp4', 'Medios/../fuera2.mp4', 'Medios/ok.mp4', 'Medios/programa.exe', 'Medios/sub/otro.mp4']
  const body = Buffer.from(JSON.stringify({ version: 1, name: 'Malo', media: ['Medios/ok.mp4'], clips: [] }))
  const parts: Buffer[] = []
  const entries: { name: string; crc: number; size: number; offset: number }[] = []
  let offset = 0
  for (const name of names) {
    const data = name === 'proyecto.primecut' ? body : Buffer.from('x')
    const head = Buffer.from(localHeader(name, crc32(data), data.length))
    entries.push({ name, crc: crc32(data), size: data.length, offset })
    parts.push(head, data)
    offset += head.length + data.length
  }
  parts.push(Buffer.from(directory(entries)))
  mkdirSync(join(folder, 'salida'), { recursive: true })
  writeFileSync(evil, Buffer.concat(parts))
  const into = join(folder, 'proyectos-malos')
  process.env.PRIMECUT_PROJECTS = into
  try {
    const opened = paquete({ accion: 'importar', archivo: evil })
    assert.ok(existsSync(join(opened.carpeta, 'Medios', 'ok.mp4')), 'lo bueno entra')
    assert.ok(!existsSync(join(opened.carpeta, 'Medios', 'programa.exe')), 'nada ejecutable')
    assert.ok(!existsSync(join(opened.carpeta, 'Medios', 'sub')), 'nada en subcarpetas')
    assert.ok(!existsSync(join(into, 'fuera.mp4')) && !existsSync(join(into, 'Paquetes', 'fuera.mp4')) && !existsSync(join(folder, 'fuera.mp4')))
    assert.throws(() => paquete({ accion: 'importar', archivo: join(folder, 'salida', 'no-existe.primecutpack') }), /No existe/)
    assert.throws(() => paquete({ accion: 'importar', archivo: join(core.ROOT, 'AGENTS.md') }), /no es un paquete/)
  } finally {
    delete process.env.PRIMECUT_PROJECTS
  }
})

test('las plantillas de subtítulos están en el catálogo y valen como pieza con sus tiempos por palabra', () => {
  const catalog = call('primecut_catalogo', { que: 'plantillasDeSubtitulos', completo: true }) as SubtitulosCatalogo
  const found = catalog.resultado ?? catalog
  const list = (found.plantillas ?? found) as unknown as { id: string; tipo: string; grupo: string }[]
  assert.ok(list.length >= 30, `solo ${list.length}`)
  assert.ok(list.every((p) => p.tipo === `sub-${p.id}`))
  assert.ok(['Redes', 'Resaltado', 'Cajas', 'Cine', 'Aparecen', 'Clásicos'].every((g) => list.some((p) => p.grupo === g)))
  const file = join(folder, 'subtitulos.primecut')
  core.newProject(file, { format: '9:16', seconds: 6 })
  call('primecut_capas', { proyecto: file, capas: [{ tipo: 'pieza', pieza: 'sub-viral', nombre: 'Frase', texto: 'Hola mundo', segundoTexto: '0.00|0.40\n0.40|0.90', en: 1, hasta: 3 }] })
  const item = core.load(file).items.find((i) => i.title?.graphic?.kind === 'sub-viral')
  assert.ok(item, 'la plantilla se puso como pieza')
  assert.equal(item.title?.text, 'Hola mundo')
  assert.equal(item.title?.graphic?.second, '0.00|0.40\n0.40|0.90')
})


test('los ejemplos de la guía «crear» se ejecutan y la pieza propia se crea, se lee y se edita', () => {
  // El texto está partido en «crear» y «crear-ejemplos»: los ejemplos siguen siendo los mismos.
  const guide = [readFileSync(join(core.ROOT, 'agent/skills/primecut/crear.md'), 'utf8'), readFileSync(join(core.ROOT, 'agent/skills/primecut/crear-ejemplos.md'), 'utf8')].join('\n')
  const examples = [...guide.matchAll(/```js\r?\n([\s\S]*?)```/g)].map((m) => m[1])
  assert.ok(examples.length >= 3, `solo ${examples.length} ejemplos`)
  for (const example of examples) {
    const result = probarPieza(example, { ancho: 1778, alto: 1000, colores: ['#3b4bff', '#7b2cff', '#0aa3ff'], texto: 'Hola mundo', segundo: 'Subtítulo', valor: 7 })
    assert.equal(result.ok, true, result.error?.mensaje)
    assert.ok(result.dibujos > 0)
  }
  const file = join(folder, 'propia.primecut')
  core.newProject(file, { format: '9:16', seconds: 4, overwrite: true })
  const made = call('primecut_crear_pieza', { proyecto: file, nombre: 'Propia', codigo: 'circulo(W * 0.5, H * 0.5, 120, color)', texto: 'Hola', en: 0.5, hasta: 2.5 }) as { capa: number; pasos: number; avisos: string[] }
  assert.equal(made.capa, 1)
  assert.ok(made.pasos > 0)
  const session = core.load(file)
  const item = session.items.find((i) => i.title?.graphic?.kind === 'propia')
  assert.ok(item)
  assert.equal(item.title?.graphic?.code, 'circulo(W * 0.5, H * 0.5, 120, color)')
  const spec = specOf(session, 1) as { codigo?: string }
  assert.equal(spec.codigo, 'circulo(W * 0.5, H * 0.5, 120, color)')
  call('primecut_cambiar', { proyecto: file, capa: 1, codigo: 'caja(100, 100, 200, 90, 12, color)' })
  assert.equal(core.load(file).items[0].title?.graphic?.code, 'caja(100, 100, 200, 90, 12, color)')
  assert.throws(() => call('primecut_cambiar', { proyecto: file, capa: 1, codigo: 'this.x' }), /línea 1/)
  const beforeLibrary = process.env.PRIMECUT_LIBRARY
  process.env.PRIMECUT_LIBRARY = join(folder, 'biblioteca-propia.json')
  try {
    const saved = call('primecut_crear_pieza', { proyecto: file, editar: 1, codigo: 'circulo(10, 10, 5, color)', guardarComo: 'Mi pieza propia' }) as { guardado?: { guardado?: { elemento?: string } } }
    assert.ok(saved.guardado?.guardado?.elemento)
  } finally {
    if (beforeLibrary === undefined) delete process.env.PRIMECUT_LIBRARY
    else process.env.PRIMECUT_LIBRARY = beforeLibrary
  }
  // El paquete y el proyecto llevan el código; al abrir se sigue usando.
  assert.match(readFileSync(file, 'utf8'), /circulo\(10, 10, 5, color\)/)
})

test('crear_pieza devuelve sus ajustes y los fija sin reescribir el código', () => {
  const file = join(folder, 'ajustes-pieza.primecut')
  core.newProject(file, { format: '9:16', seconds: 4, overwrite: true })
  const codigo = `const r = ajuste('Radio', 100, 10, 300, 5)\nconst c = ajusteColor('Color', '#ff0000')\ncirculo(W * 0.5, H * 0.5, r, c)`
  const made = call('primecut_crear_pieza', { proyecto: file, codigo, ajustes: { Radio: 220, Color: '#00ff00' } }) as { capa: number; ajustes: { nombre: string; tipo: string; valor: unknown; minimo?: number; maximo?: number }[]; avisos: string[] }
  assert.equal(made.capa, 1)
  assert.deepEqual(made.ajustes.map((a) => [a.nombre, a.tipo]), [['Radio', 'numero'], ['Color', 'color']])
  assert.equal(made.ajustes[0].valor, 220)
  assert.equal(made.ajustes[0].minimo, 10)
  assert.equal(made.ajustes[0].maximo, 300)
  assert.equal(made.avisos.length, 0)
  assert.deepEqual(core.load(file).items[0].title?.graphic?.ajustes, { Radio: 220, Color: '#00ff00' })
  // Con «editar» y solo ajustes no hace falta mandar el código.
  const editado = call('primecut_crear_pieza', { proyecto: file, editar: 1, ajustes: { Radio: 80 } }) as { ajustes: { nombre: string; valor: unknown }[] }
  assert.equal(editado.ajustes.find((a) => a.nombre === 'Radio')?.valor, 80)
  const item = core.load(file).items[0]
  assert.equal(item.title?.graphic?.code, codigo)
  assert.deepEqual(item.title?.graphic?.ajustes, { Radio: 80, Color: '#00ff00' })

  const autoFile = join(folder, 'ajustes-auto.primecut')
  core.newProject(autoFile, { format: '16:9', seconds: 4, overwrite: true })
  const auto = call('primecut_crear_pieza', { proyecto: autoFile, codigo: 'const r = 20\ncirculo(0, 0, r, color)' }) as { ajustes: { nombre: string; automatico?: boolean }[]; avisos: string[] }
  assert.equal(auto.ajustes[0].nombre, 'R')
  assert.equal(auto.ajustes[0].automatico, true)
  assert.match(auto.avisos.join(' '), /no podrá cambiarlo fácilmente/)
  const conValor = call('primecut_crear_pieza', { proyecto: autoFile, editar: 1, ajustes: { R: 60 } }) as { ajustes: { nombre: string; valor: unknown }[] }
  assert.equal(conValor.ajustes[0].valor, 60)
  assert.match(core.load(autoFile).items[0].title?.graphic?.code ?? '', /const r = 60/)
})

test('crear_pieza revisa el guion con lo que la capa ya tiene', () => {
  const file = join(folder, 'contexto-pieza.primecut')
  core.newProject(file, { format: '16:9', seconds: 4, overwrite: true })
  call('primecut_crear_pieza', { proyecto: file, codigo: 'circulo(0, 0, 10, color)', texto: 'Hola', colores: ['#112233', '#445566', '#778899'] })
  // Al editar solo el código, colores[2] y el texto siguen siendo los de la capa.
  const codigo = `const tinte = ajusteColor('Tinte', colores[2])
const frase = ajusteTexto('Frase', texto)
const d = g.createLinearGradient(0, 0, W, 0)
d.addColorStop(0, colores[2])
d.addColorStop(1, tinte)
circulo(0, 0, 10, d)
escribir(frase, 10, 10, 20, tinte)`
  const editado = call('primecut_crear_pieza', { proyecto: file, editar: 1, codigo }) as { ajustes: { nombre: string; valor: unknown }[] }
  assert.deepEqual(editado.ajustes.map((a) => a.valor), ['#778899', 'Hola'])
})

test('crear_pieza admite pista, claves y String, y si la pista está ocupada la pone sola al lado', () => {
  const file = join(folder, 'pista-pieza.primecut')
  core.newProject(file, { format: '16:9', seconds: 4, overwrite: true })
  const codigo = 'escribir(String(Number("40") + 2), 100, 100, 40, color)'
  call('primecut_crear_pieza', { proyecto: file, codigo, pista: 3, claves: [{ en: 0, x: 0.2 }, { en: 2, x: 0.8 }] })
  const puesta = core.load(file).items[0]
  assert.equal(puesta.lane, 3)
  assert.equal(puesta.keys?.length, 2)
  const movida = call('primecut_crear_pieza', { proyecto: file, editar: 1, pista: 5, claves: [{ en: 0, y: 0.3 }, { en: 1, y: 0.6 }, { en: 3, y: 0.4 }] }) as { capa: number }
  assert.equal(movida.capa, 1)
  assert.equal(core.load(file).items[0].lane, 5)
  assert.equal(core.load(file).items[0].keys?.length, 3)
  const otra = call('primecut_crear_pieza', { proyecto: file, codigo, pista: 5 }) as { aviso?: string }
  assert.match(otra.aviso ?? '', /pista 5 estaba ocupada/)
  assert.deepEqual(core.load(file).items.map((i) => i.lane), [5, 6])
  call('primecut_crear_pieza', { proyecto: file, editar: 2, estela: 4 })
  assert.equal(core.load(file).items[0].title?.graphic?.shutter, 4)
  assert.throws(() => call('primecut_crear_pieza', { proyecto: file, editar: 2, estela: 9 }), /«estela» va de 0/)
})
