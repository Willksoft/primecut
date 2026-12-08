/**
 * Los plugins (ver ui/src/model/plugins.ts) desde las herramientas: listarlos, ver sus ajustes, probar en qué capas
 * se convierten, crear plugins nuevos (van a la biblioteca propia y salen en la aplicación, en el módulo «Plugins»)
 * y usarlos en capas.json con `"plugin": "id"` y `"ajustesDelPlugin": {…}`.
 */
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { inflateRawSync } from 'node:zlib'
import { pluginsInFile, problemsOf } from '../ui/src/model/plugin-check.ts'
import { isPackage, MANIFEST, MOST_PACKAGE_BYTES, packageName, packPlugins, PLUGIN_EXTENSION } from '../ui/src/model/plugin-package.ts'
import { readZip } from '../ui/src/model/zip.ts'
import { textAnimationOf } from '../ui/src/model/plugin-parts.ts'
import {
  PLUGINS,
  resolveActions,
  tidyPlugin,
  valuesOf,
  visibleControls,
  type PluginAction,
  type PluginDef,
} from '../ui/src/model/plugins.ts'
import { UsageError } from './core.ts'
import { readMine, savePluginDef } from './biblioteca.ts'

type Spec = Record<string, unknown>

const fail = (message: string): never => {
  throw new UsageError(message)
}
const isObject = (v: unknown): v is Spec => typeof v === 'object' && v !== null && !Array.isArray(v)

/** La carpeta «Plugins» de Documentos: cada .pcp o .json que se copie ahí está instalado (en la aplicación, al abrir el módulo). */
export const pluginFolder = (): string => process.env.PRIMECUT_PLUGINS ?? join(homedir(), 'Documents', 'Prime Cut Pro', 'Plugins')

const isPluginFile = (name: string) => /\.(pcp|json)$/i.test(name)

/**
 * El JSON de un archivo de plugin: el plugin.json de un .pcp (ver ui/src/model/plugin-package.ts) o el .json tal cual,
 * sin la marca de orden de bytes que deja el Bloc de notas (trimStart la quita).
 */
function readJsonFile(path: string): unknown {
  const bytes = readFileSync(path)
  if (!path.toLowerCase().endsWith(PLUGIN_EXTENSION)) return JSON.parse(bytes.toString('utf8').trimStart()) as unknown
  if (bytes.length > MOST_PACKAGE_BYTES) fail(`${path} pesa demasiado para ser un plugin (como mucho 2 MB).`)
  const data = new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.length)
  if (!isPackage(data)) fail(`${path} no es un .pcp (está dañado o es de otro tipo).`)
  const files = readZip(data, (raw) => new Uint8Array(inflateRawSync(raw)))
  const manifest = files.find((f) => f.name === MANIFEST) ?? files.find((f) => f.name.endsWith(`/${MANIFEST}`)) ?? fail(`${path} no trae «${MANIFEST}».`)
  return JSON.parse(new TextDecoder().decode(manifest.data).trimStart()) as unknown
}

/** Los plugins válidos de la carpeta «Plugins» (los que fallan se saltan: los cuenta «instalar»). */
export function folderPlugins(): PluginDef[] {
  const folder = pluginFolder()
  if (!existsSync(folder)) return []
  const out: PluginDef[] = []
  for (const file of readdirSync(folder).filter(isPluginFile).slice(0, 300)) {
    try {
      const path = join(folder, file)
      if (statSync(path).size > MOST_PACKAGE_BYTES) continue
      for (const raw of pluginsInFile(readJsonFile(path))) {
        const plugin = tidyPlugin(raw)
        if (plugin && !problemsOf(plugin).length) out.push(plugin)
      }
    } catch {
      // Un archivo que no es JSON (o un .pcp dañado) no es un plugin: se salta, como en la aplicación.
    }
  }
  return out
}

/** Los propios (los de la biblioteca y los de la carpeta «Plugins»), delante, y los de serie. */
export function allPlugins(): (PluginDef & { propio: boolean })[] {
  const own = readMine().plugins
  const folder = folderPlugins().filter((p) => !own.some((o) => o.id === p.id) && !PLUGINS.some((s) => s.id === p.id))
  return [...own.map((p) => ({ ...p, propio: true })), ...folder.map((p) => ({ ...p, propio: true })), ...PLUGINS.map((p) => ({ ...p, propio: false }))]
}

export function findPlugin(id: unknown): PluginDef {
  const wanted = typeof id === 'string' ? id.trim() : ''
  const all = allPlugins()
  return all.find((p) => p.id === wanted) ?? all.find((p) => p.nombre.toLowerCase() === wanted.toLowerCase()) ?? fail(`No existe el plugin «${wanted}». Mira primecut_plugins con «listar».`)
}

/** Un plugin explicado: sus ajustes con sus valores posibles y qué hace con los de partida. */
export function describePlugin(plugin: PluginDef): Spec {
  return {
    plugin: plugin.id,
    nombre: plugin.nombre,
    grupo: plugin.grupo,
    descripcion: plugin.descripcion,
    ...(plugin.autor ? { autor: plugin.autor } : {}),
    ...(plugin.version ? { version: plugin.version } : {}),
    ajustes: plugin.ajustes.map((c) => ({
      id: c.id,
      tipo: c.tipo,
      nombre: c.nombre,
      valor: c.valor,
      ...(c.opciones ? { opciones: c.opciones.map((o) => o.valor) } : {}),
      ...(c.min !== undefined ? { min: c.min, max: c.max } : {}),
      ...(c.unidad ? { unidad: c.unidad } : {}),
      ...(c.si ? { soloSi: c.si } : {}),
    })),
    conLosDePartida: expand(plugin, {}),
  }
}

/** En qué se convierte el plugin con esos ajustes: lo que se mezcla en la capa, la capa nueva y la transición. */
export function expand(plugin: PluginDef, given: Spec): { enLaCapa?: Spec; capaNueva?: Spec; transicion?: Spec } {
  const actions = resolveActions(plugin, valuesOf(plugin, given))
  const out: { enLaCapa?: Spec; capaNueva?: Spec; transicion?: Spec } = {}
  // Una animación de texto con un orden que su unidad no admite pasa a la que sí (como en la aplicación).
  const tidy = (layer: Spec): Spec => {
    const copy = { ...layer }
    for (const key of ['entrada', 'salida'] as const) if (typeof copy[key] === 'string' && String(copy[key]).includes('|')) copy[key] = textAnimationOf(copy[key]) ?? copy[key]
    return copy
  }
  for (const a of actions) {
    if (a.capa) out.enLaCapa = merge(out.enLaCapa ?? {}, tidy(a.capa))
    if (a.nuevaCapa) out.capaNueva = merge(out.capaNueva ?? {}, tidy(a.nuevaCapa))
    if (a.corte) out.transicion = { tipo: a.corte.transicion, ...(a.corte.segundos !== undefined ? { segundos: Number(a.corte.segundos) } : {}) }
  }
  return out
}

/** Une dos capas de capas.json: `animacion` se une por huecos (entrada, salida, durante); lo demás, lo de `b` manda. */
function merge(a: Spec, b: Spec): Spec {
  const out: Spec = { ...a, ...b }
  if (isObject(a.animacion) && isObject(b.animacion)) out.animacion = { ...a.animacion, ...b.animacion }
  return out
}

/**
 * Una capa de capas.json que pide un plugin: se le mezcla lo que hace. Si el plugin crea una capa, la capa es esa (lo
 * que diga la capa manda: «en», «hasta», «pista»…); si va en un corte, es la transición de ese clip principal.
 */
export function withPlugin(spec: Spec): Spec {
  const { plugin: id, ajustesDelPlugin, ...rest } = spec
  const plugin = findPlugin(id)
  if (ajustesDelPlugin !== undefined && !isObject(ajustesDelPlugin)) fail('«ajustesDelPlugin» es un objeto: { "idDelAjuste": valor }.')
  const made = expand(plugin, (ajustesDelPlugin as Spec | undefined) ?? {})
  let out: Spec = rest
  if (made.capaNueva) {
    if (rest.editar !== undefined || rest.principal !== undefined) fail(`«${plugin.nombre}» crea una capa nueva: no va con «editar» ni «principal».`)
    out = merge(made.capaNueva, rest)
  }
  if (made.enLaCapa) out = merge(made.enLaCapa, out)
  if (made.transicion) {
    if (rest.principal === undefined) fail(`Con esos ajustes «${plugin.nombre}» pone una transición: va en un clip de la pista principal («principal»: 2 o más).`)
    out = { ...out, transicion: made.transicion }
  }
  if (!made.capaNueva && !made.enLaCapa && !made.transicion) fail(`Con esos ajustes «${plugin.nombre}» no hace nada.`)
  return out
}

/** Guarda un plugin nuevo (o cambia uno propio con el mismo id): tiene que pedir cosas que existan. */
export function savePlugin(raw: unknown): unknown {
  const made = tidyPlugin(raw) ?? fail('Ese plugin no vale: necesita «nombre» y al menos una acción («capa», «nuevaCapa» o «corte»). Mira primecut_guia con tema «plugins».')
  if (PLUGINS.some((p) => p.id === made.id)) fail(`«${made.id}» es un plugin de serie: ponle otro «id» (o copia el de serie y cámbiale el id).`)
  const problems = problemsOf(made)
  if (problems.length) fail(`El plugin pide cosas que no existen — ${problems.join(' ')}`)
  const done = savePluginDef(made)
  return {
    ...done,
    guardado: { plugin: made.id, nombre: made.nombre, ajustes: made.ajustes.map((c) => c.id) },
    uso: `En la aplicación: módulo «Plugins». En capas.json: {"plugin":"${made.id}","ajustesDelPlugin":{…}}.`,
  }
}

export const listPlugins = () => ({
  plugins: allPlugins().map((p) => ({ plugin: p.id, nombre: p.nombre, grupo: p.grupo, propio: p.propio, descripcion: p.descripcion, ajustes: p.ajustes.map((c) => c.id) })),
  uso: 'Para usar uno en capas.json: {"plugin":"id","ajustesDelPlugin":{...}} (con «ver» salen sus ajustes; con «probar», en qué capa se convierte).',
})

/** Para «probar»: los ajustes que se ven con esos valores y en qué se convierte. */
export function tryPlugin(id: unknown, given: unknown): unknown {
  const plugin = findPlugin(id)
  const values = valuesOf(plugin, isObject(given) ? given : {})
  return { plugin: plugin.id, ajustes: values, seVen: visibleControls(plugin, values).map((c) => c.id), resultado: expand(plugin, values) }
}

/** Instala los plugins de un .pcp o un .json (uno, una lista o `{plugins: […]}`): cada uno se revisa y se guarda. */
export function installPluginFile(file: unknown): unknown {
  const path = typeof file === 'string' && file.trim() ? resolve(file) : fail('Falta «archivo»: la ruta del .pcp (o .json) del plugin.')
  if (!isPluginFile(path)) fail('Un plugin es un archivo .pcp (o un .json).')
  if (!existsSync(path)) fail(`No existe ${path}.`)
  const json = path.toLowerCase().endsWith('.json')
  if (statSync(path).size > (json ? 200 * 1024 : MOST_PACKAGE_BYTES)) fail(`Ese archivo pesa demasiado para ser un plugin (como mucho ${json ? '200 KB' : '2 MB'}).`)
  let raws: unknown[] = []
  try {
    raws = pluginsInFile(readJsonFile(path))
  } catch (error) {
    fail(error instanceof UsageError ? error.message : `${path} no se pudo leer: ${error instanceof Error ? error.message : String(error)}`)
  }
  const instalados: string[] = []
  const problemas: string[] = []
  const actualizados: string[] = []
  for (const raw of raws.slice(0, 100)) {
    try {
      const before = tidyPlugin(raw)
      const had = before ? readMine().plugins.find((p) => p.id === before.id) : undefined
      const done = savePlugin(raw) as { guardado: { plugin: string } }
      instalados.push(done.guardado.plugin)
      if (had && before) actualizados.push(had.version && before.version && had.version !== before.version ? `${before.id}: de la ${had.version} a la ${before.version}` : `${before.id}: ya estaba, cambiado`)
    } catch (error) {
      problemas.push(error instanceof Error ? error.message : String(error))
    }
  }
  if (!instalados.length) fail(`No se instaló ninguno. ${problemas.join(' ')}`)
  return { instalados, ...(actualizados.length ? { actualizados } : {}), ...(problemas.length ? { problemas } : {}), uso: 'Salen en la aplicación (módulo «Plugins») y en capas.json con {"plugin":"id"}.' }
}

/**
 * Guarda un plugin (de serie o propio) para pasarlo a otra persona o IA: como .pcp, el formato propio (doble clic y se
 * instala), o como .json si la ruta lo pide. Sin ruta, va a la carpeta actual con su id.
 */
export function exportPluginFile(id: unknown, file: unknown): unknown {
  const plugin = findPlugin(id)
  const path = resolve(typeof file === 'string' && file.trim() ? file : packageName(plugin))
  const json = path.toLowerCase().endsWith('.json')
  if (!json && !path.toLowerCase().endsWith(PLUGIN_EXTENSION)) fail(`Guárdalo con extensión ${PLUGIN_EXTENSION} (o .json).`)
  const { deSerie: _, ...shared } = plugin
  if (json) writeFileSync(path, `${JSON.stringify(shared, null, 2)}\n`, 'utf8')
  else writeFileSync(path, packPlugins([shared]))
  return {
    archivo: path,
    plugin: plugin.id,
    comoSeInstala: json
      ? 'En la aplicación: «Plugins» → «Instalar» (elegir, arrastrar o pegar), o copiándolo en la carpeta Plugins de Documentos. Una IA: primecut_plugins instalar {archivo}.'
      : 'Doble clic en el .pcp (abre Prime Cut Pro y pregunta si instalarlo), «Plugins» → «Instalar», o copiarlo en la carpeta Plugins de Documentos. Una IA: primecut_plugins instalar {archivo}.',
  }
}

export type { PluginAction }
export { problemsOf }
