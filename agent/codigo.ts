/**
 * Videos escritos en código: el sistema propio de Prime Cut Pro para hacer video con código (sin Remotion ni
 * HyperFrames). Un módulo JavaScript (.mjs) exporta la composición —nombre, formato, duración y capas con el mismo
 * vocabulario que primecut_capas: textos, formas, piezas, fotos, videos, sonido y capas HTML— y aquí se convierte en
 * un proyecto .primecut editable. Con una tabla sale un video por fila; con «exportar», el MP4; y `cli codigo
 * --vigilar` lo rehace cada vez que se guarda el archivo y lo enseña en la aplicación abierta.
 */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, watch, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { basename, dirname, extname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { applyLayers } from './layers.ts'
import * as core from './core.ts'
import { rowsOf } from './variants.ts'
import { fail } from './toolkit.ts'

type Spec = Record<string, unknown>

/** Lo que devuelve el módulo: la composición de un video. */
export interface Composicion {
  nombre?: string
  formato?: string
  segundos?: number
  fps?: number
  resolucion?: number
  desenfoque?: number
  marcadores?: Record<string, unknown>[]
  capas: Spec[]
}

/** Lo que recibe el módulo si exporta una función: la fila de la tabla (si hay) y su número. */
export interface Contexto {
  datos: Record<string, string>
  indice: number
  total: number
}

const FORMATOS = ['16:9', '9:16', '1:1', '4:5']
const CLAVES = new Set(['nombre', 'formato', 'segundos', 'fps', 'resolucion', 'desenfoque', 'marcadores', 'capas'])

const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

/** Comprueba lo que devolvió el módulo y lo deja con sus tipos. */
export function leerComposicion(valor: unknown, de: string): Composicion {
  if (!esObjeto(valor)) fail(`${de} tiene que exportar por defecto la composición: export default { formato, segundos, capas: [...] } (o una función que la devuelva).`)
  const v = valor as Record<string, unknown>
  const raras = Object.keys(v).filter((k) => !CLAVES.has(k))
  if (raras.length) fail(`${de}: no conozco ${raras.map((k) => `«${k}»`).join(', ')}. Una composición lleva ${[...CLAVES].join(', ')}.`)
  const lista: unknown[] = Array.isArray(v.capas) ? v.capas : []
  if (!lista.length) fail(`${de}: falta «capas», la lista de capas (como en primecut_capas).`)
  const capas = lista.map((capa, i) => (esObjeto(capa) ? capa : fail(`${de}: la capa ${i + 1} tiene que ser un objeto {…}.`)))
  const texto = (k: string) => (v[k] === undefined ? undefined : typeof v[k] === 'string' ? v[k] : fail(`${de}: «${k}» es un texto.`))
  const numero = (k: string) => (v[k] === undefined ? undefined : typeof v[k] === 'number' && Number.isFinite(v[k]) ? v[k] : fail(`${de}: «${k}» es un número.`))
  const formato = texto('formato')
  if (formato !== undefined && !FORMATOS.includes(formato)) fail(`${de}: «formato» es ${FORMATOS.join(', ')}.`)
  const segundos = numero('segundos')
  if (segundos !== undefined && segundos <= 0) fail(`${de}: «segundos» tiene que ser mayor que 0.`)
  const marcadores = v.marcadores === undefined ? undefined : Array.isArray(v.marcadores) && v.marcadores.every(esObjeto) ? v.marcadores : fail(`${de}: «marcadores» es una lista de { en, nombre }.`)
  return { nombre: texto('nombre'), formato, segundos, fps: numero('fps'), resolucion: numero('resolucion'), desenfoque: numero('desenfoque'), marcadores, capas }
}

/** Carga el módulo de nuevo (sin la copia que Node guarda) y le pide la composición. */
/** El módulo existe y es JavaScript: se comprueba al momento, antes de cargarlo. Devuelve su ruta completa. */
export function comprobarModulo(archivo: string): string {
  const ruta = resolve(archivo)
  if (!/^\.(mjs|js)$/i.test(extname(ruta))) fail('El video en código es un módulo JavaScript: un archivo .mjs (o .js con "type": "module").')
  if (!existsSync(ruta) || !statSync(ruta).isFile()) fail(`No existe ${ruta}.`)
  return ruta
}

export async function cargarComposicion(archivo: string, contexto: Contexto): Promise<Composicion> {
  const ruta = comprobarModulo(archivo)
  let modulo: Record<string, unknown>
  try {
    modulo = (await import(`${pathToFileURL(ruta).href}?v=${statSync(ruta).mtimeMs}-${Date.now()}`)) as Record<string, unknown>
  } catch (error) {
    return fail(`No se pudo cargar ${basename(ruta)}: ${error instanceof Error ? error.message : String(error)}`)
  }
  const exportado = modulo.default
  if (exportado === undefined) fail(`${basename(ruta)} no tiene «export default»: exporta la composición o una función que la devuelva.`)
  let valor: unknown
  try {
    valor = typeof exportado === 'function' ? await (exportado as (c: Contexto) => unknown)(contexto) : exportado
  } catch (error) {
    return fail(`${basename(ruta)} falló al montar la composición${contexto.total > 1 ? ` (fila ${contexto.indice + 1})` : ''}: ${error instanceof Error ? error.message : String(error)}`)
  }
  return leerComposicion(valor, basename(ruta))
}

// ---------- Qué proyectos salieron del código ----------

/** Dónde se apunta la huella de cada proyecto hecho desde código: si cambia, alguien lo retocó y no se pisa. */
const registro = () => process.env.PRIMECUT_CODIGO_REGISTRO || join(process.env.LOCALAPPDATA || join(homedir() || tmpdir(), 'AppData', 'Local'), 'Prime Cut Pro', 'codigo.json')

function huellas(): Record<string, string> {
  try {
    const leido: unknown = JSON.parse(readFileSync(registro(), 'utf8'))
    return esObjeto(leido) ? Object.fromEntries(Object.entries(leido).filter((e): e is [string, string] => typeof e[1] === 'string')) : {}
  } catch {
    return {} // Aún no hay ninguno.
  }
}

const huella = (ruta: string) => createHash('sha1').update(readFileSync(ruta)).digest('hex')

function apuntar(ruta: string): void {
  const todas = huellas()
  todas[ruta.toLowerCase()] = huella(ruta)
  mkdirSync(dirname(registro()), { recursive: true })
  writeFileSync(registro(), JSON.stringify(todas, null, 1))
}

/** ¿Se puede rehacer? Si existe, tiene que seguir tal como lo dejó el código la última vez. */
function sePuedeRehacer(ruta: string): boolean {
  if (!existsSync(ruta)) return true
  return huellas()[ruta.toLowerCase()] === huella(ruta)
}

// ---------- Montar ----------

export interface Opciones {
  archivo: string
  /** El .primecut que sale (sin tabla); por defecto, junto al módulo y con su nombre. */
  proyecto?: string
  /** Una tabla .csv o .json: un video por fila. */
  tabla?: string
  filas?: unknown
  /** Con tabla: dónde dejar los proyectos (por defecto, una carpeta con el nombre del módulo). */
  carpeta?: string
  sobrescribir?: boolean
}

/** El nombre base del módulo: «intro.video.mjs» → «intro». */
const base = (archivo: string) => basename(archivo).replace(/(\.video)?\.(mjs|js)$/i, '')

/** Un nombre de archivo válido en Windows: sin los caracteres prohibidos ni los de control. */
const seguro = (texto: string) =>
  [...texto.replace(/[/\\]/g, '-').replace(/[<>:"|?*]/g, '')]
    .filter((letra) => letra.charCodeAt(0) >= 32)
    .join('').replace(/\s+/g, ' ').trim().slice(0, 80)

/** Monta un proyecto con la composición. Devuelve la ruta y lo que salió. */
function montar(ruta: string, c: Composicion, sobrescribir: boolean, desde: string) {
  if (!sobrescribir && !sePuedeRehacer(ruta))
    fail(`${ruta} se cambió después de hacerlo desde el código (en la aplicación o a mano): no lo piso. Pide «sobrescribir» o usa otro «proyecto».`)
  // Se monta aparte: si una capa falla, el proyecto que había sigue entero.
  const aparte = join(tmpdir(), `primecut-codigo-${process.pid}-${Date.now()}.primecut`)
  let hecho: ReturnType<typeof applyLayers>
  let s: core.Session
  // Las rutas de fotos, videos y sonidos se leen desde la carpeta del módulo, como sus import.
  const antes = process.cwd()
  try {
    process.chdir(desde)
    s = core.newProject(aparte, { name: c.nombre || basename(ruta, '.primecut'), format: c.formato, seconds: c.segundos })
    hecho = applyLayers(s, c.capas)
    core.settings(s, { name: c.nombre, format: c.formato, seconds: c.segundos, fps: c.fps, resolution: c.resolucion, blur: c.desenfoque, markers: c.marcadores })
  } finally {
    process.chdir(antes)
    rmSync(aparte, { force: true })
  }
  mkdirSync(dirname(ruta), { recursive: true })
  s.file = ruta
  core.save(s)
  apuntar(s.file)
  return { proyecto: s.file, nombre: s.name, formato: s.format, segundos: core.seconds(s), capas: s.items.length, ...(hecho.aviso ? { aviso: hecho.aviso } : {}) }
}

/*
 * Lo que se puede comprobar sin cargar el módulo (que existe, la ruta del proyecto, la tabla) falla al momento, como
 * en las demás órdenes; solo cargarlo y montarlo espera.
 */

/** El video que describe el módulo, como proyecto editable. */
export function unVideo(o: Opciones) {
  const archivo = comprobarModulo(o.archivo)
  const ruta = core.projectPath(o.proyecto ?? join(dirname(archivo), `${base(archivo)}.primecut`))
  return (async () => {
    const c = await cargarComposicion(archivo, { datos: {}, indice: 0, total: 1 })
    return { ...montar(ruta, c, Boolean(o.sobrescribir), dirname(archivo)), codigo: archivo }
  })()
}

/** Un video por fila de la tabla (o de «filas»). */
export function variosVideos(o: Opciones) {
  const archivo = comprobarModulo(o.archivo)
  const filas = rowsOf(o.tabla, o.filas)
  const carpeta = resolve(o.carpeta ?? join(dirname(archivo), base(archivo)))
  return (async () => {
    mkdirSync(carpeta, { recursive: true })
    const hechos = []
    for (const [indice, datos] of filas.entries()) {
      const c = await cargarComposicion(archivo, { datos, indice, total: filas.length })
      const nombre = seguro(datos.archivo || c.nombre || `${base(archivo)}-${indice + 1}`) || `${base(archivo)}-${indice + 1}`
      hechos.push(montar(core.projectPath(join(carpeta, `${nombre}.primecut`)), c, Boolean(o.sobrescribir), dirname(archivo)))
    }
    return { codigo: archivo, carpeta, videos: hechos.length, proyectos: hechos }
  })()
}

// ---------- Vigilar ----------

/**
 * `cli codigo intro.mjs --vigilar`: rehace el proyecto cada vez que se guarda el módulo. Si Prime Cut Pro está
 * abierto (con Agentes encendido), lo abre la primera vez y después le pone cada versión nueva, solo mientras siga
 * abierto ese mismo proyecto y nadie lo haya cambiado en la ventana.
 */
export async function vigilar(o: Opciones, decir: (texto: string) => void, enVivo: { ask: <T extends object>(orden: Record<string, unknown>, minutos?: number) => T }): Promise<never> {
  const archivo = resolve(o.archivo)
  let abierto: { id: string; version: string } | null = null
  let avisado = false
  const rehacer = async () => {
    try {
      const hecho = await unVideo({ ...o, archivo })
      decir(`✓ ${new Date().toLocaleTimeString('es')} · ${hecho.capas} capas, ${hecho.segundos} s → ${hecho.proyecto}${hecho.aviso ? ` (${hecho.aviso})` : ''}`)
      try {
        if (!abierto) {
          enVivo.ask({ orden: 'abrirArchivo', ruta: hecho.proyecto }, 6)
          const estado = enVivo.ask<{ id: string; version: string }>({ orden: 'estado' })
          abierto = { id: estado.id, version: estado.version }
          decir('  Abierto en Prime Cut Pro: cada vez que guardes, se pone al momento.')
          return
        }
        const estado = enVivo.ask<{ id: string; version: string }>({ orden: 'estado' })
        if (estado.id !== abierto.id) {
          decir('  En la aplicación hay otro proyecto abierto: no lo toco. Vuelve a abrir este para verlo en vivo.')
          return
        }
        if (estado.version !== abierto.version) {
          decir('  Lo cambiaste en la ventana: no lo piso. Pasa ese cambio al código (o ciérralo y vuelve a vigilar).')
          return
        }
        const puesto = enVivo.ask<{ version: string }>({ orden: 'poner', base: abierto.version, proyecto: JSON.parse(readFileSync(hecho.proyecto, 'utf8')) }, 10)
        abierto = { id: abierto.id, version: puesto.version }
      } catch (error) {
        if (!avisado) decir(`  Sin la aplicación (${error instanceof Error ? error.message : String(error)}): sigo rehaciendo el archivo.`)
        avisado = true
      }
    } catch (error) {
      decir(`✗ ${error instanceof Error ? error.message : String(error)}`)
    }
  }
  await rehacer()
  decir(`Vigilando ${archivo}. Ctrl+C para terminar.`)
  let espera: NodeJS.Timeout | undefined
  watch(dirname(archivo), (_, cual) => {
    if (cual && resolve(dirname(archivo), cual.toString()) !== archivo && !/\.(mjs|js|json|csv)$/i.test(cual.toString())) return
    clearTimeout(espera)
    // Un editor guarda en varios pasos: se espera a que termine.
    espera = setTimeout(() => void rehacer(), 250)
  })
  return new Promise<never>(() => {})
}
