/**
 * Buscar versiones nuevas: la aplicación lee `version.json` de la web y aquí se decide, sin navegador, si lo que llega es más nuevo que lo instalado.
 */

/** Lo que publica la web en /version.json. */
export interface UpdateInfo {
  version: string
  fecha: string | null
  cambios: string[]
  /** Dónde se descarga (el instalador o la página de descarga). */
  descarga: string
  /** La página con todas las novedades. */
  novedades: string | null
  /** El instalador de esa versión, que la aplicación baja e instala sola; sin él, se descarga a mano. */
  instalador: string | null
}

/** Una vez al día como mucho, para no preguntar en cada arranque. */
export const CHECK_EVERY_MS = 24 * 60 * 60 * 1000

const VERSION = /^\d+(\.\d+){0,3}$/

/** «1.4.0», «1.4.0.0» y «v1.4» se comparan por números; lo que falta cuenta como 0. Negativo si `a` es más vieja. */
export function compareVersions(a: string, b: string): number {
  const parts = (v: string) => v.trim().replace(/^v/i, '').split('.').map((n) => Number.parseInt(n, 10) || 0)
  const x = parts(a)
  const y = parts(b)
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const diff = (x[i] ?? 0) - (y[i] ?? 0)
    if (diff !== 0) return diff
  }
  return 0
}

const https = (value: unknown): string | null => {
  if (typeof value !== 'string') return null
  try {
    const url = new URL(value)
    // La web de prueba de este equipo (tests/actualizacion.ps1) no lleva https; la aplicación solo la acepta en esa prueba.
    return url.protocol === 'https:' || (url.protocol === 'http:' && url.hostname === '127.0.0.1') ? value : null
  } catch {
    // No es una dirección: se descarta como si no viniera.
    return null
  }
}

/** Lee el JSON de la web; lo que no tenga versión válida y un enlace https se descarta entero. */
export function parseUpdateInfo(text: string): UpdateInfo | null {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    // La web devolvió algo que no es JSON (una página de error): como si no hubiera respuesta.
    return null
  }
  if (typeof data !== 'object' || data === null) return null
  const raw = data as Record<string, unknown>
  const version = typeof raw.version === 'string' ? raw.version.trim().replace(/^v/i, '') : ''
  const descarga = https(raw.descarga)
  if (!VERSION.test(version) || !descarga) return null
  return {
    version,
    fecha: typeof raw.fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.fecha) ? raw.fecha : null,
    cambios: Array.isArray(raw.cambios) ? raw.cambios.filter((c): c is string => typeof c === 'string').slice(0, 12) : [],
    descarga,
    novedades: https(raw.novedades),
    instalador: https(raw.instalador),
  }
}

/**
 * Si toca preguntar ya: nunca se preguntó, pasó un día, el reloj se fue hacia atrás o quedó una versión sin instalar
 * (`pending`), que sigue donde iba.
 */
export function shouldCheck(lastCheck: number | null, now: number, pending = false): boolean {
  return pending || lastCheck === null || now - lastCheck >= CHECK_EVERY_MS || now < lastCheck
}

/** La versión nueva que hay que avisar, o null si lo instalado ya está al día. */
export function newerVersion(installed: string, info: UpdateInfo | null): UpdateInfo | null {
  return info && compareVersions(info.version, installed) > 0 ? info : null
}
