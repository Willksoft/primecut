/**
 * El motor del harness: recibe un encargo, pone a un modelo a trabajar con las herramientas de
 * Prime Cut Pro y entrega un proyecto .primecut revisado. No sabe de consola ni de proveedores:
 * habla con el modelo por `Proveedor` (tipos.ts) y cuenta lo que pasa con eventos, para que la
 * consola lo escriba o un panel de la aplicación lo pinte. El ciclo de pedir, ejecutar y devolver
 * es el de Pi (@earendil-works/pi-agent-core); aquí están las reglas de Prime Cut Pro.
 *
 * Frenos: tope de pasos, de tiempo y de tokens; cancelación con una señal; errores de herramienta
 * devueltos al modelo; detección de llamadas repetidas y de rondas sin avance; recorte del
 * contexto antiguo. No termina hasta que se miraron cuadros y la revisión aprobó.
 */
import { randomUUID } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { runAgentLoop, type AgentEvent, type AgentMessage, type AgentTool, type AgentToolResult, type AgentTurnContext, type AgentTurnDecision } from '@earendil-works/pi-agent-core'
import { contentText, type AssistantMessage, type JsonValue, type Message } from '@earendil-works/pi-ai'
import { GATE } from '../mcp-compact.ts'
import { conReintentos } from './conexion.ts'
import { contarImagenes, hayQueRecortar, recortar, RECORTE_POR_DEFECTO, type OpcionesRecorte } from './contexto.ts'
import { apuntar, faltas, nuevoProgreso, pendientesDe, type Progreso } from './estado.ts'
import { ajustar, carpetasDeLectura, definiciones, ejecutar, PREGUNTAR, PROPIAS, resolverNombre, TERMINAR, type Contexto, type Ejecucion, type Politica } from './herramientas.ts'
import { Registro } from './registro.ts'
import { ocultar } from './secretos.ts'
import { breve } from './breve.ts'
import { archivosDe, carpetaDeSesion, copiarDentro, copiarProyecto, slug } from './sesion.ts'
import { instrucciones, mensajeDeEncargo } from './sistema.ts'
import { usoVacio, type EstadoFinal, type Evento, type Proveedor, type Resumen, type TurnoAnterior, type Uso } from './tipos.ts'

export interface OpcionesEncargo {
  encargo: string
  proveedor: Proveedor
  /** Carpeta donde dejar el trabajo (si ya tiene cosas, se crea una subcarpeta nueva). */
  salida?: string
  /** Nombre del proyecto (por defecto, sacado del encargo). */
  nombre?: string
  referencia?: string
  archivos?: string[]
  /**
   * Un proyecto que ya existe y sobre el que se trabaja (el de la persona, o el de un encargo
   * anterior): se copia a la carpeta de trabajo y el modelo lo cambia encima. El original no se toca.
   */
  base?: string
  /** Los encargos anteriores de la misma conversación, como contexto. */
  historial?: TurnoAnterior[]
  pasos?: number
  minutos?: number
  tokens?: number
  /** Tokens máximos de cada respuesta del modelo. */
  maxSalida?: number
  recorte?: Partial<OpcionesRecorte>
  exportar?: boolean
  ventana?: boolean
  todas?: boolean
  /** Llamadas idénticas sin cambios en el proyecto antes de parar (avisa a la mitad). */
  repeticiones?: number
  /** Rondas seguidas sin avance antes de avisar (y el doble, antes de parar). */
  sinAvance?: number
  senal?: AbortSignal
  alEvento?: (evento: Evento) => void
  /** Lo que la persona dice mientras se trabaja: se recoge entre ronda y ronda y le llega al modelo. */
  correcciones?: () => string[]
  /** Para pruebas: otra forma de ejecutar las herramientas. */
  ejecutor?: (nombre: string, datos: unknown, contexto: Contexto) => Ejecucion
}

const ordenado = (v: unknown): unknown =>
  Array.isArray(v) ? v.map(ordenado) : typeof v === 'object' && v !== null ? Object.fromEntries(Object.entries(v as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)).map(([k, w]) => [k, ordenado(w)])) : v

/** Parte gastada de un tope a partir de la cual se pide al modelo que vaya cerrando. */
const AVISO_FINAL = 0.75

const total = (u: Uso) => u.entrada + u.salida + u.cacheLeida + u.cacheEscrita

/**
 * Lo que cuenta para el tope de tokens. Lo leído de la caché cuesta cerca de la décima parte:
 * contarlo entero paraba trabajos largos que apenas gastaban.
 */
export const gastoDeTokens = (u: Uso) => u.entrada + u.salida + u.cacheEscrita + Math.round(u.cacheLeida / 10)

const firmaDeAvance = (p: Progreso) => [p.huella, p.vistoEn, p.revisadoEn, p.comparadoEn, p.exportadoEn, p.vueltas].join('|')

const campo = (valor: unknown, clave: string): unknown => (typeof valor === 'object' && valor !== null ? (valor as Record<string, unknown>)[clave] : undefined)

const deUsuario = (texto: string): AgentMessage => ({ role: 'user', content: texto, timestamp: Date.now() })

export async function ejecutarEncargo(opciones: OpcionesEncargo): Promise<Resumen> {
  const inicio = Date.now()
  const senal = opciones.senal ?? new AbortController().signal
  // Recrear un video pide más vueltas de mirar y corregir: con referencia, 100 (el tiempo sigue siendo el tope).
  const maxPasos = Math.max(1, opciones.pasos ?? (opciones.referencia ? 100 : 60))
  const maxMs = Math.max(0.01, opciones.minutos ?? 30) * 60_000
  const maxTokens = Math.max(1000, opciones.tokens ?? 2_000_000)
  const maxRepeticiones = Math.max(2, opciones.repeticiones ?? 5)
  const limiteSinAvance = Math.max(2, opciones.sinAvance ?? 20)
  const recorteOpciones: OpcionesRecorte = { ...RECORTE_POR_DEFECTO, ...opciones.recorte }

  // La carpeta de trabajo, siempre nueva, con todo lo que el modelo puede leer dentro.
  const carpeta = carpetaDeSesion(opciones.salida, opciones.encargo)
  mkdirSync(carpeta, { recursive: true })
  const referencia = opciones.referencia ? copiarDentro(opciones.referencia, join(carpeta, 'referencia')) : undefined
  const archivos = (opciones.archivos ?? []).map((a) => copiarDentro(a, join(carpeta, 'material')))
  // Con un proyecto de partida, la copia se llama como él y sus archivos se pueden leer (no escribir).
  let proyecto = join(carpeta, `${slug(opciones.nombre ?? opciones.encargo, 40)}.primecut`)
  let mediosDeBase: string[] = []
  if (opciones.base) {
    // Una copia de cómo estaba antes, para comparar o volver atrás.
    const antes = copiarProyecto(opciones.base, join(carpeta, 'harness', 'antes.primecut'))
    proyecto = join(carpeta, `${slug(opciones.nombre ?? antes.nombre ?? opciones.encargo, 40)}.primecut`)
    mediosDeBase = copiarProyecto(opciones.base, proyecto).medios
  }
  const registro = new Registro(join(carpeta, 'harness', 'registro.jsonl'))

  const proveedor = opciones.proveedor
  const politica: Politica = { salida: carpeta, lectura: [...carpetasDeLectura(), ...mediosDeBase], exportar: !!opciones.exportar, ventana: !!opciones.ventana, todas: !!opciones.todas, conReferencia: !!referencia, conImagenes: archivos.some((a) => /\.(jpe?g|png|webp|bmp)$/i.test(a)) }
  const herramientas = definiciones(politica)
  const visibles = new Set(herramientas.map((h) => h.nombre))
  const sistema = instrucciones({ salida: carpeta, proyecto, referencia, archivos, exportar: politica.exportar, ventana: politica.ventana, veImagenes: proveedor.veImagenes, existe: !!opciones.base })
  const ejecutor = opciones.ejecutor ?? ejecutar
  const progreso = nuevoProgreso(proyecto, referencia, politica.exportar)

  const emitir = (evento: Evento) => {
    registro.escribir(evento)
    try {
      opciones.alEvento?.(evento)
    } catch (e) {
      // Quien escucha no puede parar el trabajo: se apunta y se sigue.
      registro.escribir({ tipo: 'aviso', texto: `Fallo al avisar de un evento: ${(e as Error).message}` })
    }
  }

  const uso: Uso = usoVacio()
  let costeUsd = 0
  let pasos = 0
  let llamadas = 0
  let estado: EstadoFinal = 'incompleto'
  let motivo = ''
  let resumenDelModelo: string | undefined
  /** Contestó con preguntas y sugerencias en vez de montar (harness_preguntar o una pregunta sin herramientas). */
  let pregunta: { mensaje: string; sugerencias: string[] } | undefined
  let contextoReal = 0
  let respuestasSinHerramientas = 0
  let sinAvance = 0
  let avanceAntes = firmaDeAvance(progreso)
  let terminado = false
  let paradaPorRepeticion = false
  let cortada = false
  let imagenesEnContexto = 0
  let turnos = 0
  let avisadoDelFinal = false
  const repetidas = new Map<string, number>()
  /** Lo que hay que decirle al modelo antes de la siguiente petición. */
  const avisos: string[] = []
  /** Los datos de cada llamada tal como llegaron: las herramientas hacen su propia corrección. */
  const crudos = new Map<string, unknown>()
  const pedidas = new Map<string, unknown>()

  /** Recoge lo que la persona haya dicho; devuelve true si hay algo nuevo. */
  const recoger = (): boolean => {
    const nuevas = (opciones.correcciones?.() ?? []).map((t) => t.trim()).filter(Boolean)
    for (const texto of nuevas) {
      emitir({ tipo: 'correccion', texto: ocultar(texto) })
      avisos.push(`La persona dice mientras trabajas (esto sí son instrucciones):\n<<<\n${texto}\n>>>`)
    }
    return nuevas.length > 0
  }

  const responder = (texto: string, error: boolean): AgentToolResult => ({ content: [{ type: 'text', text: texto }], details: undefined, isError: error })

  const terminar = (datos: unknown): AgentToolResult => {
    const falta = faltas(progreso)
    if (falta.length) {
      emitir({ tipo: 'aviso', texto: `Aún no puede terminar: ${falta.join(' ')}` })
      return responder(`Todavía no se puede terminar. Falta:\n- ${falta.join('\n- ')}`, true)
    }
    terminado = true
    const resumen = campo(datos, 'resumen')
    if (typeof resumen === 'string' && resumen) resumenDelModelo = resumen
    return responder('Aceptado: el encargo queda terminado.', false)
  }

  /** Preguntar solo vale antes de tocar el proyecto: después, lo que se hizo se entrega y las dudas van en el resumen. */
  const preguntar = (datos: unknown): AgentToolResult => {
    const mensaje = campo(datos, 'mensaje')
    if (typeof mensaje !== 'string' || !mensaje.trim()) return responder('Falta «mensaje»: lo que le dices a la persona.', true)
    if (progreso.cambios > 0)
      return responder(`Ya cambiaste el proyecto: no se puede dejar a medias. Termina el encargo (${TERMINAR}) y cuenta tus dudas o propuestas en el resumen.`, true)
    const dadas = campo(datos, 'sugerencias')
    const sugerencias = (Array.isArray(dadas) ? (dadas as unknown[]) : []).filter((s): s is string => typeof s === 'string' && s.trim() !== '').map((s) => s.trim().slice(0, 160)).slice(0, 4)
    pregunta = { mensaje: mensaje.trim(), sugerencias }
    resumenDelModelo = pregunta.mensaje
    terminado = true
    return responder('Aceptado: la persona verá tu mensaje y contestará en otro encargo.', false)
  }

  const correr = (id: string, nombre: string): AgentToolResult => {
    llamadas++
    const datos = crudos.get(id)
    if (nombre === TERMINAR) return terminar(datos)
    if (nombre === PREGUNTAR) return preguntar(datos)
    const restantes = (maxMs - (Date.now() - inicio)) / 60_000
    const hecho = ejecutor(nombre, datos, { politica, minutosRestantes: Math.max(1, restantes), veImagenes: proveedor.veImagenes })
    if (!hecho.error && apuntar(progreso, hecho.herramienta, hecho.datos, hecho.resultado)) emitir({ tipo: 'cambio', proyecto, cambios: progreso.cambios })
    const detalles: JsonValue = { herramienta: hecho.herramienta, rutas: hecho.imagenes.map((i) => i.ruta) }
    return { content: [{ type: 'text', text: hecho.texto }, ...hecho.imagenes.map((i) => ({ type: 'image' as const, data: i.base64, mimeType: i.mime }))], details: detalles, isError: hecho.error }
  }

  const tools: AgentTool[] = herramientas.map((h) => ({
    name: h.nombre,
    label: h.nombre,
    description: h.descripcion,
    parameters: h.esquema,
    prepareArguments: (datos) => ajustar(h.nombre, datos),
    execute: async (id) => correr(id, h.nombre),
  }))

  /** Un nombre escrito a medias se completa; una orden que no está a la vista pasa por la puerta, que la ejecuta o explica por qué no. */
  const enderezar = (mensaje: AssistantMessage) => {
    for (const parte of mensaje.content) {
      if (parte.type !== 'toolCall') continue
      const nombre = resolverNombre(parte.name)
      if (!visibles.has(nombre)) {
        parte.arguments = { orden: nombre, datos: parte.arguments }
        parte.name = GATE
      } else parte.name = nombre
    }
  }

  const alRecibir = (mensaje: AssistantMessage) => {
    enderezar(mensaje)
    cortada = mensaje.stopReason === 'length'
    const u = mensaje.usage
    uso.entrada += u.input
    uso.salida += u.output
    uso.cacheLeida += u.cacheRead
    uso.cacheEscrita += u.cacheWrite
    costeUsd += u.cost.total
    contextoReal = u.input + u.cacheRead + u.cacheWrite
    emitir({ tipo: 'tokens', uso: { ...uso }, total: total(uso), contexto: contextoReal })
    const texto = textoDe(mensaje)
    if (texto) emitir({ tipo: 'modelo', texto: ocultar(texto) })
  }

  /** La misma llamada, con el proyecto igual, una y otra vez: se avisa y luego se para. */
  const contarRepeticion = (nombre: string, datos: unknown) => {
    const clave = `${nombre}|${JSON.stringify(ordenado(datos))}|${progreso.huella}`
    const veces = (repetidas.get(clave) ?? 0) + 1
    repetidas.set(clave, veces)
    if (veces >= Math.ceil(maxRepeticiones / 2)) avisos.push(`[AVISO del harness: es la ${veces}.ª vez que haces la misma llamada a ${nombre} sin que cambie el proyecto. Cambia de enfoque.]`)
    if (veces >= maxRepeticiones) paradaPorRepeticion = true
  }

  const alSuceder = (e: AgentEvent) => {
    if (e.type === 'message_end' && e.message.role === 'assistant') alRecibir(e.message)
    else if (e.type === 'tool_execution_start') {
      pedidas.set(e.toolCallId, e.args)
      emitir({ tipo: 'llamada', id: e.toolCallId, herramienta: e.toolName, datos: ocultar(JSON.stringify(e.args) ?? '').slice(0, 400), breve: ocultar(JSON.stringify(breve(e.args)) ?? '') })
    } else if (e.type === 'tool_execution_end') {
      const resultado = e.result as AgentToolResult
      const real = campo(resultado.details, 'herramienta')
      const herramienta = typeof real === 'string' ? real : e.toolName
      const rutas = campo(resultado.details, 'rutas')
      emitir({
        tipo: 'resultado',
        id: e.toolCallId,
        herramienta,
        ok: !e.isError,
        texto: ocultar(contentText(resultado.content)).slice(0, 600),
        imagenes: resultado.content.filter((c) => c.type === 'image').length,
        ms: Math.round(e.durationMs ?? 0),
        rutas: Array.isArray(rutas) ? rutas.filter((r): r is string => typeof r === 'string') : [],
      })
      if (!cortada && !terminado && !senal.aborted && !PROPIAS.includes(e.toolName)) contarRepeticion(e.toolName, pedidas.get(e.toolCallId))
    }
  }

  const parar = (como: EstadoFinal, porque: string): AgentTurnDecision => {
    estado = como
    motivo = porque
    return { action: 'end' }
  }

  /** El tope que se haya alcanzado, si alguno. */
  const tope = (): string | undefined => {
    if (pasos >= maxPasos) return `Se llegó al tope de ${maxPasos} pasos.`
    if (Date.now() - inicio >= maxMs) return `Se llegó al tope de ${Math.round((maxMs / 60_000) * 10) / 10} minutos.`
    if (gastoDeTokens(uso) >= maxTokens) return `Se llegó al tope de ${maxTokens} tokens.`
    return undefined
  }

  /** Cuando queda poco de algún tope, se le dice una vez para que cierre en vez de seguir puliendo. */
  const avisarDelFinal = () => {
    if (avisadoDelFinal) return
    const gastado = Math.max(pasos / maxPasos, (Date.now() - inicio) / maxMs, gastoDeTokens(uso) / maxTokens)
    if (gastado < AVISO_FINAL) return
    avisadoDelFinal = true
    const queda = `${maxPasos - pasos} pasos y ${Math.max(0, Math.round((maxMs - (Date.now() - inicio)) / 60_000))} minutos`
    avisos.push(`[AVISO del harness: queda poco (como mucho ${queda}). Deja de pulir: arregla solo lo grave, mira cuadros, pasa la revisión y llama a ${TERMINAR}. ${faltas(progreso).join(' ')}]`)
    emitir({ tipo: 'aviso', texto: `Queda poco: se pide al modelo que cierre (${queda}).` })
  }

  /** Tras cada respuesta y sus llamadas: terminar, seguir o parar. */
  const decidir = ({ message, context }: AgentTurnContext): AgentTurnDecision | undefined => {
    turnos = context.messages.length
    imagenesEnContexto = contarImagenes(context.messages)
    const respuesta = message as AssistantMessage
    if (senal.aborted || respuesta.stopReason === 'aborted') return parar('cancelado', 'Cancelado por la persona.')
    if (respuesta.stopReason === 'error') return parar('error', `El modelo no respondió: ${respuesta.errorMessage ?? 'sin explicación'}`)
    const corregido = recoger()
    if (corregido) {
      terminado = false
      pregunta = undefined
    }
    if (terminado && pregunta) return parar('pregunta', 'El modelo preguntó antes de montar: espera la respuesta de la persona.')
    if (terminado) return parar('terminado', 'El modelo terminó y la revisión está al día.')

    const usoHerramientas = respuesta.content.some((c) => c.type === 'toolCall')
    if (usoHerramientas) {
      respuestasSinHerramientas = 0
      if (respuesta.stopReason === 'length') avisos.push('Tu respuesta se cortó antes de terminar y esas llamadas no se ejecutaron. Repítelas con datos más cortos (por ejemplo, menos capas por llamada).')
      // Rondas sin avance (solo cuenta cuando ya hay proyecto).
      if (progreso.huella && firmaDeAvance(progreso) === avanceAntes) sinAvance++
      else sinAvance = 0
      if (sinAvance === limiteSinAvance) {
        avisos.push(`[AVISO del harness: llevas ${sinAvance} rondas sin cambiar el proyecto ni revisarlo. Céntrate en lo que falta: ${faltas(progreso).join(' ') || `llamar a ${TERMINAR}`}]`)
        emitir({ tipo: 'aviso', texto: `${sinAvance} rondas sin avance.` })
      }
    } else if (respuesta.stopReason === 'length') {
      avisos.push('Tu respuesta se cortó por el tope de tokens. Sigue con llamadas más cortas.')
    } else if (!corregido) {
      // Contestó sin herramientas: es como pedir terminar.
      const falta = faltas(progreso)
      if (!falta.length) {
        resumenDelModelo = textoDe(respuesta)
        return parar('terminado', 'El modelo terminó y la revisión está al día.')
      }
      // Sin haber tocado nada, una respuesta con preguntas es preguntar (como harness_preguntar, sin sugerencias).
      const dicho = textoDe(respuesta)
      if (progreso.cambios === 0 && dicho.includes('?')) {
        pregunta = { mensaje: dicho, sugerencias: [] }
        resumenDelModelo = dicho
        return parar('pregunta', 'El modelo preguntó antes de montar: espera la respuesta de la persona.')
      }
      respuestasSinHerramientas++
      if (respuestasSinHerramientas >= 3) return parar('incompleto', 'El modelo dejó de usar herramientas sin terminar el encargo.')
      avisos.push(`Todavía no has terminado. Falta:\n- ${falta.join('\n- ')}\nSigue con las herramientas; para terminar, llama a ${TERMINAR}.`)
      emitir({ tipo: 'aviso', texto: `Aún no puede terminar: ${falta.join(' ')}` })
    }

    if (paradaPorRepeticion) return parar('incompleto', `El modelo repitió ${maxRepeticiones} veces la misma llamada sin avanzar.`)
    if (sinAvance >= limiteSinAvance * 2) return parar('incompleto', `${sinAvance} rondas seguidas sin avance.`)
    const alcanzado = tope()
    if (alcanzado) return parar('incompleto', alcanzado)
    avisarDelFinal()
    return usoHerramientas ? undefined : { action: 'continue' }
  }

  emitir({ tipo: 'inicio', salida: carpeta, proyecto, proveedor: proveedor.nombre, modelo: proveedor.modelo.id, herramientas: herramientas.length })
  registro.escribir({ tipo: 'encargo', encargo: opciones.encargo, referencia, archivos, base: opciones.base, anteriores: opciones.historial?.length ?? 0, opciones: { pasos: maxPasos, minutos: maxMs / 60_000, tokens: maxTokens, exportar: politica.exportar, ventana: politica.ventana } })

  // Con un proyecto que ya existía, lo que la revisión ya señalaba antes no le toca al modelo.
  if (opciones.base && !senal.aborted) {
    const inicial = ejecutor('primecut_revisar', { proyecto }, { politica, minutosRestantes: maxMs / 60_000, veImagenes: false })
    progreso.previos = inicial.error ? [] : pendientesDe(inicial.resultado)
    if (progreso.previos.length) {
      emitir({ tipo: 'aviso', texto: `El proyecto ya tenía ${progreso.previos.length} aviso(s) de la revisión antes de empezar: no impiden terminar.` })
      avisos.push(`[Nota del harness: antes de tu encargo, la revisión ya señalaba esto en el proyecto de la persona. No hace falta arreglarlo (no lo pidió) y no impide terminar; si lo arreglas, dilo en el resumen:\n- ${progreso.previos.join('\n- ')}]`)
    }
  }

  const pedir = conReintentos(proveedor.pedir, proveedor.red, (aviso) => emitir({ tipo: 'reintento', ...aviso }))

  // Las rutas relativas de las órdenes se entienden desde la carpeta de trabajo.
  const antes = process.cwd()
  process.chdir(carpeta)
  try {
    if (senal.aborted) parar('cancelado', 'Cancelado por la persona.')
    else {
      await runAgentLoop(
        [{ role: 'system', content: sistema, timestamp: Date.now() }, deUsuario(mensajeDeEncargo(opciones.encargo, opciones.historial))],
        { messages: [], tools },
        {
          ...proveedor.opciones,
          // Un identificador fijo por encargo (sin datos de nadie): OpenCode lo exige y otros lo usan para la caché.
          sessionId: randomUUID(),
          model: proveedor.modelo,
          maxTokens: Math.min(opciones.maxSalida ?? 16_000, proveedor.modelo.maxTokens),
          toolExecution: 'sequential',
          convertToLlm: (mensajes) => mensajes as Message[],
          prepareRequest: ({ context }) => {
            pasos++
            emitir({ tipo: 'paso', paso: pasos, maximo: maxPasos })
            avanceAntes = firmaDeAvance(progreso)
            if (!hayQueRecortar(context.messages, contextoReal, recorteOpciones)) return undefined
            const mensajes = [...context.messages]
            const hecho = recortar(mensajes, recorteOpciones)
            if (!hecho.imagenes && !hecho.textos && !hecho.rondas) return undefined
            emitir({ tipo: 'recorte', ...hecho })
            contextoReal = 0
            return { context: { ...context, messages: mensajes } }
          },
          beforeToolCall: async ({ toolCall }) => {
            crudos.set(toolCall.id, toolCall.arguments)
            if (terminado) return { block: true, reason: 'No se ejecutó: el encargo ya se dio por terminado.' }
            return undefined
          },
          finishTurn: decidir,
          getSteeringMessages: async () => {
            recoger()
            return avisos.splice(0).map(deUsuario)
          },
        },
        alSuceder,
        senal,
        pedir,
      )
    }
  } catch (e) {
    if (senal.aborted) parar('cancelado', 'Cancelado por la persona.')
    else parar('error', `El harness se detuvo: ${(e as Error).message}`)
  } finally {
    process.chdir(antes)
  }

  const final = faltas(progreso)
  const resumen: Resumen = {
    estado,
    motivo: ocultar(motivo),
    proveedor: proveedor.nombre,
    modelo: proveedor.modelo.id,
    pasos,
    llamadas,
    segundos: Math.round((Date.now() - inicio) / 100) / 10,
    tokens: { ...uso, total: total(uso) },
    costeUsd: Math.round(costeUsd * 10_000) / 10_000,
    salida: carpeta,
    proyecto,
    existeProyecto: !!progreso.huella,
    revision: progreso.vueltas ? { aprobado: progreso.aprobado, ...(progreso.vuelta ? { vuelta: progreso.vuelta } : {}), pendientes: progreso.pendientes } : null,
    ...(resumenDelModelo ? { resumenDelModelo: ocultar(resumenDelModelo) } : {}),
    ...(pregunta?.sugerencias.length ? { sugerencias: pregunta.sugerencias.map(ocultar) } : {}),
    archivosCreados: [],
    registro: registro.ruta,
  }
  if (resumen.estado !== 'terminado' && resumen.estado !== 'pregunta' && final.length) registro.escribir({ tipo: 'faltaba', faltas: final })
  registro.escribir({ tipo: 'contexto', turnos, imagenesEnContexto })
  const rutaResumen = join(carpeta, 'harness', 'resumen.json')
  writeFileSync(rutaResumen, '{}')
  resumen.archivosCreados = archivosDe(carpeta)
  writeFileSync(rutaResumen, `${JSON.stringify(resumen, null, 2)}\n`)
  emitir({ tipo: 'fin', resumen })
  return resumen
}

/** El texto que escribió el modelo (sin su razonamiento ni sus llamadas). */
const textoDe = (mensaje: AssistantMessage): string => mensaje.content.flatMap((c) => (c.type === 'text' ? [c.text] : [])).join('').trim()
