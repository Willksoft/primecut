/**
 * Expresiones, como las de After Effects: una propiedad animada puede llevar, además de sus claves, una fórmula que
 * se calcula en cada cuadro: `wiggle(2, 0.05)` tiembla, `value + time * 30` gira sin parar, `loopOut()` repite las
 * claves y `linear(time, 0, 1, 0, 100)` va de un valor a otro.
 *
 * No es JavaScript ni se ejecuta con `eval`: es un lenguaje de cuentas con su propio lector (números, + − × ÷ %,
 * comparaciones, `? :`, `&&`, `||` y una lista cerrada de funciones). Si una fórmula está mal, la propiedad se queda
 * con el valor de sus claves.
 */

/** Lo que una fórmula puede leer, además de sus números. */
export interface ExpressionScope {
  /** Segundos de la capa en ese instante (los mismos de sus claves). */
  time: number
  /** Lo que vale la propiedad por sus claves en ese instante. */
  value: number
  /** Lo que vale por sus claves en otro instante (para `loopOut` y `valueAtTime`). */
  valueAt?: (time: number) => number
  /** La primera y la última clave, si hay varias (para `loopOut` y `loopIn`). */
  keyRange?: [number, number]
}

export const EXPRESSION_LIMIT = 400

type Node =
  | { k: 'num'; v: number }
  | { k: 'str'; v: string }
  | { k: 'var'; name: string }
  | { k: 'un'; op: string; a: Node }
  | { k: 'bin'; op: string; a: Node; b: Node }
  | { k: 'if'; c: Node; a: Node; b: Node }
  | { k: 'call'; name: string; args: Node[] }

const VARIABLES = new Set(['time', 'value', 'PI', 'E', 'thisFrame'])

/** Las funciones que se pueden usar, con lo que hacen (para la ayuda y los mensajes). */
export const EXPRESSION_FUNCTIONS: [name: string, help: string][] = [
  ['wiggle(veces, cantidad)', 'tiembla alrededor de su valor: veces por segundo y cuánto se aparta'],
  ['loopOut("cycle")', 'repite sus claves al terminar («pingpong»: ida y vuelta; «continue»: sigue al mismo ritmo)'],
  ['loopIn("cycle")', 'lo mismo antes de la primera clave'],
  ['valueAtTime(t)', 'lo que vale en el segundo t'],
  ['linear(t, t1, t2, v1, v2)', 'de v1 a v2 mientras t va de t1 a t2 (ease, easeIn y easeOut, con curva)'],
  ['random(a, b)', 'un número al azar entre a y b, distinto en cada cuadro'],
  ['noise(x)', 'ruido suave entre −1 y 1'],
  ['clamp(v, min, max)', 'lo deja entre min y max'],
  ['sin, cos, tan, abs, min, max, floor, ceil, round, sqrt, pow, exp, log, atan2', 'las de Math (también Math.sin…)'],
  ['degreesToRadians(g), radiansToDegrees(r)', 'cambiar de grados a radianes'],
]

class ExpressionError extends Error {}

const fail = (message: string): never => {
  throw new ExpressionError(message)
}

function tokenize(text: string): string[] {
  const tokens: string[] = []
  const re = /\s*(?:(\d+\.?\d*(?:e[+-]?\d+)?|\.\d+(?:e[+-]?\d+)?)|("[^"]*"|'[^']*')|([A-Za-z_][\w.]*)|(<=|>=|===|!==|==|!=|&&|\|\||[-+*/%(),?:<>!]))/y
  let at = 0
  while (at < text.length) {
    if (/^\s*$/.test(text.slice(at))) break
    re.lastIndex = at
    const m = re.exec(text)
    if (!m) fail(`No entiendo «${text.slice(at).trim().slice(0, 12)}».`)
    tokens.push(m![1] ?? m![2] ?? m![3] ?? m![4])
    at = re.lastIndex
  }
  return tokens
}

/** Lee la fórmula (lanza si está mal escrita). */
function parse(text: string): Node {
  const tokens = tokenize(text)
  let i = 0
  const peek = () => tokens[i]
  const take = (want?: string) => {
    const t = tokens[i++]
    if (want !== undefined && t !== want) fail(`Falta «${want}».`)
    if (t === undefined) fail('La fórmula se corta.')
    return t
  }
  const ternary = (): Node => {
    const c = or()
    if (peek() !== '?') return c
    take('?')
    const a = ternary()
    take(':')
    return { k: 'if', c, a, b: ternary() }
  }
  const binary = (next: () => Node, ops: string[]) => (): Node => {
    let a = next()
    while (ops.includes(peek())) {
      const op = take()
      a = { k: 'bin', op, a, b: next() }
    }
    return a
  }
  const unary = (): Node => {
    if (peek() === '-' || peek() === '+' || peek() === '!') {
      const op = take()
      return { k: 'un', op, a: unary() }
    }
    return atom()
  }
  const mul = binary(unary, ['*', '/', '%'])
  const add = binary(mul, ['+', '-'])
  const cmp = binary(add, ['<', '>', '<=', '>='])
  const eq = binary(cmp, ['==', '!=', '===', '!=='])
  const and = binary(eq, ['&&'])
  const or = binary(and, ['||'])
  const atom = (): Node => {
    const t = take()
    if (t === '(') {
      const inner = ternary()
      take(')')
      return inner
    }
    if (/^[\d.]/.test(t)) return { k: 'num', v: Number(t) }
    if (/^["']/.test(t)) return { k: 'str', v: t.slice(1, -1) }
    if (/^[A-Za-z_]/.test(t)) {
      const name = t.replace(/^Math\./, '')
      if (peek() === '(') {
        take('(')
        const args: Node[] = []
        while (peek() !== ')') {
          args.push(ternary())
          if (peek() === ',') take(',')
          else break
        }
        take(')')
        if (!FUNCTIONS.has(name)) fail(`No existe la función «${name}».`)
        return { k: 'call', name, args }
      }
      if (!VARIABLES.has(name) && name !== 'PI' && name !== 'E') fail(`No existe «${t}»: usa time, value o una función.`)
      return { k: 'var', name }
    }
    return fail(`No esperaba «${t}».`)
  }
  const tree = ternary()
  if (i < tokens.length) fail(`Sobra «${tokens[i]}».`)
  return tree
}

/** Un número que no se repite entre semillas parecidas, de 0 a 1. */
function hash(n: number): number {
  const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453
  return s - Math.floor(s)
}

/** Ruido suave de una dimensión, de −1 a 1. */
function smoothNoise(x: number, seed = 0): number {
  const i = Math.floor(x)
  const f = x - i
  const u = f * f * (3 - 2 * f)
  const a = hash(i + seed * 101.7) * 2 - 1
  const b = hash(i + 1 + seed * 101.7) * 2 - 1
  return a + (b - a) * u
}

const ramp = (t: number, t1: number, t2: number, v1: number, v2: number, shape: (x: number) => number) => {
  if (t2 === t1) return t < t1 ? v1 : v2
  const x = Math.max(0, Math.min(1, (t - t1) / (t2 - t1)))
  return v1 + (v2 - v1) * shape(x)
}

type Fn = (args: (number | string)[], scope: ExpressionScope, seed: number) => number
const num = (v: number | string | undefined, fallback = 0): number => (typeof v === 'number' ? v : fallback)
const math = (f: (...n: number[]) => number): Fn => (args) => f(...args.map((a) => num(a)))

function loop(kind: string, scope: ExpressionScope, after: boolean): number {
  const range = scope.keyRange
  if (!range || !scope.valueAt || range[1] - range[0] < 1e-6) return scope.value
  const [first, last] = range
  const span = last - first
  const t = scope.time
  if (after ? t <= last : t >= first) return scope.value
  const passed = after ? t - last : first - t
  const turns = Math.floor(passed / span)
  const within = passed - turns * span
  if (kind === 'continue') {
    const edge = after ? last : first
    const slope = (scope.valueAt(edge) - scope.valueAt(edge + (after ? -0.01 : 0.01))) / 0.01
    return scope.valueAt(edge) + slope * passed
  }
  if (kind === 'pingpong') {
    const forward = turns % 2 === 1
    return scope.valueAt(after ? (forward ? first + within : last - within) : forward ? last - within : first + within)
  }
  return scope.valueAt(after ? first + within : last - within)
}

const FUNCTIONS = new Map<string, Fn>([
  ['sin', math(Math.sin)],
  ['cos', math(Math.cos)],
  ['tan', math(Math.tan)],
  ['asin', math(Math.asin)],
  ['acos', math(Math.acos)],
  ['atan', math(Math.atan)],
  ['atan2', math(Math.atan2)],
  ['abs', math(Math.abs)],
  ['min', math(Math.min)],
  ['max', math(Math.max)],
  ['floor', math(Math.floor)],
  ['ceil', math(Math.ceil)],
  ['round', math(Math.round)],
  ['sqrt', math(Math.sqrt)],
  ['pow', math(Math.pow)],
  ['exp', math(Math.exp)],
  ['log', math(Math.log)],
  ['sign', math(Math.sign)],
  ['clamp', math((v, a, b) => Math.max(Math.min(a, b), Math.min(Math.max(a, b), v)))],
  ['degreesToRadians', math((g) => (g * Math.PI) / 180)],
  ['radiansToDegrees', math((r) => (r * 180) / Math.PI)],
  ['linear', math((t, t1, t2, v1, v2) => ramp(t, t1, t2, v1, v2, (x) => x))],
  ['ease', math((t, t1, t2, v1, v2) => ramp(t, t1, t2, v1, v2, (x) => x * x * (3 - 2 * x)))],
  ['easeIn', math((t, t1, t2, v1, v2) => ramp(t, t1, t2, v1, v2, (x) => x * x))],
  ['easeOut', math((t, t1, t2, v1, v2) => ramp(t, t1, t2, v1, v2, (x) => 1 - (1 - x) * (1 - x)))],
  ['noise', (args, _s, seed) => smoothNoise(num(args[0]), seed)],
  // Como en After Effects: cambia en cada cuadro (a 30 por segundo) y es siempre el mismo al volver a ese cuadro.
  ['random', (args, scope, seed) => {
    const r = hash(Math.floor(scope.time * 30) * 7.13 + seed)
    if (args.length >= 2) return num(args[0]) + (num(args[1]) - num(args[0])) * r
    return args.length === 1 ? r * num(args[0]) : r
  }],
  ['wiggle', (args, scope, seed) => {
    const freq = Math.max(0, num(args[0], 1))
    const amount = num(args[1], 0)
    const octaves = Math.max(1, Math.min(4, Math.round(num(args[2], 1))))
    let total = 0
    let weight = 1
    let norm = 0
    for (let o = 0; o < octaves; o++) {
      total += smoothNoise(scope.time * freq * 2 ** o, seed + o) * weight
      norm += weight
      weight /= 2
    }
    return scope.value + (total / norm) * amount
  }],
  ['valueAtTime', (args, scope) => (scope.valueAt ? scope.valueAt(num(args[0])) : scope.value)],
  ['loopOut', (args, scope) => loop(typeof args[0] === 'string' ? args[0] : 'cycle', scope, true)],
  ['loopIn', (args, scope) => loop(typeof args[0] === 'string' ? args[0] : 'cycle', scope, false)],
])

function run(node: Node, scope: ExpressionScope, seed: number): number | string {
  switch (node.k) {
    case 'num':
      return node.v
    case 'str':
      return node.v
    case 'var':
      return node.name === 'time' ? scope.time : node.name === 'value' ? scope.value : node.name === 'thisFrame' ? Math.floor(scope.time * 30) : node.name === 'PI' ? Math.PI : Math.E
    case 'un': {
      const a = num(run(node.a, scope, seed))
      return node.op === '-' ? -a : node.op === '!' ? Number(!a) : a
    }
    case 'if':
      return num(run(node.c, scope, seed)) ? run(node.a, scope, seed) : run(node.b, scope, seed)
    case 'call':
      return FUNCTIONS.get(node.name)!(node.args.map((a) => run(a, scope, seed)), scope, seed)
    case 'bin': {
      const a = num(run(node.a, scope, seed))
      // && y || no calculan el otro lado si no hace falta.
      if (node.op === '&&') return a ? num(run(node.b, scope, seed)) : a
      if (node.op === '||') return a || num(run(node.b, scope, seed))
      const b = num(run(node.b, scope, seed))
      switch (node.op) {
        case '+': return a + b
        case '-': return a - b
        case '*': return a * b
        case '/': return b === 0 ? 0 : a / b
        case '%': return b === 0 ? 0 : a % b
        case '<': return Number(a < b)
        case '>': return Number(a > b)
        case '<=': return Number(a <= b)
        case '>=': return Number(a >= b)
        case '==': case '===': return Number(a === b)
        default: return Number(a !== b)
      }
    }
  }
}

const parsed = new Map<string, { tree: Node; seed: number } | { error: string }>()

/** La fórmula leída una vez y guardada: en cada cuadro solo se calcula. */
function compiled(text: string): { tree: Node; seed: number } | { error: string } {
  let found = parsed.get(text)
  if (!found) {
    try {
      if (text.length > EXPRESSION_LIMIT) fail(`Una expresión tiene como mucho ${EXPRESSION_LIMIT} caracteres.`)
      // Cada fórmula tiembla a su manera: la semilla sale de su texto.
      let seed = 0
      for (const c of text) seed = (seed * 31 + c.charCodeAt(0)) % 9973
      found = { tree: parse(text), seed }
    } catch (e) {
      found = { error: e instanceof Error ? e.message : String(e) }
    }
    if (parsed.size > 500) parsed.clear()
    parsed.set(text, found)
  }
  return found
}

/** Por qué la fórmula no vale, o null si se puede usar. */
export function expressionProblem(text: string): string | null {
  const found = compiled(text.trim())
  if ('error' in found) return found.error
  const out = evaluateExpression(text, { time: 0.5, value: 1 })
  return out === null ? 'No da un número.' : null
}

/** Lo que da la fórmula en ese instante, o null si está mal escrita o no da un número. */
export function evaluateExpression(text: string, scope: ExpressionScope): number | null {
  const found = compiled(text.trim())
  if ('error' in found) return null
  try {
    const out = run(found.tree, scope, found.seed)
    return typeof out === 'number' && Number.isFinite(out) ? out : null
  } catch (e) {
    // Una cuenta imposible a mitad (no debería pasar: no hay errores que lanzar): se queda con sus claves.
    if (e instanceof ExpressionError) return null
    throw e
  }
}
