/** Los proyectos listos para usar: se abren con todas sus piezas puestas en el timeline. */
import { planButtons, planLaunch, planProduct } from './templates.ts'
import { planPrism } from './prism.ts'
import { fromPrimecut } from './instagram/from-primecut.ts'
import type { MyProject } from './mylibrary.ts'
import type { ProjectFile } from './project.ts'
import { agentAd, appAd, architect, buildYourApp, ideaToApp, kinetic, primePromo, primePromoFull, primePromoStory, showreel, listenTogether, swissPostcards, goodMorning, endlessQuestions, noMorePrompting, oneDesk, proFlow, smartInbox, speechEngine, voiceAgents, type AdTexts, type AgentTexts, type MotionPlan } from './motionplans.ts'
import { fluid } from './motionplans.ts'
import { planGreenSounds, planNightSounds, planPremiumSounds } from './layered.ts'
import { planMusicPromo } from './musicpromo.ts'
import { planFocus } from './focus.ts'
import { planAgentDemo } from './agentdemo.ts'
import { planChatMovil, planPanelWeb } from './interfaz-ejemplos.ts'

const WORDS = ['Cada', 'palabra/a su', 'golpe', 'sin/grabar', 'nada', 'solo', 'creas', 'mueves', 'cortas', 'exportas', 'ritmo', 'ideas', 'otra vez...']

const AD: AdTexts = {
  headline: '¿Y si pudieras crear un anuncio entero?',
  second: 'Un anuncio entero',
  punch: 'Sin grabar nada',
  ring: 'Imágenes',
  brand: 'Tu Marca',
  prompt: 'Haz un anuncio corto para mi producto',
  button: 'Empezar',
  listTitle: 'Estilo visual',
  list: 'Retro\nCyberpunk\nMinimalista\nAnime',
  closing: 'Empieza hoy',
}

const AGENT: AgentTexts = {
  role: 'Asistente de trabajo',
  name: 'Jarvis',
  goal: 'Eres un asistente que me ayuda a organizar el día',
  greeting: '¡Hola! ¿En qué te ayudo hoy?',
  brand: 'Tu Marca Agentes',
  channels: 'API\nVoIP\nSDKs',
  question: '¿Puedes mirar mi agenda de hoy?',
  answer: 'Tu primera reunión es a las 4.\n¿Quieres ver tus notas?',
  first: 'Respuesta al instante',
  second: 'Siempre disponible',
  reply: 'Claro: la reunión de equipo es a las 4, ¿quieres coordinar antes con ellos?',
  action: 'Agendar una reunión',
  tool: 'CRM',
  tagline: 'Agentes de IA para tu negocio',
}

export interface ReadyProject {
  id: string
  name: string
  note: string
  /** Segundo que se enseña quieto en la ficha. */
  poster: number
  plan: (photos: string[]) => MotionPlan
  /** Solo en las plantillas propias con videos o sonidos de la biblioteca: el proyecto entero, que `plan` no puede llevar. */
  file?: ProjectFile
}

/** Lo más nuevo, primero. */
const PROJECTS: ReadyProject[] = [
  { id: 'tpl-lanzamiento', name: 'Plantilla: lanzamiento', note: 'Vertical, 10 s: titular, tarjetas de degradado, ventajas y botón; cambia textos y colores', poster: 5.4, plan: () => planLaunch() },
  { id: 'tpl-botones', name: 'Plantilla: tu app con botones', note: '4:5, 9 s: barra que se abre, descarga, clic y botones redondos animados', poster: 8, plan: () => planButtons() },
  { id: 'tpl-producto', name: 'Plantilla: producto y oferta', note: 'Apaisado, 9 s: foto dentro de las letras, tres fotos, oferta en oro y botón de compra', poster: 7.8, plan: () => planProduct() },
  { id: 'prism', name: 'Un nombre nuevo (en capas)', note: '16:9, 17 s: motas que forman el nombre, ventana que se endereza, filas de texto, iconos en órbita, petición y respuesta, con su audio original', poster: 5.9, plan: () => planPrism() },
  { id: 'premium', name: 'Que se sienta premium (en capas)', note: '16:9, 13 s: cubo que estalla, editor con agentes que escribe código, menú de modos y cierre de marca, en capas con cámaras, con su audio original', poster: 5.4, plan: () => planAgentDemo() },
  { id: 'focus', name: 'Concentración (en capas)', note: '16:9, 12 s: gráfica en perspectiva, medidores que cuentan, candado y botón, en capas con guías y curvas, con su audio original', poster: 4.95, plan: () => planFocus() },
  { id: 'music', name: 'Tu sonido (en capas)', note: '4:5, 12 s: anillo, aviso de canción, emojis, portadas que se turnan y tarjeta que encoge, con su audio original', poster: 5.6, plan: () => planMusicPromo() },
  { id: 'sfx-noche', name: 'Biblioteca de sonidos (en capas)', note: 'Vertical, 10 s: tarjetas que corren, cabezal y títulos que suben, todo en capas sueltas', poster: 4, plan: () => planNightSounds() },
  { id: 'sfx-verde', name: 'Sonidos verdes (en capas)', note: 'Vertical, 13 s: título que se escribe, halos desenfocados, tarjetas verdes y 7 sonidos aparte', poster: 5, plan: () => planGreenSounds() },
  { id: 'sfx', name: 'Sonidos premium (en capas)', note: 'Vertical, 11 s: 31 capas sueltas con nombre (formas, textos y claves) y 7 sonidos aparte', poster: 4.4, plan: () => planPremiumSounds() },
  { id: 'interfaz-chat', name: 'Chat en el móvil (en capas)', note: 'Vertical, 10 s: tema claro, marco de teléfono, burbujas con «escribiendo…» y un aviso; todo en capas con nombre', poster: 2.4, plan: () => planChatMovil() },
  { id: 'interfaz-panel', name: 'Panel web (en capas)', note: 'Apaisado, 10 s: tema claro, navegador, barra lateral, tarjetas, cursor y acercamientos; todo editable', poster: 4.8, plan: () => planPanelWeb() },
  { id: 'together', name: 'Escuchando juntos', note: 'Apaisado, 12 s: filtros, amigos en directo, reacciones y marca, con su audio original', poster: 2.2, plan: () => listenTogether() },
  { id: 'showreel', name: 'Muestrario', note: 'Apaisado, 19 s: letras que se ordenan, muro en perspectiva, franjas y portátil, con su audio original', poster: 4.8, plan: (photos) => showreel(photos) },
  { id: 'promo-story', name: 'Promo: dale vida a tus ideas', note: 'Apaisado, 2:44: tu guion sobre blanco, con tus proyectos como elementos, la interfaz real y el logo animado', poster: 83.5, plan: () => primePromoStory() },
  { id: 'desk', name: 'Un solo escritorio', note: 'Apaisado, 18 s: píxeles, cuadrículas, órbitas y cierre naranja, con su audio original', poster: 7.4, plan: () => oneDesk() },
  { id: 'formia', name: 'Sin dar vueltas', note: 'Apaisado, 10 s: código verde, píxeles, cielo y la caja de pedir, con su audio original', poster: 7.3, plan: (photos) => noMorePrompting(photos) },
  { id: 'endless', name: 'Preguntas sin fin', note: 'Apaisado, 16 s: puntos amarillos, luz azul, globos y brillo naranja, con su audio original', poster: 5.9, plan: () => endlessQuestions() },
  { id: 'morning', name: 'Buenos días', note: 'Apaisado, 12 s: brillos naranjas, petición escrita y código que se aleja, con su audio original', poster: 3.1, plan: () => goodMorning() },
  { id: 'promo-full', name: 'Promo de Prime Cut Pro (canción completa)', note: 'Apaisado, 118 s: toda la canción, ráfagas al ritmo y escenas de animar, color, formatos y sonido', poster: 70.6, plan: () => primePromoFull() },
  { id: 'promo', name: 'Promo de Prime Cut Pro', note: 'Apaisado, 84 s: la interfaz de verdad al ritmo de la música, con zooms y el catálogo', poster: 29, plan: () => primePromo() },
  { id: 'swiss', name: 'Postales de Suiza', note: 'Apaisado, 14 s: columnas, barras, título que se descifra y cortes al ritmo, con su audio original', poster: 11.2, plan: (photos) => swissPostcards(photos) },
  { id: 'coder', name: 'Crea tu app', note: 'Blanco y lila: dock, petición, teléfono e imágenes, con su audio original', poster: 20.6, plan: (photos) => buildYourApp(photos) },
  { id: 'flow', name: 'Flujo Pro', note: 'Doce segundos sobre llamas: teléfonos y barra de progreso, con su audio original', poster: 6.6, plan: () => proFlow() },
  { id: 'idea', name: 'De la idea a la app', note: 'Crema y color: pantallas, formulario y edición en vivo, con su audio original', poster: 23, plan: (photos) => ideaToApp(photos) },
  { id: 'inbox', name: 'Bandeja inteligente', note: 'Claro: apps, bandeja, teléfono y lista de espera, con su audio original', poster: 19.6, plan: (photos) => smartInbox(photos) },
  { id: 'architect', name: 'Arquitecto de agentes', note: 'Apaisado: diagramas, paneles, fotos y marca, con su audio original', poster: 20.8, plan: (photos) => architect(photos) },
  { id: 'speech', name: 'Motor de voz', note: 'Blanco y negro: esfera que habla, arquitectura e idiomas, con su audio original', poster: 11, plan: () => speechEngine() },
  { id: 'voice', name: 'Agentes de voz', note: 'Planeta, código, flujo, canales, globo y cierre', poster: 11.5, plan: () => voiceAgents() },
  { id: 'agent', name: 'Asistente', note: 'Formulario, orbe, chat, calendario y cierre', poster: 6.5, plan: () => agentAd(AGENT) },
  { id: 'ad', name: 'Anuncio de app', note: 'Pregunta, fotos, zooms y botón', poster: 6.9, plan: (photos) => appAd(AD, photos) },
  { id: 'words', name: 'Palabras al ritmo', note: 'Una palabra por golpe', poster: 0.9, plan: () => kinetic(WORDS, 0.55) },
]

/** Todos con desenfoque de movimiento en lo que se desplaza. */
const wrap = (project: ReadyProject): ReadyProject => ({ ...project, plan: (photos) => fluid(project.plan(photos)) })
const BASE: ReadyProject[] = PROJECTS.map(wrap)
export const READY: ReadyProject[] = [...BASE]

let mine: ReadyProject[] = []
let recreations: ReadyProject[] = []
let loading: Promise<void> | null = null
let arrived = 0
const watchers = new Set<() => void>()

/** Cambia cuando llegan las recreaciones: quien guarda algo sacado de READY lo compara. */
export const readyVersion = (): number => arrived

/** Avisa cuando llegan las recreaciones; devuelve cómo dejar de escuchar. */
export function onReadyChange(listener: () => void): () => void {
  watchers.add(listener)
  return () => void watchers.delete(listener)
}

/** El mismo arreglo para todos: se cambia en el sitio y quien lo tenga importado ve lo nuevo. */
function rebuild(): void {
  READY.splice(0, READY.length, ...mine, ...recreations, ...BASE)
}

/**
 * Las plantillas propias (ver mylibrary.ts) pasan a ser proyectos listos, los primeros de la lista. El arreglo es el mismo:
 * quien ya lo tiene importado ve el cambio (la interfaz se vuelve a pintar al cambiar la biblioteca propia).
 */
export function setMyProjects(list: MyProject[]): void {
  mine = list.map((p): ReadyProject => ({ ...wrap(fromPrimecut(p.data, { id: p.id, name: p.name, note: p.note || 'Plantilla propia', poster: p.poster })), ...(p.data.media.length ? { file: p.data } : {}) }))
  rebuild()
}

/**
 * Los videos de Instagram recreados pesan varios MB de JSON: llegan después, cuando los pide la
 * portada o un panel que saca cosas de ellos, para que el arranque (y el pintor sin ventana) no los
 * lea. Solo se piden una vez. El agente los pide nada más empezar (ver agent/core.ts).
 */
export function loadReady(): Promise<void> {
  loading ??= import('./instagram/index.ts').then(({ RECREATIONS }) => {
    recreations = RECREATIONS.map(wrap)
    rebuild()
    arrived++
    for (const watcher of watchers) watcher()
  })
  return loading
}
