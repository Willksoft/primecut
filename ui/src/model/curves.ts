/**
 * Las curvas de movimiento de siempre (las de Robert Penner): cada familia con su In, su Out y su In Out, más un
 * resorte con amortiguación. Todas van de 0 a 1. Se eligen por su nombre en el editor de texto; «Predeterminada»
 * (sin curva) deja la que trae cada animación.
 */

export type CurveFn = (p: number) => number

export interface CurveInfo {
  id: string
  name: string
  group: string
  fn: CurveFn
}

const clamp = (p: number) => Math.max(0, Math.min(1, p))
const C1 = 1.70158
const C3 = C1 + 1
const C2 = C1 * 1.525

/** Una familia con sus tres versiones a partir de la de entrada. */
const family = (group: string, key: string, name: string, easeIn: CurveFn): CurveInfo[] => [
  { id: `${key}-in`, name: `${name} In`, group, fn: easeIn },
  { id: `${key}-out`, name: `${name} Out`, group, fn: (p) => 1 - easeIn(1 - p) },
  { id: `${key}-inout`, name: `${name} In Out`, group, fn: (p) => (p < 0.5 ? easeIn(p * 2) / 2 : 1 - easeIn((1 - p) * 2) / 2) },
]

const bounceOut: CurveFn = (p) => {
  const n = 7.5625
  const d = 2.75
  if (p < 1 / d) return n * p * p
  if (p < 2 / d) return n * (p -= 1.5 / d) * p + 0.75
  if (p < 2.5 / d) return n * (p -= 2.25 / d) * p + 0.9375
  return n * (p -= 2.625 / d) * p + 0.984375
}

/** Un resorte: se pasa y vuelve, cada vez menos. `damping` más alto, menos rebotes. */
export const spring =
  (damping = 7, cycles = 3): CurveFn =>
  (p) =>
    p <= 0 ? 0 : p >= 1 ? 1 : 1 - Math.exp(-damping * p) * Math.cos(cycles * Math.PI * 2 * p)

export const CURVES: CurveInfo[] = [
  { id: 'linear', name: 'Linear · Lineal', group: 'Lineal', fn: (p) => p },
  ...family('Senoidal', 'sine', 'Sine', (p) => 1 - Math.cos((p * Math.PI) / 2)),
  ...family('Cuadrática', 'quad', 'Quad', (p) => p ** 2),
  ...family('Cúbica', 'cubic', 'Cubic', (p) => p ** 3),
  ...family('Cuártica', 'quart', 'Quart', (p) => p ** 4),
  ...family('Quíntica', 'quint', 'Quint', (p) => p ** 5),
  ...family('Exponencial', 'expo', 'Expo', (p) => (p === 0 ? 0 : 2 ** (10 * p - 10))),
  ...family('Circular', 'circ', 'Circ', (p) => 1 - Math.sqrt(1 - p ** 2)),
  { id: 'back-in', name: 'Back In', group: 'Sobreimpulso', fn: (p) => C3 * p ** 3 - C1 * p ** 2 },
  { id: 'back-out', name: 'Back Out', group: 'Sobreimpulso', fn: (p) => 1 + C3 * (p - 1) ** 3 + C1 * (p - 1) ** 2 },
  {
    id: 'back-inout',
    name: 'Back In Out',
    group: 'Sobreimpulso',
    fn: (p) => (p < 0.5 ? ((p * 2) ** 2 * ((C2 + 1) * p * 2 - C2)) / 2 : ((p * 2 - 2) ** 2 * ((C2 + 1) * (p * 2 - 2) + C2) + 2) / 2),
  },
  {
    id: 'elastic-in',
    name: 'Elastic In',
    group: 'Elásticas',
    fn: (p) => (p <= 0 ? 0 : p >= 1 ? 1 : -(2 ** (10 * p - 10)) * Math.sin((p * 10 - 10.75) * ((2 * Math.PI) / 3))),
  },
  { id: 'elastic-out', name: 'Elastic Out', group: 'Elásticas', fn: (p) => (p <= 0 ? 0 : p >= 1 ? 1 : 2 ** (-10 * p) * Math.sin((p * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1) },
  {
    id: 'elastic-inout',
    name: 'Elastic In Out',
    group: 'Elásticas',
    fn: (p) => {
      if (p <= 0) return 0
      if (p >= 1) return 1
      const c = (2 * Math.PI) / 4.5
      return p < 0.5 ? -(2 ** (20 * p - 10) * Math.sin((20 * p - 11.125) * c)) / 2 : (2 ** (-20 * p + 10) * Math.sin((20 * p - 11.125) * c)) / 2 + 1
    },
  },
  { id: 'spring', name: 'Spring · Resorte', group: 'Resorte', fn: spring() },
  { id: 'spring-soft', name: 'Spring suave', group: 'Resorte', fn: spring(10, 1.5) },
  { id: 'spring-bouncy', name: 'Spring muy elástico', group: 'Resorte', fn: spring(4, 4) },
  { id: 'bounce-in', name: 'Bounce In', group: 'Rebote', fn: (p) => 1 - bounceOut(1 - p) },
  { id: 'bounce-out', name: 'Bounce Out', group: 'Rebote', fn: bounceOut },
  { id: 'bounce-inout', name: 'Bounce In Out', group: 'Rebote', fn: (p) => (p < 0.5 ? (1 - bounceOut(1 - p * 2)) / 2 : (1 + bounceOut(p * 2 - 1)) / 2) },
]

const byId = new Map(CURVES.map((c) => [c.id, c]))

/** La curva con ese nombre, o undefined si no se pide ninguna (la que trae la animación). */
export const curveById = (id: string | undefined): CurveInfo | undefined => (id ? byId.get(id) : undefined)

/** Puntos de la curva, para dibujarla (de 0 a 1 en tiempo; la altura puede pasarse de 0 a 1). */
export function sampleCurve(fn: CurveFn, count = 48): [number, number][] {
  return Array.from({ length: count + 1 }, (_, i) => [i / count, fn(clamp(i / count))] as [number, number])
}

export const CURVE_GROUPS = [...new Set(CURVES.map((c) => c.group))]
