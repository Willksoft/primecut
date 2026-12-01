/**
 * «Un nombre nuevo»: el anuncio de un asistente que cambia de nombre, recreado en capas a partir de lo
 * que se ve en el video de referencia (16:9, 17,3 s): motas que forman el nombre, la ventana que se
 * acerca y se endereza, filas de texto, iconos en órbita, la petición que se escribe y la respuesta.
 * Los textos son los del original (con sus erratas); marcas y nombres propios son genéricos.
 */
import type { Item } from './connected.ts'
import { graphicTitle, stickerTitle } from './graphics.ts'
import type { Bezier, Keyframe, KeyEase } from './keyframes.ts'
import { key, layer, shape, text } from './layered.ts'
import type { MotionPlan } from './motionplans.ts'
import type { Shape } from './shapes.ts'
import type { Title } from './title.ts'
import { fromPreset } from './animators.ts'

const SECONDS = 17.27
/** Ancho del cuadro en altos: las formas se miden en altos. */
const W = 16 / 9
const FONT = 'web:google-sans:latin:400-500:Google Sans'
const INK = '#1f1f24'
const GRAY = '#9a9ca4'
const BLUE = '#3f6fe0'
const ROSE = '#c2487a'
const VIOLET = '#7d57b8'
const GLIDE: Bezier = [0.16, 1, 0.3, 1]
const EASE: Bezier = [0.65, 0, 0.35, 1]

interface Move {
  at: number
  x?: number
  y?: number
  zoom?: number
  rotate?: number
  opacity?: number
  curve?: Bezier
}

/** Ancho aproximado de un texto, en altos de letra: sirve para alinear por la izquierda. */
const wide = (value: string) =>
  [...value].reduce((sum, c) => sum + (/[ .,:;'|!il]/.test(c) ? 0.27 : /[fjrtI()/-]/.test(c) ? 0.36 : /[mwMW@]/.test(c) ? 0.83 : /[A-Z+]/.test(c) ? 0.66 : 0.54), 0)

export function planPrism(): MotionPlan {
  const made: Item[] = []
  let links = 0

  /** Una capa encima de las anteriores que coincidan con ella en el tiempo. */
  const put = (name: string, title: Title, from: number, to: number, moves: Move[] = [], more: Partial<Item> = {}, ease: KeyEase = 'smooth') => {
    const lane = 1 + Math.max(0, ...made.filter((i) => i.at < to - 0.001 && i.at + i.to > from + 0.001).map((i) => i.lane))
    const keys: Keyframe[] = moves.map(({ at, curve, ...change }) => ({ ...key(Math.max(0, at - from), change), ...(curve ? { curve } : {}) }))
    made.push({ ...layer(name, title, from, to, lane, keys.length ? { keys, keyEase: ease } : {}), ...more })
  }
  const box = (width: number, height: number, x: number, y: number, color: string, more: Partial<Shape> = {}, look: Partial<Title> = {}) => shape({ kind: 'rect', width, height, corner: 0, ...more }, x, y, color, look)
  const dot = (size: number, x: number, y: number, color: string, look: Partial<Title> = {}) => shape({ kind: 'circle', width: size, height: size }, x, y, color, look)
  const words = (value: string, x: number, y: number, size: number, color = INK, more: Partial<Title> = {}) => text(value, x, y, size, color, { font: FONT, ...more })
  /** Texto alineado por su borde izquierdo. */
  const left = (value: string, x: number, y: number, size: number, color = INK, more: Partial<Title> = {}) => {
    const longest = Math.max(...value.split('\n').map(wide))
    return words(value, x + (longest * size) / (2 * W), y, size, color, { align: 'left', ...more })
  }
  const grad = (...colors: string[]): Partial<Title> => ({ gradient: colors })
  const typing = (seconds: number, unit: 'type' | 'type-word' | 'type-line' = 'type'): Partial<Title> => ({ animIn: unit, animTime: seconds })

  /** Una guía invisible que hace de cámara: lo que la siga se mueve con ella. */
  const guide = (name: string, from: number, to: number, moves: Move[], ease: KeyEase = 'smooth') => {
    const link = ++links
    put(`Guía: ${name}`, box(0.01, 0.01, 0.5, 0.5, '#00000000'), from, to, moves, { link }, ease)
    return { follow: { link, x: 0.5, y: 0.5, zoom: 1, rotate: 0 } }
  }

  /** El fondo claro con sus nubes rosas y azules, que se mueven despacio. */
  const clouds = (name: string, from: number, to: number, moves: Move[] = []) => {
    put(`${name}: blanco`, box(W + 0.04, 1.04, 0.5, 0.5, '#f5f6fb'), from, to, moves)
    const spots: [string, number, number, number][] = [['#dcd6f0', 0.26, 0.4, 0.75], ['#f2dfe4', 0.72, 0.2, 0.55], ['#dfe6fa', 0.8, 0.75, 0.7]]
    spots.forEach(([color, x, y, size], i) => {
      const drift: Move[] = [{ at: from, x: i % 2 ? 0.03 : -0.03 }, { at: to, x: i % 2 ? -0.04 : 0.04, y: i % 2 ? 0.04 : -0.03 }]
      put(`${name}: nube ${i + 1}`, dot(size, x, y, color, { fx: { blur: 0.13 } }), from, to, moves.length ? moves : drift)
    })
  }

  // ---------- 1. Sobre negro: «Today, Nova is becoming» y las motas ----------
  put('Fondo negro', box(W + 0.04, 1.04, 0.5, 0.5, '#050506'), 0, 1.5, [{ at: 0 }, { at: 1.12 }, { at: 1.4, opacity: 0 }])
  const gone: Move[] = [{ at: 0, y: 0 }, { at: 0.75 }, { at: 1.1, opacity: 0, zoom: 0.96 }]
  put('Intro: Today', words('Today,', 0.337, 0.495, 0.072, '#ffffff'), 0, 1.15, gone)
  put('Intro: nombre', words('Nova', 0.447, 0.495, 0.072, BLUE, grad(BLUE, '#8a5ad0')), 0, 1.15, gone)
  put('Intro: is becoming', words('is becoming', 0.612, 0.495, 0.072, '#ffffff', typing(0.25)), 0.22, 1.15, [{ at: 0.22 }, { at: 0.75 }, { at: 1.1, opacity: 0 }])

  // El fondo claro llega por debajo de las motas.
  clouds('Cielo', 1.12, 4.0)

  const swarm = graphicTitle('tx-swarm')
  const mots: Title = { ...swarm, text: 'Prism', x: 0.5, y: 0.5, graphic: { ...swarm.graphic!, style: 'formar', font: FONT, speed: 1.1, colors: [ROSE, BLUE, '#111312'] } }
  put('Motas que forman el nombre', mots, 0.62, 3.5, [{ at: 0.62, zoom: 1.25 }, { at: 2.4, zoom: 1.04 }, { at: 3.5, zoom: 0.92 }])
  const star = (name: string, color: string, from: number, to: number, moves: Move[]) =>
    put(name, shape({ kind: 'p-star-4-30-0', width: 0.095, height: 0.095 }, 0.562, 0.392, color), from, to, moves)
  const flight: Move[] = [{ at: 1.2, x: 0.22, y: -0.12, zoom: 1.5, rotate: -90, curve: GLIDE }, { at: 2.3, x: 0, y: 0, zoom: 1, rotate: 0 }]
  star('Destello rojo', ROSE, 1.2, 3.5, [...flight, { at: 2.7 }, { at: 3.0, opacity: 0 }, { at: 3.3, opacity: 0 }, { at: 3.45 }])
  star('Destello azul', BLUE, 2.5, 3.5, [{ at: 2.5, opacity: 0 }, { at: 2.85 }, { at: 3.2 }, { at: 3.5, opacity: 0 }])
  put('Nombre en oscuro', words('Prism', 0.5, 0.5, 0.23, '#4b4a55', { bold: true }), 3.5, 3.95, [{ at: 3.5, zoom: 0.92 }, { at: 3.7, zoom: 0.8 }, { at: 3.95, zoom: 0.62, opacity: 0 }])
  star('Destello oscuro', '#4b4a55', 3.5, 3.85, [{ at: 3.5, zoom: 0.92 }, { at: 3.85, zoom: 0.6, opacity: 0 }])

  // ---------- 2. La ventana: entra desde abajo, se inclina, saluda y se endereza ----------
  clouds('Sala', 3.75, 7.45)
  const camera = guide('cámara de la ventana', 3.7, 7.45, [
    { at: 3.7, zoom: 3.9, x: 1.1, y: 1.75, curve: GLIDE },
    { at: 4.0, zoom: 3.9, x: 1.1, y: 1.37 },
    { at: 4.25, zoom: 2.5, x: 0.445, y: 0.93, rotate: 8.5 },
    { at: 4.5, zoom: 2.2, x: 0.27, y: 0.686, rotate: 12 },
    { at: 5.5, zoom: 1.95, x: 0.048, y: 0.307, rotate: 10, curve: EASE },
    { at: 6.0, zoom: 1.85, x: 0.004, y: 0.138, rotate: 7 },
    { at: 6.25, zoom: 1.45, x: -0.007, y: 0.034, rotate: 4 },
    { at: 6.75, zoom: 1, x: 0, y: 0, rotate: 0 },
    { at: 7.45, zoom: 0.9, rotate: -2.5 },
  ])
  const inWindow = (name: string, title: Title, from = 3.7, to = 7.45, moves: Move[] = []) => put(name, title, from, to, moves, camera)
  inWindow('Ventana', box(0.71 * W, 0.785, 0.5, 0.5, '#ffffff', { corner: 0.05 }, { fx: { shadow: { color: '#6a5acd33', size: 0.03, x: 0, y: 0.012 } } }))
  inWindow('Ventana: lateral', box(0.036 * W, 0.755, 0.16, 0.505, '#eef0f8', { corner: 0.2 }))
  inWindow('Ventana: menú', words('≡', 0.16, 0.145, 0.034, '#555861'))
  inWindow('Ventana: más', dot(0.042, 0.158, 0.222, '#dfe2ec'))
  inWindow('Ventana: signo más', words('+', 0.158, 0.22, 0.034, '#3c3f47'))
  inWindow('Ventana: nombre', left('Prism ▾', 0.185, 0.145, 0.024, '#3c3f47'))
  inWindow('Ventana: cara', shape({ kind: 'circle', width: 0.032, height: 0.032, photo: 'cara:c01' }, 0.835, 0.142, '#ffffff'))
  inWindow('Saludo', left('Hello, Alex.', 0.31, 0.232, 0.044, BLUE, { ...grad(BLUE, VIOLET, ROSE), ...typing(0.3) }), 4.3)
  inWindow('Pregunta', left('How can I help you today?', 0.31, 0.295, 0.044, '#b9bbc2', typing(0.7)), 4.85)
  const cards: [string, string, string][] = [
    ['Help me find\nvideos to care for\na plant', '▶', '#e0242b'],
    ['Brainstorm\npresentation ideas\nabout a topic', '✎', '#44474f'],
    ['What are some tips\nto improve public\nspeaking skills for\nbeginners?', '☼', '#44474f'],
    ['Come up with a\nproduct name for a\nnew app', '≣', '#44474f'],
  ]
  cards.forEach(([label, sign, color], i) => {
    const x = 0.362 + i * 0.1035
    const at = 4.6 + i * 0.25
    const rise: Move[] = [{ at, y: 0.16, opacity: 0, curve: GLIDE }, { at: at + 0.45, y: 0, opacity: 1 }]
    inWindow(`Tarjeta ${i + 1}`, box(0.096 * W, 0.18, x, 0.47, '#f0f2f7', { corner: 0.12 }), at, 7.45, rise)
    inWindow(`Tarjeta ${i + 1}: texto`, left(label, x - 0.041, 0.43, 0.0165, '#2b2d33', { leading: 1.25 }), at, 7.45, rise)
    inWindow(`Tarjeta ${i + 1}: punto`, dot(0.034, x + 0.025, 0.53, '#ffffff'), at, 7.45, rise)
    inWindow(`Tarjeta ${i + 1}: signo`, words(sign, x + 0.025, 0.53, 0.018, color), at, 7.45, rise)
  })
  inWindow('Caja de escribir', box(0.4 * W, 0.055, 0.515, 0.82, '#eef0f6', { corner: 1 }), 6.2)
  inWindow('Caja de escribir: texto', left('Enter a prompt here', 0.33, 0.82, 0.017, GRAY), 6.2)
  inWindow('Caja de escribir: iconos', words('▣   ♪', 0.69, 0.82, 0.018, '#55585f'), 6.2)
  put('Aviso 1', left('Sequences shortened and simulated.', 0.025, 0.93, 0.02, GRAY), 4.5, 7.45)

  // ---------- 3. «It's everything» en filas que corren ----------
  clouds('Filas', 7.45, 8.25)
  const line = 'It’s everything'
  /** Una copia de la frase que corre de `from` a `from + move`, alejándose un poco. */
  const phrase = (name: string, x: number, y: number, move: number, look: Partial<Title>, color = BLUE) =>
    // El texto no puede escribirse fuera del cuadro: su sitio va como desplazamiento.
    put(name, words(line, 0.5, y, 0.176, color, look), 7.45, 8.25, [{ at: 7.45, x: x - 0.5, zoom: 1.07 }, { at: 8.25, x: x - 0.5 + move, zoom: 0.93 }])
  const colored = grad(BLUE, ROSE, BLUE, VIOLET)
  ;[-0.56, 0.25, 1.06].forEach((x, i) => phrase(`Fila de arriba ${i + 1}`, x, 0.14, -0.16, colored))
  ;[-0.48, 0.33, 1.14].forEach((x, i) => phrase(`Fila de abajo ${i + 1}`, x, 0.86, 0.14, colored))
  ;[-0.22, 1.42].forEach((x, i) => phrase(`Fila del medio ${i + 1}`, x, 0.5, -0.12, grad(VIOLET, ROSE), VIOLET))
  put('Fila del medio: negro', words(line, 0.5, 0.5, 0.176, '#17171c'), 7.45, 8.25, [{ at: 7.45, x: 0.115, zoom: 1.05 }, { at: 7.75, x: 0.045, zoom: 1 }, { at: 8.25, x: -0.02, zoom: 0.93 }])

  // ---------- 4. «you know and love» con los iconos dando vueltas ----------
  clouds('Órbita', 8.25, 10.0)
  put('Lo que ya conoces', words('you know and love', 0.5, 0.5, 0.072, '#33343a', typing(0.4, 'type-word')), 8.25, 10.0, [{ at: 8.25 }, { at: 9.5 }, { at: 9.95, zoom: 1.5 }])
  put('Corazón', words('♥', 0.583, 0.43, 0.032, '#e0485f'), 8.7, 10.0, [{ at: 8.7, zoom: 0, curve: GLIDE }, { at: 8.9, zoom: 1.2 }, { at: 9.5 }, { at: 9.95, x: 0.03, y: -0.03, zoom: 1.5 }])
  /** Un icono sobre su órbita: entra desde fuera, gira y sale por arriba. */
  const orbit = (name: string, degrees: number, parts: { title: Title; size: number }[]) => {
    const path: Move[] = []
    for (let t = 8.25; t <= 9.9501; t += 0.17) {
      const angle = ((degrees + (t - 8.5) * 150) * Math.PI) / 180
      const out = t < 8.5 ? 1 + (8.5 - t) * 2.6 : 1
      const up = t > 9.55 ? ((t - 9.55) / 0.4) ** 2 : 0
      path.push({ at: t, x: (Math.cos(angle) * 0.48 * out) / W, y: Math.sin(angle) * 0.3 * out - up * 0.85, zoom: 0.88 + 0.22 * Math.max(0, Math.sin(angle)) })
    }
    parts.forEach((p, i) => put(i ? `${name} ${i + 1}` : name, p.title, 8.25, 10.0, path))
  }
  const sign = (icon: string, color: string, size = 0.55): Title => {
    const base = stickerTitle('icon', icon, 'plano', 'none', color)
    return { ...base, x: 0.5, y: 0.5, graphic: { ...base.graphic!, size } }
  }
  const tile = (color: string, width: number, height: number, corner: number): Title => box(width, height, 0.5, 0.5, color, { corner })
  orbit('Icono: correo', -75, [{ title: tile('#e0342b', 0.13, 0.095, 0.2), size: 1 }, { title: sign('mail', '#ffffff', 0.42), size: 1 }])
  orbit('Icono: vuelo', -31, [{ title: dot(0.11, 0.5, 0.5, '#3d8fd8'), size: 1 }, { title: sign('plane', '#ffffff', 0.38), size: 1 }])
  orbit('Icono: videos', 46, [{ title: tile('#e8101c', 0.13, 0.095, 0.5), size: 1 }, { title: words('▶', 0.5, 0.5, 0.045, '#ffffff'), size: 1 }])
  orbit('Icono: disco', 98, [
    { title: shape({ kind: 'triangle', width: 0.125, height: 0.11 }, 0.5, 0.5, '#1a9c4b'), size: 1 },
    { title: box(0.125, 0.032, 0.5, 0.537, '#2b6fe0', { corner: 0.3 }), size: 1 },
    { title: shape({ kind: 'triangle', width: 0.05, height: 0.045 }, 0.5, 0.508, '#f7f7fb'), size: 1 },
  ])
  orbit('Icono: hoja de cálculo', 154, [{ title: tile('#17a05d', 0.08, 0.1, 0.15), size: 1 }, { title: sign('table', '#ffffff', 0.34), size: 1 }])
  orbit('Icono: documento', 219, [{ title: tile('#2b6fe0', 0.08, 0.1, 0.15), size: 1 }, { title: words('≡', 0.5, 0.5, 0.07, '#ffffff'), size: 1 }])
  orbit('Icono: mapa', 258, [
    { title: dot(0.072, 0.5, 0.488, '#e8442f'), size: 1 },
    { title: shape({ kind: 'triangle', width: 0.058, height: 0.05, turn: 180 }, 0.5, 0.528, '#e8442f'), size: 1 },
    { title: dot(0.026, 0.5, 0.488, '#ffffff'), size: 1 },
  ])

  // ---------- 5. La petición que se escribe ----------
  put('Blanco', box(W + 0.04, 1.04, 0.5, 0.5, '#ffffff'), 10.0, 11.2)
  const slide = guide('píldora que se corre', 10.0, 11.2, [{ at: 10.0, x: 0.32, curve: GLIDE }, { at: 10.75, x: 0 }, { at: 11.2, x: -0.006 }])
  put('Píldora', box(0.9 * W, 0.17, 0.57, 0.51, '#e9ecf3', { corner: 1 }), 10.0, 11.2, [], slide)
  put('Petición', left('Summarize my recent emails from Maple Elementary School|', 0.15, 0.51, 0.052, '#33353b', typing(1.05)), 10.0, 11.2, [], slide)
  put('Raya fina', box(0.74 * W, 0.002, 0.4, 0.89, '#d5d8e0'), 10.0, 11.2, [{ at: 10.0, x: -0.3, curve: GLIDE }, { at: 10.8, x: 0 }])
  const notice = 'Sequences shortened and simulated. With Workspace extension enabled. Check the responses for accuracy. Availability varies by country.'
  put('Aviso 2', left(notice, 0.025, 0.93, 0.019, GRAY), 10.25, 13.5)

  // ---------- 6. La respuesta, y la cámara que baja a los correos ----------
  clouds('Respuesta', 11.2, 13.5)
  const reply = guide('cámara de la respuesta', 11.2, 13.5, [
    { at: 11.2, zoom: 1.75, x: 0.28, y: 0.24, rotate: -3, curve: GLIDE },
    { at: 11.5, zoom: 1.4, x: 0.15, y: 0.17, rotate: -6 },
    { at: 12.0, zoom: 1.2, x: 0.05, y: 0.05, rotate: -5 },
    { at: 12.5, zoom: 1.1, x: 0.03, y: 0, rotate: -5 },
    { at: 13.0, zoom: 1, x: 0, y: -0.02, rotate: -4 },
    { at: 13.5, zoom: 0.94, y: -0.04, rotate: -6 },
  ])
  const inReply = (name: string, title: Title, from = 11.2, moves: Move[] = []) => put(name, title, from, 13.5, moves, reply)
  inReply('Hoja', box(0.92 * W, 1.5, 0.56, 0.82, '#ffffff', { corner: 0.03 }, { fx: { shadow: { color: '#6a5acd33', size: 0.03, x: 0, y: 0.01 } } }))
  inReply('Hoja: lateral', box(0.05 * W, 1.4, 0.125, 0.85, '#eef0f8', { corner: 0.15 }))
  inReply('Hoja: más', dot(0.045, 0.122, 0.3, '#dfe2ec'))
  inReply('Hoja: signo más', words('+', 0.122, 0.298, 0.036, '#3c3f47'))
  inReply('Hoja: nombre', left('Prism ▾', 0.162, 0.18, 0.028, '#3c3f47'))
  inReply('Quien pregunta', shape({ kind: 'circle', width: 0.05, height: 0.05, photo: 'cara:c01' }, 0.21, 0.285, '#ffffff'))
  inReply('Pregunta hecha', left('Summarize my recent emails from Maple Elementary School', 0.235, 0.285, 0.027, '#2b2d33'))
  inReply('Borradores', left('Drafts ▾    ♪', 0.72, 0.335, 0.025, '#3c3f47'), 11.9)
  inReply('Chispa', shape({ kind: 'p-star-4-30-0', width: 0.032, height: 0.032 }, 0.215, 0.405, VIOLET), 11.3)
  inReply('Extensión: fondo', box(0.205, 0.05, 0.295, 0.405, '#eef0f6', { corner: 1 }), 11.3)
  inReply('Extensión', left('Workspace  ▾', 0.25, 0.405, 0.027, '#2b2d33'), 11.3)
  inReply('Respuesta 1', left('You have two recent emails from Maple Elementary.', 0.222, 0.49, 0.028, '#1f2127', typing(0.35)), 11.75)
  inReply(
    'Respuesta 2',
    left('The first email is the Maple Elementary School Newsletter for October 2023. It inludes information\nabout upcoming events, such as Crazy Hat Day on October 8th and the Fall Festival on October 23rd.\nIt also mentions a new after-school program and the upcoming book fair.', 0.222, 0.58, 0.028, '#1f2127', { leading: 1.3, ...typing(0.75) }),
    11.95,
  )
  inReply(
    'Respuesta 3',
    left('The second email is a call fo parent volunteers. It asks partents to sign up by October 15th if they are\ninterested in volunteering in the classroom on Fridays.', 0.222, 0.705, 0.028, '#1f2127', { leading: 1.3, ...typing(0.45) }),
    12.35,
  )
  const up: Move[] = [{ at: 12.5, y: 0.05, opacity: 0, curve: GLIDE }, { at: 12.8, y: 0, opacity: 1 }]
  inReply('Correos', left('✉ Mail', 0.222, 0.8, 0.03, '#d23b30', { bold: true }), 12.5, up)
  inReply('Correo 1', left('◉   Calling for Parent Volunteers', 0.222, 0.862, 0.025, '#2b2d33'), 12.6, up.map((m) => ({ ...m, at: m.at + 0.1 })))
  inReply('Correo 1: de', left('Maple Elementary', 0.56, 0.862, 0.025, '#2b2d33'), 12.6, up.map((m) => ({ ...m, at: m.at + 0.1 })))
  inReply('Correo 2', left('◉   Maple Elementary Newsletter', 0.222, 0.925, 0.025, '#2b2d33'), 12.7, up.map((m) => ({ ...m, at: m.at + 0.2 })))
  inReply('Correo 2: de', left('Maple Elementary', 0.56, 0.925, 0.025, '#2b2d33'), 12.7, up.map((m) => ({ ...m, at: m.at + 0.2 })))

  // ---------- 7. «And mooooore» y el cierre ----------
  clouds('Final', 13.5, SECONDS)
  const shrink: Move[] = [{ at: 13.5, zoom: 2, curve: GLIDE }, { at: 13.85, zoom: 1 }]
  put('Y', words('And', 0.448, 0.5, 0.078, '#17171c'), 13.5, 14.25, shrink.map((m, i) => ({ ...m, x: i ? 0 : -0.05 })))
  put('Más', words('more', 0.552, 0.5, 0.078, VIOLET, grad(BLUE, VIOLET, ROSE)), 13.5, 14.25, shrink.map((m, i) => ({ ...m, x: i ? 0 : 0.04 })))
  const stretch: [string, number, number, number, number][] = [
    ['And moore', 14.25, 14.45, 0.5, 0.49],
    ['And mooooooore', 14.45, 14.7, 0.49, 0.44],
    ['And mooooooooooooore', 14.7, 14.95, 0.33, 0.23],
    ['ooooooooooooooooore', 14.95, 15.25, 0.18, -0.2],
  ]
  stretch.forEach(([value, from, to, a, b], i) =>
    put(`Se estira ${i + 1}`, words(value, a, 0.5, 0.075, '#17171c', i % 2 ? grad(ROSE, '#17171c', BLUE) : grad('#17171c', BLUE, '#17171c')), from, to, [{ at: from }, { at: to, x: b - a }]),
  )

  const arrive = guide('frase que llega', 15.15, SECONDS, [{ at: 15.15, x: 0.24, curve: GLIDE }, { at: 16.2, x: 0 }])
  const last: [string, number, number][] = [['Starting', 0.26, 15.15], ['with', 0.388, 15.3], ['the', 0.469, 15.55], ['new', 0.547, 15.8], ['Prism', 0.654, 16.0], ['app', 0.755, 16.25]]
  last.forEach(([word, x, at]) => put(`Cierre: ${word}`, words(word, x, 0.5, 0.073, '#1c1d22'), at, 16.7, [{ at, opacity: 0, y: 0.015 }, { at: at + 0.15, opacity: 1, y: 0 }], arrive))
  put('Cierre: new en color', words('new', 0.547, 0.5, 0.073, BLUE, grad(BLUE, VIOLET)), 16.2, 16.7, [{ at: 16.2, opacity: 0 }, { at: 16.35 }], arrive)
  const wave = fromPreset('an-wave-jump', 0, SECONDS - 16.7)!
  put(
    'Cierre: la frase que hace la ola',
    words('Starting with the new Prism app', 0.5, 0.5, 0.073, '#1c1d22', { animators: [{ ...wave.animator, y: -0.35 }], propKeys: wave.offset ? { 'anim.0.offset': wave.offset } : undefined }),
    16.7,
    SECONDS,
  )

  return { ratio: '16:9', seconds: SECONDS, items: made, sounds: [], original: 'Un nombre nuevo' }
}
