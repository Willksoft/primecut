import { BLENDS } from '../ui/src/model/blend.ts'
import { CHROMA } from '../ui/src/model/chroma.ts'
import type { Item } from '../ui/src/model/connected.ts'
import { DEFAULT_TRANSITION, TRANSITIONS } from '../ui/src/model/fx.ts'
import { MASK, MAX_MORE, MODES as MASK_MODES, SHAPES as MASK_SHAPES, startOf, tidyMask, type Mask } from '../ui/src/model/mask.ts'
import { DEFAULT_MOVE, EASES, movesOf, type Motion, type Slot } from '../ui/src/model/motion.ts'
import { CURVES as SPEED_CURVES, MAX_SPEED, MIN_SPEED, type Point } from '../ui/src/model/ramp.ts'
import type { Look } from '../ui/src/model/timeline.ts'
import { FONTS, parseOwnFont, parseWebFont } from '../ui/src/model/title.ts'
import { systemFontProblem } from './systemfonts.ts'
import { mineCurves } from './biblioteca.ts'
import { tidyCurves } from '../ui/src/model/tonecurve.ts'
import { tidyPuppet } from '../ui/src/model/puppet.ts'
import { tidyStyle, type LayerStyle } from '../ui/src/model/layerstyle.ts'
import * as core from './core.ts'
import { color, COLOR_NAMES, fail, MASK_FIELDS, named, number, record, SLOT_NAMES, unknownIn, within, word, type Spec, toKey } from './layers-common.ts'

const CURVE_CHANNELS: Record<string, string> = { todo: 'master', rojo: 'red', verde: 'green', azul: 'blue' }

/** Las curvas de color como las escribe un agente: {todo|rojo|verde|azul: [[entrada, salida], …]} de 0 a 1. */
function curvesFrom(value: unknown) {
  if (!value) return undefined
  const spec = record(value, 'correccion.curvas')
  unknownIn(spec, Object.keys(CURVE_CHANNELS), 'correccion.curvas')
  const named_ = Object.entries(spec).map(([name, points]) => {
    if (!Array.isArray(points) || points.length < 2 || !points.every((p) => Array.isArray(p) && p.length === 2 && p.every((v) => typeof v === 'number' && v >= 0 && v <= 1)))
      fail(`correccion.curvas.${name}: dos o más puntos [entrada, salida] de 0 a 1, por ejemplo [[0,0],[0.25,0.18],[0.75,0.85],[1,1]].`)
    return [CURVE_CHANNELS[name], points]
  })
  return tidyCurves(Object.fromEntries(named_))
}

/**
 * La marioneta como la escribe un agente: {puntos: [{x, y, claves: [[en, x, y], …]}]}, con x e y de 0 a 1 de la capa
 * y «en» en segundos del video. Un punto sin claves es un ancla. null o vacío la quita.
 */
export function puppetFrom(item: Item, value: unknown): void {
  if (!value) {
    delete item.puppet
    return
  }
  const spec = record(value, 'marioneta')
  unknownIn(spec, ['puntos'], 'marioneta')
  if (!Array.isArray(spec.puntos) || !spec.puntos.length) fail('«marioneta.puntos» es una lista de {x, y, claves: [[en, x, y]]} de 0 a 1.')
  const pins = (spec.puntos as unknown[]).map((raw) => {
    const pin = record(raw, 'marioneta.puntos')
    unknownIn(pin, ['x', 'y', 'claves'], 'marioneta.puntos')
    const keys = pin.claves === undefined ? [] : Array.isArray(pin.claves) ? pin.claves : fail('«claves» es una lista de [en, x, y].')
    return {
      x: number(pin.x, 'marioneta.puntos.x'),
      y: number(pin.y, 'marioneta.puntos.y'),
      keys: (keys as unknown[]).map((key) => {
        if (!Array.isArray(key) || key.length !== 3) fail('Cada clave de la marioneta es [en, x, y].')
        const [en, x, y] = (key as unknown[]).map((v) => number(v, 'marioneta.claves'))
        // Se guardan en segundos del original: así recortar el clip no las mueve.
        return [toKey(item, en), x, y]
      }),
    }
  })
  item.puppet = tidyPuppet({ pins }) ?? fail('Ningún punto de la marioneta era válido.')
}

/** El estilo de capa como lo escribe un agente → sus campos. */
const STYLE_PARTS = {
  sombra: ['shadow', { color: 'color', fuerza: 'strength', suavidad: 'blur', x: 'x', y: 'y' }],
  resplandor: ['glow', { color: 'color', fuerza: 'strength', tamano: 'size' }],
  contorno: ['stroke', { color: 'color', grosor: 'size' }],
} as const

/** Sombra, resplandor y contorno de un video o una foto: {sombra?, resplandor?, contorno?}; vacío o null lo quita. */
export function styleFrom(item: { layerStyle?: LayerStyle }, value: unknown): void {
  const made: Record<string, unknown> = {}
  if (value) {
    const spec = record(value, 'estiloDeCapa')
    unknownIn(spec, Object.keys(STYLE_PARTS), 'estiloDeCapa')
    for (const [name, [part, fields]] of Object.entries(STYLE_PARTS)) {
      if (!spec[name]) continue
      const given = spec[name] === true ? {} : record(spec[name], `estiloDeCapa.${name}`)
      unknownIn(given, Object.keys(fields), `estiloDeCapa.${name}`)
      made[part] = Object.fromEntries(Object.entries(given).map(([field, v]) => [(fields as Record<string, string>)[field], field === 'color' ? color(v, `estiloDeCapa.${name}.color`) : number(v, `estiloDeCapa.${name}.${field}`)]))
    }
  }
  const style = tidyStyle(made)
  if (style) item.layerStyle = style
  else delete item.layerStyle
}

/** El mismo estilo, contado con las palabras con las que se escribe. */
export const styleTold = (style: LayerStyle): Spec =>
  Object.fromEntries(
    Object.entries(STYLE_PARTS).flatMap(([name, [part, fields]]) => {
      const value = style[part] as Record<string, unknown> | undefined
      return value ? [[name, Object.fromEntries(Object.entries(fields).map(([field, key]) => [field, value[key]]))]] : []
    }),
  )

/** Una máscara descrita sobre la que ya hubiera; al cambiar de forma entra con lo que esa necesita. */
function maskFrom(m: Spec, current: Mask | undefined, start: Partial<Mask> = {}): Mask {
  const shape = m.forma !== undefined ? named(MASK_SHAPES, m.forma, 'la máscara').id : m.texto !== undefined ? 'text' : m.puntos !== undefined ? 'free' : (current?.shape ?? MASK.shape)
  const mask: Mask = { ...MASK, ...start, ...(current?.shape === shape ? {} : startOf(shape)), ...current, shape }
  if (current && current.shape !== shape) Object.assign(mask, startOf(shape))
  for (const [name, key] of [['x', 'x'], ['y', 'y'], ['ancho', 'width'], ['alto', 'height'], ['giro', 'turn'], ['difuminado', 'feather'], ['redondez', 'round']] as const)
    if (m[name] !== undefined) mask[key] = number(m[name], `mascara.${name}`)
  if (m.invertir !== undefined) mask.invert = Boolean(m.invertir)
  if (m.texto !== undefined) mask.text = word(m.texto, 'mascara.texto')
  if (m.fuente !== undefined) {
    const font = word(m.fuente, 'mascara.fuente')
    if (!font.startsWith('sys:') && !parseWebFont(font) && !parseOwnFont(font) && !FONTS.some((f) => f.id === font)) fail(`No existe la fuente «${font}». Mira primecut_catalogo «fuentes», o las libres de internet con primecut_web accion «fuentes».`)
    if (font.startsWith('sys:')) {
      const problem = systemFontProblem(font)
      if (problem) fail(problem)
    }
    mask.font = font
  }
  if (m.puntos !== undefined) {
    if (!Array.isArray(m.puntos) || m.puntos.length < 3) fail('«mascara.puntos» necesita al menos 3 puntos [x,y] de -0.5 a 0.5.')
    mask.points = (m.puntos as unknown[]).map((p): [number, number] => {
      if (!Array.isArray(p) || p.length !== 2) fail('Cada punto de la máscara es [x,y].')
      return [number((p as unknown[])[0], 'mascara.puntos'), number((p as unknown[])[1], 'mascara.puntos')]
    })
  }
  if (m.suave !== undefined) mask.smooth = Boolean(m.suave)
  return mask
}

/** La máscara contada con las mismas palabras. */
export const maskWords = (m: Mask): Spec => ({
  forma: m.shape, x: m.x, y: m.y, ancho: m.width, alto: m.height, giro: m.turn, difuminado: m.feather,
  ...(m.invert ? { invertir: true } : {}),
  ...(m.shape === 'text' ? { texto: m.text, ...(m.font ? { fuente: m.font } : {}) } : {}),
  ...(m.shape === 'free' ? { puntos: m.points, ...(m.smooth ? { suave: true } : {}) } : {}),
  ...(m.more?.length ? { mas: m.more.map(({ mode, ...extra }) => ({ ...maskWords(extra), modo: mode })) } : {}),
})


/** Las partes de un clip que no son su dibujo. Un valor null o vacío quita la suya. */
export function clipParts(item: Item | core.Session['clips'][number], spec: Spec): void {
  if (spec.fusion !== undefined) {
    if (!spec.fusion) delete item.blend
    else item.blend = named(BLENDS, spec.fusion, 'la fusión').id
  }
  if (spec.mascara !== undefined) {
    if (!spec.mascara) delete item.mask
    else {
      const m = spec.mascara as Spec
      unknownIn(m, [...MASK_FIELDS, 'mas'], 'mascara')
      const mask = maskFrom(m, item.mask)
      if (m.mas !== undefined) {
        if (!Array.isArray(m.mas) || m.mas.length > MAX_MORE) fail(`«mascara.mas» es una lista de hasta ${MAX_MORE} máscaras.`)
        const more = (m.mas as Spec[]).map((extra) => {
          unknownIn(extra, [...MASK_FIELDS, 'modo'], 'mascara.mas')
          const mode = extra.modo === undefined ? 'add' : (named(MASK_MODES, extra.modo, 'el modo de máscara').id)
          return { ...maskFrom(extra, undefined, { width: 0.4, height: 0.4, feather: 0 }), mode }
        })
        if (more.length) mask.more = more
        else delete mask.more
      }
      item.mask = tidyMask(mask)
    }
  }
  if (spec.croma !== undefined) {
    if (!spec.croma) delete item.chroma
    else {
      const k = spec.croma as Spec
      unknownIn(k, ['color', 'tolerancia', 'suavidad', 'reflejo'], 'croma')
      const chroma = { ...CHROMA, ...item.chroma }
      if (k.color !== undefined) chroma.color = color(k.color, 'croma.color')
      if (k.tolerancia !== undefined) chroma.tolerance = within(k.tolerancia, 'croma.tolerancia', 0, 100)
      if (k.suavidad !== undefined) chroma.smooth = within(k.suavidad, 'croma.suavidad', 0, 100)
      if (k.reflejo !== undefined) chroma.spill = within(k.reflejo, 'croma.reflejo', 0, 100)
      item.chroma = chroma
    }
  }
  if (spec.sinFondo !== undefined) {
    // El análisis lo hace la aplicación (primecut_quitar_fondo); aquí solo se ajusta o se descarta.
    if (!spec.sinFondo) delete item.cutout
    else {
      const current = item.cutout ?? fail('Ese clip no tiene el fondo analizado: primero usa primecut_quitar_fondo con la acción «quitar» (o «analizar»).')
      const k: Spec = typeof spec.sinFondo === 'object' ? (spec.sinFondo as Spec) : {}
      unknownIn(k, ['activo', 'contraer', 'suavizar', 'plumado', 'halo'], 'sinFondo')
      // `true` lo pone; un objeto sin «activo» deja como estaba si se ve recortado.
      const cutout = { ...current, on: k.activo === undefined ? (typeof spec.sinFondo === 'object' ? current.on : true) : Boolean(k.activo) }
      if (k.contraer !== undefined) cutout.grow = within(k.contraer, 'sinFondo.contraer', -100, 100)
      if (k.suavizar !== undefined) cutout.soft = within(k.suavizar, 'sinFondo.suavizar', 0, 100)
      if (k.plumado !== undefined) cutout.feather = within(k.plumado, 'sinFondo.plumado', 0, 100)
      if (k.halo !== undefined) cutout.halo = within(k.halo, 'sinFondo.halo', 0, 100)
      item.cutout = cutout
    }
  }
  if (spec.correccion !== undefined) {
    if (!spec.correccion) delete item.color
    else {
      const grading = record(spec.correccion, 'correccion')
      unknownIn(grading, [...Object.keys(COLOR_NAMES), 'curvas'], 'correccion')
      const grade: Record<string, unknown> = { ...(item.color as object) }
      for (const [name, key] of Object.entries(COLOR_NAMES)) if (grading[name] !== undefined) grade[key] = within(grading[name], `correccion.${name}`, -1, 1)
      if (grading.curvas !== undefined) grade.curves = curvesFrom(grading.curvas)
      item.color = grade
    }
  }
  if (spec.recorte !== undefined || spec.rellenar !== undefined) {
    const look: Look = { ...item.look }
    if (spec.recorte !== undefined) {
      if (!spec.recorte) delete look.crop
      else if (!Array.isArray(spec.recorte) || spec.recorte.length !== 4) fail('«recorte» es [izquierda, arriba, derecha, abajo], de 0 a 1.')
      else look.crop = spec.recorte.map((v: unknown) => within(v, 'recorte', 0, 0.95)) as [number, number, number, number]
    }
    if (spec.rellenar !== undefined) look.fill = spec.rellenar ? true : undefined
    item.look = look
  }
  if (spec.velocidad !== undefined) {
    item.speed = within(spec.velocidad, 'velocidad', MIN_SPEED, MAX_SPEED)
    delete item.curve
  }
  if (spec.curvaDeVelocidad !== undefined) {
    if (!spec.curvaDeVelocidad) delete item.curve
    else item.curve = named([...SPEED_CURVES, ...mineCurves()], spec.curvaDeVelocidad, 'la curva').points.map((point) => [...point] as Point)
  }
  if (spec.fundidoEntrada !== undefined) item.fadeIn = Math.max(0, number(spec.fundidoEntrada, 'fundidoEntrada'))
  if (spec.fundidoSalida !== undefined) item.fadeOut = Math.max(0, number(spec.fundidoSalida, 'fundidoSalida'))
  if (spec.animacion !== undefined) {
    if (!spec.animacion) delete item.motion
    else {
      const slots = record(spec.animacion, 'animacion')
      unknownIn(slots, ['entrada', 'salida', 'durante', 'desenfoqueDeMovimiento'], 'animacion')
      const motion: Motion = { ...item.motion }
      for (const slot of ['in', 'out', 'combo'] as Slot[]) {
        const value = slots[SLOT_NAMES[slot]]
        if (value === undefined) continue
        if (!value) {
          delete motion[slot]
          continue
        }
        const given: Spec = typeof value === 'string' ? { animacion: value } : record(value, `animacion.${SLOT_NAMES[slot]}`)
        unknownIn(given, ['animacion', 'segundos', 'cantidad', 'color', 'bordes', 'suavidad', 'tinte', 'curva'], `animacion.${SLOT_NAMES[slot]}`)
        const kind = named(movesOf(slot), given.animacion, 'la animación de clip')
        // Solo las que llevan color (el barrido de píxeles) lo aceptan, y también sus bordes dentados y su suavidad.
        if (given.color !== undefined && !kind.colored) fail(`«${kind.name}» no lleva color: el color es de los barridos de píxeles.`)
        if ((given.bordes !== undefined || given.suavidad !== undefined) && !kind.colored && !kind.edged) fail(`«${kind.name}» no lleva bordes ni suavidad: son de los barridos de píxeles y de la cuadrícula.`)
        if (given.tinte !== undefined && !kind.colored) fail(`«${kind.name}» no lleva tinte: es de los barridos de píxeles.`)
        motion[slot] = {
          ...DEFAULT_MOVE[slot],
          id: kind.id,
          ...(given.segundos !== undefined ? { duration: number(given.segundos, 'segundos') } : {}),
          ...(given.cantidad !== undefined ? { amount: within(given.cantidad, 'cantidad', 0, 1) } : {}),
          ...(given.color !== undefined ? { color: color(given.color, `animacion.${SLOT_NAMES[slot]}.color`) } : {}),
          ...(given.bordes !== undefined ? { ragged: within(given.bordes, 'bordes', 0, 1) } : {}),
          ...(given.suavidad !== undefined ? { soft: within(given.suavidad, 'suavidad', 0, 1) } : {}),
          ...(given.tinte !== undefined ? { tint: within(given.tinte, 'tinte', 0, 1) } : {}),
          ...(given.curva !== undefined ? { ease: (EASES.find((e) => e.id === given.curva) ?? fail(`No existe la curva «${String(given.curva)}»: usa ${EASES.map((e) => e.id).join(', ')}.`)).id } : {}),
        }
      }
      if (slots.desenfoqueDeMovimiento !== undefined) motion.blur = slots.desenfoqueDeMovimiento ? true : undefined
      item.motion = motion
    }
  }
}

export function transitionOf(item: core.Session['clips'][number], value: unknown): void {
  if (!value) return void delete item.transition
  const given: Spec = typeof value === 'string' ? { tipo: value } : (value as Spec)
  unknownIn(given, ['tipo', 'segundos'], 'transicion')
  item.transition = {
    id: named(TRANSITIONS, given.tipo, 'la transición').id,
    duration: given.segundos === undefined ? DEFAULT_TRANSITION : within(given.segundos, 'transicion.segundos', 0.2, 3),
  }
}
