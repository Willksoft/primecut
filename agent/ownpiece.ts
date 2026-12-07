/** Crear y editar piezas propias desde la consola: se prueba el guion antes de guardarlo. */
import { readFileSync } from 'node:fs'
import { briefly, snapshot } from './brief.ts'
import * as core from './core.ts'
import { applyLayers, fotosDePieza } from './layers.ts'
import { sinTextosLargos } from './layers-common.ts'
import { AVISO_SIN_AJUSTES, contextoDeCapa, declaracionesDePieza, EJEMPLO_PIEZA, fijarAjustes, PIEZA_PROPIA, probarPieza, validarPieza, type AjusteDeclarado, type AjustesGuardados, type ContextoPieza } from '../ui/src/model/ownpiece.ts'
import { graphicTitle } from '../ui/src/model/graphics.ts'
import { length } from '../ui/src/model/timeline.ts'
import * as mine from './biblioteca.ts'
import { projectSheet } from './render.ts'

const fail = (message: string): never => {
  throw new core.UsageError(message)
}

export interface CrearPiezaArgs {
  proyecto: string
  nombre?: string
  codigo?: string
  archivo?: string
  editar?: number | string
  texto?: string
  segundoTexto?: string
  colores?: string[]
  valor?: number
  fotos?: string[]
  en?: number
  hasta?: number
  x?: number
  y?: number
  tamano?: number
  detras?: boolean
  ver?: number[]
  guardarComo?: string
  ajustes?: Record<string, unknown>
  pista?: number
  claves?: unknown[]
  estela?: number
}

function codigoDe(how: CrearPiezaArgs, actual?: string): string {
  if (how.codigo !== undefined && how.codigo.trim()) return how.codigo
  if (how.archivo) return readFileSync(core.file(how.archivo), 'utf8')
  if (actual !== undefined) return actual
  return EJEMPLO_PIEZA
}

/** La lista que se devuelve al agente: nombre, tipo, valor actual y su rango u opciones. */
function listaAjustes(declaraciones: AjusteDeclarado[]): Record<string, unknown>[] {
  return declaraciones.map((a) => ({
    nombre: a.nombre,
    tipo: a.tipo,
    valor: a.valor,
    ...(a.tipo === 'numero' ? { minimo: a.minimo, maximo: a.maximo, paso: a.paso } : {}),
    ...(a.opciones ? { opciones: a.opciones } : {}),
    ...(a.multilinea ? { multilinea: true } : {}),
    ...(a.automatico ? { automatico: true, variable: a.variable } : {}),
  }))
}

/** Lo que el guion verá: lo que se pide ahora y, si no se pide, lo que la capa ya tiene (o traerá de fábrica). */
function contextoDe(how: CrearPiezaArgs, capa?: core.Session['items'][number]): ContextoPieza {
  const antes = contextoDeCapa(capa?.title ?? graphicTitle(PIEZA_PROPIA, 'own'))
  return {
    texto: how.texto ?? antes.texto,
    segundo: how.segundoTexto ?? antes.segundo,
    valor: how.valor ?? antes.valor,
    colores: how.colores?.length ? how.colores : antes.colores,
  }
}

function aplicarCambios(codigo: string, guardados: AjustesGuardados, cambios: Record<string, unknown> | undefined, contexto: ContextoPieza): { codigo: string; ajustes: AjustesGuardados } {
  if (!cambios) return { codigo, ajustes: guardados }
  sinTextosLargos(cambios, 'ajustes')
  try {
    const hecho = fijarAjustes(codigo, guardados, cambios, contexto)
    return { codigo: hecho.codigo, ajustes: hecho.ajustes }
  } catch (error) {
    return fail((error as Error).message)
  }
}

function comprobar(codigo: string, how: CrearPiezaArgs, s: core.Session, guardados: AjustesGuardados, fotos = 0, capa?: core.Session['items'][number]): { pasos: number; avisos: string[]; dibujos: number; ajustes: Record<string, unknown>[] } {
  const [width, height] = core.SIZES[s.format] ?? [1920, 1080]
  const contexto = contextoDe(how, capa)
  const desde = how.en ?? capa?.at ?? 0
  const duracion = how.hasta !== undefined ? Math.max(0.1, how.hasta - desde) : capa ? Math.max(0.1, length(capa)) : 4
  const segundos = [0, 0.35, 1, Math.max(1, duracion * 0.5), Math.max(1, duracion - 0.08)].filter((t, i, all) => all.indexOf(t) === i && t <= duracion + 0.001)
  const problema = validarPieza(codigo)
  if (problema) fail(`El guion no vale (línea ${problema.linea}, columna ${problema.columna}): ${problema.mensaje}`)
  const result = probarPieza(codigo, {
    ancho: (1000 * width) / height,
    alto: 1000,
    segundos,
    duracion,
    ...contexto,
    fotos: Array.from({ length: fotos }, () => ({ width: 1000, height: 1000 })),
    ajustes: guardados,
  })
  if (!result.ok && result.error) fail(`El guion falla al dibujar (línea ${result.error.linea}, columna ${result.error.columna}): ${result.error.mensaje}`)
  const ajustes = listaAjustes(declaracionesDePieza(codigo, guardados, contexto))
  return {
    pasos: result.pasos,
    dibujos: result.dibujos,
    avisos: result.ajustes.length ? result.avisos : [...result.avisos, AVISO_SIN_AJUSTES],
    ajustes,
  }
}

/** La pista, los fotogramas clave y la estela, tal como los entiende primecut_capas. */
function movimiento(how: CrearPiezaArgs): Record<string, unknown> {
  return { ...(how.pista !== undefined ? { pista: how.pista } : {}), ...(how.claves ? { claves: how.claves } : {}), ...(how.estela !== undefined ? { estela: how.estela } : {}) }
}

/** Deja en la capa los valores de los ajustes declarados (los automáticos ya van en el código). */
function guardarAjustes(item: core.Session['items'][number], valores: AjustesGuardados): void {
  const graphic = item.title?.graphic
  if (!graphic) return
  const { ajustes: _, ...rest } = graphic
  item.title = { ...item.title!, graphic: Object.keys(valores).length ? { ...rest, ajustes: valores } : rest }
}

/** Las piezas propias del proyecto con su número de ahora, para decir cuál editar. */
function piezasPropias(s: core.Session): string {
  const lista = core.ordered(s).flatMap((i, n) => (i.title?.graphic?.kind === PIEZA_PROPIA ? [`${n + 1} «${i.name ?? 'Pieza propia'}»`] : []))
  return lista.length ? `Las piezas propias de este proyecto son: ${lista.join(', ')}.` : 'Este proyecto no tiene piezas propias: créala sin «editar».'
}

/** Crea o edita una pieza propia. Devuelve lo que se hizo, los pasos, los ajustes y los avisos. */
export function crearPieza(how: CrearPiezaArgs): Record<string, unknown> {
  const s = core.load(how.proyecto)
  if (how.editar !== undefined) {
    // Por número o por nombre: la numeración cambia al añadir, quitar o mover capas; el nombre, no.
    const numero = core.layerNumber(s, how.editar)
    const before = core.ordered(s)
    const at = before[numero - 1] ?? fail(`No hay capa ${numero}: el proyecto tiene ${before.length}.`)
    const graphic = at.title?.graphic
    if (!graphic || graphic.kind !== PIEZA_PROPIA)
      return fail(`La capa ${numero} («${at.name ?? 'sin nombre'}») no es una pieza propia. ${piezasPropias(s)} En «editar» vale también su nombre, que no cambia al mover capas.`)
    const inicial = codigoDe(how, graphic.code)
    if (!inicial.trim()) fail('Falta «codigo» o «ajustes»: dame el guion o los ajustes de la pieza.')
    const cambiado = aplicarCambios(inicial, (graphic.ajustes ?? {}) as AjustesGuardados, how.ajustes, contextoDe(how, at))
    const probado = comprobar(cambiado.codigo, how, s, cambiado.ajustes, how.fotos?.length ?? graphic.images?.length ?? 0, at)
    const antes = snapshot(s)
    core.updateLayer(s, numero, { code: cambiado.codigo, ...(how.texto !== undefined ? { text: how.texto } : {}), ...(how.segundoTexto !== undefined ? { second: how.segundoTexto } : {}), ...(how.colores ? { colors: how.colores } : {}), ...(how.valor !== undefined ? { value: how.valor } : {}), ...(how.fotos ? { images: fotosDePieza(how.fotos) } : {}), ...(how.en !== undefined ? { at: how.en } : {}), ...(how.hasta !== undefined ? { seconds: Math.max(0.1, how.hasta - (how.en ?? at.at)) } : {}), ...(how.x !== undefined ? { x: how.x } : {}), ...(how.y !== undefined ? { y: how.y } : {}), ...(how.tamano !== undefined ? { size: how.tamano } : {}) })
    const item = core.ordered(s)[numero - 1]
    guardarAjustes(item, cambiado.ajustes)
    const movido = Object.keys(movimiento(how)).length ? applyLayers(s, [{ editar: numero, ...movimiento(how) }]) : undefined
    // Al cambiar de pista cambia la numeración: se busca la misma capa por su identificador.
    const puesta = core.ordered(s).find((i) => i.id === item.id) ?? item
    const capa = core.ordered(s).indexOf(puesta) + 1
    core.save(s)
    const out: Record<string, unknown> = { capa, ...probado, ...(movido?.aviso ? { aviso: movido.aviso } : {}), proyecto: briefly(antes, s) }
    if (how.guardarComo) out.guardado = guardar(how.guardarComo, puesta, s)
    if (how.ver?.length) out.visto = ver(s, how.ver)
    return out
  }
  const inicial = codigoDe(how)
  if (!inicial.trim()) fail('Falta «codigo» o «archivo»: dame el guion de la pieza.')
  const cambiado = aplicarCambios(inicial, {}, how.ajustes, contextoDe(how))
  const probado = comprobar(cambiado.codigo, how, s, cambiado.ajustes, how.fotos?.length ?? 0)
  const before = new Set(s.items.map((i) => i.id))
  const spec: Record<string, unknown> = {
    tipo: 'pieza',
    pieza: PIEZA_PROPIA,
    codigo: cambiado.codigo,
    ...(how.nombre ? { nombre: how.nombre } : {}),
    ...(how.texto !== undefined ? { texto: how.texto } : {}),
    ...(how.segundoTexto !== undefined ? { segundoTexto: how.segundoTexto } : {}),
    ...(how.colores ? { colores: how.colores } : {}),
    ...(how.valor !== undefined ? { valor: how.valor } : {}),
    ...(how.fotos ? { fotos: how.fotos } : {}),
    ...(how.en !== undefined ? { en: how.en } : {}),
    ...(how.hasta !== undefined ? { hasta: how.hasta } : {}),
    ...(how.x !== undefined ? { x: how.x } : {}),
    ...(how.y !== undefined ? { y: how.y } : {}),
    ...(how.tamano !== undefined ? { tamano: how.tamano } : {}),
    ...(how.detras !== undefined ? { detras: how.detras } : {}),
    ...movimiento(how),
  }
  const antes = snapshot(s)
  const hecho = applyLayers(s, [spec])
  const item = core.ordered(s).find((i) => !before.has(i.id)) ?? fail('La pieza se creó, pero no la encuentro en el proyecto.')
  guardarAjustes(item, cambiado.ajustes)
  core.save(s)
  const capa = core.ordered(s).indexOf(item) + 1
  const out: Record<string, unknown> = { capa, ...probado, ...(hecho.aviso ? { aviso: hecho.aviso } : {}), ...parecidas(how.nombre), proyecto: briefly(antes, s) }
  if (how.guardarComo) out.guardado = guardar(how.guardarComo, item, s)
  if (how.ver?.length) out.visto = ver(s, how.ver)
  return out
}

/** Las piezas del catálogo que suenan a la recién creada: dibujar a mano lo que ya existe sale peor y tarda más. */
function parecidas(nombre?: string): Record<string, unknown> {
  const found = nombre ? core.catalog(nombre, '', 4).piezas.filter((p) => p.tipo !== PIEZA_PROPIA).slice(0, 3) : []
  if (!found.length) return {}
  return { yaEnElCatalogo: found.map((p) => `${p.tipo}: ${p.nombre}`), consejo: 'Si una de estas es lo que querías dibujar, mírala con primecut_pieza, úsala y quita la tuya.' }
}

/** Guarda la pieza en la biblioteca; si no se puede, la capa ya está en el proyecto y no hay que crearla otra vez. */
function guardar(nombre: string, item: core.Session['items'][number], s: core.Session): unknown {
  try {
    // La biblioteca entera no hace falta aquí: solo con qué nombre se vuelve a pedir.
    const { guardado, uso } = mine.saveElement(nombre, 'Interfaz', [item], s.format === 'auto' ? '16:9' : String(s.format)) as { guardado: unknown; uso: string }
    return { guardado, uso }
  } catch (error) {
    return { error: (error as Error).message, nota: 'La capa ya quedó en el proyecto: no la crees otra vez. Solo falló guardarla en la biblioteca.' }
  }
}

/** La hoja de cuadros de la aplicación (si está compilada); si no, se dice y no se rompe. */
function ver(s: core.Session, segundos: number[]): unknown {
  try {
    return projectSheet(s.file, { times: segundos, width: 320 })
  } catch (error) {
    return { error: (error as Error).message, nota: 'El proyecto se guardó; la aplicación no pudo pintar la hoja.' }
  }
}
