/**
 * Piezas propias: un guion en JavaScript que dibuja un cuadro. Se lee con acorn y lo ejecuta un
 * intérprete propio: nunca eval, Function ni import. El modelo no conoce el navegador: el lienzo
 * llega envuelto y solo deja usar la lista de métodos y propiedades permitidos.
 */
import { parse, tokenizer, tokTypes } from 'acorn'
import { revisarGuion, type ErrorPieza } from './ownpiece-parse.ts'
import { envolverLienzo, LienzoFalso } from './ownpiece-canvas.ts'
import { ejecutarPrograma } from './ownpiece-run.ts'
import { ajustesAutomaticos, normalizarValor, reescribirLiteral, sanearAjustes } from './ownpiece-adjust.ts'
import type { AjusteDeclarado, AjustesGuardados, Ast, Contexto, ContextoLienzo, ImagenFuente } from './ownpiece-types.ts'

export type { ErrorPieza } from './ownpiece-parse.ts'
export { LIMITE_GUION, NOMBRES_PROHIBIDOS, revisarGuion } from './ownpiece-parse.ts'
export { LIMITE_ARRAY, LIMITE_AJUSTES, LIMITE_DIBUJOS, LIMITE_LLAMADAS, LIMITE_NOMBRE_AJUSTE, LIMITE_PASOS, LIMITE_TEXTO, LIMITE_TEXTO_AJUSTE } from './ownpiece-types.ts'
export { LienzoFalso } from './ownpiece-canvas.ts'
export { normalizarValor, reescribirLiteral, sanearAjustes, valoresDeAjustes } from './ownpiece-adjust.ts'
export type { AjusteDeclarado, AjustesGuardados, ContextoLienzo, ImagenFuente, TipoAjuste, ValorAjuste } from './ownpiece-types.ts'

/** El tipo de pieza que dibuja un guion. */
export const PIEZA_PROPIA = 'propia'

/** El guion de ejemplo del catálogo: partículas con profundidad y una esfera de luz. */
export const EJEMPLO_PIEZA = `// Una esfera de luz con partículas que giran alrededor.
// t: segundos desde que empieza la capa · dur: lo que dura · W y H: el cuadro (H = 1000).
// Los ajustes son los controles que la persona ve en el inspector.
const centro = ajustePunto('Centro', 0.5, 0.5)
const radio = ajuste('Tamaño de la esfera', 150, 40, 320, 1)
const latido = ajuste('Latido', 0.03, 0, 0.2, 0.01)
const cuantas = ajuste('Partículas', 90, 10, 200, 1)
const tinte = ajusteColor('Color de la esfera', color)
const cx = W * centro.x
const cy = H * centro.y

// Fondo transparente: la capa se ve sobre el video.
for (let i = 0; i < cuantas; i++) {
  const profundidad = azar(i * 3.1 + 1)
  const giro = t * (0.15 + profundidad * 0.5) + i * 0.7
  const orbita = 120 + profundidad * 460
  const x = cx + Math.cos(giro) * orbita
  const y = cy + Math.sin(giro) * orbita * 0.62
  const r = 1.2 + profundidad * 3.8
  const calidez = 0.55 + 0.45 * Math.sin(t * 1.4 + i)
  const tono = mezclarColor(tinte, colores[1] || '#ffffff', calidez)
  brillo(x, y, r * 7, tono, 0.18 + profundidad * 0.35)
  circulo(x, y, r, rgba(tono, 0.9))
}

// La esfera respira y fluye por dentro.
const pulso = 1 + Math.sin(t * 1.8) * latido
const gradiente = g.createRadialGradient(cx - radio * 0.32, cy - radio * 0.34, radio * 0.1, cx, cy, radio * pulso)
gradiente.addColorStop(0, mezclarColor(colores[1] || '#ffffff', tinte, 0.2))
gradiente.addColorStop(0.55, tinte)
gradiente.addColorStop(1, rgba(colores[2] || '#111312', 0.9))
g.fillStyle = gradiente
g.beginPath()
g.arc(cx, cy, radio * pulso, 0, Math.PI * 2)
g.fill()

// Un texto corto, si la capa lo tiene.
if (texto) {
  escribir(texto, cx, cy + radio * 1.55, 44, '#ffffff', 700)
}
`

export interface OpcionesPieza {
  codigo: string
  lienzo: ContextoLienzo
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
  /** Lo que la persona dejó en los controles del inspector. */
  ajustes?: AjustesGuardados
}

export interface ResultadoPieza {
  ok: boolean
  error?: ErrorPieza
  pasos: number
  dibujos: number
  avisos: string[]
  /** Los controles que declara el guion (o vacío si el guion no declara ninguno). */
  ajustes: AjusteDeclarado[]
}

const programas = new Map<string, Ast>()
const erroresGuion = new Map<string, ErrorPieza>()

function programaDe(codigo: string): { programa: Ast } | { error: ErrorPieza } {
  const known = programas.get(codigo)
  if (known) return { programa: known }
  const guardado = erroresGuion.get(codigo)
  if (guardado) return { error: guardado }
  const malo = revisarGuion(codigo)
  if (malo) {
    if (erroresGuion.size > 40) erroresGuion.clear()
    erroresGuion.set(codigo, malo)
    return { error: malo }
  }
  try {
    const program = parse(codigo, { ecmaVersion: 2023, sourceType: 'script', locations: true, allowReturnOutsideFunction: true }) as unknown as Ast
    if (programas.size > 40) programas.clear()
    programas.set(codigo, program)
    return { programa: program }
  } catch (error) {
    const found = error as { message?: unknown; loc?: { line?: number; column?: number } }
    const problema: ErrorPieza = { mensaje: `El guion no se entiende: ${typeof found.message === 'string' ? found.message : 'error de sintaxis'}.`, linea: found.loc?.line ?? 1, columna: (found.loc?.column ?? 0) + 1 }
    if (erroresGuion.size > 40) erroresGuion.clear()
    erroresGuion.set(codigo, problema)
    return { error: problema }
  }
}

/** Ejecuta el guion una vez. Nunca deja que un fallo llegue al visor ni a la exportación. */
export function dibujarPieza(opciones: OpcionesPieza): ResultadoPieza {
  const { codigo, lienzo: base, ancho: W, alto: H } = opciones
  const resultado: ResultadoPieza = { ok: false, pasos: 0, dibujos: 0, avisos: [], ajustes: [] }
  const hecho = programaDe(codigo)
  if ('error' in hecho) return { ...resultado, error: hecho.error }
  const envoltorio = envolverLienzo(base, W, H, opciones.escala)
  try {
    const corrido = ejecutarPrograma(hecho.programa, { ...opciones, ajustes: sanearAjustes(opciones.ajustes) }, envoltorio)
    resultado.ok = corrido.ok
    if (corrido.error) resultado.error = corrido.error
    resultado.pasos = corrido.pasos
    resultado.ajustes = corrido.ajustes
  } finally {
    envoltorio.cerrar()
    resultado.dibujos = envoltorio.dibujos
    resultado.avisos = envoltorio.avisos()
  }
  return resultado
}

/** Prueba el guion en un lienzo falso, en los segundos pedidos. La usan la consola y las pruebas. */
export function probarPieza(codigo: string, como: { ancho?: number; alto?: number; segundos?: number[]; duracion?: number; texto?: string; segundo?: string; valor?: number; colores?: string[]; fotos?: ImagenFuente[]; ajustes?: AjustesGuardados } = {}): ResultadoPieza {
  const W = como.ancho ?? 1920
  const H = como.alto ?? 1080
  const veces = como.segundos?.length ? como.segundos : [0, 0.5, 1, 2, 3]
  let pasos = 0
  let dibujos = 0
  const avisos = new Set<string>()
  const encontrados = new Map<string, AjusteDeclarado>()
  for (const t of veces) {
    const uno = dibujarPieza({
      codigo, lienzo: new LienzoFalso(), ancho: W, alto: H, segundos: Math.max(0, t), duracion: como.duracion ?? 4, escala: H / 1000,
      texto: como.texto, segundo: como.segundo, valor: como.valor, colores: como.colores, fotos: como.fotos, ajustes: como.ajustes,
      obtenerFoto: (indice) => como.fotos?.[indice] ?? null,
      obtenerModelo: (_, __, pixeles) => ({ imagen: { width: pixeles, height: pixeles }, margen: 1 }),
    })
    for (const ajuste of uno.ajustes) if (!encontrados.has(ajuste.nombre)) encontrados.set(ajuste.nombre, ajuste)
    if (!uno.ok) return { ...uno, ajustes: [...encontrados.values()], avisos: [...uno.avisos, `Falló en el segundo ${t}.`] }
    pasos = Math.max(pasos, uno.pasos)
    dibujos = Math.max(dibujos, uno.dibujos)
    for (const aviso of uno.avisos) avisos.add(aviso)
  }
  if (dibujos > 0) avisos.delete('El guion no dibujó nada.')
  return { ok: true, pasos, dibujos, avisos: [...avisos], ajustes: [...encontrados.values()] }
}

/**
 * Los nombres que el guion usa de verdad (sin contar comentarios, textos ni lo que va detrás de un
 * punto): con ellos el inspector pide solo los campos que la pieza lee.
 */
export function nombresDelGuion(codigo: string): Set<string> {
  const out = new Set<string>()
  try {
    let punto = false
    for (const token of tokenizer(codigo, { ecmaVersion: 2023, allowHashBang: false })) {
      if (token.type === tokTypes.name && !punto) out.add(codigo.slice(token.start, token.end))
      punto = token.type === tokTypes.dot || token.type === tokTypes.questionDot
    }
  } catch {
    // Un guion a medio escribir no se entiende: nos quedamos con los nombres leídos hasta ahí.
  }
  return out
}

/** Lo que la capa ya tiene puesto: muchos guiones lo usan como valor de fábrica de sus controles. */
export interface ContextoPieza {
  texto?: string
  segundo?: string
  valor?: number
  colores?: string[]
}

/** El contexto de una capa, tal como está en el proyecto. */
export function contextoDeCapa(title: { text?: string; graphic?: { second?: string; value?: number; colors?: string[] } }): ContextoPieza {
  return { texto: title.text, segundo: title.graphic?.second, valor: title.graphic?.value, colores: title.graphic?.colors }
}

/**
 * Los controles de una pieza: los que declara el guion; si no declara ninguno, los que se
 * deducen de sus literales de nivel superior (para que las piezas ya generadas también se
 * puedan cambiar sin tocar el código).
 */
export function declaracionesDePieza(codigo: string, guardados?: unknown, contexto: ContextoPieza = {}): AjusteDeclarado[] {
  const valores = sanearAjustes(guardados)
  const prueba = probarPieza(codigo, { ...contexto, ancho: (1000 * 16) / 9, alto: 1000, ajustes: valores })
  if (prueba.ajustes.length) return prueba.ajustes
  return ajustesAutomaticos(codigo)
}

/**
 * Fija ajustes por nombre. Los declarados se guardan aparte (graphic.ajustes); los automáticos
 * reescriben su literal en el guion. Devuelve el guion y los valores que hay que guardar.
 */
export function fijarAjustes(codigo: string, guardados: unknown, cambios: Record<string, unknown>, contexto: ContextoPieza = {}): { codigo: string; ajustes: AjustesGuardados; declaraciones: AjusteDeclarado[] } {
  const actuales = sanearAjustes(guardados)
  const declaraciones = declaracionesDePieza(codigo, actuales, contexto)
  let next = codigo
  const valores: AjustesGuardados = { ...actuales }
  for (const [nombre, crudo] of Object.entries(cambios)) {
    const ajuste = declaraciones.find((a) => a.nombre === nombre)
    if (!ajuste) throw new Error(`No existe el ajuste «${nombre}». Son: ${declaraciones.map((a) => a.nombre).join(', ') || 'ninguno'}.`)
    if (ajuste.automatico && ajuste.variable) {
      const escrito = reescribirLiteral(next, ajuste.variable, crudo)
      if ('error' in escrito) throw new Error(escrito.error)
      next = escrito.codigo
    } else {
      valores[ajuste.nombre] = normalizarValor(ajuste, crudo)
    }
  }
  return { codigo: next, ajustes: valores, declaraciones: declaracionesDePieza(next, valores, contexto) }
}

/** El aviso que se da a un agente cuando la pieza no declara ningún ajuste. */
export const AVISO_SIN_AJUSTES = 'La persona no podrá cambiarlo fácilmente: declara los valores importantes con ajuste…'


/** ¿El código es válido? (Lo usa también la biblioteca al importar). */
export const validarPieza = revisarGuion

/** ¿Es el tipo de una pieza propia? */
export const esPiezaPropia = (kind: string | undefined): boolean => kind === PIEZA_PROPIA
