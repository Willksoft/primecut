/**
 * Letras propias: las que la persona importa (.ttf, .otf, .woff, .woff2). Se registran con
 * FontFace para que la vista previa y la exportación dibujen exactamente la misma letra, y su
 * archivo se guarda en el proyecto para que viaje a otro equipo.
 */
import { bundledFont, bundledFontUrl } from '../model/bundled-fonts'
import { publicUrl } from '../publicUrl'
import { ownFontId, parseOwnFont, OWN_FONT, type OwnFont } from '../model/title'
import { platform } from '../platform'
import { arrived } from './stored'

export interface OwnFontMeta extends OwnFont {
  /** El archivo en base64 (solo cuando se acaba de importar o viaja dentro del proyecto). */
  data?: string
}

/** Las que ya están en esta sesión, con su archivo para poder guardarlas en el proyecto. */
const registered = new Map<string, OwnFontMeta>()
const loading = new Map<string, Promise<void>>()

const bytesOf = (base64: string): Uint8Array => Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))

/** Deja una letra lista para dibujar y guarda su archivo para el proyecto. */
export async function adoptFont(meta: OwnFontMeta): Promise<void> {
  registered.set(meta.id, meta)
  if (!meta.data) return
  const made = new FontFace(`own-${meta.id}`, bytesOf(meta.data).buffer as ArrayBuffer, { weight: String(meta.weight) })
  const loadingFont = made
    .load()
    .then((font) => {
      document.fonts.add(font)
      arrived()
    })
    .catch((e) => {
      // Un archivo que el navegador no entiende no rompe el proyecto: se usa otra letra.
      loading.delete(meta.id)
      registered.delete(meta.id)
      throw e
    })
  loading.set(meta.id, loadingFont)
  await loadingFont
}

/** El archivo de una letra que trae la aplicación, en base64 (así también se guarda dentro del proyecto). */
async function bundledData(id: string): Promise<string> {
  const response = await fetch(publicUrl(bundledFontUrl(id)))
  if (!response.ok) throw new Error(`Falta el archivo de la letra incluida ${id}.`)
  const bytes = new Uint8Array(await response.arrayBuffer())
  let text = ''
  // Por trozos: pasar todos los bytes de una vez a fromCharCode desborda la pila con letras grandes.
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(text)
}

/** Carga (si hace falta) la letra de una capa. */
export async function loadOwnFont(value: string): Promise<void> {
  const own = parseOwnFont(value)
  if (!own) return
  if (loading.has(own.id)) return loading.get(own.id)
  const known = registered.get(own.id)
  if (known?.data) return adoptFont(known)
  // Las que trae la aplicación (las de los proyectos listos) no dependen de la biblioteca de la persona.
  const bundled = bundledFont(own.id)
  if (bundled) {
    const pending = bundledData(own.id)
      .then((data) => adoptFont({ id: bundled.id, name: bundled.name, weight: bundled.weight, data }))
      .catch((e: unknown) => {
        // Se puede volver a intentar (la siguiente vez que haga falta).
        loading.delete(own.id)
        throw e
      })
    loading.set(own.id, pending)
    return pending
  }
  const data = await platform.fontData(own.id).catch(() => '')
  if (!data) throw new Error(`Falta la letra «${own.name}».`)
  await adoptFont({ ...own, data })
}

/** Las guardadas en la biblioteca de la persona, para el selector. */
export async function ownFontCatalog(): Promise<{ value: string; name: string; group: string }[]> {
  const list = await platform.ownFonts().catch(() => [])
  return list.map((f) => ({ value: ownFontId(f), name: f.name, group: 'Mis letras' }))
}

/** Importa un archivo elegido en el diálogo del sistema. */
export async function importOwnFont(): Promise<OwnFontMeta | null> {
  const meta = await platform.importFont().catch(() => null)
  if (!meta) return null
  const data = await platform.fontData(meta.id).catch(() => '')
  await adoptFont({ ...meta, data })
  return { ...meta, data }
}

/** Importa el archivo que se arrastró hasta el selector. */
export async function importOwnFontFile(file: File): Promise<OwnFontMeta> {
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).replace(/^data:[^,]*,/, ''))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
  const meta = await platform.saveFont(file.name, data)
  await adoptFont({ ...meta, data })
  return { ...meta, data }
}

/** Los identificadores `own:` que aparecen en un dato cualquiera (un proyecto, una capa…). */
export function ownFontsIn(data: unknown): string[] {
  const found = JSON.stringify(data)?.match(new RegExp(`${OWN_FONT}[^"\\\\]+`, 'g')) ?? []
  const ids = found.flatMap((value) => parseOwnFont(value)?.id ?? [])
  return [...new Set(ids)]
}

/** Lo que viaja dentro del proyecto: solo las letras usadas y con su archivo disponible. */
export function embeddedFonts(data: unknown): { id: string; name: string; weight: number; data: string }[] {
  return ownFontsIn(data).flatMap((id) => {
    const meta = registered.get(id)
    return meta?.data ? [{ id: meta.id, name: meta.name, weight: meta.weight, data: meta.data }] : []
  })
}

/** Registra las letras que vienen dentro de un proyecto. Devuelve las que faltaban. */
export async function adoptProjectFonts(fonts: unknown, data: unknown): Promise<string[]> {
  for (const font of Array.isArray(fonts) ? fonts : []) {
    if (!font || typeof font !== 'object') continue
    const value = font as Partial<OwnFontMeta>
    if (typeof value.id !== 'string' || typeof value.name !== 'string' || typeof value.data !== 'string') continue
    await adoptFont({ id: value.id, name: value.name, weight: Number(value.weight) || 400, data: value.data }).catch(() => {})
  }
  // Las que el proyecto nombra y no están ni dentro ni en la biblioteca: se avisa y se usa otra.
  const missing: string[] = []
  for (const value of JSON.stringify(data)?.match(new RegExp(`${OWN_FONT}[^"\\\\]+`, 'g')) ?? []) {
    const own = parseOwnFont(value)
    if (!own || registered.has(own.id)) continue
    try {
      await loadOwnFont(value)
    } catch {
      missing.push(own.name)
    }
  }
  return missing
}
