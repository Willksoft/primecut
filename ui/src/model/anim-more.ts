/**
 * Muchas más animaciones de texto. Como las de anim.ts: dicen cómo está cada pieza y,
 * al llegar (p = 1), queda en su sitio. La salida es la entrada al revés.
 */
import type { State, Unit } from './anim.ts'

export interface MoreEffect {
  group: string
  id: string
  name: string
  step?: boolean
  at: (p: number, n: number) => Partial<State>
}

export interface MoreLoop {
  id: string
  name: string
  unit: Unit
  at: (seconds: number, index: number) => Partial<State>
}

const TURN = Math.PI * 2
const ease = (p: number) => 1 - (1 - p) ** 3
const back = (p: number) => 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2
const elastic = (p: number) => (p <= 0 ? 0 : p >= 1 ? 1 : 2 ** (-9 * p) * Math.sin((p * 9 - 0.75) * (TURN / 3)) + 1)
function bounce(p: number): number {
  const k = 7.5625
  if (p < 1 / 2.75) return k * p * p
  if (p < 2 / 2.75) return k * (p -= 1.5 / 2.75) * p + 0.75
  if (p < 2.5 / 2.75) return k * (p -= 2.25 / 2.75) * p + 0.9375
  return k * (p -= 2.625 / 2.75) * p + 0.984375
}
const noise = (seed: number) => (((Math.sin(seed * 127.1 + 311.7) * 43758.5453) % 1) + 1) % 1 * 2 - 1
const shows = (p: number) => Math.min(1, p * 1.6)
/** Lo que falta por llegar, de 1 a 0. */
const left = (p: number) => 1 - ease(p)
/** Evita un tamaño exactamente cero, que no se puede dibujar. */
const size = (v: number) => (Math.abs(v) < 0.001 ? 0.001 : v)

const SIDES: [id: string, name: string, x: number, y: number][] = [
  ['up', '↑', 0, 1.2], ['down', '↓', 0, -1.2], ['left', '→', -3, 0], ['right', '←', 3, 0],
  ['upleft', '↗', -2, 1.2], ['upright', '↖', 2, 1.2], ['downleft', '↘', -2, -1.2], ['downright', '↙', 2, -1.2],
]
const DIAGONALS = SIDES.slice(4)

/** Cada familia, en las ocho direcciones. */
const FAMILIES: [group: string, id: string, name: string, at: (p: number, x: number, y: number) => Partial<State>][] = [
  ['Entrar girando', 'turnin', 'Gira y entra', (p, x, y) => ({ alpha: shows(p), x: x * left(p), y: y * left(p), rotate: (x >= 0 ? 1 : -1) * 1.6 * left(p) })],
  ['Entrar creciendo', 'growin', 'Crece y entra', (p, x, y) => ({ alpha: shows(p), x: x * left(p), y: y * left(p), scale: size(0.15 + 0.85 * back(p)) })],
  ['Entrar encogiendo', 'shrinkin', 'Encoge y entra', (p, x, y) => ({ alpha: shows(p), x: x * left(p), y: y * left(p), scale: 1 + 1.6 * left(p) })],
  ['Derrapes', 'skid', 'Derrapa', (p, x, y) => ({ alpha: shows(p), x: x * 1.4 * (1 - back(p)), y: y * left(p), skew: (x > 0 ? 1 : -1) * 0.8 * left(p) })],
  ['Estirones', 'stretchin', 'Se estira', (p, x, y) => ({ alpha: shows(p), x: x * left(p), y: y * left(p), stretch: 1 + (x ? 1.8 : 0) * left(p), tall: 1 + (x ? 0 : 1.8) * left(p) })],
  ['Voltear al entrar', 'flipin', 'Voltea y entra', (p, x, y) => ({ alpha: shows(p), x: x * left(p), y: y * left(p), ...(x ? { stretch: size(Math.cos(left(p) * Math.PI)) } : { tall: size(Math.cos(left(p) * Math.PI)) }) })],
  ['Desde muy lejos', 'far', 'Desde lejos', (p, x, y) => ({ alpha: shows(p), x: x * 3 * left(p), y: y * 3 * left(p), blur: 0.9 * (1 - p), scale: 1 + left(p) })],
]

const fromFamilies: MoreEffect[] = FAMILIES.flatMap(([group, prefix, label, at]) =>
  SIDES.map(([id, arrow, x, y]): MoreEffect => ({ group, id: `${prefix}-${id}`, name: `${label} ${arrow}`, at: (p) => at(p, x, y) })),
)

const SIZES: [id: string, name: string, from: number][] = [['tiny', 'Nace', 0], ['small', 'Pequeño', 0.5], ['big', 'Grande', 2.2], ['huge', 'Gigante', 4.5]]
const TURNS: [id: string, name: string, angle: number][] = [
  ['q', 'un cuarto ↻', Math.PI / 2], ['qq', 'un cuarto ↺', -Math.PI / 2], ['h', 'media vuelta ↻', Math.PI], ['hh', 'media vuelta ↺', -Math.PI],
  ['f', 'una vuelta ↻', TURN], ['ff', 'una vuelta ↺', -TURN],
]
const zoomTurns: MoreEffect[] = SIZES.flatMap(([sid, sname, from]) =>
  TURNS.map(([tid, tname, angle]): MoreEffect => ({
    group: 'Zoom con giro',
    id: `zt-${sid}-${tid}`,
    name: `${sname}, ${tname}`,
    at: (p) => ({ alpha: shows(p), scale: size(from + (1 - from) * ease(p)), rotate: -angle * left(p) }),
  })),
)

const REVEALS: [id: string, name: string, at: (p: number) => Partial<State>][] = [
  ['grow', 'creciendo', (p) => ({ scale: 0.4 + 0.6 * ease(p) })],
  ['shrink', 'encogiendo', (p) => ({ scale: 1.8 - 0.8 * ease(p) })],
  ['skew', 'inclinado', (p) => ({ skew: 0.8 * left(p) })],
  ['wide', 'ensanchando', (p) => ({ stretch: 1.7 - 0.7 * ease(p) })],
  ['slidex', 'deslizando', (p) => ({ x: -1.5 * left(p) })],
  ['blurry', 'desde borroso', (p) => ({ blur: (1 - p) * 0.9 })],
  ['flicker', 'parpadeando', (p) => ({ alpha: p >= 1 ? 1 : Math.floor(p * 14) % 2 ? 1 : 0.15 })],
]
const reveals: MoreEffect[] = REVEALS.flatMap(([id, name, at]): MoreEffect[] => [
  { group: 'Asomar con estilo', id: `wipe-${id}`, name: `Barrido ${name}`, at: (p) => ({ wipe: p, ...at(p) }) },
  { group: 'Asomar con estilo', id: `rise-${id}`, name: `Asoma ${name}`, at: (p) => ({ rise: ease(p), ...at(p) }) },
])

const flickers: MoreEffect[] = (
  [
    ['strobeslow', 'Estrobo lento', (p) => (p >= 1 ? 1 : Math.floor(p * 6) % 2)],
    ['strobefast', 'Estrobo rápido', (p) => (p >= 1 ? 1 : Math.floor(p * 24) % 2)],
    ['triple', 'Triple parpadeo', (p) => (p >= 1 || p > 0.75 ? 1 : (p * 4) % 1 < 0.5 ? 1 : 0)],
    ['spark', 'Chispazo', (p, n) => (p >= 1 ? 1 : noise(n + Math.floor(p * 30)) > 0.6 - p * 1.6 ? 1 : 0)],
    ['dim', 'Enciende a medias', (p) => (p >= 1 ? 1 : p < 0.5 ? 0.25 : p < 0.65 ? 0 : p < 0.8 ? 0.7 : 0.4)],
    ['morse', 'Señal morse', (p) => (p >= 1 ? 1 : '1101011100101111'[Math.floor(p * 16)] === '1' ? 1 : 0)],
  ] as [string, string, (p: number, n: number) => number][]
).map(([id, name, alpha]): MoreEffect => ({ group: 'Parpadeos', id, name, at: (p, n) => ({ alpha: alpha(p, n) }) }))

const chaos: MoreEffect[] = (
  [
    ['burst', 'Estallido', (p, n) => ({ x: noise(n) * 8 * left(p), y: noise(n + 7) * 6 * left(p) })],
    ['nudge', 'Acomodarse', (p, n) => ({ x: noise(n) * 0.8 * left(p), y: noise(n + 7) * 0.8 * left(p) })],
    ['tumble', 'Revueltas', (p, n) => ({ x: noise(n) * 2 * left(p), y: noise(n + 7) * 2 * left(p), rotate: noise(n + 3) * 6 * left(p) })],
    ['fog', 'Salen de la niebla', (p, n) => ({ x: noise(n) * left(p), blur: (1 - p) * (1 + Math.abs(noise(n + 2))) })],
    ['rainin', 'Llueven', (p, n) => ({ y: -(2 + Math.abs(noise(n)) * 4) * (1 - bounce(p)) })],
    ['bubble', 'Suben como burbujas', (p, n) => ({ y: (2 + Math.abs(noise(n)) * 3) * left(p), x: Math.sin(p * 9 + n) * 0.5 * (1 - p) })],
    ['vortex', 'Vórtice', (p, n) => ({ x: Math.cos(n + p * 7) * 5 * left(p), y: Math.sin(n + p * 7) * 3 * left(p), rotate: 4 * left(p), scale: size(ease(p)) })],
    ['columns', 'En columnas', (p, n) => ({ y: (noise(n) > 0 ? 4 : -4) * left(p) })],
    ['rows', 'En filas', (p, n) => ({ x: (noise(n) > 0 ? 7 : -7) * left(p) })],
    ['popcorn', 'Palomitas', (p, n) => ({ y: -Math.sin(p * Math.PI) * (1 + Math.abs(noise(n)) * 2), scale: size(back(p)) })],
    ['zoomrand', 'Cada una a su tamaño', (p, n) => ({ scale: size(1 + noise(n) * 0.9 * left(p)) })],
    ['wobblein', 'Temblando de lado', (p, n) => ({ rotate: Math.sin(p * 30 + n) * 0.6 * (1 - p), x: Math.sin(p * 24 + n) * 0.3 * (1 - p) })],
  ] as [string, string, (p: number, n: number) => Partial<State>][]
).map(([id, name, at]): MoreEffect => ({ group: 'Caos y partículas', id, name, at: (p, n) => ({ alpha: shows(p), ...at(p, n) }) }))

const PATHS: [id: string, name: string, at: (p: number) => Partial<State>][] = [
  ['zigzag', 'Zigzag', (p) => ({ x: -3 * left(p), y: (Math.abs(((p * 4) % 2) - 1) - 0.5) * 2 * (1 - p) })],
  ['zigzagr', 'Zigzag desde la derecha', (p) => ({ x: 3 * left(p), y: (Math.abs(((p * 4) % 2) - 1) - 0.5) * 2 * (1 - p) })],
  ['loopl', 'Rizo', (p) => ({ x: -3 * left(p) + Math.sin(p * TURN) * 0.8 * (1 - p), y: (Math.cos(p * TURN) - 1) * 0.8 * (1 - p) })],
  ['loopr', 'Rizo desde la derecha', (p) => ({ x: 3 * left(p) - Math.sin(p * TURN) * 0.8 * (1 - p), y: (Math.cos(p * TURN) - 1) * 0.8 * (1 - p) })],
  ['serpent', 'Serpiente', (p) => ({ x: -4 * left(p), y: Math.sin(p * 12) * (1 - p) })],
  ['serpentv', 'Serpiente vertical', (p) => ({ y: 3 * left(p), x: Math.sin(p * 12) * (1 - p) })],
  ['widespiral', 'Espiral amplia', (p) => ({ x: Math.cos(p * 9) * 6 * left(p), y: Math.sin(p * 9) * 6 * left(p) })],
  ['tightspiral', 'Espiral cerrada', (p) => ({ x: Math.cos(p * 16) * 1.5 * left(p), y: Math.sin(p * 16) * 1.5 * left(p) })],
  ['boomerang', 'Búmeran', (p) => ({ x: -Math.sin(p * Math.PI) * 4 * (1 - p), rotate: Math.sin(p * Math.PI) * 3 })],
  ['catapult', 'Catapulta', (p) => ({ x: -4 * left(p), y: -Math.sin(p * Math.PI) * 3, rotate: -2 * left(p) })],
  ['dive', 'Picado', (p) => ({ y: -4 * (1 - back(p)), scale: 1 + left(p), rotate: 0.4 * left(p) })],
  ['liftoff', 'Despegue', (p) => ({ y: 5 * (1 - back(p)), stretch: 1 - 0.4 * (1 - p), tall: 1 + 0.8 * (1 - p) })],
]
const paths: MoreEffect[] = PATHS.map(([id, name, at]): MoreEffect => ({ group: 'Recorridos', id: `path-${id}`, name, at: (p) => ({ alpha: shows(p), ...at(p) }) }))

const SPRINGS: [id: string, name: string, curve: (p: number) => number][] = [['back', 'Se pasa', back], ['elastic', 'Muelle', elastic], ['bounce', 'Bota', bounce]]
const springs: MoreEffect[] = SPRINGS.flatMap(([sid, sname, curve]) =>
  DIAGONALS.map(([id, arrow, x, y]): MoreEffect => ({ group: 'Rebote en diagonal', id: `diag-${sid}-${id}`, name: `${sname} en diagonal ${arrow}`, at: (p) => ({ alpha: shows(p), x: x * (1 - curve(p)), y: y * (1 - curve(p)) }) })),
)

const folds: MoreEffect[] = SIDES.map(([id, arrow, x, y]): MoreEffect => ({
  group: 'Pliegues',
  id: `fold-${id}`,
  name: `Se despliega ${arrow}`,
  at: (p) => ({
    alpha: shows(p),
    stretch: size(x ? back(p) : 1),
    tall: size(y ? back(p) : 1),
    skew: x && y ? (x > 0 ? 0.7 : -0.7) * left(p) : 0,
    x: x * 0.3 * left(p),
    y: y * 0.3 * left(p),
  }),
}))

const decode: MoreEffect[] = (
  [
    ['up', 'subiendo', (p) => ({ y: 1.2 * left(p) })],
    ['side', 'desde un lado', (p) => ({ x: -2 * left(p) })],
    ['spin', 'girando', (p) => ({ rotate: -2 * left(p) })],
    ['blur', 'borroso', (p) => ({ blur: (1 - p) * 0.7 })],
    ['wipe', 'con barrido', (p) => ({ wipe: Math.min(1, p * 1.5) })],
    ['stretch', 'estirado', (p) => ({ stretch: 1 + left(p) })],
  ] as [string, string, (p: number) => Partial<State>][]
).map(([id, name, at]): MoreEffect => ({ group: 'Descifrar', id: `decode-${id}`, name: `Descifrar ${name}`, at: (p) => (p >= 1 ? {} : { scramble: true, ...at(p) }) }))

const typing: MoreEffect[] = (
  [
    ['pop', 'Teclas que saltan', (p) => ({ scale: size(back(p)) })],
    ['drop', 'Teclas que caen', (p) => ({ y: -1.5 * left(p) })],
    ['spin', 'Teclas que giran', (p) => ({ rotate: -3 * left(p) })],
    ['flash', 'Teclas con fogonazo', (p) => ({ scale: 1 + (p < 1 ? 0.8 * (1 - p) : 0) })],
  ] as [string, string, (p: number) => Partial<State>][]
).map(([id, name, at]): MoreEffect => ({ group: 'Máquina de escribir', id: `type-${id}`, name, at: (p) => ({ alpha: shows(p * 4), ...at(p) }) }))

export const MORE_EFFECTS: MoreEffect[] = [...fromFamilies, ...zoomTurns, ...reveals, ...flickers, ...chaos, ...paths, ...springs, ...folds, ...decode, ...typing]

// ---------- Bucles ----------

const wave = (t: number, speed: number, i: number) => Math.sin(t * speed * TURN - i * 0.55)

const WAVES: [id: string, name: string, at: (s: number) => Partial<State>][] = [
  ['x', 'de lado', (s) => ({ x: s * 0.16 })],
  ['turn', 'que gira', (s) => ({ rotate: s * 0.28 })],
  ['size', 'de tamaño', (s) => ({ scale: 1 + s * 0.2 })],
  ['wide', 'a lo ancho', (s) => ({ stretch: 1 + s * 0.3 })],
  ['tall', 'a lo alto', (s) => ({ tall: 1 + s * 0.32 })],
  ['skew', 'inclinada', (s) => ({ skew: s * 0.35 })],
  ['fade', 'de luz', (s) => ({ alpha: 0.6 + s * 0.4 })],
  ['blur', 'borrosa', (s) => ({ blur: (1 + s) * 0.08 })],
]
const SPEEDS: [id: string, name: string, speed: number][] = [['slow', 'lenta', 0.5], ['mid', '', 1.1], ['fast', 'rápida', 2.4]]

export const MORE_LOOPS: MoreLoop[] = [
  ...WAVES.flatMap(([id, name, at]) =>
    SPEEDS.flatMap(([sid, sname, speed]) =>
      (['char', 'word'] as const).map((unit): MoreLoop => ({
        id: `w-${id}-${sid}-${unit}`,
        name: `Ola ${name}${sname ? ` ${sname}` : ''} · ${unit === 'char' ? 'letras' : 'palabras'}`,
        unit,
        at: (t, i) => at(wave(t, speed, unit === 'char' ? i : i * 3)),
      })),
    ),
  ),
  { id: 'spin-letters', name: 'Letras que giran', unit: 'char', at: (t, i) => ({ rotate: (t * 0.6 + i * 0.05) * TURN }) },
  { id: 'spin-words', name: 'Palabras que giran', unit: 'word', at: (t, i) => ({ rotate: (t * 0.35 + i * 0.12) * TURN }) },
  { id: 'spin-all', name: 'Todo gira', unit: 'all', at: (t) => ({ rotate: t * 0.25 * TURN }) },
  { id: 'coin-letters', name: 'Monedas', unit: 'char', at: (t, i) => ({ stretch: size(Math.cos(t * 3.2 - i * 0.5)) }) },
  { id: 'flip-letters', name: 'Letras que voltean', unit: 'char', at: (t, i) => ({ tall: size(Math.cos(t * 3 - i * 0.45)) }) },
  { id: 'flip-all', name: 'Todo voltea', unit: 'all', at: (t) => ({ stretch: size(Math.cos(t * 2.4)) }) },
  { id: 'pop-letters', name: 'Pop letra a letra', unit: 'char', at: (t, i) => ({ scale: 1 + 0.35 * Math.max(0, Math.sin(t * 5 - i * 0.6)) ** 8 }) },
  { id: 'pop-words', name: 'Pop palabra a palabra', unit: 'word', at: (t, i) => ({ scale: 1 + 0.22 * Math.max(0, Math.sin(t * 4 - i * 1.6)) ** 8 }) },
  { id: 'kick', name: 'Golpe de bombo', unit: 'all', at: (t) => ({ scale: 1 + 0.18 * Math.exp(-(t % 0.6) * 12) }) },
  { id: 'kick-fast', name: 'Golpe rápido', unit: 'all', at: (t) => ({ scale: 1 + 0.12 * Math.exp(-(t % 0.35) * 16) }) },
  { id: 'jelly', name: 'Gelatina sin parar', unit: 'all', at: (t) => ({ stretch: 1 + 0.09 * Math.sin(t * 8), tall: 1 - 0.09 * Math.sin(t * 8) }) },
  { id: 'swing-big', name: 'Columpio amplio', unit: 'all', at: (t) => ({ rotate: Math.sin(t * 2.2) * 0.18 }) },
  { id: 'swing-words', name: 'Palabras que se mecen', unit: 'word', at: (t, i) => ({ rotate: Math.sin(t * 3 + i * 2) * 0.12 }) },
  { id: 'float-words', name: 'Palabras que flotan', unit: 'word', at: (t, i) => ({ y: Math.sin(t * 2 + i * 1.9) * 0.2 }) },
  { id: 'float-lines', name: 'Líneas que se cruzan', unit: 'line', at: (t, i) => ({ x: Math.sin(t * 1.6) * 0.5 * (i % 2 ? -1 : 1) }) },
  { id: 'orbit', name: 'Órbita pequeña', unit: 'all', at: (t) => ({ x: Math.cos(t * 3) * 0.15, y: Math.sin(t * 3) * 0.15 }) },
  { id: 'drunk', name: 'Mareado', unit: 'char', at: (t, i) => ({ x: Math.sin(t * 2 + i) * 0.1, y: Math.cos(t * 2.6 + i * 1.7) * 0.1, rotate: Math.sin(t * 1.8 + i) * 0.15 }) },
  { id: 'shiver', name: 'Escalofrío', unit: 'char', at: (t, i) => ({ x: noise(Math.floor(t * 30) + i * 7) * 0.05, y: noise(Math.floor(t * 30) + i * 11) * 0.05 }) },
  { id: 'quake', name: 'Terremoto', unit: 'all', at: (t) => ({ x: noise(Math.floor(t * 30)) * 0.2, y: noise(Math.floor(t * 30) + 5) * 0.2, rotate: noise(Math.floor(t * 30) + 9) * 0.05 }) },
  { id: 'glitchy', name: 'Interferencia sin parar', unit: 'char', at: (t, i) => (noise(Math.floor(t * 12) + i * 3) > 0.7 ? { x: noise(Math.floor(t * 12) + i) * 0.4, alpha: 0.5 } : {}) },
  { id: 'neon-flicker', name: 'Neón que falla', unit: 'char', at: (t, i) => ({ alpha: noise(Math.floor(t * 9) + i * 5) > 0.82 ? 0.15 : 1 }) },
  { id: 'sequence', name: 'Se encienden en orden', unit: 'word', at: (t, i) => ({ alpha: Math.floor(t * 3) % 5 === i % 5 ? 1 : 0.4 }) },
  { id: 'hop', name: 'Rana', unit: 'word', at: (t, i) => ({ y: -Math.abs(Math.sin(t * 4 + i * 1.3)) * 0.4, tall: 1 + Math.abs(Math.sin(t * 4 + i * 1.3)) * 0.12 }) },
]
