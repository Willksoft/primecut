/**
 * Las capas con todas sus propiedades, descritas en palabras sencillas: formas, textos, fotos,
 * videos, sonidos, piezas y capas de ajuste, con fotogramas clave, propiedades y colores que cambian.
 * La misma descripción sirve para crear una capa y para cambiar solo lo que se diga de otra.
 *
 * Los segundos («en») son siempre los del video; «x» e «y» son el centro de la capa, de 0 a 1.
 */
import { readdirSync } from 'node:fs'
import { basename, extname, join } from 'node:path'
import { ANIMATED_ENTRIES } from '../ui/src/model/animfx.ts'
import { LOOPS, motionOf } from '../ui/src/model/anim.ts'
import { VIDEO_LANES, type Item } from '../ui/src/model/connected.ts'
import type { ColorKeys, ColorParam, FxKeys, FxParam } from '../ui/src/model/fxanim.ts'
import { ADJUSTMENT, defaultAmount, EFFECTS, FILTERS } from '../ui/src/model/fx.ts'
import { graphicTitle, lively } from '../ui/src/model/graphics.ts'
import type { Keyframe, KeyEase } from '../ui/src/model/keyframes.ts'
import type { FxId, LayerFx } from '../ui/src/model/layerfx.ts'
import { MOVES, SHAPE_ENTRIES, type Shape } from '../ui/src/model/shapes.ts'
import { length, newClip, type Look } from '../ui/src/model/timeline.ts'
import { FONTS, STYLES, styled, TITLE, type Title } from '../ui/src/model/title.ts'
import * as core from './core.ts'

export type Spec = Record<string, any>

const fail = (message: string): never => {
  throw new core.UsageError(message)
}
const round = (v: number) => Math.round(v * 10000) / 10000

const number = (value: unknown, name: string): number => (typeof value === 'number' && Number.isFinite(value) ? value : fail(`«${name}» tiene que ser un número.`))
const word = (value: unknown, name: string): string => (typeof value === 'string' ? value : fail(`«${name}» tiene que ser un texto.`))
const color = (value: unknown, name: string): string =>
  typeof value === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value) ? value : fail(`«${name}»: usa un color #rrggbb (o #rrggbbaa).`)

/** Paints de relleno: los de la aplicación, con su nombre aquí. */
const PAINTS: Record<string, string> = { degradado: 'angulo', angulo: 'angulo', radial: 'radial', esfera: 'esfera', marmol: 'marmol', cristal: 'cristal' }
const EASES: Record<string, KeyEase> = {
  suave: 'smooth', constante: 'linear', frena: 'brake', arranca: 'speed', vuelve: 'back', muelle: 'elastic', rebota: 'bounce',
  smooth: 'smooth', linear: 'linear', brake: 'brake', speed: 'speed', back: 'back', elastic: 'elastic', bounce: 'bounce',
}
const ALIGN: Record<string, 'left' | 'center' | 'right'> = { izquierda: 'left', centro: 'center', derecha: 'right' }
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

const COMMON = ['tipo', 'editar', 'quitar', 'nombre', 'en', 'hasta', 'segundos', 'pista', 'opacidad', 'x', 'y', 'escala', 'giro', 'claves', 'curva', 'efectos', 'filtro']
const DRAWN = [...COMMON, 'propiedades', 'propiedadClaves', 'colorClaves', 'color']
const KEYS: Record<string, string[]> = {
  forma: [...DRAWN, 'forma', 'ancho', 'alto', 'color2', 'color3', 'relleno', 'angulo', 'esquinas', 'borde', 'grosor', 'vacia', 'puntos', 'suave', 'cerrada', 'foto', 'acercar', 'fotoX', 'fotoY', 'movimiento', 'sombraSuave'],
  texto: [...DRAWN, 'texto', 'estilo', 'letra', 'negrita', 'cursiva', 'mayusculas', 'fuente', 'alineacion', 'espaciado', 'entrelineado', 'contorno', 'grosorContorno', 'degradado', 'caja', 'entrada', 'salida', 'bucle', 'tiempoAnim'],
  pieza: [...DRAWN, 'pieza', 'texto', 'segundoTexto', 'colores', 'tamano', 'velocidad', 'valor', 'fotos', 'logo', 'colorLogo', 'app'],
  foto: [...COMMON, 'archivo', 'propiedades', 'propiedadClaves'],
  video: [...COMMON, 'archivo', 'desde', 'volumen', 'propiedades', 'propiedadClaves'],
  sonido: [...COMMON, 'archivo', 'desde', 'volumen'],
  ajuste: [...COMMON, 'propiedades', 'propiedadClaves'],
}

/** Las fotos de ejemplo que se pueden poner en una forma. */
export function samplePhotos(): string[] {
  const list = (folder: string, prefix: string) =>
    readdirSync(join(core.ROOT, 'ui', 'public', 'muestras', folder)).filter((f) => f.endsWith('.webp')).map((f) => `${prefix}:${basename(f, extname(f))}`)
  return [...list('fotos', 'muestra'), ...list('caras', 'cara')]
}

/** Formas, animaciones y demás que se pueden nombrar en una capa. */
export const vocabulary = {
  formas: () => SHAPE_ENTRIES.map((s) => ({ forma: s.kind, nombre: s.name, grupo: s.group })),
  animaciones: () => ({
    entradaYSalida: ['fade', 'fade-char', 'fade-word', 'fade-line', 'up', 'up-char', 'up-word', 'down', 'left', 'right', 'wipe', 'zoom-in', 'zoom-out', 'pop-char', 'pop-word', 'stamp', 'type', 'type-word', 'bounce', 'elastic', 'glitch', 'scatter'],
    bucle: LOOPS.map((l) => l.id),
    movimientoDeForma: MOVES.map(([id]) => id),
  }),
  fuentes: () => [...FONTS.map((f) => ({ fuente: f.id, nombre: f.name })), { fuente: 'sys:Nombre de la fuente', nombre: 'Cualquiera instalada en Windows' }],
  fotos: () => samplePhotos(),
  rellenos: () => Object.keys(PAINTS),
  curvas: () => ['suave', 'constante', 'frena', 'arranca', 'vuelve', 'muelle', 'rebota'],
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
  const fx: Record<string, any> = { ...current }
  for (const [name, raw] of Object.entries(value)) {
    const id = FX_NAMES[name] ?? fail(`No existe la propiedad «${name}». Son: ${Object.keys(FX_NAMES).join(', ')}.`)
    if (pictureOnly && (id === 'glow' || id === 'shadow')) fail(`Los videos, fotos y capas de ajuste no admiten «${name}»; en ellos usa efectos o desenfoque y brillo.`)
    if (raw === null) delete fx[id]
    else if (id === 'glow' || id === 'shadow') {
      const base = { ...START[id], ...(fx[id] ?? {}) } as Record<string, any>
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
function keysOf(list: unknown, item: Item, base: { x: number; y: number }): Keyframe[] | undefined {
  if (!Array.isArray(list)) fail('«claves» es una lista.')
  if (!(list as unknown[]).length) return undefined
  const sorted = [...(list as Spec[])].sort((a, b) => number(a.en, 'claves.en') - number(b.en, 'claves.en'))
  let pose = { x: 0, y: 0, zoom: 1, rotate: 0, opacity: 1 }
  return sorted.map((k) => {
    const extra = Object.keys(k).filter((name) => !['en', 'x', 'y', 'escala', 'giro', 'opacidad'].includes(name))
    if (extra.length) fail(`En una clave no existe «${extra[0]}». Son: en, x, y, escala, giro, opacidad.`)
    pose = {
      x: k.x === undefined ? pose.x : round(number(k.x, 'claves.x') - base.x),
      y: k.y === undefined ? pose.y : round(number(k.y, 'claves.y') - base.y),
      zoom: k.escala === undefined ? pose.zoom : number(k.escala, 'claves.escala'),
      rotate: k.giro === undefined ? pose.rotate : number(k.giro, 'claves.giro'),
      opacity: k.opacidad === undefined ? pose.opacity : Math.max(0, Math.min(1, number(k.opacidad, 'claves.opacidad'))),
    }
    return { at: round(Math.max(0, item.from + number(k.en, 'claves.en') - item.at)), ...pose }
  })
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
  if (spec.relleno !== undefined) set('paint', spec.relleno ? (PAINTS[spec.relleno] ?? fail(`No existe el relleno «${spec.relleno}».`)) : undefined)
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
  if (spec.giro !== undefined) shape.turn = number(spec.giro, 'giro')
  if (spec.sombraSuave !== undefined) set('shadow', spec.sombraSuave ? number(spec.sombraSuave, 'sombraSuave') : undefined)
  if (spec.movimiento !== undefined) {
    if (spec.movimiento && !MOVES.some(([id]) => id === spec.movimiento)) fail(`No existe el movimiento «${spec.movimiento}».`)
    set('anim', spec.movimiento || undefined)
  }
  if (spec.foto !== undefined) {
    if (!spec.foto) set('photo', undefined)
    else if (/^(muestra|cara):/.test(spec.foto)) {
      if (!samplePhotos().includes(spec.foto)) fail(`No existe la foto de ejemplo «${spec.foto}». Búscalas en el catálogo con «fotos».`)
      shape.photo = spec.foto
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
  if (spec.letra !== undefined) out.size = number(spec.letra, 'letra')
  if (spec.negrita !== undefined) out.bold = Boolean(spec.negrita)
  if (spec.cursiva !== undefined) set('italic', spec.cursiva ? true : undefined)
  if (spec.mayusculas !== undefined) set('uppercase', spec.mayusculas ? true : undefined)
  if (spec.fuente !== undefined) {
    const font = word(spec.fuente, 'fuente')
    if (!font.startsWith('sys:') && !FONTS.some((f) => f.id === font)) fail(`No existe la fuente «${font}».`)
    out.font = font
  }
  if (spec.alineacion !== undefined) out.align = ALIGN[spec.alineacion] ?? fail('«alineacion» es izquierda, centro o derecha.')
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
  for (const [name, key] of [['entrada', 'animIn'], ['salida', 'animOut']] as const) {
    if (spec[name] === undefined) continue
    if (spec[name] && !motionOf(spec[name])) fail(`No existe la animación «${spec[name]}». Búscalas en el catálogo con «animaciones».`)
    set(key, spec[name] || undefined)
  }
  if (spec.bucle !== undefined) {
    if (spec.bucle && !LOOPS.some((l) => l.id === spec.bucle)) fail(`No existe el bucle «${spec.bucle}».`)
    set('animLoop', spec.bucle || undefined)
  }
  if (spec.tiempoAnim !== undefined) out.animTime = number(spec.tiempoAnim, 'tiempoAnim')
  return out
}

/** Pone en la capa lo que diga la descripción; lo demás se queda como está. */
function dress(s: core.Session, item: Item, spec: Spec): void {
  const kind = kindOf(s, item)
  const unknown = Object.keys(spec).filter((k) => !KEYS[kind].includes(k))
  if (unknown.length) fail(`Una capa «${kind}» no tiene «${unknown[0]}». Puede llevar: ${KEYS[kind].filter((k) => !['editar', 'quitar'].includes(k)).join(', ')}.`)

  if (spec.nombre !== undefined) item.name = word(spec.nombre, 'nombre') || undefined
  if (spec.en !== undefined) item.at = Math.max(0, round(number(spec.en, 'en')))
  const until = spec.hasta !== undefined ? number(spec.hasta, 'hasta') - item.at : spec.segundos !== undefined ? number(spec.segundos, 'segundos') : undefined
  if (until !== undefined) {
    if (!(until > 0.001)) fail('La capa tiene que durar algo: «hasta» va después de «en».')
    item.to = round(item.from + until)
  }
  if (spec.opacidad !== undefined) item.opacity = Math.max(0, Math.min(1, number(spec.opacidad, 'opacidad')))
  if (spec.volumen !== undefined) item.volume = Math.max(0, Math.min(2, number(spec.volumen, 'volumen')))
  if (spec.efectos !== undefined)
    item.effects = (spec.efectos as string[]).map((name) => {
      const found = [...EFFECTS, ...ANIMATED_ENTRIES].find((e) => e.id === name || plain(e.name) === plain(name)) ?? fail(`No existe el efecto «${name}».`)
      return { id: found.id, amount: defaultAmount(found.id) }
    })
  if (spec.filtro !== undefined) {
    if (!spec.filtro) delete item.filter
    else item.filter = { id: (FILTERS.find((f) => plain(f.name) === plain(spec.filtro)) ?? fail(`No existe el filtro «${spec.filtro}».`)).id, amount: 1 }
  }

  const ease = spec.curva === undefined ? undefined : (EASES[spec.curva] ?? fail(`No existe la curva «${spec.curva}».`))
  const drawn = Boolean(item.title)

  if (item.title) {
    let title: Title = { ...item.title }
    if (spec.x !== undefined) title.x = number(spec.x, 'x')
    if (spec.y !== undefined) title.y = number(spec.y, 'y')
    if (spec.color !== undefined) title.color = color(spec.color, 'color')
    if (kind === 'forma') {
      title.shape = shapeOf(spec, title.shape, s)
      if (spec.borde !== undefined) {
        if (spec.borde) title.outline = color(spec.borde, 'borde')
        else delete title.outline
      }
    } else if (kind === 'texto') title = textOf(spec, title)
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
    const keys = keysOf(spec.claves, item, base)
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
    item.keys = [{ at: item.from, x: 0, y: 0, zoom: spec.escala ?? 1, rotate: kind === 'forma' ? 0 : (spec.giro ?? 0), opacity: 1 }]
  }
  if (ease && item.keys) item.keyEase = ease

  const start = item.at - item.from
  const pictureOnly = !drawn
  let fx = item.title ? item.title.fx : item.fx
  if (spec.propiedades !== undefined) fx = propsOf(spec.propiedades, fx, pictureOnly)
  let tracks: FxKeys | undefined
  if (spec.propiedadClaves !== undefined) {
    const added = tracksOf(spec.propiedadClaves, TRACKS, start, ease, (v, name) => number(v, name))
    tracks = merged(item.title ? item.title.fxKeys : item.fxKeys, added) as FxKeys
    // Animar algo que no está puesto lo pone, para que haya qué mover.
    for (const param of Object.keys(added).filter((p) => added[p])) {
      const id = param.split('.')[0] as FxId
      if (pictureOnly && (id === 'glow' || id === 'shadow')) fail('Los videos, fotos y capas de ajuste no admiten resplandor ni sombra.')
      if (fx?.[id] === undefined) fx = { ...fx, [id]: START[id] }
    }
  }
  const tinted = spec.colorClaves === undefined ? undefined : tracksOf(spec.colorClaves, COLORS, start, ease, color)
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
}

const plain = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

/** Una capa nueva, vacía de ajustes, del tipo pedido. */
function born(s: core.Session, spec: Spec): Item {
  const kind = spec.tipo as Kind
  if (!KEYS[kind]) fail(`Di el «tipo» de la capa: ${Object.keys(KEYS).join(', ')}.`)
  const blank = (title: Title): Item => ({ ...newClip(TITLE, 3600), from: 0, to: 3, muted: true, title, at: 0, lane: 1 })
  const bare = (text: string): Title => ({ text, x: 0.5, y: 0.5, size: 0.06, color: '#ffffff', box: false, bold: false, align: 'center', flat: true })
  if (kind === 'forma') return blank({ ...bare(''), shape: { kind: 'rect', width: 0.3, height: 0.2, corner: 0 } })
  if (kind === 'texto') {
    if (!spec.texto) fail('A una capa de texto le falta «texto».')
    if (!spec.estilo) return blank(bare(spec.texto))
    if (!STYLES.some((x) => x.id === spec.estilo)) fail(`No existe el estilo «${spec.estilo}».`)
    return blank(styled(spec.estilo, spec.texto))
  }
  if (kind === 'pieza') {
    core.pieceInfo(word(spec.pieza, 'pieza'))
    return blank(lively(graphicTitle(spec.pieza, 'own')))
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
 * Crea, cambia y quita capas de una vez. Las nuevas se apilan en el orden en que se dan: primero lo
 * de debajo. Si algo falla no se cambia nada.
 */
export function applyLayers(s: core.Session, specs: Spec[], how: { replace?: boolean } = {}): { creadas: number; cambiadas: number; quitadas: number } {
  if (!Array.isArray(specs) || !specs.length) fail('Pasa en «capas» una lista con al menos una capa.')
  if (how.replace) s.items = []
  // Los números se miran antes de tocar nada: al cambiar el orden dejarían de valer.
  const targets = specs.map((spec) => (spec.editar === undefined ? undefined : find(s, spec.editar)))
  const count = { creadas: 0, cambiadas: 0, quitadas: 0 }
  specs.forEach((spec, i) => {
    try {
      const existing = targets[i]
      if (existing && spec.quitar) {
        s.items = s.items.filter((x) => x !== existing && !(existing.link !== undefined && x.sfxOf === existing.link))
        count.quitadas++
        return
      }
      const item = existing ?? born(s, spec)
      const { tipo, editar: _, quitar: __, pista, pieza, archivo, estilo, desde, ...rest } = spec
      if (existing && tipo !== undefined && tipo !== kindOf(s, existing)) fail(`Esa capa es «${kindOf(s, existing)}»; no se puede convertir en «${tipo}».`)
      if (existing && desde !== undefined) {
        const span = item.to - item.from
        item.from = Math.max(0, number(desde, 'desde'))
        item.to = round(item.from + span)
      }
      if (kindOf(s, item) === 'pieza') {
        const { texto, segundoTexto, colores, tamano, velocidad, valor, fotos, logo, colorLogo, app, ...other } = rest
        const change = { text: texto, second: segundoTexto, colors: colores, size: tamano, speed: velocidad, value: valor, images: fotos, logo, logoColor: colorLogo, app }
        core.applyChange(s, item, Object.fromEntries(Object.entries(change).filter(([, v]) => v !== undefined)))
        dress(s, item, other)
      } else dress(s, item, rest)
      if (!existing) {
        stack(s, item, pista)
        s.items.push(item)
        count.creadas++
      } else {
        if (pista !== undefined || spec.en !== undefined || spec.hasta !== undefined || spec.segundos !== undefined) {
          const others = s.items.filter((x) => x !== item && x.lane === (pista ?? item.lane) && overlaps(x, item.at, item.at + length(item)))
          if (pista !== undefined || others.length) stack(s, item, pista)
        }
        count.cambiadas++
      }
    } catch (e) {
      if (e instanceof core.UsageError) fail(`Capa ${i + 1} de la lista${spec.nombre ? ` («${spec.nombre}»)` : ''}: ${e.message}`)
      throw e
    }
  })
  const end = Math.max(0, ...s.items.filter((x) => x.lane > 0).map((x) => x.at + length(x)))
  core.fitTo(s, end)
  return count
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
      entrada: title.animIn, salida: title.animOut, bucle: title.animLoop, tiempoAnim: title.animTime,
    })
  } else if (title?.graphic) {
    Object.assign(out, { pieza: title.graphic.kind, texto: title.text, segundoTexto: title.graphic.second, colores: title.graphic.colors, tamano: title.graphic.size })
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
  const tracks = (value: Record<string, { keys: [number, unknown][] }> | undefined, names: Record<string, string>) =>
    value && Object.fromEntries(Object.entries(value).map(([param, t]) => [back(names, param), t.keys.map(([at, v]) => [round(start + at), v])]))
  out.propiedadClaves = tracks((title ? title.fxKeys : item.fxKeys) as any, TRACKS)
  out.colorClaves = tracks(title?.colorKeys as any, COLORS)
  if (item.keys) {
    out.claves = item.keys.map((k) => ({ en: round(start + k.at), x: round(base.x + k.x), y: round(base.y + k.y), escala: k.zoom, giro: k.rotate, opacidad: k.opacity }))
    out.curva = back(EASES, item.keyEase ?? 'smooth')
  }
  if (item.effects?.length) out.efectos = item.effects.map((e) => e.id)
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v !== undefined))
}
