/**
 * Las letras instaladas en Windows, con sus pesos y su cursiva. Se pide la lista al abrir el
 * selector y se guarda un rato: una letra instalada mientras la aplicación sigue abierta aparece
 * al volver a abrir el selector o con «Actualizar letras».
 */
import { missingFontNames, normalizeFontName, similarFontNames } from '../model/fontmatch'
import { platform, type InstalledFont } from '../platform'

export type { InstalledFont }

/** Cuánto vale la lista antes de volver a pedirla. */
const TTL = 30_000

let cache: { at: number; list: InstalledFont[] } | null = null
let pending: Promise<InstalledFont[]> | null = null

/** La lista instalada; con `force` se vuelve a pedir aunque esté reciente. */
export async function systemFonts(force = false): Promise<InstalledFont[]> {
  if (!force && cache && Date.now() - cache.at < TTL) return cache.list
  if (!force && pending) return pending
  const run = (async () => {
    const rich = await platform.installedFonts().catch(() => [] as InstalledFont[])
    // En un navegador normal no hay lista con pesos: se queda la de nombres.
    const list = rich.length ? rich : (await platform.fonts().catch(() => [])).map((name): InstalledFont => ({ name, weights: [400], italic: false }))
    cache = { at: Date.now(), list }
    return list
  })()
  pending = run
  try {
    return await run
  } finally {
    if (pending === run) pending = null
  }
}

/** La última lista que llegó, sin esperar. */
export const systemFontsNow = (): InstalledFont[] => cache?.list ?? []

/** Olvida la lista (pruebas o tras instalar una letra). */
export function resetSystemFonts(): void {
  cache = null
  pending = null
}

/** La familia instalada de una letra `sys:`, o null. */
export function systemFontInfo(font: string | undefined, list: InstalledFont[] = systemFontsNow()): InstalledFont | null {
  if (!font?.startsWith('sys:')) return null
  const name = normalizeFontName(font.slice('sys:'.length))
  return list.find((f) => normalizeFontName(f.name) === name) ?? null
}

/** Las instaladas como fichas del selector. */
export function systemFontEntries(list: InstalledFont[]): { value: string; name: string; group: string; weights: number[]; italic: boolean }[] {
  return list.map((f) => ({ value: `sys:${f.name}`, name: f.name, group: 'De Windows', weights: f.weights, italic: f.italic }))
}

/** Nombres instalados parecidos, para sugerir cuando falta uno. */
export function similarSystemFont(name: string, list: InstalledFont[] = systemFontsNow(), limit = 5): string[] {
  return similarFontNames(name, list.map((f) => f.name), limit)
}

/** Las letras `sys:` de un proyecto que este equipo no tiene (sin repetir). */
export function missingSystemFonts(data: unknown, list: InstalledFont[] = systemFontsNow()): string[] {
  return missingFontNames(data, list.map((f) => f.name))
}
