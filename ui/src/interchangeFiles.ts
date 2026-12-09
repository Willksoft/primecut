/** Llevar el montaje a Premiere, DaVinci o Final Cut (XML y EDL) y traerlo de ellos. */
import { platform } from './platform'
import { readEdl, writeEdl } from './model/interchange-edl'
import { readXmeml, writeXmeml, type Imported } from './model/interchange-xml'
import { projectOf, sequenceOf, type SourceFacts } from './model/interchange'
import { createProject, firstPicture, get, notify, projectCanvas, replaceProject, wholeTimeline } from './store'

export type Interchange = 'xml' | 'edl'

/** El montaje abierto, con lo que se sabe de sus archivos. */
function current() {
  const state = get()
  const byPath = new Map<string, SourceFacts>()
  const facts = (mediaId: string): SourceFacts | undefined => {
    const info = state.media[mediaId]?.info
    if (!info?.path) return undefined
    const found: SourceFacts = {
      path: info.path,
      name: info.name,
      duration: info.duration,
      width: info.width,
      height: info.height,
      fps: info.fps,
      hasAudio: info.hasAudio,
      audioOnly: info.audioOnly,
      still: Boolean(info.image),
    }
    byPath.set(found.path, found)
    return found
  }
  const { sequence, left } = sequenceOf(wholeTimeline(), facts, {
    name: state.project ?? 'Montaje',
    fps: state.fps || firstPicture(state)?.fps || 30,
    ...projectCanvas(state),
  })
  return { sequence, left, byPath }
}

/** El texto del XML o la EDL del montaje abierto y lo que no cabe en él; null si no hay cortes. */
export function buildInterchange(kind: Interchange): { name: string; text: string; left: string[] } | null {
  const { sequence, left, byPath } = current()
  if (!sequence.cuts.length) return null
  const name = `${sequence.name}.${kind}`
  if (kind === 'xml') return { name, text: writeXmeml(sequence, byPath), left }
  const edl = writeEdl(sequence, byPath)
  return { name, text: edl.text, left: [...left, ...edl.left] }
}

export async function exportInterchange(kind: Interchange): Promise<void> {
  try {
    const built = buildInterchange(kind)
    if (!built) return notify('No hay videos ni sonidos que pasar a otro editor.', { kind: 'error' })
    const name = await platform.saveText(built.name, built.text)
    if (!name) return
    const out = built.left
    notify(out.length ? `Guardado «${name}». No viaja en este formato: ${out.join(', ')}.` : `Guardado «${name}».`, { kind: 'success' })
  } catch (e) {
    notify(`No se pudo guardar: ${(e as Error).message}`, { kind: 'error' })
  }
}

/** Abre un .xml o .edl de otro editor en un proyecto nuevo. */
export async function importInterchange(file: { name: string; text: () => Promise<string> }): Promise<boolean> {
  try {
    const text = await file.text()
    let imported: Imported
    if (/\.edl$/i.test(file.name)) imported = readEdl(text, get().fps || 30)
    else imported = readXmeml(text)
    const { sequence, skipped } = imported
    if (!sequence.cuts.length) throw new Error('No trae ningún corte de video ni de sonido.')
    const name = file.name.replace(/\.(xml|edl)$/i, '')
    if (!(await createProject(name))) return false
    await replaceProject(projectOf(sequence))
    const lost = Object.values(get().media).filter((m) => m.info.missing).length
    const notes = [
      ...skipped,
      ...(lost ? [`${lost} ${lost === 1 ? 'archivo no se encontró: pulsa «Localizar» en la biblioteca' : 'archivos no se encontraron: pulsa «Localizar» en la biblioteca'}`] : []),
    ]
    notify(notes.length ? `Traído «${name}». Ojo: ${notes.join(', ')}.` : `Traído «${name}»: ${sequence.cuts.length} cortes.`, { kind: notes.length ? 'error' : 'success' })
    return true
  } catch (e) {
    notify(`No se pudo abrir «${file.name}»: ${(e as Error).message}`, { kind: 'error' })
    return false
  }
}

/** Pide el archivo con el selector del sistema y lo abre. */
export function pickInterchange(): void {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = '.xml,.edl'
  input.onchange = () => {
    const file = input.files?.[0]
    if (file) void importInterchange(file)
  }
  input.click()
}
