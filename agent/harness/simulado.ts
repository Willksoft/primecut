/**
 * Un modelo simulado, sin red ni clave: sigue un guion fijo (leer la guía, crear el proyecto,
 * poner un fondo y un título, mirar cuadros, revisar y terminar). Sirve para probar el harness de
 * punta a punta y para comprobar una instalación (`--proveedor simulado`). El mismo guion lo usa
 * el servidor HTTP de las pruebas que imita a Anthropic y a OpenAI.
 */
import { contentText, createAssistantMessageEventStream, getSystemMessageText, type Api, type AssistantMessage, type Message, type Model, type TranscriptContext } from '@earendil-works/pi-ai'
import { OPCIONES_RED } from './conexion.ts'
import type { Proveedor } from './tipos.ts'

export interface PasoGuion {
  texto: string
  /** `roto`: como si los datos hubieran llegado con el JSON mal escrito. */
  llamadas: { nombre: string; datos: Record<string, unknown>; roto?: string }[]
  /** Para las pruebas: cómo acaba la respuesta (p. ej. cortada por el tope de tokens). */
  parada?: AssistantMessage['stopReason']
  error?: string
}

/** La ruta del proyecto que dicen las instrucciones del sistema. */
export function proyectoDe(sistema: string): string {
  return /Proyecto que hay que entregar: (.+?) \(/.exec(sistema)?.[1]?.trim() ?? 'proyecto.primecut'
}

/** El encargo del primer mensaje (entre <<< y >>>). */
export function encargoDe(primero: string): string {
  return /<<<\n([\s\S]*?)\n>>>/.exec(primero)?.[1]?.trim() ?? primero
}

/** Un saludo suelto («hola», «buenas tardes», «hey!»): no dice qué video hacer. */
const SALUDO = /^\s*(hola|holi|buenas|buenos días|buenas tardes|buenas noches|hey|hi|hello|qué tal|que tal)\b[\s!¡.,¿?]*$/i

/** El paso `ronda` (desde 0) del guion de demostración. */
export function guionDemo(sistema: string, ronda: number, encargo: string): PasoGuion {
  const proyecto = proyectoDe(sistema)
  const palabras = encargo.replace(/\s+/g, ' ').trim().split(' ')
  let titulo = ''
  for (const p of palabras) if (`${titulo} ${p}`.trim().length <= 28) titulo = `${titulo} ${p}`.trim()
  titulo ||= 'Prime Cut Pro'
  // Un saludo no es un encargo: pregunta qué video quiere y propone ideas, sin montar nada.
  if (SALUDO.test(encargo))
    return {
      texto: '',
      llamadas: [
        {
          nombre: 'harness_preguntar',
          datos: {
            mensaje: '¡Hola! Cuéntame qué video quieres: ¿de qué trata o qué anuncia, y dónde lo vas a publicar? Si tienes logo, fotos o música, añádelos con +.',
            sugerencias: ['Un reel vertical de 15 s para presentar mi negocio', 'Una intro de 5 s con mi logo', 'Subtítulos animados para un video mío'],
          },
        },
      ],
    }
  // Sobre un proyecto que ya existe: se mira, se le suma un texto con el encargo y se revisa.
  if (sistema.includes(`${proyecto} (ya existe`)) {
    const sobre: PasoGuion[] = [
      { texto: 'Miro el proyecto como está.', llamadas: [{ nombre: 'primecut_ver', datos: { proyecto } }] },
      { texto: 'Le pongo el texto.', llamadas: [{ nombre: 'primecut_capas', datos: { proyecto, capas: [{ tipo: 'texto', nombre: `Encargo: ${titulo}`, en: 0, hasta: 2, texto: titulo, x: 0.5, y: 0.2, letra: 0.05, color: '#16161a' }] } }] },
      { texto: 'Miro cómo queda.', llamadas: [{ nombre: 'primecut_ver_cuadros', datos: { proyecto, cuantos: 3, ancho: 240 } }] },
      { texto: 'Lo reviso.', llamadas: [{ nombre: 'primecut_revisar', datos: { proyecto } }] },
      { texto: 'Termino.', llamadas: [{ nombre: 'harness_terminar', datos: { resumen: `Añadí el texto «${titulo}» al proyecto. El sonido no se comprobó.` } }] },
    ]
    return sobre[Math.min(ronda, sobre.length - 1)]
  }
  const pasos: PasoGuion[] = [
    { texto: 'Leo la guía.', llamadas: [{ nombre: 'primecut_guia', datos: { tema: 'estandares' } }] },
    { texto: 'Creo el proyecto.', llamadas: [{ nombre: 'primecut_nuevo', datos: { proyecto, nombre: 'Demo del harness', formato: '9:16', segundos: 5 } }] },
    {
      texto: 'Pongo el fondo y el título.',
      llamadas: [
        {
          nombre: 'primecut_capas',
          datos: {
            proyecto,
            capas: [
              // El fondo es la base del video: va en la pista principal, no encima.
              { tipo: 'forma', nombre: 'Fondo', en: 0, hasta: 5, forma: 'rect', ancho: 1, alto: 1, x: 0.5, y: 0.5, color: '#f4f1ea', pista: 'principal' },
              { tipo: 'texto', nombre: 'Título', en: 0.3, hasta: 4.7, texto: titulo, x: 0.5, y: 0.45, letra: 0.06, color: '#16161a', entrada: 'up-word', salida: 'fade' },
            ],
          },
        },
      ],
    },
    { texto: 'Miro cómo queda.', llamadas: [{ nombre: 'primecut_ver_cuadros', datos: { proyecto, cuantos: 3, ancho: 240 } }] },
    { texto: 'Lo reviso.', llamadas: [{ nombre: 'primecut_revisar', datos: { proyecto } }] },
    { texto: 'Termino.', llamadas: [{ nombre: 'harness_terminar', datos: { resumen: `Proyecto de demostración con fondo claro y el título «${titulo}». El sonido no se comprobó (no hay).` } }] },
  ]
  return pasos[Math.min(ronda, pasos.length - 1)]
}

export type Guion = (sistema: string, ronda: number, encargo: string, mensajes: readonly Message[]) => PasoGuion

const MODELO: Model<Api> = { id: 'guion', name: 'Guion de demostración', api: 'simulado', provider: 'simulado', baseUrl: '', reasoning: false, input: ['text', 'image'], cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 }, contextWindow: 1_000_000, maxTokens: 64_000 }

/** Un proveedor que no habla con nadie: responde con el guion. */
export function proveedorSimulado(guion: Guion = guionDemo): Proveedor {
  let id = 0
  let ronda = 0
  return {
    nombre: 'simulado',
    modelo: MODELO,
    veImagenes: true,
    opciones: {},
    red: OPCIONES_RED,
    pedir(modelo, contexto: TranscriptContext) {
      const mensajes = contexto.messages
      const sistema = mensajes.filter((m) => m.role === 'system').map((m) => getSystemMessageText(m)).join('\n')
      const primero = mensajes.find((m) => m.role === 'user')
      // La ronda se cuenta aparte: el recorte del contexto puede quitar respuestas antiguas.
      const paso = guion(sistema, ronda++, primero ? encargoDe(contentText(primero.content)) : '', mensajes)
      const llamadas = paso.llamadas.map((l) => ({ type: 'toolCall' as const, id: `sim-${++id}`, name: l.nombre, arguments: structuredClone(l.datos) as Record<string, never>, ...(l.roto ? { argumentsError: l.roto } : {}) }))
      const parada = paso.parada ?? (llamadas.length ? 'toolUse' : 'stop')
      const mensaje: AssistantMessage = {
        role: 'assistant',
        content: [...(paso.texto ? [{ type: 'text' as const, text: paso.texto }] : []), ...llamadas],
        api: modelo.api,
        provider: modelo.provider,
        model: modelo.id,
        usage: { input: 100, output: 20, cacheRead: 0, cacheWrite: 0, totalTokens: 120, cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 } },
        stopReason: parada,
        ...(paso.error ? { errorMessage: paso.error } : {}),
        timestamp: Date.now(),
      }
      const flujo = createAssistantMessageEventStream()
      queueMicrotask(() => {
        if (parada === 'error' || parada === 'aborted') flujo.push({ type: 'error', reason: parada, error: mensaje })
        else flujo.push({ type: 'done', reason: parada === 'length' || parada === 'toolUse' ? parada : 'stop', message: mensaje })
      })
      return flujo
    },
  }
}
