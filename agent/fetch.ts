/**
 * Traer un archivo de internet (foto, logo, video, sonido, fuente o tabla) a una carpeta, para usarlo
 * en un proyecto. Solo medios: nunca programas ni páginas. Usa curl, que viene con Windows.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, renameSync, rmSync, statSync } from 'node:fs'
import { basename, extname, join, resolve } from 'node:path'
import * as core from './core.ts'

const fail = (message: string): never => {
  throw new core.UsageError(message)
}

/** Tipo de contenido → extensión y clase. */
const TYPES: Record<string, [ext: string, kind: string]> = {
  'image/png': ['.png', 'foto'], 'image/jpeg': ['.jpg', 'foto'], 'image/webp': ['.webp', 'foto'], 'image/avif': ['.avif', 'foto'], 'image/gif': ['.gif', 'foto'], 'image/svg+xml': ['.svg', 'foto'],
  'video/mp4': ['.mp4', 'video'], 'video/quicktime': ['.mov', 'video'], 'video/webm': ['.webm', 'video'], 'video/x-matroska': ['.mkv', 'video'],
  'audio/mpeg': ['.mp3', 'sonido'], 'audio/wav': ['.wav', 'sonido'], 'audio/x-wav': ['.wav', 'sonido'], 'audio/mp4': ['.m4a', 'sonido'], 'audio/aac': ['.aac', 'sonido'], 'audio/ogg': ['.ogg', 'sonido'], 'audio/flac': ['.flac', 'sonido'],
  'font/ttf': ['.ttf', 'fuente'], 'font/otf': ['.otf', 'fuente'], 'font/woff': ['.woff', 'fuente'], 'font/woff2': ['.woff2', 'fuente'],
  'text/csv': ['.csv', 'tabla'], 'application/json': ['.json', 'tabla'],
}
const BY_EXTENSION = new Map<string, string>(Object.values(TYPES).map(([ext, kind]) => [ext, kind]))
BY_EXTENSION.set('.jpeg', 'foto')

/** Direcciones que apuntan a este equipo o a su red: un agente no debe usar la descarga para llegar a ellas. */
export function isLocal(host: string): boolean {
  const h = host.toLowerCase().replace(/^\[|\]$/g, '')
  if (h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local') || h.endsWith('.internal') || (!h.includes('.') && !h.includes(':'))) return true
  if (h === '::1' || h.startsWith('fe80:') || h.startsWith('fc') || h.startsWith('fd')) return true
  const v4 = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(h)
  if (!v4) return false
  const [a, b] = [Number(v4[1]), Number(v4[2])]
  return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || a >= 224
}

export const DOWNLOADS = () => process.env.PRIMECUT_RESOURCES ?? join(core.projectFolder(), 'Recursos')

// Los caracteres de control no valen en un nombre de archivo: por eso están en el patrón.
// eslint-disable-next-line no-control-regex
const safeName = (text: string) => text.normalize('NFC').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '-').replace(/\s+/g, ' ').trim().slice(0, 100)

export function bring(address: string, how: { nombre?: string; carpeta?: string } = {}) {
  let url: URL
  try {
    url = new URL(address)
  } catch {
    return fail('La dirección no es válida. Tiene que empezar por https://')
  }
  if (!['http:', 'https:'].includes(url.protocol)) fail('Solo se traen direcciones http o https.')
  if (url.username || url.password) fail('La dirección no puede llevar usuario ni contraseña.')
  if (isLocal(url.hostname)) fail('No se traen archivos de este equipo ni de su red: pásame la ruta del archivo.')

  const folder = resolve(how.carpeta ?? DOWNLOADS())
  mkdirSync(folder, { recursive: true })
  const part = join(folder, `.descarga-${process.pid}-${Date.now()}.part`)
  // Sin shell: la dirección va como un argumento, no como parte de una orden.
  const run = spawnSync(
    'curl',
    ['-sS', '-L', '--max-redirs', '5', '--proto', '=http,https', '--proto-redir', '=http,https', '--max-filesize', String(300 * 1024 * 1024), '--max-time', '180', '-A', 'PrimeCutPro', '-o', part, '-w', '%{content_type}\n%{url_effective}', '--', url.href],
    { encoding: 'utf8' },
  )
  const drop = () => rmSync(part, { force: true })
  if (run.error) {
    drop()
    return fail('No encuentro curl para descargar.')
  }
  if (run.status !== 0 || !existsSync(part)) {
    drop()
    return fail(`No se pudo descargar: ${(run.stderr || 'sin respuesta').trim().slice(0, 200)}`)
  }
  const [rawType = '', finalUrl = url.href] = run.stdout.trim().split('\n')
  const type = rawType.split(';')[0].trim().toLowerCase()
  try {
    if (isLocal(new URL(finalUrl).hostname)) {
      drop()
      return fail('La dirección redirige a este equipo o a su red: no se trae.')
    }
  } catch {
    // Sin dirección final legible, se sigue con la pedida.
  }
  const fromUrl = extname(url.pathname).toLowerCase()
  const known = TYPES[type]
  const ext = known?.[0] ?? (type === 'application/octet-stream' || type === '' ? fromUrl : '')
  const kind = known?.[1] ?? BY_EXTENSION.get(ext)
  if (!kind || !ext) {
    drop()
    return fail(type.startsWith('text/html') ? 'Eso es una página web, no un archivo. Busca la dirección directa de la foto, el video o el sonido.' : `Solo traigo fotos, videos, sonidos, fuentes y tablas; eso es «${type || 'desconocido'}».`)
  }
  const wanted = safeName(how.nombre ?? basename(decodeURIComponent(url.pathname), extname(url.pathname))) || 'recurso'
  let target = join(folder, `${wanted}${ext}`)
  for (let n = 2; existsSync(target); n++) target = join(folder, `${wanted} ${n}${ext}`)
  // Cambiarle el nombre es lo último: no queda un archivo a medias con nombre de verdad.
  renameSync(part, target)
  return { ruta: target, tipo: kind, bytes: statSync(target).size, origen: url.href, nota: 'Úsalo con su ruta en primecut_capas, primecut_agregar_medio o primecut_logo. Si es de otra persona, comprueba que tienes permiso para usarlo.' }
}
