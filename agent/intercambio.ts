/** Pasar un proyecto a Premiere, DaVinci o Final Cut (XML y EDL) y traer un montaje de ellos. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, dirname, extname, resolve } from 'node:path'
import { readEdl, writeEdl } from '../ui/src/model/interchange-edl.ts'
import { readXmeml, writeXmeml } from '../ui/src/model/interchange-xml.ts'
import { projectOf, sequenceOf, type SourceFacts } from '../ui/src/model/interchange.ts'
import { canvasSize } from '../ui/src/model/compose.ts'
import * as core from './core.ts'
import { fail } from './toolkit.ts'
import { videoInfo } from './video.ts'

const AUDIO = /\.(mp3|wav|m4a|aac|flac|ogg|opus)$/i
const PICTURE = /\.(jpe?g|jfif|png|webp|avif|heic|heif|bmp|tiff?|svg)$/i

/** Lo que se sabe de un archivo; si no se puede leer (o no hay FFmpeg), lo justo para escribir el montaje. */
function factsOf(path: string): SourceFacts {
  const facts: SourceFacts = {
    path,
    name: basename(path),
    duration: 0,
    width: 0,
    height: 0,
    fps: 0,
    hasAudio: AUDIO.test(path),
    audioOnly: AUDIO.test(path),
    still: PICTURE.test(path),
  }
  if (facts.still || !existsSync(path)) return facts
  try {
    if (facts.audioOnly) return { ...facts, duration: core.audioSeconds(path) ?? 0 }
    const info = videoInfo(path)
    return { ...facts, duration: info.segundos, width: info.ancho, height: info.alto, fps: info.fotogramasPorSegundo, hasAudio: info.audio }
  } catch {
    // Un archivo que no se puede mirar sigue valiendo: el otro editor lo medirá.
    return facts
  }
}

export function guardar(proyecto: string, formato: string, archivo?: string) {
  const session = core.load(proyecto)
  const known = new Map<string, SourceFacts>()
  const facts = (id: string) => {
    if (!session.media.includes(id)) return undefined
    const found = known.get(id) ?? factsOf(id)
    known.set(id, found)
    return found
  }
  const first = session.media.map(facts).find((f) => f && !f.audioOnly && f.width)
  const saved = session.rest as { fps?: unknown }
  const { sequence, left } = sequenceOf(session, facts, {
    name: session.name,
    fps: (typeof saved.fps === 'number' && saved.fps) || first?.fps || 30,
    ...canvasSize(session.format, first, first?.still),
  })
  if (!sequence.cuts.length) fail('Ese proyecto no tiene videos ni sonidos que pasar a otro editor (los textos y piezas no viajan en XML ni EDL).')
  const target = resolve(archivo || session.file.replace(/\.primecut$/i, `.${formato}`))
  if (extname(target).toLowerCase() !== `.${formato}`) fail(`El archivo tiene que terminar en .${formato}.`)
  if (existsSync(target)) fail(`Ya existe ${target}: di otro nombre en «archivo».`)
  const edl = formato === 'edl' ? writeEdl(sequence, known) : null
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, edl ? edl.text : writeXmeml(sequence, known))
  return { archivo: target, cortes: sequence.cuts.length, noViaja: [...left, ...(edl?.left ?? [])] }
}

export function traer(archivo: string, proyecto?: string, fps?: number) {
  const source = core.file(archivo)
  if (!/\.(xml|edl)$/i.test(source)) fail('Dame un .xml (de Premiere, DaVinci o Final Cut 7) o un .edl.')
  const text = readFileSync(source, 'utf8')
  const { sequence, skipped } = /\.edl$/i.test(source) ? readEdl(text, fps ?? 30) : readXmeml(text)
  if (!sequence.cuts.length) fail('No trae ningún corte de video ni de sonido.')
  const target = core.projectPath(proyecto || source.replace(/\.(xml|edl)$/i, '.primecut'))
  if (existsSync(target)) fail(`Ya existe ${target}: di otro nombre en «proyecto».`)
  const data = projectOf(sequence)
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, JSON.stringify({ ...data, name: basename(target, '.primecut') }))
  const missing = data.media.filter((path) => !existsSync(resolve(dirname(target), path)))
  return {
    proyecto: target,
    cortes: sequence.cuts.length,
    segundos: core.seconds(core.load(target)),
    ...(skipped.length ? { sinTraer: skipped } : {}),
    ...(missing.length ? { archivosQueFaltan: missing } : {}),
  }
}
