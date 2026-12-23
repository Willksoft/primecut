import { timeAt, type Ramp } from '../model/ramp'
import type { Demuxed, MediaSample } from './demux'
import type { BlockCache } from './source'
import { Stretcher } from './stretch'

/** Tramo continuo del original colocado en el timeline. */
export interface Span {
  from: number
  to: number
  /** Instante del timeline donde empieza. */
  at: number
  /** Solo si no es 1. */
  speed?: number
  /** Con curva de velocidad: la tabla del clip y en qué instante del timeline empieza. */
  ramp?: Ramp & { start: number }
}

export interface QueuedFrame {
  frame: VideoFrame
  at: number
}

const EPS = 0.0005
const QUEUE = 8
const micro = (seconds: number) => Math.round(seconds * 1e6)

function hasIdr(data: Uint8Array, lengthSize: number): boolean {
  for (let i = 0; i + lengthSize < data.length; ) {
    let length = 0
    for (let k = 0; k < lengthSize; k++) length = length * 256 + data[i + k]
    if ((data[i + lengthSize] & 0x1f) === 5) return true
    i += lengthSize + length
  }
  return false
}

/**
 * Decodifica un tramo de video por adelantado. Cada tramo tiene su propio
 * decodificador, así el siguiente corte se prepara mientras suena el actual.
 */
export class VideoReader {
  readonly frames: QueuedFrame[] = []
  done = false
  error: Error | null = null

  private decoder: VideoDecoder
  private next = 0
  private last = -1
  private pumping = false
  private closed = false
  private ready: Promise<void>

  constructor(
    private media: Demuxed,
    private cache: BlockCache,
    readonly span: Span,
    /** Descodificar con el procesador: más lento, pero no depende de que la gráfica siga encendida. */
    sinGrafica = false,
  ) {
    this.decoder = new VideoDecoder({
      output: (frame) => this.accept(frame),
      error: (e) => (this.error = e),
    })
    // HEVC solo se puede con la gráfica.
    const conProcesador = sinGrafica && !/^h(ev|vc)1/.test(media.videoConfig!.codec)
    this.decoder.configure(conProcesador ? { ...media.videoConfig!, hardwareAcceleration: 'prefer-software' } : media.videoConfig!)
    this.decoder.addEventListener('dequeue', () => void this.pump())
    this.ready = this.locate()
    void this.pump()
  }

  private get h264(): boolean {
    return this.media.videoConfig!.codec.startsWith('avc')
  }

  private async isStartPoint(sample: MediaSample): Promise<boolean> {
    if (!sample.key) return false
    if (!this.h264) return true
    const description = this.media.videoConfig!.description as Uint8Array
    return hasIdr(await this.cache.bytes(sample.offset, sample.size), (description[4] & 3) + 1)
  }

  /** Busca desde qué muestra decodificar y cuál es la última necesaria. */
  private async locate(): Promise<void> {
    const samples = this.media.video
    for (let i = samples.length - 1; i >= 0; i--)
      if (samples[i].time < this.span.to - EPS) {
        this.last = i
        break
      }
    for (let i = this.last; i > 0; i--)
      if (samples[i].time <= this.span.from + EPS && (await this.isStartPoint(samples[i]))) {
        this.next = i
        return
      }
    this.next = 0
  }

  private accept(frame: VideoFrame): void {
    const time = frame.timestamp / 1e6
    const duration = (frame.duration ?? 33_333) / 1e6
    if (this.closed || time + duration <= this.span.from + EPS || time >= this.span.to - EPS) {
      frame.close()
      return
    }
    const { ramp } = this.span
    const at = ramp
      ? Math.max(this.span.at, ramp.start + timeAt(ramp, time))
      : this.span.at + Math.max(0, time - this.span.from) / (this.span.speed ?? 1)
    this.frames.push({ frame, at })
  }

  async pump(): Promise<void> {
    if (this.pumping || this.closed || this.done) return
    this.pumping = true
    try {
      await this.ready
      while (!this.closed && this.next <= this.last && this.frames.length < QUEUE && this.decoder.decodeQueueSize < QUEUE) {
        const sample = this.media.video[this.next]
        const data = await this.cache.bytes(sample.offset, sample.size)
        if (this.closed) return
        const key = sample.key && (!this.h264 || hasIdr(data, ((this.media.videoConfig!.description as Uint8Array)[4] & 3) + 1))
        this.decoder.decode(
          new EncodedVideoChunk({
            type: key ? 'key' : 'delta',
            timestamp: micro(sample.time),
            duration: micro(sample.duration),
            data,
          }),
        )
        this.next++
      }
      if (!this.closed && this.next > this.last) {
        await this.decoder.flush()
        this.done = true
      }
    } catch (e) {
      if (!this.closed) this.error = e as Error
    } finally {
      this.pumping = false
    }
  }

  close(): void {
    if (this.closed) return
    this.closed = true
    for (const queued of this.frames.splice(0)) queued.frame.close()
    if (this.decoder.state !== 'closed') this.decoder.close()
  }
}

/** Margen amplio: con el equipo ocupado leer un bloque puede tardar más de un segundo. */
const AUDIO_AHEAD = 4
/** Sonido que llegó tarde (para la autoprueba). */
export const audioStats = { late: 0, worstMs: 0 }
/** Se juntan varios bloques por fuente: menos uniones, sobre todo al remuestrear. */
const CHUNK = 0.2

/** Decodifica el audio de un tramo y lo programa con precisión de muestra en Web Audio. */
export class AudioReader {
  done = false

  private decoder: AudioDecoder
  private sources = new Set<AudioBufferSourceNode>()
  private stretched: { stretcher: Stretcher; start: number; frames: number; rate: number } | null = null
  private pending: AudioData[] = []
  private pendingSeconds = 0
  private next = 0
  private last = -1
  private pumping = false
  private closed = false

  constructor(
    private media: Demuxed,
    private cache: BlockCache,
    readonly span: Span,
    private context: AudioContext,
    private output: AudioNode,
    /** Convierte un instante del timeline al reloj de Web Audio. */
    private clockAt: (timeline: number) => number,
    private rate: number,
  ) {
    this.decoder = new AudioDecoder({
      output: (data) => this.collect(data),
      error: (e) => console.error('audio', e),
    })
    this.decoder.configure(media.audioConfig!)
    const samples = media.audio
    const first = samples.findIndex((s) => s.time + s.duration > span.from)
    // Una muestra antes: AAC solapa cada bloque con el anterior.
    this.next = first < 0 ? samples.length : Math.max(0, first - 1)
    for (let i = samples.length - 1; i >= 0; i--)
      if (samples[i].time < span.to) {
        this.last = i
        break
      }
  }

  private collect(data: AudioData): void {
    if (this.closed) {
      data.close()
      return
    }
    this.pending.push(data)
    this.pendingSeconds += data.numberOfFrames / data.sampleRate
    if (this.pendingSeconds >= CHUNK) this.schedule()
  }

  private schedule(): void {
    const chunks = this.pending.splice(0)
    this.pendingSeconds = 0
    if (!chunks.length) return

    const { numberOfChannels, sampleRate } = chunks[0]
    const frames = chunks.reduce((sum, c) => sum + c.numberOfFrames, 0)
    const sound = Array.from({ length: numberOfChannels }, () => new Float32Array(frames))
    const start = chunks[0].timestamp / 1e6
    let position = 0
    for (const data of chunks) {
      for (let channel = 0; channel < numberOfChannels; channel++)
        data.copyTo(sound[channel].subarray(position), { planeIndex: channel, format: 'f32-planar' })
      position += data.numberOfFrames
      data.close()
    }

    const speed = this.span.speed ?? 1
    if (speed === 1) return this.play(sound, sampleRate, start)
    // Con otra velocidad se estira el sonido para que la voz conserve su tono.
    this.stretched ??= { stretcher: new Stretcher(numberOfChannels, speed), start, frames: 0, rate: sampleRate }
    this.playStretched(this.stretched.stretcher.push(sound))
  }

  private playStretched(sound: Float32Array[]): void {
    const kept = this.stretched!
    // Instante del original al que corresponde lo que sale ahora.
    const start = kept.start + (kept.frames / kept.rate) * (this.span.speed ?? 1)
    kept.frames += sound[0].length
    if (sound[0].length) this.play(sound, kept.rate, start)
  }

  /** `start`: instante del original donde empieza este sonido (ya estirado, si toca). */
  private play(sound: Float32Array[], sampleRate: number, start: number): void {
    const buffer = this.context.createBuffer(sound.length, sound[0].length, sampleRate)
    sound.forEach((channel, c) => buffer.copyToChannel(channel as Float32Array<ArrayBuffer>, c))
    const speed = this.span.speed ?? 1
    const from = Math.max(start, this.span.from)
    const to = Math.min(start + buffer.duration * speed, this.span.to)
    if (to - from <= 0) return
    let when = this.clockAt(this.span.at + (from - this.span.from) / speed)
    let offset = (from - start) / speed
    let duration = (to - from) / speed
    // Si llega tarde se salta lo que ya debería haber sonado.
    const late = this.context.currentTime - when
    if (late > 0) {
      audioStats.late++
      audioStats.worstMs = Math.max(audioStats.worstMs, Math.round(late * 1000))
      when += late
      offset += late * this.rate
      duration -= late * this.rate
    }
    if (duration <= 0) return

    const source = this.context.createBufferSource()
    source.buffer = buffer
    source.playbackRate.value = this.rate
    source.connect(this.output)
    source.onended = () => this.sources.delete(source)
    source.start(when, offset, duration)
    this.sources.add(source)
  }

  async pump(now: number): Promise<void> {
    if (this.pumping || this.closed || this.done) return
    this.pumping = true
    try {
      while (!this.closed && this.next <= this.last && this.decoder.decodeQueueSize < 16) {
        const sample = this.media.audio[this.next]
        if (this.span.at + (sample.time - this.span.from) / (this.span.speed ?? 1) > now + AUDIO_AHEAD * this.rate) break
        const data = await this.cache.bytes(sample.offset, sample.size)
        if (this.closed) return
        this.decoder.decode(
          new EncodedAudioChunk({ type: 'key', timestamp: micro(sample.time), duration: micro(sample.duration), data }),
        )
        this.next++
      }
      if (!this.closed && this.next > this.last) {
        await this.decoder.flush()
        if (!this.closed) {
          this.schedule()
          if (this.stretched) this.playStretched(this.stretched.stretcher.flush())
        }
        this.done = true
      }
    } catch (e) {
      if (!this.closed) console.error('audio', e)
    } finally {
      this.pumping = false
    }
  }

  close(): void {
    this.closed = true
    for (const data of this.pending.splice(0)) data.close()
    for (const source of this.sources) source.stop()
    this.sources.clear()
    if (this.decoder.state !== 'closed') this.decoder.close()
  }
}
