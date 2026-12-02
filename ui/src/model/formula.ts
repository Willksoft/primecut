/**
 * Fórmulas para los efectos propios: una cuenta corta en `t` (segundos desde que empieza el efecto) y `a` (su intensidad,
 * de 0 a 1), como «1 + 0.3 * a * beat(t, 0.7, 5)». Se leen con un analizador propio (nada de `eval`): solo números,
 * `t`, `a`, `pi`, `tau`, operadores y las funciones de abajo, con un tope de tamaño. Lo que no se entiende se rechaza.
 */

export type Formula = (t: number, a: number) => number

type Node = { n: number } | { v: 't' | 'a' } | { f: string; args: Node[] } | { op: string; l: Node; r: Node } | { neg: Node }

const MOST_CHARS = 240
const MOST_NODES = 160

const fract = (x: number) => x - Math.floor(x)
/** Número «al azar» y repetible, entre 0 y 1 (el mismo de los efectos de fábrica). */
const hash = (n: number) => fract(Math.sin(n * 91.7 + 13.13) * 43758.5453)
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x))

/** Las funciones que se pueden usar y cuántos números piden. */
const FUNCTIONS: Record<string, [arity: number, run: (...x: number[]) => number]> = {
  sin: [1, Math.sin],
  cos: [1, Math.cos],
  tan: [1, Math.tan],
  abs: [1, Math.abs],
  sign: [1, Math.sign],
  floor: [1, Math.floor],
  ceil: [1, Math.ceil],
  round: [1, Math.round],
  sqrt: [1, (x) => Math.sqrt(Math.max(0, x))],
  exp: [1, (x) => Math.exp(clamp(x, -50, 50))],
  log: [1, (x) => Math.log(Math.max(1e-9, x))],
  fract: [1, fract],
  /** Diente de sierra: sube de 0 a 1 y vuelve a empezar. */
  saw: [1, fract],
  /** Triángulo: sube y baja entre 0 y 1. */
  tri: [1, (x) => Math.abs(2 * fract(x) - 1)],
  min: [2, Math.min],
  max: [2, Math.max],
  pow: [2, (x, y) => Math.pow(Math.abs(x), clamp(y, -8, 8)) * (x < 0 && Math.round(y) % 2 === 1 ? -1 : 1)],
  atan2: [2, Math.atan2],
  step: [2, (edge, x) => (x >= edge ? 1 : 0)],
  clamp: [3, clamp],
  mix: [3, (x, y, k) => x + (y - x) * k],
  /** si(condición, cuando_sí, cuando_no): la condición vale cuando no es 0. */
  si: [3, (c, x, y) => (c ? x : y)],
  hash: [1, hash],
  /** Golpe corto al empezar cada periodo: 1 y cae. beat(t, periodo, dureza). */
  beat: [3, (t, period, sharp) => (period > 1e-6 ? Math.exp(-(((t % period) + period) % period / period) * sharp) : 0)],
}

const CONSTANTS: Record<string, number> = { pi: Math.PI, tau: Math.PI * 2 }

function tokens(source: string): string[] {
  const out: string[] = []
  const pattern = /\s*(\d+\.?\d*(?:e[+-]?\d+)?|\.\d+|[A-Za-z_][A-Za-z0-9_]*|<=|>=|==|!=|[-+*/%^(),<>])/y
  let at = 0
  while (at < source.length) {
    pattern.lastIndex = at
    const match = pattern.exec(source)
    if (!match) {
      if (!source.slice(at).trim()) break
      throw new Error(`No entiendo «${source.slice(at, at + 8).trim()}».`)
    }
    out.push(match[1])
    at = pattern.lastIndex
  }
  return out
}

/** Lee la fórmula y la deja como árbol; lanza un error en español si algo no vale. */
function parse(source: string): Node {
  if (source.length > MOST_CHARS) throw new Error(`Pasa de ${MOST_CHARS} caracteres.`)
  const list = tokens(source)
  let at = 0
  let nodes = 0
  const peek = () => list[at]
  const next = () => list[at++]
  const count = <T extends Node>(node: T): T => {
    if (++nodes > MOST_NODES) throw new Error('Es demasiado larga.')
    return node
  }
  const expect = (token: string) => {
    if (next() !== token) throw new Error(`Falta «${token}».`)
  }

  const compare = (): Node => {
    const left = add()
    if (['<', '>', '<=', '>=', '==', '!='].includes(peek())) {
      const op = next()
      return count({ op, l: left, r: add() })
    }
    return left
  }
  const add = (): Node => {
    let left = mul()
    while (peek() === '+' || peek() === '-') {
      const op = next()
      left = count({ op, l: left, r: mul() })
    }
    return left
  }
  const mul = (): Node => {
    let left = unary()
    while (peek() === '*' || peek() === '/' || peek() === '%') {
      const op = next()
      left = count({ op, l: left, r: unary() })
    }
    return left
  }
  const unary = (): Node => {
    if (peek() === '-') {
      next()
      return count({ neg: unary() })
    }
    if (peek() === '+') {
      next()
      return unary()
    }
    return power()
  }
  const power = (): Node => {
    const base = primary()
    if (peek() === '^') {
      next()
      return count({ op: '^', l: base, r: unary() })
    }
    return base
  }
  const primary = (): Node => {
    const token = next()
    if (token === undefined) throw new Error('La fórmula se corta.')
    if (token === '(') {
      const inside = compare()
      expect(')')
      return inside
    }
    if (/^[\d.]/.test(token)) {
      const value = Number(token)
      if (!Number.isFinite(value)) throw new Error(`«${token}» no es un número.`)
      return count({ n: value })
    }
    if (/^[A-Za-z_]/.test(token)) {
      if (peek() === '(') {
        next()
        const spec = FUNCTIONS[token]
        if (!spec) throw new Error(`No existe la función «${token}».`)
        const args: Node[] = []
        if (peek() !== ')') {
          args.push(compare())
          while (peek() === ',') {
            next()
            args.push(compare())
          }
        }
        expect(')')
        if (args.length !== spec[0]) throw new Error(`«${token}» pide ${spec[0]} número(s) y llegaron ${args.length}.`)
        return count({ f: token, args })
      }
      if (token === 't' || token === 'a') return count({ v: token })
      if (token in CONSTANTS) return count({ n: CONSTANTS[token] })
      throw new Error(`No existe «${token}»: usa t, a, pi, tau o una función.`)
    }
    throw new Error(`No esperaba «${token}».`)
  }

  const root = compare()
  if (at < list.length) throw new Error(`Sobra «${list[at]}».`)
  return root
}

function run(node: Node, t: number, a: number): number {
  if ('n' in node) return node.n
  if ('v' in node) return node.v === 't' ? t : a
  if ('neg' in node) return -run(node.neg, t, a)
  if ('f' in node) {
    const spec = FUNCTIONS[node.f]
    return spec[1](...node.args.map((arg) => run(arg, t, a)))
  }
  const l = run(node.l, t, a)
  const r = run(node.r, t, a)
  switch (node.op) {
    case '+': return l + r
    case '-': return l - r
    case '*': return l * r
    case '/': return Math.abs(r) < 1e-9 ? 0 : l / r
    case '%': return Math.abs(r) < 1e-9 ? 0 : ((l % r) + r) % r
    case '^': return Math.pow(Math.abs(l), clamp(r, -8, 8)) * (l < 0 && Math.round(r) % 2 === 1 ? -1 : 1)
    case '<': return l < r ? 1 : 0
    case '>': return l > r ? 1 : 0
    case '<=': return l <= r ? 1 : 0
    case '>=': return l >= r ? 1 : 0
    case '==': return l === r ? 1 : 0
    default: return l !== r ? 1 : 0
  }
}

/** La fórmula lista para evaluarse, o el motivo por el que no vale. Con un número fuera de rango devuelve 0. */
export function compileFormula(source: string): { run: Formula } | { error: string } {
  try {
    const tree = parse(String(source).trim())
    // Se prueba en unos cuantos instantes: no vale si no da números.
    for (const t of [0, 0.37, 1.71, 5]) if (!Number.isFinite(run(tree, t, 1))) throw new Error('No da un número.')
    return { run: (t, a) => (Number.isFinite(t) && Number.isFinite(a) ? (run(tree, t, a) || 0) : 0) }
  } catch (e) {
    return { error: (e as Error).message }
  }
}

/** Las funciones disponibles, para decírselas a quien escribe fórmulas. */
export const FORMULA_FUNCTIONS = Object.keys(FUNCTIONS)
