/**
 * Revisar un proyecto: lo que un ojo atento vería en la lista de capas (textos fuera del cuadro, capas
 * que pasan del final, archivos que faltan, cortes secos, capas repetidas) y lo que se nota al
 * dibujarlo: texto que se lee mal sobre su fondo o, con un video de referencia, textos y composición
 * distintos y escenas quietas donde el video se mueve. No sustituye a mirar los cuadros
 * (primecut_ver_cuadros).
 */
import { existsSync } from 'node:fs'
import { basename } from 'node:path'
import { clashes, hasSolidLayers, isOn } from '../ui/src/model/cameras.ts'
import { ADJUSTMENT } from '../ui/src/model/fx.ts'
import { validFor } from '../ui/src/model/cutout.ts'
import { length, place } from '../ui/src/model/timeline.ts'
import { PIEZA_PROPIA, probarPieza, validarPieza } from '../ui/src/model/ownpiece.ts'
import * as core from './core.ts'
import { cheatFindings } from './cheat.ts'
import { sceneRanges } from './estudiar.ts'
import { lectura } from './lectura.ts'
import { againstReference } from './review-referencia.ts'

export type Level = 'error' | 'aviso' | 'nota'
export interface Finding {
  nivel: Level
  /** Número de capa, como lo da primecut_ver; sin él, es del proyecto entero. */
  capa?: number
  /** El nombre de esa capa: los números cambian al añadir o quitar, el nombre no. */
  nombreDeCapa?: string
  /** Si el mismo aviso salía en varias capas, todas (la primera queda en `capa`). */
  capas?: number[]
  que: string
  arreglo: string
}

const EPS = 0.05
const round = (n: number) => Math.round(n * 100) / 100

export interface Review {
  proyecto: string
  segundos: number
  aprobado: boolean
  resumen: Record<Level, number>
  /** Con referencia: cuántos textos del video se leen en tu proyecto en su segundo. */
  textos?: { delVideo: number; legibles: number }
  /** Con referencia y avisos por corregir: qué toca ahora. */
  siguiente?: string
  hallazgos: Finding[]
}

export function review(file: string, how: { referencia?: string; textos?: boolean; composicion?: boolean; lectura?: boolean } = {}): Review {
  const s = core.load(file)
  const total = core.seconds(s)
  const found: Finding[] = []
  const add = (nivel: Level, que: string, arreglo: string, capa?: number) => found.push({ nivel, ...(capa ? { capa } : {}), que, arreglo })

  for (const path of s.media.filter((m) => !existsSync(m))) add('error', `Falta el archivo ${basename(path)}.`, 'Vuelve a ponerlo en su sitio o cámbialo por otro con primecut_capas.')

  s.clips.forEach((clip, i) => {
    if (!clip.mediaId && clip.canvas === undefined) add('aviso', `El clip ${i + 1} de la pista principal es un hueco.`, 'Rellénalo con un video o foto, o quítalo.')
  })
  const cuts = s.clips.filter((c, i) => i > 0 && c.mediaId && s.clips[i - 1].mediaId && !c.transition).length
  if (cuts) add('nota', `${cuts} corte${cuts === 1 ? '' : 's'} de la pista principal sin transición.`, 'Si el ritmo lo pide, pon una transición o un efecto de cámara en el corte; si es a propósito, ignóralo.')

  const layers = core.ordered(s)
  const seen = new Map<string, number>()
  const names = new Map<string, number>()

  layers.forEach((item, index) => {
    const number = index + 1
    const seconds = length(item)
    const end = item.at + seconds
    const title = item.title
    const audio = item.lane < 0
    const adjustment = item.mediaId === ADJUSTMENT
    const moves = Boolean(item.keys?.length || (item.channels && Object.keys(item.channels).length) || item.fxKeys || title?.propKeys || title?.fxKeys || title?.animators?.length)

    if (item.at >= total - EPS) add('error', `Empieza en el segundo ${round(item.at)}, cuando el video ya terminó (${round(total)} s).`, 'Muévela con «en» o alarga el video con primecut_duracion.', number)
    else if (end > total + EPS) add('aviso', `Dura hasta el segundo ${round(end)} y el video termina en el ${round(total)}: se corta.`, 'Acórtala con «hasta» o alarga el video con primecut_duracion.', number)
    if (!audio && seconds < 0.3 && !adjustment) add('aviso', `Dura solo ${round(seconds)} s: casi no se ve.`, 'Dale al menos 0,5 s, o quítala si sobra.', number)

    if (title?.graphic?.kind === PIEZA_PROPIA) {
      const code = title.graphic.code ?? ''
      const problem = validarPieza(code)
      if (problem) add('error', `El guion de la pieza no vale (línea ${problem.linea}, columna ${problem.columna}): ${problem.mensaje}`, 'Corrígelo con primecut_crear_pieza {editar: capa, codigo} o con el cuadro «Código» del inspector.', number)
      else {
        const [width, height] = core.SIZES[s.format] ?? [1920, 1080]
        const result = probarPieza(code, { ancho: (1000 * width) / height, alto: 1000, segundos: [0, Math.max(0.1, seconds * 0.5), Math.max(0.2, seconds - 0.05)], duracion: seconds, texto: title.text, segundo: title.graphic.second, valor: title.graphic.value, colores: title.graphic.colors })
        if (!result.ok && result.error) add('error', `El guion de la pieza falla al dibujar (línea ${result.error.linea}, columna ${result.error.columna}): ${result.error.mensaje}`, 'Corrígelo con primecut_crear_pieza {editar: capa, codigo}.', number)
        for (const aviso of result.avisos) add('nota', aviso, 'Revisa el guion: quizá dibuja fuera del cuadro o no dibuja nada.', number)
      }
    }
    if (item.name) {
      if (names.has(item.name)) add('aviso', `Se llama igual que la capa ${names.get(item.name)}: «${item.name}».`, 'Dale otro nombre; con nombres repetidos, editar por nombre y las variantes confunden capas.', number)
      else names.set(item.name, number)
    }
    const key = JSON.stringify([item.lane, round(item.at), round(seconds), title?.text, title?.graphic?.kind, title?.x, title?.y, title?.shape?.kind, adjustment ? item.effects?.map((e) => e.id) : item.mediaId])
    if (seen.has(key)) add('aviso', `Es igual que la capa ${seen.get(key)}: mismo sitio, mismo momento, mismo contenido.`, 'Quita una de las dos.', number)
    else seen.set(key, number)

    if (title && !title.graphic && !title.shape) {
      const text = title.text?.trim() ?? ''
      if (!text) add('aviso', 'Es un texto vacío.', 'Escríbele algo o quítalo.', number)
      if (text.length > 90) add('nota', `Texto largo (${text.length} letras): se lee mal en un video corto.`, 'Divídelo en varios textos o reduce el mensaje.', number)
      // Recreando un video, la letra es la del original: de que se lea se encarga la comparación de textos.
      if (title.size < 0.03 && !how.referencia) add('aviso', `Letra muy pequeña (${round(title.size * 100)} % del alto): no se lee en un móvil.`, 'Sube «letra» a 0,04 o más.', number)
      const inside = title.x >= 0 && title.x <= 1 && title.y >= 0 && title.y <= 1
      if (!inside && !moves) add('aviso', `Su centro (${round(title.x)}, ${round(title.y)}) cae fuera del cuadro y no se mueve.`, 'Ponle x e y entre 0 y 1.', number)
      else if (inside && !moves && (title.x < 0.08 || title.x > 0.92 || title.y < 0.06 || title.y > 0.94)) add('nota', 'Está muy cerca del borde: algunas pantallas y redes lo recortan.', 'Aléjalo del borde, entre 0,1 y 0,9.', number)
      // Los animadores también hacen entrar: con selector que pasa, atados a la entrada o sin parar.
      if (seconds > 1 && !title.animIn && !title.animators?.length && !moves && !title.fx) add('nota', 'Entra de golpe, sin animación.', 'Ponle una «entrada» (ver el catálogo de animaciones) o animadores.', number)
      // Un animador de entrada o de salida no se nota si la duración de entrada y salida es casi nada.
      if (title.animators?.some((a) => a.when) && (title.animTime ?? 0.8) < 0.15) add('nota', 'Tiene animadores de entrada o salida pero «tiempoAnim» es muy corto: casi no se ven.', 'Sube «tiempoAnim» a 0,5 o más.', number)
    } else if (!audio && !adjustment && !title && item.lane > 0 && seconds > 1.5 && !moves && !item.effects?.length && !item.fx) {
      add('nota', 'Foto o video encima que entra de golpe y no se mueve.', 'Anímalo con «claves» o «animar» (entrada, zoom suave).', number)
    }
    if (adjustment && !item.effects?.length && !item.filter && !item.cam && !item.fx) add('aviso', 'Capa de ajuste sin efectos: no hace nada.', 'Ponle efectos o quítala.', number)
  })

  // Capas que se tapan en una misma pista.
  const byLane = new Map<number, { number: number; start: number; end: number }[]>()
  layers.forEach((item, index) => {
    if (item.lane <= 0 || item.mediaId === ADJUSTMENT) return
    byLane.set(item.lane, [...(byLane.get(item.lane) ?? []), { number: index + 1, start: item.at, end: item.at + length(item) }])
  })
  for (const [lane, list] of byLane)
    for (let i = 0; i < list.length; i++)
      for (let j = i + 1; j < list.length; j++)
        if (list[i].start < list[j].end - EPS && list[j].start < list[i].end - EPS)
          add('nota', `Comparte la pista ${lane} con la capa ${list[i].number} al mismo tiempo.`, 'Si no es a propósito, cámbiale la pista.', list[j].number)

  // Cámaras: dos encendidas a la vez (solo manda una) y una que no tiene qué mover.
  const called = (item: (typeof layers)[number]) => item.name ?? `capa ${layers.indexOf(item) + 1}`
  for (const c of clashes(s.items))
    add('nota', `Las cámaras «${called(c.upper)}» y «${called(c.lower)}» están encendidas a la vez entre ${round(c.from)} y ${round(c.to)} s: solo manda la de la pista más alta («${called(c.upper)}»).`, 'Apaga una con «activa»: false, o haz que no coincidan en el tiempo.', layers.indexOf(c.lower) + 1)
  const camera = s.items.find(isOn)
  if (camera && !hasSolidLayers([...s.clips, ...s.items]))
    add('nota', 'Hay una cámara encendida, pero ninguna capa tiene profundidad ni giro en 3D: no mueve nada.', 'Ponle a alguna capa «profundidad», «inclinacion3D» o «giro3D» con «valores» o «animar»; si no la necesitas, quítala.', layers.indexOf(camera) + 1)

  // Quitar el fondo: el recorte tiene que ser del video que usa el clip y «detrás» necesita a alguien recortado debajo.
  const cutOnes = (clip: (typeof s.clips)[number]) => Boolean(clip.cutout) && validFor(clip.cutout, clip.mediaId) && existsSync(clip.cutout!.matte)
  s.clips.forEach((clip, i) => {
    if (clip.cutout && clip.cutout.of && clip.cutout.of !== clip.mediaId)
      add('aviso', `El clip ${i + 1} de la principal tiene el fondo quitado de otro video (el clip cambió después, p. ej. estabilizado): el recorte ya no vale y se ve entero.`, 'Vuelve a analizarlo: primecut_quitar_fondo con la acción «quitar».')
  })
  const mainSpans = place(s.clips)
  layers.forEach((item, index) => {
    const number = index + 1
    if (item.cutout && item.cutout.of && item.cutout.of !== item.mediaId)
      add('aviso', 'Tiene el fondo quitado de otro video: el recorte ya no vale y se ve entero.', 'Vuelve a analizarlo: primecut_quitar_fondo con la acción «quitar».', number)
    if (!item.behind) return
    const end = item.at + length(item)
    const below = [
      ...mainSpans.filter((p) => p.start < end - EPS && p.end > item.at + EPS && cutOnes(p.clip)).map(() => ({ link: undefined as number | undefined })),
      ...layers.filter((x) => x !== item && x.lane > 0 && x.lane < item.lane && !x.title && x.at < end - EPS && x.at + length(x) > item.at + EPS && cutOnes(x)).map((x) => ({ link: x.link })),
    ]
    const aimed = item.behind.link === undefined ? below : below.filter((b) => b.link === item.behind!.link)
    if (!aimed.length)
      add('aviso', item.behind.link === undefined ? 'Está «detrás» de la persona, pero debajo no hay ningún video con el fondo analizado en ese momento: se ve como una capa normal.' : 'Está «detrás» de una capa que no tiene el fondo analizado (o no coincide en el tiempo): se ve como una capa normal.', 'Analiza a la persona con primecut_quitar_fondo («quitar» o «analizar») o quita «detras».', number)
    else if (item.lane <= 0) add('nota', 'Una capa de sonido no puede ir detrás de nadie.', 'Quita «detras».', number)
  })

  // Anti-trampa: una foto que sea un recorte del video de referencia no es una capa editable.
  if (how.referencia) found.push(...cheatFindings(file, how.referencia, s))
  const drawn = how.referencia && (how.textos !== false || how.composicion !== false) ? againstReference(s.file, how.referencia, sceneRanges(how.referencia), how) : undefined
  if (drawn) found.push(...drawn.hallazgos)

  // Recreando un video mandan sus colores; en uno propio, el texto se tiene que leer sobre lo que tiene detrás.
  if (!how.referencia && how.lectura !== false) found.push(...lectura(s))

  const order: Record<Level, number> = { error: 0, aviso: 1, nota: 2 }
  found.sort((a, b) => order[a.nivel] - order[b.nivel] || (a.capa ?? 0) - (b.capa ?? 0))
  // El mismo aviso en treinta capas es un aviso, no treinta: se dice una vez y se listan las capas.
  const merged: Finding[] = []
  const byMessage = new Map<string, Finding>()
  for (const finding of found) {
    const key = `${finding.nivel}|${finding.que}|${finding.arreglo}`
    const same = byMessage.get(key)
    if (same?.capa !== undefined && finding.capa !== undefined && finding.capa !== same.capa) {
      same.capas = [...(same.capas ?? [same.capa]), finding.capa]
      continue
    }
    byMessage.set(key, finding)
    merged.push(finding)
  }
  const resumen = { error: 0, aviso: 0, nota: 0 }
  for (const f of merged) {
    resumen[f.nivel]++
    const name = f.capa === undefined ? undefined : layers[f.capa - 1]?.name
    if (name) f.nombreDeCapa = name
  }
  const approved = resumen.error === 0 && resumen.aviso === 0
  const next = how.referencia && !approved ? `Quedan ${resumen.error + resumen.aviso} problemas: corrígelos y vuelve a llamar primecut_revisar con la misma referencia (repite hasta aprobado, cuatro vueltas como mucho). No escribas que quedó igual lo que siga aquí: ponlo en el LEEME.` : undefined
  return { proyecto: s.file, segundos: total, aprobado: approved, resumen, ...(drawn?.textos ? { textos: drawn.textos } : {}), ...(next ? { siguiente: next } : {}), hallazgos: merged }
}
