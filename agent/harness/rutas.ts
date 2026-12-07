/**
 * Las rutas que pide el modelo, comprobadas: todo lo que escribe va dentro de la carpeta de
 * salida, y lo que lee, dentro de ella o de una carpeta de solo lectura permitida (los sonidos de
 * la persona). Se rechazan «..», rutas absolutas de fuera, rutas de red, dispositivos de Windows,
 * flujos alternativos («archivo:flujo») y enlaces que salgan de la carpeta.
 */
import { existsSync, realpathSync } from 'node:fs'
import { dirname, isAbsolute, relative, resolve, win32 } from 'node:path'

export class RutaProhibida extends Error {}

/** Datos que son texto libre (no rutas): no se miran aunque parezcan una ruta. */
const TEXTO_LIBRE = new Set(['texto', 'segundoTexto', 'codigo', 'nota', 'tono', 'etiqueta', 'resumen', 'intencion', 'buscar', 'subtitulo', 'lineas', 'palabras', 'descripcion'])

/** Datos que suelen ser una ruta de archivo o carpeta. */
export const DATOS_RUTA = new Set(['proyecto', 'video', 'referencia', 'archivo', 'archivos', 'imagen', 'fotos', 'foto', 'logo', 'destino', 'carpeta', 'ruta', 'rutas', 'tabla', 'srt', 'sonido', 'audio', 'medio', 'proyectos', 'escenas'])

/** Datos que escriben: solo dentro de la carpeta de salida. */
export const DATOS_ESCRITURA = new Set(['proyecto', 'destino', 'carpeta'])

const DISPOSITIVOS = /^(con|prn|aux|nul|com[0-9]|lpt[0-9]|conin\$|conout\$)(\..*)?$/i

/** «muestra:x», «cara:c01», «mi-img:…», «web:…», «sys:…», «icon-…»: no son archivos. */
const esReferencia = (valor: string) => /^[a-z][a-z0-9-]+:(?![\\/]{2})/i.test(valor) && !/^[a-z]:[\\/]?/i.test(valor) && !/^file:/i.test(valor)

/** ¿Tiene pinta de ruta? (separadores, extensión, unidad, «..» o «~»). */
export function pareceRuta(valor: string, clave: string): boolean {
  const v = valor.trim()
  if (!v) return false
  // Lo que escribe es siempre una ruta, se parezca o no.
  if (DATOS_ESCRITURA.has(clave)) return true
  if (/^[a-z]:/i.test(v) || /^[\\/]/.test(v) || v.startsWith('~') || /^file:/i.test(v)) return true
  if (/(^|[\\/:])\.\.([\\/]|$)/.test(v)) return true
  if (esReferencia(v) && !/[\\/]/.test(v)) return false
  if (!DATOS_RUTA.has(clave)) return false
  return /[\\/]/.test(v) || /\.[a-z0-9]{1,6}$/i.test(v)
}

const mismaRuta = (a: string) => (process.platform === 'win32' ? a.toLowerCase() : a)

/** La ruta real (sin enlaces) de lo que exista; lo que no exista se resuelve desde su padre existente. */
function real(ruta: string): string {
  let actual = ruta
  const resto: string[] = []
  while (!existsSync(actual)) {
    const padre = dirname(actual)
    if (padre === actual) return ruta
    resto.unshift(actual.slice(padre.length).replace(/^[\\/]+/, ''))
    actual = padre
  }
  try {
    return resolve(realpathSync.native(actual), ...resto)
  } catch {
    // Sin permiso para leer el enlace: se compara la ruta tal cual.
    return ruta
  }
}

/** ¿Está `ruta` dentro de `carpeta` (o es ella)? */
export function dentroDe(carpeta: string, ruta: string): boolean {
  const raiz = mismaRuta(real(resolve(carpeta)))
  const objetivo = mismaRuta(real(resolve(ruta)))
  const rel = relative(raiz, objetivo)
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel))
}

/**
 * Comprueba una ruta que pide el modelo y la devuelve absoluta. Las relativas se entienden desde
 * la carpeta de salida. `escritura`: solo vale la carpeta de salida.
 */
export function comprobarRuta(valor: string, como: { salida: string; lectura: readonly string[]; escritura: boolean; clave: string }): string {
  const v = valor.trim()
  const que = `«${como.clave}» = «${v.slice(0, 120)}»`
  if (/^file:/i.test(v)) throw new RutaProhibida(`${que}: usa una ruta normal, no file:.`)
  if (/^[\\/]{2}/.test(v)) throw new RutaProhibida(`${que}: no se permiten rutas de red ni de dispositivo (\\\\…).`)
  if (v.startsWith('~')) throw new RutaProhibida(`${que}: no se permiten rutas de la carpeta personal (~).`)
  // Dos puntos solo como unidad («C:\»): «archivo.txt:flujo» es un flujo alternativo de NTFS.
  if (v.slice(2).includes(':')) throw new RutaProhibida(`${que}: la ruta no puede llevar «:» salvo en la unidad.`)
  const partes = v.split(/[\\/]+/).filter(Boolean)
  if (partes.some((p) => DISPOSITIVOS.test(p.replace(/[ .]+$/, '')))) throw new RutaProhibida(`${que}: es un nombre de dispositivo de Windows.`)
  const completa = win32.isAbsolute(v) || isAbsolute(v) ? resolve(v) : resolve(como.salida, v)
  if (dentroDe(como.salida, completa)) return completa
  if (!como.escritura && como.lectura.some((c) => dentroDe(c, completa))) return completa
  throw new RutaProhibida(
    `${que} queda fuera de la carpeta de trabajo (${como.salida}). ${como.escritura ? 'Solo se escribe ahí dentro' : 'Solo se leen archivos de ahí dentro'}: usa rutas relativas a esa carpeta o absolutas que empiecen por ella.`,
  )
}

/** Texto o lista de textos: lo único que se deja sin mirar (dentro de un objeto puede venir una ruta). */
const soloTexto = (v: unknown): boolean => typeof v === 'string' || (Array.isArray(v) && v.every(soloTexto))

/**
 * Recorre los datos de una orden (objetos y listas anidados) y comprueba cada texto con pinta
 * de ruta. Devuelve una copia con las rutas ya absolutas.
 */
export function comprobarDatos(datos: unknown, como: { salida: string; lectura: readonly string[]; escribe: (clave: string) => boolean }, clave = ''): unknown {
  if (Array.isArray(datos)) return datos.map((v) => comprobarDatos(v, como, clave))
  if (typeof datos === 'object' && datos !== null) {
    return Object.fromEntries(Object.entries(datos as Record<string, unknown>).map(([k, v]) => [k, TEXTO_LIBRE.has(k) && soloTexto(v) ? v : comprobarDatos(v, como, k)]))
  }
  if (typeof datos === 'string' && pareceRuta(datos, clave)) return comprobarRuta(datos, { salida: como.salida, lectura: como.lectura, escritura: como.escribe(clave), clave })
  return datos
}
