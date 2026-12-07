/**
 * Los avisos de la revisión que salen de comparar con el video de referencia: sus textos (faltan, no
 * se leen o van a destiempo), su composición (tamaños, sitios, lo que falta y el fondo) y su
 * movimiento (escenas quietas donde el video se mueve). El proyecto se dibuja una sola vez para
 * textos y composición.
 */
import { rmSync } from 'node:fs'
import { compareLayout, viewOfImage, viewOfVideo, type FallaDeForma, type Momento, type Vista } from './composicion.ts'
import * as core from './core.ts'
import type { Found } from './measure.ts'
import { motionFindings } from './movimiento.ts'
import { ocrImages } from './ocr.ts'
import { frames } from './render.ts'
import type { Finding } from './review.ts'
import { compareTexts, readScenes, textLayers, textMoments, worthChecking, type FallaTexto, type Tramo } from './textos.ts'
import { videoInfo } from './video.ts'

export interface Contraste {
  textos?: { delVideo: number; legibles: number }
  hallazgos: Finding[]
}

const when = (times: number[]) => {
  const seconds = [...new Set(times)].sort((a, b) => a - b)
  // Muchos momentos no se leen de uno en uno: se dice cuántos y entre qué segundos.
  if (seconds.length > 5) return `en ${seconds.length} momentos, de ${seconds[0]} a ${seconds.at(-1)} s`
  return `${seconds.length === 1 ? 'en el segundo' : 'en los segundos'} ${seconds.join(' y ')}`
}

const quoted = (list: FallaTexto[]) => {
  const shown = list.slice(0, 6).map((f) => `«${f.texto}»`).join(' · ')
  return list.length > 6 ? `${shown} y ${list.length - 6} más` : shown
}

function textFinding(list: FallaTexto[]): Finding {
  const first = list[0]
  const layer = first.capa === undefined ? {} : { capa: first.capa }
  // Tres textos a la vez ya no son un resto mal leído: es un panel entero.
  const sure = list.length >= 3 || list.some((f) => f.claro)
  // Letra pequeña vista una sola vez: puede serlo, así que no impide aprobar.
  const level = sure ? 'aviso' : 'nota'
  const seconds = when(list.map((f) => f.en))
  if (first.tipo === 'ilegible')
    return {
      nivel: level,
      ...layer,
      que: `El video dice ${quoted(list)} ${seconds}; la capa ${first.capa} lo lleva, pero al dibujar tu cuadro no se lee.`,
      arreglo: 'Míralo con primecut_comparar en ese segundo: suele estar tapado, casi transparente, a medio entrar, muy pequeño o sin contraste con el fondo. Si se lee tan bien como en el video, déjalo.',
    }
  if (first.tipo === 'destiempo')
    return {
      nivel: level,
      ...layer,
      que: `${quoted(list)} se lee en el video ${seconds} y en tu proyecto ${first.visto !== undefined ? `en el ${first.visto}` : `su capa va de ${first.desde} a ${first.hasta} s`}: va a destiempo.`,
      arreglo: 'Mueve su entrada o su final («en», «hasta») para que se lea cuando en el video.',
    }
  return {
    nivel: level,
    que: `${sure ? 'FALTA' : 'Quizá falta'}: el video dice ${quoted(list)} ${seconds} y ninguna capa lleva ese texto.`,
    arreglo: sure
      ? 'Añádelo con primecut_capas con esas mismas palabras, en su sitio y en ese segundo (primecut_estudiar da su caja). Si está dibujado con formas y se lee igual en primecut_comparar, déjalo.'
      : 'Es letra pequeña o vista una sola vez: míralo con primecut_comparar y añádelo si se lee en el video.',
  }
}

const NAMES: Record<Found['tipo'], string> = { circulo: 'un círculo', tarjeta: 'una tarjeta', linea: 'una línea', texto: 'un rótulo o logo', forma: 'una forma' }
const size = (e: Found) => `ancho ${round(e.ancho)} alto ${round(e.alto)} en x ${round(e.x)} y ${round(e.y)}`
const round = (v: number) => Math.round(v * 100) / 100

function layoutFinding(f: FallaDeForma, moments: number): Finding {
  // Visto una sola vez en una escena con varios momentos suele ser una animación a medias.
  const level = f.en.length > 1 || moments === 1 ? 'aviso' : 'nota'
  const seconds = when(f.en)
  if (f.tipo === 'fondo')
    return { nivel: level, que: `FONDO: ${seconds} los bordes del video son ${f.colores!.video} y los tuyos ${f.colores!.tuyo}.`, arreglo: 'Cambia el color o el degradado del fondo en ese tramo (primecut_color da el del video en cada punto).' }
  const wanted = f.video!
  const named = `${NAMES[wanted.tipo]} ${wanted.colorDominante}`
  if (f.tipo === 'tamano') {
    const times = Math.sqrt((wanted.ancho * wanted.alto) / (f.tuyo!.ancho * f.tuyo!.alto))
    return { nivel: level, que: `TAMAÑO: ${seconds} ${named} del video mide ${size(wanted)}; el tuyo, ${size(f.tuyo!)}.`, arreglo: `Dale la medida del video (en una pieza, multiplica su tamaño por ${round(times)}) y revisa su animación en ese tramo.` }
  }
  if (f.tipo === 'sitio') return { nivel: level, que: `SITIO: ${seconds} ${named} del video está en ${size(wanted)}; el tuyo, en x ${round(f.tuyo!.x)} y ${round(f.tuyo!.y)}.`, arreglo: `Muévelo a x ${round(wanted.x)} y ${round(wanted.y)}.` }
  return { nivel: level, que: `HUECO: ${seconds} el video tiene ${named} de ${size(wanted)} y ahí tu cuadro no tiene nada parecido.`, arreglo: 'Mira primecut_comparar en ese segundo: añádelo o, si ya lo tienes, ajusta cuándo entra y sale.' }
}

/** No más diferencias de composición que estas: primero las que más se repiten y más ocupan. */
const MOST_LAYOUT = 14

/** Dos medidas del mismo sitio y tamaño (lo que cambia dentro, como el color, no cuenta). */
const sameBox = (a: Found | undefined, b: Found | undefined) =>
  !a || !b ? a === b : a.tipo === b.tipo && Math.abs(a.x - b.x) < 0.06 && Math.abs(a.y - b.y) < 0.08 && Math.abs(a.ancho - b.ancho) < 0.08 && Math.abs(a.alto - b.alto) < 0.1

/**
 * La misma diferencia en varias escenas (el mismo bloque medido igual en el video y en el tuyo, como
 * el portátil de una pantalla grabada) es un solo aviso con todos sus momentos, no uno por escena.
 */
export function joinRepeated(list: FallaDeForma[]): FallaDeForma[] {
  const out: FallaDeForma[] = []
  for (const f of list) {
    const same = f.tipo === 'fondo' ? undefined : out.find((g) => g.tipo === f.tipo && sameBox(g.video, f.video) && sameBox(g.tuyo, f.tuyo))
    if (same) {
      same.en = [...same.en, ...f.en]
      same.peso = Math.max(same.peso, f.peso)
    } else out.push({ ...f, en: [...f.en] })
  }
  return out
}

function layoutFindings(list: FallaDeForma[], scenes: Tramo[]): Finding[] {
  const all = joinRepeated(list).map((f) => layoutFinding(f, textMoments(scenes[f.escena - 1]).length))
  const ordered = [...all.filter((f) => f.nivel === 'aviso'), ...all.filter((f) => f.nivel !== 'aviso')]
  const rest = ordered.length - MOST_LAYOUT
  return rest > 0 ? [...ordered.slice(0, MOST_LAYOUT), { nivel: 'nota', que: `Y ${rest} diferencias de composición menores.`, arreglo: 'Aparecen al corregir las anteriores y volver a revisar.' }] : ordered
}

function textFindings(failures: FallaTexto[]): Finding[] {
  const groups = new Map<string, FallaTexto[]>()
  for (const failure of failures) {
    const key = `${failure.escena}|${failure.tipo}|${failure.capa}|${failure.tipo === 'falta' ? failure.claro : ''}`
    groups.set(key, [...(groups.get(key) ?? []), failure])
  }
  return [...groups.values()].map(textFinding)
}

/** Los cuadros del proyecto en esos segundos (los que le llegan), de 40 en 40. */
function drawn<T>(file: string, times: number[], read: (images: string[], times: number[]) => T[]): Map<number, T> {
  const session = core.load(file)
  const [width] = core.SIZES[session.format] ?? [1080, 1920]
  const inside = times.filter((at) => at <= core.seconds(session) - 0.05)
  const out = new Map<number, T>()
  for (let start = 0; start < inside.length; start += 40) {
    const part = inside.slice(start, start + 40)
    const made = frames(file, { times: part }, Math.min(1080, width))
    try {
      read(made.files, part).forEach((value, i) => out.set(part[i], value))
    } finally {
      rmSync(made.folder, { recursive: true, force: true })
    }
  }
  return out
}

/** Un proyecto más largo que el video: algo se quedó colgando al final. */
export function lengthFinding(mine: number, theirs: number): Finding | undefined {
  if (mine <= theirs + 0.1) return undefined
  return { nivel: 'aviso', que: `Tu proyecto dura ${mine.toFixed(2)} s y el video ${theirs.toFixed(2)} s: algo acaba después del final.`, arreglo: `Pon «hasta»: ${theirs.toFixed(2)} a las capas que se pasan (míralas con primecut_ver desde ${theirs.toFixed(2)}).` }
}

/** Compara el proyecto con el video. `scenes` son las escenas del video. */
export function againstReference(file: string, reference: string, scenes: Tramo[], how: { textos?: boolean; composicion?: boolean } = {}): Contraste {
  const found: Contraste = { hallazgos: [] }
  const skipped = (what: string, error: unknown) =>
    found.hallazgos.push({ nivel: 'nota', que: `No se ${what} con el video: ${(error as Error).message}`, arreglo: 'Compáralo tú con primecut_comparar en cada escena.' })
  try {
    const texts = how.textos === false ? [] : readScenes(reference, scenes)
    const readable = texts.some((scene) => scene.disponible)
    if (texts.length && !readable) skipped('compararon los textos', new core.UsageError(texts[0].nota || 'el OCR de Windows no está disponible.'))
    const moments = scenes.map(textMoments)
    const times = [...new Set(moments.flat())].sort((a, b) => a - b)
    const layout = how.composicion !== false
    const needed = layout ? times : [...new Set(texts.filter((s) => s.lineas.some(worthChecking)).flatMap((s) => s.momentos))].sort((a, b) => a - b)
    const mine = drawn(file, needed, (images) => {
      const reads = readable ? ocrImages(images) : []
      return images.map((image, i) => ({ words: (reads[i]?.textos ?? []).map((t) => t.texto), view: layout ? viewOfImage(image) : undefined }))
    })
    if (readable) {
      const result = compareTexts(texts, new Map([...mine].map(([at, value]) => [at, value.words])), textLayers(core.load(file)))
      found.textos = { delVideo: result.delVideo, legibles: result.legibles }
      found.hallazgos.push(...textFindings(result.fallas))
    }
    if (layout) {
      const compared: Momento[] = moments.flatMap((list, i) =>
        list.flatMap((at) => {
          const view: Vista | undefined = mine.get(at)?.view
          return view ? [{ escena: i + 1, en: at, video: viewOfVideo(reference, at), tuyo: view }] : []
        }),
      )
      const info = videoInfo(reference)
      const longer = lengthFinding(core.seconds(core.load(file)), info.segundos)
      if (longer) found.hallazgos.push(longer)
      found.hallazgos.push(...layoutFindings(compareLayout(compared, info.ancho / Math.max(1, info.alto)), scenes))
    }
  } catch (error) {
    // Sin aplicación la revisión vale igual: se dice que no se pudo comparar.
    skipped('comparó el proyecto', error)
    return found
  }
  if (how.composicion !== false) {
    try {
      found.hallazgos.push(...motionFindings(file, reference, scenes))
    } catch (error) {
      skipped('comparó el movimiento', error)
    }
  }
  return found
}
