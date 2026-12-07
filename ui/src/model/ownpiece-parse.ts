/**
 * El guion de una pieza propia se lee con acorn y se revisa nodo a nodo antes de ejecutarlo:
 * solo pasa lo que está en la lista blanca. Nada de eval, Function, import ni etiquetas script.
 */
import { parse, type Node } from 'acorn'

export interface ErrorPieza {
  mensaje: string
  linea: number
  columna: number
}

/** Lo máximo que puede medir un guion. */
export const LIMITE_GUION = 20_000

/** Nombres que no se pueden leer ni escribir: nada heredado ni prototipos. */
export const NOMBRES_PROHIBIDOS = new Set([
  '__proto__', 'constructor', 'prototype', 'toString', 'toLocaleString', 'valueOf', 'hasOwnProperty',
  'isPrototypeOf', 'propertyIsEnumerable', '__defineGetter__', '__defineSetter__', '__lookupGetter__', '__lookupSetter__',
])

/** Variables globales que no se entregan (aunque el guion las nombre, no existen en su entorno). */
const IDENTIFICADORES_PROHIBIDOS = new Set([
  'this', 'super', 'arguments', 'globalThis', 'window', 'self', 'document', 'global', 'process', 'require',
  'module', 'exports', 'fetch', 'XMLHttpRequest', 'WebSocket', 'import', 'eval', 'Function', 'Date', 'Promise',
  'Reflect', 'Proxy', 'Atomics', 'SharedArrayBuffer', 'WebAssembly', 'localStorage', 'sessionStorage', 'navigator',
])

const OPERADORES_BINARIOS = new Set(['+', '-', '*', '/', '%', '**', '<', '<=', '>', '>=', '==', '!=', '===', '!==', '&', '|', '^', '<<', '>>', '>>>'])
const OPERADORES_LOGICOS = new Set(['&&', '||', '??'])
const OPERADORES_UNARIOS = new Set(['-', '+', '!', '~', 'typeof'])
const OPERADORES_ASIGNACION = new Set(['=', '+=', '-=', '*=', '/=', '%=', '**=', '&=', '|=', '^=', '<<=', '>>=', '>>>='])
const TIPOS = new Set([
  'Program', 'ExpressionStatement', 'BlockStatement', 'EmptyStatement',
  'VariableDeclaration', 'VariableDeclarator',
  'Identifier', 'Literal', 'TemplateLiteral', 'TemplateElement',
  'BinaryExpression', 'LogicalExpression', 'UnaryExpression', 'UpdateExpression', 'AssignmentExpression',
  'ConditionalExpression', 'IfStatement', 'ForStatement', 'ForOfStatement', 'WhileStatement',
  'BreakStatement', 'ContinueStatement', 'ReturnStatement',
  'FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression',
  'ArrayExpression', 'ObjectExpression', 'Property', 'SpreadElement', 'RestElement',
  'CallExpression', 'MemberExpression',
  'ObjectPattern', 'ArrayPattern', 'AssignmentPattern',
])

type Ast = Node & { [key: string]: unknown }

const nodo = (value: unknown): Ast | null => (typeof value === 'object' && value !== null && typeof (value as { type?: unknown }).type === 'string' ? (value as Ast) : null)
const campo = (n: Ast, key: string): Ast | null => nodo(n[key])
const lista = (n: Ast, key: string): Ast[] => (Array.isArray(n[key]) ? (n[key] as unknown[]).map(nodo).filter((x): x is Ast => x !== null) : [])
const texto = (n: Ast, key: string): string => (typeof n[key] === 'string' ? (n[key] as string) : '')
const booleano = (n: Ast, key: string): boolean => n[key] === true

const donde = (n: Ast): { linea: number; columna: number } => {
  const loc = n.loc as { start?: { line?: number; column?: number } } | null | undefined
  return { linea: loc?.start?.line ?? 1, columna: (loc?.start?.column ?? 0) + 1 }
}

const malo = (n: Ast, mensaje: string): ErrorPieza => ({ mensaje, ...donde(n) })

const claveProhibida = (nombre: string): boolean => NOMBRES_PROHIBIDOS.has(nombre)

function revisarNombre(n: Ast, nombre: string): ErrorPieza | null {
  if (IDENTIFICADORES_PROHIBIDOS.has(nombre)) return malo(n, `«${nombre}» no existe dentro de una pieza propia.`)
  if (claveProhibida(nombre)) return malo(n, `No se puede usar «${nombre}»: las propiedades heredadas y los prototipos están prohibidos.`)
  return null
}

function revisarPatron(n: Ast | null): ErrorPieza | null {
  if (!n) return null
  if (n.type === 'Identifier') return revisarNombre(n, texto(n, 'name'))
  if (n.type === 'AssignmentPattern') {
    const left = revisarPatron(campo(n, 'left'))
    return left ?? revisar(campo(n, 'right'))
  }
  if (n.type === 'RestElement') return revisarPatron(campo(n, 'argument'))
  if (n.type === 'ObjectPattern') {
    for (const prop of lista(n, 'properties')) {
      if (prop.type === 'RestElement') {
        const bad = revisarPatron(campo(prop, 'argument'))
        if (bad) return bad
        continue
      }
      if (prop.type !== 'Property') return malo(prop, 'En la desestructuración solo valen propiedades normales.')
      if (booleano(prop, 'computed')) {
        const bad = revisar(campo(prop, 'key'))
        if (bad) return bad
      } else {
        const key = campo(prop, 'key')
        if (!key) return malo(prop, 'La desestructuración no tiene clave.')
        if (key.type === 'Identifier') {
          const bad = revisarNombre(key, texto(key, 'name'))
          if (bad) return bad
        } else if (key.type === 'Literal' && typeof key.value === 'string' && claveProhibida(key.value)) return malo(key, `No se puede usar «${key.value}» como clave.`)
      }
      const bad = revisarPatron(campo(prop, 'value'))
      if (bad) return bad
    }
    return null
  }
  if (n.type === 'ArrayPattern') {
    for (const element of lista(n, 'elements')) {
      const bad = revisarPatron(element)
      if (bad) return bad
    }
    return null
  }
  return malo(n, 'Esa forma de desestructurar no vale: usa nombres sencillos, listas u objetos.')
}

function revisarFuncion(n: Ast): ErrorPieza | null {
  if (booleano(n, 'async')) return malo(n, 'Las funciones asíncronas no valen en una pieza propia.')
  if (booleano(n, 'generator')) return malo(n, 'Las funciones generadoras no valen en una pieza propia.')
  for (const param of lista(n, 'params')) {
    const bad = revisarPatron(param)
    if (bad) return bad
  }
  const body = campo(n, 'body')
  if (!body) return malo(n, 'La función no tiene cuerpo.')
  if (body.type === 'BlockStatement') {
    for (const one of lista(body, 'body')) {
      const bad = revisar(one)
      if (bad) return bad
    }
  } else {
    const bad = revisar(body)
    if (bad) return bad
  }
  return null
}

function revisarLlamada(n: Ast): ErrorPieza | null {
  const callee = campo(n, 'callee')
  if (!callee) return malo(n, 'La llamada no tiene a quién llamar.')
  if (callee.type === 'MemberExpression' && !booleano(callee, 'computed')) {
    const prop = campo(callee, 'property')
    if (prop && prop.type === 'Identifier') {
      const bad = revisarNombre(prop, texto(prop, 'name'))
      if (bad) return bad
    }
  }
  const bad = revisar(callee)
  if (bad) return bad
  for (const arg of lista(n, 'arguments')) {
    const one = revisar(arg)
    if (one) return one
  }
  return null
}

function revisar(n: Ast | null | undefined): ErrorPieza | null {
  if (!n) return null
  const t = n.type
  if (!TIPOS.has(t)) return malo(n, `No se permite «${t}» dentro de una pieza propia.`)
  switch (t) {
    case 'Identifier':
      return revisarNombre(n, texto(n, 'name'))
    case 'Literal': {
      const value = n.value
      if (value === null || typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return null
      if (value === undefined && typeof n.regex !== 'object') return null
      return malo(n, 'Solo valen textos, números, sí/no y nulo: ni expresiones regulares ni números gigantes.')
    }
    case 'VariableDeclaration':
      if (texto(n, 'kind') !== 'let' && texto(n, 'kind') !== 'const') return malo(n, 'Usa «let» o «const» para las variables: «var» no vale.')
      for (const decl of lista(n, 'declarations')) {
        const bad = revisarPatron(campo(decl, 'id'))
        if (bad) return bad
        const init = campo(decl, 'init')
        if (init) {
          const one = revisar(init)
          if (one) return one
        }
      }
      return null
    case 'FunctionDeclaration':
    case 'FunctionExpression':
    case 'ArrowFunctionExpression':
      return revisarFuncion(n)
    case 'CallExpression':
      return revisarLlamada(n)
    case 'MemberExpression': {
      if (booleano(n, 'computed')) {
        const bad = revisar(campo(n, 'property'))
        if (bad) return bad
      } else {
        const prop = campo(n, 'property')
        if (prop && prop.type === 'Identifier') {
          const bad = revisarNombre(prop, texto(prop, 'name'))
          if (bad) return bad
        } else if (prop && prop.type !== 'PrivateIdentifier') return malo(prop, 'Esa propiedad no vale.')
        if (prop?.type === 'PrivateIdentifier') return malo(prop, 'Las propiedades privadas no valen.')
      }
      return revisar(campo(n, 'object'))
    }
    case 'ObjectExpression': {
      for (const prop of lista(n, 'properties')) {
        if (prop.type === 'SpreadElement') {
          const bad = revisar(campo(prop, 'argument'))
          if (bad) return bad
          continue
        }
        if (prop.type !== 'Property') return malo(prop, 'En un objeto solo valen propiedades normales, sin getters ni setters.')
        if (texto(prop, 'kind') !== 'init' || booleano(prop, 'method')) return malo(prop, 'En un objeto solo valen propiedades normales, sin getters, setters ni métodos.')
        if (booleano(prop, 'computed')) {
          const bad = revisar(campo(prop, 'key'))
          if (bad) return bad
        } else {
          const key = campo(prop, 'key')
          if (!key) return malo(prop, 'La propiedad no tiene nombre.')
          if (key.type === 'Identifier') {
            const bad = revisarNombre(key, texto(key, 'name'))
            if (bad) return bad
          } else if (key.type === 'Literal' && typeof key.value === 'string' && claveProhibida(key.value)) return malo(key, `No se puede usar «${key.value}» como clave.`)
        }
        const bad = revisar(campo(prop, 'value'))
        if (bad) return bad
      }
      return null
    }
    case 'ArrayExpression': {
      for (const element of lista(n, 'elements')) {
        const bad = revisar(element)
        if (bad) return bad
      }
      return null
    }
    case 'SpreadElement':
      return revisar(campo(n, 'argument'))
    case 'RestElement':
      return revisarPatron(campo(n, 'argument'))
    case 'Property':
      return malo(n, 'Esa propiedad no está en su sitio.')
    case 'BinaryExpression': {
      if (!OPERADORES_BINARIOS.has(texto(n, 'operator'))) return malo(n, `El operador «${texto(n, 'operator')}» no vale.`)
      return revisar(campo(n, 'left')) ?? revisar(campo(n, 'right'))
    }
    case 'LogicalExpression': {
      if (!OPERADORES_LOGICOS.has(texto(n, 'operator'))) return malo(n, `El operador «${texto(n, 'operator')}» no vale.`)
      return revisar(campo(n, 'left')) ?? revisar(campo(n, 'right'))
    }
    case 'UnaryExpression': {
      if (!OPERADORES_UNARIOS.has(texto(n, 'operator'))) return malo(n, `El operador «${texto(n, 'operator')}» no vale.`)
      return revisar(campo(n, 'argument'))
    }
    case 'UpdateExpression': {
      if (texto(n, 'operator') !== '++' && texto(n, 'operator') !== '--') return malo(n, 'Solo valen ++ y --.')
      return revisar(campo(n, 'argument'))
    }
    case 'AssignmentExpression': {
      const op = texto(n, 'operator')
      if (!OPERADORES_ASIGNACION.has(op)) return malo(n, `La asignación «${op}» no vale.`)
      const left = campo(n, 'left')
      if (!left) return malo(n, 'La asignación no tiene destino.')
      if (left.type === 'MemberExpression') {
        const bad = revisar(left)
        if (bad) return bad
      } else if (left.type === 'Identifier' || left.type === 'ObjectPattern' || left.type === 'ArrayPattern') {
        const bad = revisarPatron(left)
        if (bad) return bad
      } else return malo(left, 'Eso no se puede asignar.')
      return revisar(campo(n, 'right'))
    }
    case 'ConditionalExpression':
      return revisar(campo(n, 'test')) ?? revisar(campo(n, 'consequent')) ?? revisar(campo(n, 'alternate'))
    case 'IfStatement':
      return revisar(campo(n, 'test')) ?? revisar(campo(n, 'consequent')) ?? revisar(campo(n, 'alternate'))
    case 'ForStatement': {
      const init = campo(n, 'init')
      if (init) {
        const bad = revisar(init)
        if (bad) return bad
      }
      const test = campo(n, 'test')
      if (test) {
        const bad = revisar(test)
        if (bad) return bad
      }
      const update = campo(n, 'update')
      if (update) {
        const bad = revisar(update)
        if (bad) return bad
      }
      return revisar(campo(n, 'body'))
    }
    case 'ForOfStatement': {
      if (booleano(n, 'await')) return malo(n, '«for await» no vale.')
      const left = campo(n, 'left')
      if (left?.type === 'VariableDeclaration') {
        if (texto(left, 'kind') !== 'let' && texto(left, 'kind') !== 'const') return malo(left, 'Usa «let» o «const» en el «for of».')
        const bad = revisarPatron(campo(lista(left, 'declarations')[0] ?? left, 'id'))
        if (bad) return bad
      } else {
        const bad = revisarPatron(left)
        if (bad) return bad
      }
      return revisar(campo(n, 'right')) ?? revisar(campo(n, 'body'))
    }
    case 'WhileStatement':
      return revisar(campo(n, 'test')) ?? revisar(campo(n, 'body'))
    case 'BreakStatement':
    case 'ContinueStatement':
      if (campo(n, 'label')) return malo(n, 'Las etiquetas no valen.')
      return null
    case 'ReturnStatement': {
      const arg = campo(n, 'argument')
      return arg ? revisar(arg) : null
    }
    case 'TemplateLiteral': {
      for (const expr of lista(n, 'expressions')) {
        const bad = revisar(expr)
        if (bad) return bad
      }
      return null
    }
    case 'TemplateElement':
    case 'EmptyStatement':
      return null
    case 'ExpressionStatement': {
      const expr = campo(n, 'expression')
      return expr ? revisar(expr) : null
    }
    case 'BlockStatement': {
      for (const one of lista(n, 'body')) {
        const bad = revisar(one)
        if (bad) return bad
      }
      return null
    }
    case 'Program': {
      for (const one of lista(n, 'body')) {
        const bad = revisar(one)
        if (bad) return bad
      }
      return null
    }
    default:
      return malo(n, `No se permite «${t}» dentro de una pieza propia.`)
  }
}

/** Revisa el guion entero. Devuelve el primer problema o nulo si vale. */
export function revisarGuion(code: string): ErrorPieza | null {
  if (typeof code !== 'string' || !code.trim()) return { mensaje: 'El guion está vacío.', linea: 1, columna: 1 }
  if (code.length > LIMITE_GUION) return { mensaje: `El guion pasa de ${LIMITE_GUION} caracteres.`, linea: 1, columna: 1 }
  let program: Ast
  try {
    program = parse(code, { ecmaVersion: 2023, sourceType: 'script', locations: true, allowReturnOutsideFunction: true }) as unknown as Ast
  } catch (error) {
    const found = error as { message?: unknown; loc?: { line?: number; column?: number } }
    return {
      mensaje: `El guion no se entiende: ${typeof found.message === 'string' ? found.message.replace(/\s*\(\d+:\d+\)$/, '') : 'error de sintaxis'}.`,
      linea: found.loc?.line ?? 1,
      columna: (found.loc?.column ?? 0) + 1,
    }
  }
  try {
    return revisar(program)
  } catch {
    // Solo falla por anidar tanto que se agota la pila.
    return { mensaje: 'El guion anida demasiadas cosas unas dentro de otras: simplifícalo.', linea: 1, columna: 1 }
  }
}
