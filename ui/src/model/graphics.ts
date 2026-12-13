/**
 * Gráficos animados: fondos de degradado y elementos (caja que se escribe, botón,
 * cursor, listas, contadores…). Son capas como los textos: se dibujan en media/graphics.ts
 * y ese mismo dibujo es el que se exporta.
 */
import { LOGO_INTRO_KINDS } from './kit-logointros.ts'
import { CAPTION_LOOKS, captionKind } from './captionlooks.ts'
import { CLASSIC, ELEMENTS } from './elements.ts'
import { BACKGROUND_NAMES, KIT, kitKind, type KitGroup } from './kit.ts'
import { BACKGROUND2_NAMES } from './background-names.ts'
import { PIECES, type Preset } from './presets.ts'
import { EJEMPLO_PIEZA, PIEZA_PROPIA } from './ownpiece.ts'
import { CAPA_HTML, EJEMPLO_HTML, htmlSeMueve } from './htmllayer.ts'
import type { AjustesGuardados } from './ownpiece-types.ts'
import type { Title } from './title.ts'

export interface Graphic {
  kind: string
  /** Pieza propia: el guion que la dibuja (ver ownpiece.ts). */
  code?: string
  /** Pieza propia: los valores que la persona cambió en los controles del inspector. */
  ajustes?: AjustesGuardados
  /** Pieza propia: los modelos 3D que dibuja con «modelo(…)» (ver models.ts). */
  models?: string[]
  /** Solo en la biblioteca: esos modelos, para que viajen con la pieza (en un proyecto van aparte). */
  modelData?: Record<string, string>
  /** 1 = como viene. */
  size?: number
  speed?: number
  /** En un fondo: base y tres manchas. En un elemento: acento, panel y tinta. */
  colors?: string[]
  /** Fotos de la biblioteca que usa (identificadores). */
  images?: string[]
  /** Tu logo en lugar de la marca de la pieza (una foto o un SVG de la biblioteca). */
  logo?: string
  /** El logo pintado de este color; sin él, como es. */
  logoColor?: string
  /** Se pusieron solas desde la biblioteca: en cuanto se elija una, se sustituyen. */
  auto?: boolean
  /** La letra de las piezas de motion (ver looks.ts). */
  font?: string
  /** Fondo propio desenfocado detrás (ver backdrop.ts). */
  back?: string
  /** La aplicación de una notificación (ver apps.ts). */
  app?: string
  /** Sin su fondo: ni tarjetas grandes ni el mar de los mapas. */
  bare?: boolean
  /** El tamaño se eligió a propósito (ver `framesItself`). */
  sized?: boolean
  /** Cómo entra y cómo sale (ver poses.ts) y cuántos segundos tarda. */
  enter?: string
  leave?: string
  enterTime?: number
  leaveTime?: number
  /** Encuadre de cada foto, por posición como `images`: [acercamiento, horizontal -1 a 1, vertical -1 a 1]. */
  fit?: [number, number, number][]
  /** Cómo aparece cada pieza (ver APPEARS), cada cuántos segundos pasa lo siguiente y qué hace quieta. */
  appear?: string
  interval?: number
  loop?: string
  /** Redondez de esquinas y separación entre piezas: 1 = como viene. */
  round?: number
  gap?: number
  /** Cristal: desenfoque de lo que tiene debajo (0 a 40) y cuánto se tiñe (0 a 100). */
  frost?: number
  tint?: number
  /** Partes de la pieza (media/pieceparts.ts): las únicas que salen, las ocultas, su color y textos cambiados. */
  only?: number[]
  hide?: number[]
  tones?: Record<string, string>
  words?: Record<string, string>
  /** Segundos (desde que empieza la capa) en que se dice cada palabra: así sigue a la voz. */
  cues?: number[]
  /** Desenfoque de movimiento; solo `false` lo quita. */
  blur?: boolean
  /** Lo larga que sale la estela (1 = normal, 0 a 6); sin poner, la que trae la pieza. */
  shutter?: number
  /** Solo mientras se reproduce: dibujar el desenfoque con menos instantes. No se guarda. */
  draft?: boolean
  /** Icono de la biblioteca (si el gráfico es un icono). En un botón, 'none' lo quita. */
  icon?: string
  /** A qué lado del texto va el icono de un botón (sin él, donde viene). */
  iconSide?: 'izquierda' | 'derecha'
  /** Estilo y movimiento de un icono o emoji. */
  style?: string
  move?: string
  /** Segundo texto: cargo, elementos de la lista o valores de la gráfica. */
  second?: string
  value?: number
}

export const PALETTES: { id: string; name: string; colors: string[] }[] = [
  { id: 'cian', name: 'Cian sobre negro', colors: ['#000000', '#1d4f74', '#0d3a55', '#07303a'] },
  { id: 'menta', name: 'Menta', colors: ['#aef7c8', '#eef7ee', '#c3fbb4', '#4fd484'] },
  { id: 'pizarra', name: 'Pizarra', colors: ['#85848f', '#f4f4f8', '#9fadff', '#5c5c60'] },
  { id: 'lima', name: 'Lima', colors: ['#fdfdfb', '#f4ff2e', '#c9f000', '#e9ff7a'] },
  { id: 'limanoche', name: 'Lima noche', colors: ['#0b0f07', '#b9e000', '#6f8f00', '#151a0c'] },
  { id: 'noche', name: 'Noche', colors: ['#070b1f', '#3b4bff', '#7b2cff', '#0aa3ff'] },
  { id: 'atardecer', name: 'Atardecer', colors: ['#3a1052', '#ff7a45', '#ff3d81', '#ffc247'] },
  { id: 'oceano', name: 'Océano', colors: ['#02283f', '#00c2d1', '#0a6cff', '#6df7c1'] },
  { id: 'uva', name: 'Uva', colors: ['#1c0736', '#a24bff', '#ff4fd8', '#4b2cff'] },
  { id: 'fuego', name: 'Fuego', colors: ['#2a0500', '#ff3b00', '#ffb000', '#d1002f'] },
  { id: 'pastel', name: 'Pastel', colors: ['#fdf1f7', '#ffc7de', '#c7e6ff', '#e0d1ff'] },
  { id: 'crema', name: 'Crema', colors: ['#f6efe3', '#ffd9a8', '#f2b8a2', '#fff7ea'] },
  { id: 'tinta', name: 'Tinta', colors: ['#08080a', '#2b2b33', '#4a4a55', '#15151a'] },
  { id: 'bosque', name: 'Bosque claro', colors: ['#4b8a70', '#5fb6b4', '#35603c', '#cfe3da'] },
  { id: 'papel', name: 'Papel', colors: ['#f3f0ef', '#5aa99a', '#3a6b47', '#8fd0d2'] },
]

/** Con «Como vienen», la paleta con la que cada fondo se ve mejor (los demás, menta). */
const OWN_PALETTE: Record<string, string> = {
  'bg-stripes': 'atardecer', 'bg-waves': 'oceano', 'bg-starfield': 'noche', 'bg-bokeh': 'atardecer', 'bg-hexagons': 'cian',
  'bg-synthwave': 'uva', 'bg-triangles': 'noche', 'bg-tunnel': 'cian', 'bg-sunrays': 'fuego', 'bg-constellation': 'noche',
  'bg-squares': 'uva', 'bg-rain': 'oceano', 'bg-snow': 'noche', 'bg-confetti': 'noche', 'bg-blobs': 'atardecer',
  'bg-checker': 'noche', 'bg-rings': 'uva', 'bg-soundwave': 'noche',
  'bg-liquid': 'lima', 'bg-liquidnight': 'limanoche', 'bg-matrix': 'limanoche',
  'bg-nube': 'bosque', 'bg-nubeclara': 'papel', 'bg-papel': 'papel',
}

/** Los grupos nuevos que salen de repartir «Nuevos» por uso. */
export type UseGroup = 'Promo' | 'Agentes' | 'Aplicaciones' | 'Escaparate'

export interface Kind {
  kind: string
  name: string
  group: 'Fondos' | 'Elementos' | 'Escenas' | 'Iconos' | 'Emojis' | 'Piezas' | 'Subtítulos' | KitGroup
  /** El grupo por uso con el que se ofrece (salió de repartir «Nuevos»); su grupo interno no cambia. */
  useGroup?: UseGroup | 'Redes' | 'Mensajes' | 'Motion' | 'Rótulos' | 'Elementos'
  /** Era del grupo «Nuevos»: la marca y el filtro que sigue saliendo primero. */
  nuevo?: boolean
  /** Dentro de Elementos. */
  category?: string
  /** Cuánto se amplía en la miniatura. */
  zoom?: number
  /** Segundos que tarda en quedarse quieto; sin él, no para de moverse. */
  settles?: (graphic: Graphic, text: string) => number
  text?: string
  start?: Partial<Graphic>
  x?: number
  y?: number
}

const lines = (value: string | undefined) => (value ?? '').split('\n').filter((l) => l.trim()).length

const BASE: Kind[] = [
  { kind: PIEZA_PROPIA, name: 'Pieza propia con código', group: 'Nuevos', text: 'Hecho a medida', start: { second: 'Segundo texto' } },
  { kind: CAPA_HTML, name: 'HTML animado', group: 'Nuevos', text: '' },
  // Los del último video, delante.
  { kind: 'bg-nube', name: 'Nube de color', group: 'Fondos' },
  { kind: 'bg-nubeclara', name: 'Nube sobre claro', group: 'Fondos' },
  { kind: 'bg-papel', name: 'Papel liso', group: 'Fondos' },
  ...BACKGROUND2_NAMES.map(([kind, name]): Kind => ({ kind, name, group: 'Fondos' })),
  { kind: 'mesh', name: 'Manchas', group: 'Fondos' },
  { kind: 'sub-karaoke', name: 'Palabra resaltada', group: 'Subtítulos', text: 'Cada palabra a su tiempo' },
  { kind: 'sub-one', name: 'Una palabra cada vez', group: 'Subtítulos', text: 'Cada palabra a su tiempo' },
  { kind: 'sub-build', name: 'Van apareciendo', group: 'Subtítulos', text: 'Cada palabra a su tiempo' },
  ...CAPTION_LOOKS.map(({ id, name }): Kind => ({ kind: captionKind(id), name, group: 'Subtítulos', text: 'Cada palabra a su tiempo' })),
  { kind: 'linear', name: 'Degradado que gira', group: 'Fondos' },
  { kind: 'radial', name: 'Halo', group: 'Fondos' },
  { kind: 'aurora', name: 'Aurora', group: 'Fondos' },
  { kind: 'dots', name: 'Puntos de luz', group: 'Fondos' },
  { kind: 'grid', name: 'Cuadrícula', group: 'Fondos' },
  { kind: 'bubbles', name: 'Burbujas', group: 'Fondos' },
  { kind: 'haze', name: 'Luces sobre negro', group: 'Fondos' },
  { kind: 'contours', name: 'Curvas de nivel', group: 'Fondos' },
  ...BACKGROUND_NAMES.map(([kind, name]): Kind => ({ kind, name, group: 'Fondos' })),

  { kind: 'icon', name: 'Icono', group: 'Iconos', settles: (g) => (g.move === 'draw' || g.move === 'pop' || !g.move ? 1.2 : Infinity) },
  { kind: 'emoji', name: 'Emoji', group: 'Emojis', settles: (g) => (g.move === 'draw' || g.move === 'pop' || !g.move ? 0.6 : Infinity) },

  {
    kind: 'picker', name: 'Tarjetas con selección', group: 'Escenas', text: 'Work assistant', settles: () => 1.6,
    start: { second: 'Retail & E-commerce\nFinance & Banking\nHospitality & Travel\nReal Estate\nAutomotive\nHealthcare & Med\nEducation & Train\nProfessional Services' },
  },
  {
    kind: 'form', name: 'Formulario que se rellena', group: 'Escenas', text: 'Agent Name|Website (Optional)|Main Goal|Back|Create Agent', settles: () => 2.2,
    start: { second: 'Jarvis\nhttp://mywebsite.ai\nYou are a work assistant helping me manage day to day' },
  },
  { kind: 'chatcard', name: 'Tarjeta que saluda', group: 'Escenas', text: 'Jarvis', start: { second: 'Work assistant\nHey! What can I help you with today?' } },
  { kind: 'orb', name: 'Orbe con marca', group: 'Escenas', text: '||Tu Marca Agents' },
  { kind: 'band', name: 'Franja de luz con palabras', group: 'Escenas', text: 'API\nVoIP\nSDKs', settles: () => 2.1 },
  { kind: 'clock', name: 'Reloj girando', group: 'Escenas', text: '', settles: () => 1.7 },
  { kind: 'chat', name: 'Pregunta y respuesta', group: 'Escenas', text: 'Can you check my schedule for today?', start: { second: 'Your first meeting is at 4pm.\nDo you want to view your notes?' } },
  { kind: 'shine', name: 'Frase luminosa', group: 'Escenas', text: 'Lowest latency', settles: () => 2.2 },
  {
    kind: 'calendar', name: 'Calendario con respuesta', group: 'Escenas', text: 'Sure, so your all-hands meeting is coming up at 4pm, did you want to sync with your team first?',
    start: { second: 'Mon October 20|Tue October 21|Wed October 22|Thu October 23|Fri October 24\nAll-hands meeting|4:00-5:00pm\nApp deployment|5:00-6:00pm\n1 on 1 Tony|6:00-7:00pm' },
  },
  { kind: 'wire', name: 'Mundo que se vuelve tarjeta', group: 'Escenas', text: 'Jarvis - Agent', start: { second: 'English\nTalk to interrupt\nSend a message' } },
  {
    kind: 'timeline', name: 'Lista de avisos', group: 'Escenas', text: 'Schedule a meeting',
    start: { second: 'Find your teams availability and schedule a meeting\nOct 20, 4:31 PM|*Scheduled\nOct 20, 5:45 PM|*Email sent\nOct 22, 6:20 PM|*Complete\nOct 20, 5:45 PM|Weekly performance report\nOct 22, 2:40 PM|Update dashboard' },
  },
  { kind: 'pair', name: 'Dos piezas que se conectan', group: 'Escenas', text: 'CRM', start: { second: 'Agent' }, settles: () => 2.1 },
  { kind: 'code', name: 'Cinta de código', group: 'Escenas', text: '', settles: () => 1.3 },
  { kind: 'brand', name: 'Cierre de marca', group: 'Escenas', text: 'Tu Marca Agents', start: { second: 'AI Agents for Developers' }, settles: () => 3.4 },

  { kind: 'type', name: 'Caja que se escribe', group: 'Elementos', text: 'Haz un anuncio corto para mi producto', y: 0.55 },
  { kind: 'button', name: 'Botón con brillo', group: 'Elementos', text: 'Generar', y: 0.7 },
  { kind: 'cursor', name: 'Cursor que hace clic', group: 'Elementos', x: 0.62, y: 0.62, settles: () => 1.9 },
  {
    kind: 'list',
    name: 'Tarjeta con lista',
    group: 'Elementos',
    text: 'Estilo visual',
    start: { second: 'Retro\nCyberpunk\nMinimalista\nAnime' },
    settles: (g) => 0.8 + lines(g.second) * 0.35,
  },
  { kind: 'lower', name: 'Nombre y cargo', group: 'Elementos', text: 'Valeria Ríos', start: { second: 'Editor de video' }, x: 0.3, y: 0.82, settles: () => 1.3 },
  { kind: 'counter', name: 'Contador', group: 'Elementos', text: 'seguidores', start: { value: 12500, second: '+' }, settles: () => 2.2 },
  { kind: 'progress', name: 'Barra de progreso', group: 'Elementos', text: 'Generando…', start: { value: 100 }, y: 0.6, settles: () => 2.4 },
  { kind: 'bars', name: 'Gráfica de barras', group: 'Elementos', text: 'Ventas', start: { second: '35, 55, 48, 80, 95' }, settles: () => 1.8 },
  { kind: 'donut', name: 'Gráfica de dona', group: 'Elementos', text: 'completado', start: { value: 78 }, settles: () => 1.8 },
  { kind: 'cascade', name: 'Imágenes en cascada', group: 'Elementos', text: '', x: 0.27 },
  { kind: 'ring', name: 'Anillo de imágenes', group: 'Elementos', text: 'Imágenes' },
  { kind: 'cards', name: 'Cuadrícula con zoom', group: 'Elementos', text: '', settles: () => 2.6 },
  { kind: 'logo', name: 'Logo con anillos', group: 'Elementos', text: 'Tu Marca', settles: () => 2 },
  { kind: 'highlight', name: 'Texto resaltado', group: 'Elementos', text: 'Lo más importante', settles: () => 1 },
  { kind: 'callout', name: 'Señalar algo', group: 'Elementos', text: 'Aquí', x: 0.42, y: 0.55, settles: () => 1.2 },
]

/** Dónde va cada pieza del grupo «Nuevos»: por uso, no por el video del que salió. */
function useGroupOf(kind: string): UseGroup | 'Redes' | 'Mensajes' | 'Motion' | 'Rótulos' | 'Elementos' | undefined {
  if (kind === PIEZA_PROPIA || kind === CAPA_HTML) return 'Elementos'
  if (kind === 'se-bubble') return 'Mensajes'
  if (kind === 'nv-appicon' || /^on-/.test(kind)) return 'Redes'
  if (/^nv-/.test(kind)) return 'Motion'
  if (/^sz-/.test(kind)) return 'Rótulos'
  if (/^(pn|pc|gl)-/.test(kind)) return 'Promo'
  if (/^(ag|ar|se)-/.test(kind)) return 'Agentes'
  if (/^(dk|fm|cd|wf|bd|ib|wg)-/.test(kind)) return 'Aplicaciones'
  if (/^(mu)-/.test(kind)) return 'Escaparate'
  return undefined
}

/** Los de siempre más el catálogo de elementos. */
export const GRAPHICS: Kind[] = [
  ...BASE.map((k) => {
    const use = k.group === 'Nuevos' ? useGroupOf(k.kind) : undefined
    return {
      ...k,
      ...(use ? { useGroup: use } : {}),
      ...(k.group === 'Nuevos' ? { nuevo: true } : {}),
      ...(k.group === 'Elementos' ? { category: CLASSIC[k.kind] } : {}),
    }
  }),
  ...ELEMENTS.map((e): Kind => {
    const settle = e.settle
    return {
      kind: e.kind,
      name: e.name,
      group: 'Elementos',
      category: e.category,
      zoom: e.zoom,
      text: e.text,
      ...(e.second !== undefined || e.value !== undefined
        ? { start: { ...(e.second !== undefined ? { second: e.second } : {}), ...(e.value !== undefined ? { value: e.value } : {}) } }
        : {}),
      ...(settle !== undefined
        ? { settles: (g: Graphic, text: string) => (typeof settle === 'number' ? settle : settle(text, g.second ?? '', g.value ?? 0)) }
        : {}),
    }
  }),
]

for (const k of KIT) {
  const use = k.group === 'Nuevos' ? useGroupOf(k.kind) : undefined
  GRAPHICS.push({
    kind: k.kind,
    name: k.name,
    group: k.group,
    ...(use ? { useGroup: use } : {}),
    ...(k.group === 'Nuevos' ? { nuevo: true } : {}),
    zoom: k.zoom,
    text: k.text,
    x: k.x,
    y: k.y,
    start: {
      ...(k.second !== undefined ? { second: k.second } : {}),
      ...(k.value !== undefined ? { value: k.value } : {}),
      ...(k.icon ? { icon: k.icon } : {}),
      ...(k.size ? { size: k.size } : {}),
    },
    ...(k.settle !== undefined ? { settles: () => k.settle! } : {}),
  })
}

for (const piece of PIECES) {
  const settle = piece.settle
  GRAPHICS.push({ kind: piece.kind, name: piece.name, group: 'Piezas', zoom: piece.zoom, ...(settle ? { settles: () => settle } : {}) })
}

/** Una pieza concreta del catálogo, con sus colores. */
export function presetTitle(preset: Preset, colors: string[]): Title {
  const base = graphicTitle(preset.kind)
  return {
    ...base,
    text: preset.text,
    graphic: {
      ...base.graphic!,
      colors: preset.colors ?? colors,
      style: preset.design,
      ...(preset.font ? { font: preset.font } : {}),
      ...(preset.camera ? { loop: preset.camera } : {}),
      ...(preset.back ? { back: preset.back } : {}),
      ...(preset.app ? { app: preset.app } : {}),
      ...(preset.icon ? { icon: preset.icon } : {}),
      ...(preset.second !== undefined ? { second: preset.second } : {}),
      ...(preset.value !== undefined ? { value: preset.value } : {}),
    },
  }
}

/** Los que enseñan fotos de la biblioteca. */
export const USES_IMAGES = ['cascade', 'ring', 'cards', 'logo', PIEZA_PROPIA, ...KIT.filter((k) => k.photos).map((k) => k.kind)]
/** Los que al ponerlos toman solos las fotos de la biblioteca. */
export const TAKES_PHOTOS = ['cascade', 'ring', 'cards', PIEZA_PROPIA, ...KIT.filter((k) => k.photos === 'si').map((k) => k.kind)]
/** Las piezas que enseñan una marca y aceptan tu logo en su lugar. */
export const TAKES_LOGO = new Set([
  'logo', 'gl-logo', 'gl-greet', 'gl-input', 'gl-mark', 'gl-endmark', 'ag-wordmark', 'ag-closing', 'ar-mark', 'se-brand', 'se-signoff',
  'bd-brand', 'bd-ask', 'bd-sign', 'cd-sign', 'wf-logo', 'dk-icon', 'dk-boxes', 'dk-sign', 'fm-brand', 'fm-home', 'fm-plan',
  'pc-open', 'pc-end', 'pn-reveal', 'pn-end', 'pn-logo', 'mu-sign', 'on-tabs', 'on-friends', 'on-sign',
  ...LOGO_INTRO_KINDS,
])
/** Estas piezas se encuadran solas en el cuadro. El tamaño que les dejaba el panel al ponerlas no hacía nada. */
export const framesItself = (kind: string) => /^(ag|se)-/.test(kind) || kind === 'nv-appicon' || kind === 'nv-orb'
/** El tamaño que cuenta: en las que se encuadran solas, solo el elegido a propósito, para no cambiar lo ya hecho. */
export const chosenSize = (graphic: Graphic) => (framesItself(graphic.kind) && !graphic.sized ? 1 : (graphic.size ?? 1))
export const withSize = (graphic: Graphic, size: number): Graphic => ({ ...graphic, size, ...(framesItself(graphic.kind) ? { sized: true } : {}) })
export const hasGlass = (kind: string) => Boolean(kitKind(kind)?.glass)

export const graphicKind = (kind: string) => GRAPHICS.find((g) => g.kind === kind) ?? GRAPHICS[0]
export const isBackground = (kind: string) => graphicKind(kind).group === 'Fondos'

/** Ancho de la caja de escribir y dónde queda su botón: el cursor apunta ahí. */
export function typeBox(title: Title, size: { width: number; height: number }): { w: number; h: number; button: [number, number] } {
  const u = (Math.min(size.height, size.width * 1.2) / 1000) * (title.graphic?.size ?? 1)
  const w = Math.min(size.width * 0.86, 1150 * u)
  const h = 130 * u
  return { w, h, button: [(title.x * size.width + w / 2 - h / 2) / size.width, title.y] }
}

/** Un gráfico recién puesto. */
export function graphicTitle(kind: string, palette = 'menta'): Title {
  const found = graphicKind(kind)
  const background = found.group === 'Fondos'
  // Las luces y las curvas están pensadas para negro y azul.
  const wanted = kind === 'haze' || kind === 'contours' ? 'cian' : palette === 'own' ? (OWN_PALETTE[kind] ?? 'menta') : palette
  // Los de la segunda tanda traen sus propios colores; con una paleta pedida, mandan los de ella.
  const own = palette === 'own' ? BACKGROUND2_NAMES.find(([name]) => name === kind)?.[2] : undefined
  const colors = background
    ? [...(own ?? (PALETTES.find((p) => p.id === wanted) ?? PALETTES[1]).colors)]
    : kitKind(kind)?.colors
      ? [...kitKind(kind)!.colors!]
    : kitKind(kind)
      ? [kitKind(kind)!.glass ? '#0a84ff' : '#c6f432', '#ffffff', '#111312']
    : found.group === 'Escenas'
      ? ['#37e8de', '#0a2c3a', '#ffffff']
      : ['#c6f432', '#ffffff', '#111312']
  return {
    text: found.text ?? '',
    size: 0.1,
    color: colors[0],
    box: false,
    bold: true,
    align: 'center',
    x: found.x ?? 0.5,
    y: found.y ?? 0.5,
    graphic: { kind, colors, ...(kitKind(kind)?.style ? { style: kitKind(kind)!.style } : {}), ...(kitKind(kind)?.font ? { font: kitKind(kind)!.font } : {}), ...found.start, ...(kind === PIEZA_PROPIA ? { code: EJEMPLO_PIEZA } : {}), ...(kind === CAPA_HTML ? { code: EJEMPLO_HTML } : {}) },
  }
}

/** Un icono (por su nombre) o un emoji (el carácter), con estilo y movimiento. */
export function stickerTitle(kind: 'icon' | 'emoji', what: string, style = 'plano', move = 'pop', accent = '#c6f432'): Title {
  const base = graphicTitle(kind)
  const dark = style === 'tarjeta' || style === 'circulo' || style === 'pegatina'
  return {
    ...base,
    text: kind === 'emoji' ? what : '',
    graphic: { ...base.graphic!, colors: [accent, '#ffffff', dark ? '#111312' : '#ffffff'], style, move, ...(kind === 'icon' ? { icon: what } : {}) },
  }
}

/**
 * El instante que cuenta para dibujar: cuando ya no se mueve, siempre el mismo, para
 * no repetir cuadros iguales al exportar.
 */
export function graphicClock(title: { text: string; graphic?: Graphic }, time: number): number {
  const graphic = title.graphic!
  const t = Math.max(0, time) * (graphic.speed ?? 1)
  if (graphic.kind.startsWith('sub-')) {
    // Entre palabra y palabra no cambia nada: se repite el mismo cuadro y exporta mucho antes.
    let from = 0
    for (const line of (graphic.second ?? '').split('\n')) {
      const start = Number(line.split('|')[0])
      if (start <= t) from = start
    }
    return Math.round(Math.min(t, from + 0.3) * 1000) / 1000
  }
  // Un HTML sin animaciones es siempre el mismo cuadro.
  if (graphic.kind === CAPA_HTML && !htmlSeMueve(graphic.code ?? EJEMPLO_HTML)) return 0
  // Solo se para si se pidió quieto: las demás siguen moviéndose todo lo que duran.
  const still = graphic.loop === 'quieto' || isBackground(graphic.kind)
  const settles = still ? graphicKind(graphic.kind).settles?.(graphic, title.text) : undefined
  // El confeti cae una vez y se acaba: en marcha, vuelve a empezar.
  if (!still && graphic.kind === 'confetti') return Math.round((t % 3.2) * 1000) / 1000
  return Math.round((settles === undefined ? t : Math.min(t, settles)) * 1000) / 1000
}

/** Una pieza recién puesta ya entra y sale; los fondos, cortinas, clics, subtítulos y pantallas de aplicación (widgets incluidos) no. */
export function lively<T extends { graphic?: Graphic }>(title: T): T {
  const graphic = title.graphic
  if (!graphic || graphic.enter !== undefined || graphic.kind === PIEZA_PROPIA || graphic.kind === CAPA_HTML || isBackground(graphic.kind) || /^(ct|cl|sub|map|nt|tf|ms|cal|gw|ag|se|ar|ib|bd|wf|cd|pc|sz|gl|fm|dk|pn|mu|on|wg)-/.test(graphic.kind)) return title
  return { ...title, graphic: { ...graphic, enter: 'golpe', leave: 'alejar' } }
}
