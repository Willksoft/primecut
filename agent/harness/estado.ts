/**
 * El progreso del encargo, medido sobre el archivo del proyecto (su huella cambia con cada
 * cambio guardado): qué se miró, qué se revisó y qué se comparó DESPUÉS del último cambio.
 * Con eso se decide si el modelo puede terminar, y se detectan repeticiones sin avance.
 */
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { MOST_ROUNDS } from '../pendiente.ts'

const mismo = (a: string, b: string) => resolve(a).toLowerCase() === resolve(b).toLowerCase()

export function huella(ruta: string): string {
  try {
    return existsSync(ruta) ? createHash('sha1').update(readFileSync(ruta)).digest('hex') : ''
  } catch {
    // Si no se puede leer en este momento, cuenta como «sin proyecto»: la próxima orden lo verá.
    return ''
  }
}

export interface Progreso {
  proyecto: string
  referencia?: string
  exportar: boolean
  huella: string
  cambios: number
  vistoEn?: string
  comparadoEn?: string
  revisadoEn?: string
  revisadoConReferenciaEn?: string
  exportadoEn?: string
  aprobado: boolean
  vuelta?: string
  vueltas: number
  pendientes: string[]
  /**
   * Con un proyecto que ya existía: lo que la revisión señalaba antes de empezar. No le toca al
   * modelo arreglarlo (la persona no lo pidió), así que no impide terminar.
   */
  previos?: string[]
}

export function nuevoProgreso(proyecto: string, referencia: string | undefined, exportar: boolean): Progreso {
  return { proyecto, referencia, exportar, huella: huella(proyecto), cambios: 0, aprobado: false, vueltas: 0, pendientes: [] }
}

/** Lo que señala una revisión y hay que arreglar (sin las notas). */
export function pendientesDe(resultado: unknown): string[] {
  const r = obj(resultado)
  const hallazgos = Array.isArray(r.hallazgos) ? r.hallazgos.map(obj) : []
  return hallazgos.filter((h) => h.nivel !== 'nota').map((h) => String(h.que ?? h.mensaje ?? JSON.stringify(h)).slice(0, 200))
}

const obj = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {})

/** Apunta lo que hizo una orden que salió bien. Devuelve true si el proyecto cambió. */
export function apuntar(p: Progreso, herramienta: string, datos: Record<string, unknown>, resultado: unknown): boolean {
  const ahora = huella(p.proyecto)
  const cambio = ahora !== p.huella
  if (cambio) {
    p.huella = ahora
    p.cambios++
  }
  const sobreElProyecto = typeof datos.proyecto === 'string' && mismo(datos.proyecto, p.proyecto)
  if (!sobreElProyecto || !ahora) return cambio
  const r = obj(resultado)
  if (herramienta === 'primecut_ver_cuadros' || (herramienta === 'primecut_crear_pieza' && Array.isArray(r.imagenes) && r.imagenes.length)) p.vistoEn = ahora
  if (herramienta === 'primecut_comparar') {
    p.vistoEn = ahora
    p.comparadoEn = ahora
  }
  if (herramienta === 'primecut_fidelidad') p.comparadoEn = ahora
  if (herramienta === 'primecut_exportar') p.exportadoEn = ahora
  if (herramienta === 'primecut_revisar') {
    p.revisadoEn = ahora
    if (typeof datos.referencia === 'string' && datos.referencia) p.revisadoConReferenciaEn = ahora
    p.vueltas++
    p.vuelta = typeof r.vuelta === 'string' ? r.vuelta : undefined
    const previos = new Set(p.previos ?? [])
    p.pendientes = pendientesDe(resultado).filter((que) => !previos.has(que))
    // Si solo quedan cosas que ya estaban antes del encargo, cuenta como aprobada.
    p.aprobado = r.aprobado === true || (p.previos !== undefined && !p.pendientes.length)
  }
  return cambio
}

/** Lo que falta para poder terminar (vacío: se puede). */
export function faltas(p: Progreso): string[] {
  const ruta = p.proyecto.replace(/\\/g, '/')
  if (!p.huella) return [`No existe el proyecto ${ruta}: créalo (primecut_nuevo, o primecut_borrador si hay referencia) y monta el encargo.`]
  const out: string[] = []
  if (p.vistoEn !== p.huella) out.push(`Mira el resultado después del último cambio: primecut_ver_cuadros {proyecto: "${ruta}"}.`)
  if (p.referencia) {
    const ref = p.referencia.replace(/\\/g, '/')
    if (p.comparadoEn !== p.huella) out.push(`Compáralo con la referencia después del último cambio: primecut_comparar {proyecto, video: "${ref}"}.`)
    if (p.revisadoConReferenciaEn !== p.huella) out.push(`Pasa la revisión con la referencia después del último cambio: primecut_revisar {proyecto, referencia: "${ref}"}.`)
  } else if (p.revisadoEn !== p.huella) out.push(`Pasa la revisión después del último cambio: primecut_revisar {proyecto: "${ruta}"}.`)
  const vueltasAgotadas = p.vueltas >= MOST_ROUNDS
  if (p.revisadoEn === p.huella && !p.aprobado && !vueltasAgotadas) {
    out.push(`La revisión no aprobó (vuelta ${p.vuelta ?? p.vueltas}): corrige ${p.pendientes.slice(0, 4).join(' · ') || 'lo que dijo'} y vuelve a revisar.`)
  }
  if (p.exportar && p.exportadoEn !== p.huella) out.push('Exporta el video con primecut_exportar (se pidió) después del último cambio.')
  return out
}
