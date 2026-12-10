import { kindName, nodesOf } from '../ui/src/model/cameras.ts'
import { tidyPans } from '../ui/src/model/audio.ts'
import type { Item } from '../ui/src/model/connected.ts'
import type { ColorKeys, FxKeys } from '../ui/src/model/fxanim.ts'
import { ADJUSTMENT, FILTERS } from '../ui/src/model/fx.ts'
import type { FxId } from '../ui/src/model/layerfx.ts'
import { byLink } from '../ui/src/model/links.ts'
import { findMaterial, projectLibrary } from '../ui/src/model/library.ts'
import { dressed } from '../ui/src/model/material-presets.ts'
import { PATH_PRESETS } from '../ui/src/model/path-presets.ts'
import { CAMERA_PROPS, PROPS, propsFor, trackOf, withTrack } from '../ui/src/model/props.ts'
import { length, sourceAt, type Look } from '../ui/src/model/timeline.ts'
import type { Title } from '../ui/src/model/title.ts'
import * as core from './core.ts'
import { ALIGN, ANCHORS_ES, color, COLORS, EASES, fail, find, fromKey, FX_NAMES, KEYS, keysOf, kindOf, MATERIAL_NUMBERS, MATERIALS, merged, number, ownProps, PAINTS, pathKeysOf, plain, propsOf, record, round, START, tagNamed, toKey, TRACKS, tracksOf, word, type Spec } from './layers-common.ts'
import { clipParts, puppetFrom, maskWords, styleFrom, styleTold } from './layers-parts.ts'
import { ANIMATOR_FIELDS, ANIMATOR_NUMBERS, CYCLE_FIELDS, CYCLE_SHAPES_ES, CURVES_ES, EASES_ES, ORDERS_ES, SHAPES_ES, UNITS_ES, animatorsOf, textOf, withMotion } from './layers-text.ts'
import { cameraOf, materialFrom, shapeOf } from './layers-vocabulary.ts'
import { chosenSize } from '../ui/src/model/graphics.ts'
import { GUION_MODELO } from '../ui/src/model/models.ts'

/** Los tamaños fijos que, si la capa los tenía animados, quedarían tapados por esa animación. */
const SIZED = ['ancho', 'alto', 'esquinas', 'letra']

/** Quita las animaciones que taparían un valor fijo recién puesto y dice cuáles eran. */
function fixedOverTracks(item: Item, spec: Spec): string[] {
  const replaced: string[] = []
  for (const name of SIZED) {
    if (spec[name] === undefined || (spec.animar as Spec | undefined)?.[name] !== undefined) continue
    const prop = propsFor(item).find((p) => p.key === name)
    if (!prop || !trackOf(item, prop)) continue
    Object.assign(item, withTrack(item, prop, undefined))
    replaced.push(name)
  }
  return replaced.length ? [`«${item.name ?? 'La capa'}» tenía animado ${replaced.join(' y ')}: ahora manda el valor fijo que pusiste (para animarlo, «animar»).`] : []
}

const outlineOf = (title: Title | undefined) => JSON.stringify([title?.shape?.kind, title?.shape?.contours, title?.shape?.points])

/** Pone en la capa lo que diga la descripción; lo demás se queda como está. Devuelve lo que haya que avisar. */
export function dress(s: core.Session, item: Item, spec: Spec): string[] {
  const kind = kindOf(s, item)
  const unknown = Object.keys(spec).filter((k) => !KEYS[kind].includes(k))
  if (unknown.length) fail(`Una capa «${kind}» no tiene «${unknown[0]}». Puede llevar: ${KEYS[kind].filter((k) => !['editar', 'quitar'].includes(k)).join(', ')}.`)

  if (spec.transicion !== undefined) fail('Las transiciones van en los clips de la pista principal: usa «principal».')
  clipParts(item, spec)
  if (spec.nombre !== undefined) item.name = word(spec.nombre, 'nombre') || undefined
  if (spec.colorTarjeta !== undefined) item.tag = tagNamed(spec.colorTarjeta)
  if (spec.en !== undefined) item.at = Math.max(0, round(number(spec.en, 'en')))
  const until = spec.hasta !== undefined ? number(spec.hasta, 'hasta') - item.at : spec.segundos !== undefined ? number(spec.segundos, 'segundos') : undefined
  if (until !== undefined) {
    if (!(until > 0.001)) fail('La capa tiene que durar algo: «hasta» es el segundo del video en que acaba (después de «en»); para decir cuánto dura usa «segundos».')
    item.to = round(item.from + until * (item.speed ?? 1))
  }
  if (spec.opacidad !== undefined) item.opacity = Math.max(0, Math.min(1, number(spec.opacidad, 'opacidad')))
  if (spec.volumen !== undefined) item.volume = Math.max(0, Math.min(2, number(spec.volumen, 'volumen')))
  if (spec.balance !== undefined) {
    const pan = Math.round(Math.max(-1, Math.min(1, number(spec.balance, 'balance'))) * 100) / 100
    if (pan) item.pan = pan
    else delete item.pan
  }
  if (spec.balanceClaves !== undefined) {
    const list = Array.isArray(spec.balanceClaves) ? spec.balanceClaves : fail('«balanceClaves» es una lista de [en, balance], de -1 (izquierda) a 1 (derecha).')
    const pans = tidyPans(
      list.map((key: unknown) => {
        if (!Array.isArray(key) || key.length !== 2) fail('Cada punto de «balanceClaves» es [en, balance], con «en» en segundos del video.')
        const [en, pan] = key as unknown[]
        return [toKey(item, number(en, 'balanceClaves')), number(pan, 'balanceClaves')]
      }),
    )
    if (pans) item.pans = pans
    else delete item.pans
  }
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
    // El cristal que solo desenfoca, sin avivar el color de detrás.
    if (spec.sinTinte !== undefined) {
      if (spec.sinTinte) title.clearGlass = true
      else delete title.clearGlass
    }
    if (kind === 'forma') {
      const outline = outlineOf(title)
      title.shape = shapeOf(spec, title.shape, s)
      // Los cambios de figura animados eran de la figura de antes.
      if (spec.forma !== undefined && outlineOf(title) !== outline) delete title.pathKeys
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

  const notices = fixedOverTracks(item, spec)

  const base = item.title ? { x: item.title.x, y: item.title.y } : { x: 0.5, y: 0.5 }
  // En una foto, un video o un clip de la principal, lo que una clave no diga sale de cómo está puesta la capa.
  const initial = item.title ? undefined : { x: item.look?.x ?? 0, y: item.look?.y ?? 0, zoom: item.look?.zoom ?? 1, rotate: item.look?.rotate ?? 0, opacity: 1 }
  if (spec.claves !== undefined) {
    const [wide, tall] = core.SIZES[s.format] ?? [1920, 1080]
    const keys = keysOf(spec.claves, item, base, wide / tall, initial)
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
  // Lo que la IA mueve lleva desenfoque de movimiento, salvo que diga lo contrario. Con un número, cuánta estela
  // (0 nada, 1 la normal, hasta 6), como el control de la capa en la aplicación.
  if (typeof spec.desenfoqueDeClaves === 'number') {
    const amount = spec.desenfoqueDeClaves
    if (!(amount >= 0 && amount <= 6)) fail('«desenfoqueDeClaves» va de 0 (sin desenfoque) a 6 (estela larga); 1 es la normal.')
    item.motionBlur = amount > 0 ? true : undefined
    if (amount === 1) delete item.estela
    else item.estela = amount
  } else if (spec.desenfoqueDeClaves !== undefined) item.motionBlur = spec.desenfoqueDeClaves ? true : undefined
  else if (spec.claves !== undefined || spec.trayecto !== undefined) item.motionBlur = true

  const pictureOnly = !drawn
  let fx = item.title ? item.title.fx : item.fx
  if (spec.propiedades !== undefined) fx = propsOf(record(spec.propiedades, 'propiedades'), fx, pictureOnly)
  let tracks: FxKeys | undefined
  if (spec.propiedadClaves !== undefined) {
    const added = tracksOf(record(spec.propiedadClaves, 'propiedadClaves'), TRACKS, item, ease, (v, name) => number(v, name))
    tracks = merged(item.title ? item.title.fxKeys : item.fxKeys, added) as FxKeys
    // Animar algo que no está puesto lo pone, para que haya qué mover.
    for (const param of Object.keys(added).filter((p) => added[p])) {
      const id = param.split('.')[0] as FxId
      if (pictureOnly && (id === 'glow' || id === 'shadow')) fail('Los videos, fotos y capas de ajuste no admiten resplandor ni sombra en «propiedades»: en un video o una foto usa «estiloDeCapa».')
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
      materialKeys: merged(item.title.materialKeys, tracksOf(numbers, MATERIAL_NUMBERS as Record<string, string>, item, ease, (v, name) => number(v, name))) as Title['materialKeys'],
      materialColors: merged(item.title.materialColors, tracksOf(colored, colorNames, item, ease, color)) as Title['materialColors'],
    }
  }
  const tinted = spec.colorClaves === undefined ? undefined : tracksOf(record(spec.colorClaves, 'colorClaves'), COLORS, item, ease, color)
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
    item.keys = found!.keys(length(item)).map((k) => ({ ...k, at: sourceAt(item, k.at) }))
    delete item.keyEase
  }
  if (kind === 'ajuste') cameraOf(s, item, spec)
  ownProps(item, spec, ease)
  if (spec.figuraClaves !== undefined && item.title?.shape) item.title = { ...item.title, pathKeys: spec.figuraClaves ? pathKeysOf(spec.figuraClaves, item) : undefined }
  // Al final: sus claves dependen de dónde empieza la capa y de su velocidad, ya puestos.
  if (spec.marioneta !== undefined) puppetFrom(item, spec.marioneta)
  if (spec.estiloDeCapa !== undefined) styleFrom(item, spec.estiloDeCapa)
  return notices
}

/** Una capa contada con las mismas palabras con las que se crea. */
export function specOf(s: core.Session, number_: number): Spec {
  const item = find(s, number_)
  const kind = kindOf(s, item)
  const title = item.title
  const back = <T>(from: Record<string, string>, value: T) => Object.entries(from).find(([, v]) => v === value)?.[0]
  const base = title ? { x: title.x, y: title.y } : { x: 0.5, y: 0.5 }
  const out: Spec = { capa: number_, tipo: kind, nombre: item.name, colorTarjeta: item.tag, en: item.at, hasta: round(item.at + length(item)), pista: item.lane, opacidad: item.opacity }
  // Un texto sujeto por un borde se lee con ese borde, igual que se escribe.
  const edge = title?.pin && !title.shape && !title.graphic ? (title.pin === 'left' ? 'izquierda' : 'derecha') : 'x'
  if (title) Object.assign(out, { [edge]: title.x, y: title.y, color: title.color })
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
      espaciadoPalabras: title.wordSpacing, cifras: title.figures, anchoBloque: title.blockWidth, anguloDegradado: title.gradientAngle,
    })
  } else if (title?.graphic) {
    Object.assign(out, { pieza: title.graphic.kind, texto: title.text, segundoTexto: title.graphic.second, colores: title.graphic.colors, tamano: title.graphic.size === undefined ? undefined : chosenSize(title.graphic), fuente: title.graphic.font, ...(title.graphic.models ? { modelo3d: title.graphic.models[0] } : {}), ...(title.graphic.code && title.graphic.code !== GUION_MODELO ? { codigo: title.graphic.code } : {}), ...(title.graphic.ajustes && Object.keys(title.graphic.ajustes).length ? { controles: title.graphic.ajustes } : {}), ...(title.graphic.bare ? { fondoDeLaPieza: false } : {}) })
  } else if (item.mediaId !== ADJUSTMENT) {
    Object.assign(out, { archivo: item.mediaId, desde: item.from, volumen: item.volume, velocidad: item.speed, ...(item.pan ? { balance: item.pan } : {}), ...(item.pans ? { balanceClaves: item.pans.map(([at, pan]) => [fromKey(item, at), pan]) } : {}) })
    if (item.look) Object.assign(out, { x: round(0.5 + (item.look.x ?? 0)), y: round(0.5 + (item.look.y ?? 0)), escala: item.look.zoom })
  }
  if (item.layerStyle) out.estiloDeCapa = styleTold(item.layerStyle)
  if (item.puppet) out.marioneta = { puntos: item.puppet.pins.map((p) => ({ x: p.x, y: p.y, ...(p.keys ? { claves: p.keys.map(([at, x, y]) => [fromKey(item, at), x, y]) } : {}) })) }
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
    value && Object.fromEntries(Object.entries(value).flatMap(([param, t]) => (t ? [[back(names, param), t.keys.map(([at, v]) => [fromKey(item, at as number), v])]] : [])))
  out.propiedadClaves = tracks(title ? title.fxKeys : item.fxKeys, TRACKS)
  out.colorClaves = tracks(title?.colorKeys, COLORS)
  const own = propsFor(item).flatMap((p) => {
    const track = trackOf(item, p)
    if (!track) return []
    const keys = track.keys.map(([at, v, curve]) => [fromKey(item, at), v, ...(curve ? [curve] : [])])
    // Una curva que no es la de siempre va con sus claves, para que al volver a pasarlas den lo mismo.
    return [[p.key, track.ease && track.ease !== 'smooth' ? { curva: back(EASES, track.ease), claves: keys } : keys]]
  })
  if (own.length) out.animar = Object.fromEntries(own)
  const formulas = propsFor(item).flatMap((p) => {
    const expr = trackOf(item, p)?.expr
    return expr ? [[p.key, expr]] : []
  })
  if (formulas.length) out.expresiones = Object.fromEntries(formulas)
  // Lo puesto fijo que no tiene otro nombre en esta ficha.
  const fixed = [
    ...['scaleX', 'scaleY', 'anchorX', 'anchorY'].map((id) => [id, (item.look as Record<string, number> | undefined)?.[id]]),
    // En una cámara: lo fijo de su lente, enfoque, posición y objetivo.
    ...(item.cam ? propsFor(item).flatMap((p) => (trackOf(item, p) ? [] : [[p.id, (item.look as Record<string, number> | undefined)?.[p.id]]])) : []),
    ...Object.entries(title?.shape ?? {}).filter(([id]) => /^(trim|repeat|dash[A-Z])/.test(id)).map(([id, v]) => [`shape.${id}`, v]),
    ['skew', title?.skew],
  ].flatMap(([id, v]) => (typeof v === 'number' ? [[[...PROPS, ...CAMERA_PROPS].find((p) => p.id === id)!.key, v]] : []))
  if (fixed.length) out.valores = Object.fromEntries(fixed)
  if (item.keys) {
    out.claves = item.keys.map((k) => ({ en: fromKey(item, k.at), x: round(base.x + k.x), y: round(base.y + k.y), escala: k.zoom, giro: k.rotate, opacidad: k.opacity, ...(k.curve ? { bezier: k.curve } : {}), ...(k.path ? { recorrido: k.path } : {}) }))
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
  if (title?.pathKeys) out.figuraClaves = title.pathKeys.map(([at, points, handles, curve]) => [fromKey(item, at), points, handles, ...(curve ? [curve] : [])])
  if (title && item.mask) out.mascara = maskWords(item.mask)
  if (item.orient) out.orientar = true
  if (item.cam) {
    out.camara = true
    out.tipoDeCamara = kindName(item)
    if (nodesOf(item) === 2) out.nodos = 2
    if (item.hidden) out.activa = false
  }
  if (item.motionBlur) out.desenfoqueDeClaves = !title?.graphic && item.estela !== undefined && item.estela !== 1 ? item.estela : true
  if (title?.clearGlass) out.sinTinte = true
  if (item.effects?.length) out.efectos = item.effects.map(core.effectWords)
  const named = (link: number | undefined) => {
    const other = link === undefined ? undefined : byLink(s.items).get(link)
    return other && (other.name ?? core.ordered(s).indexOf(other) + 1)
  }
  if (item.follow) out.sigue = named(item.follow.link)
  if (item.behind) out.detras = item.behind.link === undefined ? true : named(item.behind.link)
  if (item.cutout) out.sinFondo = core.cutoutWords(s, item)
  if (item.matte)
    out.mascaraDeCapa = {
      capa: named(item.matte.link),
      ...(item.matte.mode ? { modo: item.matte.mode } : item.matte.invert ? { invertir: true } : {}),
      ...(item.matte.luma ? { luminosidad: true } : {}),
    }
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v !== undefined))
}
