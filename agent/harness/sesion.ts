/**
 * Preparar la carpeta de una sesión: siempre nueva (o vacía), con copia del video de referencia
 * y del material de la persona dentro, para que el modelo no tenga que leer nada de fuera.
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { basename, dirname, extname, isAbsolute, join, relative, resolve, win32 } from 'node:path'
import { projectFolder } from '../core.ts'

export const slug = (texto: string, largo = 40): string =>
  texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, largo)
    .replace(/-$/, '') || 'encargo'

const sello = (fecha: Date) => fecha.toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15)

const vacia = (carpeta: string) => !existsSync(carpeta) || (statSync(carpeta).isDirectory() && readdirSync(carpeta).length === 0)

/** La carpeta de trabajo: la pedida si no existe o está vacía; si no, una subcarpeta nueva dentro. */
export function carpetaDeSesion(pedida: string | undefined, encargo: string, fecha = new Date()): string {
  const nombre = `${sello(fecha)}-${slug(encargo, 30)}`
  if (pedida) {
    const base = resolve(pedida)
    if (existsSync(base) && !statSync(base).isDirectory()) throw new Error(`«--salida» no es una carpeta: ${base}`)
    if (vacia(base)) return base
    let destino = join(base, nombre)
    for (let n = 2; existsSync(destino); n++) destino = join(base, `${nombre}-${n}`)
    return destino
  }
  let destino = join(projectFolder(), 'Harness', nombre)
  for (let n = 2; existsSync(destino); n++) destino = join(projectFolder(), 'Harness', `${nombre}-${n}`)
  return destino
}

/** Copia un archivo de la persona dentro de la carpeta de trabajo, sin pisar otro con el mismo nombre. */
export function copiarDentro(origen: string, carpeta: string): string {
  const ruta = resolve(origen)
  if (!existsSync(ruta) || !statSync(ruta).isFile()) throw new Error(`No existe el archivo ${ruta}.`)
  mkdirSync(carpeta, { recursive: true })
  const ext = extname(ruta)
  const base = basename(ruta, ext)
  let destino = join(carpeta, `${base}${ext}`)
  for (let n = 2; existsSync(destino); n++) destino = join(carpeta, `${base}-${n}${ext}`)
  copyFileSync(ruta, destino)
  return destino
}

/**
 * Copia un proyecto que ya existe (el de la persona o el de un encargo anterior) a la carpeta de
 * trabajo. Sus archivos se nombran con la ruta completa: un proyecto reunido los nombra desde su
 * carpeta, y en la copia dejarían de encontrarse. Devuelve su nombre y sus archivos.
 */
export function copiarProyecto(origen: string, destino: string): { nombre?: string; medios: string[] } {
  const ruta = resolve(origen)
  if (extname(ruta).toLowerCase() !== '.primecut' || !existsSync(ruta) || !statSync(ruta).isFile()) throw new Error(`No existe el proyecto ${ruta}.`)
  let datos: unknown
  try {
    datos = JSON.parse(readFileSync(ruta, 'utf8').replace(/^\uFEFF/, ''))
  } catch {
    throw new Error(`El proyecto ${ruta} no se puede leer: no es un .primecut válido.`)
  }
  if (typeof datos !== 'object' || datos === null || Array.isArray(datos)) throw new Error(`El proyecto ${ruta} no es un .primecut válido.`)
  const proyecto = datos as Record<string, unknown>
  const cerca = dirname(ruta)
  const medios = Array.isArray(proyecto.media) ? proyecto.media.map((m) => (typeof m === 'string' && m && !isAbsolute(m) && !win32.isAbsolute(m) ? resolve(cerca, m) : m)) : []
  if (Array.isArray(proyecto.media)) proyecto.media = medios
  mkdirSync(dirname(destino), { recursive: true })
  writeFileSync(destino, JSON.stringify(proyecto))
  return { nombre: typeof proyecto.name === 'string' && proyecto.name.trim() ? proyecto.name.trim() : undefined, medios: medios.filter((m): m is string => typeof m === 'string' && m.length > 0) }
}

/** Los archivos que hay en la carpeta (rutas relativas), sin las copias de versiones. */
export function archivosDe(carpeta: string, maximo = 300): string[] {
  const out: string[] = []
  const recorrer = (dir: string) => {
    for (const entrada of readdirSync(dir, { withFileTypes: true })) {
      if (out.length >= maximo) return
      const ruta = join(dir, entrada.name)
      if (entrada.isDirectory()) {
        if (entrada.name !== '.versiones') recorrer(ruta)
      } else out.push(relative(carpeta, ruta).replace(/\\/g, '/'))
    }
  }
  if (existsSync(carpeta)) recorrer(carpeta)
  return out.sort()
}
