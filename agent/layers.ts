/**
 * Las capas con todas sus propiedades, descritas en palabras sencillas: formas, textos, fotos,
 * videos, sonidos, piezas y capas de ajuste, con fotogramas clave, propiedades y colores que cambian.
 * La misma descripción sirve para crear una capa y para cambiar solo lo que se diga de otra.
 *
 * Los segundos («en») son siempre los del video; «x» e «y» son el centro de la capa, de 0 a 1.
 */
import { existsSync, readdirSync } from 'node:fs'
import { basename, extname, join } from 'node:path'
import { tail } from '../ui/src/model/background.ts'
import { closed, opened, putCompound } from '../ui/src/model/compound.ts'
import { KINDS, LOOPS, motionOf, motionId, type Order, type Unit } from '../ui/src/model/anim.ts'
import { expressLoop, expressMotion } from '../ui/src/model/animexpress.ts'
import { VIDEO_LANES, type Item } from '../ui/src/model/connected.ts'
import type { ColorKeys, ColorParam, FxKeys, FxParam } from '../ui/src/model/fxanim.ts'
import { BLENDS } from '../ui/src/model/blend.ts'
import { CHROMA } from '../ui/src/model/chroma.ts'
import { ADJUSTMENT, DEFAULT_TRANSITION, FILTERS, TRANSITIONS } from '../ui/src/model/fx.ts'
import { MASK, MAX_MORE, MODES as MASK_MODES, SHAPES as MASK_SHAPES, startOf, tidyMask, type Mask } from '../ui/src/model/mask.ts'
import { DEFAULT_MOVE, movesOf, type Motion, type Slot } from '../ui/src/model/motion.ts'
import { CURVES as SPEED_CURVES, MAX_SPEED, MIN_SPEED } from '../ui/src/model/ramp.ts'
import { graphicTitle, lively, type Graphic } from '../ui/src/model/graphics.ts'
import { allCaptionLooks } from '../ui/src/model/captionlooks.ts'
import { PACKS, packItems } from '../ui/src/model/textpacks.ts'
import { ICON_NAMES } from '../ui/src/model/icons.ts'
import { BUTTON_MOVES, buttonSign } from '../ui/src/model/kit-buttons.ts'
import { kitKind } from '../ui/src/model/kit.ts'
import type { Keyframe, KeyEase } from '../ui/src/model/keyframes.ts'
import { byLink, freshLink, placementAt, wouldLoop } from '../ui/src/model/links.ts'
import type { FxTrack } from '../ui/src/model/fxanim.ts'
import type { Handle, PathKey, PenPoint } from '../ui/src/model/pen.ts'
import { CURVES as MOTION_CURVES } from '../ui/src/model/curves.ts'
import { tidyTuneSet, type Origin, type Tune, type TuneSet } from '../ui/src/model/animtune.ts'
import { ANIMATOR_PRESETS, fromPreset, type Animator } from '../ui/src/model/animators.ts'
import { dressed } from '../ui/src/model/material-presets.ts'
import { allMaterials, findMaterial, projectLibrary } from '../ui/src/model/library.ts'
import { GRADIENTS, ORBS } from '../ui/src/model/gradients.ts'
import { PATH_PRESETS } from '../ui/src/model/path-presets.ts'
import { shapedPath, smoothPaths, withPath, type PathShape } from '../ui/src/model/paths.ts'
import { CAMERA_PROPS, PROPS, propsFor, trackOf, withTrack, withValue, type Prop } from '../ui/src/model/props.ts'
import { CAMERA_PRESETS, MOVE_SECONDS, type CameraGroup, type CameraPreset } from '../ui/src/model/camera-presets.ts'
import { kindName, nextCameraName, nodesOf } from '../ui/src/model/cameras.ts'
import { fieldOfView, MAX_LENS, MIN_LENS } from '../ui/src/model/solid3d.ts'
import type { FxId, LayerFx } from '../ui/src/model/layerfx.ts'
import { materialOf, METALS, type Material, type MaterialKind } from '../ui/src/model/material.ts'
import { MOVES, SHAPE_ENTRIES, type Shape } from '../ui/src/model/shapes.ts'
import { length, newClip, type Look, nextId } from '../ui/src/model/timeline.ts'
import { FONTS, STYLES, parseWebFont, styled, TITLE, type Title } from '../ui/src/model/title.ts'
import * as core from './core.ts'
import { loadMine, mineCurves, minePack, mineText, myPackItems, styleId } from './biblioteca.ts'
import { PARAMS, REST, TUNABLE } from '../ui/src/model/animfx.ts'
import { FORMULA_FUNCTIONS } from '../ui/src/model/formula.ts'

export type Spec = Record<string, unknown>

const fail = (message: string): never => {
  throw new core.UsageError(message)
}
const round = (v: number) => Math.round(v * 10000) / 10000

const number = (value: unknown, name: string): number => (typeof value === 'number' && Number.isFinite(value) ? value : fail(`«${name}» tiene que ser un número.`))
/** Un objeto de la descripción (una máscara, un recorte…): cualquier otra cosa es un error de uso. */
const record = (value: unknown, name: string): Spec => (typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Spec) : fail(`«${name}» tiene que ser un objeto.`))
const optWord = (value: unknown, name: string): string | undefined => (value === undefined ? undefined : word(value, name))
const optNumber = (value: unknown, name: string): number | undefined => (value === undefined ? undefined : number(value, name))
const word = (value: unknown, name: string): string => (typeof value === 'string' ? value : fail(`«${name}» tiene que ser un texto.`))
const color = (value: unknown, name: string): string =>
  typeof value === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value) ? value : fail(`«${name}»: usa un color #rrggbb (o #rrggbbaa).`)

/** Paints de relleno: los de la aplicación, con su nombre aquí. */
const PAINTS: Record<string, string> = { degradado: 'angulo', angulo: 'angulo', radial: 'radial', esfera: 'esfera', marmol: 'marmol', cristal: 'cristal' }
const EASES: Record<string, KeyEase> = {
  suave: 'smooth', constante: 'linear', frena: 'brake', arranca: 'speed', vuelve: 'back', muelle: 'elastic', rebota: 'bounce',
  smooth: 'smooth', linear: 'linear', brake: 'brake', speed: 'speed', back: 'back', elastic: 'elastic', bounce: 'bounce',
}
const ALIGN: Record<string, 'left' | 'center' | 'right' | 'justify'> = { izquierda: 'left', centro: 'center', derecha: 'right', justificar: 'justify' }
const ANCHORS_ES: Record<string, Origin> = { centro: 'center', arriba: 'top', abajo: 'bottom', izquierda: 'left', derecha: 'right', arribaIzquierda: 'top-left', arribaDerecha: 'top-right', abajoIzquierda: 'bottom-left', abajoDerecha: 'bottom-right' }
const FX_NAMES: Record<string, FxId> = { resplandor: 'glow', sombra: 'shadow', desenfoque: 'blur', brillo: 'brightness', contraste: 'contrast', saturacion: 'saturation', tono: 'hue' }
const TRACKS: Record<string, FxParam> = {
  desenfoque: 'blur', brillo: 'brightness', contraste: 'contrast', saturacion: 'saturation', tono: 'hue',
  resplandor: 'glow.size', sombra: 'shadow.size', sombraX: 'shadow.x', sombraY: 'shadow.y',
}
const COLORS: Record<string, ColorParam> = { color: 'color', color2: 'color2', acento: 'accent', resplandor: 'glow.color', sombra: 'shadow.color' }
const START: Required<LayerFx> = {
  glow: { color: '#ff7a18', size: 0.025, strength: 2 }, shadow: { color: '#000000', size: 0.02, x: 0, y: 0.012 },
  blur: 0, brightness: 0, contrast: 0, saturation: 0, hue: 0,
}

const MATERIALS: Record<string, MaterialKind> = { metal: 'metal', cristal: 'glass', liquido: 'liquid', iridiscente: 'iridescent', desenfocado: 'frost', borde: 'edge', manchas: 'aura', degradado: 'gradient', orbe: 'orb' }
/** Nombre aquí → campo del material. */
const MATERIAL_NUMBERS: Record<string, keyof Material> = {
  relieve: 'depth', reflejos: 'shine', luz: 'angle', movimiento: 'speed', grano: 'grain', cepillado: 'brush', desenfoque: 'frost', refraccion: 'refraction', interior: 'inside', adaptar: 'adapt',
}

/** «recorrido» con nombre → la forma de los tiradores. */
const PATHS: Record<string, PathShape | 'smooth'> = { recta: 'straight', curva: 'arc', curva2: 'arc2', ese: 'wave', suave: 'smooth' }

const COMMON = ['trayecto', 'orientar', 'desenfoqueDeClaves', 'sigue', 'tipo', 'editar', 'principal', 'quitar', 'nombre', 'en', 'hasta', 'segundos', 'pista', 'opacidad', 'x', 'y', 'escala', 'giro', 'claves', 'curva', 'efectos', 'filtro']
const DRAWN = [...COMMON, 'detras', 'propiedades', 'propiedadClaves', 'colorClaves', 'color', 'fusion', 'animacion', 'valores', 'animar']
/** Lo que admite un video o una foto además de sus propiedades. */
const PICTURE = ['fusion', 'animacion', 'mascara', 'croma', 'sinFondo', 'detras', 'correccion', 'recorte', 'rellenar']
const COLOR_NAMES: Record<string, string> = { exposicion: 'exposure', contraste: 'contrast', saturacion: 'saturation', temperatura: 'temperature', tinte: 'tint', tono: 'hue' }
const MADE = [...DRAWN, 'material', 'materialClaves', 'mascaraDeCapa', 'mascara']
/** Lo que una forma o una pieza hace como un bloque, igual que un texto: entrar, salir, repetirse y animadores. */
const BLOCK_MOTION = ['entrada', 'salida', 'bucle', 'enfasis', 'enfasisEn', 'enfasisDura', 'tiempoAnim', 'ajustes', 'animadores']
const KEYS: Record<string, string[]> = {
  forma: [...MADE, ...BLOCK_MOTION, 'tiradores', 'figuraClaves', 'forma', 'ancho', 'alto', 'color2', 'color3', 'relleno', 'angulo', 'esquinas', 'borde', 'grosor', 'vacia', 'puntos', 'suave', 'cerrada', 'foto', 'acercar', 'fotoX', 'fotoY', 'movimiento', 'sombraSuave'],
  texto: [...MADE, ...BLOCK_MOTION, 'subtitulo', 'texto', 'estilo', 'letra', 'negrita', 'cursiva', 'mayusculas', 'caso', 'peso', 'subrayado', 'tachado', 'espaciadoPalabras', 'anchoBloque', 'anclaje', 'anguloDegradado', 'fuente', 'alineacion', 'espaciado', 'entrelineado', 'contorno', 'grosorContorno', 'degradado', 'caja', 'entrada', 'salida', 'bucle', 'tiempoAnim'],
  pieza: [...DRAWN, ...BLOCK_MOTION, 'mascaraDeCapa', 'mascara', 'diseno', 'pieza', 'texto', 'segundoTexto', 'colores', 'tamano', 'velocidad', 'valor', 'fotos', 'logo', 'colorLogo', 'app', 'icono', 'ladoDelIcono', 'movimientoDelIcono', 'cada', 'fuente'],
  foto: [...COMMON, ...PICTURE, 'archivo', 'propiedades', 'propiedadClaves', 'transicion', 'valores', 'animar'],
  video: [...COMMON, ...PICTURE, 'archivo', 'desde', 'volumen', 'velocidad', 'curvaDeVelocidad', 'fundidoEntrada', 'fundidoSalida', 'propiedades', 'propiedadClaves', 'transicion', 'valores', 'animar'],
  sonido: [...COMMON, 'archivo', 'desde', 'volumen', 'velocidad', 'fundidoEntrada', 'fundidoSalida'],
  ajuste: [...COMMON, 'propiedades', 'propiedadClaves', 'valores', 'animar', 'camara', 'nodos', 'lente', 'movimiento', 'campo', 'activa'],
}

const SLOT_NAMES: Record<Slot, string> = { in: 'entrada', out: 'salida', combo: 'durante' }

const named = <T extends { id: string; name?: string; label?: string }>(list: readonly T[], wanted: unknown, what: string): T =>
  list.find((x) => x.id === wanted || plain(x.name ?? x.label ?? '') === plain(String(wanted))) ?? fail(`No existe ${what} «${wanted}».`)

const within = (value: unknown, name: string, min: number, max: number) => Math.max(min, Math.min(max, number(value, name)))

const MASK_FIELDS = ['forma', 'x', 'y', 'ancho', 'alto', 'giro', 'difuminado', 'redondez', 'invertir', 'texto', 'fuente', 'puntos', 'suave']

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
    if (!font.startsWith('sys:') && !parseWebFont(font) && !FONTS.some((f) => f.id === font)) fail(`No existe la fuente «${font}».`)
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
const maskWords = (m: Mask): Spec => ({
  forma: m.shape, x: m.x, y: m.y, ancho: m.width, alto: m.height, giro: m.turn, difuminado: m.feather,
  ...(m.invert ? { invertir: true } : {}),
  ...(m.shape === 'text' ? { texto: m.text, ...(m.font ? { fuente: m.font } : {}) } : {}),
  ...(m.shape === 'free' ? { puntos: m.points, ...(m.smooth ? { suave: true } : {}) } : {}),
  ...(m.more?.length ? { mas: m.more.map(({ mode, ...extra }) => ({ ...maskWords(extra), modo: mode })) } : {}),
})

const unknownIn = (given: Spec, allowed: string[], where: string) => {
  const extra = Object.keys(given).find((k) => !allowed.includes(k))
  if (extra) fail(`En «${where}» no existe «${extra}». Son: ${allowed.join(', ')}.`)
}

/** Las partes de un clip que no son su dibujo. Un valor null o vacío quita la suya. */
function clipParts(item: Item | core.Session['clips'][number], spec: Spec): void {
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
      unknownIn(grading, Object.keys(COLOR_NAMES), 'correccion')
      const grade: Record<string, number> = { ...(item.color as object) }
      for (const [name, key] of Object.entries(COLOR_NAMES)) if (grading[name] !== undefined) grade[key] = within(grading[name], `correccion.${name}`, -1, 1)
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
    else item.curve = named([...SPEED_CURVES, ...mineCurves()], spec.curvaDeVelocidad, 'la curva').points.map((point) => [...point] as [number, number])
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
        unknownIn(given, ['animacion', 'segundos', 'cantidad'], `animacion.${SLOT_NAMES[slot]}`)
        motion[slot] = {
          ...DEFAULT_MOVE[slot],
          id: named(movesOf(slot), given.animacion, 'la animación de clip').id,
          ...(given.segundos !== undefined ? { duration: number(given.segundos, 'segundos') } : {}),
          ...(given.cantidad !== undefined ? { amount: within(given.cantidad, 'cantidad', 0, 1) } : {}),
        }
      }
      if (slots.desenfoqueDeMovimiento !== undefined) motion.blur = slots.desenfoqueDeMovimiento ? true : undefined
      item.motion = motion
    }
  }
}

function transitionOf(item: core.Session['clips'][number], value: unknown): void {
  if (!value) return void delete item.transition
  const given: Spec = typeof value === 'string' ? { tipo: value } : (value as Spec)
  unknownIn(given, ['tipo', 'segundos'], 'transicion')
  item.transition = {
    id: named(TRANSITIONS, given.tipo, 'la transición').id,
    duration: given.segundos === undefined ? DEFAULT_TRANSITION : within(given.segundos, 'transicion.segundos', 0.2, 3),
  }
}

/** Las fotos de ejemplo que se pueden poner en una forma. */
export function samplePhotos(): string[] {
  const list = (folder: string, prefix: string) =>
    // En la aplicación instalada las muestras están con la interfaz compilada.
    readdirSync([join(core.ROOT, 'ui', 'public', 'muestras', folder), join(core.ROOT, 'ui', 'muestras', folder)].find((path) => existsSync(path))!).filter((f) => f.endsWith('.webp')).map((f) => `${prefix}:${basename(f, extname(f))}`)
  return [...list('fotos', 'muestra'), ...list('caras', 'cara')]
}

/** Formas, animaciones y demás que se pueden nombrar en una capa. */
export const vocabulary = {
  formas: () => SHAPE_ENTRIES.map((s) => ({ forma: s.kind, nombre: s.name, grupo: s.group })),
  animaciones: () => ({
    entradaYSalida: ['fade', 'fade-char', 'fade-word', 'fade-line', 'up', 'up-char', 'up-word', 'down', 'left', 'right', 'wipe', 'zoom-in', 'zoom-out', 'pop-char', 'pop-word', 'stamp', 'type', 'type-word', 'bounce', 'elastic', 'glitch', 'scatter'],
    bucle: LOOPS.map((l) => l.id),
    movimientoDeForma: MOVES.map(([id]) => id),
    uso: 'La entrada y la salida son "efecto|unidad|orden" (unidad: char, word, line, all; orden: forward, reverse, center, edges, random) o { "efecto": "fade", "por": "palabra", "orden": "azar" }. En una forma o una pieza actúan enteras. «editableConNumeros» dice cuáles se pueden pasar a animadores con { "deEntrada": true } / { "deSalida": true } / { "deBucle": true } para cambiar cada número.',
    efectos: KINDS.map((k) => ({ efecto: k.id, nombre: k.name, grupo: k.group, editableConNumeros: Boolean(expressMotion(`${k.id}|char|forward`, 'in')) })),
    bucles: LOOPS.map((l) => ({ bucle: l.id, nombre: l.name, por: l.unit, editableConNumeros: Boolean(expressLoop(l.id)) })),
  }),
  transiciones: () => TRANSITIONS.map((t) => ({ transicion: t.id, nombre: t.name, grupo: t.group })),
  fusiones: () => BLENDS.map((b) => ({ fusion: b.id, nombre: b.name })),
  mascaras: () => MASK_SHAPES.map((m) => ({ forma: m.id, nombre: m.label })),
  animacionesDeClip: () => (['in', 'out', 'combo'] as Slot[]).flatMap((slot) => movesOf(slot).map((m) => ({ cuando: SLOT_NAMES[slot], animacion: m.id, nombre: m.name }))),
  curvasDeMovimiento: () => MOTION_CURVES.map((c) => ({ curva: c.id, nombre: c.name, grupo: c.group })),
  curvasDeVelocidad: () => [...SPEED_CURVES, ...mineCurves()].map((c) => ({ curva: c.id, nombre: c.name, ...(c.id.startsWith('mi-') ? { grupo: 'Mis curvas' } : {}) })),
  fuentes: () => [...FONTS.map((f) => ({ fuente: f.id, nombre: f.name })), { fuente: 'sys:Nombre de la fuente', nombre: 'Cualquiera instalada en Windows' }],
  fotos: () => samplePhotos(),
  rellenos: () => Object.keys(PAINTS),
  curvas: () => ['suave', 'constante', 'frena', 'arranca', 'vuelve', 'muelle', 'rebota'],
  recorridos: () => [
    ...(loadMine(), []),
    ...PATH_PRESETS.map((p) => ({ trayecto: p.id, nombre: p.name })),
    ...projectLibrary().moves.map((m) => ({ trayecto: m.id, nombre: m.name, grupo: 'De proyectos' })),
  ],
  biblioteca: () => (loadMine(), {
    uso: 'Un elemento se pone con { "elemento": id, "en": segundo }: entran todas sus capas, que luego se editan por su nombre. Un texto, con { "estiloDeProyecto": id, "texto": "…", "en": 0, "hasta": 3 }. Un estilo de dos textos, con { "estiloDeDosTextos": id, "texto": "…", "segundoTexto": "…", "animado": true, "en": 0, "hasta": 3 }: salen dos capas, «Nombre: título» y «Nombre: texto».',
    elementos: projectLibrary().elements.map((e) => ({ elemento: e.id, nombre: e.name, proyecto: e.project, grupo: e.group, capas: e.items.length, formato: e.ratio })),
    textos: projectLibrary().texts.map((t) => ({ estiloDeProyecto: t.id, nombre: t.name, muestra: t.title.text, ...(t.blend ? { fusion: t.blend } : {}) })),
    estilosDeTextoPropios: loadMine().estilos.map((t) => ({ estiloDeProyecto: styleId(t.name), nombre: t.name, ...(t.blend ? { fusion: t.blend } : {}) })),
    estilosPropios: loadMine().packs.map((p) => ({ estiloDeDosTextos: p.id, nombre: p.name, grupo: p.group, animado: p.animated, muestra: p.parts.map((x) => x.title.text.replace(/\r?\n/g, ' ')) })),
    estilosDeDosTextos: PACKS.map((p) => ({ estiloDeDosTextos: p.id, nombre: p.name, grupo: p.group, muestra: p.parts.map((x) => x.title.text.replace(/\n/g, ' ')) })),
  }),
  animacionesDeLetras: () =>
    ANIMATOR_PRESETS.map((p) => ({
      animador: p.id,
      nombre: p.name,
      grupo: p.group,
      modos: p.sweep ? ['entrada', 'salida'] : ['siempre'],
      por: Object.entries(UNITS_ES).find(([, unit]) => unit === p.animator.unit)?.[0],
    })),
  animadores: () => ({
    uso: 'En «animadores»: "an-fade", { "ajuste": "an-rise", "modo": "salida" } o a mano { "por": "palabra", "cuando": "entrada", "y": 0.5, "opacidad": 0 }. «cuando»: selector (por dónde pasa el selector), entrada, salida o sinParar (con «repetir»). Lo que cambia: x, y, escala, escalaX, escalaY, giro, opacidad, desenfoque, inclinacion, espaciado, barrido, asomar, color, contorno. Cada número admite fotogramas clave en «animar» (moverX1, estirarAncho1, espaciadoLetras1…). Para pasar la entrada, la salida o el bucle de la capa a números: { "deEntrada": true }, { "deSalida": true }, { "deBucle": true }.',
    numeros: Object.keys(ANIMATOR_NUMBERS),
    palabras: Object.keys(ANIMATOR_WORDS),
    unidades: Object.keys(UNITS_ES),
    ordenes: Object.keys(ORDERS_ES),
    selectores: Object.keys(SHAPES_ES),
    curvasDelReparto: Object.keys(EASES_ES),
    curvasDeLlegada: Object.keys(CURVES_ES),
    ondas: Object.keys(CYCLE_SHAPES_ES),
  }),
  materiales: () => ({
    hechos: (loadMine(), allMaterials()).map((p) => ({ material: p.id, nombre: p.name, grupo: p.group })),
    tipos: Object.keys(MATERIALS),
    acabadosDeMetal: METALS.map(([id, nombre, color]) => ({ acabado: id, nombre, color })),
    degradados: GRADIENTS.map((x) => ({ diseno: x.id, nombre: x.name, fondo: `bg-g-${x.id}` })),
    orbes: ORBS.map((x) => ({ diseno: x.id, nombre: x.name })),
    ajustes: { colores: ['color', 'color2', 'color3'], numeros: Object.keys(MATERIAL_NUMBERS) },
    animables: 'En «materialClaves»: { "relieve": [[segundo, valor]], "color": [[segundo, "#rrggbb"]] }',
  }),
  camaras: () => ({
    uso: 'Una cámara es una capa {"tipo":"ajuste","camara":true,"en":0,"hasta":8}. Con "camara":"dos-nodos" (o "nodos":2) mira siempre al objetivo (objetivoX, objetivoY, objetivoZ); con "un-nodo" se le dice hacia dónde mira (inclinacion3D, giro3D). "lente": 24, "35mm" o "Gran angular" (de 10 a 300 mm; 50 es la de siempre). "movimiento": id (o lista de ids) pone fotogramas clave ya hechos sobre lo que dura la capa; se pueden cambiar después con "animar". "campo": id de profundidad de campo. "activa": false la apaga. Después de las recetas, "valores" y "animar" mandan. Solo mueve las capas con algo en 3D (profundidad, inclinacion3D o giro3D).',
    reglas: 'Manda, en cada instante, la cámara encendida de la pista más alta que dure entonces. Las apagadas no cuentan. Sin ninguna encendida, las capas 3D se ven con la cámara de siempre (lente estándar, sin enfoque).',
    tipos: CAMERA_PRESETS.filter((p) => p.group === 'Tipos').map((p) => ({ id: p.id, nombre: p.name, para: p.hint })),
    lentes: CAMERA_PRESETS.filter((p) => p.group === 'Lentes').map((p) => ({ id: p.id, lente: parseInt(p.id), nombre: p.name, campoDeVision: `${Math.round(fieldOfView(parseInt(p.id)))}° a lo alto`, para: p.hint })),
    movimientos: CAMERA_PRESETS.filter((p) => p.group === 'Movimientos').map((p) => ({ id: p.id, nombre: p.name, para: p.hint })),
    profundidadDeCampo: CAMERA_PRESETS.filter((p) => p.group === 'Profundidad de campo').map((p) => ({ id: p.id, nombre: p.name, para: p.hint })),
    duracionDeUnMovimiento: `Una capa nueva dura 3 s; pon «hasta» para que el movimiento ocupe lo que quieras (en la aplicación, ${MOVE_SECONDS} s).`,
    propiedades: CAMERA_PROPS.map((p) => ({ propiedad: p.key, nombre: p.name, de: p.min, a: p.max, normal: p.start })),
  }),
  plantillasDeSubtitulos: () => ({
    uso: 'Subtítulos palabra por palabra con una plantilla: primecut_acciones {"accion":"subtitulos","idioma":"es","estilo":"viral","color":"#ffd60a"} (escucha el video), {"accion":"ponerSubtitulos","lineas":[…],"estilo":"caja-oscura"} (con tus frases, las palabras se reparten por igual) o {"accion":"estiloSubtitulos","estilo":"impacto"} (cambia los ya puestos). También valen como pieza: {"tipo":"pieza","pieza":"sub-viral","texto":"Hola mundo","segundoTexto":"0.00|0.40\n0.40|0.90","en":2,"hasta":3} (una línea «desde|hasta» por palabra, en segundos de la capa). Opciones: color (realce), colorTexto y altura (arriba, centro, abajo o 0 a 1). Con voz, el reconocimiento puede equivocarse en palabras con tilde, nombres y números: revisa el resultado con primecut_ver_cuadros.',
    plantillas: allCaptionLooks().map((l) => ({ id: l.id, tipo: `sub-${l.id}`, nombre: l.name, grupo: l.group, descripcion: l.hint })),
  }),
  numerosDeEfecto: () => ({
    uso: 'Para un efecto nuevo (primecut_biblioteca guardarEfectoNuevo): cada número se da con una fórmula en t (segundos desde que empieza) y a (intensidad 0..1), como { "zoom": "1 + 0.3 * a * beat(t, 0.7, 5)", "flash": "0.1 * a" }. Funciones: ' + FORMULA_FUNCTIONS.join(', ') + '. Constantes: pi, tau. Operadores: + - * / % ^ y < > <= >= == != (dan 1 o 0). En reposo cada número vale lo de «reposo»; mira los efectos de fábrica (catálogo «filtros») para ver qué números mueven.',
    numeros: PARAMS.map((p) => ({ numero: p, reposo: REST[p], ...(TUNABLE.find(([k]) => k === p) ? { nombre: TUNABLE.find(([k]) => k === p)![1] } : {}) })),
  }),
  propiedadesAnimables: () => ({
    uso: 'En «animar»: { "recorteFin": [[0, 0], [1, 1, [0.16,1,0.3,1]]] } (segundo del video, valor y, si quieres, su curva hasta la siguiente). En «valores»: { "copias": 6 } sin animar. Las de máscara (mascaraX…) necesitan «mascara» en un texto, forma o pieza. En una capa con efectos que se mueven, «fuerza:<id del efecto>» anima su intensidad.',
    propiedades: PROPS.map((p) => ({ propiedad: p.key, nombre: p.name, grupo: p.group, de: p.min, a: p.max, normal: p.start })),
    // Los de un animador llevan el número del animador al final (moverX1, estirarAncho2…); ver el catálogo «animadores».
    animadores: propsFor({ ...newClip(TITLE, 1), title: { ...styled('title', 'x'), animators: [{ unit: 'char' }] } })
      .filter((p) => p.group === 'Animadores')
      .map((p) => ({ propiedad: p.key.replace(/1$/, '<número>'), nombre: p.name.replace('Animador 1: ', ''), de: p.min, a: p.max, normal: p.start })),
  }),
}

/** La propiedad con ese nombre, si la capa la admite. */
function propNamed(item: Item | core.Session['clips'][number], name: string): Prop {
  const available = propsFor(item)
  return available.find((p) => p.key === name) ?? fail(`Esta capa no admite «${name}». Son: ${available.map((p) => p.key).join(', ')}.`)
}

/** La receta de cámara con ese id o nombre, dentro de esos grupos. */
function cameraPreset(value: unknown, groups: CameraGroup[], what: string): CameraPreset {
  const wanted = plain(String(value))
  return (
    CAMERA_PRESETS.find((p) => groups.includes(p.group) && (p.id === value || plain(p.id) === wanted || plain(p.name) === wanted || plain(p.name).startsWith(`${wanted} `))) ??
    fail(`No existe ${what} «${value}». Míralos en el catálogo «camaras».`)
  )
}

/** Lo propio de una cámara: tipo, nodos, lente, movimientos, profundidad de campo y si está encendida. */
function cameraOf(s: core.Session, item: Item, spec: Spec): void {
  const asked = ['camara', 'nodos', 'lente', 'movimiento', 'campo', 'activa'].filter((k) => spec[k] !== undefined)
  if (spec.camara !== undefined) {
    if (spec.camara === false || spec.camara === null || spec.camara === '') delete item.cam
    else item.cam = true
  }
  if (!item.cam) {
    const other = asked.find((k) => k !== 'camara')
    if (other) fail(`«${other}» solo vale en una cámara: pon «camara»: true en la capa de ajuste.`)
    return
  }
  const [wide, tall] = core.SIZES[s.format] ?? [1920, 1080]
  const aspect = wide / tall
  const apply = (preset: CameraPreset) => Object.assign(item, { ...preset.apply(item, aspect), id: item.id, at: item.at, lane: item.lane })
  if (!item.name) item.name = nextCameraName(s.items.filter((i) => i !== item))
  const kinds: Record<string, string> = { 'un-nodo': 'un-nodo', 'dos-nodos': 'dos-nodos', '1': 'un-nodo', '2': 'dos-nodos' }
  if (typeof spec.camara === 'string') apply(cameraPreset(kinds[plain(spec.camara)] ?? spec.camara, ['Tipos'], 'el tipo de cámara'))
  if (spec.nodos !== undefined) apply(cameraPreset(kinds[String(spec.nodos)] ?? fail('«nodos» es 1 o 2.'), ['Tipos'], 'el tipo de cámara'))
  if (spec.lente !== undefined) {
    const mm = typeof spec.lente === 'number' ? spec.lente : /^\d+(\.\d+)?\s*mm$/i.test(String(spec.lente)) ? parseFloat(String(spec.lente)) : undefined
    if (mm === undefined) apply(cameraPreset(spec.lente, ['Lentes'], 'la lente'))
    else if (!(mm >= MIN_LENS && mm <= MAX_LENS)) fail(`«lente» va de ${MIN_LENS} a ${MAX_LENS} mm.`)
    else {
      // Cualquier número de milímetros: fija la lente y quita lo que hubiera animado.
      item.look = { ...item.look, lens: mm }
      if (mm === 50) delete item.look.lens
      if (item.channels) delete item.channels.lens
    }
  }
  if (spec.campo !== undefined) apply(cameraPreset(spec.campo, ['Profundidad de campo'], 'la profundidad de campo'))
  if (spec.movimiento !== undefined) {
    const list = Array.isArray(spec.movimiento) ? spec.movimiento : [spec.movimiento]
    for (const id of list) apply(cameraPreset(id, ['Movimientos'], 'el movimiento'))
  }
  if (spec.activa !== undefined) {
    if (spec.activa) delete item.hidden
    else item.hidden = true
  }
  if (!item.channels || !Object.keys(item.channels).length) delete item.channels
  if (!item.look || !Object.keys(item.look).length) delete item.look
}

/** «valores» (fijos) y «animar» (cada propiedad con sus claves y su curva). */
function ownProps(item: Item | core.Session['clips'][number], spec: Spec, start: number, ease: KeyEase | undefined): void {
  for (const [name, value] of Object.entries((spec.valores ?? {}) as Spec)) Object.assign(item, withValue(item, propNamed(item, name), number(value, name)))
  for (const [name, list] of Object.entries((spec.animar ?? {}) as Spec)) {
    const prop = propNamed(item, name)
    if (list === null) {
      Object.assign(item, withTrack(item, prop, undefined))
      continue
    }
    const wrong = () => fail(`«${name}» es una lista de [segundo, valor] o [segundo, valor, [x1,y1,x2,y2]], o { "curva": "constante", "claves": [...] }.`)
    // Con { curva, claves } esa propiedad lleva su propia curva entre claves, aparte de la de la capa.
    const wrapped = list !== null && typeof list === 'object' && !Array.isArray(list) ? (list as Spec) : undefined
    const own = wrapped?.curva === undefined ? ease : (EASES[word(wrapped.curva, 'curva')] ?? fail(`No existe la curva «${wrapped.curva}».`))
    const points = wrapped ? wrapped.claves : list
    if (!Array.isArray(points) || !points.length) wrong()
    const keys = (points as unknown[]).map((given): FxTrack['keys'][number] => {
      if (!Array.isArray(given) || given.length < 2 || given.length > 3) wrong()
      const [at, value, curve] = given as [unknown, unknown, unknown]
      const time = round(number(at, name) - start)
      const v = Math.max(prop.min, Math.min(prop.max, number(value, name)))
      if (curve === undefined) return [time, v]
      if (!Array.isArray(curve) || curve.length !== 4) wrong()
      return [time, v, (curve as unknown[]).map((n) => number(n, name)) as [number, number, number, number]]
    })
    Object.assign(item, withTrack(item, prop, { keys: keys.sort((a, b) => a[0] - b[0]), ...(own ? { ease: own } : {}) }))
  }
}

type Kind = keyof typeof KEYS

function kindOf(session: core.Session, item: Item): Kind {
  if (item.title) return item.title.graphic ? 'pieza' : item.title.shape ? 'forma' : 'texto'
  if (item.mediaId === ADJUSTMENT) return 'ajuste'
  if (item.lane < 0) return 'sonido'
  return /\.(mp4|mov|m4v|mkv|webm|avi|gif)$/i.test(item.mediaId) ? 'video' : 'foto'
}

const remember = (s: core.Session, path: string) => {
  if (!s.media.includes(path)) s.media.push(path)
}

function propsOf(value: Spec, current: LayerFx | undefined, pictureOnly: boolean): LayerFx | undefined {
  const fx: Record<string, unknown> = { ...current }
  for (const [name, raw] of Object.entries(value)) {
    const id = FX_NAMES[name] ?? fail(`No existe la propiedad «${name}». Son: ${Object.keys(FX_NAMES).join(', ')}.`)
    if (pictureOnly && (id === 'glow' || id === 'shadow')) fail(`Los videos, fotos y capas de ajuste no admiten «${name}»; en ellos usa efectos o desenfoque y brillo.`)
    if (raw === null) delete fx[id]
    else if (id === 'glow' || id === 'shadow') {
      const base = { ...START[id], ...(fx[id] ?? {}) } as Record<string, unknown>
      const given = raw as Spec
      if (given.color !== undefined) base.color = color(given.color, `${name}.color`)
      const size = given.alcance ?? given.suavidad
      if (size !== undefined) base.size = number(size, `${name}.alcance`)
      if (given.intensidad !== undefined) base.strength = number(given.intensidad, `${name}.intensidad`)
      if (given.x !== undefined) base.x = number(given.x, `${name}.x`)
      if (given.y !== undefined) base.y = number(given.y, `${name}.y`)
      fx[id] = base
    } else fx[id] = number(raw, name)
  }
  return Object.keys(fx).length ? (fx as LayerFx) : undefined
}

/** Pistas de claves de propiedades y colores: `{ nombre: [[segundo del video, valor], ...] }`. */
function tracksOf<T>(value: Spec, names: Record<string, string>, start: number, ease: KeyEase | undefined, read: (v: unknown, name: string) => T) {
  const out: Record<string, { keys: [number, T][]; ease?: KeyEase }> = {}
  for (const [name, list] of Object.entries(value)) {
    const param = names[name] ?? fail(`No se puede animar «${name}». Son: ${Object.keys(names).join(', ')}.`)
    if (list === null) {
      out[param] = null as never
      continue
    }
    if (!Array.isArray(list) || !list.length) fail(`«${name}» es una lista de parejas [segundo, valor].`)
    const keys = (list as unknown[]).map((pair): [number, T] => {
      if (!Array.isArray(pair) || pair.length !== 2) fail(`«${name}» es una lista de parejas [segundo, valor].`)
      const [at, v] = pair as [unknown, unknown]
      return [round(number(at, name) - start), read(v, name)]
    })
    out[param] = { keys: keys.sort((a, b) => a[0] - b[0]), ...(ease ? { ease } : {}) }
  }
  return out
}

/** Las pistas de antes con las nuevas; las puestas a null se van. */
function merged(before: object | undefined, added: Record<string, unknown>): object | undefined {
  const all = Object.fromEntries(Object.entries({ ...before, ...added }).filter(([, track]) => track))
  return Object.keys(all).length ? all : undefined
}

/** Las claves de posición: lo que no diga una clave sigue como en la anterior. */
function keysOf(list: unknown, item: Item, base: { x: number; y: number }, aspect: number): Keyframe[] | undefined {
  if (!Array.isArray(list)) fail('«claves» es una lista.')
  if (!(list as unknown[]).length) return undefined
  const sorted = [...(list as Spec[])].sort((a, b) => number(a.en, 'claves.en') - number(b.en, 'claves.en'))
  let pose = { x: 0, y: 0, zoom: 1, rotate: 0, opacity: 1 }
  const keys = sorted.map((k): Keyframe => {
    const extra = Object.keys(k).filter((name) => !['en', 'x', 'y', 'escala', 'giro', 'opacidad', 'bezier', 'recorrido'].includes(name))
    if (extra.length) fail(`En una clave no existe «${extra[0]}». Son: en, x, y, escala, giro, opacidad, bezier, recorrido.`)
    const path: unknown = k.recorrido
    const own = Array.isArray(path)
    if (own && !(path.length === 4 && path.every((v: unknown) => Number.isFinite(v)))) fail('«recorrido» son cuatro números [salida x, salida y, llegada x, llegada y] o un nombre.')
    if (k.recorrido !== undefined && !own && !PATHS[String(k.recorrido)]) fail(`«recorrido»: ${Object.keys(PATHS).join(', ')} o cuatro números.`)
    if (k.bezier !== undefined && !(Array.isArray(k.bezier) && k.bezier.length === 4 && k.bezier.every((v: unknown) => Number.isFinite(v))))
      fail('«bezier» son cuatro números [x1, y1, x2, y2]: la curva desde esta clave hasta la siguiente.')
    pose = {
      x: k.x === undefined ? pose.x : round(number(k.x, 'claves.x') - base.x),
      y: k.y === undefined ? pose.y : round(number(k.y, 'claves.y') - base.y),
      zoom: k.escala === undefined ? pose.zoom : number(k.escala, 'claves.escala'),
      rotate: k.giro === undefined ? pose.rotate : number(k.giro, 'claves.giro'),
      opacity: k.opacidad === undefined ? pose.opacity : Math.max(0, Math.min(1, number(k.opacidad, 'claves.opacidad'))),
    }
    return {
      at: round(Math.max(0, item.from + number(k.en, 'claves.en') - item.at)),
      ...pose,
      ...(k.bezier ? { curve: k.bezier as Keyframe['curve'] } : {}),
      ...(own ? { path: k.recorrido as Keyframe['path'] } : {}),
    }
  })
  // Las formas con nombre necesitan saber a dónde va el tramo.
  if (sorted.some((k) => k.recorrido === 'suave')) return smoothPaths(keys)
  return keys.map((key, i) => {
    const wanted = sorted[i].recorrido
    return typeof wanted === 'string' && keys[i + 1] ? withPath(key, shapedPath(key, keys[i + 1], PATHS[wanted] as PathShape, aspect)) : key
  })
}

const four = (v: unknown): v is [number, number, number, number] => Array.isArray(v) && v.length === 4 && v.every((n) => Number.isFinite(n))

/** Un tirador por punto: [entrada x, entrada y, salida x, salida y] desde el punto, o null en las esquinas. */
function handlesOf(value: unknown, points: number): Handle[] {
  if (!Array.isArray(value) || value.length !== points || !value.every((h) => h === null || four(h)))
    fail(`«tiradores» es una lista con uno por punto (${points}): [x1,y1,x2,y2] o null.`)
  return value as Handle[]
}

/** «figuraClaves»: [segundo del video, puntos, tiradores o null, curva]. */
function pathKeysOf(value: unknown, start: number): PathKey[] {
  const wrong = () => fail('«figuraClaves» es una lista de [segundo, puntos] o [segundo, puntos, tiradores, curva].')
  if (!Array.isArray(value) || !value.length) wrong()
  return (value as unknown[])
    .map((given): PathKey => {
      if (!Array.isArray(given) || given.length < 2 || given.length > 4) wrong()
      const [at, points, handles, curve] = given as [unknown, unknown, unknown, unknown]
      if (!Array.isArray(points) || points.length < 2 || !points.every((p) => Array.isArray(p) && p.length === 2 && p.every((n: unknown) => Number.isFinite(n)))) wrong()
      const list = points as PenPoint[]
      const own = handles === undefined || handles === null ? list.map((): Handle => null) : handlesOf(handles, list.length)
      if (curve !== undefined && !four(curve)) wrong()
      return [round(number(at, 'figuraClaves') - start), list, own, ...(curve ? [curve] : [])] as PathKey
    })
    .sort((a, b) => a[0] - b[0])
}

function shapeOf(spec: Spec, current: Shape | undefined, session: core.Session): Shape {
  const shape: Shape = { ...(current ?? { kind: 'rect', width: 0.3, height: 0.2 }) }
  const set = <K extends keyof Shape>(key: K, value: Shape[K] | undefined) => {
    if (value === undefined) delete shape[key]
    else shape[key] = value
  }
  if (spec.forma !== undefined) {
    const kind = word(spec.forma, 'forma')
    if (!SHAPE_ENTRIES.some((s) => s.kind === kind)) fail(`No existe la forma «${kind}». Búscalas en el catálogo con «formas».`)
    shape.kind = kind
  }
  if (spec.ancho !== undefined) shape.width = number(spec.ancho, 'ancho')
  if (spec.alto !== undefined) shape.height = number(spec.alto, 'alto')
  if (spec.color2 !== undefined) set('color2', spec.color2 === null ? undefined : color(spec.color2, 'color2'))
  if (spec.color3 !== undefined) set('color3', spec.color3 === null ? undefined : color(spec.color3, 'color3'))
  if (spec.relleno !== undefined) set('paint', spec.relleno ? (PAINTS[word(spec.relleno, 'relleno')] ?? fail(`No existe el relleno «${spec.relleno}».`)) : undefined)
  if (spec.angulo !== undefined) shape.angle = number(spec.angulo, 'angulo')
  if (spec.esquinas !== undefined) shape.corner = number(spec.esquinas, 'esquinas')
  if (spec.grosor !== undefined) shape.stroke = number(spec.grosor, 'grosor')
  if (spec.vacia !== undefined) set('fill', spec.vacia ? false : undefined)
  if (spec.puntos !== undefined) {
    const points = spec.puntos as unknown
    if (!Array.isArray(points) || points.length < 2) fail('«puntos» es una lista de [x, y] entre -0.5 y 0.5.')
    shape.points = (points as unknown[]).map((p) => [number((p as unknown[])[0], 'puntos'), number((p as unknown[])[1], 'puntos')])
    if (spec.forma === undefined && !current) shape.kind = spec.cerrada === false ? 'custom' : 'free'
  }
  if (spec.suave !== undefined) shape.smooth = Boolean(spec.suave)
  if (spec.cerrada !== undefined) shape.closed = Boolean(spec.cerrada)
  if (spec.tiradores !== undefined) set('handles', spec.tiradores === null ? undefined : handlesOf(spec.tiradores, shape.points?.length ?? 0))
  if (spec.giro !== undefined) shape.turn = number(spec.giro, 'giro')
  if (spec.sombraSuave !== undefined) set('shadow', spec.sombraSuave ? number(spec.sombraSuave, 'sombraSuave') : undefined)
  if (spec.movimiento !== undefined) {
    if (spec.movimiento && !MOVES.some(([id]) => id === spec.movimiento)) fail(`No existe el movimiento «${spec.movimiento}».`)
    set('anim', optWord(spec.movimiento || undefined, 'movimiento'))
  }
  if (spec.foto !== undefined) {
    if (!spec.foto) set('photo', undefined)
    else if (/^mi-img:/.test(word(spec.foto, 'foto'))) {
      if (!loadMine().imagenes.some((i) => `mi-img:${i.id}` === spec.foto)) fail(`No existe la foto propia «${spec.foto}». Mira primecut_biblioteca listar (fotos).`)
      shape.photo = word(spec.foto, 'foto')
    } else if (/^(muestra|cara):/.test(word(spec.foto, 'foto'))) {
      if (!samplePhotos().includes(word(spec.foto, 'foto'))) fail(`No existe la foto de ejemplo «${spec.foto}». Búscalas en el catálogo con «fotos».`)
      shape.photo = word(spec.foto, 'foto')
    } else {
      shape.photo = core.file(word(spec.foto, 'foto'))
      remember(session, shape.photo)
    }
  }
  if (spec.acercar !== undefined) shape.photoZoom = number(spec.acercar, 'acercar')
  if (spec.fotoX !== undefined) shape.photoX = number(spec.fotoX, 'fotoX')
  if (spec.fotoY !== undefined) shape.photoY = number(spec.fotoY, 'fotoY')
  return shape
}

function textOf(spec: Spec, title: Title): Title {
  const out: Title = { ...title }
  const set = <K extends keyof Title>(key: K, value: Title[K] | undefined) => {
    if (value === undefined) delete out[key]
    else out[key] = value
  }
  if (spec.texto !== undefined) out.text = word(spec.texto, 'texto')
  if (spec.subtitulo !== undefined) set('subtitle', spec.subtitulo ? true : undefined)
  if (spec.letra !== undefined) out.size = number(spec.letra, 'letra')
  if (spec.negrita !== undefined) out.bold = Boolean(spec.negrita)
  if (spec.cursiva !== undefined) set('italic', spec.cursiva ? true : undefined)
  if (spec.mayusculas !== undefined) set('uppercase', spec.mayusculas ? true : undefined)
  if (spec.peso !== undefined) set('weight', spec.peso ? Math.max(100, Math.min(900, Math.round(number(spec.peso, 'peso') / 100) * 100)) : undefined)
  if (spec.caso !== undefined) {
    const cases: Record<string, Title['textCase']> = { minusculas: 'lower', capitalizar: 'capitalize' }
    if (spec.caso && !cases[word(spec.caso, 'caso')]) fail('«caso» es minusculas o capitalizar (vacío = el original; mayúsculas va en «mayusculas»).')
    set('textCase', spec.caso ? cases[word(spec.caso, 'caso')] : undefined)
  }
  if (spec.subrayado !== undefined) set('underline', spec.subrayado ? true : undefined)
  if (spec.tachado !== undefined) set('strike', spec.tachado ? true : undefined)
  if (spec.espaciadoPalabras !== undefined) set('wordSpacing', spec.espaciadoPalabras ? number(spec.espaciadoPalabras, 'espaciadoPalabras') : undefined)
  if (spec.anchoBloque !== undefined) set('blockWidth', spec.anchoBloque ? Math.max(0.2, Math.min(0.98, number(spec.anchoBloque, 'anchoBloque'))) : undefined)
  if (spec.anguloDegradado !== undefined) set('gradientAngle', spec.anguloDegradado ? number(spec.anguloDegradado, 'anguloDegradado') : undefined)
  if (spec.fuente !== undefined) {
    const font = word(spec.fuente, 'fuente')
    if (!font.startsWith('sys:') && !parseWebFont(font) && !FONTS.some((f) => f.id === font)) fail(`No existe la fuente «${font}».`)
    out.font = font
  }
  if (spec.alineacion !== undefined) out.align = ALIGN[word(spec.alineacion, 'alineacion')] ?? fail('«alineacion» es izquierda, centro, derecha o justificar.')
  if (spec.anclaje !== undefined) {
    if (spec.anclaje && !ANCHORS_ES[word(spec.anclaje, 'anclaje')]) fail(`«anclaje» es ${Object.keys(ANCHORS_ES).join(', ')}.`)
    set('anchor', spec.anclaje && spec.anclaje !== 'centro' ? ANCHORS_ES[word(spec.anclaje, 'anclaje')] : undefined)
  }
  if (spec.espaciado !== undefined) out.spacing = number(spec.espaciado, 'espaciado')
  if (spec.entrelineado !== undefined) out.leading = number(spec.entrelineado, 'entrelineado')
  if (spec.contorno !== undefined) set('outline', spec.contorno ? color(spec.contorno, 'contorno') : undefined)
  if (spec.grosorContorno !== undefined) out.outlineWidth = number(spec.grosorContorno, 'grosorContorno')
  if (spec.degradado !== undefined) set('gradient', spec.degradado ? (spec.degradado as unknown[]).map((c) => color(c, 'degradado')) : undefined)
  if (spec.caja !== undefined) {
    out.box = Boolean(spec.caja)
    if (spec.caja && typeof spec.caja === 'string') {
      out.boxColor = color(spec.caja, 'caja')
      out.boxOpacity = 1
    }
  }
  return withMotion(spec, out)
}

/**
 * La entrada, la salida, el bucle y lo que duran de un texto, una forma o una pieza. La entrada y la salida
 * son el nombre de una animación del catálogo o `{ "efecto": "fade", "por": "palabra", "orden": "azar" }`.
 * En una forma o una pieza no hay letras: actúan enteras, sea cual sea «por».
 */
function withMotion(spec: Spec, title: Title): Title {
  const out: Title = { ...title }
  const block = Boolean(title.shape || title.graphic)
  for (const [name, key] of [['entrada', 'animIn'], ['salida', 'animOut']] as const) {
    if (spec[name] === undefined) continue
    let id = spec[name] || undefined
    if (id && typeof id === 'object') {
      const unit = block ? 'all' : (UNITS_ES[word((id as Spec).por ?? 'letra', `${name}.por`)] ?? fail(`«${name}.por»: ${Object.keys(UNITS_ES).join(', ')}.`))
      const order = ORDERS_ES[word((id as Spec).orden ?? 'adelante', `${name}.orden`)] ?? fail(`«${name}.orden»: ${Object.keys(ORDERS_ES).join(', ')}.`)
      id = motionId(word((id as Spec).efecto, `${name}.efecto`), unit as Unit, order as Order)
    }
    if (id !== undefined && typeof id !== 'string') return fail(`«${name}» es el nombre de una animación o un objeto { efecto, por, orden }.`)
    if (id && !motionOf(id)) fail(`No existe la animación «${spec[name] && typeof spec[name] === 'object' ? JSON.stringify(spec[name]) : id}». Búscalas en el catálogo con «animaciones».`)
    if (id) out[key] = id
    else delete out[key]
  }
  if (spec.bucle !== undefined) {
    if (spec.bucle && !LOOPS.some((l) => l.id === spec.bucle)) fail(`No existe el bucle «${spec.bucle}».`)
    if (spec.bucle) out.animLoop = word(spec.bucle, 'bucle')
    else delete out.animLoop
  }
  if (spec.enfasis !== undefined) {
    // El énfasis es uno de los bucles, pero se hace una sola vez, mientras el texto está quieto.
    if (spec.enfasis && !LOOPS.some((l) => l.id === spec.enfasis)) fail(`No existe el movimiento de énfasis «${spec.enfasis}» (son los mismos que los bucles).`)
    if (spec.enfasis) out.animEmphasis = word(spec.enfasis, 'enfasis')
    else {
      delete out.animEmphasis
      delete out.emphasisAt
      delete out.emphasisTime
    }
  }
  if (spec.enfasisEn !== undefined) out.emphasisAt = number(spec.enfasisEn, 'enfasisEn')
  if (spec.enfasisDura !== undefined) out.emphasisTime = number(spec.enfasisDura, 'enfasisDura')
  if (spec.tiempoAnim !== undefined) out.animTime = number(spec.tiempoAnim, 'tiempoAnim')
  if (spec.ajustes !== undefined) {
    // Los ajustes sencillos de cada tramo (los del editor de texto): fuerza, distancia, retraso, escalonado, curva y desenfoque.
    const names: Record<string, keyof TuneSet> = { entrada: 'in', salida: 'out', bucle: 'loop', enfasis: 'emphasis' }
    const set: TuneSet = {}
    for (const [name, raw] of Object.entries((spec.ajustes ?? {}) as Spec)) {
      const slot = names[name] ?? fail('«ajustes» tiene entrada, salida, bucle y enfasis.')
      const tune: Tune = {}
      for (const [key, value] of Object.entries((raw ?? {}) as Spec)) {
        if (key === 'curva') {
          if (!MOTION_CURVES.some((c) => c.id === value)) fail(`No existe la curva «${value}». Las hay en el catálogo con «curvasDeMovimiento».`)
          tune.curve = String(value)
        } else if (key === 'intensidad') tune.intensity = number(value, 'intensidad')
        else if (key === 'distancia') tune.distance = number(value, 'distancia')
        else if (key === 'retraso') tune.delay = number(value, 'retraso')
        else if (key === 'escalonado') tune.stagger = number(value, 'escalonado')
        else if (key === 'desenfoque') tune.blur = number(value, 'desenfoque')
        else if (key === 'repeticiones') tune.repeat = number(value, 'repeticiones')
        else fail(`«ajustes.${name}.${key}»: intensidad, distancia, retraso, escalonado, curva, desenfoque o repeticiones.`)
      }
      set[slot] = tune
    }
    const tidy = tidyTuneSet(set)
    if (tidy) out.animTune = tidy
    else delete out.animTune
  }
  return out
}

/** El material descrito sobre el que ya tuviera la capa; null o "" lo quita. */
/** Lo que puede decir un animador: nombre aquí → campo. */
const ANIMATOR_NUMBERS: Record<string, keyof Animator> = {
  inicio: 'start', fin: 'end', recorrido: 'offset', suavizado: 'smooth', semilla: 'seed', x: 'x', y: 'y', escala: 'scale', escalaX: 'scaleX', escalaY: 'scaleY', giro: 'rotate',
  opacidad: 'alpha', desenfoque: 'blur', inclinacion: 'skew', espaciado: 'spacing', barrido: 'wipe', asomar: 'rise', temblor: 'wiggle', reparto: 'share', opacidadAntes: 'alphaRate',
}
/** El resto de lo que dice un animador: palabras, colores y sí o no. */
const ANIMATOR_WORDS: Record<string, keyof Animator> = {
  por: 'unit', orden: 'order', forma: 'shape', curvaDelReparto: 'ease', curva: 'curve', cuando: 'when', color: 'color', contorno: 'outline', deGolpe: 'step', descifrar: 'scramble', nombre: 'name',
}
const ANIMATOR_FIELDS: Record<string, keyof Animator> = { ...ANIMATOR_NUMBERS, ...ANIMATOR_WORDS }
const UNITS_ES: Record<string, string> = { letra: 'char', palabra: 'word', linea: 'line', todo: 'all' }
const ORDERS_ES: Record<string, string> = { adelante: 'forward', atras: 'reverse', centro: 'center', bordes: 'edges', azar: 'random' }
const SHAPES_ES: Record<string, string> = { tramo: 'square', rampa: 'up', rampaAtras: 'down', pico: 'triangle', ola: 'smooth' }
const EASES_ES: Record<string, string> = { recta: 'linear', suave: 'smooth', arranca: 'in', frena: 'out' }
const CURVES_ES: Record<string, string> = { frena: 'ease', recta: 'linear', sePasa: 'back', muelle: 'elastic', bota: 'bounce' }
const WHEN_ES: Record<string, string> = { selector: '', entrada: 'in', salida: 'out', sinParar: 'cycle' }
const CYCLE_SHAPES_ES: Record<string, string> = { ida: 'sine', respira: 'swell', picos: 'half', enciende: 'square' }
const spanish = (map: Record<string, string>, value: unknown, what: string) => map[String(value)] ?? fail(`«${what}»: ${Object.keys(map).join(', ')}.`)

/** Cómo se dice una onda que se repite: nombre aquí → campo. */
const CYCLE_FIELDS: Record<string, keyof NonNullable<Animator['cycle']>> = { velocidad: 'speed', retraso: 'spread', forma: 'shape', potencia: 'power', encendido: 'duty', invertida: 'invert' }

function cycleOf(value: unknown): NonNullable<Animator['cycle']> {
  const given = (typeof value === 'object' && value ? value : fail('«repetir» es { "velocidad": 1, "retraso": 0.5, "forma": "ida" }.')) as Spec
  const out: Record<string, unknown> = { speed: 1 }
  for (const [name, v] of Object.entries(given)) {
    const field = CYCLE_FIELDS[name] ?? fail(`«repetir» no tiene «${name}». Son: ${Object.keys(CYCLE_FIELDS).join(', ')}.`)
    out[field!] = field === 'shape' ? spanish(CYCLE_SHAPES_ES, v, name) : field === 'invert' ? Boolean(v) : number(v, name)
  }
  return out as unknown as NonNullable<Animator['cycle']>
}

/** Qué animación de la lista se dice con números, y cuál de las tres es. */
const EXPRESSED: Record<string, 'animIn' | 'animOut' | 'animLoop'> = { deEntrada: 'animIn', deSalida: 'animOut', deBucle: 'animLoop' }

/** Un animador descrito con sus números y palabras. */
function described(given: Spec, base: Animator = { unit: 'char' }): Animator {
  const out: Record<string, unknown> = { ...base }
  for (const [name, v] of Object.entries(given)) {
    if (name === 'repetir') {
      out.cycle = cycleOf(v)
      continue
    }
    if (name === 'curvas') {
      out.curves = Object.fromEntries(
        Object.entries((v ?? {}) as Spec).map(([k, c]) => [ANIMATOR_NUMBERS[k] ?? fail(`«curvas»: «${k}» no es un número de animador.`), spanish(CURVES_ES, c, 'curvas')]),
      )
      continue
    }
    const field = ANIMATOR_FIELDS[name] ?? fail(`Un animador no tiene «${name}». Son: ${[...Object.keys(ANIMATOR_FIELDS), 'repetir', 'curvas'].join(', ')}.`)
    if (field === 'unit') out.unit = spanish(UNITS_ES, v, name)
    else if (field === 'order') out.order = spanish(ORDERS_ES, v, name)
    else if (field === 'shape') out.shape = spanish(SHAPES_ES, v, name)
    else if (field === 'ease') out.ease = spanish(EASES_ES, v, name)
    else if (field === 'curve') out.curve = spanish(CURVES_ES, v, name)
    else if (field === 'when') {
      const when = spanish(WHEN_ES, v, name)
      if (when === 'in' || when === 'out') out.when = when
      else if (when === 'cycle' && !out.cycle) out.cycle = { speed: 1, spread: 0.5 }
    } else if (field === 'color' || field === 'outline') out[field] = color(v, name)
    else if (field === 'step' || field === 'scramble') out[field] = Boolean(v)
    else if (field === 'name') out.name = word(v, name)
    else out[field!] = number(v, name)
  }
  return out as unknown as Animator
}

/**
 * «animadores»: nombres de ajustes hechos, `{ "ajuste": id, "modo": "salida" }` o su descripción, y
 * `{ "deEntrada": true }` (o deSalida, deBucle) para pasar a números lo que la capa ya tiene puesto. Devuelve
 * también las claves de su recorrido y qué animaciones de la lista se pasaron a números.
 */
function animatorsOf(value: unknown, item: Item): { animators: Animator[]; propKeys: Record<string, unknown>; expressed: ('animIn' | 'animOut' | 'animLoop')[] } {
  if (!Array.isArray(value)) fail('«animadores» es una lista.')
  const propKeys: Record<string, unknown> = {}
  const expressed: ('animIn' | 'animOut' | 'animLoop')[] = []
  // Se arma en orden: las claves del recorrido llevan el número que tendrá cada animador en la lista.
  const animators: Animator[] = []
  for (const given of value as unknown[]) {
    if (typeof given === 'string' || (typeof given === 'object' && given && 'ajuste' in given)) {
      const preset = typeof given === 'string' ? given : word((given as Spec).ajuste, 'ajuste')
      const when = typeof given === 'string' ? undefined : (given as Spec).modo
      if (when !== undefined && when !== 'entrada' && when !== 'salida') fail('«modo» es entrada o salida.')
      const made = fromPreset(preset, item.from, length(item), when === 'salida' ? 'out' : 'in') ?? fail(`No existe el animador «${preset}». Mira el catálogo «animacionesDeLetras».`)
      if (made!.offset) propKeys[`anim.${animators.length}.offset`] = made!.offset
      const extra = typeof given === 'string' ? {} : Object.fromEntries(Object.entries(given as Spec).filter(([name]) => name !== 'ajuste' && name !== 'modo'))
      animators.push(Object.keys(extra).length ? described(extra, made!.animator) : made!.animator)
      continue
    }
    const named = Object.keys((given ?? {}) as Spec).find((name) => EXPRESSED[name])
    if (named) {
      const kind = EXPRESSED[named]
      const wanted = item.title?.[kind]
      const made = kind === 'animLoop' ? expressLoop(wanted) : expressMotion(wanted, kind === 'animIn' ? 'in' : 'out')
      if (!made)
        fail(
          wanted
            ? `«${named}»: «${wanted}» usa una fórmula propia y no se puede decir con números. Cambia su unidad, orden y duración, o elige otra del catálogo.`
            : `«${named}»: la capa no tiene ${kind === 'animIn' ? 'entrada' : kind === 'animOut' ? 'salida' : 'bucle'} que pasar a números.`,
        )
      animators.push(...made!.animators.map((a) => ({ ...a, cycle: a.cycle && { ...a.cycle } })))
      expressed.push(kind)
      continue
    }
    animators.push(described(given as Spec))
  }
  return { animators, propKeys, expressed }
}

export function materialFrom(value: unknown, current: Material | undefined): Material | undefined {
  if (!value) return undefined
  const given = value as Spec
  const unknown = Object.keys(given).find((k) => !['tipo', 'acabado', 'diseno', 'color', 'color2', 'color3', ...Object.keys(MATERIAL_NUMBERS)].includes(k))
  if (unknown) fail(`El material no tiene «${unknown}».`)
  const kind = given.tipo === undefined ? (given.diseno ? (ORBS.some((x) => x.id === given.diseno) ? 'orb' : 'gradient') : (current?.kind ?? (given.acabado ? 'metal' : undefined))) : MATERIALS[word(given.tipo, 'tipo')]
  if (!kind) fail(`Di el tipo de material: ${Object.keys(MATERIALS).join(', ')}.`)
  const out: Material = current?.kind === kind ? { ...current, kind: kind! } : materialOf(kind!)
  if (given.acabado !== undefined) out.tint = (METALS.find(([id]) => id === given.acabado) ?? fail(`No existe el acabado «${given.acabado}».`))[2]
  if (given.diseno !== undefined) {
    // Cada diseño trae sus colores; los que se pidan mandan después.
    const made = [...GRADIENTS, ...ORBS].find((x) => x.id === given.diseno) ?? fail(`No existe el degradado ni el orbe «${given.diseno}». Mira el catálogo «materiales».`)
    Object.assign(out, { design: made!.id, tint: made!.colors[0], tint2: made!.colors[1], tint3: made!.colors[2] })
  }
  for (const [name, key] of [['color', 'tint'], ['color2', 'tint2'], ['color3', 'tint3']] as const)
    if (given[name] !== undefined) out[key] = color(given[name], `material.${name}`)
  for (const [name, key] of Object.entries(MATERIAL_NUMBERS)) if (given[name] !== undefined) (out as unknown as Spec)[key] = number(given[name], `material.${name}`)
  return out
}

/** Pone en la capa lo que diga la descripción; lo demás se queda como está. */
function dress(s: core.Session, item: Item, spec: Spec): void {
  const kind = kindOf(s, item)
  const unknown = Object.keys(spec).filter((k) => !KEYS[kind].includes(k))
  if (unknown.length) fail(`Una capa «${kind}» no tiene «${unknown[0]}». Puede llevar: ${KEYS[kind].filter((k) => !['editar', 'quitar'].includes(k)).join(', ')}.`)

  if (spec.transicion !== undefined) fail('Las transiciones van en los clips de la pista principal: usa «principal».')
  clipParts(item, spec)
  if (spec.nombre !== undefined) item.name = word(spec.nombre, 'nombre') || undefined
  if (spec.en !== undefined) item.at = Math.max(0, round(number(spec.en, 'en')))
  const until = spec.hasta !== undefined ? number(spec.hasta, 'hasta') - item.at : spec.segundos !== undefined ? number(spec.segundos, 'segundos') : undefined
  if (until !== undefined) {
    if (!(until > 0.001)) fail('La capa tiene que durar algo: «hasta» va después de «en».')
    item.to = round(item.from + until * (item.speed ?? 1))
  }
  if (spec.opacidad !== undefined) item.opacity = Math.max(0, Math.min(1, number(spec.opacidad, 'opacidad')))
  if (spec.volumen !== undefined) item.volume = Math.max(0, Math.min(2, number(spec.volumen, 'volumen')))
  if (spec.efectos !== undefined) item.effects = core.effectsFrom(spec.efectos as unknown[])
  if (spec.filtro !== undefined) {
    if (!spec.filtro) delete item.filter
    else item.filter = { id: (FILTERS.find((f) => plain(f.name) === plain(word(spec.filtro, 'filtro'))) ?? fail(`No existe el filtro «${spec.filtro}».`)).id, amount: 1 }
  }

  const ease = spec.curva === undefined ? undefined : (EASES[word(spec.curva, 'curva')] ?? fail(`No existe la curva «${spec.curva}».`))
  const drawn = Boolean(item.title)

  if (item.title) {
    let title: Title = { ...item.title }
    if (spec.x !== undefined) title.x = number(spec.x, 'x')
    if (spec.y !== undefined) title.y = number(spec.y, 'y')
    if (spec.color !== undefined) title.color = color(spec.color, 'color')
    if (typeof spec.material === 'string' && spec.material) {
      const preset = findMaterial(String(spec.material)) ?? fail(`No existe el material «${spec.material}». Mira el catálogo «materiales».`)
      title = dressed(title, preset!)
    } else if (spec.material !== undefined) {
      const material = materialFrom(spec.material, title.material)
      if (material) title.material = material
      else {
        delete title.material
        delete title.materialKeys
        delete title.materialColors
      }
    }
    if (kind === 'forma') {
      title.shape = shapeOf(spec, title.shape, s)
      if (spec.borde !== undefined) {
        if (spec.borde) title.outline = color(spec.borde, 'borde')
        else delete title.outline
      }
    } else if (kind === 'texto') title = textOf(spec, title)
    // Las formas y las piezas también entran, salen y se repiten, enteras.
    if (kind === 'forma' || kind === 'pieza') title = withMotion(spec, title)
    item.title = title
  } else if (spec.x !== undefined || spec.y !== undefined || spec.escala !== undefined || spec.giro !== undefined) {
    const look: Look = { ...item.look }
    if (spec.x !== undefined) look.x = round(number(spec.x, 'x') - 0.5)
    if (spec.y !== undefined) look.y = round(number(spec.y, 'y') - 0.5)
    if (spec.escala !== undefined) look.zoom = number(spec.escala, 'escala')
    if (spec.giro !== undefined) look.rotate = number(spec.giro, 'giro')
    item.look = look
  }

  const base = item.title ? { x: item.title.x, y: item.title.y } : { x: 0.5, y: 0.5 }
  if (spec.claves !== undefined) {
    const [wide, tall] = core.SIZES[s.format] ?? [1920, 1080]
    const keys = keysOf(spec.claves, item, base, wide / tall)
    if (keys) {
      item.keys = keys
      item.keyEase = ease ?? item.keyEase
    } else {
      delete item.keys
      delete item.keyEase
    }
  } else if (drawn && (spec.escala !== undefined || (spec.giro !== undefined && kind !== 'forma'))) {
    if (item.keys && (item.keys.length > 1 || item.keys[0].x || item.keys[0].y || item.keys[0].opacity !== 1))
      fail('Esa capa está animada: cambia «escala» o «giro» dentro de «claves» (míralas con primecut_ver y «capa»).')
    // Una capa dibujada no tiene tamaño aparte: un tamaño o giro fijos son una sola clave.
    item.keys = [{ at: item.from, x: 0, y: 0, zoom: number(spec.escala ?? 1, 'escala'), rotate: kind === 'forma' ? 0 : number(spec.giro ?? 0, 'giro'), opacity: 1 }]
  }
  if (ease && item.keys) item.keyEase = ease
  if (spec.orientar !== undefined) item.orient = spec.orientar ? true : undefined
  // Lo que la IA mueve lleva desenfoque de movimiento, salvo que diga lo contrario.
  if (spec.desenfoqueDeClaves !== undefined) item.motionBlur = spec.desenfoqueDeClaves ? true : undefined
  else if (spec.claves !== undefined || spec.trayecto !== undefined) item.motionBlur = true

  const start = item.at - item.from
  const pictureOnly = !drawn
  let fx = item.title ? item.title.fx : item.fx
  if (spec.propiedades !== undefined) fx = propsOf(record(spec.propiedades, 'propiedades'), fx, pictureOnly)
  let tracks: FxKeys | undefined
  if (spec.propiedadClaves !== undefined) {
    const added = tracksOf(record(spec.propiedadClaves, 'propiedadClaves'), TRACKS, start, ease, (v, name) => number(v, name))
    tracks = merged(item.title ? item.title.fxKeys : item.fxKeys, added) as FxKeys
    // Animar algo que no está puesto lo pone, para que haya qué mover.
    for (const param of Object.keys(added).filter((p) => added[p])) {
      const id = param.split('.')[0] as FxId
      if (pictureOnly && (id === 'glow' || id === 'shadow')) fail('Los videos, fotos y capas de ajuste no admiten resplandor ni sombra.')
      if (fx?.[id] === undefined) fx = { ...fx, [id]: START[id] }
    }
  }
  if (spec.materialClaves !== undefined && item.title) {
    if (!item.title.material && spec.material === undefined) fail('Para animar un material la capa tiene que llevar uno.')
    const numbers: Record<string, unknown> = {}
    const colored: Record<string, unknown> = {}
    for (const [name, list] of Object.entries(spec.materialClaves as Spec)) {
      if (['color', 'color2', 'color3'].includes(name)) colored[name] = list
      else if (name in MATERIAL_NUMBERS) numbers[name] = list
      else fail(`No se puede animar «${name}» del material. Son: color, color2, color3, ${Object.keys(MATERIAL_NUMBERS).join(', ')}.`)
    }
    const colorNames = { color: 'tint', color2: 'tint2', color3: 'tint3' }
    item.title = {
      ...item.title,
      materialKeys: merged(item.title.materialKeys, tracksOf(numbers, MATERIAL_NUMBERS as Record<string, string>, start, ease, (v, name) => number(v, name))) as Title['materialKeys'],
      materialColors: merged(item.title.materialColors, tracksOf(colored, colorNames, start, ease, color)) as Title['materialColors'],
    }
  }
  const tinted = spec.colorClaves === undefined ? undefined : tracksOf(record(spec.colorClaves, 'colorClaves'), COLORS, start, ease, color)
  const colors = tinted && (merged(item.title?.colorKeys, tinted) as ColorKeys)
  for (const param of Object.keys(tinted ?? {}).filter((p) => tinted![p])) {
    const id = param.split('.')[0] as FxId
    if (param.includes('.') && fx?.[id] === undefined) fx = { ...fx, [id]: START[id] }
  }
  if (item.title) {
    item.title = { ...item.title, ...(fx ? { fx } : {}), ...(spec.propiedadClaves !== undefined ? { fxKeys: tracks } : {}), ...(spec.colorClaves !== undefined ? { colorKeys: colors } : {}) }
    if (!fx) delete item.title.fx
  } else if (spec.propiedades !== undefined || tracks) {
    item.fx = fx
    if (spec.propiedadClaves !== undefined) item.fxKeys = tracks
  }
  if (spec.animadores !== undefined && item.title) {
    const { animators, propKeys, expressed } = animatorsOf(spec.animadores, item)
    const kept = Object.fromEntries(Object.entries(item.title.propKeys ?? {}).filter(([name]) => !name.startsWith('anim.')))
    const all = { ...kept, ...propKeys }
    const title: Title = { ...item.title, animators: animators.length ? animators : undefined, propKeys: Object.keys(all).length ? (all as Title['propKeys']) : undefined }
    // Lo que se pasó a números ya no está en la lista de animaciones.
    for (const kind of expressed) delete title[kind]
    item.title = title
  }
  if (spec.trayecto !== undefined) {
    const made = projectLibrary().moves.find((m) => m.id === spec.trayecto)
    const found = PATH_PRESETS.find((p) => p.id === spec.trayecto) ?? (made ? { keys: () => made.keys } : fail(`No existe el recorrido «${spec.trayecto}». Mira el catálogo «recorridos».`))
    item.keys = found!.keys(length(item)).map((k) => ({ ...k, at: item.from + k.at }))
    delete item.keyEase
  }
  if (kind === 'ajuste') cameraOf(s, item, spec)
  ownProps(item, spec, start, ease)
  if (spec.figuraClaves !== undefined && item.title?.shape) item.title = { ...item.title, pathKeys: spec.figuraClaves ? pathKeysOf(spec.figuraClaves, start) : undefined }
}

const plain = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

/** El estilo de texto de un proyecto como una capa de texto. */
function withProjectText(spec: Spec): Spec {
  const found = projectLibrary().texts.find((t) => t.id === spec.estiloDeProyecto) ?? mineText(String(spec.estiloDeProyecto)) ?? fail(`No existe el texto «${spec.estiloDeProyecto}». Mira el catálogo «biblioteca».`)
  // Con su modo de fusión, si el texto lo llevaba en su proyecto.
  return { tipo: 'texto', texto: found!.title.text, ...(found!.blend ? { fusion: found!.blend } : {}), ...spec }
}

/** Las capas de un elemento de la biblioteca, desde «en», por encima de lo que coincida. */
function putElement(s: core.Session, spec: Spec): number {
  unknownIn(spec, ['elemento', 'en'], 'elemento')
  const element = projectLibrary().elements.find((e) => e.id === spec.elemento) ?? fail(`No existe el elemento «${spec.elemento}». Mira el catálogo «biblioteca».`)
  const at = spec.en === undefined ? 0 : Math.max(0, number(spec.en, 'en'))
  const links = new Map<number, number>()
  const link = (old: number) => links.get(old) ?? (links.set(old, Math.max(0, ...s.items.map((x) => x.link ?? 0)) + links.size + 1), links.get(old)!)
  for (const source of [...element!.items].sort((a, b) => a.lane - b.lane)) {
    const copy: Item = { ...structuredClone(source), id: nextId(), at: round(at + source.at), lane: 1 }
    if (source.link !== undefined) copy.link = link(source.link)
    if (source.matte) copy.matte = { ...source.matte, link: link(source.matte.link) }
    stack(s, copy, undefined)
    s.items.push(copy)
  }
  return element!.items.length
}

/** Un estilo de dos textos: dos capas, quietas o animadas, con los textos que se pidan. */
function putPack(s: core.Session, spec: Spec): number {
  unknownIn(spec, ['estiloDeDosTextos', 'texto', 'segundoTexto', 'animado', 'en', 'hasta'], 'estilo de dos textos')
  const own = minePack(String(spec.estiloDeDosTextos))
  const pack = own ? undefined : (PACKS.find((p) => p.id === spec.estiloDeDosTextos) ?? fail(`No existe el estilo de dos textos «${spec.estiloDeDosTextos}». Mira el catálogo «biblioteca».`))
  const at = spec.en === undefined ? 0 : Math.max(0, number(spec.en, 'en'))
  const end = spec.hasta === undefined ? at + 3.2 : number(spec.hasta, 'hasta')
  if (end <= at) fail('«hasta» tiene que ser después de «en».')
  const words = [spec.texto, spec.segundoTexto]
  ;(own ? myPackItems(own).items : packItems(pack!, Boolean(spec.animado)).items).forEach((source, i) => {
    // Un estilo propio conserva cuándo entra cada texto y cuánto dura; los de la aplicación ocupan todo el tramo.
    const copy: Item = own ? { ...structuredClone(source), id: nextId(), at: round(at + source.at), lane: 1 } : { ...structuredClone(source), id: nextId(), at: round(at), lane: 1, to: round(end - at) }
    if (words[i] !== undefined) copy.title = { ...copy.title!, text: word(words[i], i ? 'segundoTexto' : 'texto') }
    stack(s, copy, undefined)
    s.items.push(copy)
  })
  return 2
}

/** Una capa nueva, vacía de ajustes, del tipo pedido. */
function born(s: core.Session, spec: Spec, projectText?: unknown): Item {
  const kind = spec.tipo as Kind
  if (!KEYS[kind]) fail(`Di el «tipo» de la capa: ${Object.keys(KEYS).join(', ')}.`)
  const blank = (title: Title): Item => ({ ...newClip(TITLE, 3600), from: 0, to: 3, muted: true, title, at: 0, lane: 1 })
  const bare = (text: string): Title => ({ text, x: 0.5, y: 0.5, size: 0.06, color: '#ffffff', box: false, bold: false, align: 'center', flat: true })
  if (kind === 'forma') return blank({ ...bare(''), shape: { kind: 'rect', width: 0.3, height: 0.2, corner: 0 } })
  if (kind === 'texto') {
    if (!spec.texto) fail('A una capa de texto le falta «texto».')
    const theirs = projectLibrary().texts.find((t) => t.id === projectText)
    if (theirs) return blank({ ...structuredClone(theirs.title), text: word(spec.texto, 'texto') })
    if (!spec.estilo) return blank(bare(word(spec.texto, 'texto')))
    if (!STYLES.some((x) => x.id === spec.estilo)) fail(`No existe el estilo «${spec.estilo}».`)
    return blank(styled(word(spec.estilo, 'estilo'), word(spec.texto, 'texto')))
  }
  if (kind === 'pieza') {
    core.pieceInfo(word(spec.pieza, 'pieza'))
    return blank(lively(graphicTitle(word(spec.pieza, 'pieza'), 'own')))
  }
  if (kind === 'ajuste') return { ...newClip(ADJUSTMENT, 3600), from: 0, to: 3, at: 0, lane: 1 }
  const path = core.file(word(spec.archivo, 'archivo'))
  const from = spec.desde === undefined ? 0 : Math.max(0, number(spec.desde, 'desde'))
  const own = kind === 'foto' ? undefined : core.audioSeconds(path)
  const most = own ? Math.max(0.05, own - from) : 3
  remember(s, path)
  return { ...newClip(path, 3600), from, to: round(from + most), at: 0, lane: kind === 'sonido' ? -1 : 1, muted: false, volume: 1, ...(kind === 'sonido' ? { duck: false } : {}) }
}

const overlaps = (a: Item, from: number, to: number) => a.at < to - 0.001 && a.at + length(a) > from + 0.001

/** Encima de todo lo que coincida con ella en el tiempo (o debajo, si es de sonido). */
function stack(s: core.Session, item: Item, wanted: number | undefined): void {
  const audio = item.lane < 0
  const from = item.at
  const to = item.at + length(item)
  const busy = s.items.filter((i) => i !== item && (i.lane < 0) === audio && overlaps(i, from, to))
  if (wanted !== undefined) {
    if (audio ? wanted >= 0 || wanted < -VIDEO_LANES.length : !VIDEO_LANES.includes(wanted)) fail(`La pista ${wanted} no vale para esta capa.`)
    if (busy.some((i) => i.lane === wanted)) fail(`La pista ${wanted} ya está ocupada entre ${round(from)} y ${round(to)} s.`)
    item.lane = wanted
    return
  }
  const lane = Math.max(0, ...busy.map((i) => Math.abs(i.lane))) + 1
  if (lane > VIDEO_LANES.length)
    fail(`No caben más de ${VIDEO_LANES.length} capas a la vez (entre ${round(from)} y ${round(to)} s). Haz que cada escena termine justo donde empieza la siguiente.`)
  item.lane = audio ? -lane : lane
}

function find(s: core.Session, ref: unknown): Item {
  if (typeof ref === 'number') return core.ordered(s)[ref - 1] ?? fail(`No hay capa ${ref}: el proyecto tiene ${s.items.length}.`)
  const found = s.items.filter((i) => i.name === ref)
  if (found.length > 1) fail(`Hay ${found.length} capas llamadas «${ref}»: usa su número.`)
  return found[0] ?? fail(`No hay ninguna capa llamada «${ref}».`)
}

/**
 * Lo de dentro de un compuesto como si fuera un proyecto: se mira o se cambia igual y `close` lo
 * devuelve a su sitio. `ref`: número o nombre de la capa, o «principal:N».
 */
export function insideOf(s: core.Session, ref: unknown): { session: core.Session; close: () => void } {
  const text = String(ref).trim()
  const main = /^principal:\s*(\d+)$/.exec(text)
  const compound = main ? s.clips[Number(main[1]) - 1] : find(s, /^\d+$/.test(text) ? Number(text) : text)
  if (!compound?.inner) fail(`«${text}» no es un clip compuesto. En primecut_ver salen marcados con «compuesto».`)
  // Hecho solo de capas necesita un fondo debajo; no se guarda dentro.
  const blank = tail(1)
  const inside = opened(compound!, blank)
  const session: core.Session = { ...s, clips: inside.clips.map((c) => ({ ...c })), items: inside.items.map((i) => ({ ...i })), markers: [], tracks: {} }
  return {
    session,
    close: () => {
      const next = closed(compound!, session.clips, session.items)
      if (next === compound) return
      const placed = putCompound(s.clips, s.items, next)
      s.clips = placed.clips
      s.items = placed.items
      // Las fotos o sonidos que se pusieran dentro entran en la biblioteca del proyecto.
      s.media = [...new Set([...s.media, ...session.media])]
    },
  }
}

/**
 * Crea, cambia y quita capas de una vez. Las nuevas se apilan en el orden en que se dan: primero lo
 * de debajo. Si algo falla no se cambia nada.
 */
export function applyLayers(s: core.Session, specs: Spec[], how: { replace?: boolean } = {}): { creadas: number; cambiadas: number; quitadas: number } {
  if (!Array.isArray(specs) || !specs.length) fail('Pasa en «capas» una lista con al menos una capa.')
  // Los materiales y estilos propios valen como los de la aplicación.
  loadMine()
  if (how.replace) s.items = []
  // Los números se miran antes de tocar nada: al cambiar el orden dejarían de valer.
  const targets = specs.map((spec) => (spec.editar === undefined ? undefined : find(s, spec.editar)))
  const mains = specs.map((spec) => {
    if (spec.principal === undefined) return undefined
    return s.clips[number(spec.principal, 'principal') - 1] ?? fail(`No hay clip ${spec.principal} en la pista principal: hay ${s.clips.length}.`)
  })
  const count = { creadas: 0, cambiadas: 0, quitadas: 0 }
  const joins: [item: Item, spec: Spec, n: number][] = []
  specs.forEach((spec, i) => {
    try {
      const main = mains[i]
      if (main) {
        editMain(s, main, spec)
        if (spec.quitar) count.quitadas++
        else count.cambiadas++
        return
      }
      if (spec.elemento !== undefined) {
        count.creadas += putElement(s, spec)
        return
      }
      if (spec.estiloDeDosTextos !== undefined) {
        count.creadas += putPack(s, spec)
        return
      }
      if (spec.estiloDeProyecto !== undefined && spec.editar === undefined) spec = withProjectText(spec)
      const existing = targets[i]
      if (existing && spec.quitar) {
        s.items = s.items.filter((x) => x !== existing && !(existing.link !== undefined && x.sfxOf === existing.link))
        count.quitadas++
        return
      }
      const { estiloDeProyecto, ...asked } = spec
      spec = asked
      const item = existing ?? born(s, spec, estiloDeProyecto)
      const { tipo, editar: _, quitar: __, pista, pieza, archivo, estilo, desde, sigue, mascaraDeCapa, detras, ...rest } = spec
      if (sigue !== undefined || mascaraDeCapa !== undefined || detras !== undefined) {
        const allowed = KEYS[kindOf(s, item)]
        if (detras !== undefined && !allowed.includes('detras')) fail('Esa capa no puede ir detrás de una persona.')
        if (sigue !== undefined && !allowed.includes('sigue')) fail('Esa capa no puede seguir a otra.')
        if (mascaraDeCapa !== undefined && !allowed.includes('mascaraDeCapa')) fail('Solo formas, textos y piezas se recortan con otra capa.')
        joins.push([item, spec, i])
      }
      if (existing && tipo !== undefined && tipo !== kindOf(s, existing)) fail(`Esa capa es «${kindOf(s, existing)}»; no se puede convertir en «${tipo}».`)
      if (existing && desde !== undefined) {
        const span = item.to - item.from
        item.from = Math.max(0, number(desde, 'desde'))
        item.to = round(item.from + span)
      }
      if (kindOf(s, item) === 'pieza') {
        const { texto, segundoTexto, colores, tamano, velocidad, valor, fotos, logo, colorLogo, app, diseno, icono, ladoDelIcono, movimientoDelIcono, cada, fuente, ...other } = rest
        // La letra de todos los textos de la pieza (como en un texto: del catálogo, `web:` de Google Fonts o `sys:`). Vacío = la de la pieza.
        if (fuente !== undefined) {
          const font = word(fuente, 'fuente')
          if (font && !font.startsWith('sys:') && !parseWebFont(font) && !FONTS.some((f) => f.id === font)) fail(`No existe la fuente «${font}».`)
          item.title = { ...item.title!, graphic: { ...item.title!.graphic!, font: font || undefined } }
        }
        if (icono !== undefined || ladoDelIcono !== undefined || movimientoDelIcono !== undefined || cada !== undefined)
          item.title = { ...item.title!, graphic: { ...item.title!.graphic!, ...iconParts(item.title!.graphic!.kind, { icono, ladoDelIcono, movimientoDelIcono, cada }) } }
        if (diseno !== undefined) {
          const offered = kitKind(item.title!.graphic!.kind)?.styles
          if (offered && !offered.some(([id]) => id === diseno)) fail(`Esa pieza no tiene el diseño «${diseno}». Son: ${offered.map(([id]) => id).join(', ')}.`)
          item.title = { ...item.title!, graphic: { ...item.title!.graphic!, style: optWord(diseno || undefined, 'diseno') } }
        }
        const change = { text: texto, second: segundoTexto, colors: colores, size: tamano, speed: velocidad, value: valor, images: fotos, logo, logoColor: colorLogo, app }
        core.applyChange(s, item, Object.fromEntries(Object.entries(change).filter(([, v]) => v !== undefined)))
        dress(s, item, other)
      } else dress(s, item, rest)
      if (!existing) {
        stack(s, item, optNumber(pista, 'pista'))
        s.items.push(item)
        count.creadas++
      } else {
        if (pista !== undefined || spec.en !== undefined || spec.hasta !== undefined || spec.segundos !== undefined) {
          const others = s.items.filter((x) => x !== item && x.lane === (pista ?? item.lane) && overlaps(x, item.at, item.at + length(item)))
          if (pista !== undefined || others.length) stack(s, item, optNumber(pista, 'pista'))
        }
        count.cambiadas++
      }
    } catch (e) {
      if (e instanceof core.UsageError) fail(`Capa ${i + 1} de la lista${spec.nombre ? ` («${spec.nombre}»)` : ''}: ${e.message}`)
      throw e
    }
  })
  for (const [item, spec, i] of joins) {
    try {
      linkUp(s, item, spec)
    } catch (e) {
      if (e instanceof core.UsageError) fail(`Capa ${i + 1} de la lista: ${e.message}`)
      throw e
    }
  }
  const end = Math.max(0, ...s.items.filter((x) => x.lane > 0).map((x) => x.at + length(x)))
  core.fitTo(s, end)
  return count
}

const FRAMES: Record<string, { width: number; height: number }> = Object.fromEntries(Object.entries(core.SIZES).map(([id, [width, height]]) => [id, { width, height }]))

/** Pone o quita a quién sigue una capa y cuál le sirve de recorte. */
function linkUp(s: core.Session, item: Item, spec: Spec): void {
  const linkOf = (ref: unknown): Item => {
    const other = find(s, ref)
    if (other === item) fail('Una capa no puede enlazarse consigo misma.')
    other.link ??= freshLink(s.items)
    return other
  }
  if (spec.sigue && spec.desenfoqueDeClaves === undefined) item.motionBlur = true
  if (spec.sigue !== undefined) {
    if (!spec.sigue) delete item.follow
    else {
      const other = linkOf(spec.sigue)
      if (wouldLoop(item, other, byLink(s.items))) fail('Eso cerraría un círculo: esas capas ya se siguen entre sí.')
      // Cómo está la otra al empezar esta: desde ahí se miden sus movimientos.
      const time = Math.max(other.at, Math.min(other.at + length(other), item.at))
      const at = placementAt(other, other.at, time, byLink(s.items), FRAMES[s.format] ?? FRAMES['16:9'])
      item.follow = { link: other.link!, x: round(at.x), y: round(at.y), zoom: round(at.zoom), rotate: round(at.rotate) }
    }
  }
  if (spec.detras !== undefined) {
    // Detrás de la persona recortada: de toda la que haya debajo (true) o de una capa concreta.
    if (!spec.detras) delete item.behind
    else if (spec.detras === true) item.behind = {}
    else {
      const other = linkOf(spec.detras)
      if (!other.cutout) fail('Esa capa no tiene el fondo quitado: primero primecut_quitar_fondo sobre ella.')
      item.behind = { link: other.link! }
    }
  }
  if (spec.mascaraDeCapa !== undefined) {
    if (!spec.mascaraDeCapa) delete item.matte
    else {
      const given: Spec = typeof spec.mascaraDeCapa === 'object' && spec.mascaraDeCapa !== null ? (spec.mascaraDeCapa as Spec) : { capa: spec.mascaraDeCapa }
      unknownIn(given, ['capa', 'invertir'], 'mascaraDeCapa')
      const other = linkOf(given.capa)
      if (!other.title) fail('El recorte tiene que ser una forma, un texto o una pieza.')
      item.matte = { link: other.link!, ...(given.invertir ? { invert: true } : {}) }
    }
  }
}

/** El icono de una pieza (cuál, a qué lado y cómo se mueve) y cada cuánto cambia. */
function iconParts(kind: string, given: Spec): Partial<Graphic> {
  const kit = kitKind(kind)
  const out: Partial<Graphic> = {}
  if (given.icono !== undefined) {
    if (!kit?.icon && kind !== 'icon') fail(`La pieza «${kind}» no deja elegir icono.`)
    const icon = word(given.icono || 'none', 'icono')
    if (icon !== 'none' && icon !== 'punto' && !ICON_NAMES.includes(icon)) fail(`No existe el icono «${icon}». Son los de Lucide, en inglés: send, phone, arrow-right, heart… («none» lo quita).`)
    out.icon = icon
  }
  if (given.ladoDelIcono !== undefined) {
    if (!buttonSign(kind)) fail(`La pieza «${kind}» no tiene icono junto al texto.`)
    if (given.ladoDelIcono !== 'izquierda' && given.ladoDelIcono !== 'derecha') fail('«ladoDelIcono» es izquierda o derecha.')
    out.iconSide = given.ladoDelIcono === 'izquierda' ? 'izquierda' : 'derecha'
  }
  if (given.movimientoDelIcono !== undefined) {
    if (kit?.group !== 'Botones') fail('«movimientoDelIcono» es de las piezas «Botones».')
    if (!BUTTON_MOVES.some(([id]) => id === given.movimientoDelIcono)) fail(`«movimientoDelIcono»: ${BUTTON_MOVES.map(([id]) => id).join(', ')}.`)
    out.move = word(given.movimientoDelIcono, 'movimientoDelIcono')
  }
  if (given.cada !== undefined) out.interval = within(given.cada, 'cada', 0.2, 8)
  return out
}

/** Cambia o quita un clip de la pista principal. */
function editMain(s: core.Session, clip: core.Session['clips'][number], spec: Spec): void {
  if (spec.quitar) {
    if (s.clips.length === 1) fail('La pista principal no puede quedarse vacía.')
    s.clips = s.clips.filter((c) => c !== clip)
    return
  }
  const { principal: _, desde, segundos, transicion, ...rest } = spec
  const allowed = ['nombre', 'volumen', 'efectos', 'filtro', 'propiedades', 'propiedadClaves', 'claves', 'curva', 'x', 'y', 'escala', 'giro', 'opacidad', 'velocidad', 'curvaDeVelocidad', 'fundidoEntrada', 'fundidoSalida', ...PICTURE]
  unknownIn(rest, allowed, 'principal')
  if (desde !== undefined) {
    const span = clip.to - clip.from
    clip.from = Math.max(0, number(desde, 'desde'))
    clip.to = round(clip.from + span)
  }
  // Como una capa más, pero siempre empieza donde le toca: «en» no se usa.
  const at = s.clips.slice(0, s.clips.indexOf(clip)).reduce((sum, c) => sum + length(c), 0)
  const item = { ...clip, at: round(at), lane: 1 } as Item
  dress(s, item, rest)
  const { at: __, lane: ___, ...changed } = item
  Object.assign(clip, changed)
  for (const key of Object.keys(clip) as (keyof typeof clip)[]) if (!(key in changed)) delete clip[key]
  if (segundos !== undefined) {
    clip.to = round(clip.from + number(segundos, 'segundos') * (clip.speed ?? 1))
    if (clip.canvas !== undefined) clip.canvas = clip.to
  }
  if (transicion !== undefined) {
    if (s.clips.indexOf(clip) === 0 && transicion) fail('El primer clip no tiene de dónde venir: la transición va en el segundo o los siguientes.')
    transitionOf(clip, transicion)
  }
}

/** Una capa contada con las mismas palabras con las que se crea. */
export function specOf(s: core.Session, number_: number): Spec {
  const item = find(s, number_)
  const kind = kindOf(s, item)
  const title = item.title
  const start = item.at - item.from
  const back = <T>(from: Record<string, string>, value: T) => Object.entries(from).find(([, v]) => v === value)?.[0]
  const base = title ? { x: title.x, y: title.y } : { x: 0.5, y: 0.5 }
  const out: Spec = { capa: number_, tipo: kind, nombre: item.name, en: item.at, hasta: round(item.at + length(item)), pista: item.lane, opacidad: item.opacity }
  if (title) Object.assign(out, { x: title.x, y: title.y, color: title.color })
  if (title?.material) {
    const m = title.material
    out.material = {
      tipo: back(MATERIALS, m.kind),
      color: m.tint,
      color2: m.tint2,
      color3: m.tint3,
      ...Object.fromEntries(Object.entries(MATERIAL_NUMBERS).map(([name, key]) => [name, m[key]]).filter(([, v]) => v !== undefined)),
    }
  }
  if (title?.shape) {
    const f = title.shape
    Object.assign(out, {
      forma: f.kind, ancho: f.width, alto: f.height, color2: f.color2, color3: f.color3, relleno: f.paint && back(PAINTS, f.paint), angulo: f.angle,
      esquinas: f.corner, borde: title.outline, grosor: f.stroke, vacia: f.fill === false || undefined, puntos: f.points, suave: f.smooth, cerrada: f.closed,
      giro: f.turn, foto: f.photo, acercar: f.photoZoom, fotoX: f.photoX, fotoY: f.photoY, movimiento: f.anim, sombraSuave: f.shadow,
    })
  } else if (title && !title.graphic) {
    Object.assign(out, {
      texto: title.text, letra: title.size, negrita: title.bold, cursiva: title.italic, mayusculas: title.uppercase, fuente: title.font,
      alineacion: back(ALIGN, title.align), espaciado: title.spacing, contorno: title.outline, degradado: title.gradient,
      entrada: title.animIn, salida: title.animOut, bucle: title.animLoop, tiempoAnim: title.animTime, ajustes: title.animTune,
      enfasis: title.animEmphasis, enfasisEn: title.emphasisAt, enfasisDura: title.emphasisTime, anclaje: title.anchor && back(ANCHORS_ES, title.anchor),
      peso: title.weight, caso: title.textCase === 'lower' ? 'minusculas' : title.textCase === 'capitalize' ? 'capitalizar' : undefined, subrayado: title.underline, tachado: title.strike,
      espaciadoPalabras: title.wordSpacing, anchoBloque: title.blockWidth, anguloDegradado: title.gradientAngle,
    })
  } else if (title?.graphic) {
    Object.assign(out, { pieza: title.graphic.kind, texto: title.text, segundoTexto: title.graphic.second, colores: title.graphic.colors, tamano: title.graphic.size, fuente: title.graphic.font })
  } else if (item.mediaId !== ADJUSTMENT) {
    Object.assign(out, { archivo: item.mediaId, desde: item.from, volumen: item.volume })
    if (item.look) Object.assign(out, { x: round(0.5 + (item.look.x ?? 0)), y: round(0.5 + (item.look.y ?? 0)), escala: item.look.zoom })
  }
  const fx = title ? title.fx : item.fx
  if (fx)
    out.propiedades = Object.fromEntries(
      Object.entries(fx).map(([id, v]) => [
        back(FX_NAMES, id),
        typeof v === 'object' ? { color: v.color, alcance: v.size, ...('strength' in v ? { intensidad: v.strength } : { x: v.x, y: v.y }) } : v,
      ]),
    )
  /** Las claves de una pista (de números o de colores) con los segundos contados desde el inicio de la capa. */
  type Tracked = Partial<Record<string, { keys: readonly (readonly [number, unknown, ...unknown[]])[] }>>
  const tracks = (value: Tracked | undefined, names: Record<string, string>) =>
    value && Object.fromEntries(Object.entries(value).flatMap(([param, t]) => (t ? [[back(names, param), t.keys.map(([at, v]) => [round(start + at), v])]] : [])))
  out.propiedadClaves = tracks(title ? title.fxKeys : item.fxKeys, TRACKS)
  out.colorClaves = tracks(title?.colorKeys, COLORS)
  const own = propsFor(item).flatMap((p) => {
    const track = trackOf(item, p)
    if (!track) return []
    const keys = track.keys.map(([at, v, curve]) => [round(start + at), v, ...(curve ? [curve] : [])])
    // Una curva que no es la de siempre va con sus claves, para que al volver a pasarlas den lo mismo.
    return [[p.key, track.ease && track.ease !== 'smooth' ? { curva: back(EASES, track.ease), claves: keys } : keys]]
  })
  if (own.length) out.animar = Object.fromEntries(own)
  // Lo puesto fijo que no tiene otro nombre en esta ficha.
  const fixed = [
    ...['scaleX', 'scaleY', 'anchorX', 'anchorY'].map((id) => [id, (item.look as Record<string, number> | undefined)?.[id]]),
    // En una cámara: lo fijo de su lente, enfoque, posición y objetivo.
    ...(item.cam ? propsFor(item).flatMap((p) => (trackOf(item, p) ? [] : [[p.id, (item.look as Record<string, number> | undefined)?.[p.id]]])) : []),
    ...Object.entries(title?.shape ?? {}).filter(([id]) => /^(trim|repeat)/.test(id)).map(([id, v]) => [`shape.${id}`, v]),
    ['skew', title?.skew],
  ].flatMap(([id, v]) => (typeof v === 'number' ? [[[...PROPS, ...CAMERA_PROPS].find((p) => p.id === id)!.key, v]] : []))
  if (fixed.length) out.valores = Object.fromEntries(fixed)
  if (item.keys) {
    out.claves = item.keys.map((k) => ({ en: round(start + k.at), x: round(base.x + k.x), y: round(base.y + k.y), escala: k.zoom, giro: k.rotate, opacidad: k.opacity, ...(k.curve ? { bezier: k.curve } : {}), ...(k.path ? { recorrido: k.path } : {}) }))
    out.curva = back(EASES, item.keyEase ?? 'smooth')
  }
  if (title && (title.shape || title.graphic)) Object.assign(out, { entrada: title.animIn, salida: title.animOut, bucle: title.animLoop, tiempoAnim: title.animTime })
  if (title?.animators)
    out.animadores = title.animators.map((a) => {
      const words: Record<string, Record<string, string>> = { unit: UNITS_ES, order: ORDERS_ES, shape: SHAPES_ES, ease: EASES_ES, curve: CURVES_ES }
      const said: Record<string, unknown> = Object.fromEntries(
        Object.entries(ANIMATOR_FIELDS).flatMap(([name, field]) => {
          const v = a[field]
          if (v === undefined || field === 'when') return []
          return [[name, words[field] ? back(words[field], v as string) : v]]
        }),
      )
      said.cuando = a.when === 'in' ? 'entrada' : a.when === 'out' ? 'salida' : a.cycle ? 'sinParar' : 'selector'
      if (a.cycle) said.repetir = Object.fromEntries(Object.entries(CYCLE_FIELDS).flatMap(([name, field]) => (a.cycle![field] === undefined ? [] : [[name, field === 'shape' ? back(CYCLE_SHAPES_ES, a.cycle![field]) : a.cycle![field]]])))
      if (a.curves) said.curvas = Object.fromEntries(Object.entries(a.curves).map(([field, c]) => [back(ANIMATOR_NUMBERS, field) ?? field, back(CURVES_ES, c)]))
      return said
    })
  if (title?.shape?.handles) out.tiradores = title.shape.handles
  if (title?.pathKeys) out.figuraClaves = title.pathKeys.map(([at, points, handles, curve]) => [round(start + at), points, handles, ...(curve ? [curve] : [])])
  if (title && item.mask) out.mascara = maskWords(item.mask)
  if (item.orient) out.orientar = true
  if (item.cam) {
    out.camara = true
    out.tipoDeCamara = kindName(item)
    if (nodesOf(item) === 2) out.nodos = 2
    if (item.hidden) out.activa = false
  }
  if (item.motionBlur) out.desenfoqueDeClaves = true
  if (item.effects?.length) out.efectos = item.effects.map(core.effectWords)
  const named = (link: number | undefined) => {
    const other = link === undefined ? undefined : byLink(s.items).get(link)
    return other && (other.name ?? core.ordered(s).indexOf(other) + 1)
  }
  if (item.follow) out.sigue = named(item.follow.link)
  if (item.behind) out.detras = item.behind.link === undefined ? true : named(item.behind.link)
  if (item.cutout) out.sinFondo = core.cutoutWords(s, item)
  if (item.matte) out.mascaraDeCapa = { capa: named(item.matte.link), ...(item.matte.invert ? { invertir: true } : {}) }
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v !== undefined))
}
