/**
 * Instalar y compartir plugins. El formato propio es el .pcp (ver model/plugin-package.ts): con doble clic se abre la
 * aplicación y pregunta si instalarlo. También entran desde «Instalar» (botón o arrastrándolos al módulo), pegando su
 * texto, o desde la carpeta «Plugins» de Documentos (cada .pcp o .json que se copie ahí se instala solo al abrir el
 * módulo). Los .json de antes siguen valiendo. Antes de entrar, cada plugin se revisa: solo lo que vale y que pide cosas
 * que existen. Se guardan en la biblioteca propia.
 */
import { buildPlugin, newRecipe } from './model/plugin-builder'
import { pluginsInFile, problemsOf } from './model/plugin-check'
import { manifestText, packageName, packPlugins, PLUGIN_EXTENSION, sharedPlugin } from './model/plugin-package'
import { compareVersions, PLUGINS, tidyPlugin, type PluginDef } from './model/plugins'
import { addToLibrary, useMyLibrary } from './myLibrary'
import { hosted, platform } from './platform'
import { notify } from './store'

export interface Installed {
  plugins: PluginDef[]
  /** Lo que no entró, dicho para la persona. */
  rejected: string[]
  /** Los que ya estaban y se cambian por estos: «de la 1.0 a la 1.1». */
  updates: string[]
}

const none = (): Installed => ({ plugins: [], rejected: [], updates: [] })

function merge(into: Installed, more: Installed, prefix = ''): void {
  into.plugins.push(...more.plugins)
  into.rejected.push(...more.rejected.map((r) => prefix + r))
  into.updates.push(...more.updates)
}

/** El id con el que queda en la biblioteca: uno que se llama como uno de serie entra como «mi-…» (ver mylibrary.ts). */
const storedId = (id: string) => (PLUGINS.some((s) => s.id === id) ? `mi-${id}` : id)

/** Revisa los plugins que llegan (ya leídos del JSON) sin guardarlos: los que valen, los que no y si alguno actualiza a otro. */
export function checkPlugins(raws: unknown[]): Installed {
  const out = none()
  const mine = useMyLibrary.getState().plugins
  for (const raw of raws.slice(0, 100)) {
    const plugin = tidyPlugin(raw)
    const name = typeof raw === 'object' && raw !== null && typeof (raw as { nombre?: unknown }).nombre === 'string' ? (raw as { nombre: string }).nombre : 'Sin nombre'
    if (!plugin) {
      out.rejected.push(`«${name}» no es un plugin: le falta el nombre o alguna acción.`)
      continue
    }
    const problems = problemsOf(plugin)
    if (problems.length) {
      out.rejected.push(`«${plugin.nombre}»: ${problems[0]}`)
      continue
    }
    const before = mine.find((p) => p.id === storedId(plugin.id))
    if (before) {
      const order = compareVersions(plugin.version, before.version)
      out.updates.push(
        before.version && plugin.version && order !== 0
          ? `«${plugin.nombre}» pasa de la ${before.version} a la ${plugin.version}${order < 0 ? ' (es más vieja que la que tenías)' : ''}.`
          : `«${plugin.nombre}» ya estaba: se cambia por este.`,
      )
    }
    out.plugins.push({ ...plugin, id: storedId(plugin.id) })
  }
  return out
}

/** Revisa y guarda los plugins que llegan (ya leídos del JSON). */
export function installPlugins(raws: unknown[]): Installed {
  const done = checkPlugins(raws)
  if (done.plugins.length) addToLibrary({ plugins: done.plugins })
  return done
}

/** Lo que trae un texto JSON (un `plugin.json` de un .pcp, un plugin, una lista o `{plugins: […]}`), sin guardar nada. */
export function readPluginText(text: string, origin = 'Ese texto'): { raws: unknown[]; problem: string | null } {
  let parsed: unknown
  try {
    parsed = JSON.parse(text.replace(/^﻿/, '')) as unknown
  } catch {
    return { raws: [], problem: `${origin} no es JSON: copia el archivo del plugin entero, desde la primera { hasta la última }.` }
  }
  try {
    return { raws: pluginsInFile(parsed), problem: null }
  } catch (error) {
    return { raws: [], problem: `${origin}: ${error instanceof Error ? error.message : String(error)}` }
  }
}

/** Instala lo que trae un texto JSON. */
export function installText(text: string, origin = 'Ese texto'): Installed {
  const { raws, problem } = readPluginText(text, origin)
  return problem ? { ...none(), rejected: [problem] } : installPlugins(raws)
}

/** Descomprime deflate con lo que trae el navegador (para un .pcp rehecho con otro programa de zip). */
async function inflateRaw(raw: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([raw as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

/** El texto de `plugin.json` de un .pcp, o el del .json tal cual. */
export async function pluginFileText(file: File): Promise<string> {
  if (/\.pcp$/i.test(file.name)) return manifestText(new Uint8Array(await file.arrayBuffer()), inflateRaw)
  return file.text()
}

export async function installFiles(files: Iterable<File>): Promise<Installed> {
  const all = none()
  for (const file of files) {
    const pcp = /\.pcp$/i.test(file.name)
    if (!pcp && !/\.json$/i.test(file.name)) {
      all.rejected.push(`${file.name} no es un plugin: tiene que ser un ${PLUGIN_EXTENSION} (o un .json).`)
      continue
    }
    if (file.size > (pcp ? 2048 : 200) * 1024) {
      all.rejected.push(`${file.name} pesa demasiado para ser un plugin (como mucho ${pcp ? '2 MB' : '200 KB'}).`)
      continue
    }
    try {
      merge(all, installText(await pluginFileText(file), file.name))
    } catch (error) {
      all.rejected.push(`${file.name} ${error instanceof Error ? error.message : String(error)}`)
    }
  }
  return all
}

/** Lo que se instaló (o no), dicho en un aviso. */
export function reportInstalled(done: Installed, where = ''): void {
  const { plugins, rejected, updates } = done
  if (plugins.length) {
    const names = plugins.slice(0, 3).map((p) => `«${p.nombre}»`).join(', ')
    const updated = updates.length === 1 && plugins.length === 1 ? ` ${updates[0]}` : updates.length ? ` ${updates.length} eran actualizaciones.` : ''
    notify(`${plugins.length === 1 ? 'Instalado' : `${plugins.length} instalados`}${where}: ${names}${plugins.length > 3 ? '…' : ''}.${updated} Están los primeros de la lista.`, { kind: 'success' })
  }
  if (rejected.length) notify(rejected.length === 1 ? rejected[0] : `${rejected.length} no se pudieron instalar. ${rejected[0]}`, { kind: 'error' })
}

// ---------- La carpeta «Plugins» ----------

const SEEN = 'plugin-folder-seen'
let folderPath = ''

/** Dónde está la carpeta en este equipo (se sabe tras abrir el módulo en la aplicación). */
export const pluginFolderPath = () => folderPath

/** Una huella corta del archivo: si cambia, se vuelve a instalar (así se actualiza un plugin copiando encima). */
function fingerprint(text: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193)
  return (h >>> 0).toString(16)
}

function seenSet(): Set<string> {
  try {
    const list = JSON.parse(localStorage.getItem(SEEN) ?? '[]') as unknown
    return new Set(Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : [])
  } catch {
    // Un almacén estropeado solo hace que se revisen otra vez los archivos de la carpeta.
    return new Set()
  }
}

/**
 * Instala los .pcp y .json nuevos o cambiados de la carpeta «Plugins» (de los .pcp, la aplicación pasa su `plugin.json`).
 * Los que ya se instalaron no vuelven aunque se quiten en la aplicación (hasta que el archivo cambie).
 */
export async function syncPluginFolder(): Promise<Installed> {
  if (!hosted) return none()
  const found = await platform.pluginFolder().catch(() => null)
  if (!found) return none()
  folderPath = found.folder
  const seen = seenSet()
  const all = none()
  for (const { file, text, problem } of found.files) {
    const mark = `${file}:${fingerprint(text || problem || '')}`
    if (seen.has(mark)) continue
    seen.add(mark)
    if (problem) {
      all.rejected.push(`${file} ${problem}`)
      continue
    }
    merge(all, installText(text, file), `${file}: `)
  }
  try {
    localStorage.setItem(SEEN, JSON.stringify([...seen].slice(-500)))
  } catch {
    // Sin sitio en el almacén: la próxima vez se vuelven a mirar (los repetidos se cambian por sí mismos).
  }
  return all
}

export const openPluginFolder = () => platform.openPluginFolder()

// ---------- Compartir ----------

/** El JSON de un plugin para verlo, editarlo o pegarlo (sin la marca de los de serie). */
export const pluginJson = (plugin: PluginDef): string => JSON.stringify(sharedPlugin(plugin), null, 2)

function toBase64(bytes: Uint8Array): string {
  let text = ''
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(text)
}

/** Guarda un plugin como .pcp (en la aplicación, eligiendo dónde; en el navegador, como descarga). */
export async function exportPlugin(plugin: PluginDef): Promise<string | null> {
  const name = packageName(plugin)
  const bytes = packPlugins([plugin])
  if (hosted) return platform.saveFile(name, toBase64(bytes))
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/octet-stream' }))
  link.download = name
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  return name
}

/** Un plugin de ejemplo, para probar a instalar uno sin tener que crearlo. */
export const EXAMPLE_PLUGIN: PluginDef = buildPlugin({
  nombre: 'Ejemplo: título con estilo',
  grupo: 'Ejemplos',
  descripcion: 'Un plugin de ejemplo: el texto entra subiendo, con un salto o desenfocado, letra a letra o por palabras.',
  autor: 'Prime Cut Pro',
  version: '1.0',
  receta: { ...newRecipe('texto'), elegidos: ['up', 'pop', 'blur'], cuando: 'in' },
})
