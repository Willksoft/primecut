/**
 * El intérprete de las piezas propias: ejecuta el árbol revisado con ámbitos, topes y errores
 * controlados. Nunca evalúa texto ni entrega objetos del entorno.
 */
import type { ErrorPieza } from './ownpiece-parse.ts'
import {
  FalloGuion, LIMITE_ARRAY, LIMITE_LLAMADAS, LIMITE_PASOS, LIMITE_TEXTO, SenalBreak, SenalContinue,
  SenalRetorno, buscar, campo, cobrar, comoClave, declarar, esAnfitrion, esArreglo, esFuncion, esNativa, esObjeto,
  finito, lista, nuevoEntorno, nuevoObjeto, requerirNumero, requerirTexto, revisarClave, texto,
  OPERACIONES_COMPUESTAS, type AjusteDeclarado, type AjustesGuardados, type Ast, type Contexto, type Entorno, type FuncionGuion, type ImagenFuente, type LienzoEnvoltorio, type Valor,
} from './ownpiece-types.ts'
import { anfitrionMath, familiaDeFuente, nativa } from './ownpiece-canvas.ts'
import { ayudas } from './ownpiece-helpers.ts'

export interface OpcionesEjecucion {
  ancho: number
  alto: number
  segundos: number
  duracion: number
  escala: number
  texto?: string
  segundo?: string
  valor?: number
  colores?: string[]
  fotos?: ImagenFuente[]
  obtenerFoto?: (indice: number) => ImagenFuente | null
  obtenerModelo?: Contexto['obtenerModelo']
  ajustes?: AjustesGuardados
}

/** Deja el entorno listo y ejecuta el programa una vez. Devuelve los pasos y el primer error. */
export function ejecutarPrograma(programa: Ast, opciones: OpcionesEjecucion, envoltorio: LienzoEnvoltorio): { ok: boolean; error?: ErrorPieza; pasos: number; ajustes: AjusteDeclarado[] } {
  const ctx: Contexto = {
    actual: null,
    escala: opciones.escala,
    lienzo: envoltorio,
    pasos: 0,
    llamadas: 0,
    fotos: opciones.fotos ?? [],
    obtenerFoto: opciones.obtenerFoto ?? (() => null),
    obtenerModelo: opciones.obtenerModelo ?? (() => null),
    familia: familiaDeFuente('inter'),
    ajustesValores: opciones.ajustes ?? {},
    ajustesDeclarados: [],
  }
  const global = nuevoEntorno(null)
  for (const [nombre, valor] of ayudas(ctx)) declarar(global, nombre, valor, true)
  declarar(global, 'Math', anfitrionMath, true)
  declarar(global, 'String', nativa('String', (args) => medido(ctx, comoTexto(args[0]))), true)
  declarar(global, 'Number', nativa('Number', (args) => Number(comoTexto(args[0]))), true)
  declarar(global, 't', opciones.segundos, true)
  declarar(global, 'dur', opciones.duracion, true)
  declarar(global, 'W', opciones.ancho, true)
  declarar(global, 'H', opciones.alto, true)
  declarar(global, 'g', envoltorio.anfitrion, true)
  declarar(global, 'texto', opciones.texto ?? '', true)
  declarar(global, 'segundo', opciones.segundo ?? '', true)
  declarar(global, 'lineas', (opciones.texto ?? '').split('\n'), true)
  declarar(global, 'valor', opciones.valor ?? 0, true)
  declarar(global, 'colores', [...(opciones.colores ?? [])], true)
  declarar(global, 'color', (opciones.colores ?? [])[0] ?? '#ffffff', true)
  try {
    ejecutarBloque(lista(programa, 'body'), global, ctx)
    return { ok: true, pasos: ctx.pasos, ajustes: ctx.ajustesDeclarados }
  } catch (error) {
    if (error instanceof SenalRetorno) return { ok: true, pasos: ctx.pasos, ajustes: ctx.ajustesDeclarados }
    if (error instanceof FalloGuion) {
      const loc = ctx.actual?.loc as { start?: { line?: number; column?: number } } | null | undefined
      return { ok: false, pasos: ctx.pasos, ajustes: ctx.ajustesDeclarados, error: { mensaje: error.message, linea: error.linea || (loc?.start?.line ?? 1), columna: error.columna || ((loc?.start?.column ?? 0) + 1) } }
    }
    return { ok: false, pasos: ctx.pasos, ajustes: ctx.ajustesDeclarados, error: { mensaje: 'El guion falló por dentro.', linea: 1, columna: 1 } }
  }
}

// ---------- El intérprete ----------

export function paso(ctx: Contexto): void {
  ctx.pasos++
  if (ctx.pasos > LIMITE_PASOS) throw new FalloGuion(`El guion pasa de ${LIMITE_PASOS} pasos en un cuadro: simplifícalo.`)
}

export function entrar(ctx: Contexto): void {
  ctx.llamadas++
  if (ctx.llamadas > LIMITE_LLAMADAS) throw new FalloGuion(`El guion llama a funciones demasiado hondo (más de ${LIMITE_LLAMADAS}).`)
}

export function ejecutarBloque(body: Ast[], env: Entorno, ctx: Contexto): void {
  // Las funciones declaradas se conocen en todo el bloque.
  for (const stmt of body) if (stmt.type === 'FunctionDeclaration') ejecutar(stmt, env, ctx)
  for (const stmt of body) if (stmt.type !== 'FunctionDeclaration') ejecutar(stmt, env, ctx)
}

export function ejecutar(n: Ast, env: Entorno, ctx: Contexto): void {
  ctx.actual = n
  paso(ctx)
  switch (n.type) {
    case 'ExpressionStatement': {
      const expr = campo(n, 'expression')
      if (expr) evaluar(expr, env, ctx)
      return
    }
    case 'BlockStatement': {
      ejecutarBloque(lista(n, 'body'), nuevoEntorno(env), ctx)
      return
    }
    case 'EmptyStatement':
      return
    case 'VariableDeclaration': {
      for (const decl of lista(n, 'declarations')) {
        const init = campo(decl, 'init')
        const valor = init ? evaluar(init, env, ctx) : undefined
        enlazar(campo(decl, 'id'), valor, env, texto(n, 'kind') === 'const', ctx)
      }
      return
    }
    case 'FunctionDeclaration': {
      const id = campo(n, 'id')
      if (!id) return
      const nombre = texto(id, 'name')
      declarar(env, nombre, crearFuncion(n, env), false)
      return
    }
    case 'IfStatement': {
      const test = campo(n, 'test')
      if (test && verdad(evaluar(test, env, ctx))) ejecutar(campo(n, 'consequent') ?? n, nuevoEntorno(env), ctx)
      else {
        const alt = campo(n, 'alternate')
        if (alt) ejecutar(alt, nuevoEntorno(env), ctx)
      }
      return
    }
    case 'ForStatement': {
      const loop = nuevoEntorno(env)
      const init = campo(n, 'init')
      if (init) {
        if (init.type === 'VariableDeclaration') ejecutar(init, loop, ctx)
        else evaluar(init, loop, ctx)
      }
      const test = campo(n, 'test')
      const body = campo(n, 'body')
      const update = campo(n, 'update')
      for (let vueltas = 0; ; vueltas++) {
        paso(ctx)
        if (vueltas > LIMITE_PASOS) throw new FalloGuion('El «for» no termina.')
        if (test && !verdad(evaluar(test, loop, ctx))) break
        try {
          if (body) ejecutar(body, loop, ctx)
        } catch (error) {
          if (error instanceof SenalBreak) break
          if (!(error instanceof SenalContinue)) throw error
        }
        if (update) evaluar(update, loop, ctx)
      }
      return
    }
    case 'ForOfStatement': {
      const loop = nuevoEntorno(env)
      const right = campo(n, 'right')
      if (!right) return
      const iterable = evaluar(right, env, ctx)
      const items: Valor[] = esArreglo(iterable) ? iterable : typeof iterable === 'string' ? [...iterable] : (() => {
        throw new FalloGuion('«for of» recorre listas y textos, no objetos.')
      })()
      if (items.length > LIMITE_ARRAY) throw new FalloGuion(`La lista pasa de ${LIMITE_ARRAY} elementos.`)
      if (typeof iterable === 'string') cobrar(ctx, items.length)
      const body = campo(n, 'body')
      const left = campo(n, 'left')
      const declaracion = left?.type === 'VariableDeclaration' ? lista(left, 'declarations')[0] : null
      for (const item of items) {
        paso(ctx)
        if (declaracion) enlazar(campo(declaracion, 'id'), item, loop, texto(left ?? declaracion, 'kind') === 'const', ctx)
        else enlazar(left, item, loop, false, ctx, true)
        try {
          if (body) ejecutar(body, loop, ctx)
        } catch (error) {
          if (error instanceof SenalBreak) break
          if (!(error instanceof SenalContinue)) throw error
        }
      }
      return
    }
    case 'WhileStatement': {
      const test = campo(n, 'test')
      const body = campo(n, 'body')
      for (let vueltas = 0; ; vueltas++) {
        paso(ctx)
        if (vueltas > LIMITE_PASOS) throw new FalloGuion('El «while» no termina.')
        if (test && !verdad(evaluar(test, env, ctx))) break
        try {
          if (body) ejecutar(body, env, ctx)
        } catch (error) {
          if (error instanceof SenalBreak) break
          if (!(error instanceof SenalContinue)) throw error
        }
      }
      return
    }
    case 'BreakStatement':
      throw new SenalBreak()
    case 'ContinueStatement':
      throw new SenalContinue()
    case 'ReturnStatement': {
      const arg = campo(n, 'argument')
      throw new SenalRetorno(arg ? evaluar(arg, env, ctx) : undefined)
    }
    default:
      evaluar(n, env, ctx)
  }
}

export function verdad(v: Valor): boolean {
  return !(v === false || v === 0 || v === '' || v === null || v === undefined || (typeof v === 'number' && Number.isNaN(v)))
}

export function crearFuncion(n: Ast, env: Entorno): FuncionGuion {
  return { tipo: 'funcion', params: lista(n, 'params'), body: campo(n, 'body') ?? n, expresion: n.type === 'ArrowFunctionExpression' && (campo(n, 'body')?.type !== 'BlockStatement'), cierre: env }
}

/** Reparte `valor` en el patrón: declarando nombres nuevos o, con `asigna`, cambiando los que ya hay. */
export function enlazar(patron: Ast | null, valor: Valor, env: Entorno, constante: boolean, ctx: Contexto, asigna = false): void {
  if (!patron) return
  switch (patron.type) {
    case 'Identifier':
      if (asigna) asignar(patron, valor, env, ctx)
      else declarar(env, texto(patron, 'name'), valor, constante)
      return
    case 'AssignmentPattern': {
      const porDefecto = campo(patron, 'right')
      const elegido = valor === undefined && porDefecto ? evaluar(porDefecto, env, ctx) : valor
      enlazar(campo(patron, 'left'), elegido, env, constante, ctx, asigna)
      return
    }
    case 'RestElement': {
      const resto = esArreglo(valor) ? valor.slice() : typeof valor === 'string' ? [...valor] : []
      cobrar(ctx, resto.length)
      enlazar(campo(patron, 'argument'), resto, env, constante, ctx, asigna)
      return
    }
    case 'ArrayPattern': {
      const items = esArreglo(valor) ? valor : typeof valor === 'string' ? [...valor] : []
      if (typeof valor === 'string') cobrar(ctx, items.length)
      lista(patron, 'elements').forEach((one, i) => enlazar(one, items[i], env, constante, ctx, asigna))
      return
    }
    case 'ObjectPattern': {
      for (const prop of lista(patron, 'properties')) {
        if (prop.type === 'RestElement') {
          const resto = nuevoObjeto()
          if (esObjeto(valor)) cobrar(ctx, Object.keys(valor).length)
          if (esObjeto(valor)) for (const key of Object.keys(valor)) if (!lista(patron, 'properties').some((p) => p !== prop && texto(campo(p, 'key') ?? p, 'name') === key)) resto[key] = valor[key]
          enlazar(campo(prop, 'argument'), resto, env, constante, ctx, asigna)
          continue
        }
        const key = campo(prop, 'key')
        const clave = key ? (key.type === 'Identifier' ? texto(key, 'name') : key.type === 'Literal' ? String(key.value) : '') : ''
        const dado = esObjeto(valor) && Object.hasOwn(valor, clave) ? valor[clave] : undefined
        enlazar(campo(prop, 'value'), dado, env, constante, ctx, asigna)
      }
      return
    }
    default:
      throw new FalloGuion('Esa forma de desestructurar no vale.')
  }
}

export function evaluar(n: Ast, env: Entorno, ctx: Contexto): Valor {
  ctx.actual = n
  paso(ctx)
  switch (n.type) {
    case 'Literal': {
      const value = n.value
      if (value === undefined) return null
      return value as Valor
    }
    case 'TemplateLiteral': {
      const parts = lista(n, 'quasis').map((q) => {
        const cooked = q.value as { cooked?: unknown } | undefined
        return typeof cooked?.cooked === 'string' ? cooked.cooked : ''
      })
      const exprs = lista(n, 'expressions')
      let out = parts[0] ?? ''
      exprs.forEach((expr, i) => {
        out += comoTexto(evaluar(expr, env, ctx)) + (parts[i + 1] ?? '')
      })
      return medido(ctx, out)
    }
    case 'Identifier': {
      const name = texto(n, 'name')
      const found = buscar(env, name)
      if (!found) throw new FalloGuion(`No existe «${name}».`)
      return found.valor
    }
    case 'ArrayExpression': {
      const out: Valor[] = []
      for (const el of lista(n, 'elements')) {
        if (el.type === 'SpreadElement') {
          const value = evaluar(campo(el, 'argument') ?? el, env, ctx)
          if (!esArreglo(value)) throw new FalloGuion('Solo se puede repartir una lista con «...».')
          cobrar(ctx, value.length)
          for (const one of value) {
            if (out.length >= LIMITE_ARRAY) throw new FalloGuion(`La lista pasa de ${LIMITE_ARRAY} elementos.`)
            out.push(one)
          }
        } else out.push(evaluar(el, env, ctx))
        if (out.length > LIMITE_ARRAY) throw new FalloGuion(`La lista pasa de ${LIMITE_ARRAY} elementos.`)
      }
      return out
    }
    case 'ObjectExpression': {
      const out = nuevoObjeto()
      for (const prop of lista(n, 'properties')) {
        if (prop.type === 'SpreadElement') {
          const value = evaluar(campo(prop, 'argument') ?? prop, env, ctx)
          if (!esObjeto(value)) throw new FalloGuion('Solo se puede repartir un objeto con «...».')
          cobrar(ctx, Object.keys(value).length)
          for (const key of Object.keys(value)) {
            revisarClave(key)
            out[key] = value[key]
          }
          continue
        }
        const key = campo(prop, 'key')
        if (!key) continue
        const clave = prop.computed === true ? revisarClaveTexto(comoClave(evaluar(key, env, ctx))) : key.type === 'Identifier' ? texto(key, 'name') : String(key.value)
        revisarClave(clave)
        out[clave] = evaluar(campo(prop, 'value') ?? prop, env, ctx)
      }
      return out
    }
    case 'FunctionExpression':
    case 'ArrowFunctionExpression':
      return crearFuncion(n, env)
    case 'UnaryExpression': {
      const op = texto(n, 'operator')
      if (op === 'typeof') {
        const arg = campo(n, 'argument')
        const v = arg ? evaluar(arg, env, ctx) : undefined
        if (v === undefined) return 'undefined'
        if (v === null) return 'object'
        if (esArreglo(v)) return 'object'
        if (esFuncion(v) || esNativa(v)) return 'function'
        return typeof v
      }
      const v = evaluar(campo(n, 'argument') ?? n, env, ctx)
      if (op === '!') return !verdad(v)
      const num = requerirNumero(v, `el operador ${op}`)
      if (op === '-') return -num
      if (op === '+') return num
      if (op === '~') return ~num
      throw new FalloGuion(`El operador «${op}» no vale.`)
    }
    case 'UpdateExpression': {
      const arg = campo(n, 'argument')
      if (!arg) throw new FalloGuion('El ++ no tiene destino.')
      const antes = leer(arg, env, ctx)
      const n2 = requerirNumero(antes, texto(n, 'operator')) + (texto(n, 'operator') === '++' ? 1 : -1)
      asignar(arg, n2, env, ctx)
      return n.prefix === true ? n2 : antes
    }
    case 'BinaryExpression': {
      const op = texto(n, 'operator')
      const left = evaluar(campo(n, 'left') ?? n, env, ctx)
      const right = evaluar(campo(n, 'right') ?? n, env, ctx)
      if (op === '+') {
        if (typeof left === 'string' || typeof right === 'string') {
          return medido(ctx, comoTexto(left) + comoTexto(right))
        }
        return requerirNumero(left, 'la suma') + requerirNumero(right, 'la suma')
      }
      if (['==', '!=', '===', '!==', '<', '<=', '>', '>='].includes(op)) {
        // Mayor y menor solo entre datos sueltos: convertir una lista o un objeto no tiene sentido aquí.
        if (op.startsWith('<') || op.startsWith('>'))
          for (const side of [left, right]) if (typeof side === 'object' && side !== null) throw new FalloGuion(`«${op}» compara números o textos, no listas ni objetos.`)
        const a = left as number | string | boolean | null | undefined
        const b = right as number | string | boolean | null | undefined
        switch (op) {
          case '==': return a === b
          case '!=': return a !== b
          case '===': return a === b
          case '!==': return a !== b
          case '<': return (a as number | string) < (b as number | string)
          case '<=': return (a as number | string) <= (b as number | string)
          case '>': return (a as number | string) > (b as number | string)
          default: return (a as number | string) >= (b as number | string)
        }
      }
      const a = requerirNumero(left, `el operador ${op}`)
      const b = requerirNumero(right, `el operador ${op}`)
      switch (op) {
        case '-': return a - b
        case '*': return a * b
        case '/': return b === 0 ? 0 : a / b
        case '%': return b === 0 ? 0 : a % b
        case '**': return a ** b
        case '&': return a & b
        case '|': return a | b
        case '^': return a ^ b
        case '<<': return a << b
        case '>>': return a >> b
        case '>>>': return a >>> b
        default: throw new FalloGuion(`El operador «${op}» no vale.`)
      }
    }
    case 'LogicalExpression': {
      const op = texto(n, 'operator')
      const left = evaluar(campo(n, 'left') ?? n, env, ctx)
      if (op === '&&') return verdad(left) ? evaluar(campo(n, 'right') ?? n, env, ctx) : left
      if (op === '||') return verdad(left) ? left : evaluar(campo(n, 'right') ?? n, env, ctx)
      return left ?? evaluar(campo(n, 'right') ?? n, env, ctx)
    }
    case 'ConditionalExpression':
      return verdad(evaluar(campo(n, 'test') ?? n, env, ctx)) ? evaluar(campo(n, 'consequent') ?? n, env, ctx) : evaluar(campo(n, 'alternate') ?? n, env, ctx)
    case 'MemberExpression': {
      const object = evaluar(campo(n, 'object') ?? n, env, ctx)
      const key = n.computed === true ? comoClave(evaluar(campo(n, 'property') ?? n, env, ctx)) : texto(campo(n, 'property') ?? n, 'name')
      return leerPropiedad(object, key, ctx)
    }
    case 'CallExpression': {
      const callee = campo(n, 'callee')
      if (!callee) return undefined
      const args = lista(n, 'arguments').map((a) => evaluar(a, env, ctx))
      if (callee.type === 'MemberExpression') {
        const object = evaluar(campo(callee, 'object') ?? callee, env, ctx)
        const key = callee.computed === true ? comoClave(evaluar(campo(callee, 'property') ?? callee, env, ctx)) : texto(campo(callee, 'property') ?? callee, 'name')
        return llamar(leerPropiedad(object, key, ctx), args, ctx)
      }
      const fn = evaluar(callee, env, ctx)
      return llamar(fn, args, ctx)
    }
    case 'AssignmentExpression': {
      const op = texto(n, 'operator')
      const right = evaluar(campo(n, 'right') ?? n, env, ctx)
      const left = campo(n, 'left')
      if (!left) throw new FalloGuion('La asignación no tiene destino.')
      if (op === '=') {
        asignar(left, right, env, ctx)
        return right
      }
      const antes = leer(left, env, ctx)
      const operacion = OPERACIONES_COMPUESTAS[op]
      if (!operacion) throw new FalloGuion(`La asignación «${op}» no vale.`)
      const fake: Ast = { type: 'BinaryExpression', start: 0, end: 0, operator: operacion, left: { type: 'Literal', start: 0, end: 0, value: antes }, right: { type: 'Literal', start: 0, end: 0, value: right } } as unknown as Ast
      const out = evaluar(fake, env, ctx)
      asignar(left, out, env, ctx)
      return out
    }
    default:
      throw new FalloGuion(`No se puede ejecutar «${n.type}».`)
  }
}

export function revisarClaveTexto(clave: string): string {
  revisarClave(clave)
  return clave
}

export const comoTexto = (v: Valor): string => {
  if (typeof v === 'string') return v
  if (finito(v)) return String(v)
  if (typeof v === 'boolean' || v === null || v === undefined) return String(v)
  throw new FalloGuion('Ese valor no se puede convertir en texto.')
}

export function leer(n: Ast, env: Entorno, ctx: Contexto): Valor {
  if (n.type === 'Identifier') {
    const found = buscar(env, texto(n, 'name'))
    if (!found) throw new FalloGuion(`No existe «${texto(n, 'name')}».`)
    return found.valor
  }
  if (n.type === 'MemberExpression') {
    const object = evaluar(campo(n, 'object') ?? n, env, ctx)
    const key = n.computed === true ? comoClave(evaluar(campo(n, 'property') ?? n, env, ctx)) : texto(campo(n, 'property') ?? n, 'name')
    return leerPropiedad(object, key, ctx)
  }
  return evaluar(n, env, ctx)
}

export function asignar(n: Ast, valor: Valor, env: Entorno, ctx: Contexto): void {
  if (n.type === 'Identifier') {
    const name = texto(n, 'name')
    const found = buscar(env, name)
    if (!found) throw new FalloGuion(`No existe «${name}»: decláralo antes con «let».`)
    if (found.constante) throw new FalloGuion(`«${name}» es constante y no se puede cambiar: decláralo con «let».`)
    found.valor = valor
    return
  }
  if (n.type === 'MemberExpression') {
    const object = evaluar(campo(n, 'object') ?? n, env, ctx)
    const key = n.computed === true ? comoClave(evaluar(campo(n, 'property') ?? n, env, ctx)) : texto(campo(n, 'property') ?? n, 'name')
    escribirPropiedad(object, key, valor, ctx)
    return
  }
  if (n.type === 'ObjectPattern' || n.type === 'ArrayPattern') {
    enlazar(n, valor, env, false, ctx, true)
    return
  }
  throw new FalloGuion('Eso no se puede asignar.')
}

const METODOS_ARRAY = new Set(['push', 'pop', 'shift', 'unshift', 'slice', 'splice', 'join', 'indexOf', 'lastIndexOf', 'includes', 'concat', 'reverse', 'map', 'filter', 'forEach', 'some', 'every', 'reduce', 'fill', 'at', 'sort'])
const METODOS_TEXTO = new Set(['charAt', 'charCodeAt', 'includes', 'indexOf', 'lastIndexOf', 'slice', 'substring', 'substr', 'toUpperCase', 'toLowerCase', 'trim', 'trimStart', 'trimEnd', 'split', 'replace', 'replaceAll', 'startsWith', 'endsWith', 'repeat', 'padStart', 'padEnd', 'concat', 'at'])

export function leerPropiedad(object: Valor, clave: string, ctx: Contexto): Valor {
  paso(ctx)
  revisarClave(clave)
  if (esObjeto(object)) {
    revisarClave(clave)
    return Object.hasOwn(object, clave) ? object[clave] : undefined
  }
  if (esArreglo(object)) {
    if (clave === 'length') return object.length
    if (/^(0|[1-9]\d*)$/.test(clave)) return object[Number(clave)]
    revisarClave(clave)
    if (METODOS_ARRAY.has(clave)) return nativa(clave, (args) => llamarMetodo(object, clave, args, ctx))
    throw new FalloGuion(`Una lista no tiene «${clave}».`)
  }
  if (typeof object === 'string') {
    if (clave === 'length') return object.length
    if (/^(0|[1-9]\d*)$/.test(clave)) return object[Number(clave)] ?? ''
    revisarClave(clave)
    if (METODOS_TEXTO.has(clave)) return nativa(clave, (args) => llamarMetodo(object, clave, args, ctx))
    throw new FalloGuion(`Un texto no tiene «${clave}».`)
  }
  if (esAnfitrion(object)) return object.obtener(clave, ctx)
  if (typeof object === 'number' && clave === 'toFixed')
    return nativa(clave, (args) => medido(ctx, object.toFixed(Math.max(0, Math.min(20, Math.trunc(requerirNumero(args[0] ?? 0, 'toFixed decimales')))))))
  if (object === null || object === undefined) throw new FalloGuion(`No se puede leer «${clave}» de ${String(object)}.`)
  throw new FalloGuion(`Ese valor no tiene propiedades («${clave}»).`)
}

export function escribirPropiedad(object: Valor, clave: string, valor: Valor, ctx: Contexto): void {
  paso(ctx)
  revisarClave(clave)
  if (esObjeto(object)) {
    revisarClave(clave)
    object[clave] = valor
    return
  }
  if (esArreglo(object)) {
    revisarClave(clave)
    if (clave === 'length') throw new FalloGuion('El largo de una lista no se cambia a mano.')
    if (!/^(0|[1-9]\d*)$/.test(clave)) throw new FalloGuion(`Una lista no tiene la propiedad «${clave}».`)
    const index = Number(clave)
    if (index >= LIMITE_ARRAY) throw new FalloGuion(`La lista pasa de ${LIMITE_ARRAY} elementos.`)
    object[index] = valor
    return
  }
  if (esAnfitrion(object)) {
    object.poner(clave, valor, ctx)
    return
  }
  throw new FalloGuion(`No se puede escribir «${clave}» ahí.`)
}

export function llamarMetodo(object: Valor, clave: string, args: Valor[], ctx: Contexto): Valor {
  paso(ctx)
  if (esAnfitrion(object)) return object.llamar(clave, args, ctx)
  if (esArreglo(object)) return metodoArreglo(object, clave, args, ctx)
  if (typeof object === 'string') return metodoTexto(object, clave, args, ctx)
  if (esObjeto(object)) {
    if (!Object.hasOwn(object, clave)) throw new FalloGuion(`Ese objeto no tiene «${clave}».`)
    return llamar(object[clave], args, ctx)
  }
  throw new FalloGuion(`Ese valor no tiene métodos («${clave}»).`)
}

export function llamar(fn: Valor, args: Valor[], ctx: Contexto): Valor {
  paso(ctx)
  if (esNativa(fn)) return fn.llamar(args, ctx)
  if (!esFuncion(fn)) throw new FalloGuion('Eso no es una función.')
  entrar(ctx)
  try {
    const env = nuevoEntorno(fn.cierre)
    fn.params.forEach((param, i) => enlazar(param, args[i], env, false, ctx))
    if (fn.expresion) return evaluar(fn.body, env, ctx)
    const body = fn.body.type === 'BlockStatement' ? fn.body : null
    try {
      if (body) ejecutarBloque(lista(body, 'body'), env, ctx)
      else ejecutar(fn.body, env, ctx)
      return undefined
    } catch (error) {
      if (error instanceof SenalRetorno) return error.valor
      throw error
    }
  } finally {
    ctx.llamadas--
  }
}

export function metodoArreglo(arr: Valor[], clave: string, args: Valor[], ctx: Contexto): Valor {
  const item = (i: number): Valor => arr[i]
  switch (clave) {
    case 'push':
      for (const v of args) {
        if (arr.length >= LIMITE_ARRAY) throw new FalloGuion(`La lista pasa de ${LIMITE_ARRAY} elementos.`)
        arr.push(v)
      }
      return arr.length
    case 'pop':
      return arr.pop()
    case 'shift':
      return arr.shift()
    case 'unshift':
      for (const v of args) {
        if (arr.length >= LIMITE_ARRAY) throw new FalloGuion(`La lista pasa de ${LIMITE_ARRAY} elementos.`)
        arr.unshift(v)
      }
      return arr.length
    case 'slice': {
      const a = Math.trunc(requerirNumero(args[0] ?? 0, 'slice inicio'))
      const b = args[1] === undefined ? arr.length : Math.trunc(requerirNumero(args[1], 'slice fin'))
      const out = arr.slice(a, b)
      cobrar(ctx, out.length)
      return out
    }
    case 'splice': {
      const a = Math.trunc(requerirNumero(args[0] ?? 0, 'splice inicio'))
      const quit = args[1] === undefined ? arr.length - a : Math.max(0, Math.trunc(requerirNumero(args[1], 'splice cantidad')))
      if (arr.length - quit + Math.max(0, args.length - 2) > LIMITE_ARRAY) throw new FalloGuion(`La lista pasa de ${LIMITE_ARRAY} elementos.`)
      cobrar(ctx, arr.length)
      return arr.splice(a, quit, ...args.slice(2))
    }
    case 'join': {
      const sep = args[0] === undefined ? ',' : comoTexto(args[0])
      let out = ''
      cobrar(ctx, arr.length)
      for (let i = 0; i < arr.length; i++) {
        const v = arr[i]
        out += (i ? sep : '') + (v === null || v === undefined ? '' : comoTexto(v))
        if (out.length > LIMITE_TEXTO) throw new FalloGuion(`El texto pasa de ${LIMITE_TEXTO} caracteres.`)
      }
      return medido(ctx, out)
    }
    case 'indexOf':
      cobrar(ctx, arr.length)
      return arr.indexOf(args[0])
    case 'lastIndexOf':
      cobrar(ctx, arr.length)
      return arr.lastIndexOf(args[0])
    case 'includes':
      cobrar(ctx, arr.length)
      return arr.includes(args[0])
    case 'concat': {
      const total = args.reduce<number>((sum, v) => sum + (esArreglo(v) ? v.length : 1), arr.length)
      if (total > LIMITE_ARRAY) throw new FalloGuion(`La lista pasa de ${LIMITE_ARRAY} elementos.`)
      cobrar(ctx, total)
      const out = arr.slice()
      for (const v of args) {
        if (esArreglo(v)) for (const one of v) out.push(one)
        else out.push(v)
      }
      return out
    }
    case 'reverse':
      cobrar(ctx, arr.length)
      return arr.reverse()
    case 'sort': {
      const fn = args[0]
      cobrar(ctx, arr.length)
      if (fn === undefined) {
        const numbers = arr.every((v) => typeof v === 'number')
        if (!numbers && !arr.every((v) => typeof v === 'string')) throw new FalloGuion('«sort» sin función solo ordena números o textos: pásale una, como (a, b) => a.z - b.z.')
        return numbers ? (arr as number[]).sort((a, b) => a - b) : (arr as string[]).sort()
      }
      if (!esFuncion(fn) && !esNativa(fn)) throw new FalloGuion('«sort» necesita una función.')
      return arr.sort((a, b) => {
        const order = llamar(fn, [a, b], ctx)
        return finito(order) ? order : 0
      })
    }
    case 'fill': {
      const valor = args[0]
      const a = args[1] === undefined ? 0 : Math.trunc(requerirNumero(args[1], 'fill inicio'))
      const b = args[2] === undefined ? arr.length : Math.trunc(requerirNumero(args[2], 'fill fin'))
      for (let i = Math.max(0, a); i < Math.min(arr.length, b); i++) arr[i] = valor
      return arr
    }
    case 'at': {
      const i = Math.trunc(requerirNumero(args[0] ?? 0, 'at'))
      return arr[i < 0 ? arr.length + i : i]
    }
    case 'map':
    case 'filter':
    case 'forEach':
    case 'some':
    case 'every': {
      const fn = args[0]
      if (!esFuncion(fn) && !esNativa(fn)) throw new FalloGuion(`«${clave}» necesita una función.`)
      const out: Valor[] = []
      for (let i = 0; i < arr.length; i++) {
        paso(ctx)
        const r = llamar(fn, [item(i), i, arr], ctx)
        if (clave === 'map') out.push(r)
        else if (clave === 'filter') {
          if (verdad(r)) out.push(item(i))
        } else if (clave === 'some' && verdad(r)) return true
        else if (clave === 'every' && !verdad(r)) return false
      }
      if (clave === 'some') return false
      if (clave === 'every') return true
      return clave === 'forEach' ? undefined : out
    }
    case 'reduce': {
      const fn = args[0]
      if (!esFuncion(fn) && !esNativa(fn)) throw new FalloGuion('«reduce» necesita una función.')
      let i = 0
      let acc: Valor
      if (args.length > 1) acc = args[1]
      else {
        if (!arr.length) throw new FalloGuion('«reduce» de una lista vacía sin valor inicial.')
        acc = arr[0]
        i = 1
      }
      for (; i < arr.length; i++) {
        paso(ctx)
        acc = llamar(fn, [acc, item(i), i, arr], ctx)
      }
      return acc
    }
    default:
      throw new FalloGuion(`Una lista no tiene «${clave}».`)
  }
}

/** Un texto recién creado: dentro del tope y pagando su tamaño. */
function medido(ctx: Contexto, out: string): string {
  if (out.length > LIMITE_TEXTO) throw new FalloGuion(`El texto pasa de ${LIMITE_TEXTO} caracteres.`)
  cobrar(ctx, out.length / 8)
  return out
}

export function metodoTexto(texto_: string, clave: string, args: Valor[], ctx: Contexto): Valor {
  const out = hacerTexto(texto_, clave, args)
  if (typeof out === 'string') return medido(ctx, out)
  if (esArreglo(out)) cobrar(ctx, out.length + texto_.length / 8)
  else cobrar(ctx, texto_.length / 32)
  return out
}

function hacerTexto(texto_: string, clave: string, args: Valor[]): Valor {
  const str = (i: number): string => requerirTexto(args[i], `${clave} argumento ${i + 1}`)
  const indice = (v: Valor, def: number): number => (v === undefined ? def : Math.trunc(requerirNumero(v, `${clave} índice`)))
  switch (clave) {
    case 'charAt':
      return texto_.charAt(indice(args[0], 0))
    case 'charCodeAt': {
      const code = texto_.charCodeAt(indice(args[0], 0))
      return Number.isFinite(code) ? code : 0
    }
    case 'includes':
      return texto_.includes(str(0))
    case 'indexOf':
      return texto_.indexOf(str(0))
    case 'lastIndexOf':
      return texto_.lastIndexOf(str(0))
    case 'slice':
      return texto_.slice(indice(args[0], 0), args[1] === undefined ? undefined : indice(args[1], 0))
    case 'substring':
      return texto_.substring(indice(args[0], 0), args[1] === undefined ? undefined : indice(args[1], 0))
    case 'substr':
      return texto_.substr(indice(args[0], 0), args[1] === undefined ? undefined : Math.max(0, indice(args[1], 0)))
    case 'toUpperCase':
      return texto_.toUpperCase()
    case 'toLowerCase':
      return texto_.toLowerCase()
    case 'trim':
      return texto_.trim()
    case 'trimStart':
      return texto_.trimStart()
    case 'trimEnd':
      return texto_.trimEnd()
    case 'split': {
      const sep = args[0] === undefined ? undefined : str(0)
      const limit = args[1] === undefined ? undefined : Math.max(0, Math.min(LIMITE_ARRAY, indice(args[1], 0)))
      const out = sep === undefined ? (limit === undefined ? [texto_] : [texto_].slice(0, limit)) : texto_.split(sep, limit)
      if (out.length > LIMITE_ARRAY) throw new FalloGuion(`El texto se parte en más de ${LIMITE_ARRAY} trozos.`)
      return out
    }
    case 'replace':
    case 'replaceAll': {
      const search = str(0)
      if (!search) throw new FalloGuion(`«${clave}» con un texto vacío no vale.`)
      const repl = str(1)
      if (clave === 'replaceAll' && (texto_.length / search.length + 1) * repl.length > LIMITE_TEXTO) throw new FalloGuion(`El texto pasa de ${LIMITE_TEXTO} caracteres.`)
      const out = clave === 'replace' ? texto_.replace(search, repl) : texto_.replaceAll(search, repl)
      if (out.length > LIMITE_TEXTO) throw new FalloGuion(`El texto pasa de ${LIMITE_TEXTO} caracteres.`)
      return out
    }
    case 'startsWith':
      return texto_.startsWith(str(0))
    case 'endsWith':
      return texto_.endsWith(str(0))
    case 'repeat': {
      const n = Math.max(0, indice(args[0], 0))
      if (n > 1000 || texto_.length * n > LIMITE_TEXTO) throw new FalloGuion(`El texto pasa de ${LIMITE_TEXTO} caracteres.`)
      return texto_.repeat(n)
    }
    case 'padStart':
    case 'padEnd': {
      const largo = indice(args[0], 0)
      if (largo > LIMITE_TEXTO) throw new FalloGuion(`El texto pasa de ${LIMITE_TEXTO} caracteres.`)
      return clave === 'padStart' ? texto_.padStart(largo, args[1] === undefined ? ' ' : str(1)) : texto_.padEnd(largo, args[1] === undefined ? ' ' : str(1))
    }
    case 'concat': {
      let out = texto_
      for (let i = 0; i < args.length; i++) {
        out += comoTexto(args[i])
        if (out.length > LIMITE_TEXTO) throw new FalloGuion(`El texto pasa de ${LIMITE_TEXTO} caracteres.`)
      }
      return out
    }
    case 'at': {
      const i = Math.trunc(requerirNumero(args[0] ?? 0, 'at'))
      return texto_.at(i) ?? ''
    }
    case 'forEach':
      throw new FalloGuion('Los textos no tienen «forEach».')
    default:
      throw new FalloGuion(`Un texto no tiene «${clave}».`)
  }
}

