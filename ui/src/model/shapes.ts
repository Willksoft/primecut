/**
 * Formas: capas dibujadas, sin archivo. Van por el mismo camino que los textos, así
 * se ven, se animan, se fusionan y se exportan igual.
 */
import type { Title } from './title.ts'
import { iconShape } from './icons.ts'

/** Un subtrazado de una figura libre: los huecos de una letra o los trozos de un icono. */
export interface ShapeContour {
  /** De -0,5 a 0,5 de su caja. */
  points: [number, number][]
  /** [entrada x, entrada y, salida x, salida y] desde su punto; null = esquina. */
  handles: ([number, number, number, number] | null)[]
  closed: boolean
}

export interface Shape {
  kind: string
  /** Ancho y alto, en fracción del alto del cuadro: así un círculo sale redondo. */
  width: number
  height: number
  /** Grados en el sentido del reloj. */
  turn?: number
  /** false = solo el borde. */
  fill?: boolean
  /** Grosor del borde, en fracción del alto del cuadro. */
  stroke?: number
  /** Segundo borde por dentro, borde a rayas, o relleno en degradado hacia este color. */
  double?: boolean
  dash?: boolean
  /**
   * Rayas a medida, en veces el grosor: largo de cada raya, hueco entre dos y desplazamiento (animado, las rayas
   * corren). Con hueco > 0 el borde va a rayas; con la punta redonda, un largo 0 deja puntos.
   */
  dashLength?: number
  dashGap?: number
  dashOffset?: number
  color2?: string
  /** Para construir desde cero (ver media/shapepaint.ts): pintura, tercer color y ángulo en grados. */
  paint?: string
  color3?: string
  angle?: number
  /** Sombra suave (0 a 1) y redondez de las esquinas de rectángulos (0 a 1). */
  shadow?: number
  corner?: number
  /** Línea o figura libre: puntos de -0,5 a 0,5 de su caja. */
  points?: [number, number][]
  smooth?: boolean
  closed?: boolean
  /** Cómo se mueve (ver MOVES). */
  anim?: string
  /** Tiradores de cada punto de una figura libre (ver pen.ts). */
  handles?: ([number, number, number, number] | null)[]
  /** Varios subtrazados (letras, iconos importados): mandan sobre `points`/`handles`. */
  contours?: ShapeContour[]
  /** Cómo se rellenan los subtrazados: los huecos necesitan `evenodd`. */
  fillRule?: 'nonzero' | 'evenodd'
  /** Deformadores (ver pathops.ts). */
  bloat?: number
  twist?: number
  zigzag?: number
  zigzagRidges?: number
  wiggle?: number
  wiggleDetail?: number
  wiggleSpeed?: number
  roundAll?: number
  /** Recortar el trazado: de dónde a dónde se dibuja (0 a 1) y cuántas vueltas se corre. */
  trimStart?: number
  trimEnd?: number
  trimOffset?: number
  /** Repetidor: cuántas copias y qué cambia de una a la siguiente. */
  repeatCount?: number
  repeatX?: number
  repeatY?: number
  repeatRotate?: number
  repeatScale?: number
  /** Opacidad de la última copia; las de en medio van entre la primera y esa. */
  repeatOpacity?: number
  /** Foto que la rellena: de la biblioteca o de ejemplo («muestra:nombre»). */
  photo?: string
  /** Cuánto se acerca (1 = justo la llena) y qué parte se ve (-0,5 a 0,5). */
  photoZoom?: number
  photoX?: number
  photoY?: number
}

type Row = [kind: string, name: string, width: number, height: number, extra?: Partial<Shape>]

export const SHAPES = (
  [
    ['rect', 'Rectángulo', 0.5, 0.3],
    ['custom', 'Línea libre', 0.6, 0.3, { fill: false, stroke: 0.012, smooth: true, points: [[-0.5, 0.3], [-0.15, -0.3], [0.2, 0.2], [0.5, -0.2]] }],
    ['free', 'Figura libre', 0.45, 0.4, { smooth: true, closed: true, points: [[0, -0.5], [0.46, -0.1], [0.3, 0.45], [-0.34, 0.4], [-0.5, -0.14]] }],
    ['round', 'Redondeado', 0.5, 0.3],
    ['pill', 'Píldora', 0.55, 0.16],
    ['circle', 'Círculo', 0.4, 0.4],
    ['ring', 'Anillo', 0.4, 0.4, { fill: false, stroke: 0.025 }],
    ['frame', 'Marco', 1.4, 0.8, { fill: false, stroke: 0.012 }],
    ['line', 'Línea', 0.7, 0.012],
    ['arrow', 'Flecha', 0.5, 0.22],
    ['arrows', 'Flecha doble', 0.6, 0.2],
    ['triangle', 'Triángulo', 0.4, 0.35],
    ['corner', 'Escuadra', 0.35, 0.35],
    ['diamond', 'Rombo', 0.35, 0.42],
    ['pentagon', 'Pentágono', 0.4, 0.38],
    ['hexagon', 'Hexágono', 0.42, 0.36],
    ['star', 'Estrella', 0.42, 0.4],
    ['burst', 'Destello', 0.42, 0.42],
    ['heart', 'Corazón', 0.4, 0.36],
    ['cross', 'Cruz', 0.34, 0.34],
    ['bubble', 'Bocadillo', 0.55, 0.36],
  ] as Row[]
).map(([kind, name, width, height, extra]) => ({ kind, name, shape: { kind, width, height, ...extra } as Shape }))

export interface ShapeEntry {
  kind: string
  name: string
  group: string
  shape: Shape
  /** Solo tiene borde: no se puede rellenar. */
  open?: boolean
}

const made: ShapeEntry[] = []
const add = (group: string, kind: string, name: string, width = 0.4, height = 0.4, open = false) =>
  made.push({ group, kind, name, open, shape: { kind, width, height, ...(open ? { fill: false, stroke: 0.014 } : {}) } })
const range = (from: number, to: number, step = 1) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step)

// Cada familia se dibuja con sus números (ver media/shapes.ts): `p-familia-a-b-c`.
for (const n of range(3, 12)) for (const [r, how] of ['', ' suave', ' redondo'].entries()) add('Polígonos', `p-poly-${n}-${r}`, `${n} lados${how}`)
for (const n of range(4, 16))
  for (const [inner, how] of [[25, 'muy fina'], [40, 'fina'], [55, 'media'], [72, 'gorda']] as const)
    for (const r of [0, 1]) add('Estrellas', `p-star-${n}-${inner}-${r}`, `Estrella ${n} puntas ${how}${r ? ' redonda' : ''}`)
for (const n of range(3, 14)) for (const [d, how] of ['suave', 'marcada', 'honda'].entries()) add('Flores', `p-flor-${n}-${d + 1}`, `Flor de ${n} pétalos ${how}`)
for (const n of range(6, 20, 2)) for (const d of [1, 2]) add('Engranajes y sellos', `p-engr-${n}-${d}`, `Engranaje de ${n} dientes${d > 1 ? ' hondo' : ''}`)
for (const n of range(12, 40, 4)) for (const d of [1, 2, 3]) add('Engranajes y sellos', `p-sello-${n}-${d}`, `Sello ${n} puntas ${d}`)
for (const n of range(1, 120)) add('Manchas', `p-mancha-${n}`, `Mancha ${n}`, 0.42, 0.4)
for (const n of range(3, 12)) for (const d of range(1, 5)) add('Rosetas', `p-rosa-${n}-${d}`, `Roseta ${n} · ${d}`)
for (const c of range(1, 8))
  for (const a of range(1, 3))
    for (const [t, how] of ['suave', 'en zigzag', 'cuadrada', 'de arcos'].entries()) add('Ondas', `p-onda-${c}-${a}-${t}`, `Onda ${how} ${c} · ${a}`, 0.8, 0.06 + 0.05 * a, true)
for (const turns of range(2, 6)) for (const way of [0, 1]) add('Espirales y curvas', `p-espiral-${turns}-${way}`, `Espiral de ${turns} vueltas${way ? ' al revés' : ''}`, 0.4, 0.4, true)
for (const [a, b] of [[1, 2], [1, 3], [2, 3], [3, 2], [3, 4], [4, 3], [3, 5], [5, 4], [5, 6], [2, 5], [4, 5], [1, 4], [5, 2], [7, 6], [3, 7], [7, 4]])
  add('Espirales y curvas', `p-lisa-${a}-${b}`, `Lazo ${a}:${b}`, 0.42, 0.42, true)
for (const deg of range(45, 315, 45)) for (const [t, how] of ['Porción', 'Arco fino', 'Arco grueso'].entries()) add('Arcos y porciones', `p-arco-${deg}-${t}`, `${how} de ${deg}°`)
for (const head of range(1, 4))
  for (const shaft of range(1, 3))
    for (const [s, how] of ['Flecha', 'Flecha doble', 'Flecha galón', 'Flecha con muesca'].entries()) add('Flechas', `p-flecha-${head}-${shaft}-${s}`, `${how} ${head}·${shaft}`, 0.55, 0.24)
for (const [s, how] of ['redondeado', 'óvalo', 'recto', 'nube'].entries())
  for (const tail of range(0, 3)) add('Bocadillos', `p-bocad-${s}-${tail}`, `Bocadillo ${how} ${tail + 1}`, 0.55, 0.38)
for (const t of range(1, 5)) for (const r of [0, 1]) add('Cruces y marcos', `p-cruz-${t}-${r}`, `Cruz ${t}${r ? ' redonda' : ''}`, 0.36, 0.36)
for (const [c, how] of ['recto', 'redondeado', 'muy redondo', 'achaflanado', 'de esquinas hundidas', 'tiquete'].entries())
  for (const [i, [w, h]] of [[0.4, 0.4], [0.62, 0.34], [0.3, 0.5]].entries()) add('Cruces y marcos', `p-cuadro-${c}-${i}`, `Cuadro ${how} ${['', 'ancho', 'alto'][i]}`.trim(), w, h)
for (const n of range(1, 8)) for (const [i, [w, h]] of [[0.4, 0.4], [0.6, 0.36]].entries()) add('Cruces y marcos', `p-super-${n}`.concat(i ? '-1' : ''), `Súper curva ${n}${i ? ' ancha' : ''}`, w, h)

// Segunda tanda de familias.
for (const n of range(5, 10)) for (const d of [1, 2, 3]) add('Nubes y gotas', `p-nube-${n}-${d}`, `Nube de ${n} bultos ${d}`, 0.55, 0.34)
for (const n of range(1, 4)) add('Nubes y gotas', `p-gota-${n}`, `Gota ${n}`, 0.3, 0.42)
for (const n of range(1, 6)) add('Nubes y gotas', `p-luna-${n}`, `Luna ${n}`, 0.38, 0.38)
for (const n of range(1, 5)) add('Nubes y gotas', `p-hoja-${n}`, `Hoja ${n}`, 0.3, 0.44)
for (const n of range(1, 5)) add('Insignias', `p-rayo-${n}`, `Rayo ${n}`, 0.28, 0.46)
for (const n of range(1, 5)) add('Insignias', `p-escudo-${n}`, `Escudo ${n}`, 0.36, 0.42)
for (const [s, how] of ['de banderola', 'con puntas', 'ondeante', 'plegada'].entries()) add('Insignias', `p-cinta-${s}`, `Cinta ${how}`, 0.7, 0.18)
for (const n of range(3, 8)) for (const b of [0, 1]) add('Insignias', `p-corona-${n}-${b}`, `Corona de ${n} puntas${b ? ' con bolas' : ''}`, 0.44, 0.3)
for (const n of range(8, 24, 4)) for (const d of [1, 2, 3]) add('Radiales', `p-sol-${n}-${d}`, `Sol de ${n} rayos ${d}`, 0.46, 0.46)
for (const n of range(2, 12)) for (const d of [1, 2, 3]) add('Radiales', `p-seg-${n}-${d}`, `Anillo en ${n} partes ${d}`, 0.42, 0.42)
for (const n of range(3, 8)) for (const [s, how] of ['en cuadrícula', 'en círculo'].entries()) add('Radiales', `p-puntos-${n}-${s}`, `${n} puntos ${how}`, 0.42, 0.42)
for (const n of range(2, 6)) for (const [s, how] of ['', ' en esquina'].entries()) add('Radiales', `p-iris-${n}-${s}`, `Arcoíris de ${n} arcos${how}`, s ? 0.42 : 0.56, s ? 0.42 : 0.3)

/** Todas las formas: las de siempre y las de cada familia. */
export const SHAPE_ENTRIES: ShapeEntry[] = [...SHAPES.map((s) => ({ ...s, group: 'Clásicas', open: false })), ...made]
const byKind = new Map(SHAPE_ENTRIES.map((s) => [s.kind, s]))

/** Qué cambia cada número de una forma de familia: se ajusta con la forma ya puesta. */
export const SHAPE_PARAMS: Record<string, string[]> = {
  poly: ['Lados', 'Redondeo'], star: ['Puntas', 'Grosor', 'Redondeo'], flor: ['Pétalos', 'Hondura'], engr: ['Dientes', 'Hondura'],
  sello: ['Puntas', 'Hondura'], mancha: ['Variante'], rosa: ['Lóbulos', 'Hondura'], onda: ['Ciclos', 'Altura', 'Tipo'], espiral: ['Vueltas', 'Sentido'],
  lisa: ['Nudo ancho', 'Nudo alto'], arco: ['Grados', 'Tipo'], flecha: ['Cabeza', 'Cuerpo', 'Tipo'], bocad: ['Forma', 'Pico'], cruz: ['Grosor', 'Redondeo'],
  cuadro: ['Esquinas', 'Proporción'], super: ['Curva', 'Ancha'],
  nube: ['Bultos', 'Hondura'], gota: ['Punta'], luna: ['Fase'], hoja: ['Tipo'], rayo: ['Tipo'], escudo: ['Tipo'], cinta: ['Tipo'], corona: ['Puntas', 'Bolas'],
  sol: ['Rayos', 'Grosor'], seg: ['Partes', 'Grosor'], puntos: ['Cuántos', 'Reparto'], iris: ['Arcos', 'Esquina'],
}

const parts = (kind: string): [string, number[]] => {
  const [, name = '', ...rest] = kind.split('-')
  return [name, rest.map(Number)]
}

/** La forma más parecida a `kind` con su número `index` puesto en `value`. */
export function withParam(kind: string, index: number, value: number): string {
  const [name, now] = parts(kind)
  let best = kind
  let cost = Infinity
  for (const other of made) {
    const [family, numbers] = parts(other.kind)
    if (family !== name || (numbers[index] ?? 0) !== value) continue
    const away = numbers.reduce((sum, n, i) => sum + (i === index ? 0 : Math.abs(n - (now[i] ?? 0))), 0)
    if (away < cost) [best, cost] = [other.kind, away]
  }
  return best
}

/** Los números de una forma y los valores que admite cada uno. */
export function paramsOf(kind: string): { name: string; value: number; values: number[] }[] {
  if (!kind.startsWith('p-')) return []
  const [name, now] = parts(kind)
  return (SHAPE_PARAMS[name] ?? [])
    .map((label, i) => ({
      name: label,
      value: now[i] ?? 0,
      values: [...new Set(made.filter((s) => parts(s.kind)[0] === name).map((s) => parts(s.kind)[1][i] ?? 0))].sort((a, b) => a - b),
    }))
    .filter((p) => p.values.length > 1)
}

/** De cada familia, lo que se distingue a simple vista; el resto sale de ajustar sus números. */
const basic = (kind: string): boolean => {
  if (!kind.startsWith('p-')) return true
  const [name, [a = 0, b = 0, c = 0]] = parts(kind)
  switch (name) {
    case 'poly': return b === 0 && (a === 3 || a === 6)
    case 'star': return b === 40 && c === 0 && (a === 5 || a === 8)
    case 'flor': return b === 2 && (a === 5 || a === 8)
    case 'engr': return b === 1 && (a === 6 || a === 12)
    case 'sello': return b === 2 && (a === 16 || a === 28)
    case 'mancha': return a === 1 || a === 6
    case 'rosa': return b === 3 && (a === 5 || a === 8)
    case 'onda': return b === 2 && c === 0 && (a === 1 || a === 3 || a === 5)
    case 'espiral': return b === 0 && (a === 3 || a === 5)
    case 'lisa': return (a === 2 && b === 3) || (a === 5 && b === 4)
    case 'arco': return b === 0 && (a === 90 || a === 180)
    case 'flecha': return a === 2 && b === 2 && (c === 0 || c === 1)
    case 'bocad': return b === 1 && (a === 0 || a === 2)
    case 'cruz': return b === 0 && (a === 2 || a === 4)
    case 'cuadro': return b === 0 && (a === 1 || a === 4)
    case 'super': return b === 0 && (a === 2 || a === 5)
    case 'nube': return b === 2 && (a === 5 || a === 9)
    case 'gota': return a === 1 || a === 3
    case 'luna': return a === 1 || a === 5
    case 'hoja': return a === 1 || a === 3
    case 'rayo': return a === 1 || a === 3
    case 'escudo': return a === 1 || a === 3
    case 'cinta': return a === 0 || a === 2
    case 'corona': return b === 0 && (a === 3 || a === 5)
    case 'sol': return b === 2 && (a === 8 || a === 16)
    case 'seg': return b === 2 && (a === 2 || a === 8)
    case 'puntos': return (a === 3 && b === 0) || (a === 6 && b === 1)
    case 'iris': return (a === 3 && b === 0) || (a === 5 && b === 1)
    default: return true
  }
}

export const SHAPE_BASICS: ShapeEntry[] = SHAPE_ENTRIES.filter((s) => basic(s.kind))

/** Maneras de pintarlas. */
export const LOOKS_OF_SHAPE: [id: string, name: string][] = [
  ['relleno', 'Relleno'], ['contorno', 'Contorno'], ['doble', 'Doble'], ['punteado', 'A rayas'], ['degradado', 'Degradado'], ['brillo', 'Brillo'],
]

/** Maneras de moverse. */
export const MOVES: [id: string, name: string][] = [
  ['gira', 'Gira'], ['late', 'Late'], ['flota', 'Flota'], ['dibuja', 'Se dibuja'], ['rebota', 'Rebota'], ['respira', 'Respira'], ['tiembla', 'Tiembla'],
  ['balancea', 'Se balancea'], ['parpadea', 'Parpadea'], ['eco', 'Eco'], ['gelatina', 'Gelatina'], ['aparece', 'Aparece y se va'],
]

export const shapeName = (kind: string) => byKind.get(kind)?.name ?? 'Forma'

/** Una forma recién puesta, centrada y en amarillo, pintada y movida como se pida. */
export function shaped(kind: string, look = 'relleno', anim?: string): Title {
  const icon = iconShape(kind)
  const found = icon ? undefined : (byKind.get(kind) ?? SHAPE_ENTRIES[0])
  const shape: Shape = { ...(icon ?? found!.shape), ...(anim ? { anim } : {}) }
  const line = shape.stroke ?? 0.012
  if (look === 'contorno') Object.assign(shape, { fill: false, stroke: line })
  if (look === 'doble') Object.assign(shape, { fill: false, double: true, stroke: Math.min(line, 0.01) })
  if (look === 'punteado') Object.assign(shape, { fill: false, dash: true, stroke: line })
  if (look === 'degradado') shape.color2 = '#ff375f'
  const title: Title = { text: '', size: 0.1, color: '#ffd60a', box: false, bold: false, align: 'center', x: 0.5, y: 0.5, flat: true, shape }
  return look === 'brillo' ? { ...title, glow: '#ffd60a' } : title
}
