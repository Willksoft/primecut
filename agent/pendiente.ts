/**
 * La revisión que queda a medias. Una IA tiende a corregir un par de cosas y dar el trabajo por
 * hecho: mientras la revisión con referencia no apruebe, las órdenes que miran o cambian el proyecto
 * lo recuerdan, hasta cuatro vueltas. El apunte va a la carpeta temporal, no junto al proyecto.
 */
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { UsageError } from './core.ts'

export const MOST_ROUNDS = 4

interface Apunte {
  referencia: string
  vuelta: number
  firma: string
  aprobado: boolean
  pendientes: string[]
  /** Si nació de un borrador, cuántas capas traía: sirve para que no se tire entero. */
  capas?: number
}

const REMIND = new Set(['primecut_capas', 'primecut_cambiar', 'primecut_quitar', 'primecut_crear_pieza', 'primecut_ver', 'primecut_ver_cuadros', 'primecut_comparar', 'primecut_fidelidad'])

const hash = (text: string | Buffer) => createHash('sha1').update(text).digest('hex').slice(0, 16)
const noteFile = (project: string) => join(tmpdir(), 'primecut-agente', 'revisiones', `${hash(resolve(project).toLowerCase())}.json`)

/** La huella del proyecto tal como está guardado; vacía si no se puede leer. */
function signature(project: string): string {
  try {
    return hash(readFileSync(project))
  } catch {
    // Sin archivo no hay nada que comparar: la orden que lo use ya dirá que falta.
    return ''
  }
}

function read(project: string): Apunte | undefined {
  try {
    const data = JSON.parse(readFileSync(noteFile(project), 'utf8')) as Partial<Apunte>
    if (typeof data.referencia !== 'string' || typeof data.vuelta !== 'number' || !Array.isArray(data.pendientes)) return undefined
    return { referencia: data.referencia, vuelta: data.vuelta, firma: String(data.firma ?? ''), aprobado: data.aprobado === true, pendientes: data.pendientes.map(String), ...(typeof data.capas === 'number' ? { capas: data.capas } : {}) }
  } catch {
    // No haber apunte es lo normal: ese proyecto no se ha revisado contra un video.
    return undefined
  }
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value) && !(value instanceof Promise)

function write(project: string, note: Apunte): void {
  mkdirSync(join(tmpdir(), 'primecut-agente', 'revisiones'), { recursive: true })
  writeFileSync(noteFile(project), JSON.stringify(note))
}

/** Apunta el resultado de una revisión con referencia y le añade en qué vuelta va. */
function record(project: string, referencia: string, result: Record<string, unknown>): Record<string, unknown> {
  const findings = Array.isArray(result.hallazgos) ? result.hallazgos.filter(isObject) : []
  const pendientes = findings.filter((f) => f.nivel !== 'nota').map((f) => String(f.que))
  const before = read(project)
  const vuelta = before && before.referencia === referencia ? before.vuelta + 1 : 1
  const aprobado = result.aprobado === true
  write(project, { referencia, vuelta, firma: signature(project), aprobado, pendientes, ...(before?.capas ? { capas: before.capas } : {}) })
  const { siguiente, ...rest } = result
  const next = aprobado ? undefined : vuelta >= MOST_ROUNDS ? `Van ${vuelta} vueltas: copia en el LEEME, tal cual, lo que sigue pendiente y termina.` : siguiente
  return { vuelta: `${vuelta} de ${MOST_ROUNDS}`, ...(next ? { siguiente: next } : {}), ...rest }
}

/** Lo que hay que decirle a quien sigue trabajando sin haber vuelto a revisar. */
export function reminder(project: string): string | undefined {
  const note = read(project)
  if (!note || note.vuelta >= MOST_ROUNDS) return undefined
  const call = `primecut_revisar {proyecto, referencia: "${note.referencia.replace(/\\/g, '/')}"}`
  if (!note.vuelta) return `NO HAS TERMINADO. Es un borrador sin revisar: cuando lo hayas afinado, pasa ${call} y corrige lo que diga.`
  const changed = signature(project) !== note.firma
  if (note.aprobado) return changed ? `Cambiaste el proyecto después de aprobarlo: antes de terminar, vuelve a pasar ${call}.` : undefined
  const left = note.pendientes.slice(0, 3).join(' · ')
  const state = changed ? 'Has cambiado el proyecto después de la última revisión' : 'La última revisión quedó sin corregir'
  return `NO HAS TERMINADO. ${state} (vuelta ${note.vuelta} de ${MOST_ROUNDS}, ${note.pendientes.length} avisos: ${left}). Corrige y vuelve a pasar ${call} antes de escribir el LEEME o dar el trabajo por hecho; el parecido (SSIM) no ve lo que falta.`
}

/**
 * Una IA tiende a tirar el borrador y rehacerlo a mano, que sale mucho peor. Sustituirlo por menos
 * de la mitad de sus capas, o crear otro proyecto encima, se rechaza explicando cómo corregirlo.
 */
export function protect(name: string, args: Record<string, unknown>): void {
  const replaces = name === 'primecut_capas' && args.reemplazar === true && args.probar !== true
  const overwrites = name === 'primecut_nuevo' && args.sobrescribir === true
  if ((!replaces && !overwrites) || typeof args.proyecto !== 'string') return
  const drafted = read(args.proyecto)?.capas
  if (!drafted || !signature(args.proyecto)) return
  const given = replaces && Array.isArray(args.capas) ? args.capas.length : 0
  if (given >= drafted / 2) return
  throw new UsageError(
    `Este proyecto es un borrador medido de ${drafted} capas: ${replaces ? `sustituirlo por ${given}` : 'sobrescribirlo'} lo deja mucho peor. Corrige encima: «editar» para cambiar una capa, primecut_quitar para las que sobren y primecut_capas sin «reemplazar» para añadir. Si la persona quiere empezar de cero, crea otro proyecto con otro nombre.`,
  )
}

/** Pasa por aquí el resultado de cada orden: apunta las revisiones y recuerda las pendientes. */
export function followUp(name: string, args: Record<string, unknown>, result: unknown): unknown {
  // Un borrador nace sin revisar: desde ese momento se recuerda que falta.
  if (name === 'primecut_borrador') {
    if (isObject(result) && typeof result.proyecto === 'string' && typeof args.video === 'string') {
      write(result.proyecto, { referencia: args.video, vuelta: 0, firma: signature(result.proyecto), aprobado: false, pendientes: [], ...(typeof result.capas === 'number' ? { capas: result.capas } : {}) })
    }
    return result
  }
  const project = args.proyecto
  if (typeof project !== 'string' || !isObject(result)) return result
  if (name === 'primecut_revisar') return typeof args.referencia === 'string' && args.referencia ? record(project, args.referencia, result) : result
  if (!REMIND.has(name)) return result
  const note = reminder(project)
  return note ? { revisionPendiente: note, ...result } : result
}
