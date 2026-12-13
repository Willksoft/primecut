import { tail } from '../ui/src/model/background.ts'
import { closed, COMPOUND, innerDuration, opened, putCompound } from '../ui/src/model/compound.ts'
import { AUDIO_LANES, VIDEO_LANES, type Item } from '../ui/src/model/connected.ts'
import { ADJUSTMENT } from '../ui/src/model/fx.ts'
import { graphicTitle, lively } from '../ui/src/model/graphics.ts'
import { kitKind } from '../ui/src/model/kit.ts'
import { PIEZA_PROPIA } from '../ui/src/model/ownpiece.ts'
import { CAPA_HTML } from '../ui/src/model/htmllayer.ts'
import { modelFrom, withModel } from './modelos.ts'
import { sanearAjustes } from '../ui/src/model/ownpiece-adjust.ts'
import { projectLibrary } from '../ui/src/model/library.ts'
import { byLink, freshLink, placementAt, tidyMatte, wouldLoop } from '../ui/src/model/links.ts'
import { PACKS, packItems } from '../ui/src/model/textpacks.ts'
import { length, newClip, nextId } from '../ui/src/model/timeline.ts'
import { FONTS, parseOwnFont, parseWebFont, STYLES, styled, TITLE, type Title } from '../ui/src/model/title.ts'
import { systemFontProblem } from './systemfonts.ts'
import { loadMine, minePack, mineText, myPackItems } from './biblioteca.ts'
import * as core from './core.ts'
import { fail, find, KEYS, kindOf, number, optNumber, optWord, overlaps, PICTURE, remember, round, sinTextosLargos, unknownIn, word, type Kind, type Spec } from './layers-common.ts'
import { dress } from './layers-dress.ts'
import { pideLaPrincipal, toMain } from './layers-main.ts'
import { transitionOf } from './layers-parts.ts'
import { withPlugin } from './plugins.ts'
import { fotosDePieza, iconParts } from './layers-vocabulary.ts'

export interface StackOrder {
  modo?: 'encima' | 'debajo'
  ref?: Item
}
export interface StackChoice {
  lane: number
  aviso?: string
}

/** La pista libre a partir de la pedida: primero hacia arriba (orden de la lista) y luego abajo. */
function nearestFree(busy: Item[], lanes: number[], wanted: number): number | undefined {
  const used = new Set(busy.map((i) => i.lane))
  const up = lanes.filter((lane) => lane > wanted).sort((a, b) => a - b)
  const down = lanes.filter((lane) => lane < wanted).sort((a, b) => b - a)
  return [...up, ...down].find((lane) => !used.has(lane))
}

/** La primera pista libre por encima o por debajo de `base`, y si no, al otro lado. */
function freeAround(busy: Item[], lanes: number[], base: number, modo: 'encima' | 'debajo'): number | undefined {
  const used = new Set(busy.map((i) => i.lane))
  const up = lanes.filter((lane) => lane > base).sort((a, b) => a - b)
  const down = lanes.filter((lane) => lane < base).sort((a, b) => b - a)
  const order = modo === 'debajo' ? [...down, ...up] : [...up, ...down]
  return order.find((lane) => !used.has(lane))
}

/**
 * Deja libre la pista `lane` mientras dura `item` empujando una pista (hacia arriba con `step` 1, hacia abajo con −1)
 * solo lo que hace falta: las capas de esa pista que coinciden con ella en el tiempo y, en cadena, las que chocarían
 * con las que se mueven. Entre capas que coinciden en el tiempo el orden no cambia; las que nunca coinciden no se tapan,
 * así que una capa lejos en el tiempo en la pista de arriba del todo ya no impide abrir el hueco. Sin mover nada,
 * devuelve false si la cadena se sale de las pistas.
 */
function pushAside(s: core.Session, item: Item, lane: number, step: 1 | -1): boolean {
  if (!VIDEO_LANES.includes(lane)) return false
  const others = s.items.filter((i) => i !== item && i.lane > 0)
  const movers: Item[] = []
  let level = others.filter((i) => i.lane === lane && overlaps(i, item.at, item.at + length(item)))
  for (let current = lane; level.length; current += step) {
    if (!VIDEO_LANES.includes(current + step)) return false
    movers.push(...level)
    const arriving = level
    level = others.filter((i) => i.lane === current + step && arriving.some((m) => overlaps(i, m.at, m.at + length(m))))
  }
  for (const mover of movers) mover.lane += step
  return true
}

/**
 * Justo debajo (o encima) de `base`: en la pista vecina si está libre y, si no, abriendo hueco: se sube lo que
 * choca por arriba o, si arriba no queda sitio, se baja lo que choca por abajo. El orden no cambia entre las capas que
 * coinciden en el tiempo.
 */
function slotAt(s: core.Session, item: Item, busy: Item[], base: number, modo: 'encima' | 'debajo'): number | undefined {
  const neighbour = modo === 'debajo' ? base - 1 : base + 1
  if (VIDEO_LANES.includes(neighbour) && !busy.some((i) => i.lane === neighbour)) return neighbour
  if (modo === 'encima') {
    if (pushAside(s, item, base + 1, 1)) return base + 1
    if (pushAside(s, item, base, -1)) return base
  } else {
    if (pushAside(s, item, base, 1)) return base
    if (pushAside(s, item, base - 1, -1)) return base - 1
  }
  return undefined
}

/**
 * Encima de todo lo que coincida con ella en el tiempo (o debajo, si es de sonido). Si la pista
 * pedida no vale o está ocupada, va sola a la libre más cercana que respete «encima»/«debajo» y
 * se avisa en una línea: no se pierde el trabajo por un número de pista.
 */
export function stack(s: core.Session, item: Item, wanted: number | undefined, order: StackOrder = {}): StackChoice {
  const audio = item.lane < 0
  const lanes = audio ? AUDIO_LANES : VIDEO_LANES
  const from = item.at
  const to = item.at + length(item)
  const busy = s.items.filter((i) => i !== item && (i.lane < 0) === audio && overlaps(i, from, to))
  const used = new Set(busy.map((i) => i.lane))
  let aviso: string | undefined
  if (wanted !== undefined) {
    if (lanes.includes(wanted) && !used.has(wanted)) {
      item.lane = wanted
      return { lane: wanted }
    }
    aviso = lanes.includes(wanted) ? `La pista ${wanted} estaba ocupada: la puse en ` : `La pista ${wanted} no vale para esta capa: la puse en `
    const lane = nearestFree(busy, lanes, wanted)
    if (lane === undefined) return fail(`No queda ninguna pista libre entre ${round(from)} y ${round(to)} s. Agrupa esas capas en un clip compuesto o haz que no coincidan en el tiempo.`)
    item.lane = lane
    return { lane, aviso: `${aviso}${lane}.` }
  }
  let lane: number | undefined
  if (audio) {
    const base = Math.max(0, ...busy.map((i) => Math.abs(i.lane)))
    lane = lanes.filter((l) => Math.abs(l) > base).sort((a, b) => Math.abs(a) - Math.abs(b)).find((l) => !used.has(l))
    if (lane === undefined) lane = lanes.filter((l) => !used.has(l)).sort((a, b) => Math.abs(a) - Math.abs(b))[0]
  } else {
    const refLane = order.ref && VIDEO_LANES.includes(order.ref.lane) ? order.ref.lane : undefined
    if (order.modo && refLane !== undefined) {
      // Con una capa de referencia, el sitio es exacto: justo debajo o justo encima de ella.
      lane = slotAt(s, item, busy, refLane, order.modo)
      if (lane === undefined) {
        lane = freeAround(busy, lanes, refLane, order.modo)
        if (lane !== undefined) aviso = `No quedan pistas para ponerla justo ${order.modo}: la puse en ${lane}.`
      }
    } else if (order.modo === 'debajo') {
      const base = busy.length ? Math.min(...busy.map((i) => i.lane)) : 0
      lane = freeAround(busy, lanes, base, 'debajo')
      if (busy.length && lane !== undefined && lane >= base) {
        const opened = slotAt(s, item, busy, base, 'debajo')
        if (opened === undefined) aviso = `No había pista libre debajo: la puse en ${lane}.`
        else lane = opened
      }
    } else {
      const base = Math.max(0, ...busy.map((i) => i.lane))
      lane = freeAround(busy, lanes, base, 'encima')
      if (lane !== undefined && lane <= base && base > 0) {
        // Por encima de todo ya no quedan pistas: se baja lo que choca (en cadena) para que quede encima igualmente.
        // Antes iba debajo con un aviso y un texto nuevo quedaba tapado por las tarjetas (prueba «Widgets» de DeepSeek).
        if (pushAside(s, item, base, -1)) lane = base
        else aviso = `No había pista libre encima: la puse en ${lane}.`
      }
    }
  }
  if (lane === undefined)
    return fail(`No caben más capas a la vez (entre ${round(from)} y ${round(to)} s) en ${VIDEO_LANES.length} pistas. Agrupa esas capas en un clip compuesto o haz que no coincidan en el tiempo.`)
  item.lane = lane
  return { lane, ...(aviso ? { aviso } : {}) }
}

/**
 * Al cambiar solo sus tiempos, una capa que ahora coincide con otra de su pista no salta arriba del
 * todo: pasa a la pista vecina, encima de las que empiezan antes que ella (o debajo, si todas empiezan
 * después). Con las demás capas conserva el orden que tenía.
 */
export function keepPlace(s: core.Session, item: Item, colliding: Item[]): StackChoice {
  if (item.lane < 0) return stack(s, item, undefined)
  const busy = s.items.filter((i) => i !== item && i.lane > 0 && overlaps(i, item.at, item.at + length(item)))
  const modo = colliding.every((other) => other.at > item.at) ? 'debajo' : 'encima'
  const lane = slotAt(s, item, busy, item.lane, modo)
  if (lane === undefined) return stack(s, item, undefined)
  item.lane = lane
  return { lane }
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
      unknownIn(given, ['capa', 'invertir', 'modo', 'luminosidad'], 'mascaraDeCapa')
      const other = linkOf(given.capa)
      if (!other.title) fail('El recorte tiene que ser una forma, un texto o una pieza.')
      const modo = given.modo === undefined ? 'dentro' : String(given.modo)
      if (!['dentro', 'fuera', 'unir', 'excluir'].includes(modo)) fail('«modo» de mascaraDeCapa es dentro, fuera, unir o excluir.')
      item.matte = tidyMatte({
        link: other.link!,
        invert: Boolean(given.invertir) || modo === 'fuera',
        ...(modo === 'unir' || modo === 'excluir' ? { mode: modo } : {}),
        luma: given.luminosidad === true,
      })
    }
  }
}

/** Cambia o quita un clip de la pista principal. */
function editMain(s: core.Session, clip: core.Session['clips'][number], spec: Spec): void {
  if (spec.quitar) {
    if (s.clips.length === 1) fail('La pista principal no puede quedarse vacía.')
    s.clips = s.clips.filter((c) => c !== clip)
    return
  }
  const { principal: _, desde, segundos, transicion, ...rest } = spec
  const allowed = ['nombre', 'colorTarjeta', 'volumen', 'balance', 'efectos', 'filtro', 'propiedades', 'propiedadClaves', 'claves', 'curva', 'x', 'y', 'escala', 'giro', 'opacidad', 'velocidad', 'curvaDeVelocidad', 'fundidoEntrada', 'fundidoSalida', ...PICTURE]
  // Una forma o un texto que hace de base (layers-main.ts) se cambia con lo suyo: color, forma, texto…
  const own = clip.title ? kindOf(s, { ...clip, at: 0, lane: 1 }) : undefined
  if (own === 'forma' || own === 'texto') allowed.push(...KEYS[own].filter((k) => !['en', 'hasta', 'pista', 'encima', 'debajo', 'tipo', 'editar', 'quitar', 'principal'].includes(k)))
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

/**
 * Crea, cambia y quita capas de una vez. Las nuevas se apilan en el orden en que se dan: primero lo
 * de debajo. Si algo falla no se cambia nada.
 */
export function applyLayers(s: core.Session, specs: Spec[], how: { replace?: boolean } = {}): { creadas: number; cambiadas: number; quitadas: number; aviso?: string } {
  if (!Array.isArray(specs) || !specs.length) fail('Pasa en «capas» una lista con al menos una capa.')
  // Los materiales y estilos propios valen como los de la aplicación.
  loadMine()
  if (how.replace) s.items = []
  const numbering = core.ordered(s)
  const avisos: string[] = []
  const orderOf = (spec: Spec): StackOrder => {
    const above = spec.encima !== undefined && spec.encima !== false
    const below = spec.debajo !== undefined && spec.debajo !== false
    if (above && below) fail('Usa «encima» o «debajo», no los dos: no se sabe cuál manda.')
    if (!above && !below) return {}
    const ref = above ? spec.encima : spec.debajo
    return { modo: above ? 'encima' : 'debajo', ...(ref === true || ref === '' || ref === undefined ? {} : { ref: find(s, ref) }) }
  }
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
      // Un plugin (ver plugins.ts) se convierte en lo que hace: capa nueva, cambios en la capa o la transición.
      if (spec.plugin !== undefined) spec = withPlugin(spec)
      if (spec.modelo3d !== undefined && spec.editar === undefined) spec = withModel(spec)
      if (spec.html !== undefined) spec = withHtml(spec)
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
      if (spec.tipo === 'compuesto' && spec.editar === undefined) {
        avisos.push(...putCompoundOf(s, spec, orderOf(spec)))
        count.creadas++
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
        const { texto, segundoTexto, colores, tamano, velocidad, valor, fotos, logo, colorLogo, app, diseno, icono, ladoDelIcono, movimientoDelIcono, cada, fuente, codigo, estela, fondoDeLaPieza, controles, modelo3d, ...other } = rest
        if (modelo3d !== undefined) {
          if (item.title!.graphic!.kind !== PIEZA_PROPIA) fail('«modelo3d» va en una pieza propia: crea la capa solo con «modelo3d» y la ruta del modelo.')
          item.title = { ...item.title!, graphic: { ...item.title!.graphic!, models: [modelFrom(modelo3d)] } }
        }
        // La letra de todos los textos de la pieza (como en un texto: del catálogo, `web:` de Google Fonts o `sys:`). Vacío = la de la pieza.
        if (fuente !== undefined) {
          const font = word(fuente, 'fuente')
          if (font && !font.startsWith('sys:') && !parseWebFont(font) && !parseOwnFont(font) && !FONTS.some((f) => f.id === font)) fail(`No existe la fuente «${font}». Mira primecut_catalogo «fuentes», o las libres de internet con primecut_web accion «fuentes».`)
          if (font?.startsWith('sys:')) {
            const problem = systemFontProblem(font)
            if (problem) fail(problem)
          }
          item.title = { ...item.title!, graphic: { ...item.title!.graphic!, font: font || undefined } }
        }
        if (icono !== undefined || ladoDelIcono !== undefined || movimientoDelIcono !== undefined || cada !== undefined)
          item.title = { ...item.title!, graphic: { ...item.title!.graphic!, ...iconParts(item.title!.graphic!.kind, { icono, ladoDelIcono, movimientoDelIcono, cada }) } }
        if (diseno !== undefined) {
          const offered = kitKind(item.title!.graphic!.kind)?.styles
          if (offered && !offered.some(([id]) => id === diseno)) fail(`Esa pieza no tiene el diseño «${diseno}». Son: ${offered.map(([id]) => id).join(', ')}.`)
          item.title = { ...item.title!, graphic: { ...item.title!.graphic!, style: optWord(diseno || undefined, 'diseno') } }
        }
        // «Fondo de la pieza» de la aplicación: sin él quedan solo sus elementos (y el icono de app, sin cuadro).
        if (fondoDeLaPieza !== undefined) item.title = { ...item.title!, graphic: { ...item.title!.graphic!, bare: fondoDeLaPieza === false || fondoDeLaPieza === 'false' ? true : undefined } }
        // Lo medido de un video no se puede volver a escribir a mano: si se vacía, se avisa.
        const measured = existing ? (item.title!.graphic!.second ?? '') : ''
        if (segundoTexto !== undefined && measured.length > 300 && String(segundoTexto).length < 40)
          avisos.push(`«${item.name ?? tipo ?? 'La pieza'}» llevaba en segundoTexto lo medido del video (${measured.length} letras) y lo has reemplazado: si no era la idea, vuelve atrás con primecut_versiones.`)
        const images = fotos === undefined ? undefined : fotosDePieza(fotos)
        const change = { text: texto, second: segundoTexto, colors: colores, size: tamano, speed: velocidad, value: valor, images, logo, logoColor: colorLogo, app, code: codigo, shutter: optNumber(estela, 'estela') }
        core.applyChange(s, item, Object.fromEntries(Object.entries(change).filter(([, v]) => v !== undefined)))
        // Los controles de una pieza propia ({nombre del ajuste: valor}), como «ajustes» en primecut_crear_pieza. Se
        // guardan saneados; uno que el guion no declara o que no vale vuelve al de fábrica al pintar.
        if (controles !== undefined) {
          const graphic = item.title!.graphic!
          if (graphic.kind !== PIEZA_PROPIA) fail('«controles» son los ajustes de una pieza propia («pieza»: «propia» con su «codigo»).')
          if (controles !== null && (typeof controles !== 'object' || Array.isArray(controles))) fail('«controles» es un objeto: { "Radio": 0.2, "Color": "#ff7a18" }.')
          if (controles) sinTextosLargos(controles as Record<string, unknown>, 'controles')
          const { ajustes: _, ...sin } = graphic
          const valores = sanearAjustes(controles ?? {})
          item.title = { ...item.title!, graphic: Object.keys(valores).length ? { ...sin, ajustes: valores } : sin }
        }
        avisos.push(...dress(s, item, other))
      } else avisos.push(...dress(s, item, rest))
      const order = orderOf(spec)
      // «pista»: «principal»: la capa hace de base del video, en la pista principal (layers-main.ts).
      if (pideLaPrincipal(pista)) {
        if (order.modo !== undefined) fail('La pista principal es la base: no lleva «encima» ni «debajo».')
        if (existing) s.items = s.items.filter((x) => x !== existing)
        toMain(s, item)
        if (existing) count.cambiadas++
        else count.creadas++
        return
      }
      if (!existing) {
        const placed = stack(s, item, optNumber(pista, 'pista'), order)
        if (placed.aviso) avisos.push(placed.aviso)
        s.items.push(item)
        count.creadas++
      } else {
        if (pista !== undefined || order.modo !== undefined || spec.en !== undefined || spec.hasta !== undefined || spec.segundos !== undefined) {
          const others = s.items.filter((x) => x !== item && x.lane === (pista ?? item.lane) && overlaps(x, item.at, item.at + length(item)))
          if (pista !== undefined || order.modo !== undefined || others.length) {
            const placed = pista === undefined && order.modo === undefined ? keepPlace(s, item, others) : stack(s, item, optNumber(pista, 'pista'), order)
            if (placed.aviso) avisos.push(placed.aviso)
          }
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
  // Sin crear ni quitar, quien pidió «las capas por número» no espera que cambien: se dice.
  if (!count.creadas && !count.quitadas && count.cambiadas && core.ordered(s).some((item, i) => item !== numbering[i]))
    avisos.unshift('Al mover tiempos o pistas, algunas capas han cambiado de número: pide los nuevos con primecut_ver o usa sus nombres.')
  return avisos.length ? { ...count, aviso: [...new Set(avisos)].slice(0, 6).join(' ') } : count
}

/**
 * Un clip compuesto con las capas de «capas» (con los tiempos del proyecto, como si fueran sueltas). Lo de dentro tiene
 * sus propias pistas: así caben más de las que admite el proyecto a la vez (una tarjeta dibujada con muchas formas, un
 * fondo de muchas luces…). Se ve y se exporta capa a capa, con lo del compuesto puesto en cada una; se edita con «dentro».
 */
function putCompoundOf(s: core.Session, spec: Spec, order: StackOrder): string[] {
  // Lo que se le puede poner al compuesto entero: dónde va, sus claves y su opacidad (se funde entero, como una
  // precomposición: lo de dentro que va encima de otra cosa suya no la deja ver).
  const LOOK = ['claves', 'curva', 'opacidad', 'x', 'y', 'escala', 'giro', 'desenfoqueDeClaves', 'colorTarjeta']
  unknownIn(spec, ['tipo', 'nombre', 'capas', 'pista', 'encima', 'debajo', ...LOOK], 'compuesto')
  const specs = Array.isArray(spec.capas) && spec.capas.length ? (spec.capas as Spec[]) : fail('Un «compuesto» lleva en «capas» la lista de sus capas (al menos una).')
  if (specs.some((c) => c && typeof c === 'object' && (c.editar !== undefined || c.principal !== undefined))) fail('Dentro de un «compuesto» nuevo solo van capas nuevas (sin «editar» ni «principal»).')
  // Se ponen como en un proyecto vacío y luego se cuentan desde que empieza la primera.
  const inner: core.Session = { ...s, clips: [], items: [], markers: [], tracks: {} }
  const made = applyLayers(inner, specs)
  const start = Math.min(...inner.items.map((i) => i.at))
  for (const item of inner.items) item.at = round(item.at - start)
  const items = inner.items
  const compound: Item = {
    ...newClip(COMPOUND, 3600),
    from: 0,
    to: round(innerDuration({ clips: [], items })),
    muted: true,
    at: round(start),
    lane: 1,
    inner: { clips: [], items },
    ...(spec.nombre !== undefined ? { name: word(spec.nombre, 'nombre') } : {}),
  }
  // Las fotos y sonidos de dentro entran en la biblioteca del proyecto.
  s.media = [...new Set([...s.media, ...inner.media])]
  const look = Object.fromEntries(Object.entries(spec).filter(([k]) => LOOK.includes(k)))
  const dressed = Object.keys(look).length ? dress(s, compound, look) : []
  const placed = stack(s, compound, optNumber(spec.pista, 'pista'), order)
  s.items.push(compound)
  return [made.aviso, ...dressed, placed.aviso].filter((a): a is string => Boolean(a))
}

/** El estilo de texto de un proyecto como una capa de texto. */
/**
 * `{"html": "<div>…</div>", "css": "…"}`: una capa HTML (ver ui/src/model/htmllayer.ts). Con «editar», cambia el HTML
 * de esa capa. El CSS puede ir aparte o dentro del HTML en un <style>.
 */
export function withHtml(spec: Spec): Spec {
  const { html, css, ...rest } = spec
  if (typeof html !== 'string') fail('«html» es el HTML de la capa, como texto.')
  if (css !== undefined && typeof css !== 'string') fail('«css» es el CSS de la capa, como texto.')
  const codigo = `${css ? `<style>\n${css}\n</style>\n` : ''}${html}`
  return { ...rest, ...(rest.editar === undefined ? { tipo: 'pieza', pieza: CAPA_HTML } : {}), codigo }
}

export function withProjectText(spec: Spec): Spec {
  const found = projectLibrary().texts.find((t) => t.id === spec.estiloDeProyecto) ?? mineText(String(spec.estiloDeProyecto)) ?? fail(`No existe el texto «${spec.estiloDeProyecto}». Mira el catálogo «biblioteca».`)
  // Con su modo de fusión, si el texto lo llevaba en su proyecto.
  return { tipo: 'texto', texto: found!.title.text, ...(found!.blend ? { fusion: found!.blend } : {}), ...spec }
}

/** Las capas de un elemento de la biblioteca, desde «en», por encima de lo que coincida. */
export function putElement(s: core.Session, spec: Spec): number {
  unknownIn(spec, ['elemento', 'en', 'nombre', 'hasta'], 'elemento')
  const wanted = String(spec.elemento)
  const element = projectLibrary().elements.find((e) => e.id === wanted || e.name === wanted) ?? fail(`No existe el elemento «${spec.elemento}». Mira el catálogo «biblioteca».`)
  const at = spec.en === undefined ? 0 : Math.max(0, number(spec.en, 'en'))
  const limit = spec.hasta === undefined ? undefined : number(spec.hasta, 'hasta')
  if (limit !== undefined && limit <= at) fail('«hasta» del elemento tiene que ser después de «en».')
  const prefix = spec.nombre === undefined ? undefined : word(spec.nombre, 'nombre')
  const links = new Map<number, number>()
  const link = (old: number) => links.get(old) ?? (links.set(old, Math.max(0, ...s.items.map((x) => x.link ?? 0)) + links.size + 1), links.get(old)!)
  for (const source of [...element!.items].sort((a, b) => a.lane - b.lane)) {
    const copy: Item = { ...structuredClone(source), id: nextId(), at: round(at + source.at), lane: 1 }
    if (source.link !== undefined) copy.link = link(source.link)
    if (source.matte) copy.matte = { ...source.matte, link: link(source.matte.link) }
    if (prefix) copy.name = copy.name ? `${prefix}: ${copy.name}` : prefix
    if (limit !== undefined) {
      const end = Math.min(copy.at + length(copy), limit)
      // Lo que empezaría después de «hasta» no entra.
      if (end <= copy.at + 0.001) continue
      copy.to = round(copy.from + (end - copy.at) * (copy.speed ?? 1))
    }
    stack(s, copy, undefined)
    s.items.push(copy)
  }
  return element!.items.length
}

/** Un estilo de varios textos: de una a tres capas, quietas o animadas, con los textos que se pidan. */
export function putPack(s: core.Session, spec: Spec): number {
  unknownIn(spec, ['estiloDeDosTextos', 'texto', 'segundoTexto', 'tercerTexto', 'animado', 'en', 'hasta'], 'estilo de dos textos')
  const own = minePack(String(spec.estiloDeDosTextos))
  const pack = own ? undefined : (PACKS.find((p) => p.id === spec.estiloDeDosTextos) ?? fail(`No existe el estilo de dos textos «${spec.estiloDeDosTextos}». Mira el catálogo «biblioteca».`))
  const at = spec.en === undefined ? 0 : Math.max(0, number(spec.en, 'en'))
  const end = spec.hasta === undefined ? at + 3.2 : number(spec.hasta, 'hasta')
  if (end <= at) fail('«hasta» tiene que ser después de «en».')
  const words = [spec.texto, spec.segundoTexto, spec.tercerTexto]
  const [wide, high] = core.SIZES[s.format] ?? [1920, 1080]
  const made = own ? myPackItems(own).items : packItems(pack!, Boolean(spec.animado), wide / high).items
  made.forEach((source, i) => {
    // Un estilo propio conserva cuándo entra cada texto y cuánto dura; los de la aplicación ocupan todo el tramo.
    const copy: Item = own ? { ...structuredClone(source), id: nextId(), at: round(at + source.at), lane: 1 } : { ...structuredClone(source), id: nextId(), at: round(at), lane: 1, to: round(end - at) }
    if (words[i] !== undefined) copy.title = { ...copy.title!, text: word(words[i], ['texto', 'segundoTexto', 'tercerTexto'][i]) }
    stack(s, copy, undefined)
    s.items.push(copy)
  })
  return made.length
}

/**
 * El tipo de una capa nueva: el que dice o, si no lo dice, el que deja claro su dato propio: «pieza» o «forma» (una de
 * las dos) o, sin ellas, «texto». Una IA lo olvida a menudo con «forma» o «pieza» ya puestas y tenía que repetir la
 * lista entera. Con «archivo» no se adivina: lo usan la foto, el video y el sonido.
 */
function kindAsked(spec: Spec): unknown {
  if (spec.tipo !== undefined) return spec.tipo
  if (spec.pieza !== undefined && spec.forma === undefined) return 'pieza'
  if (spec.forma !== undefined && spec.pieza === undefined) return 'forma'
  if (spec.texto !== undefined && spec.archivo === undefined && spec.diseno === undefined) return 'texto'
  return undefined
}

/** Una capa nueva, vacía de ajustes, del tipo pedido. */
export function born(s: core.Session, spec: Spec, projectText?: unknown): Item {
  const kind = kindAsked(spec) as Kind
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
