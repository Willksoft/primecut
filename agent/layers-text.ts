import { KINDS, LOOPS, motionId, motionOf, type Order, type Unit } from '../ui/src/model/anim.ts'
import { expressLoop, expressMotion } from '../ui/src/model/animexpress.ts'
import { fromPreset, type Animator } from '../ui/src/model/animators.ts'
import { tidyTuneSet, type Tune, type TuneSet } from '../ui/src/model/animtune.ts'
import type { Item } from '../ui/src/model/connected.ts'
import { CURVES as MOTION_CURVES } from '../ui/src/model/curves.ts'
import { length } from '../ui/src/model/timeline.ts'
import { FONTS, parseOwnFont, parseWebFont, type Title } from '../ui/src/model/title.ts'
import { systemFontProblem } from './systemfonts.ts'
import { ALIGN, ANCHORS_ES, color, fail, number, word, type Spec } from './layers-common.ts'

export function textOf(spec: Spec, title: Title): Title {
  const out: Title = { ...title }
  const set = <K extends keyof Title>(key: K, value: Title[K] | undefined) => {
    if (value === undefined) delete out[key]
    else out[key] = value
  }
  if (spec.texto !== undefined) out.text = word(spec.texto, 'texto')
  // Dónde se sujeta: «x» es el centro del bloque; «izquierda», donde empieza (crece a la derecha); «derecha», donde acaba.
  if (['x', 'izquierda', 'derecha'].filter((k) => spec[k] !== undefined).length > 1)
    fail('Un texto se coloca con «x» (su centro), «izquierda» (donde empieza) o «derecha» (donde acaba): solo uno de los tres.')
  if (spec.izquierda !== undefined || spec.derecha !== undefined) {
    const left = spec.izquierda !== undefined
    out.x = number(left ? spec.izquierda : spec.derecha, left ? 'izquierda' : 'derecha')
    out.pin = left ? 'left' : 'right'
  } else if (spec.x !== undefined) delete out.pin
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
  // Cifras de ancho fijo: «true» las pone a 0,6 del alto de la letra (las de Geist); un número, a ese ancho.
  if (spec.cifras !== undefined)
    set('figures', spec.cifras ? Math.max(0.3, Math.min(1.2, spec.cifras === true ? 0.6 : number(spec.cifras, 'cifras'))) : undefined)
  if (spec.anchoBloque !== undefined) set('blockWidth', spec.anchoBloque ? Math.max(0.2, Math.min(0.98, number(spec.anchoBloque, 'anchoBloque'))) : undefined)
  if (spec.anguloDegradado !== undefined) set('gradientAngle', spec.anguloDegradado ? number(spec.anguloDegradado, 'anguloDegradado') : undefined)
  if (spec.fuente !== undefined) {
    const font = word(spec.fuente, 'fuente')
    if (!font.startsWith('sys:') && !parseWebFont(font) && !parseOwnFont(font) && !FONTS.some((f) => f.id === font)) fail(`No existe la fuente «${font}». Mira primecut_catalogo «fuentes», o las libres de internet con primecut_web accion «fuentes».`)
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
export function withMotion(spec: Spec, title: Title): Title {
  const out: Title = { ...title }
  const block = Boolean(title.shape || title.graphic)
  for (const [name, key] of [['entrada', 'animIn'], ['salida', 'animOut']] as const) {
    if (spec[name] === undefined) continue
    // Una pieza trae su propia llegada y despedida: pedir otra (o «ninguna») la sustituye.
    if (out.graphic) out.graphic = { ...out.graphic, [name === 'entrada' ? 'enter' : 'leave']: undefined }
    let asked: unknown = spec[name] && spec[name] !== 'ninguna' ? spec[name] : undefined
    if (asked && typeof asked === 'object') {
      const unit = block ? 'all' : (UNITS_ES[word((asked as Spec).por ?? 'letra', `${name}.por`)] ?? fail(`«${name}.por»: ${Object.keys(UNITS_ES).join(', ')}.`))
      const order = ORDERS_ES[word((asked as Spec).orden ?? 'adelante', `${name}.orden`)] ?? fail(`«${name}.orden»: ${Object.keys(ORDERS_ES).join(', ')}.`)
      asked = motionId(word((asked as Spec).efecto, `${name}.efecto`), unit as Unit, order as Order)
    }
    if (asked !== undefined && typeof asked !== 'string') return fail(`«${name}» es el nombre de una animación o un objeto { efecto, por, orden }.`)
    // El nombre de un efecto suelto («pop», «fade») vale: actúa sobre la capa entera.
    const id = asked && !motionOf(asked) && KINDS.some((k) => k.id === asked) ? motionId(asked, 'all', 'forward') : asked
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
  // Una letra instalada: que exista y que el peso y la cursiva sean de los que trae.
  if (out.font?.startsWith('sys:')) {
    const problem = systemFontProblem(out.font, out.weight, out.italic)
    if (problem) fail(problem)
  }
  return out
}

/** Lo que puede decir un animador: nombre aquí → campo. */
export const ANIMATOR_NUMBERS: Record<string, keyof Animator> = {
  inicio: 'start', fin: 'end', recorrido: 'offset', suavizado: 'smooth', semilla: 'seed', x: 'x', y: 'y', escala: 'scale', escalaX: 'scaleX', escalaY: 'scaleY', giro: 'rotate',
  opacidad: 'alpha', desenfoque: 'blur', inclinacion: 'skew', espaciado: 'spacing', barrido: 'wipe', asomar: 'rise', temblor: 'wiggle', reparto: 'share', opacidadAntes: 'alphaRate',
}
/** El resto de lo que dice un animador: palabras, colores y sí o no. */
export const ANIMATOR_WORDS: Record<string, keyof Animator> = {
  por: 'unit', orden: 'order', forma: 'shape', curvaDelReparto: 'ease', curva: 'curve', cuando: 'when', color: 'color', contorno: 'outline', deGolpe: 'step', descifrar: 'scramble', nombre: 'name',
}
export const ANIMATOR_FIELDS: Record<string, keyof Animator> = { ...ANIMATOR_NUMBERS, ...ANIMATOR_WORDS }
export const UNITS_ES: Record<string, string> = { letra: 'char', palabra: 'word', linea: 'line', todo: 'all' }
export const ORDERS_ES: Record<string, string> = { adelante: 'forward', atras: 'reverse', centro: 'center', bordes: 'edges', azar: 'random' }
export const SHAPES_ES: Record<string, string> = { tramo: 'square', rampa: 'up', rampaAtras: 'down', pico: 'triangle', ola: 'smooth' }
export const EASES_ES: Record<string, string> = { recta: 'linear', suave: 'smooth', arranca: 'in', frena: 'out' }
export const CURVES_ES: Record<string, string> = { frena: 'ease', recta: 'linear', sePasa: 'back', muelle: 'elastic', bota: 'bounce' }
const WHEN_ES: Record<string, string> = { selector: '', entrada: 'in', salida: 'out', sinParar: 'cycle' }
export const CYCLE_SHAPES_ES: Record<string, string> = { ida: 'sine', respira: 'swell', picos: 'half', enciende: 'square' }
const spanish = (map: Record<string, string>, value: unknown, what: string) => map[String(value)] ?? fail(`«${what}»: ${Object.keys(map).join(', ')}.`)

/** Cómo se dice una onda que se repite: nombre aquí → campo. */
export const CYCLE_FIELDS: Record<string, keyof NonNullable<Animator['cycle']>> = { velocidad: 'speed', retraso: 'spread', forma: 'shape', potencia: 'power', encendido: 'duty', invertida: 'invert' }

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
export function animatorsOf(value: unknown, item: Item): { animators: Animator[]; propKeys: Record<string, unknown>; expressed: ('animIn' | 'animOut' | 'animLoop')[] } {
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
