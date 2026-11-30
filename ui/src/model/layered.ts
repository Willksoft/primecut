/**
 * Proyectos hechos con capas sueltas: cada cosa que se ve es una forma o un texto en su propia
 * capa, con su nombre, sus medidas y sus fotogramas clave. Nada va empaquetado en una pieza, así que
 * todo se puede cambiar, mover, quitar o reanimar por separado.
 */
import type { Keyframe, KeyEase } from './keyframes.ts'
import type { MotionPlan } from './motionplans.ts'
import type { Shape } from './shapes.ts'
import { newClip } from './timeline.ts'
import { TITLE, type Title } from './title.ts'
import type { Item } from './connected.ts'

const round = (v: number) => Math.round(v * 10000) / 10000

interface Extra {
  keys?: Keyframe[]
  keyEase?: KeyEase
}

export const layer = (name: string, title: Title, at: number, end: number, lane: number, extra: Extra = {}): Item => ({
  ...newClip(TITLE, 3600),
  name,
  from: 0,
  to: round(end - at),
  muted: true,
  title,
  at: round(at),
  lane,
  ...extra,
})

export const text = (words: string, x: number, y: number, size: number, color: string, more: Partial<Title> = {}): Title => ({
  text: words,
  x: round(x),
  y: round(y),
  size,
  color,
  box: false,
  bold: false,
  align: 'center',
  flat: true,
  ...more,
})

/** Una forma: ancho y alto en fracción del alto del cuadro. */
export const shape = (figure: Shape, x: number, y: number, color: string, more: Partial<Title> = {}): Title => ({
  ...text('', x, y, 0.05, color, more),
  shape: figure,
})

export const key = (at: number, change: Partial<Keyframe> = {}): Keyframe => ({ at: round(at), x: 0, y: 0, zoom: 1, rotate: 0, opacity: 1, ...change })

// ---------- «Sonidos premium»: un anuncio de efectos de sonido, vertical ----------

const SECONDS = 11.2
/** Lo que avanza la pista de sonidos, en anchos de cuadro por segundo (medido en la referencia). */
const SPEED = 0.357
/** Cada cuánto, en anchos de cuadro, hay una tarjeta. */
const STEP = 0.53
/** Dónde está el centro de la primera tarjeta al empezar. */
const START = 0.914
const PLAYHEAD = 0.47
const GLOW = '#ff5a00'
const CREAM = '#fff1e6'
const PEACH = '#f4b79a'

/** Los siete efectos: cuándo entra su nombre y con qué sonido de la biblioteca. */
export const PREMIUM_SOUNDS: [label: string, at: number, cue: string][] = [
  ['Botón 1', 0.7, 'ls-boton1'],
  ['Botón 2', 2.35, 'ls-boton2'],
  ['Botón 3', 3.9, 'ls-boton3'],
  ['Combo', 5.4, 'ls-combo'],
  ['Destello', 6.65, 'ls-destello'],
  ['Whoosh grave', 8.35, 'ls-whoosh'],
  ['Teclado', 9.9, 'ls-teclado'],
]

/** El dibujo de una onda: barras a un lado y otro del centro, como una sola figura que se rellena. */
function waveform(): [number, number][] {
  const bars = [0.06, 0.06, 0.12, 0.24, 0.38, 0.6, 0.76, 0.58, 0.36, 0.2, 0.12, 0.18, 0.4, 0.66, 1, 0.78, 0.5, 0.2, 0.14, 0.32, 0.58, 0.8, 0.52, 0.32, 0.22, 0.16, 0.1, 0.08, 0.08]
  const wide = 1 / bars.length
  const side = (sign: number) =>
    bars.flatMap((h, i): [number, number][] => {
      const left = -0.5 + i * wide
      const right = left + wide * 0.56
      return [[left, 0], [left, (sign * h) / 2], [right, (sign * h) / 2], [right, 0]]
    })
  return [...side(-1), ...side(1).reverse()].map(([x, y]) => [round(x), round(y)])
}

export function planPremiumSounds(): MotionPlan {
  const items: Item[] = []

  items.push(layer('Fondo', shape({ kind: 'rect', width: 0.6, height: 1.04, paint: 'angulo', color2: '#230907', angle: 70, corner: 0 }, 0.5, 0.5, '#050101'), 0, SECONDS, 1))

  // La línea de la pista entra por la derecha y al final se recoge.
  const reach = 0.99 - 0.5
  items.push(
    layer('Línea de pista', shape({ kind: 'rect', width: 0.5625, height: 0.0022, corner: 0 }, 0.5, 0.495, '#ffd2b8', { glow: GLOW }), 0, SECONDS, 2, {
      keyEase: 'linear',
      keys: [key(0, { x: reach }), key(reach / SPEED), key(10.55), key(SECONDS, { x: round(-(SECONDS - 10.55) * SPEED) })],
    }),
  )

  // Las tarjetas: una caja y su onda, cada una en su capa, alternando arriba y abajo.
  const wave = waveform()
  PREMIUM_SOUNDS.forEach(([label], k) => {
    const centre = START + STEP * k
    // Solo mientras asoma por el cuadro.
    const from = Math.max(0, (centre - 1.21) / SPEED)
    const to = Math.min(SECONDS, (centre + 0.21) / SPEED)
    const y = k % 2 ? 0.555 : 0.43
    const slide: Extra = { keyEase: 'linear', keys: [key(0, { x: round(centre - SPEED * from - 0.5) }), key(to - from, { x: round(centre - SPEED * to - 0.5) })] }
    // Tarjetas seguidas se ven a la vez: se reparten en tres alturas de pistas.
    const lane = 3 + (k % 3) * 2
    items.push(
      layer(`Tarjeta ${label}`, shape({ kind: 'rect', width: 0.228, height: 0.089, corner: 0.39, stroke: 0.0032 }, 0.5, y, '#4a1d04', { outline: CREAM, glow: GLOW }), from, to, lane, slide),
      layer(`Onda ${label}`, shape({ kind: 'free', width: 0.184, height: 0.054, points: wave, closed: true, smooth: false }, 0.5, y, '#ffffff'), from, to, lane + 1, slide),
    )
  })

  items.push(
    layer('Cabezal: línea', shape({ kind: 'rect', width: 0.003, height: 0.276, corner: 0 }, PLAYHEAD, 0.494, '#ffffff'), 0, SECONDS, 9),
    layer(
      'Cabezal: marcador',
      shape({ kind: 'free', width: 0.019, height: 0.022, points: [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.14], [0, 0.5], [-0.5, 0.14]], closed: true, smooth: false }, PLAYHEAD, 0.356, '#ffffff'),
      0,
      SECONDS,
      10,
    ),
  )

  // El nombre de cada efecto sube un poco al entrar y se apaga antes del siguiente.
  PREMIUM_SOUNDS.forEach(([label, at], k) => {
    const end = PREMIUM_SOUNDS[k + 1]?.[1] ?? SECONDS
    const last = k === PREMIUM_SOUNDS.length - 1
    items.push(
      layer(`Nombre: ${label}`, text(label, 0.5, 0.307, 0.064, CREAM, { bold: true, glow: GLOW }), at, end, 11, {
        keyEase: 'brake',
        keys: [key(0, { y: 0.012, opacity: 0 }), key(0.35), key(end - at - (last ? 0 : 0.22)), ...(last ? [] : [key(end - at, { opacity: 0 })])],
      }),
    )
  })

  const still = (name: string, title: Title, lane: number) => items.push(layer(name, title, 0, SECONDS, lane))
  still('Título: entradilla', text('¿quieres estos', 0.365, 0.14, 0.043, CREAM, { glow: GLOW }), 12)
  still('Título: PREMIUM', text('PREMIUM', 0.5, 0.192, 0.115, PEACH, { bold: true, glow: GLOW, gradient: ['#ffd9c6', '#ec9d7e'] }), 13)
  still('Título: remate', text('efectos de sonido?', 0.625, 0.244, 0.042, CREAM, { glow: GLOW }), 14)
  still('Llamada: sígueme', text('sígueme y comenta', 0.5, 0.678, 0.043, CREAM, { bold: true, glow: GLOW }), 15)
  still('Llamada: SFX', text('«SFX»', 0.5, 0.728, 0.098, PEACH, { bold: true, glow: GLOW, gradient: ['#ffd9c6', '#ec9d7e'] }), 16)
  still('Llamada: envío', text('y te los envío gratis por privado', 0.5, 0.775, 0.0345, CREAM, { glow: GLOW }), 17)

  return {
    ratio: '9:16',
    seconds: SECONDS,
    items,
    // Cada efecto es su propia capa de audio: se cambia o se quita suelto.
    sounds: PREMIUM_SOUNDS.map(([, at, cue]) => ({ id: cue, at, seconds: 1.4 })),
  }
}

/** Claves para deslizar y a la vez entrar subiendo y apareciendo entre `from` y `to` (segundos del video). */
function risingSlide(at: number, end: number, x: (time: number) => number, from: number, to: number): Keyframe[] {
  const share = (time: number) => Math.max(0, Math.min(1, (time - from) / (to - from)))
  const times = [...new Set([at, Math.max(at, from), Math.max(at, to), end])].sort((a, b) => a - b)
  return times.map((time) => key(time - at, { x: round(x(time)), y: round((1 - share(time)) * 0.014), opacity: round(share(time)) }))
}

/** Una cosa que aparece subiendo en el segundo `at` y se queda. */
const risen = (name: string, title: Title, at: number, end: number, lane: number): Item =>
  layer(name, title, at, end, lane, { keyEase: 'brake', keys: [key(0, { y: 0.014, opacity: 0 }), key(0.3)] })

/** Los nombres que se turnan: entran subiendo un poco y se apagan antes del siguiente. */
function turns(names: [label: string, at: number][], seconds: number, title: (label: string) => Title, lane: number): Item[] {
  return names.map(([label, at], k) => {
    const end = names[k + 1]?.[1] ?? seconds
    const last = k === names.length - 1
    return layer(`Nombre: ${label}`, title(label), at, end, lane, {
      keyEase: 'brake',
      keys: [key(0, { y: 0.008, opacity: 0 }), key(0.28), key(end - at - (last ? 0 : 0.2)), ...(last ? [] : [key(end - at, { opacity: 0 })])],
    })
  })
}

// ---------- «Sonidos verdes» ----------

export const GREEN_SOUNDS: [label: string, at: number, cue: string][] = [
  ['Cambio cibernético', 0.85, 'ls-verde1'],
  ['Golpe que cruje', 2.8, 'ls-verde2'],
  ['Impacto de cine', 4.64, 'ls-verde3'],
  ['Textura de ondas', 6.4, 'ls-verde4'],
  ['Glitch distorsionado', 8.15, 'ls-verde5'],
  ['Textura de ondas 2', 10.06, 'ls-verde6'],
  ['Deformación alienígena', 11.56, 'ls-verde7'],
]

export function planGreenSounds(): MotionPlan {
  const total = 13
  const items: Item[] = []
  const glow = (color: string, size = 0.018, strength = 1) => ({ fx: { glow: { color, size, strength } } })
  const bright: Partial<Title> = { bold: true, gradient: ['#8dff5c', '#2bd40c'], ...glow('#25c40a', 0.022, 2) }

  items.push(layer('Fondo', shape({ kind: 'rect', width: 0.6, height: 1.04, paint: 'angulo', color2: '#071a06', angle: 80, corner: 0 }, 0.5, 0.5, '#020a02'), 0, total, 1))
  // La luz de detrás de los dos letreros: un óvalo muy desenfocado.
  for (const [name, y, lane] of [['Halo: título', 0.185, 2], ['Halo: llamada', 0.735, 3]] as const)
    items.push(layer(name, shape({ kind: 'circle', width: 0.34, height: 0.1 }, 0.5, y, '#14520c', { fx: { blur: 0.045 } }), 0, total, lane))
  items.push(layer('Línea de pista', shape({ kind: 'rect', width: 0.5625, height: 0.0026, corner: 0 }, 0.5, 0.5094, '#b6ffa4', glow('#37ff12', 0.012, 2)), 0, total, 4))

  const wave = waveform()
  GREEN_SOUNDS.forEach(([label], k) => {
    const centre = 0.906 + 0.58 * k
    const from = Math.max(0, (centre - 1.21) / 0.327)
    const to = Math.min(total, (centre + 0.21) / 0.327)
    const y = k % 2 ? 0.564 : 0.454
    const slide: Extra = { keyEase: 'linear', keys: [key(0, { x: round(centre - 0.327 * from - 0.5) }), key(to - from, { x: round(centre - 0.327 * to - 0.5) })] }
    const lane = 5 + (k % 3) * 2
    items.push(
      layer(`Tarjeta ${label}`, shape({ kind: 'rect', width: 0.221, height: 0.085, corner: 0.37, stroke: 0.0024, paint: 'angulo', color2: '#17510e', angle: 90 }, 0.5, y, '#2f8a1d', { outline: '#4dff2f', ...glow('#2fe010', 0.012) }), from, to, lane, slide),
      layer(`Onda ${label}`, shape({ kind: 'free', width: 0.155, height: 0.047, points: wave, closed: true, smooth: false }, 0.5, y, '#f1ffee'), from, to, lane + 1, slide),
    )
  })

  items.push(layer('Cabezal: línea', shape({ kind: 'rect', width: 0.0024, height: 0.241, corner: 0 }, 0.465, 0.5086, '#ffffff'), 0, total, 11))
  items.push(...turns(GREEN_SOUNDS.map(([label, at]) => [label, at]), total, (label) => text(label, 0.5, 0.3375, 0.042, '#ffffff', { bold: true, ...glow('#d8ffd0', 0.012) }), 12))

  // El título se escribe letra a letra al empezar.
  const typed = (title: Title): Title => ({ ...title, animIn: 'fade-char', animTime: 0.8 })
  items.push(
    layer('Título: entradilla', typed(text('¿Quieres estos', 0.36, 0.133, 0.045, '#eaffe4', { bold: true, ...glow('#2fae18') })), 0, total, 13),
    layer('Título: Premium', typed(text('Premium', 0.5, 0.181, 0.115, '#4cf226', bright)), 0, total, 14),
    layer('Título: remate', typed(text('efectos de sonido?', 0.58, 0.229, 0.043, '#ffffff', { bold: true, ...glow('#2fae18') })), 0, total, 15),
    layer('Llamada: comenta', text('Comenta', 0.5, 0.692, 0.041, '#eaffe4', { bold: true, ...glow('#2fae18') }), 0, total, 16),
    layer('Llamada: SFX', text('«SFX»', 0.5, 0.735, 0.092, '#4cf226', bright), 0, total, 17),
    layer('Llamada: envío', text('y te los envío por privado', 0.5, 0.778, 0.031, '#ffffff', { bold: true, ...glow('#2fae18') }), 0, total, 18),
  )

  return { ratio: '9:16', seconds: total, items, sounds: GREEN_SOUNDS.map(([, at, cue]) => ({ id: cue, at, seconds: 1.7 })) }
}

// ---------- «Biblioteca de sonidos» (azul noche) ----------

/** Cuándo suena cada efecto en la referencia. */
export const NIGHT_SOUNDS: [at: number, cue: string][] = [
  [1.25, 'ls-noche1'],
  [5.97, 'ls-noche2'],
  [6.82, 'ls-noche3'],
  [7.65, 'ls-noche4'],
  [8.23, 'ls-noche5'],
]

export function planNightSounds(): MotionPlan {
  const total = 9.97
  const items: Item[] = []
  const cream = '#e9e4da'
  const halo: Partial<Title> = { fx: { glow: { color: '#8b93c9', size: 0.014, strength: 1 } } }

  items.push(layer('Fondo', shape({ kind: 'rect', width: 0.6, height: 1.04, paint: 'angulo', color2: '#1a1d31', angle: 105, corner: 0 }, 0.5, 0.5, '#080b17'), 0, total, 1))
  items.push(layer('Luz suave', shape({ kind: 'circle', width: 0.36, height: 0.28 }, 0.22, 0.83, '#3d3d55', { fx: { blur: 0.07 } }), 0, total, 2))

  // Las tarjetas, todas en la misma fila: caja, rótulo y onda, cada cosa en su capa.
  const wave = waveform()
  const centre = (j: number, time: number) => 0.168 + 0.56 * j - 0.314 * (time - 3)
  for (let j = -2; j <= 4; j++) {
    const from = Math.max(0.25, 3 + (0.168 + 0.56 * j - 1.28) / 0.314)
    const to = Math.min(total, 3 + (0.168 + 0.56 * j + 0.28) / 0.314)
    const n = j + 3
    // Las tres se mueven con las mismas claves: lo que las separa es su propio sitio.
    const move: Extra = { keyEase: 'linear', keys: risingSlide(from, to, (time) => centre(j, time) - 0.5, 0.25, 0.55) }
    const lane = 3 + (((j % 3) + 3) % 3) * 3
    items.push(
      layer(`Tarjeta ${n}`, shape({ kind: 'rect', width: 0.2975, height: 0.096, corner: 0.24, stroke: 0.0014 }, 0.5, 0.5, '#161a2f', { outline: '#3a4060', fx: { shadow: { color: '#000000', size: 0.014, x: 0.004, y: 0.008 } } }), from, to, lane, move),
      layer(`Rótulo SFX ${n}`, text('SFX', 0.332, 0.478, 0.055, '#bfb6bb', { bold: true }), from, to, lane + 1, move),
      layer(`Onda ${n}`, shape({ kind: 'free', width: 0.172, height: 0.062, points: wave, closed: true, smooth: false }, 0.561, 0.508, '#9d97a3'), from, to, lane + 2, move),
    )
  }

  // El cabezal sube desde un poco más abajo.
  const settle: Extra = { keyEase: 'brake', keys: [key(0, { y: 0.02, opacity: 0 }), key(0.45)] }
  items.push(
    layer('Cabezal: línea', shape({ kind: 'rect', width: 0.0042, height: 0.359, corner: 0 }, 0.5, 0.516, cream), 0.2, total, 12, settle),
    layer('Cabezal: punta', shape({ kind: 'free', width: 0.036, height: 0.025, points: [[-0.5, -0.5], [0.5, -0.5], [0, 0.5]], closed: true, smooth: false }, 0.5, 0.328, cream), 0.2, total, 13, settle),
  )

  const big = (words: string, y: number, size: number, color = cream) => text(words, 0.5, y, size, color, { bold: true, ...halo })
  items.push(
    risen('Título: línea 1', big('¿QUIERES ESTOS', 0.176, 0.074), 0.2, total, 14),
    risen('Título: línea 2', big('SONIDOS?', 0.232, 0.08, '#d6cdc6'), 0.45, total, 15),
    risen('Título: biblioteca', text('5000+ SONIDOS EN LA BIBLIOTECA', 0.5, 0.2875, 0.039, '#f2fff2', { bold: true, font: 'consolas' }), 0.7, total, 16),
    risen('Llamada: comenta', big('COMENTA', 0.75, 0.095), 1.2, total, 17),
    risen('Llamada: SFX', text('«SFX»', 0.5, 0.804, 0.082, '#7d8a90', { bold: true }), 1.45, total, 18),
    layer('Marca', text('tumarca.sfx', 0.5, 0.92, 0.025, '#ffffff'), 0, total, 19),
  )

  return { ratio: '9:16', seconds: total, items, sounds: NIGHT_SOUNDS.map(([at, cue]) => ({ id: cue, at, seconds: 0.8 })) }
}
