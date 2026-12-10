/**
 * Los valores del intérprete de las piezas propias y el lienzo que ve el guion.
 * Nada de esto conoce el navegador: solo describe lo permitido.
 */
import type { Node } from 'acorn'

/** Lo máximo que puede medir un guion. */
export const LIMITE_PASOS = 400_000
export const LIMITE_DIBUJOS = 20_000
export const LIMITE_LLAMADAS = 64
export const LIMITE_ARRAY = 20_000
export const LIMITE_TEXTO = 10_000

// ---------- Ajustes que declara el guion ----------

/** Cuántos controles puede ofrecer una pieza: más sería un formulario, no una pieza. */
export const LIMITE_AJUSTES = 40
export const LIMITE_NOMBRE_AJUSTE = 48
export const LIMITE_TEXTO_AJUSTE = 500

export type TipoAjuste = 'numero' | 'color' | 'texto' | 'siNo' | 'opcion' | 'punto'
export type ValorAjuste = number | string | boolean | { x: number; y: number }

/** Un control que el guion declara con `ajuste…` (o que se deduce de un literal, con `automatico`). */
export interface AjusteDeclarado {
  nombre: string
  tipo: TipoAjuste
  valor: ValorAjuste
  porDefecto: ValorAjuste
  /** Números. */
  minimo?: number
  maximo?: number
  paso?: number
  /** Lista cerrada de una opción. */
  opciones?: string[]
  /** Texto largo: el inspector lo enseña en varias líneas. */
  multilinea?: boolean
  /** Se dedujo de una variable de nivel superior; cambiarlo reescribe ese literal. */
  automatico?: boolean
  variable?: string
}

export type AjustesGuardados = Record<string, ValorAjuste>

// ---------- El lienzo que ve el guion ----------

export interface DegradadoLienzo {
  addColorStop(posicion: number, color: string): void
}

/** Lo que el intérprete necesita del lienzo real. En las pruebas y en el agente se usa uno falso. */
export interface ContextoLienzo {
  save(): void
  restore(): void
  translate(x: number, y: number): void
  rotate(angulo: number): void
  scale(x: number, y: number): void
  beginPath(): void
  moveTo(x: number, y: number): void
  lineTo(x: number, y: number): void
  arc(x: number, y: number, r: number, inicio: number, fin: number, antihorario?: boolean): void
  arcTo(x1: number, y1: number, x2: number, y2: number, r: number): void
  ellipse(x: number, y: number, rx: number, ry: number, giro: number, inicio: number, fin: number, antihorario?: boolean): void
  rect(x: number, y: number, ancho: number, alto: number): void
  roundRect(x: number, y: number, ancho: number, alto: number, radio?: number | number[]): void
  bezierCurveTo(x1: number, y1: number, x2: number, y2: number, x3: number, y3: number): void
  quadraticCurveTo(x1: number, y1: number, x2: number, y2: number): void
  closePath(): void
  fill(): void
  stroke(): void
  clip(): void
  fillRect(x: number, y: number, ancho: number, alto: number): void
  strokeRect(x: number, y: number, ancho: number, alto: number): void
  fillText(texto: string, x: number, y: number): void
  strokeText(texto: string, x: number, y: number): void
  measureText(texto: string): { width: number }
  createLinearGradient(x0: number, y0: number, x1: number, y1: number): DegradadoLienzo
  createRadialGradient(x0: number, y0: number, r0: number, x1: number, y1: number, r1: number): DegradadoLienzo
  createConicGradient(inicio: number, x: number, y: number): DegradadoLienzo
  setLineDash(tramos: number[]): void
  drawImage(imagen: ImagenFuente, x: number, y: number, ancho: number, alto: number): void
  fillStyle: string | DegradadoLienzo
  strokeStyle: string | DegradadoLienzo
  lineWidth: number
  lineCap: string
  lineJoin: string
  globalAlpha: number
  globalCompositeOperation: string
  shadowColor: string
  shadowBlur: number
  shadowOffsetX: number
  shadowOffsetY: number
  textAlign: string
  textBaseline: string
  font: string
  filter: string
}

export interface ImagenFuente {
  width: number
  height: number
}

export type FuncionGuion = {
  tipo: 'funcion'
  params: Ast[]
  body: Ast
  expresion: boolean
  cierre: Entorno
}

export type Nativa = { tipo: 'nativa'; nombre: string; llamar: (args: Valor[], ctx: Contexto) => Valor }
export type Anfitrion = {
  tipo: 'anfitrion'
  nombre: string
  obtener: (clave: string, ctx: Contexto) => Valor
  poner: (clave: string, valor: Valor, ctx: Contexto) => void
  llamar: (clave: string, args: Valor[], ctx: Contexto) => Valor
}

export interface ObjetoGuion {
  [key: string]: Valor
}
export type ListaValores = Valor[]
export type Valor = number | string | boolean | null | undefined | ObjetoGuion | ListaValores | FuncionGuion | Nativa | Anfitrion | ImagenFuente

export interface Variable {
  valor: Valor
  constante: boolean
}

export interface Entorno {
  vars: Map<string, Variable>
  padre: Entorno | null
}

export type Ast = Node & { [key: string]: unknown }

export const nodo = (value: unknown): Ast | null => (typeof value === 'object' && value !== null && typeof (value as { type?: unknown }).type === 'string' ? (value as Ast) : null)
export const campo = (n: Ast, key: string): Ast | null => nodo(n[key])
export const lista = (n: Ast, key: string): Ast[] => (Array.isArray(n[key]) ? (n[key] as unknown[]).map(nodo).filter((x): x is Ast => x !== null) : [])
export const texto = (n: Ast, key: string): string => (typeof n[key] === 'string' ? (n[key] as string) : '')

export const finito = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

export class FalloGuion extends Error {
  linea: number
  columna: number
  constructor(mensaje: string, linea = 0, columna = 0) {
    super(mensaje)
    this.linea = linea
    this.columna = columna
  }
}

export class SenalRetorno {
  valor: Valor
  constructor(valor: Valor) {
    this.valor = valor
  }
}
export class SenalBreak {}
export class SenalContinue {}

export const objetosGuion = new WeakSet<object>()
export const esObjeto = (v: Valor): v is ObjetoGuion => typeof v === 'object' && v !== null && objetosGuion.has(v)
export const esArreglo = (v: Valor): v is Valor[] => Array.isArray(v)
/** Lo del intérprete se reconoce por su marca, pero nunca en un objeto escrito por el guion. */
const delInterprete = (v: Valor, tipo: string): boolean => typeof v === 'object' && v !== null && !Array.isArray(v) && !objetosGuion.has(v) && (v as { tipo?: unknown }).tipo === tipo
export const esFuncion = (v: Valor): v is FuncionGuion => delInterprete(v, 'funcion')
export const esNativa = (v: Valor): v is Nativa => delInterprete(v, 'nativa')
export const esAnfitrion = (v: Valor): v is Anfitrion => delInterprete(v, 'anfitrion')

/**
 * Lo que se copia o se recorre de una vez también gasta pasos: sin esto, unas pocas líneas que
 * copian listas grandes llenan la memoria sin llegar nunca al tope.
 */
export function cobrar(ctx: Contexto, elementos: number): void {
  ctx.pasos += Math.ceil(Math.max(0, elementos) / 4)
  if (ctx.pasos > LIMITE_PASOS) throw new FalloGuion(`El guion mueve demasiados datos en un cuadro (pasa de ${LIMITE_PASOS} pasos): simplifícalo.`)
}

export const nuevoObjeto = (): ObjetoGuion => {
  const out = Object.create(null) as ObjetoGuion
  objetosGuion.add(out)
  return out
}

export const nuevoEntorno = (padre: Entorno | null): Entorno => ({ vars: new Map(), padre })

export function declarar(env: Entorno, nombre: string, valor: Valor, constante: boolean): void {
  env.vars.set(nombre, { valor, constante })
}

export function buscar(env: Entorno, nombre: string): Variable | undefined {
  for (let actual: Entorno | null = env; actual; actual = actual.padre) {
    const found = actual.vars.get(nombre)
    if (found) return found
  }
  return undefined
}

export const requerirNumero = (v: Valor, que: string): number => {
  if (!finito(v)) throw new FalloGuion(`${que} tiene que ser un número.`)
  return v
}

export const requerirTexto = (v: Valor, que: string): string => {
  if (typeof v !== 'string') throw new FalloGuion(`${que} tiene que ser un texto.`)
  if (v.length > LIMITE_TEXTO) throw new FalloGuion(`El texto de ${que} pasa de ${LIMITE_TEXTO} caracteres.`)
  return v
}

export const comoClave = (v: Valor): string => {
  if (typeof v === 'string') return v
  if (finito(v)) return String(v)
  throw new FalloGuion('Las claves calculadas tienen que ser texto o número: ni listas ni objetos.')
}

export const CLAVES_PROHIBIDAS = new Set(['__proto__', 'constructor', 'prototype', 'toString', 'toLocaleString', 'valueOf', 'hasOwnProperty', 'isPrototypeOf', 'propertyIsEnumerable', '__defineGetter__', '__defineSetter__', '__lookupGetter__', '__lookupSetter__'])
export const revisarClave = (clave: string): void => {
  if (CLAVES_PROHIBIDAS.has(clave)) throw new FalloGuion(`No se puede usar «${clave}»: es una propiedad heredada.`)
}

export const OPERACIONES_COMPUESTAS: Record<string, string> = { '+=': '+', '-=': '-', '*=': '*', '/=': '/', '%=': '%', '**=': '**', '&=': '&', '|=': '|', '^=': '^', '<<=': '<<', '>>=': '>>', '>>>=': '>>>' }

/** Cómo se ve un modelo 3D: grados de giro, luz y acabado. */
export interface VistaModelo {
  giro: number
  inclinacion: number
  ladeo: number
  perspectiva: number
  luz: number
  lado: number
  reflejos: number
  acabado: string
  color: string
}

/** Un modelo ya dibujado y cuánto más ancho que él es su imagen. */
export interface ModeloVisto {
  imagen: ImagenFuente
  margen: number
}

// ---------- Contexto de ejecución ----------

export interface Contexto {
  actual: Ast | null
  escala: number
  lienzo: LienzoEnvoltorio
  pasos: number
  llamadas: number
  fotos: ImagenFuente[]
  obtenerFoto: (indice: number) => ImagenFuente | null
  obtenerModelo: (indice: number, vista: VistaModelo, pixeles: number) => ModeloVisto | null
  familia: string
  /** Los valores que la persona dejó en el inspector, por nombre. */
  ajustesValores: AjustesGuardados
  /** Los ajustes que el guion declara mientras se ejecuta (sin repetir). */
  ajustesDeclarados: AjusteDeclarado[]
}

export interface LienzoEnvoltorio {
  anfitrion: Anfitrion
  avisos: () => string[]
  dibujos: number
  cerrar: () => void
  ponerFuente: (fuente: string) => void
  ponerFiltro: (filtro: string) => void
}
