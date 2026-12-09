/**
 * La lista de cortes CMX 3600 (.edl): el formato más viejo y el que casi todo abre. Solo lleva una pista de video
 * y dos de sonido, sin rutas (van en comentarios) y con los tiempos del original contados desde su principio.
 */
import type { Imported } from './interchange-xml.ts'
import { baseName, cutEnd, cutLength, realFps, timebaseOf, type Cut, type Sequence, type SourceFacts } from './interchange.ts'

const two = (value: number) => String(value).padStart(2, '0')

export function timecode(frame: number, timebase: number): string {
  const f = Math.max(0, Math.round(frame))
  const seconds = Math.floor(f / timebase)
  return `${two(Math.floor(seconds / 3600))}:${two(Math.floor(seconds / 60) % 60)}:${two(seconds % 60)}:${two(f % timebase)}`
}

/** Los fotogramas de un código de tiempo; con «;» es «drop frame» (29,97 y 59,94), que se salta números. */
export function framesOf(code: string, timebase: number): number {
  const parts = code.split(/[:;.]/).map(Number)
  const [h, m, s, f] = parts
  const frames = (h * 3600 + m * 60 + s) * timebase + f
  if (!code.includes(';')) return frames
  const dropped = Math.round(timebase / 15)
  const minutes = h * 60 + m
  return frames - dropped * (minutes - Math.floor(minutes / 10))
}

/** Las horas de montaje empiezan en 01:00:00:00, como es costumbre. */
const START_HOUR = 3600

export function writeEdl(sequence: Sequence, facts: ReadonlyMap<string, SourceFacts>): { text: string; left: string[] } {
  const { timebase, ntsc } = timebaseOf(sequence.fps)
  const fps = realFps(timebase, ntsc)
  const frames = (seconds: number) => Math.round(seconds * fps)
  const lines = [`TITLE: ${sequence.name.replace(/[\r\n]+/g, ' ')}`, 'FCM: NON-DROP FRAME', '']
  let event = 0
  let over = 0
  const audioLanes = [...new Set(sequence.cuts.filter((c) => c.lane < 0).map((c) => c.lane))].sort((a, b) => b - a)

  const cuts = sequence.cuts.filter((cut) => {
    if (cut.lane > 0) over++
    else if (cut.lane < 0 && audioLanes.indexOf(cut.lane) > 1) over++
    else return true
    return false
  })

  for (const cut of cuts.sort((a, b) => a.at - b.at || b.lane - a.lane)) {
    const source = facts.get(cut.path)
    const channel = cut.lane < 0 ? (audioLanes.indexOf(cut.lane) === 0 ? 'A' : 'A2') : source?.hasAudio && !cut.muted ? 'B' : 'V'
    const record = START_HOUR * timebase + frames(cut.at)
    const long = frames(cutEnd(cut)) - frames(cut.at)
    const input = frames(cut.from)
    const out = input + Math.round(long * cut.speed)
    event++
    lines.push(
      `${String(event).padStart(3, '0')}  AX       ${channel.padEnd(5)} C        ` +
        `${timecode(input, timebase)} ${timecode(out, timebase)} ${timecode(record, timebase)} ${timecode(record + long, timebase)}`,
    )
    if (Math.abs(cut.speed - 1) > 0.001) lines.push(`M2   AX       ${(cut.speed * timebase).toFixed(1).padStart(5, '0')}                ${timecode(input, timebase)}`)
    lines.push(`* FROM CLIP NAME: ${baseName(cut.path)}`, `* SOURCE FILE: ${cut.path}`, '')
  }

  const left = over ? [`${over} clips de las pistas de encima (una EDL solo lleva una pista de video y dos de sonido)`] : []
  return { text: lines.join('\r\n'), left }
}

const EVENT = /^\s*\d+\s+(\S+)\s+(V|A|A2|A3|A4|AA|B|AA\/V|A\/V|A2\/V|NONE)\s+([CDWK]\S*)(?:\s+\d+)?\s+(\d\d[:;]\d\d[:;]\d\d[:;.]\d\d)\s+(\d\d[:;]\d\d[:;]\d\d[:;.]\d\d)\s+(\d\d[:;]\d\d[:;]\d\d[:;.]\d\d)\s+(\d\d[:;]\d\d[:;]\d\d[:;.]\d\d)\s*$/

interface Event {
  reel: string
  channel: string
  edit: string
  input: number
  out: number
  record: number
  end: number
  speed: number
  name: string
  path: string
}

/** `fps` es el del montaje: la EDL no lo dice (salvo que sea «drop frame»). */
export function readEdl(source: string, fps = 30): Imported {
  const drop = /^FCM:\s*DROP/im.test(source)
  const base = timebaseOf(drop && Math.abs(fps - 59.94) > 1 ? 29.97 : fps)
  const rate = drop ? realFps(base.timebase, true) : realFps(base.timebase, base.ntsc)
  const events: Event[] = []
  let name = 'Montaje importado'
  let transitions = 0

  for (const line of source.split(/\r?\n/)) {
    const title = /^TITLE:\s*(.+)$/.exec(line)
    if (title) name = title[1].trim()
    const found = EVENT.exec(line)
    if (found) {
      const [, reel, channel, edit, input, out, record, end] = found
      if (edit !== 'C') transitions++
      events.push({
        reel,
        channel,
        edit,
        input: framesOf(input, base.timebase),
        out: framesOf(out, base.timebase),
        record: framesOf(record, base.timebase),
        end: framesOf(end, base.timebase),
        speed: 1,
        name: '',
        path: '',
      })
      continue
    }
    const last = events.at(-1)
    if (!last) continue
    const motion = /^M2\s+\S+\s+(-?[\d.]+)/.exec(line)
    if (motion) last.speed = Math.abs(Number(motion[1])) / base.timebase || 1
    const clip = /^\*\s*(?:FROM|TO) CLIP NAME:\s*(.+)$/i.exec(line)
    if (clip) last.name = clip[1].trim()
    const file = /^\*\s*SOURCE FILE:\s*(.+)$/i.exec(line)
    if (file) last.path = file[1].trim()
  }

  // Los eventos de duración cero son la primera mitad de un fundido: no ocupan sitio.
  const real = events.filter((e) => e.end > e.record && e.channel !== 'NONE' && e.reel !== 'BL')
  if (!real.length) throw new Error('La EDL no trae ningún corte.')
  const first = Math.min(...real.map((e) => e.record))
  const zero = Math.floor(first / (base.timebase * 3600)) * base.timebase * 3600

  const cuts: Cut[] = real.map((e) => {
    const audio = e.channel === 'A' || e.channel === 'A2' || e.channel === 'A3' || e.channel === 'A4' || e.channel === 'AA'
    const path = e.path || e.name || e.reel
    const from = e.input / rate
    const long = (e.end - e.record) / rate
    return {
      path,
      name: baseName(e.name || path),
      lane: audio ? -(e.channel === 'A2' ? 2 : e.channel === 'A3' ? 3 : e.channel === 'A4' ? 4 : 1) : 0,
      at: (e.record - zero) / rate,
      from,
      to: from + long * e.speed,
      speed: e.speed,
      volume: 1,
      muted: e.channel === 'V',
    }
  })

  return {
    sequence: { name, fps: rate, width: 0, height: 0, cuts: cuts.filter((c) => cutLength(c) > 0), markers: [] },
    skipped: transitions ? [`${transitions} transiciones (quedan como corte)`] : [],
  }
}
