/**
 * «Tu sonido»: el anuncio de una aplicación de música, recreado en capas sueltas (formas, textos y
 * fotos). Medido cuadro a cuadro sobre la referencia: 4:5 y 11,7 s. Los textos van en español y las
 * fotos son de ejemplo; se cambian en «Contenido».
 */
import type { ColorKeys, FxKeys } from './fxanim.ts'
import type { Item } from './connected.ts'
import type { Keyframe, KeyEase } from './keyframes.ts'
import { GLASS_BLUR } from './glass.ts'
import { key, layer, shape, text } from './layered.ts'
import type { MotionPlan } from './motionplans.ts'
import type { Shape } from './shapes.ts'
import type { Title } from './title.ts'

const SECONDS = 11.72
/** El cuadro mide 0,8 de ancho por cada 1 de alto: las formas se miden en altos. */
const WIDE = 0.8

const LIGHT = '#f3f3f3'
const PINK = '#fb5063'
const INK = '#111012'

interface Move {
  /** Segundos del video. */
  at: number
  x?: number
  y?: number
  zoom?: number
  rotate?: number
  opacity?: number
}

interface Extra {
  ease?: KeyEase
  fx?: Title['fx']
  fxKeys?: FxKeys
  colorKeys?: ColorKeys
}

export function planMusicPromo(): MotionPlan {
  const made: Item[] = []

  /** Pone una capa encima de las anteriores: va una pista por encima de las que coinciden en el tiempo. */
  const put = (name: string, title: Title, from: number, to: number, moves: Move[] = [], extra: Extra = {}) => {
    const lane = 1 + Math.max(0, ...made.filter((i) => i.at < to - 0.001 && i.at + i.to > from + 0.001).map((i) => i.lane))
    const keys: Keyframe[] = moves.map(({ at, ...change }) => key(at - from, change))
    const dressed = { ...title, ...(extra.fx ? { fx: extra.fx } : {}), ...(extra.fxKeys ? { fxKeys: extra.fxKeys } : {}), ...(extra.colorKeys ? { colorKeys: extra.colorKeys } : {}) }
    made.push(layer(name, dressed, from, to, lane, keys.length ? { keys, keyEase: extra.ease ?? 'smooth' } : {}))
  }

  const box = (width: number, height: number, x: number, y: number, color: string, more: Partial<Shape> = {}, look: Partial<Title> = {}) =>
    shape({ kind: 'rect', width, height, corner: 0, ...more }, x, y, color, look)
  const dot = (size: number, x: number, y: number, color: string, more: Partial<Shape> = {}, look: Partial<Title> = {}) =>
    shape({ kind: 'circle', width: size, height: size, ...more }, x, y, color, look)
  const words = (value: string, x: number, y: number, size: number, color: string, more: Partial<Title> = {}) =>
    text(value, x, y, size, color, { bold: true, ...more })

  // ---------- 1. Oscuro: el anillo se abre y entra la frase ----------

  put('Fondo oscuro', box(WIDE + 0.02, 1.02, 0.5, 0.5, '#060305'), 0, 1.9)
  put('Luz de la esquina', dot(0.62, 0.95, 0.95, '#451019'), 0, 1.9, [], { fx: { blur: 0.1 } })
  put('Luz de arriba', dot(0.4, 0.02, 0.03, '#2a0c12'), 0, 1.9, [], { fx: { blur: 0.09 } })
  put(
    'Anillo que se abre',
    dot(0.5, 0.5, 0.46, '#6b1c29', { fill: false, stroke: 0.085 }),
    0,
    0.6,
    [{ at: 0, zoom: 0.9 }, { at: 0.15, zoom: 1.75 }, { at: 0.35, zoom: 2.5 }, { at: 0.6, zoom: 3, opacity: 0 }],
    { fx: { blur: 0.022 }, ease: 'linear' },
  )

  // La frase crece despacio mientras está.
  const grow = (from: number, x: number, y: number, dx = -0.18): Move[] => {
    const centre = (value: number, scale: number) => (value - 0.5) * (scale - 1)
    return [
      { at: from, x: dx, zoom: 0.76, opacity: 0 },
      { at: from + 0.22, x: centre(x, 0.8), y: centre(y, 0.8), zoom: 0.8 },
      { at: 1.7, x: centre(x, 1.08), y: centre(y, 1.08), zoom: 1.08 },
    ]
  }
  const shine = { glow: { color: '#ffffff', size: 0.012, strength: 1 } }
  put('Frase: línea 1', words('Busca tu', 0.4, 0.445, 0.076, '#ffffff'), 0.4, 1.9, grow(0.4, 0.4, 0.445), { fx: shine, ease: 'linear' })
  put('Frase: línea 2', words('sonido ideal', 0.5, 0.545, 0.076, '#ffffff'), 0.5, 1.9, grow(0.5, 0.5, 0.545, 0.16), { fx: shine, ease: 'linear' })
  put(
    'Icono: cuadro',
    box(0.13, 0.13, 0.74, 0.445, PINK, { corner: 0.36, stroke: 0.006 }, { outline: '#ffffff' }),
    0.45,
    1.9,
    grow(0.45, 0.74, 0.445),
    { fx: { glow: { color: '#ff4d66', size: 0.03, strength: 2 } }, ease: 'linear' },
  )
  put('Icono: nota', words('♫', 0.74, 0.44, 0.09, '#ffffff'), 0.45, 1.9, grow(0.45, 0.74, 0.445), { ease: 'linear' })
  put('Punto que pasa', box(0.045, 0.014, 0.66, 0.72, '#ffffff', { corner: 1 }), 1.3, 1.46, [{ at: 1.3, x: 0.14, y: -0.07, zoom: 0.5 }, { at: 1.46, x: -0.06 }], { ease: 'linear' })

  // El fundido a claro tapa la frase.
  put('Fundido a claro', box(WIDE + 0.02, 1.02, 0.5, 0.5, LIGHT), 1.62, 1.9, [{ at: 1.62, opacity: 0 }, { at: 1.9, opacity: 1 }], { ease: 'speed' })

  // ---------- 2. Círculos rosas y el aviso de la canción ----------

  put('Fondo claro', box(WIDE + 0.02, 1.02, 0.5, 0.5, LIGHT), 1.9, 7.14)
  const pop = (from: number, until = 2.68): Move[] => [
    { at: from, zoom: 0.2, opacity: 0 },
    { at: from + 0.14, zoom: 0.92 },
    { at: from + 0.4, zoom: 1.02 },
    { at: until, zoom: 1.04 },
    { at: 2.86, zoom: 0.12, opacity: 0 },
  ]
  const rings: [name: string, size: number, color: string, from: number][] = [
    ['Círculo 1', 0.95, '#fb5e70', 1.9],
    ['Círculo 2', 0.8, '#fd8591', 1.96],
    ['Círculo 3', 0.65, '#fb6678', 2.02],
    ['Círculo 4', 0.48, '#fc7685', 2.08],
  ]
  for (const [name, size, color, from] of rings) put(name, dot(size, 0.5, 0.5, color), from, 2.86, pop(from))

  /** Lo de dentro del aviso encoge con los círculos. */
  const into = (x: number, y: number, from: number): Move[] => [
    { at: from, opacity: 0 },
    { at: from + 0.25 },
    { at: 2.7 },
    { at: 2.86, x: (x - 0.5) * (0.2 - 1), y: (y - 0.5) * (0.2 - 1), zoom: 0.2, opacity: 0 },
  ]
  put('Aviso: cristal', box(0.64, 0.148, 0.51, 0.5, '#ffffff2e', { corner: 0.55, stroke: 0.003 }, { outline: '#ffffff66', backdrop: GLASS_BLUR }), 1.9, 2.86, into(0.51, 0.5, 1.9))
  put('Aviso: foto', dot(0.1, 0.235, 0.498, '#7a4a4f', { photo: 'cara:c03' }), 1.94, 2.86, into(0.235, 0.498, 1.94))
  put('Aviso: artista', words('Artista invitado', 0.507, 0.468, 0.03, '#ffffff'), 2, 2.86, into(0.507, 0.468, 2))
  put('Aviso: canción', words('Volver a casa', 0.52, 0.515, 0.043, '#ffffff'), 2.08, 2.86, into(0.52, 0.515, 2.08))

  // Un parpadeo de ondas verdes, como un fallo de señal.
  const flash = [2.58, 2.68] as const
  put('Parpadeo: fondo', box(WIDE + 0.02, 1.02, 0.5, 0.5, '#129e8c'), ...flash)
  const swell = (offset: number): [number, number][] => [
    ...Array.from({ length: 13 }, (_, i): [number, number] => [i / 12 - 0.5, Math.sin(i * 0.9 + offset) * 0.28 - 0.18]),
    ...Array.from({ length: 13 }, (_, i): [number, number] => [0.5 - i / 12, Math.sin((12 - i) * 0.9 + offset) * 0.28 + 0.18]),
  ]
  for (const [k, y] of [0.22, 0.5, 0.78].entries())
    put(`Parpadeo: onda ${k + 1}`, shape({ kind: 'free', width: 0.84, height: 0.2, points: swell(k * 1.7), closed: true, smooth: true }, 0.5, y, '#0c7d70'), ...flash)
  put('Parpadeo: sombra', dot(0.3, 0.97, 0.01, '#050505'), ...flash, [], { fx: { blur: 0.008 } })
  put('Parpadeo: texto', words('Volver a casa', 0.45, 0.5, 0.062, '#0a1c1a'), ...flash, [{ at: 2.58, rotate: 9 }])

  // ---------- 3. «Siente cada golpe» ----------

  /** Sube un poco y encoge mientras está; al final se va hacia arriba. */
  const float = (x: number, y: number, from: number, pops = true): Move[] => [
    { at: from, zoom: pops ? 0.2 : 1.1, opacity: 0 },
    { at: from + 0.22, zoom: pops ? 1.18 : 1.05 },
    { at: from + 0.4, zoom: pops ? 1 : 1.04 },
    { at: 3.9, zoom: 0.97 },
    { at: 4.25, x: (x - 0.5) * -0.06, y: -0.05 + (y - 0.5) * -0.08, zoom: 0.93 },
  ]
  put('Golpe: frase', words('Siente cada golpe', 0.5, 0.497, 0.068, INK, { animIn: 'fade-word', animTime: 0.4 }), 2.86, 4.25, float(0.5, 0.497, 2.86, false), {
    colorKeys: { color: { keys: [[0.1, '#8c1f33'], [0.5, INK]] } },
  })
  put('Golpe: auriculares', words('🎧', 0.22, 0.385, 0.052, INK), 2.88, 4.25, float(0.22, 0.385, 2.88))
  put('Golpe: carita', words('😊', 0.19, 0.61, 0.078, INK), 2.96, 4.25, float(0.19, 0.61, 2.96))
  put('Golpe: nota', words('♫', 0.81, 0.612, 0.085, INK), 3.04, 4.25, float(0.81, 0.612, 3.04))
  put('Golpe: corazón', words('❤️‍🔥', 0.79, 0.385, 0.062, INK), 3.18, 4.25, float(0.79, 0.385, 3.18))

  // ---------- 4. Tres portadas que se turnan ----------

  const covers = ['muestra:sendero-bosque', 'muestra:carretera-otono', 'muestra:calle-cafeterias']
  const spots = { left: { x: 0.35, zoom: 0.9 }, centre: { x: 0.5, zoom: 1 }, right: { x: 0.66, zoom: 0.9 } }
  type Spot = keyof typeof spots
  const turn = (from: number, to: number, index: number, spot: Spot, previous?: Spot) => {
    const here = spots[spot]
    const before = previous ? spots[previous] : here
    const letter = 'ABC'[index]
    const sides = spot !== 'centre'
    const moves: Move[] = previous
      ? [{ at: from, x: before.x - here.x, zoom: before.zoom }, { at: from + 0.22, zoom: here.zoom }]
      : [{ at: from, y: 0.13, zoom: here.zoom * 0.88 }, { at: from + 0.45, zoom: here.zoom }]
    // La salida del grupo: encoge antes del rosa.
    if (to > 6.9) moves.push({ at: 6.8, zoom: here.zoom }, { at: to, x: (here.x - 0.5) * -0.2, zoom: here.zoom * 0.8 })
    const y = 0.45
    put(
      `Portada ${letter}: ${spot === 'centre' ? 'delante' : spot === 'left' ? 'izquierda' : 'derecha'}`,
      box(0.29, sides ? 0.34 : 0.375, here.x, y, '#2a2024', { corner: 0.14, photo: covers[index] }),
      from,
      to,
      moves,
      { ease: 'brake', fx: { shadow: { color: '#00000066', size: 0.022, x: 0, y: 0.045 }, ...(sides ? { blur: 0.006, brightness: -0.12 } : {}) } },
    )
  }
  // Cada turno: las de los lados primero, para que la de delante quede encima.
  turn(4.25, 5.06, 2, 'left')
  turn(4.25, 5.06, 1, 'right')
  turn(4.25, 5.06, 0, 'centre')
  turn(5.06, 6.06, 0, 'left', 'centre')
  turn(5.06, 6.06, 2, 'right', 'left')
  turn(5.06, 6.06, 1, 'centre', 'right')
  turn(6.06, 7.12, 1, 'left', 'centre')
  turn(6.06, 7.12, 0, 'right', 'left')
  turn(6.06, 7.12, 2, 'centre', 'right')
  put(
    'Portadas: frase',
    words('Entra en tu onda', 0.5, 0.81, 0.06, INK, { animIn: 'fade-word', animTime: 0.7 }),
    4.74,
    7.12,
    [{ at: 4.74, zoom: 1 }, { at: 6.8, zoom: 1 }, { at: 7.12, y: -0.04, zoom: 0.86 }],
    { colorKeys: { color: { keys: [[0.2, '#8c1f33'], [0.95, INK]] } }, fx: { shadow: { color: '#00000055', size: 0.008, x: 0, y: 0.006 } } },
  )

  // ---------- 5. «Tu mezcla está lista» ----------

  // El rosa baja desde arriba y lo tapa todo.
  put('Barrido rosa', box(WIDE + 0.04, 1.2, 0.5, 0.5, PINK), 6.9, 7.14, [{ at: 6.9, y: -1.1 }, { at: 7.14, y: 0 }], { ease: 'speed', fx: { blur: 0.03 } })
  put('Fondo claro: salida', box(WIDE + 0.02, 1.02, 0.5, 0.5, LIGHT), 7.14, 9.06)

  /** Todo baja un poco al entrar y, al final, encoge junto como una tarjeta. */
  const card = (x: number, y: number, slides = true): Move[] => {
    const shrunk = (at: number, scale: number, opacity = 1): Move => ({ at, x: (x - 0.5) * (scale - 1), y: (y - 0.5) * (scale - 1), zoom: scale, opacity })
    return [
      { at: 7.14, y: slides ? -0.09 : 0 },
      { at: 8, zoom: 1 },
      shrunk(8.3, 0.86),
      shrunk(8.9, 0.74),
      shrunk(9.06, 0.62, 0),
    ]
  }
  const jam = (name: string, title: Title, x: number, y: number, slides = true, extra: Extra = {}, from = 7.14) =>
    put(name, title, from, 9.06, card(x, y, slides), { ease: 'smooth', ...extra })
  jam('Mezcla: fondo', box(0.81, 1.01, 0.5, 0.5, '#fc4a60', { corner: 0.14, paint: 'angulo', color2: '#fd8790', angle: 250 }), 0.5, 0.5, false)
  for (const [name, size, x, y] of [['Mezcla: mancha 1', 0.26, 0.17, 0.16], ['Mezcla: mancha 2', 0.3, 0.2, 0.76], ['Mezcla: mancha 3', 0.24, 0.78, 0.24]] as const)
    jam(name, dot(size, x, y, '#ffffff4d'), x, y, false, { fx: { blur: 0.045 } })
  jam('Mezcla: saludo', words('¡A sonar, Alex!', 0.5, 0.3, 0.07, '#ffffff'), 0.5, 0.3)
  jam('Mezcla: aviso', words('Tu mezcla está lista', 0.5, 0.383, 0.043, '#ffffff', { bold: false }), 0.5, 0.383)
  jam('Mezcla: cristal', box(0.59, 0.148, 0.51, 0.527, '#ffffff1f', { corner: 0.5, stroke: 0.003 }, { outline: '#ffffff55', backdrop: GLASS_BLUR }), 0.51, 0.527)
  jam('Mezcla: botón', dot(0.075, 0.26, 0.527, '#ffffff'), 0.26, 0.527)
  jam('Mezcla: triángulo', shape({ kind: 'free', width: 0.026, height: 0.03, points: [[-0.4, -0.5], [0.5, 0], [-0.4, 0.5]], closed: true, smooth: false }, 0.265, 0.527, PINK), 0.265, 0.527)
  jam('Mezcla: escuchar', words('Escuchar', 0.43, 0.51, 0.036, '#ffffff'), 0.43, 0.51)
  jam('Mezcla: minutos', words('45 min', 0.405, 0.552, 0.027, '#ffffff', { bold: false }), 0.405, 0.552)
  put('Mezcla: barra', box(0.17, 0.011, 0.5, 0.9, '#ffffff', { corner: 1 }), 7.98, 9.06, [
    { at: 7.98, zoom: 0.2, opacity: 0 },
    { at: 8.3, y: -0.05, zoom: 1 },
    { at: 8.9, y: -0.1, zoom: 0.9 },
    { at: 9.06, y: -0.15, zoom: 0.7, opacity: 0 },
  ])

  // ---------- 6. «Revive cada momento» ----------

  put('Momento: fondo', box(WIDE + 0.02, 1.02, 0.5, 0.5, LIGHT), 9.06, 11.16)
  put('Momento: resplandor', box(1.1, 0.3, 0.5, 1.02, '#fb9aa8', { kind: 'circle' }), 9.06, 11.16, [], { fx: { blur: 0.07 } })
  put('Momento: frase', words('Revive cada momento', 0.5, 0.282, 0.059, INK), 9.06, 11.16, [
    { at: 9.06, y: -0.19, zoom: 1.12, opacity: 0.4 },
    { at: 9.2, y: -0.09, zoom: 1.04 },
    { at: 9.5, y: -0.025 },
    { at: 9.9, zoom: 1 },
    { at: 10.8, zoom: 1 },
    { at: 11.16, y: 0.02, zoom: 0.84 },
  ])
  const lift: Move[] = [
    { at: 9.06, y: -0.03, zoom: 1.12 },
    { at: 9.5, zoom: 1 },
    { at: 9.9, zoom: 1 },
    { at: 10.35, y: 0.015, zoom: 1.17 },
    { at: 10.8, y: 0.015, zoom: 1.17 },
    { at: 11.16, zoom: 0.98 },
  ]
  put('Momento: retrato', box(0.36, 0.42, 0.5, 0.635, '#0b0809', { corner: 0.2, photo: 'muestra:hombre-cafeteria' }), 9.06, 11.16, lift, {
    fx: { glow: { color: '#ff6e86', size: 0.022, strength: 2 } },
  })
  put('Momento: etiqueta', box(0.07, 0.02, 0.62, 0.46, '#ffffff', { corner: 1 }), 9.06, 10.2, [{ at: 9.06, y: -0.04, zoom: 1.12 }, { at: 9.5, zoom: 1 }, { at: 10.05 }, { at: 10.2, opacity: 0 }])

  // La onda late: sube y baja de tamaño, y se esconde mientras la foto crece.
  const heights = [0.45, 0.8, 0.3, 1, 0.6, 0.9, 0.35, 0.7, 0.4]
  const side = (sign: number) =>
    heights.flatMap((h, i): [number, number][] => {
      const left = -0.5 + i / heights.length
      const right = left + 0.4 / heights.length
      return [[left, 0], [left, (sign * h) / 2], [right, (sign * h) / 2], [right, 0]]
    })
  const wave = [...side(-1), ...side(1).reverse()]
  const beats: Move[] = []
  for (let t = 9.06, i = 0; t < 11.16; t = Math.round((t + 0.18) * 100) / 100, i++) {
    const hidden = t > 10.15 && t < 10.9
    beats.push({ at: t, y: hidden ? 0.1 : 0, zoom: i % 2 ? 0.72 : 1.05 })
  }
  put('Momento: onda', shape({ kind: 'free', width: 0.16, height: 0.085, points: wave, closed: true, smooth: false }, 0.5, 0.918, '#d9486a'), 9.06, 11.16, beats)

  // ---------- 7. «Escuchar ya» ----------

  put('Cierre: fondo', box(WIDE + 0.02, 1.02, 0.5, 0.5, '#1a1717'), 11.16, SECONDS)
  put('Cierre: llamada', words('Escuchar ya', 0.5, 0.485, 0.083, '#ff4d66'), 11.16, SECONDS, [{ at: 11.16, zoom: 1.14 }, { at: 11.45, zoom: 1 }], {
    ease: 'brake',
    fx: { glow: { color: '#ff4d66', size: 0.018, strength: 2 } },
    colorKeys: { color: { keys: [[0, '#ff4d66'], [0.45, '#ffffff']] } },
  })

  return { ratio: '4:5', seconds: SECONDS, items: made, sounds: [], original: 'Tu sonido' }
}
