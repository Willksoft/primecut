/**
 * Plantillas de motion graphics: no necesitan videos. Dan las capas y los sonidos con
 * sus instantes; todo queda en el timeline para retocarlo.
 */
import { isPlaced } from './channels.ts'
import type { Item } from './connected.ts'
import { ADJUSTMENT } from './fx.ts'
import { graphicTitle, TAKES_PHOTOS, typeBox, type Graphic } from './graphics.ts'
import { newClip, type Clip } from './timeline.ts'
import { styled, TITLE, type Title } from './title.ts'

export interface MotionPlan {
  ratio: '16:9' | '9:16' | '4:5'
  seconds: number
  items: Item[]
  /** `seconds` recorta el sonido si dura más de lo que hace falta. */
  sounds: { id: string; at: number; seconds?: number }[]
  /** Música de fondo, si la biblioteca la tiene. */
  music?: string
  /** Segundo en que entra la música. */
  musicAt?: number
  /**
   * El audio del video de referencia, si está en la carpeta «Audio original» de la biblioteca de
   * sonidos: va entero y entonces no se ponen la música ni los efectos de repuesto.
   */
  original?: string
  /** Con audio original, poner además los efectos de `sounds` (cada uno en su capa). */
  effects?: boolean
  /** Trozos de ese audio: de qué segundo a cuál y en qué segundo del montaje van. */
  cuts?: [from: number, to: number, at: number][]
  /** Fotogramas por segundo del proyecto que se abre (las recreaciones medidas a 60 van a 60); sin él, automáticos. */
  fps?: number
  /**
   * Medido cuadro a cuadro contra su video: cada capa lleva ya el desenfoque de movimiento que tiene el original (las
   * que salen nítidas, sin él). No se le añade, para que se abra igual que se comparó.
   */
  measured?: boolean
}

/**
 * Todo lo que se desplaza (claves, pistas sueltas o seguir a una guía) lleva desenfoque de
 * movimiento: así los gestos rápidos y los cambios de pantalla se ven fluidos. Menos en lo medido.
 */
export const fluid = (plan: MotionPlan): MotionPlan =>
  plan.measured
    ? plan
    : {
        ...plan,
        items: plan.items.map((item) => (item.mediaId !== ADJUSTMENT && (isPlaced(item) || item.follow) ? { ...item, motionBlur: true } : item)),
      }

/**
 * Qué sonido de la biblioteca propia va en cada señal y, si no está, cuál de los que
 * fabrica la aplicación lo sustituye: [grupo, nombre, sustituto].
 */
export const LIBRARY: Record<string, [group: string, name: string, own: string]> = {
  'ls-verde1': ['Premium verde', 'Cambio cibernético', 'swish'],
  'ls-verde2': ['Premium verde', 'Golpe grave que cruje', 'whoosh'],
  'ls-verde3': ['Premium verde', 'Impacto de cine', 'whoosh'],
  'ls-verde4': ['Premium verde', 'Textura de ondas', 'swish'],
  'ls-verde5': ['Premium verde', 'Glitch distorsionado', 'click'],
  'ls-verde6': ['Premium verde', 'Textura de ondas 2', 'swish'],
  'ls-verde7': ['Premium verde', 'Deformación alienígena', 'whoosh'],
  'ls-noche1': ['SFX nocturno', 'Nocturno 1', 'click'],
  'ls-noche2': ['SFX nocturno', 'Nocturno 2', 'click'],
  'ls-noche3': ['SFX nocturno', 'Nocturno 3', 'click'],
  'ls-noche4': ['SFX nocturno', 'Nocturno 4', 'click'],
  'ls-noche5': ['SFX nocturno', 'Nocturno 5', 'click'],
  'ls-boton1': ['Premium naranja', 'Botón 1', 'click'],
  'ls-boton2': ['Premium naranja', 'Botón 2', 'click'],
  'ls-boton3': ['Premium naranja', 'Botón 3', 'click'],
  'ls-combo': ['Premium naranja', 'Combo de botones', 'pop'],
  'ls-destello': ['Premium naranja', 'Destello', 'swish'],
  'ls-whoosh': ['Premium naranja', 'Whoosh profundo', 'whoosh'],
  'ls-teclado': ['Premium naranja', 'Tecleo', 'click'],
  whoosh: ['Transiciones', 'Whoosh suave', 'whoosh'],
  swish: ['Transiciones', 'Swipe derecha', 'swish'],
  riser: ['Transiciones', 'Subida sintética', 'riser'],
  textin: ['Transiciones', 'Texto que entra', 'swish'],
  wipe: ['Transiciones', 'Barrido de color', 'whoosh'],
  cards: ['Transiciones', 'Tarjetas volando', 'pop'],
  whip: ['Transiciones', 'Latigazo de cámara', 'swish'],
  through: ['Transiciones', 'Zoom a través del texto', 'whooshdeep'],
  zoomin: ['Transiciones', 'Zoom de acercamiento', 'whoosh'],
  zoomout: ['Transiciones', 'Zoom de alejamiento', 'whooshdeep'],
  orbit: ['Transiciones', 'Órbita de fotos', 'whoosh'],
  impact: ['Golpes', 'Impacto profundo', 'impact'],
  hit: ['Golpes', 'Golpe de título', 'impact'],
  boom: ['Golpes', 'Boom limpio', 'impact'],
  draw: ['Brillos', 'Logo que se dibuja', 'whoosh'],
  logo: ['Brillos', 'Logo final', 'ding'],
  result: ['Brillos', 'Resultado listo', 'success'],
  pop: ['Interfaz', 'Pop agudo', 'pop'],
  typing: ['Interfaz', 'Escribir un texto', 'typing'],
  panel: ['Interfaz', 'Panel que aparece', 'pop'],
  drag: ['Interfaz', 'Arrastrar archivo', 'swish'],
  glowclick: ['Interfaz', 'Clic con brillo', 'click'],
  grid: ['Interfaz', 'Cuadrícula que se llena', 'bubble'],
  select: ['Interfaz', 'Seleccionar', 'click'],
  confirm: ['Interfaz', 'Confirmar selección', 'ding'],
  intro: ['Música', 'Agente intro', 'riser'],
  holo: ['Cine y tecnología', 'Holograma', 'whoosh'],
  sent: ['Interfaz', 'Mensaje enviado', 'pop'],
  spin: ['Cine y tecnología', 'Reloj a toda velocidad', 'tick'],
  shimmer: ['Brillos', 'Brillo que sube', 'riser'],
  scan: ['Brillos', 'Escaneo de IA', 'whoosh'],
  data: ['Cine y tecnología', 'Glitch de datos', 'glitch'],
}
/**
 * Para los sonidos de interfaz, los de snd.dev si el usuario los tiene: [grupo, nombres].
 * Con varios nombres se van alternando mientras dura la señal, como al teclear.
 */
export const REAL: Record<string, [group: string, names: string[]]> = {
  glowclick: ['SND Industrial', ['Botón · industrial']],
  select: ['SND Industrial', ['Seleccionar · industrial']],
  confirm: ['SND Industrial', ['Interruptor encender · industrial']],
  pop: ['SND Industrial', ['Toque 1 · industrial']],
  swish: ['SND Industrial', ['Deslizar 1 · industrial']],
  typing: ['SND Industrial', [1, 2, 3, 4, 5].map((n) => `Tecla ${n} · industrial`)],
  panel: ['SND Sine', ['Transición sube · sine']],
  sent: ['SND Sine', ['Deslizar 2 · sine']],
  result: ['SND Piano', ['Celebración · piano']],
}

export const MUSIC: Record<string, [group: string, name: string]> = {
  words: ['Música', 'Base palabras'],
  // Dura justo los 23 s y no se apaga antes de tiempo.
  ad: ['Música', 'Base anuncio'],
  agent: ['Música', 'Agente base'],
}

const round = (v: number) => Math.round(v * 1000) / 1000

function layer(title: Title, at: number, seconds: number, lane: number, extra: Partial<Clip> = {}): Item {
  return { ...newClip(TITLE, 3600), from: 0, to: round(seconds), muted: true, title, at: round(at), lane, ...extra }
}

const background = (kind: string, palette: string, at: number, seconds: number, speed = 1, fade = true): Item => {
  const title = graphicTitle(kind, palette)
  return layer({ ...title, graphic: { ...title.graphic!, speed } }, at, seconds, 1, fade ? { motion: { in: { id: 'fade', amount: 1, duration: 0.25, ease: 'smooth' } } } : {})
}

const words = (content: string, change: Partial<Title>): Title => ({ ...styled('title', content), font: 'inter', bold: true, flat: true, ...change })

const element = (kind: string, content: string, change: Partial<Title> = {}, graphic: Partial<Graphic> = {}): Title => {
  const title = graphicTitle(kind)
  return { ...title, text: content, ...change, graphic: { ...title.graphic!, ...graphic } }
}

/**
 * «Palabras al ritmo»: una palabra por golpe sobre dos degradados que se alternan.
 * Con "/" van una sobre otra; si acaban en "..." se escriben letra a letra.
 */
export function kinetic(lines: string[], beat: number): MotionPlan {
  const list = lines.map((l) => l.trim()).filter(Boolean)
  const items: Item[] = []
  const sounds: MotionPlan['sounds'] = [{ id: 'whoosh', at: 0 }]
  let at = 0
  list.forEach((line, i) => {
    const typed = line.endsWith('...')
    const content = line.replace(/\.\.\.$/, '').split('/').join('\n')
    const last = i === list.length - 1
    // La última se queda el doble: es el cierre.
    const seconds = last ? beat * 2 : typed ? beat * 1.6 : beat
    const light = i % 2 === 0
    items.push(background('linear', light ? 'menta' : 'pizarra', at, seconds, 1.6, false))
    const longest = Math.max(...content.split('\n').map((w) => w.length), 1)
    const size = round(Math.min(0.15, 0.95 / Math.max(6, longest) + (content.includes('\n') ? 0.01 : 0)))
    items.push(
      layer(
        words(content, { color: light ? '#0b0b0c' : '#ffffff', size, y: 0.5, leading: 0.95, ...(typed ? { animIn: 'step|char|forward', animTime: round(seconds * 0.6) } : {}) }),
        at,
        seconds,
        2,
        { motion: { in: { id: last ? 'zoomout' : 'zoomin', amount: last ? 0.5 : 0.3, duration: 0.18, ease: 'brake' } } },
      ),
    )
    sounds.push({ id: typed ? 'typing' : last ? 'impact' : i % 4 === 3 ? 'swish' : 'pop', at: round(at) })
    at += seconds
  })
  return { ratio: '9:16', seconds: round(at), items, sounds, music: 'words' }
}

export interface AdTexts {
  headline: string
  /** Junto a las fotos en cascada. */
  second: string
  /** La frase que se lanza a cámara. */
  punch: string
  /** En el centro del anillo de fotos. */
  ring: string
  brand: string
  prompt: string
  button: string
  listTitle: string
  list: string
  closing: string
}

/** Entrar y salir con zoom borroso, como una cámara que pasa de una escena a otra. */
const cut: Partial<Clip> = {
  motion: {
    in: { id: 'zoomblur', amount: 0.55, duration: 0.32, ease: 'brake' },
    out: { id: 'zoomblur', amount: 0.45, duration: 0.22, ease: 'speedup' },
    blur: true,
  },
}

/** Una capa de efectos que acerca la cámara a todo lo de debajo. */
const camera = (at: number, seconds: number, lane: number, amount: number): Item => ({
  ...newClip(ADJUSTMENT, 3600),
  from: 0,
  to: round(seconds),
  muted: true,
  motion: { combo: { id: 'kbin', amount, duration: seconds, ease: 'smooth' } },
  at: round(at),
  lane,
})

/**
 * «Anuncio de app»: pregunta, fotos en cascada, frase que se lanza a cámara, logo,
 * caja que se escribe con clic, cuadrícula, anillo de fotos, lista y cierre.
 */
export function appAd(texts: AdTexts, images: string[] = []): MotionPlan {
  const canvas = { width: 1920, height: 1080 }
  const ink = '#1f3b12'
  const accent = '#d2ff1f'
  const dark = { colors: [accent, '#20262a', '#ffffff'] }
  const light = { colors: ['#b9f000', '#ffffff', ink] }
  const photos = images.slice(0, 12)
  const blurred = { blur: true }
  const items: Item[] = []
  const add = (...made: Item[]) => items.push(...made)

  // 1 · La pregunta, palabra a palabra.
  add(background('mesh', 'lima', 0, 2.3, 1.4, false))
  add(layer(words(texts.headline, { color: ink, size: 0.075, animIn: 'blur-up|word|forward', animTime: 1.1 }), 0.1, 2.2, 2, {
    motion: { out: { id: 'zoomblur', amount: 0.5, duration: 0.25, ease: 'speedup' }, blur: true },
  }))

  // 2 · Las fotos caen en cascada junto a la frase.
  add(background('mesh', 'lima', 2.3, 2.1, 1.4))
  add(layer(element('cascade', '', { x: 0.24 }, { images: photos, ...blurred }), 2.3, 2.1, 2))
  add(layer(words(texts.second, { color: ink, size: 0.085, x: 0.68, animIn: 'blur-up|word|forward', animTime: 0.7 }), 2.45, 1.95, 3))

  // 3 · La frase se lanza contra la cámara.
  add(background('radial', 'lima', 4.4, 1.8, 2))
  add(layer(words(texts.punch, { color: ink, size: 0.13 }), 4.4, 1.8, 2, {
    motion: {
      in: { id: 'zoomout', amount: 1, duration: 0.55, ease: 'brake' },
      out: { id: 'zoomin', amount: 1, duration: 0.3, ease: 'speedup' },
      blur: true,
    },
  }))

  // 4 · El logo, sobre puntos de luz.
  add(background('dots', 'limanoche', 6.2, 2.2, 1.2))
  add(layer(element('logo', texts.brand, {}, { colors: [accent, '#ffffff', '#0b0f07'], ...blurred }), 6.2, 2.2, 2, {
    motion: { out: { id: 'zoomin', amount: 0.9, duration: 0.3, ease: 'speedup' }, blur: true },
  }))

  // 5 · Se escribe, el cursor llega y hace clic; la cámara se va acercando.
  add(background('mesh', 'limanoche', 8.4, 3.8, 1))
  const box = element('type', texts.prompt, { y: 0.52 }, dark)
  add(layer(box, 8.4, 3.8, 2, cut))
  const [x, y] = typeBox(box, canvas).button
  add(layer(element('cursor', '', { x: round(x), y }, { colors: [accent, '#ffffff', '#111312'], ...blurred }), 10.4, 1.8, 3))
  add(camera(8.4, 3.8, 4, 0.45))

  // 6 · Cuadrícula: una opción se acerca.
  add(background('mesh', 'limanoche', 12.2, 2.8, 1.2))
  add(layer(element('cards', '', {}, { images: photos, ...blurred }), 12.2, 2.8, 2, cut))

  // 7 · Anillo de fotos alrededor de una palabra.
  add(background('mesh', 'lima', 15, 2.4, 1.4))
  add(layer(element('ring', texts.ring, {}, { images: photos, ...light, ...blurred }), 15, 2.4, 2, cut))

  // 8 · La lista.
  add(background('mesh', 'lima', 17.4, 2.8, 1.4))
  const entries = texts.list.split('\n').filter((l) => l.trim())
  add(layer(element('list', texts.listTitle, {}, { second: entries.join('\n'), ...light }), 17.4, 2.8, 2, cut))

  // 9 · Cierre y botón.
  add(background('radial', 'lima', 20.2, 2.8, 1.2))
  add(layer(words(texts.closing, { color: ink, size: 0.09, y: 0.42 }), 20.2, 2.8, 2, {
    motion: { in: { id: 'zoomout', amount: 0.7, duration: 0.45, ease: 'brake' }, blur: true },
  }))
  add(layer(element('button', texts.button, { y: 0.66 }, { colors: ['#111312', '#ffffff', accent] }), 20.7, 2.3, 3))

  // Cada movimiento de la imagen lleva su sonido.
  const cues: [string, number, number?][] = [
    ['textin', 0.1],
    ['wipe', 2.05],
    ['cards', 2.4],
    ['whip', 4.2],
    ['hit', 4.45],
    ['riser', 4.6, 1.4],
    ['through', 5.75],
    ['boom', 6.2],
    ['draw', 6.3],
    ['logo', 6.9],
    ['zoomin', 8.1],
    ['panel', 8.45],
    ['typing', 8.8],
    ['drag', 10.4],
    // El cursor hace clic 1,2 s después de aparecer.
    ['glowclick', 11.55],
    ['zoomout', 11.9],
    ['grid', 12.25],
    ['select', 13.5],
    ['confirm', 13.8],
    ['orbit', 14.85],
    ['wipe', 17.2],
    ['panel', 17.45],
    ...entries.slice(0, 6).map((_, i): [string, number] => ['pop', round(17.85 + i * 0.35)]),
    ['whoosh', 20.0],
    ['result', 20.3],
    ['glowclick', 21.35],
  ]
  return { ratio: '16:9', seconds: 23, items, sounds: cues.map(([id, at, seconds]) => ({ id, at, ...(seconds ? { seconds } : {}) })), music: 'ad' }
}

export interface AgentTexts {
  /** La opción que se elige al empezar. */
  role: string
  name: string
  goal: string
  greeting: string
  /** La marca; su última palabra sale en color. */
  brand: string
  channels: string
  question: string
  answer: string
  first: string
  second: string
  reply: string
  action: string
  tool: string
  tagline: string
}

/**
 * «Agente»: vertical, 35,5 s. Elige un papel, rellena la ficha, saluda, presenta la
 * marca, canales, reloj, conversación, dos promesas, calendario, tarjeta del agente,
 * avisos, conexión con la herramienta, código y cierre.
 */
export function agentAd(texts: AgentTexts): MotionPlan {
  const items: Item[] = []
  const lights = (variant: number, at: number, end: number) => {
    const title = graphicTitle('haze')
    items.push(layer({ ...title, graphic: { ...title.graphic!, value: variant } }, at, end - at, 1, { motion: { in: { id: 'fade', amount: 1, duration: 0.2, ease: 'smooth' } } }))
  }
  const scene = (kind: string, at: number, end: number, change: { text?: string; second?: string } = {}, extra: Partial<Clip> = {}) => {
    const title = graphicTitle(kind)
    const graphic = { ...title.graphic!, ...(change.second !== undefined ? { second: change.second } : {}) }
    items.push(layer({ ...title, text: change.text ?? title.text, graphic }, at, end - at, 2, extra))
  }
  const standard = (kind: string) => graphicTitle(kind)

  lights(0, 0, 1.55)
  scene('picker', 0, 1.55, { text: texts.role })
  lights(1, 1.55, 2.9)
  scene('form', 1.55, 2.9, { second: [texts.name, 'http://mywebsite.ai', texts.goal].join('\n') })
  lights(2, 2.9, 4.95)
  scene('chatcard', 2.9, 4.95, { text: texts.name, second: `${texts.role}\n${texts.greeting}` })
  lights(3, 4.95, 7.15)
  scene('orb', 4.95, 7.15, { text: `||${texts.brand}` })
  lights(4, 7.15, 9.15)
  scene('band', 7.15, 9.15, { text: texts.channels }, { motion: { in: { id: 'band', amount: 1, duration: 0.2, ease: 'brake' } } })
  lights(4, 9.15, 10.75)
  scene('clock', 9.15, 10.75)
  lights(1, 10.75, 12.85)
  scene('chat', 10.75, 12.85, { text: texts.question, second: texts.answer })
  const rings = standard('contours')
  items.push(layer(rings, 12.85, 3.5, 1, { motion: { in: { id: 'fade', amount: 1, duration: 0.3, ease: 'smooth' }, out: { id: 'fade', amount: 1, duration: 0.3, ease: 'smooth' } } }))
  const leave: Partial<Clip> = { motion: { out: { id: 'blurfade', amount: 0.7, duration: 0.22, ease: 'speedup' } } }
  scene('shine', 12.85, 14.75, { text: texts.first }, leave)
  scene('shine', 14.75, 16.35, { text: texts.second }, leave)
  lights(1, 16.35, 22.5)
  scene('calendar', 16.35, 22.5, { text: texts.reply }, { motion: { out: { id: 'fade', amount: 1, duration: 0.25, ease: 'speedup' } } })
  lights(4, 22.5, 25.15)
  scene('wire', 22.5, 25.15, { text: `${texts.name} - Agent` })
  lights(5, 25.15, 26.85)
  const notices = standard('timeline').graphic!.second!.split('\n').slice(1)
  scene('timeline', 25.15, 26.85, { text: texts.action, second: [`Find your teams availability and ${texts.action.toLowerCase()}`, ...notices].join('\n') })
  lights(4, 26.85, 28.75)
  scene('pair', 26.85, 28.75, { text: texts.tool, second: 'Agent' })
  lights(4, 28.75, 29.95)
  scene('code', 28.75, 29.95)
  lights(4, 29.95, 35.54)
  scene('brand', 29.95, 35.54, { text: texts.brand, second: texts.tagline })

  const cues: [string, number, number?][] = [
    ['intro', 0, 4.4],
    ['grid', 0.1, 0.9], ['zoomin', 0.55, 0.9], ['glowclick', 0.95],
    ['panel', 1.55], ['typing', 1.65, 1.15], ['glowclick', 2.7],
    ['holo', 2.9], ['sent', 3.35], ['zoomout', 4.05],
    ['boom', 4.95], ['logo', 5.0],
    ['wipe', 7.1], ['select', 7.75], ['select', 8.35],
    ['whip', 9.05], ['spin', 9.25],
    ['swish', 10.5], ['sent', 10.9], ['sent', 11.35], ['whip', 12.55],
    ['shimmer', 12.9], ['shimmer', 14.75],
    ['zoomin', 16.3], ['grid', 16.75, 0.8], ['pop', 17.35], ['typing', 17.65, 1.8], ['zoomin', 19.65],
    ['whip', 22.35], ['scan', 22.6], ['result', 24.1],
    ['wipe', 25.1], ['panel', 25.45], ['select', 25.95], ['select', 26.4],
    ['pop', 27.0], ['zoomout', 27.3], ['glowclick', 28.2],
    ['data', 28.75], ['through', 29.4],
    ['boom', 29.95], ['typing', 30.5, 0.9], ['shimmer', 31.8],
  ]
  return { ratio: '9:16', seconds: 35.54, items, sounds: cues.map(([id, at, seconds]) => ({ id, at, ...(seconds ? { seconds } : {}) })), music: 'agent', musicAt: 4.32 }
}

/** Una escena de un video recreado: la pieza, de qué segundo a cuál y cómo va. */
interface Scene {
  kind: string
  at: number
  to: number
  /** Ritmo con el que sus movimientos caen donde caen en el original. */
  speed?: number
  text?: string
  second?: string
  /** En qué segundo del video se dice cada palabra. */
  cues?: number[]
  /** El número que pide la pieza (por ejemplo, desde dónde empieza). */
  value?: number
}

/** Desde qué segundo hay cada color debajo: `fondo` o `fondo:#color,#color…`; vacío, el negro del lienzo. */
type Back = [from: number, back: string]

/** Pone cada escena en su segundo. Todos los tiempos salen de mirar el video cuadro a cuadro. */
function reel(scenes: Scene[], backs: Back[], total: number, photos: string[] = []): { items: Item[]; seconds: number; sounds: MotionPlan['sounds'] } {
  const items: Item[] = []
  backs.forEach(([from, back], i) => {
    if (!back) return
    const [kind, colors] = back.split(':')
    const title = graphicTitle(kind, 'own')
    const own = colors ? colors.split(',') : []
    const graphic = { ...title.graphic!, colors: title.graphic!.colors!.map((c, n) => own[n] ?? c) }
    items.push(layer({ ...title, graphic }, from, (backs[i + 1]?.[0] ?? total) - from, 1, { motion: { in: { id: 'fade', amount: 1, duration: 0.15, ease: 'smooth' } } }))
  })
  const sounds: MotionPlan['sounds'] = []
  for (const scene of scenes) {
    const title = graphicTitle(scene.kind)
    const graphic = {
      ...title.graphic!,
      ...(scene.speed ? { speed: scene.speed } : {}),
      ...(scene.second !== undefined ? { second: scene.second } : {}),
      ...(scene.value !== undefined ? { value: scene.value } : {}),
      // Los tiempos de la voz se cuentan desde que empieza la capa.
      ...(scene.cues ? { cues: scene.cues.map((c) => round(c - scene.at)) } : {}),
      ...(photos.length && TAKES_PHOTOS.includes(scene.kind) ? { images: photos, auto: true } : {}),
    }
    items.push(layer({ ...title, ...(scene.text !== undefined ? { text: scene.text } : {}), graphic }, scene.at, scene.to - scene.at, 2))
    sounds.push({ id: ['whoosh', 'panel', 'pop', 'swish'][sounds.length % 4], at: scene.at })
  }
  return { items, seconds: total, sounds }
}

const PAPER = 'bg-papel'
const NIGHT = 'bg-papel:#1e1e1e'

/** «Agentes de voz»: vertical, un minuto. */
export function voiceAgents(brand = 'Tu Marca|Agentes'): MotionPlan {
  const made = reel(
    [
      { kind: 'ag-planet', at: 0, to: 1.9, speed: 0.85 },
      { kind: 'ag-target', at: 1.9, to: 4 },
      { kind: 'ag-portal', at: 4, to: 4.65 },
      { kind: 'ag-code', at: 4.65, to: 6.65, speed: 1.2 },
      { kind: 'ag-nodes', at: 6.65, to: 8.15, speed: 1.33 },
      { kind: 'ag-link', at: 8.15, to: 9.95, speed: 1.3 },
      { kind: 'ag-wordmark', at: 9.95, to: 13, text: brand },
      { kind: 'ag-prompt', at: 13, to: 15, speed: 1.5 },
      { kind: 'ag-steps', at: 15, to: 16.6 },
      { kind: 'ag-flow', at: 16.6, to: 18.9, speed: 1.7 },
      { kind: 'ag-actions', at: 18.9, to: 20.6, speed: 1.6 },
      { kind: 'ag-stream', at: 20.6, to: 25.4, cues: [20.75, 21.25, 21.5, 21.75, 22.5, 22.65, 22.8, 23, 23.25, 23.75, 24.2, 24.55] },
      { kind: 'ag-channels', at: 25.4, to: 27.75, speed: 1.3 },
      { kind: 'ag-pill', at: 27.75, to: 28.75 },
      { kind: 'ag-phone', at: 28.75, to: 30.9, speed: 1.9 },
      { kind: 'ag-abtest', at: 30.9, to: 34.2, speed: 1.05 },
      { kind: 'ag-path', at: 34.2, to: 35.9, speed: 1.2 },
      { kind: 'ag-toggles', at: 35.9, to: 38.9 },
      { kind: 'ag-badges', at: 38.9, to: 41.65 },
      { kind: 'ag-lock', at: 41.65, to: 43.9 },
      { kind: 'ag-globe', at: 43.9, to: 46.7 },
      { kind: 'ag-belt', at: 46.7, to: 48.9 },
      { kind: 'ag-strategy', at: 48.9, to: 50.4, speed: 1.25 },
      { kind: 'ag-lens', at: 50.4, to: 51.7, speed: 1.5 },
      { kind: 'ag-field', at: 51.7, to: 54.9, speed: 0.86 },
      { kind: 'ag-closing', at: 54.9, to: 60.1, speed: 1.1, text: brand },
    ],
    [[0, ''], [9.95, 'bg-nube'], [13, PAPER], [20.55, 'bg-nubeclara'], [25.1, PAPER], [27.75, 'bg-nubeclara'], [30.9, PAPER], [43.9, 'bg-nube'], [46.7, PAPER]],
    60.1,
  )
  // Los efectos de repuesto, por si no está el audio original.
  return { ratio: '9:16', ...made, music: 'agent', original: 'Agentes de voz' }
}

/** «Motor de voz»: vertical, 54 s, en blanco y negro. */
export function speechEngine(): MotionPlan {
  const made = reel(
    [
      { kind: 'se-brand', at: 0, to: 3.95, speed: 0.93 },
      { kind: 'ag-prompt', at: 3.95, to: 5.45, speed: 1.45, text: 'Necesito cambiar la fecha de mi entrega' },
      { kind: 'se-ask', at: 5.45, to: 7.45, speed: 2.1 },
      { kind: 'se-orb', at: 7.45, to: 12.4, cues: [8.9, 9.2, 9.4, 9.75, 10.25, 10.4, 11, 11.3, 11.5, 11.75, 11.9, 12] },
      { kind: 'se-reply', at: 12.4, to: 18.6, cues: [12.75, 13.05, 13.5, 13.75, 14, 14.25, 14.5, 14.75, 14.95, 15.15, 15.5, 15.75, 16, 16.25, 16.5, 16.8] },
      { kind: 'se-pills', at: 18.6, to: 21, speed: 1.2 },
      { kind: 'se-blocks', at: 21, to: 22.8, speed: 1.15 },
      { kind: 'se-engine', at: 22.8, to: 26.9, speed: 0.72 },
      { kind: 'se-stack', at: 26.9, to: 31.1 },
      { kind: 'se-bubble', at: 31.1, to: 32.45, speed: 1.4 },
      { kind: 'se-languages', at: 32.45, to: 35.1 },
      { kind: 'se-waves', at: 35.1, to: 37.2 },
      { kind: 'se-orbit', at: 37.2, to: 42.6 },
      { kind: 'se-secured', at: 42.6, to: 45.4, speed: 0.92 },
      { kind: 'se-signoff', at: 45.4, to: 54.1 },
    ],
    [[0, PAPER], [6.3, NIGHT], [22.8, 'bg-grainshadow'], [26.95, PAPER]],
    54.1,
  )
  return { ratio: '9:16', ...made, original: 'Motor de voz' }
}

/** «Arquitecto de agentes»: apaisado, 67 s. Las fotos son las de tu biblioteca. */
export function architect(photos: string[] = []): MotionPlan {
  const mesh = 'bg-squircles'
  const dark = 'bg-papel:#121214'
  const blue = 'bg-silk:#a9b4c0,#3d3a6e,#4a1f2e,#c9d4dc'
  const made = reel(
    [
      { kind: 'ar-map', at: 0, to: 4.2 },
      { kind: 'ar-mark', at: 4.2, to: 7.6, speed: 1.7 },
      { kind: 'ar-chip', at: 7.6, to: 10.55 },
      { kind: 'ar-board', at: 10.55, to: 12.45 },
      { kind: 'ar-insight', at: 12.45, to: 15.4, speed: 1.7 },
      { kind: 'ar-icongrid', at: 15.4, to: 16.15, speed: 2.5 },
      { kind: 'ag-steps', at: 16.15, to: 17.65, speed: 1.3 },
      { kind: 'ar-approve', at: 17.65, to: 19 },
      { kind: 'ar-gallery', at: 19, to: 22.7 },
      { kind: 'ar-scan', at: 22.7, to: 25.7 },
      { kind: 'ar-doc', at: 25.7, to: 28.15 },
      { kind: 'ar-proposals', at: 28.15, to: 29.7 },
      { kind: 'ar-mosaic', at: 29.7, to: 32.4, speed: 0.87 },
      { kind: 'ar-pill', at: 32.4, to: 35.2, speed: 0.55 },
      { kind: 'ar-attach', at: 35.2, to: 44.65, cues: [37.25, 37.4, 37.75, 38, 38.25, 38.5, 39, 39.25, 39.75, 40.25, 40.5, 40.75, 40.85, 41, 42, 42.25, 42.5, 42.75, 43, 43.25, 43.75, 44, 44.2] },
      { kind: 'ar-settings', at: 44.65, to: 46 },
      { kind: 'ar-prompt', at: 46, to: 48.35, speed: 1.3 },
      { kind: 'ar-standards', at: 48.45, to: 50.4, speed: 0.95 },
      { kind: 'ar-people', at: 50.4, to: 52.65 },
      { kind: 'ar-wall', at: 52.65, to: 54.15 },
      { kind: 'ar-connect', at: 54.15, to: 57.5, speed: 1.43 },
      { kind: 'ar-improve', at: 57.5, to: 59.4 },
      { kind: 'ar-dots', at: 59.4, to: 61.65 },
      { kind: 'ar-mark', at: 61.65, to: 67.3, speed: 1.5 },
    ],
    [
      [0, PAPER], [4.2, mesh], [7.5, blue], [10.55, dark], [12.45, PAPER], [22.7, dark], [25.7, PAPER], [32.4, mesh], [35.2, 'bg-silk'], [44.65, PAPER],
      [48.35, dark], [52.65, PAPER],
      // Con cada nombre cambia el color de detrás.
      [54.15, 'bg-silk:#c9d2d6,#d9b56a,#8fb0c0,#e8d9b0'], [54.85, 'bg-silk:#c7a878,#8a5a30,#e6cf9a,#a97b45'], [55.55, blue], [56.25, 'bg-silk'], [56.95, 'bg-silk:#a9c4dc,#2b4a8f,#6f8fc4,#d6e4f0'],
      [57.5, PAPER], [61.65, mesh],
    ],
    67.3,
    photos,
  )
  return { ratio: '16:9', ...made, original: 'Arquitecto de agentes' }
}

const WHITE = 'bg-papel:#fdfdfd'
const DARK = 'bg-papel:#101012'

/** Un video apaisado con su audio original, medido cuadro a cuadro. */
function launch(scenes: Scene[], backs: Back[], total: number, original: string, photos: string[]): MotionPlan {
  return { ratio: '16:9', ...reel(scenes, backs, total, photos), original }
}

/** «Bandeja inteligente»: una app de mensajes que se presenta. */
export function smartInbox(photos: string[] = []): MotionPlan {
  return launch(
    [
      { kind: 'ib-headline', at: 0, to: 1.75 },
      { kind: 'ib-dock', at: 1.75, to: 6 },
      { kind: 'ib-stretch', at: 6, to: 8.25 },
      { kind: 'ib-busy', at: 8.25, to: 10.5 },
      { kind: 'ib-banner', at: 10.5, to: 12.25 },
      { kind: 'ib-meet', at: 12.25, to: 14.5 },
      { kind: 'ib-big', at: 14.5, to: 15.75 },
      { kind: 'ib-pan', at: 15.75, to: 17.75 },
      { kind: 'ib-inbox', at: 17.75, to: 21.75 },
      { kind: 'ib-rank', at: 21.75, to: 24.5 },
      { kind: 'ib-phone', at: 24.5, to: 28.5 },
      { kind: 'ib-found', at: 28.5, to: 32 },
      { kind: 'ib-draft', at: 32, to: 36.75 },
      { kind: 'ib-count', at: 36.75, to: 38.75 },
      { kind: 'ib-waitlist', at: 38.75, to: 41.25 },
      { kind: 'ib-sign', at: 41.25, to: 44.4 },
    ],
    [[0, 'bg-warmcool'], [8.25, DARK], [12.25, 'bg-warmcool'], [32, 'bg-gridlines'], [36.75, DARK], [41.25, 'bg-warmcool']],
    44.4,
    'Bandeja inteligente',
    photos,
  )
}

/** «De la idea a la app»: una herramienta que crea aplicaciones. */
export function ideaToApp(photos: string[] = []): MotionPlan {
  return launch(
    [
      { kind: 'bd-idea', at: 0, to: 1.25 },
      { kind: 'bd-easy', at: 1.25, to: 2.2 },
      { kind: 'bd-question', at: 2.2, to: 3.75 },
      { kind: 'bd-quit', at: 3.75, to: 5.2 },
      { kind: 'bd-brand', at: 5.2, to: 7 },
      { kind: 'bd-prompt', at: 7, to: 10 },
      { kind: 'bd-screens', at: 10, to: 14.25 },
      { kind: 'bd-ask', at: 14.25, to: 16 },
      { kind: 'bd-signin', at: 16, to: 18.25 },
      { kind: 'bd-toolbar', at: 18.25, to: 20.25 },
      { kind: 'bd-editsite', at: 20.25, to: 26.5 },
      { kind: 'bd-publish', at: 26.5, to: 27.75 },
      { kind: 'bd-sign', at: 27.75, to: 30.2 },
    ],
    [[0, 'bg-bloom'], [5.2, ''], [7, 'bg-bloom'], [10, ''], [14.25, 'bg-watercolor:#f4efe9,#6a8cff,#ff7ad0,#b48cff'], [18.25, ''], [20.25, 'bg-mountains:#e9eef5,#f3c9a8,#6d7a92,#fff3dc'], [26.5, '']],
    30.2,
    'De la idea a la app',
    photos,
  )
}

/** «Flujo Pro»: doce segundos sobre llamas. */
export function proFlow(): MotionPlan {
  return launch(
    [
      { kind: 'wf-title', at: 0, to: 2.3 },
      { kind: 'wf-tray', at: 2.3, to: 4 },
      { kind: 'wf-ask', at: 4, to: 5.25 },
      { kind: 'wf-phones', at: 5.25, to: 8 },
      { kind: 'wf-progress', at: 8, to: 9.5 },
      { kind: 'wf-unleash', at: 9.5, to: 11 },
      { kind: 'wf-logo', at: 11, to: 12 },
    ],
    [[0, 'bg-flames']],
    12,
    'Flujo pro',
    [],
  )
}

/** «Crea tu app»: un asistente de código. */
export function buildYourApp(photos: string[] = []): MotionPlan {
  const lilac = 'bg-watercolor:#c9bcf5,#b49cf0,#e4dcff,#d0c4fa'
  return launch(
    [
      { kind: 'cd-dock', at: 0, to: 3.4 },
      { kind: 'cd-meet', at: 3.4, to: 5.4 },
      { kind: 'cd-home', at: 5.4, to: 9.7 },
      { kind: 'cd-typing', at: 9.7, to: 13.4 },
      { kind: 'cd-phone', at: 13.4, to: 15.2 },
      { kind: 'cd-device', at: 15.2, to: 18.2 },
      { kind: 'cd-prompts', at: 18.2, to: 22.7 },
      { kind: 'cd-generate', at: 22.7, to: 25 },
      { kind: 'cd-publish', at: 25, to: 29.5 },
      { kind: 'cd-mascot', at: 29.5, to: 32.25 },
      { kind: 'cd-sign', at: 32.25, to: 35.6 },
    ],
    [[0, WHITE], [5.4, 'bg-watercolor'], [18.2, lilac], [29.5, WHITE]],
    35.6,
    'Crea tu app',
    photos,
  )
}

/**
 * «Dale vida a tus ideas»: el guion publicitario sobre la canción entera, con un tramo repetido para
 * que quepa todo (todos los cortes caen en un compás), y efectos en capas aparte que se pueden quitar.
 */
export function primePromoStory(): MotionPlan {
  const scenes: [kind: string, seconds: number, extra?: Partial<Scene>][] = [
    ['pn-idea', 6], ['pn-motion', 6], ['pn-brand', 4], ['pn-alive', 6], ['pn-reveal', 6], ['pc-app', 8],
    ['pc-cut', 8, { text: 'Edita con precisión' }], ['pc-animate', 6, { text: 'Anima con libertad' }], ['pn-experiences', 8], ['pn-drag', 8], ['pn-count', 12],
    ['pn-before', 4], ['pn-after', 8], ['pn-simple', 4], ['pn-flash', 2, { second: 'piezas' }], ['pc-fx', 8], ['pc-walls', 6, { second: 'Cristal\nDatos\nCarruseles\nFormas\nTransiciones\nEfectos\nLUTs\nTexto\nCristal' }],
    ['pn-flash', 2, { second: 'palabras\nCorta\nAnima\nColor\nTexto\nSonido\nExporta' }], ['pc-text', 4], ['pc-color', 6], ['pc-formats', 6, { second: '16:9\n9:16\n1:1\n4:5\ncristal' }], ['pc-audio', 6],
    ['pc-ready', 8], ['pc-export', 6], ['pn-more', 10], ['pn-end', 5.8],
  ]
  let at = 0
  const made = reel(
    scenes.map(([kind, seconds, extra]) => {
      const scene = { ...extra, kind, at: round(at), to: round(at + seconds) }
      at += seconds
      return scene
    }),
    [],
    round(scenes.reduce((sum, [, seconds]) => sum + seconds, 0)),
  )
  const cues: [id: string, at: number][] = [
    ['whoosh', 5.9], ['swish', 12], ['swish', 15.9], ['draw', 22.7], ['pop', 24], ['swish', 26.3], ['whoosh', 35.9], ['glowclick', 39], ['select', 40], ['pop', 41],
    ['whoosh', 43.9], ['glowclick', 46], ['glowclick', 46.5], ['whoosh', 49.9], ['zoomin', 56], ['swish', 58], ['pop', 62], ['data', 66], ['impact', 82], ['shimmer', 82.1],
    ['hit', 86], ['pop', 91.5], ['pop', 92], ['pop', 92.5], ['data', 94], ['whoosh', 104], ['data', 110], ['whoosh', 134], ['whoosh', 141.9], ['confirm', 145.5],
    ['boom', 155.5], ['draw', 158.2], ['logo', 159.6],
  ]
  return {
    ratio: '16:9',
    ...made,
    sounds: cues.map(([id, when]) => ({ id, at: when })),
    effects: true,
    original: 'Promo Prime Cut Pro',
    cuts: [[0, 112, 0], [50, 78, 112], [82, 100, 140], [112, 117.8, 158]],
  }
}

/** Escenas seguidas: cada una desde donde acabó la anterior. */
function chain(list: [kind: string, to: number, extra?: Partial<Scene>][]): Scene[] {
  let at = 0
  return list.map(([kind, to, extra]) => {
    const scene = { ...extra, kind, at, to }
    at = to
    return scene
  })
}

/** «Buenos días»: la marca llega, se pide algo y el código se escribe solo. 11,5 s. */
export function goodMorning(): MotionPlan {
  const scenes = chain([['gl-logo', 1.7], ['gl-swirl', 2], ['gl-greet', 2.7], ['gl-input', 5.65], ['gl-send', 7], ['gl-code', 9.2], ['gl-words', 10.5], ['gl-mark', 11.5]])
  return launch(scenes, [], 11.5, 'Buenos días', [])
}

/** «Preguntas sin fin»: 15,6 s; el tramo central reutiliza las piezas de «Buenos días». */
export function endlessQuestions(): MotionPlan {
  const scenes = chain([
    ['gl-terms', 0.5], ['gl-whatif', 1.3], ['gl-money', 2], ['gl-blue', 3.9], ['gl-sleep', 4.7], ['gl-sell', 5.2], ['gl-questions', 6.45],
    ['gl-input', 7.35, { value: 18 }], ['gl-send', 8.15, { speed: 1.3 }], ['gl-code', 9.65, { speed: 1.3 }], ['gl-words', 10.45, { speed: 1.4 }], ['gl-endmark', 15.58],
  ])
  return launch(scenes, [], 15.58, 'Preguntas sin fin', [])
}

/** «Sin dar vueltas»: de la lluvia de código a la página que pide qué crear. Casi 10 s. */
export function noMorePrompting(photos: string[] = []): MotionPlan {
  const scenes = chain([['fm-rain', 1], ['fm-tired', 2.65], ['fm-nomore', 4.15], ['fm-brand', 5.45], ['fm-typing', 6.7], ['fm-home', 8.05], ['fm-plan', 9.25], ['fm-end', 9.94]])
  return launch(scenes, [], 9.94, 'Sin dar vueltas', photos)
}

/** «Un solo escritorio»: la herramienta para independientes. 18,45 s. */
export function oneDesk(): MotionPlan {
  const scenes = chain([['dk-run', 2.25], ['dk-icon', 4.4], ['dk-boxes', 6.2], ['dk-orbit', 8.35], ['dk-desk', 10.65], ['dk-flow', 14.15], ['dk-built', 15.7], ['dk-orange', 17.2], ['dk-sign', 18.45]])
  return launch(scenes, [], 18.45, 'Un solo escritorio', [])
}

/** «Muestrario»: letras, muro de trabajos, palabras, franjas y portátil. 19,5 s. */
export function showreel(photos: string[] = []): MotionPlan {
  const scenes = chain([['mu-title', 2.7], ['mu-wall', 6.7], ['mu-words', 8.7], ['mu-info', 11.2], ['mu-laptop', 13.7], ['mu-stack', 18], ['mu-sign', 19.48]])
  return launch(scenes, [], 19.48, 'Muestrario', photos)
}

/** «Escuchando juntos»: la música de tus amigos, en 12 s. */
export function listenTogether(): MotionPlan {
  const scenes = chain([
    ['on-tabs', 1.3], ['on-friends', 3.4], ['on-react', 4.5], ['on-send', 5.6], ['on-say', 7.6], ['on-say', 8.35, { text: 'Y *reacciona* a ello', speed: 1.6 }],
    ['on-say', 9.2, { text: 'En tiempo real', speed: 1.4 }], ['on-sign', 12.06],
  ])
  return launch(scenes, [], 12.06, 'Escuchando juntos', [])
}

/** «Postales de Suiza»: columnas, barras, título que se descifra y cortes al ritmo, en 14 s. */
export function swissPostcards(photos: string[] = []): MotionPlan {
  const at = (frames: number) => Math.round((frames / 30) * 1000) / 1000
  const piece = (kind: string, from: number, to: number, lane: number, images: boolean) => {
    const title = graphicTitle(kind)
    const graphic = { ...title.graphic!, ...(images && photos.length ? { images: photos, auto: true } : {}) }
    return layer({ ...title, graphic }, at(from), at(to - from), lane)
  }
  return {
    ratio: '16:9',
    // Termina con un tercio de segundo en negro, como el original.
    seconds: at(418),
    items: [piece('sz-columns', 0, 107, 2, true), piece('sz-strip', 176, 407, 1, true), piece('sz-title', 123, 407, 2, false)],
    sounds: [],
    original: 'Postales de Suiza',
  }
}

/**
 * El anuncio de Prime Cut Pro, sobre la música que se guarde en «Audio original» como
 * «Promo Prime Cut Pro» (120 pulsos por minuto: cada escena empieza en un compás). De la canción
 * se usan sus primeros 78 s y su último compás y medio; sin ella, el anuncio queda mudo.
 */
export function primePromo(): MotionPlan {
  const scenes: [kind: string, seconds: number][] = [
    ['pc-open', 8], ['pc-app', 8], ['pc-cut', 8], ['pc-drag', 8], ['pc-walls', 6], ['pc-fx', 8], ['pc-text', 4], ['pc-burst', 14],
    ['pc-ready', 8], ['pc-export', 6], ['pc-end', 6],
  ]
  let at = 0
  const made = reel(
    scenes.map(([kind, seconds]) => {
      const scene = { kind, at: round(at), to: round(at + seconds) }
      at += seconds
      return scene
    }),
    [],
    round(scenes.reduce((sum, [, seconds]) => sum + seconds, 0)),
  )
  return { ratio: '16:9', ...made, sounds: [], original: 'Promo Prime Cut Pro', cuts: [[0, 78, 0], [108, 114, 78]] }
}

/**
 * El mismo anuncio con la canción entera: más escenas y ráfagas de dos segundos donde la música
 * se acelera (segundos 38, 48, 62, 74, 94 y 110).
 */
export function primePromoFull(): MotionPlan {
  const flash = (...lines: string[]): [string, number, string] => ['pc-flash', 2, lines.join('\n')]
  const scenes: [kind: string, seconds: number, second?: string][] = [
    ['pc-open', 8], ['pc-app', 8], ['pc-cut', 8], ['pc-drag', 8], ['pc-walls', 6], flash('piezas'), ['pc-fx', 8],
    flash('palabras', 'Corta', 'Anima', 'Color', 'Texto', 'Sonido', 'Exporta'), ['pc-burst', 12], flash('colores'), ['pc-text', 4],
    ['pc-animate', 6], flash('fotos'), ['pc-color', 6], ['pc-formats', 6], ['pc-audio', 6], flash('letras', 'Tu texto'), ['pc-ready', 8],
    ['pc-export', 6], flash('interfaz'), ['pc-end', 5.8],
  ]
  let at = 0
  const made = reel(
    scenes.map(([kind, seconds, second]) => {
      const scene = { kind, at: round(at), to: round(at + seconds), ...(second ? { second } : {}) }
      at += seconds
      return scene
    }),
    [],
    round(scenes.reduce((sum, [, seconds]) => sum + seconds, 0)),
  )
  return { ratio: '16:9', ...made, sounds: [], original: 'Promo Prime Cut Pro' }
}
