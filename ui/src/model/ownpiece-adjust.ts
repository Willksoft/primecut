/**
 * Los ajustes de una pieza propia: controles que el guion declara (o que se deducen de sus
 * literales) para que la persona cambie la pieza sin tocar el código. Todo lo que llega de
 * fuera se comprueba y se estrecha antes de entrar en el intérprete.
 */
import { parse } from 'acorn'
import { NOMBRES_PROHIBIDOS, revisarGuion } from './ownpiece-parse.ts'
import {
  FalloGuion, LIMITE_AJUSTES, LIMITE_NOMBRE_AJUSTE, LIMITE_TEXTO_AJUSTE, campo, finito, lista, nodo,
  nuevoObjeto, texto, type AjusteDeclarado, type AjustesGuardados, type Ast, type Contexto, type TipoAjuste,
  type ValorAjuste,
} from './ownpiece-types.ts'

const esObjetoPlano = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const esColor = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(v)

/** Un nombre de ajuste: corto, sin claves heredadas y sin repetirse. */
function nombreValido(v: unknown): string | null {
  if (typeof v !== 'string') return null
  const nombre = v.trim()
  if (!nombre || nombre.length > LIMITE_NOMBRE_AJUSTE) return null
  if (NOMBRES_PROHIBIDOS.has(nombre)) return null
  return nombre
}

/** Un punto dentro del cuadro de la pieza. */
function punto(v: unknown): { x: number; y: number } | null {
  if (!esObjetoPlano(v) || !finito(v.x) || !finito(v.y)) return null
  return { x: Math.max(0, Math.min(1, v.x)), y: Math.max(0, Math.min(1, v.y)) }
}

/** Deja solo los valores con forma segura: números finitos, textos cortos, sí/no y puntos. */
export function sanearAjustes(raw: unknown): AjustesGuardados {
  const out: AjustesGuardados = {}
  if (!esObjetoPlano(raw)) return out
  let cuantos = 0
  for (const [clave, valor] of Object.entries(raw)) {
    if (cuantos >= LIMITE_AJUSTES) break
    const nombre = nombreValido(clave)
    if (!nombre) continue
    if (finito(valor)) out[nombre] = valor
    else if (typeof valor === 'string') out[nombre] = valor.slice(0, LIMITE_TEXTO_AJUSTE)
    else if (typeof valor === 'boolean') out[nombre] = valor
    else {
      const p = punto(valor)
      if (p) out[nombre] = p
    }
    cuantos++
  }
  return out
}

/** Vuelve a poner en cada declaración el valor guardado (o el de fábrica), sin ejecutar el guion. */
export function valoresDeAjustes(declaraciones: AjusteDeclarado[], guardados: unknown): AjusteDeclarado[] {
  const valores = sanearAjustes(guardados)
  return declaraciones.map((a) => (a.automatico ? a : { ...a, valor: normalizarValor(a, valores[a.nombre]) }))
}

/** El valor que se usa para un ajuste declarado: el guardado si vale y, si no, el de fábrica. */
export function normalizarValor(ajuste: AjusteDeclarado, raw: unknown): ValorAjuste {
  switch (ajuste.tipo) {
    case 'numero': {
      const porDefecto = finito(ajuste.porDefecto) ? ajuste.porDefecto : 0
      if (!finito(raw)) return porDefecto
      const min = finito(ajuste.minimo) ? ajuste.minimo : porDefecto
      const max = finito(ajuste.maximo) ? ajuste.maximo : porDefecto
      return Math.max(Math.min(min, max), Math.min(Math.max(min, max), raw))
    }
    case 'color':
      return esColor(raw) ? raw : esColor(ajuste.porDefecto) ? ajuste.porDefecto : '#ffffff'
    case 'texto': {
      const porDefecto = typeof ajuste.porDefecto === 'string' ? ajuste.porDefecto : ''
      return (typeof raw === 'string' ? raw : porDefecto).slice(0, LIMITE_TEXTO_AJUSTE)
    }
    case 'siNo':
      return typeof raw === 'boolean' ? raw : ajuste.porDefecto === true
    case 'opcion': {
      const opciones = ajuste.opciones ?? []
      if (typeof raw === 'string' && opciones.includes(raw)) return raw
      return typeof ajuste.porDefecto === 'string' && opciones.includes(ajuste.porDefecto) ? ajuste.porDefecto : (opciones[0] ?? '')
    }
    case 'punto':
      return punto(raw) ?? punto(ajuste.porDefecto) ?? { x: 0.5, y: 0.5 }
  }
}

/** El valor que ve el guion: los puntos se entregan como objetos del propio intérprete. */
function materializar(ajuste: AjusteDeclarado): ValorAjuste {
  if (ajuste.tipo !== 'punto') return ajuste.valor
  const p = punto(ajuste.valor) ?? { x: 0.5, y: 0.5 }
  const objeto = nuevoObjeto()
  objeto.x = p.x
  objeto.y = p.y
  return objeto as unknown as ValorAjuste
}

/**
 * Declara un control y devuelve su valor actual. Si el guion lo declara dos veces (o dentro de
 * un bucle), cuenta una sola vez y devuelve el mismo valor.
 */
export function declararAjuste(ctx: Contexto, base: Omit<AjusteDeclarado, 'valor'>): ValorAjuste {
  const nombre = nombreValido(base.nombre) ?? (() => {
    throw new FalloGuion(`«${String(base.nombre)}» no vale como nombre de ajuste: usa hasta ${LIMITE_NOMBRE_AJUSTE} letras o números.`)
  })()
  const conocido = ctx.ajustesDeclarados.find((a) => a.nombre === nombre)
  if (conocido) return materializar(conocido)
  if (ctx.ajustesDeclarados.length >= LIMITE_AJUSTES)
    throw new FalloGuion(`La pieza declara más de ${LIMITE_AJUSTES} ajustes: agrupa los que sean parecidos.`)
  const guardado = Object.hasOwn(ctx.ajustesValores, nombre) ? ctx.ajustesValores[nombre] : undefined
  const declarado: AjusteDeclarado = { ...base, nombre, valor: normalizarValor({ ...base, valor: base.porDefecto }, guardado) }
  ctx.ajustesDeclarados.push(declarado)
  return materializar(declarado)
}

// ---------- Ajustes automáticos de los guiones que no declaran nada ----------

/** Nombres que el guion cambia en algún sitio: esos no valen como control automático. */
function nombresReasignados(program: Ast): Set<string> {
  const out = new Set<string>()
  const patron = (n: Ast | null): void => {
    if (!n) return
    if (n.type === 'Identifier') out.add(texto(n, 'name'))
    else if (n.type === 'AssignmentPattern') patron(campo(n, 'left'))
    else if (n.type === 'RestElement') patron(campo(n, 'argument'))
    else if (n.type === 'ObjectPattern') for (const prop of lista(n, 'properties')) patron(prop.type === 'RestElement' ? campo(prop, 'argument') : campo(prop, 'value'))
    else if (n.type === 'ArrayPattern') for (const el of lista(n, 'elements')) patron(el)
  }
  const visitar = (n: Ast | null): void => {
    if (!n) return
    if (n.type === 'AssignmentExpression') patron(campo(n, 'left'))
    else if (n.type === 'UpdateExpression') patron(campo(n, 'argument'))
    else if (n.type === 'ForOfStatement') {
      const left = campo(n, 'left')
      if (left && left.type !== 'VariableDeclaration') patron(left)
    }
    for (const key of Object.keys(n)) {
      if (key === 'loc' || key === 'start' || key === 'end' || key === 'type') continue
      const value = n[key]
      if (Array.isArray(value)) {
        for (const one of value) visitar(nodo(one))
      } else visitar(nodo(value))
    }
  }
  visitar(program)
  return out
}

/** «miColorFavorito» o «mi_color» → «Mi color favorito». */
function legible(variable: string): string {
  const words = variable
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ')
  if (!words) return variable
  return (words[0].toUpperCase() + words.slice(1)).slice(0, LIMITE_NOMBRE_AJUSTE)
}

function nombreUnico(nombre: string, variable: string, usados: Set<string>): string {
  if (!usados.has(nombre)) return nombre
  const conVariable = legible(variable)
  const base = usados.has(conVariable) ? `${nombre} (${variable})` : conVariable
  let final = base.slice(0, LIMITE_NOMBRE_AJUSTE)
  let n = 2
  while (usados.has(final)) final = `${base.slice(0, LIMITE_NOMBRE_AJUSTE - 4)} ${n++}`
  return final
}

function rangoDe(valor: number): { minimo: number; maximo: number; paso: number } {
  const entero = Number.isInteger(valor)
  const margen = Math.abs(valor) * 2
  if (valor > 0) return { minimo: 0, maximo: Math.max(entero ? 1 : 0.5, margen), paso: entero ? 1 : 0.01 }
  if (valor < 0) return { minimo: Math.min(entero ? -1 : -0.5, -margen), maximo: 0, paso: entero ? 1 : 0.01 }
  return { minimo: -1, maximo: 1, paso: entero ? 1 : 0.01 }
}

/** El comentario de la línea anterior, si lo hay. */
function comentarioPrevio(lines: string[], linea: number): string {
  const previa = lines[linea - 2]?.trim() ?? ''
  if (!previa.startsWith('//')) return ''
  return previa.slice(2).trim().slice(0, LIMITE_NOMBRE_AJUSTE)
}

/**
 * Ajustes que se pueden ofrecer sin que el guion declare nada: las constantes de nivel superior
 * con un literal (número, color, texto o sí/no). Cambiar una reescribe solo ese literal.
 */
export function ajustesAutomaticos(codigo: string): AjusteDeclarado[] {
  let program: Ast
  try {
    program = parse(codigo, { ecmaVersion: 2023, sourceType: 'script', locations: true, allowReturnOutsideFunction: true }) as unknown as Ast
  } catch {
    // Un guion que no se entiende no tiene ajustes que ofrecer.
    return []
  }
  const cambiadas = nombresReasignados(program)
  const lines = codigo.split('\n')
  const usados = new Set<string>()
  const out: AjusteDeclarado[] = []
  for (const stmt of lista(program, 'body')) {
    if (stmt.type !== 'VariableDeclaration') continue
    for (const decl of lista(stmt, 'declarations')) {
      if (out.length >= LIMITE_AJUSTES) return out
      const id = campo(decl, 'id')
      const init = campo(decl, 'init')
      if (!id || id.type !== 'Identifier' || !init || init.type !== 'Literal') continue
      const variable = texto(id, 'name')
      if (!variable || cambiadas.has(variable) || NOMBRES_PROHIBIDOS.has(variable)) continue
      const value = init.value
      const tipo: TipoAjuste | null =
        typeof value === 'number' && Number.isFinite(value) ? 'numero'
        : typeof value === 'boolean' ? 'siNo'
        : typeof value === 'string' ? (esColor(value) ? 'color' : 'texto')
        : null
      if (!tipo) continue
      const linea = (init.loc as { start?: { line?: number } } | undefined)?.start?.line ?? 1
      const sugerido = nombreValido(comentarioPrevio(lines, linea)) ?? legible(variable)
      const nombre = nombreUnico(sugerido, variable, usados)
      usados.add(nombre)
      const porDefecto = value as ValorAjuste
      out.push({
        nombre, tipo, valor: porDefecto, porDefecto, automatico: true, variable,
        ...(tipo === 'numero' ? rangoDe(value as number) : {}),
        ...(tipo === 'texto' && String(value).includes('\n') ? { multilinea: true } : {}),
      })
    }
  }
  return out
}

/**
 * Cambia el literal de una variable de nivel superior y devuelve el guion nuevo. Si no se puede,
 * devuelve el error y el guion queda como estaba.
 */
export function reescribirLiteral(codigo: string, variable: string, valor: unknown): { codigo: string } | { error: string } {
  let program: Ast
  try {
    program = parse(codigo, { ecmaVersion: 2023, sourceType: 'script', locations: true, allowReturnOutsideFunction: true }) as unknown as Ast
  } catch {
    return { error: 'El guion no se entiende.' }
  }
  for (const stmt of lista(program, 'body')) {
    if (stmt.type !== 'VariableDeclaration') continue
    for (const decl of lista(stmt, 'declarations')) {
      const id = campo(decl, 'id')
      const init = campo(decl, 'init')
      if (!id || id.type !== 'Identifier' || texto(id, 'name') !== variable || !init || init.type !== 'Literal') continue
      if (typeof init.start !== 'number' || typeof init.end !== 'number') return { error: 'No se pudo localizar el valor.' }
      const antes = init.value
      let literal: string | null = null
      if (typeof antes === 'number' && finito(valor)) literal = String(valor)
      else if (typeof antes === 'boolean' && typeof valor === 'boolean') literal = String(valor)
      else if (typeof antes === 'string' && typeof valor === 'string') literal = JSON.stringify(valor.slice(0, LIMITE_TEXTO_AJUSTE))
      if (literal === null) return { error: `«${variable}» no admite ese valor.` }
      const next = codigo.slice(0, init.start) + literal + codigo.slice(init.end)
      const problema = revisarGuion(next)
      return problema ? { error: problema.mensaje } : { codigo: next }
    }
  }
  return { error: `No encuentro la variable «${variable}».` }
}
