/**
 * Recorte del contexto antiguo. Nunca se quita una llamada sin su resultado ni un resultado sin
 * su llamada: se adelgaza lo de dentro (imágenes viejas y textos largos) y, si aún no cabe, se
 * quitan rondas enteras (la respuesta del modelo con sus resultados) desde las más antiguas.
 * Recortar cambia la historia: el razonamiento firmado de los turnos anteriores deja de valer y se
 * quita entero (la API lo permite si se quitan todos), así que solo se recorta cuando hace falta.
 */
import type { AgentMessage } from '@earendil-works/pi-agent-core'
import { contentText, type ImageContent, type TextContent } from '@earendil-works/pi-ai'

export interface OpcionesRecorte {
  /** Tokens de contexto a partir de los cuales se recorta. */
  maxTokens: number
  /** Imágenes que se conservan (las más recientes). */
  maxImagenes: number
  /** Un resultado más largo que esto (caracteres) se acorta si no es de las últimas rondas. */
  textoLargo: number
  /** Rondas recientes que no se tocan. */
  rondasIntactas: number
}

export const RECORTE_POR_DEFECTO: OpcionesRecorte = { maxTokens: 120_000, maxImagenes: 6, textoLargo: 2_500, rondasIntactas: 3 }

/** Lo que cuesta una imagen en el contexto, más o menos. */
const TOKENS_IMAGEN = 1_600

const esImagen = (c: TextContent | ImageContent): c is ImageContent => c.type === 'image'

/** De dónde salieron las imágenes de un resultado (lo guarda el motor en `details`). */
const rutasDe = (details: unknown): string[] => {
  const rutas = typeof details === 'object' && details !== null ? (details as Record<string, unknown>).rutas : undefined
  return Array.isArray(rutas) ? rutas.filter((r): r is string => typeof r === 'string') : []
}

export function contarImagenes(mensajes: readonly AgentMessage[]): number {
  return mensajes.reduce((n, m) => n + (m.role === 'toolResult' ? m.content.filter(esImagen).length : 0), 0)
}

/** Estimación gruesa (caracteres / 3,5 + imágenes) para decidir cuánto recortar. */
export function estimarTokens(mensajes: readonly AgentMessage[]): number {
  let letras = 0
  for (const m of mensajes) {
    if (m.role === 'user' || m.role === 'toolResult') letras += contentText(m.content).length
    else if (m.role === 'assistant') for (const c of m.content) letras += c.type === 'text' ? c.text.length : c.type === 'toolCall' ? c.name.length + JSON.stringify(c.arguments).length : c.thinking.length
  }
  return Math.round(letras / 3.5) + contarImagenes(mensajes) * TOKENS_IMAGEN
}

export interface Recorte {
  imagenes: number
  textos: number
  rondas: number
}

/** ¿Hace falta recortar? `contextoReal`: lo que dijo el proveedor en la última respuesta. */
export function hayQueRecortar(mensajes: readonly AgentMessage[], contextoReal: number, opciones: OpcionesRecorte): boolean {
  return Math.max(contextoReal, estimarTokens(mensajes)) > opciones.maxTokens || contarImagenes(mensajes) > opciones.maxImagenes * 2
}

const NOTA_RONDAS = '[Contexto recortado:'

const esNota = (m: AgentMessage) => m.role === 'user' && contentText(m.content).startsWith(NOTA_RONDAS)

/** A qué ronda (respuesta del modelo) pertenece cada posición; -1 antes de la primera. */
const rondas = (mensajes: readonly AgentMessage[]) => {
  let ronda = -1
  return mensajes.map((m) => (m.role === 'assistant' ? ++ronda : ronda))
}

/**
 * Recorta la lista (cambia la lista, no los mensajes que había: los que cambian se copian). El
 * encargo no se toca nunca, ni los mensajes de sistema. Devuelve cuánto quitó.
 */
export function recortar(mensajes: AgentMessage[], opciones: OpcionesRecorte): Recorte {
  const hecho: Recorte = { imagenes: 0, textos: 0, rondas: 0 }
  // 1. Textos largos fuera de las últimas rondas.
  const deRonda = rondas(mensajes)
  const ultima = deRonda.at(-1) ?? -1
  mensajes.forEach((m, i) => {
    if (m.role !== 'toolResult' || deRonda[i] > ultima - opciones.rondasIntactas) return
    const texto = contentText(m.content)
    if (texto.length <= opciones.textoLargo) return
    hecho.textos++
    const cabeza = Math.round(opciones.textoLargo * 0.6)
    mensajes[i] = { ...m, content: [{ type: 'text', text: `${texto.slice(0, cabeza)}… [recortado para ahorrar contexto: tenía ${texto.length} caracteres; vuelve a pedirlo si lo necesitas]` }, ...m.content.filter(esImagen)] }
  })
  // 2. Imágenes: se quedan las más recientes.
  let quedan = opciones.maxImagenes
  for (let i = mensajes.length - 1; i >= 0; i--) {
    const m = mensajes[i]
    if (m.role !== 'toolResult') continue
    const imagenes = m.content.filter(esImagen)
    if (!imagenes.length) continue
    const guardar = imagenes.slice(0, Math.max(0, quedan))
    quedan -= guardar.length
    const fuera = imagenes.length - guardar.length
    if (!fuera) continue
    hecho.imagenes += fuera
    const rutas = rutasDe(m.details).slice(guardar.length)
    const nota = `\n[${fuera} imagen(es) retiradas del contexto para ahorrar${rutas.length ? `: ${rutas.join(', ')}` : ''}. Vuelve a pedirlas si las necesitas.]`
    mensajes[i] = { ...m, content: [{ type: 'text', text: contentText(m.content) + nota }, ...guardar] }
  }
  // 3. Si aún no cabe: rondas enteras, de la más antigua a la más nueva, dejando las últimas.
  while (estimarTokens(mensajes) > opciones.maxTokens) {
    const inicio = mensajes.findIndex((m) => m.role === 'assistant')
    if (inicio < 0) break
    let fin = inicio + 1
    while (fin < mensajes.length && mensajes[fin].role !== 'assistant') fin++
    if (mensajes.slice(fin).filter((m) => m.role === 'assistant').length < Math.max(2, opciones.rondasIntactas)) break
    // Los mensajes de sistema de en medio (cambios de herramientas) se conservan.
    mensajes.splice(inicio, fin - inicio, ...mensajes.slice(inicio, fin).filter((m) => m.role === 'system'))
    hecho.rondas++
  }
  if (hecho.rondas) {
    // Una sola nota, justo después del encargo; la siguiente ronda empieza con el modelo.
    const nota: AgentMessage = { role: 'user', content: `${NOTA_RONDAS} se quitaron ${hecho.rondas} rondas antiguas de llamadas y resultados. El estado real está en el proyecto: míralo con primecut_ver si dudas.]`, timestamp: Date.now() }
    const anterior = mensajes.findIndex(esNota)
    if (anterior >= 0) mensajes[anterior] = nota
    else mensajes.splice(mensajes.findIndex((m) => m.role === 'user') + 1, 0, nota)
  }
  if (hecho.imagenes || hecho.textos || hecho.rondas) {
    // La historia cambió: el razonamiento firmado de antes ya no vale; se quita entero.
    mensajes.forEach((m, i) => {
      if (m.role === 'assistant' && m.content.some((c) => c.type === 'thinking')) mensajes[i] = { ...m, content: m.content.filter((c) => c.type !== 'thinking') }
    })
  }
  return hecho
}
