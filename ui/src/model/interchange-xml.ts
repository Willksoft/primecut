/** El XML de Final Cut 7 («xmeml»): lo abren Premiere y DaVinci Resolve, y los dos lo saben escribir. */
import { baseName, cutLength, realFps, timebaseOf, type Cut, type Sequence, type SourceFacts } from './interchange.ts'
import { localName, parseXml, type XmlNode } from './svg-xml.ts'

const escape = (text: string) => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

/** La ruta como la escriben estos programas: file://localhost/C%3a/carpeta/video.mp4 */
export function pathUrl(path: string): string {
  const parts = path.replace(/\\/g, '/').replace(/^\/+/, '').split('/')
  return `file://localhost/${parts.map((part) => encodeURIComponent(part)).join('/')}`
}

export function pathFromUrl(url: string): string {
  let path = url.replace(/^file:\/\/(localhost)?/i, '')
  try {
    path = decodeURIComponent(path)
  } catch {
    // Un «%» suelto que no es una codificación: se deja la ruta como venía.
  }
  // «/C:/…» es de Windows; «/Users/…» de Mac y Linux se queda con su barra.
  return /^\/[a-z]:/i.test(path) ? path.slice(1).replace(/\//g, '\\') : path
}

const tag = (name: string, value: string | number) => `<${name}>${typeof value === 'number' ? value : escape(value)}</${name}>`
const flag = (value: boolean) => (value ? 'TRUE' : 'FALSE')

export function writeXmeml(sequence: Sequence, facts: ReadonlyMap<string, SourceFacts>): string {
  const base = timebaseOf(sequence.fps)
  const fps = realFps(base.timebase, base.ntsc)
  const frames = (seconds: number) => Math.round(seconds * fps)
  const rate = `<rate>${tag('timebase', base.timebase)}${tag('ntsc', flag(base.ntsc))}</rate>`
  const files = new Map<string, string>()

  /** El archivo se describe entero la primera vez; después basta su identificador. */
  const file = (cut: Cut) => {
    const known = files.get(cut.path)
    if (known) return `<file id="${known}"/>`
    const id = `file-${files.size + 1}`
    files.set(cut.path, id)
    const source = facts.get(cut.path)
    const video = source && !source.audioOnly
      ? `<video><samplecharacteristics>${tag('width', source.width)}${tag('height', source.height)}</samplecharacteristics></video>`
      : ''
    const audio = source?.hasAudio ? `<audio>${tag('channelcount', 2)}</audio>` : ''
    return (
      `<file id="${id}">${tag('name', baseName(cut.path))}${tag('pathurl', pathUrl(cut.path))}${rate}` +
      `${tag('duration', frames(source?.duration || cut.to))}<media>${video}${audio}</media></file>`
    )
  }

  const speedFilter = (speed: number, kind: 'video' | 'audio') =>
    Math.abs(speed - 1) < 0.001
      ? ''
      : `<filter><effect>${tag('name', 'Time Remap')}${tag('effectid', 'timeremap')}${tag('effectcategory', 'motion')}${tag('effecttype', 'motion')}${tag('mediatype', kind)}` +
        `<parameter><parameterid>variablespeed</parameterid><value>0</value></parameter>` +
        `<parameter><parameterid>speed</parameterid><value>${Math.round(speed * 100000) / 1000}</value></parameter>` +
        `<parameter><parameterid>reverse</parameterid><value>FALSE</value></parameter></effect></filter>`

  const levels = (volume: number) =>
    Math.abs(volume - 1) < 0.001
      ? ''
      : `<filter><effect>${tag('name', 'Audio Levels')}${tag('effectid', 'audiolevels')}${tag('effectcategory', 'audiolevels')}${tag('effecttype', 'audiolevels')}${tag('mediatype', 'audio')}` +
        `<parameter><parameterid>level</parameterid><name>Level</name><value>${Math.round(volume * 10000) / 10000}</value></parameter></effect></filter>`

  let ids = 0
  const clipitem = (cut: Cut, kind: 'video' | 'audio', links: string) => {
    const start = frames(cut.at)
    const end = frames(cut.at + cutLength(cut))
    // Con cambio de velocidad, «in» y «out» se cuentan sobre el clip ya acelerado o frenado.
    const input = frames(cut.from / cut.speed)
    const source = facts.get(cut.path)
    return (
      `<clipitem id="clipitem-${++ids}">${tag('name', cut.name)}<enabled>TRUE</enabled>` +
      `${tag('duration', frames((source?.duration || cut.to) / cut.speed))}${rate}` +
      `${tag('start', start)}${tag('end', end)}${tag('in', input)}${tag('out', input + (end - start))}` +
      `${file(cut)}${kind === 'audio' ? `<sourcetrack><mediatype>audio</mediatype><trackindex>1</trackindex></sourcetrack>${levels(cut.volume)}` : ''}` +
      `${speedFilter(cut.speed, kind)}${links}</clipitem>`
    )
  }

  const lanes = (wanted: (cut: Cut) => boolean) => [...new Set(sequence.cuts.filter(wanted).map((c) => c.lane))]
  const isPicture = (cut: Cut) => cut.lane >= 0 && !facts.get(cut.path)?.audioOnly
  const sounds = (cut: Cut) => !cut.muted && (cut.lane < 0 || Boolean(facts.get(cut.path)?.hasAudio))
  const track = (cuts: Cut[], kind: 'video' | 'audio') =>
    `<track>${cuts
      .sort((a, b) => a.at - b.at)
      .map((cut) => clipitem(cut, kind, ''))
      .join('')}</track>`

  const videoLanes = lanes(isPicture).sort((a, b) => a - b)
  // El sonido de cada video en su pista, y detrás las pistas de solo audio.
  const audioLanes = lanes(sounds).sort((a, b) => (a >= 0 ? a : 1000 - a) - (b >= 0 ? b : 1000 - b))
  const video = videoLanes.map((lane) => track(sequence.cuts.filter((c) => c.lane === lane && isPicture(c)), 'video')).join('')
  const audio = audioLanes.map((lane) => track(sequence.cuts.filter((c) => c.lane === lane && sounds(c)), 'audio')).join('')

  const markers = sequence.markers
    .map((m) => `<marker>${tag('name', m.name)}${tag('in', frames(m.at))}${tag('out', -1)}</marker>`)
    .join('')
  const duration = frames(Math.max(0, ...sequence.cuts.map((c) => c.at + cutLength(c))))

  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE xmeml>\n<xmeml version="5">' +
    `<sequence id="sequence-1">${tag('name', sequence.name)}${tag('duration', duration)}${rate}<media>` +
    `<video><format><samplecharacteristics>${rate}${tag('width', sequence.width)}${tag('height', sequence.height)}</samplecharacteristics></format>${video || '<track/>'}</video>` +
    `<audio>${audio || '<track/>'}</audio></media>${markers}</sequence></xmeml>\n`
  )
}

const kids = (node: XmlNode | undefined, name: string) => node?.children.filter((c) => localName(c.name) === name) ?? []
const kid = (node: XmlNode | undefined, name: string) => kids(node, name)[0]
const text = (node: XmlNode | undefined, name: string) => kid(node, name)?.text.trim() ?? ''
const num = (node: XmlNode | undefined, name: string, otherwise = 0) => {
  const value = Number(text(node, name))
  return text(node, name) !== '' && Number.isFinite(value) ? value : otherwise
}

/** La primera secuencia del documento, venga suelta o dentro de un proyecto con carpetas. */
function findSequence(node: XmlNode): XmlNode | undefined {
  if (localName(node.name) === 'sequence' && kid(node, 'media')) return node
  for (const child of node.children) {
    const found = findSequence(child)
    if (found) return found
  }
  return undefined
}

function everyNode(node: XmlNode, visit: (node: XmlNode) => void): void {
  visit(node)
  for (const child of node.children) everyNode(child, visit)
}

function fpsOf(node: XmlNode | undefined, otherwise: number): number {
  const rate = kid(node, 'rate')
  const timebase = num(rate, 'timebase')
  return timebase > 0 ? realFps(timebase, text(rate, 'ntsc').toUpperCase() === 'TRUE') : otherwise
}

/** El valor de un parámetro de un filtro del clip (velocidad, volumen). */
function parameter(clip: XmlNode, effect: string, id: string): number | undefined {
  for (const filter of kids(clip, 'filter')) {
    const found = kid(filter, 'effect')
    if (text(found, 'effectid') !== effect) continue
    const value = Number(text(kids(found, 'parameter').find((p) => text(p, 'parameterid') === id), 'value'))
    if (Number.isFinite(value)) return value
  }
  return undefined
}

export interface Imported {
  sequence: Sequence
  /** Lo que traía el archivo y no se pudo traer. */
  skipped: string[]
}

export function readXmeml(source: string): Imported {
  // El «<!DOCTYPE xmeml>» sin definiciones es normal en estos archivos; cualquier otro DTD lo rechaza el lector.
  const root = parseXml(source.replace(/<!DOCTYPE\s+xmeml\s*>/i, ''), { maxLength: 40_000_000, maxNodes: 400_000 })
  if (localName(root.name) !== 'xmeml') throw new Error('No es un XML de Final Cut 7 (el que exportan Premiere y DaVinci).')
  const found = findSequence(root)
  if (!found) throw new Error('El XML no trae ninguna secuencia.')

  const files = new Map<string, XmlNode>()
  everyNode(root, (node) => {
    const id = node.attrs.id
    if (localName(node.name) === 'file' && id && node.children.length) files.set(id, node)
  })

  const fps = fpsOf(found, 30)
  const media = kid(found, 'media')
  const size = kid(kid(kid(media, 'video'), 'format'), 'samplecharacteristics')
  let nested = 0
  let generators = 0
  let transitions = 0

  const cutsOf = (track: XmlNode, lane: number): Cut[] => {
    const cuts: Cut[] = []
    const children = track.children
    children.forEach((clip, i) => {
      const kind = localName(clip.name)
      if (kind === 'transitionitem') transitions++
      if (kind === 'generatoritem') generators++
      if (kind !== 'clipitem' || text(clip, 'enabled').toUpperCase() === 'FALSE') return
      if (kid(clip, 'sequence')) return void nested++
      const ref = kid(clip, 'file')
      const file = ref && (ref.children.length ? ref : files.get(ref.attrs.id ?? ''))
      const url = text(file, 'pathurl')
      const path = url ? pathFromUrl(url) : text(file, 'name')
      if (!path) return void generators++

      let start = num(clip, 'start', -1)
      let end = num(clip, 'end', -1)
      const input = num(clip, 'in')
      let shift = 0
      // Pegado a una transición, el principio o el final vienen como -1: el corte queda en su mitad.
      if (start < 0) {
        const before = children[i - 1]
        if (!before || localName(before.name) !== 'transitionitem') return
        start = Math.round((num(before, 'start') + num(before, 'end')) / 2)
        shift = start - num(before, 'start')
      }
      if (end < 0) {
        const after = children[i + 1]
        if (!after || localName(after.name) !== 'transitionitem') return
        end = Math.round((num(after, 'start') + num(after, 'end')) / 2)
      }
      if (end <= start) return
      const speed = Math.abs(parameter(clip, 'timeremap', 'speed') ?? 100) / 100 || 1
      const from = ((input + shift) / fps) * speed
      const volume = parameter(clip, 'audiolevels', 'level')
      cuts.push({
        path,
        name: text(clip, 'name') || baseName(path),
        lane,
        at: start / fps,
        from,
        to: from + ((end - start) / fps) * speed,
        speed,
        volume: volume === undefined ? 1 : Math.max(0, Math.min(4, volume)),
        muted: false,
      })
    })
    return cuts
  }

  const videoTracks = kids(kid(media, 'video'), 'track').filter((t) => text(t, 'enabled').toUpperCase() !== 'FALSE')
  const video = videoTracks.flatMap((track, i) => cutsOf(track, i))
  const near = (a: number, b: number) => Math.abs(a - b) <= 1.5 / fps
  const sounding = new Set<Cut>()
  let lane = 0
  const audio: Cut[] = []
  for (const track of kids(kid(media, 'audio'), 'track')) {
    const enabled = text(track, 'enabled').toUpperCase() !== 'FALSE'
    const loose: Cut[] = []
    for (const cut of cutsOf(track, 0)) {
      // El sonido de un video ya va con su clip: aquí solo cambia su volumen.
      const picture = video.find((v) => v.path === cut.path && near(v.at, cut.at) && near(v.from / v.speed, cut.from / cut.speed))
      if (picture) {
        if (enabled && !sounding.has(picture)) {
          picture.volume = cut.volume
          sounding.add(picture)
        }
        continue
      }
      // La otra mitad de un estéreo repartido en dos pistas.
      if (audio.some((a) => a.path === cut.path && near(a.at, cut.at) && near(a.from, cut.from))) continue
      loose.push({ ...cut, muted: !enabled })
    }
    if (loose.length) {
      lane--
      audio.push(...loose.map((cut) => ({ ...cut, lane })))
    }
  }
  // Un trozo al que se le quitó el sonido en el otro programa (otros trozos del mismo archivo sí suenan) llega en silencio.
  const withSound = new Set([...sounding].map((c) => c.path))
  for (const cut of video) cut.muted = !sounding.has(cut) && withSound.has(cut.path)

  const markers = kids(found, 'marker').map((m) => ({ at: Math.max(0, num(m, 'in') / fps), name: text(m, 'name') || 'Marcador' }))
  const skipped = (
    [
      [nested, 'secuencias anidadas'],
      [generators, 'textos y generadores'],
      [transitions, 'transiciones (quedan como corte)'],
    ] as const
  ).flatMap(([count, what]) => (count ? [`${count} ${what}`] : []))

  return {
    sequence: {
      name: text(found, 'name') || 'Montaje importado',
      fps,
      width: num(size, 'width'),
      height: num(size, 'height'),
      cuts: [...video, ...audio],
      markers,
    },
    skipped,
  }
}
