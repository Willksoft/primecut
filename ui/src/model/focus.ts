/**
 * «Concentración»: el anuncio de una aplicación para concentrarse, recreado en capas a partir de lo
 * que se ve en la pantalla del video de referencia (16:9, 11,8 s). Cada cosa es una forma o un texto
 * con su nombre; los grupos que se mueven juntos siguen a una capa «Guía» invisible, como un objeto
 * nulo de After Effects. Los textos son los del original; las marcas, genéricas.
 */
import type { Item } from './connected.ts'
import type { Bezier, Keyframe, KeyEase } from './keyframes.ts'
import { key, layer, shape, text } from './layered.ts'
import type { MotionPlan } from './motionplans.ts'
import type { Shape } from './shapes.ts'
import type { Title } from './title.ts'

const SECONDS = 11.8
/** Ancho del cuadro en altos: las formas se miden en altos. */
const W = 16 / 9
const INK = '#e9e7f4'
const SOFT = '#a8a4bd'
/** Rápida al salir y muy suave al llegar. */
const GLIDE: Bezier = [0.16, 1, 0.3, 1]
const SNAP: Bezier = [0.87, 0, 0.13, 1]

interface Move {
  at: number
  x?: number
  y?: number
  zoom?: number
  opacity?: number
  curve?: Bezier
}

export function planFocus(): MotionPlan {
  const made: Item[] = []
  let links = 0

  /** Una capa encima de las anteriores que coincidan con ella en el tiempo. */
  const put = (name: string, title: Title, from: number, to: number, moves: Move[] = [], more: Partial<Item> = {}, ease: KeyEase = 'smooth') => {
    const lane = 1 + Math.max(0, ...made.filter((i) => i.at < to - 0.001 && i.at + i.to > from + 0.001).map((i) => i.lane))
    const keys: Keyframe[] = moves.map(({ at, curve, ...change }) => ({ ...key(at - from, change), ...(curve ? { curve } : {}) }))
    const item = { ...layer(name, title, from, to, lane, keys.length ? { keys, keyEase: ease } : {}), ...more }
    made.push(item)
    return item
  }

  const box = (width: number, height: number, x: number, y: number, color: string, more: Partial<Shape> = {}, look: Partial<Title> = {}) =>
    shape({ kind: 'rect', width, height, corner: 0, ...more }, x, y, color, look)
  const dot = (size: number, x: number, y: number, color: string, more: Partial<Shape> = {}, look: Partial<Title> = {}) =>
    shape({ kind: 'circle', width: size, height: size, ...more }, x, y, color, look)
  const words = (value: string, x: number, y: number, size: number, color = INK, more: Partial<Title> = {}) => text(value, x, y, size, color, more)
  const glow = (color: string, size = 0.012, strength = 1) => ({ fx: { glow: { color, size, strength } } })
  const blur = (value: number) => ({ fx: { blur: value } })

  /** Una guía invisible con sus movimientos: lo que la siga se mueve con ella. */
  const guide = (name: string, from: number, to: number, moves: Move[], x = 0.5, y = 0.5) => {
    const link = ++links
    put(`Guía: ${name}`, box(0.01, 0.01, x, y, '#00000000'), from, to, moves, { link }, 'brake')
    const at = moves[0]
    return { follow: { link, x, y, zoom: 1, rotate: 0 }, start: at }
  }

  /** Lo que se turna (un número tras otro) va en la misma pista: nunca coinciden. */
  const turns = (list: [name: string, title: Title, from: number, to: number, moves?: Move[]][], more: Partial<Item> = {}) => {
    const first = put(list[0][0], list[0][1], list[0][2], list.at(-1)![3], list[0][4] ?? [], more)
    first.to = list[0][3] - list[0][2]
    for (const [name, title, from, to, moves = []] of list.slice(1)) {
      const keys = moves.map(({ at, curve, ...change }) => ({ ...key(at - from, change), ...(curve ? { curve } : {}) }))
      made.push({ ...layer(name, title, from, to, first.lane, keys.length ? { keys } : {}), ...more })
    }
  }

  // ---------- Fondo y luz de arriba, todo el anuncio ----------
  put('Fondo', box(W + 0.04, 1.04, 0.5, 0.5, '#0a0a0b'), 0, SECONDS)
  put('Luz de arriba', dot(1, 0.5, -0.28, '#8c86b8', { width: 1.3, height: 0.62 }, blur(0.12)), 0, SECONDS, [], { opacity: 0.18 })

  // ---------- 1. La gráfica en perspectiva ----------
  const chart = guide('gráfica inclinada', 0, 1.12, [
    { at: 0, y: 0.22, zoom: 0.86, curve: GLIDE },
    { at: 0.8, y: 0, zoom: 1, curve: SNAP },
    { at: 1.12, y: 0.12, zoom: 1.7 },
  ])
  /** De la tarjeta plana (u de -1 a 1, v de 0 a 1) al cuadro, más estrecha arriba. */
  const flat = (u: number, v: number): [number, number] => [0.5 + (u * (0.23 + 0.17 * v)), 0.25 + v * 0.78]
  /** Una o varias barras de la tarjeta, como una sola figura en perspectiva. */
  const quads = (name: string, list: [u1: number, u2: number, v1: number, v2: number][], color: string, from: number, more: Partial<Title> = {}) => {
    // Se recorren seguidas por su borde de abajo, como los dientes de una sola figura.
    const corners = list.flatMap(([u1, u2, v1, v2]) => [flat(u1, v2), flat(u1, v1), flat(u2, v1), flat(u2, v2)])
    const xs = corners.map((c) => c[0])
    const ys = corners.map((c) => c[1])
    const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
    const [cx, cy, w, h] = [(left + right) / 2, (top + bottom) / 2, right - left, bottom - top]
    const points = corners.map(([x, y]): [number, number] => [(x - cx) / w, (y - cy) / h])
    put(name, shape({ kind: 'free', width: w * W, height: h, points, closed: true, smooth: false }, cx, cy, color, more), from, 1.12, [], chart)
  }
  quads('Gráfica: tarjeta', [[-1, 1, 0, 1.05]], '#161618', 0.05)
  put('Gráfica: fecha', words('Friday 4 September', 0.43, 0.29, 0.022, SOFT), 0.1, 1.12, [], chart)
  put('Gráfica: horas', words('9h 15m', 0.4, 0.325, 0.042, INK, { bold: true }), 0.15, 1.12, [], chart)
  const grey = [0.3, 0.4, 0.28, 0.46, 0.62, 0.44, 0.34]
  const day = (i: number): [number, number, number, number] => [-0.72 + i * 0.21, -0.72 + i * 0.21 + 0.11, 0.25 - grey[i] * 0.14, 0.25]
  quads('Gráfica: días', [0, 1, 2, 3, 5, 6].map(day), '#55555c', 0.25)
  quads('Gráfica: día marcado', [day(4)], '#c9c9cf', 0.37)
  const small = [0.2, 0.55, 0.38, 0, 0.18, 0.34, 0.14, 0, 0.5, 0.78, 0.62, 0.9, 0.5, 0.66, 0.42, 0.56, 0.3, 0.46]
  const used = (wanted: (i: number) => boolean) =>
    small.flatMap((h, i): [number, number, number, number][] => (h && wanted(i) ? [[-0.82 + i * 0.095, -0.77 + i * 0.095, 0.74 - h * 0.26, 0.74]] : []))
  quads('Gráfica: uso por horas', used((i) => i !== 1 && i !== 11 && i < 9), '#1584c4', 0.45)
  quads('Gráfica: uso de la tarde', used((i) => i !== 11 && i >= 9), '#1584c4', 0.62)
  quads('Gráfica: picos', used((i) => i === 1 || i === 11), '#e09a1e', 0.72)

  // ---------- 2. Una barra que se llena ----------
  const week = guide('barras', 1.12, 2.12, [
    { at: 1.12, zoom: 1.25, curve: GLIDE },
    { at: 1.5, zoom: 1, curve: [0.4, 0, 0.6, 1] },
    { at: 2.12, zoom: 1.12 },
  ])
  const days: [letter: string, x: number, top: number][] = [['', 0.09, 0.3], ['W', 0.23, 0.38], ['T', 0.36, 0.32], ['F', 0.5, 0.25], ['S', 0.64, 0.3], ['S', 0.78, 0.36]]
  const BASE = 0.68
  days.forEach(([letter, x, top], i) => {
    put(`Barra ${i + 1}`, box(0.12, BASE - top, x, (BASE + top) / 2, '#2c2c30', { corner: 0.02 }), 1.12, 2.12, [], week)
    if (letter) put(`Barra ${i + 1}: día`, words(letter, x, 0.76, 0.05, '#6a6a72'), 1.12, 2.12, [], week)
  })
  put('Media: línea de rayas', shape({ kind: 'custom', width: 0.88 * W, height: 0.004, points: [[-0.5, 0], [0.5, 0]], fill: false, stroke: 0.005, dash: true, smooth: false }, 0.48, 0.36, '#cfcfd6'), 1.12, 2.12, [], week)
  put('Media: rótulo', words('avg', 0.95, 0.36, 0.045, '#8c8c96'), 1.12, 2.12, [], week)
  put('Barras: cero', words('0', 0.93, 0.66, 0.045, '#8c8c96'), 1.12, 2.12, [], week)
  put('Barras: horas', words('9h 15m', 0.16, 0.1, 0.09, INK, { italic: true }), 1.12, 1.62, [{ at: 1.12 }, { at: 1.62, opacity: 0, y: -0.05 }], week)
  // El relleno crece desde abajo: la forma sube a la vez que se alarga.
  const grow = (name: string, color: string, glowColor: string, low: number, high: number, from: number) =>
    put(name, box(0.12, low - high, 0.5, (low + high) / 2, color, { corner: 0.02 }, glow(glowColor, 0.03, 2)), from, 2.12, [
      { at: from, y: (low - high) / 2, zoom: 0.15, opacity: 0, curve: GLIDE },
      { at: from + 0.3, y: 0, zoom: 1, opacity: 1 },
    ], week)
  grow('Barra F: azul', '#10c4ee', '#0aa6e0', BASE, 0.42, 1.2)
  grow('Barra F: naranja', '#ffbe1a', '#ff8a1a', 0.42, 0.25, 1.6)
  put('Destello', box(0.13, 0.46, 0.5, 0.46, '#ffffff', { corner: 0.04 }, glow('#ffd9a8', 0.06, 3)), 1.92, 2.12, [{ at: 1.92, opacity: 0 }, { at: 2.02, opacity: 1 }, { at: 2.12, opacity: 0.4, zoom: 1.2 }], week)

  // ---------- 3. Los medidores ----------
  const around = (cx: number, r: number, from: number, to: number): [number, number][] =>
    Array.from({ length: 9 }, (_, i) => {
      const angle = ((from + ((to - from) * i) / 8) * Math.PI) / 180
      return [cx + Math.cos(angle) * r, Math.sin(angle) * r]
    })
  const crescent: [number, number][] = [...around(0, 0.5, 40, 320), ...around(0.24, 0.36, 275, 85).slice(1, -1)]
  /** Un medidor: aro apagado, arco encendido, dibujo y número que sube. */
  const meter = (name: string, sign: string, steps: [number, string][], from: number, to: number, x: number, moves: Move[], more: Partial<Item>) => {
    const [w, h] = [0.31, 0.19]
    put(`${name}: aro`, box(w, h, x, 0.48, '#141416', { corner: 1, stroke: 0.008 }, { outline: '#33333a' }), from, to, moves, more)
    // El arco: tres cuartos del contorno, encendido.
    const r = h / 2
    const half = w / 2 - r
    const arc: [number, number][] = []
    for (let i = 0; i <= 10; i++) arc.push([half + Math.cos(-Math.PI / 2 + (Math.PI * i) / 10) * r, Math.sin(-Math.PI / 2 + (Math.PI * i) / 10) * r])
    for (let i = 0; i <= 6; i++) arc.push([half - (w - 2 * r) * (i / 6), r])
    const points = arc.map(([px, py]): [number, number] => [px / w, py / h])
    put(`${name}: arco`, shape({ kind: 'custom', width: w, height: h, points, fill: false, stroke: 0.009, smooth: false }, x, 0.48, '#eceaff', glow('#b9b2ff', 0.016, 2)), from + 0.05, to, moves, more)
    const drawing = sign === 'luna' ? shape({ kind: 'free', width: 0.05, height: 0.05, points: crescent, closed: true, smooth: true }, x - 0.034, 0.48, '#d6d2f4') : words(sign, x - 0.032, 0.48, 0.066, '#d6d2f4')
    put(`${name}: dibujo`, drawing, from, to, moves, more)
    turns(steps.map(([at, value], i) => [`${name}: número ${value}`, words(value, x + 0.022, 0.482, 0.062, INK), at, steps[i + 1]?.[0] ?? to]), more)
  }
  // El de «Sleep» entra solo y grande, y luego se aparta para los otros dos.
  const first = guide('medidor solo', 2.12, 3.2, [
    { at: 2.12, zoom: 0.8, curve: GLIDE },
    { at: 3.05, zoom: 1.5, curve: SNAP },
    { at: 3.2, zoom: 1.45 },
  ])
  meter('Sleep', 'luna', [[2.12, '1'], [2.36, '14'], [2.55, '46'], [2.76, '63'], [2.96, '67']], 2.12, 3.2, 0.5, [], first)
  put('Sleep: nombre', words('Sleep', 0.5, 0.64, 0.045, INK), 2.34, 3.2, [], first)

  const three = guide('tres medidores', 3.2, 5.2, [
    { at: 3.2, zoom: 1.15, curve: GLIDE },
    { at: 3.7, zoom: 1, curve: SNAP },
    { at: 4.2, y: 0, curve: GLIDE },
    { at: 4.7, y: 0.47, zoom: 1.14 },
  ])
  const trio: [string, string, string, number, [number, string][], number][] = [
    ['Sleep 2', 'luna', 'Sleep', 0.247, [[3.2, '67']], 3.2],
    ['Focus', '⧗', 'Focus', 0.5, [[3.36, '2'], [3.55, '14'], [3.75, '36'], [3.95, '43']], 3.36],
    ['Rest', '♣', 'Rest', 0.753, [[3.58, '1'], [3.78, '11'], [3.95, '27'], [4.15, '33']], 3.58],
  ]
  for (const [name, sign, label, x, steps, from] of trio) {
    meter(name, sign, steps, from, 5.2, x, [], three)
    put(`${name}: nombre`, words(label, x, 0.66, 0.04, INK), from + 0.12, 5.2, [], three)
  }

  // ---------- 4. La llave y la puntuación ----------
  const brace: [number, number][] = [[-0.5, 0.5], [-0.485, 0.02], [-0.44, -0.1], [-0.06, -0.1], [-0.012, -0.18], [0, -0.5], [0.012, -0.18], [0.06, -0.1], [0.44, -0.1], [0.485, 0.02], [0.5, 0.5]]
  const rise = (from: number): Move[] => [{ at: from, y: 0.18, opacity: 0, curve: GLIDE }, { at: from + 0.45, y: 0, opacity: 1 }]
  put('Llave', shape({ kind: 'custom', width: 1.15, height: 0.12, points: brace, fill: false, stroke: 0.008, smooth: true }, 0.5, 0.72, '#eceaff', glow('#b9b2ff', 0.016, 2)), 4.18, 5.2, rise(4.18))
  put('Palito de la llave', box(0.006, 0.09, 0.5, 0.76, '#eceaff', { corner: 1 }, glow('#b9b2ff', 0.014, 2)), 4.22, 5.2, rise(4.22))
  // La puntuación sube entera: sus capas siguen a una guía.
  const climb = guide('puntuación', 4.24, 5.2, [{ at: 4.24, y: 0.18, curve: GLIDE }, { at: 4.7, y: 0 }])
  put('Score: título', words('Score', 0.5, 0.3, 0.07, '#c9c6dc'), 4.24, 5.2, [{ at: 4.24, opacity: 0 }, { at: 4.55, opacity: 1 }], climb)
  const score: [number, string][] = [[4.26, '6'], [4.36, '25'], [4.52, '42'], [4.72, '47']]
  turns(score.map(([at, value], i) => [`Score: ${value}`, words(value, 0.482, 0.48, 0.215, '#ffffff', { gradient: ['#ffffff', '#8f88b0'] }), at, score[i + 1]?.[0] ?? 5.2]), climb)
  put('Score: flecha', shape({ kind: 'free', width: 0.065, height: 0.055, points: [[0, -0.5], [0.5, 0.5], [-0.5, 0.5]], closed: true, smooth: false }, 0.61, 0.485, '#c9c4e6'), 4.34, 5.2, [], climb)

  // ---------- 5. La aplicación que distrae, y el candado ----------
  const drop = guide('aplicación', 5.2, 7.3, [
    { at: 5.2, y: -0.46, zoom: 0.85, curve: GLIDE },
    { at: 5.75, y: -0.02, zoom: 1, curve: [0.4, 0, 0.6, 1] },
    { at: 6.2, y: 0.02, zoom: 1.05, curve: GLIDE },
    { at: 6.85, y: 0.04, zoom: 1.95, curve: [0.4, 0, 0.6, 1] },
    { at: 7.3, y: -0.01, zoom: 1.8 },
  ])
  put('Resplandor rojo', dot(0.62, 0.5, 0.5, '#8c0f22', {}, blur(0.09)), 6.55, 7.3, [{ at: 6.55, opacity: 0 }, { at: 6.9, opacity: 0.62 }], drop)
  put('Luz de la aplicación', dot(0.5, 0.5, 0.46, '#3a3a40', {}, blur(0.09)), 5.2, 6.4, [{ at: 5.2, opacity: 0.4 }, { at: 5.9, opacity: 1 }, { at: 6.4, opacity: 0 }], drop)
  put('Aplicación: cuadro', box(0.27, 0.27, 0.5, 0.48, '#050506', { corner: 0.34, stroke: 0.004 }, { outline: '#202024' }), 5.2, 7.3, [], drop)
  put('Aplicación: reflejo azul', words('▶', 0.492, 0.478, 0.13, '#35e0e8'), 5.2, 6.25, [], drop)
  put('Aplicación: reflejo rosa', words('▶', 0.508, 0.486, 0.13, '#ff3d6e'), 5.2, 6.25, [], drop)
  put('Aplicación: dibujo', words('▶', 0.5, 0.482, 0.13, '#ffffff'), 5.2, 6.25, [], drop)
  put('Aplicación: apagada', words('▶', 0.5, 0.482, 0.13, '#7a8a90', blur(0.016)), 6.25, 7.3, [{ at: 6.25, opacity: 0.8 }, { at: 7.3, opacity: 0.35 }], drop)
  put('Arco de entrada', shape({ kind: 'custom', width: 0.34, height: 0.34, points: [[-0.5, 0.1], [-0.45, -0.25], [-0.22, -0.45], [0.05, -0.5]], fill: false, stroke: 0.006, smooth: true }, 0.5, 0.48, '#ffffff', glow('#ffffff', 0.012, 2)), 5.42, 5.75, [{ at: 5.42, opacity: 0 }, { at: 5.55 }, { at: 5.75, opacity: 0 }], drop)
  put('Gota de luz', box(0.012, 0.045, 0.5, 0.24, '#ffffff', { corner: 1 }, glow('#ffffff', 0.04, 3)), 5.7, 6.2, [{ at: 5.7, y: -0.06, opacity: 0, curve: GLIDE }, { at: 6.05, y: 0.02, opacity: 1 }, { at: 6.2, y: 0.12, opacity: 0 }], drop)
  // Los cuadraditos del bloqueo, en un anillo que se abre: una figura por color.
  for (const [name, color, wanted] of [['Píxeles grises', '#3c3c44', (i: number) => i % 5 !== 0], ['Píxeles rojos', '#6a2440', (i: number) => i % 5 === 0]] as const) {
    const side = 0.026
    const cells = Array.from({ length: 40 }, (_, i) => i)
      .filter(wanted)
      .map((i): [number, number] => {
        const angle = i * 2.39996
        const reach = 0.14 + ((i * 0.618) % 1) * 0.18
        return [Math.cos(angle) * reach * 1.35, Math.sin(angle) * reach]
      })
    // Cada cuadrado se visita desde el centro: los trazos de ida y vuelta no tienen área.
    const points = cells.flatMap(([x, y]): [number, number][] => [[0, 0], [x, y], [x + side, y], [x + side, y + side], [x, y + side], [x, y], [0, 0]])
    put(name, shape({ kind: 'free', width: 1, height: 1, points: points.map(([x, y]): [number, number] => [x, y]), closed: true, smooth: false }, 0.5, 0.49, color), 6.14, 6.42, [
      { at: 6.14, zoom: 0.55, opacity: 0, curve: GLIDE },
      { at: 6.24, zoom: 0.9, opacity: 1 },
      { at: 6.42, zoom: 1.3, opacity: 0 },
    ])
  }
  const arch: [number, number][] = [[-0.5, 0.5], [-0.5, -0.1], [-0.36, -0.42], [0, -0.5], [0.36, -0.42], [0.5, -0.1], [0.5, 0.5]]
  put('Candado: arco', shape({ kind: 'custom', width: 0.07, height: 0.08, points: arch, fill: false, stroke: 0.019, smooth: false }, 0.5, 0.448, '#f4f4f6'), 6.22, 7.3, [
    { at: 6.22, x: 0.018, y: -0.025, opacity: 0, curve: GLIDE },
    { at: 6.45, x: 0.018, y: -0.025, opacity: 1, curve: SNAP },
    { at: 6.75 },
  ], drop)
  put('Candado: cuerpo', box(0.115, 0.09, 0.5, 0.515, '#f4f4f6', { corner: 0.22 }, glow('#ffffff', 0.01, 1)), 6.22, 7.3, [{ at: 6.22, zoom: 0.5, opacity: 0, curve: [0.34, 1.56, 0.64, 1] }, { at: 6.5, zoom: 1, opacity: 1 }], drop)

  // ---------- 6. Las aplicaciones bloqueadas y las reglas ----------
  const rules = guide('reglas', 7.3, 8.36, [
    { at: 7.3, y: 0.24, zoom: 1.75, curve: GLIDE },
    { at: 7.75, y: 0, zoom: 1, curve: [0.4, 0, 0.6, 1] },
    { at: 8.36, y: -0.02, zoom: 0.96 },
  ])
  put('Reglas: encabezado', words('Blocked Apps', 0.48, 0.115, 0.048, INK, { bold: true }), 7.3, 8.36, [], rules)
  put('Reglas: cuadro del candado', box(0.18, 0.18, 0.43, 0.29, '#141418', { corner: 0.3, stroke: 0.006 }, { outline: '#cfc8ff', ...glow('#9d92ff', 0.018, 2) }), 7.32, 8.36, [], rules)
  put('Reglas: arco', shape({ kind: 'custom', width: 0.032, height: 0.036, points: arch, fill: false, stroke: 0.009, smooth: false }, 0.43, 0.27, INK), 7.34, 8.36, [], rules)
  put('Reglas: candado', box(0.052, 0.04, 0.43, 0.303, INK, { corner: 0.22 }), 7.34, 8.36, [], rules)
  put('Reglas: Unblock', words('Unblock', 0.43, 0.445, 0.036, '#c9c1f4'), 7.38, 8.36, [], rules)
  put('Reglas: título', words('Rules  ›', 0.43, 0.58, 0.044, INK, { bold: true }), 7.44, 8.36, [], rules)
  put('Regla: tarjeta', box(0.5, 0.52, 0.52, 0.91, '#151517', { corner: 0.24, stroke: 0.003 }, { outline: '#26262b' }), 7.5, 8.36, [{ at: 7.5, y: 0.12, opacity: 0, curve: GLIDE }, { at: 7.8, y: 0, opacity: 1 }], rules)
  put('Regla: calendario', box(0.062, 0.058, 0.445, 0.72, '#00000000', { corner: 0.2, stroke: 0.007 }, { outline: '#c9c6dc' }), 7.56, 8.36, [], rules)
  put('Regla: flecha', words('→', 0.5, 0.72, 0.05, SOFT), 7.6, 8.36, [], rules)
  put('Regla: escudo', shape({ kind: 'free', width: 0.058, height: 0.066, points: [[0, -0.5], [0.46, -0.3], [0.4, 0.18], [0, 0.5], [-0.4, 0.18], [-0.46, -0.3]], closed: true, smooth: false }, 0.55, 0.72, '#b9b2e8'), 7.62, 8.36, [], rules)
  put('Regla: etiqueta', box(0.16, 0.052, 0.455, 0.845, '#2c2c34', { corner: 1 }), 7.68, 8.36, [], rules)
  put('Regla: quedan', words('7h left', 0.455, 0.847, 0.028, INK), 7.68, 8.36, [], rules)
  put('Regla: nombre', words('Work Time', 0.47, 0.915, 0.036, INK), 7.72, 8.36, [], rules)
  put('Regla: detalle', words('Block  ▶', 0.455, 0.97, 0.034, SOFT), 7.76, 8.36, [], rules)

  // ---------- 7. El botón ----------
  const press = guide('botón', 8.36, 9.0, [
    { at: 8.36, zoom: 0.86, curve: GLIDE },
    { at: 8.7, zoom: 1, curve: [0.4, 0, 0.6, 1] },
    { at: 9.0, zoom: 1.04 },
  ], 0.5, 0.57)
  put('Botón: cuerpo', box(1.5, 0.23, 0.5, 0.57, '#17171c', { corner: 1, paint: 'angulo', color2: '#6a628c', angle: 90, stroke: 0.003 }, { outline: '#4a4660' }), 8.36, 9, [], press)
  put('Botón: resplandor', box(0.85, 0.12, 0.5, 0.64, '#8f86c8', { kind: 'circle' }, blur(0.04)), 8.36, 8.62, [{ at: 8.36, opacity: 1 }, { at: 8.62, opacity: 0 }], press)
  put('Botón: texto', words('▶  Start', 0.5, 0.57, 0.062, '#ffffff'), 8.46, 9, [], press)

  // ---------- 8. El cierre ----------
  const intro: Move[] = [{ at: 9.02, zoom: 1.3, opacity: 0, curve: GLIDE }, { at: 9.4, zoom: 1, opacity: 1, curve: [0.4, 0, 0.6, 1] }, { at: 10.3, zoom: 1.03 }]
  put('Marca: aro', dot(0.125, 0.352, 0.57, '#00000000', { fill: false, stroke: 0.028 }, { outline: '#ffffff' }), 9.02, 10.3, intro)
  put('Marca: nombre', words('Tu App', 0.558, 0.575, 0.15, '#ffffff', { bold: true }), 9.02, 10.3, intro)
  put('Marca: entrada borrosa', dot(0.16, 0.5, 0.57, '#ffffff', {}, blur(0.035)), 8.96, 9.16, [{ at: 8.96, zoom: 0.4, opacity: 0.9 }, { at: 9.16, zoom: 1.6, opacity: 0 }])
  put('Firma', words('tumarca.com', 0.5, 0.605, 0.04, '#6d6d74'), 10.34, SECONDS, [{ at: 10.34 }, { at: 11.4 }, { at: SECONDS, opacity: 0 }])

  return { ratio: '16:9', seconds: SECONDS, items: made, sounds: [], original: 'Concentración' }
}
