/**
 * El creador de motion: una lista de escenas con sus textos se convierte en un montaje
 * completo (fondos, escenas, cortinas y sonidos), todo en capas que luego se retocan.
 */
import type { Item } from './connected.ts'
import { graphicTitle, type Graphic } from './graphics.ts'
import { kitKind, type KitKind } from './kit.ts'
import { MOTION_KIT } from './kit-motion.ts'
import type { MotionPlan } from './motionplans.ts'
import { newClip, type Clip } from './timeline.ts'
import { TITLE, type Title } from './title.ts'

export type Backdrop = 'claro' | 'noche' | 'matriz' | 'color' | 'ninguno'

export interface Scene {
  kind: string
  text: string
  second?: string
  value?: number
  backdrop: Backdrop
  /** Segundos; 0 = lo que pida la escena. */
  seconds: number
}

export interface Board {
  ratio: '16:9' | '9:16'
  theme: string
  pace: 'rapido' | 'normal' | 'calmado'
  /** Cómo se pasa de una escena a otra: una cortina, un movimiento o nada. */
  change: string
  sounds: boolean
  music: '' | 'ad' | 'agent' | 'words'
  scenes: Scene[]
}

export interface Theme {
  id: string
  name: string
  accent: string
  /** El color de realce sobre fondo claro. */
  deep: string
  ink: string
  light: [string, string, string, string]
  night: [string, string, string, string]
}

const theme = (id: string, name: string, accent: string, deep: string, ink: string, light: Theme['light'], night: Theme['night']): Theme => ({ id, name, accent, deep, ink, light, night })

export const THEMES: Theme[] = [
  theme('lima', 'Lima', '#c6f432', '#5a9a12', '#17301b', ['#fdfdfb', '#f4ff2e', '#c9f000', '#e9ff7a'], ['#0b0f07', '#b9e000', '#6f8f00', '#151a0c']),
  theme('azul', 'Azul', '#4da3ff', '#1565d8', '#0d1f3c', ['#fbfcff', '#9fd0ff', '#5eb1ff', '#cfe6ff'], ['#060a18', '#1f6bff', '#0aa3ff', '#10162b']),
  theme('violeta', 'Violeta', '#b18cff', '#6b2fd6', '#1e1140', ['#fdfbff', '#d9c4ff', '#b18cff', '#f2d9ff'], ['#0d0718', '#7b2cff', '#ff4fd8', '#170d2a']),
  theme('coral', 'Coral', '#ff7a59', '#d6401f', '#3a1409', ['#fffbf9', '#ffc9b0', '#ff9a73', '#ffe3a8'], ['#140807', '#ff4d2e', '#ff9d2e', '#22100c']),
  theme('menta', 'Menta', '#3fe0b0', '#0b8f6c', '#07302a', ['#fbfffd', '#b6f5dd', '#6fe9c0', '#d8fbea'], ['#04120f', '#00c99a', '#0aa3ff', '#0a211c']),
  theme('rosa', 'Rosa', '#ff6fae', '#d11d68', '#3d0b22', ['#fffafc', '#ffc2dc', '#ff8ec0', '#ffe0ec'], ['#160610', '#ff2e86', '#8b5cf6', '#250b1a']),
]

export const TRANSITION_CHOICES: [id: string, name: string][] = [
  ['zoom', 'Zoom desenfocado'], ['empuje', 'Empuje lateral'], ['sube', 'Sube y frena'], ['mixto', 'Cortinas variadas'],
  ['ct-liquid', 'Cortina: ola líquida'], ['ct-blobs', 'Cortina: manchas'], ['ct-iris', 'Cortina: círculo'], ['ct-rings', 'Cortina: anillos de puntos'],
  ['ct-bars', 'Cortina: franjas'], ['ct-diagonal', 'Cortina: paneles'], ['ct-flash', 'Cortina: fogonazo'],
  ['ct-star', 'Cortina: estrella'], ['ct-clock', 'Cortina: reloj'], ['ct-pixels', 'Cortina: mosaico'], ['ct-drops', 'Cortina: gotas'], ['ct-film', 'Cortina: película'],
  ['ct-zigzag', 'Cortina: papel rasgado'], ['ct-leak', 'Cortina: fuga de luz'], ['ct-word', 'Cortina: con tu palabra'], ['', 'Corte seco'],
]

/** Todo lo que puede ser una escena: las pantallas, los textos, las formas y los clics. */
export const SCENE_KINDS: KitKind[] = MOTION_KIT.filter((k) => k.group !== 'Cortinas')

/** El fondo con el que mejor se ve cada una. */
export function usualBackdrop(kind: string): Backdrop {
  if (['sc-chat', 'sc-generate', 'sc-picker', 'sc-generating', 'sc-home', 'sc-music', 'sc-shop', 'sc-profile', 'sc-messages', 'sc-onboarding'].includes(kind)) return 'noche'
  if (['mf-logo', 'mf-dots', 'sc-app'].includes(kind)) return 'matriz'
  if (kind.startsWith('mf-') || kind.startsWith('cl-')) return 'noche'
  return 'claro'
}

const lines = (value: string) => value.split('\n').filter((l) => l.trim())

/** Lo que dura una escena para que se vea entera. */
export function naturalSeconds(scene: Pick<Scene, 'kind' | 'text' | 'second'>): number {
  const kit = kitKind(scene.kind)
  const count = Math.max(1, lines(scene.text).length)
  const words = scene.text.split(/\s+/).filter(Boolean).length
  if (scene.kind === 'tx-pan') return words * 0.55 + 1.2
  if (scene.kind === 'tx-karaoke') return words * 0.42 + 0.8
  if (scene.kind === 'tx-typedelete') return lines(scene.text).reduce((sum, l) => sum + l.length * 0.09 + 1.3, 0)
  if (scene.kind === 'sc-list') return 1.6 + Math.max(1, lines(scene.second ?? '').length) * 0.4
  if (scene.kind.startsWith('tx-') && kit?.every) return Math.max(1.8, count * kit.every)
  if (scene.kind.startsWith('tx-')) return 3
  return Math.min(kit?.seconds ?? 4, 6.2)
}

export const sceneOf = (kind: string): Scene => {
  const kit = kitKind(kind)!
  return {
    kind,
    text: kit.text,
    ...(kit.second !== undefined ? { second: kit.second } : {}),
    ...(kit.value !== undefined ? { value: kit.value } : {}),
    backdrop: usualBackdrop(kind),
    seconds: 0,
  }
}

const make = (kind: string, change: Partial<Scene> = {}): Scene => ({ ...sceneOf(kind), ...change })

/** Puntos de partida. */
export const STARTS: { id: string; name: string; note: string; board: () => Board }[] = [
  {
    id: 'anuncio',
    name: 'Anuncio de aplicación',
    note: 'Pregunta, fotos en escalera, logo, arrastrar y pedir, elegir, generar y cierre.',
    board: () => ({
      ratio: '16:9',
      theme: 'lima',
      pace: 'normal',
      change: 'zoom',
      sounds: true,
      music: 'ad',
      scenes: [
        make('tx-wordrise', { text: 'Y si pudieras crear' }),
        make('sc-ladder', { text: 'Un anuncio entero' }),
        make('tx-pan', { text: 'Sin filmar absolutamente nada' }),
        make('mf-logo', { text: 'Tu Marca' }),
        make('sc-chat'),
        make('sc-generate'),
        make('sc-picker'),
        make('sc-generating'),
        make('sc-orbit', { text: 'Imágenes' }),
        make('sc-list'),
        make('sc-social'),
        make('sc-cta'),
      ],
    }),
  },
  {
    id: 'textos',
    name: 'Solo textos al ritmo',
    note: 'Frases que entran, empujan, giran y crecen.',
    board: () => ({
      ratio: '9:16',
      theme: 'violeta',
      pace: 'normal',
      change: 'mixto',
      sounds: true,
      music: 'words',
      scenes: [
        make('tx-bigsmall', { backdrop: 'noche' }),
        make('tx-pushup'),
        make('tx-rotator', { backdrop: 'noche' }),
        make('tx-through'),
        make('tx-strike', { backdrop: 'noche' }),
        make('tx-circled'),
        make('sc-cta', { backdrop: 'noche' }),
      ],
    }),
  },
  {
    id: 'producto',
    name: 'Presentar un producto',
    note: 'Novedad, tu pantalla, funciones que se dividen, cifra y botón.',
    board: () => ({
      ratio: '16:9',
      theme: 'azul',
      pace: 'normal',
      change: 'ct-liquid',
      sounds: true,
      music: 'ad',
      scenes: [
        make('tx-split'),
        make('sc-app'),
        make('mf-split', { text: 'Rápido\nSencillo\nPotente' }),
        make('mf-full', { text: 'Míralo de cerca' }),
        make('tx-number', { text: 'personas ya lo usan' }),
        make('sc-cta'),
      ],
    }),
  },
  {
    id: 'tutorial',
    name: 'Explicar cómo se usa',
    note: 'Pasos con cursores que hacen clic, arrastran y marcan.',
    board: () => ({
      ratio: '16:9',
      theme: 'menta',
      pace: 'calmado',
      change: 'empuje',
      sounds: true,
      music: 'agent',
      scenes: [
        make('tx-underline', { text: 'Tres pasos y listo' }),
        make('cl-dragfile', { text: 'Suelta tu archivo' }),
        make('cl-menu'),
        make('cl-slider'),
        make('cl-button', { text: 'Exportar\n¡Listo!' }),
        make('sc-cta'),
      ],
    }),
  },
  { id: 'vacio', name: 'Empezar de cero', note: 'Añade las escenas que quieras.', board: () => ({ ratio: '16:9', theme: 'lima', pace: 'normal', change: 'zoom', sounds: true, music: '', scenes: [] }) },
]

const PACE = { rapido: 0.8, normal: 1, calmado: 1.25 }

type Cue = [id: string, at: number, seconds?: number]

/** Los sonidos de cada escena, contados desde que empieza. */
function cuesOf(scene: Scene, seconds: number): Cue[] {
  const kind = scene.kind
  const each = (count: number, every: number, id: string, from = 0): Cue[] => Array.from({ length: Math.max(1, count) }, (_, i): Cue => [id, from + i * every])
  const fixed: Record<string, Cue[]> = {
    'sc-chat': [['panel', 0.1], ['drag', 0.5], ['select', 1.5], ['typing', 1.75, 1.5], ['zoomin', 3.2], ['glowclick', 4.35]],
    'sc-generate': [['typing', 0.15, 1.2], ['panel', 2.1], ['typing', 2.6, 1.3], ['glowclick', 5.1]],
    'sc-picker': [['grid', 0.1, 0.8], ['select', 2.15], ['confirm', 2.35]],
    'sc-generating': [['scan', 0.2], ['result', 2.8]],
    'sc-ladder': [['cards', 0], ['textin', 0.4]],
    'sc-orbit': [['orbit', 0]],
    'sc-social': [['textin', 0], ['pop', 1.8], ['pop', 1.96], ['pop', 2.12]],
    'sc-app': [['zoomout', 0]],
    'sc-cta': [['boom', 0], ['pop', 0.55], ['glowclick', 2.1]],
    'sc-list': [['panel', 0], ...each(lines(scene.second ?? '').length, 0.4, 'pop', 0.8)],
    'mf-logo': [['draw', 0.4], ['logo', 1.6]],
    'mf-loader': [['glowclick', 0.75], ['result', 2.7]],
    'mf-search': [['pop', 0], ['typing', 1.3, 1.8], ['select', 3.3]],
    'tx-typedelete': [['typing', 0.1, Math.min(2, seconds)]],
    'tx-pan': each(scene.text.split(/\s+/).filter(Boolean).length, 0.55, 'textin'),
  }
  if (fixed[kind]) return fixed[kind]
  if (kind.startsWith('cl-')) return [['glowclick', 0.8]]
  if (kind.startsWith('tx-')) {
    const every = kitKind(kind)?.every
    return every ? each(lines(scene.text).length, every, 'textin') : [['textin', 0]]
  }
  return [['pop', 0], ['swish', Math.min(1.5, seconds / 2)]]
}

/** Los textos van sobre el fondo; en las demás piezas el segundo color es el de sus tarjetas. */
const onBackground = (kind: string) => kind.startsWith('tx-') || ['sc-generate', 'sc-ladder', 'sc-orbit', 'sc-social', 'sc-cta'].includes(kind)

const BACKDROPS: Record<Exclude<Backdrop, 'ninguno'>, string> = { claro: 'bg-liquid', noche: 'bg-liquidnight', matriz: 'bg-matrix', color: 'mesh' }

function layer(title: Title, at: number, seconds: number, lane: number, extra: Partial<Clip> = {}): Item {
  return { ...newClip(TITLE, 3600), from: 0, to: round(seconds), muted: true, title, at: round(at), lane, ...extra }
}
const round = (v: number) => Math.round(v * 1000) / 1000

const MOVES: Record<string, Partial<Clip>> = {
  zoom: { motion: { in: { id: 'zoomblur', amount: 0.55, duration: 0.45, ease: 'expoout' }, out: { id: 'zoomblur', amount: 0.45, duration: 0.25, ease: 'expoin' }, blur: true } },
  empuje: { motion: { in: { id: 'right', amount: 0.8, duration: 0.6, ease: 'expoout' }, out: { id: 'left', amount: 0.8, duration: 0.35, ease: 'expoin' }, blur: true } },
  sube: { motion: { in: { id: 'up', amount: 0.4, duration: 0.7, ease: 'expoout' }, out: { id: 'blurfade', amount: 0.7, duration: 0.28, ease: 'expoin' } } },
}
const MIXED = ['ct-liquid', 'ct-iris', 'ct-diagonal', 'ct-blobs', 'ct-bars']

/** El montaje completo. `images`: fotos de la biblioteca para las escenas que las usan. */
export function buildBoard(board: Board, images: string[] = []): MotionPlan {
  const style = THEMES.find((t) => t.id === board.theme) ?? THEMES[0]
  const factor = PACE[board.pace]
  const items: Item[] = []
  const sounds: MotionPlan['sounds'] = []
  let at = 0

  board.scenes.forEach((scene, i) => {
    const natural = naturalSeconds(scene)
    const seconds = scene.seconds > 0 ? scene.seconds : round(natural * factor)
    // La animación se acompasa con lo que dura la escena.
    const speed = round(Math.max(0.5, Math.min(2, natural / seconds)))
    const light = scene.backdrop === 'claro'

    if (scene.backdrop !== 'ninguno') {
      const base = graphicTitle(BACKDROPS[scene.backdrop])
      const colors = light ? style.light : scene.backdrop === 'color' ? [style.accent, style.light[1], style.deep, style.light[3]] : style.night
      items.push(layer({ ...base, graphic: { ...base.graphic!, colors: [...colors], speed: 1.4 } }, at, seconds, 1))
    }

    const made = graphicTitle(scene.kind)
    const accent = light ? style.deep : style.accent
    const panel = light && onBackground(scene.kind) ? style.ink : '#ffffff'
    const graphic: Graphic = {
      ...made.graphic!,
      colors: [accent, panel, '#111312'],
      ...(speed !== 1 ? { speed } : {}),
      ...(scene.second !== undefined ? { second: scene.second } : {}),
      ...(scene.value !== undefined ? { value: scene.value } : {}),
      ...(kitKind(scene.kind)?.photos === 'si' && images.length ? { images: images.slice(0, 12) } : {}),
    }
    items.push(layer({ ...made, text: scene.text, graphic }, at, seconds, 2, MOVES[board.change] ?? {}))

    for (const [id, offset, length] of cuesOf(scene, seconds)) {
      const when = offset / speed
      if (when < seconds - 0.05) sounds.push({ id, at: round(at + when), ...(length ? { seconds: round(length / speed) } : {}) })
    }

    // La cortina va montada sobre el cambio: tapa el final de una y descubre la otra.
    if (i > 0) {
      const curtain = board.change === 'mixto' ? MIXED[(i - 1) % MIXED.length] : board.change.startsWith('ct-') ? board.change : ''
      if (curtain) {
        const title = graphicTitle(curtain)
        items.push(layer({ ...title, graphic: { ...title.graphic!, colors: [style.accent, '#ffffff', '#111312'] } }, Math.max(0, at - 0.6), 1.2, 3))
        sounds.push({ id: 'whoosh', at: round(Math.max(0, at - 0.55)) })
      } else if (board.change) sounds.push({ id: board.change === 'zoom' ? 'zoomin' : 'swish', at: round(Math.max(0, at - 0.2)) })
    }
    at = round(at + seconds)
  })

  return {
    ratio: board.ratio,
    seconds: at,
    items,
    sounds: board.sounds ? sounds.sort((a, b) => a.at - b.at) : [],
    ...(board.music ? { music: board.music } : {}),
  }
}
