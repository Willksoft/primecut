import { createFile, DataStream, MP4BoxBuffer, type Movie, type Sample } from 'mp4box'
import type { ByteSource } from './source'

export interface MediaSample {
  /** Segundos desde el primer cuadro de video (la base de tiempo de toda la app). */
  time: number
  duration: number
  offset: number
  size: number
  key: boolean
}

export interface Demuxed {
  /** En orden de decodificación. */
  video: MediaSample[]
  /** Null en archivos de solo audio. */
  videoConfig: VideoDecoderConfig | null
  audio: MediaSample[]
  audioConfig: AudioDecoderConfig | null
  duration: number
  rotation: number
  /** Tamaño tal como se ve, ya girado. */
  width: number
  height: number
  /** Instantes de todos los cuadros, ordenados. */
  frameTimes: number[]
}

export async function demux(source: ByteSource): Promise<Demuxed> {
  const file = createFile()
  let info: Movie | null = null
  file.onReady = (movie) => {
    info = movie
  }

  // mp4box indica qué posición necesita a continuación; así salta el mdat hasta el moov.
  let position = 0
  while (!info && position < source.size) {
    const bytes = await source.read(position, Math.min(source.size, position + 1024 * 1024))
    const next = file.appendBuffer(MP4BoxBuffer.fromArrayBuffer(bytes, position))
    position = next > position ? next : position + bytes.byteLength
  }
  const movie = info as Movie | null
  if (!movie) throw new Error('No es un MP4 o MOV que se pueda leer.')

  const videoTrack = movie.videoTracks[0]
  const audioTrack = movie.audioTracks[0]
  if (!videoTrack && !audioTrack) throw new Error('El archivo no tiene video ni audio.')

  const table = (id: number): { samples: MediaSample[]; start: number } => {
    const raw: Sample[] = file.getTrackSamplesInfo(id)
    // La lista de edición desplaza la pista (retardo de B-frames, relleno de AAC).
    const edits = file.getTrackById(id).edts?.elst?.entries ?? []
    let shift = 0
    for (const edit of edits) {
      if (Number(edit.media_time) === -1) shift += Number(edit.segment_duration) / movie.timescale
      else {
        shift -= Number(edit.media_time) / raw[0].timescale
        break
      }
    }
    const samples = raw.map((s) => ({
      time: s.cts / s.timescale + shift,
      duration: s.duration / s.timescale,
      offset: s.offset,
      size: s.size,
      key: s.is_sync,
    }))
    return { samples, start: samples.reduce((min, s) => Math.min(min, s.time), Infinity) }
  }

  const audio = audioTrack ? table(audioTrack.id) : null
  const video = videoTrack ? table(videoTrack.id) : { samples: [], start: audio!.start }
  const origin = video.start
  for (const s of video.samples) s.time -= origin
  for (const s of audio?.samples ?? []) s.time -= origin

  const [a, b] = videoTrack?.matrix ?? [65536, 0]
  const rotation = ((Math.round((Math.atan2(b, a) * 180) / Math.PI) % 360) + 360) % 360

  const upright = rotation % 180 === 0
  const picture = videoTrack?.video
  const last = (samples: MediaSample[]) => samples.reduce((max, s) => Math.max(max, s.time + s.duration), 0)

  return {
    width: picture ? (upright ? picture.width : picture.height) : 0,
    height: picture ? (upright ? picture.height : picture.width) : 0,
    frameTimes: video.samples.map((s) => s.time).sort((x, y) => x - y),
    video: video.samples,
    videoConfig: videoTrack
      ? {
          codec: videoTrack.codec,
          codedWidth: picture!.width,
          codedHeight: picture!.height,
          description: videoDescription(file.getTrackById(videoTrack.id)),
        }
      : null,
    audio: audio?.samples ?? [],
    audioConfig: audioTrack
      ? {
          codec: audioTrack.codec,
          sampleRate: audioTrack.audio!.sample_rate,
          numberOfChannels: audioTrack.audio!.channel_count,
          description: audioDescription(file.getTrackById(audioTrack.id)),
        }
      : null,
    duration: videoTrack ? last(video.samples) : last(audio!.samples),
    rotation,
  }
}

/** Lo que se lee de las cajas de mp4box (solo lo que hace falta para pasar la descripción del códec a WebCodecs). */
interface CodecBox {
  write(stream: DataStream): void
}
interface SampleEntry {
  avcC?: CodecBox
  hvcC?: CodecBox
  vpcC?: CodecBox
  av1C?: CodecBox
  esds?: { esd?: { descs?: { descs?: { data?: Uint8Array }[] }[] } }
  wave?: { esds?: SampleEntry['esds'] }
}
/** Una pista de mp4box (su tipo no se exporta): lo único que se usa es dónde están sus entradas de muestras. */
type Track = ReturnType<ReturnType<typeof createFile>['getTrackById']>

/** La primera entrada de muestras de una pista: mp4box la tipa de forma genérica, aquí se dice lo que de verdad trae. */
const firstEntry = (trak: Track): SampleEntry => trak.mdia.minf.stbl.stsd.entries[0] as unknown as SampleEntry

function videoDescription(trak: Track): Uint8Array {
  const entry = firstEntry(trak)
  const box = entry.avcC ?? entry.hvcC ?? entry.vpcC ?? entry.av1C
  if (!box) throw new Error('Códec de video no admitido en la vista previa.')
  const stream = new DataStream()
  box.write(stream)
  return new Uint8Array(stream.buffer, 8, stream.getPosition() - 8) // sin la cabecera de la caja
}

function audioDescription(trak: Track): Uint8Array | undefined {
  const entry = firstEntry(trak)
  const esds = entry.esds ?? entry.wave?.esds
  return esds?.esd?.descs?.[0]?.descs?.[0]?.data
}
