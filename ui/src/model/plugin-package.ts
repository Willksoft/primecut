/**
 * El formato propio de los plugins: un archivo «.pcp» (Prime Cut Plugin). Por dentro es un .zip con `plugin.json`:
 * `{"formato": "primecut-plugin", "version": 1, "plugins": [ … ]}`, uno o varios plugins con su autor y su versión.
 * Al hacer doble clic en un .pcp se abre Prime Cut Pro y pregunta si instalarlo. Un plugin no lleva código que se
 * ejecute: solo combina animaciones, piezas y transiciones de la aplicación, y se revisa antes de entrar.
 * Aquí solo está el formato, sin tocar disco: lo usan la interfaz, la aplicación (que lo lee en C#) y las IA.
 */
import type { PluginDef } from './plugins.ts'
import { crc32, dataStart, makeZip, readDirectory } from './zip.ts'

export const PLUGIN_EXTENSION = '.pcp'
export const PLUGIN_FORMAT = 'primecut-plugin'
/** La versión del formato; uno hecho con una más nueva se rechaza con un aviso claro. */
export const FORMAT_VERSION = 1
export const MANIFEST = 'plugin.json'
/** Lo que puede pesar un .pcp (hoy solo lleva texto; el margen es para imágenes de muestra más adelante). */
export const MOST_PACKAGE_BYTES = 2 * 1024 * 1024

export interface PluginPackage {
  formato: typeof PLUGIN_FORMAT
  version: number
  creado: string
  plugins: PluginDef[]
}

/** Lo que va en un .pcp: el plugin tal cual, sin la marca de los de serie. */
export function sharedPlugin(plugin: PluginDef): PluginDef {
  const { deSerie: _, ...shared } = plugin
  return shared
}

/** El texto de `plugin.json` para estos plugins. */
export function manifestOf(plugins: PluginDef[], date = new Date()): string {
  const manifest: PluginPackage = { formato: PLUGIN_FORMAT, version: FORMAT_VERSION, creado: date.toISOString(), plugins: plugins.map(sharedPlugin) }
  return JSON.stringify(manifest, null, 2)
}

/** Los bytes del .pcp. */
export const packPlugins = (plugins: PluginDef[], date = new Date()): Uint8Array =>
  makeZip([{ name: MANIFEST, data: new TextEncoder().encode(manifestOf(plugins, date)) }])

/** Si unos bytes son un paquete (.pcp o .zip) y no un texto. */
export const isPackage = (bytes: Uint8Array): boolean => bytes.length > 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 3 && bytes[3] === 4

/** Descomprime deflate (lo usan los .pcp que se rehacen con otros programas de zip). */
export type Inflate = (raw: Uint8Array) => Uint8Array | Promise<Uint8Array>

/** El texto de `plugin.json` de un .pcp. Sin `inflate`, solo admite los guardados sin comprimir (como los de la aplicación). */
export async function manifestText(bytes: Uint8Array, inflate?: Inflate): Promise<string> {
  if (bytes.length > MOST_PACKAGE_BYTES) throw new Error('pesa demasiado para ser un plugin (como mucho 2 MB).')
  if (!isPackage(bytes)) throw new Error('no es un archivo .pcp (está dañado o es de otro tipo).')
  const entries = readDirectory(bytes.subarray(Math.max(0, bytes.length - 70000)), (offset, length) => bytes.subarray(offset, offset + length), bytes.length)
  // Quien lo rehace a mano con el Explorador suele dejarlo dentro de una carpeta: vale también ahí.
  const entry = entries.find((e) => e.name === MANIFEST) ?? entries.find((e) => e.name.endsWith(`/${MANIFEST}`))
  if (!entry) throw new Error(`no trae «${MANIFEST}».`)
  if (entry.size > MOST_PACKAGE_BYTES) throw new Error(`su «${MANIFEST}» pesa demasiado.`)
  const start = dataStart(entry, bytes.subarray(entry.offset, entry.offset + 30))
  const stored = bytes.subarray(start, start + entry.stored)
  const data = entry.method === 0 ? stored : entry.method === 8 && inflate ? await inflate(stored) : null
  if (!data) throw new Error('está comprimido de una forma que no se admite.')
  if (crc32(data) !== entry.crc) throw new Error('está dañado (no coincide su CRC).')
  return new TextDecoder().decode(data).replace(/^﻿/, '')
}

/**
 * Lo que trae un `plugin.json` (o un .json suelto): los plugins sin revisar. Un paquete de una versión del formato más
 * nueva que esta aplicación se rechaza: lo hizo una Prime Cut Pro más nueva.
 */
export function packageContent(raw: unknown): unknown[] {
  if (typeof raw === 'object' && raw !== null && !Array.isArray(raw)) {
    const given = raw as { formato?: unknown; version?: unknown; plugins?: unknown }
    if (given.formato === PLUGIN_FORMAT) {
      if (typeof given.version === 'number' && given.version > FORMAT_VERSION) throw new Error('lo hizo una versión más nueva de Prime Cut Pro: actualiza la aplicación para instalarlo.')
      return Array.isArray(given.plugins) ? given.plugins : []
    }
  }
  if (Array.isArray(raw)) return raw
  if (typeof raw === 'object' && raw !== null && Array.isArray((raw as { plugins?: unknown }).plugins)) return (raw as { plugins: unknown[] }).plugins
  return [raw]
}

/** El nombre de archivo para un plugin («mi-plugin.pcp»). */
export const packageName = (plugin: Pick<PluginDef, 'id'>): string => `${plugin.id || 'plugin'}${PLUGIN_EXTENSION}`
