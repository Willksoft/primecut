import { pinAt } from '../model/puppet'
import { dressed } from './layerstyle'
import { PUPPET_ROOM, puppetWarp } from './puppetwarp'
import { keenShutter, shutterOf } from '../model/shutter'
import { filled, materialOf, seeThrough, type Material } from '../model/material'
import { refracted } from './material'
import { keying } from '../model/chroma'
import { frostOf, usesGlass } from './graphics'
import { backdropOf } from '../model/glass'
import { maskAt, titleAt } from '../model/fxanim'
import { overhang, type Mask } from '../model/mask'
import { cornersAt } from '../model/tracked'
import { drawMask } from './mask'
import { valueAt, type Envelope } from '../model/audio'
import { covers, type Geometry, type Layer, type Size, type Window } from '../model/compose'
import { filterGrade, type Applied } from '../model/fx'
import { tableOf } from '../model/luts'
import { blendOf } from '../model/blend'
import { isBasicNeutral } from '../model/color'
import { isOwn, sidesAt } from '../model/ktrans'
import { BLUR_SAMPLES, blurTimes, smearCount, smearTimes, motionParams, type Motion } from '../model/motion'
import { average } from './average'
import { blend, move, process, transition, keyOut, warpCorners, cutOut } from './gl'
import { edgeSteps } from '../model/cutout'
import { offsetAfter, sourceAfter, span as lengthOf, type Placed } from '../model/connected'
import type { Color } from '../model/color'
import type { Title } from '../model/title'
import type { Demuxed } from './demux'
import { AudioReader, VideoReader, type Span } from './readers'
import { alConectarAparato, despertar } from './salida.ts'
import type { BlockCache } from './source'
import { drawFrost, titleImage, titleKey } from './titles'
import { alCuadroHtml, faltanHtml } from './htmllayer'
import { alVolverGrafica, darPorApagada, SinGrafica, vigilarGrafica } from './grafica.ts'

/** Un video abierto y listo para decodificar, o una foto. */
export interface Asset {
  media: Demuxed
  cache: BlockCache
  image?: ImageBitmap
}

interface PlacedSpan extends Span {
  asset: Asset
}

interface SoundSpan extends PlacedSpan {
  volume: number
  envelope?: Envelope
  /** Balance de -1 a 1; sin definir, centrado. */
  pan?: number
  /** Balance que cambia: [segundos desde su inicio, balance]. */
  pans?: Envelope
  /** Pista del mezclador de la que sale (sin definir, la principal) y los graves y agudos de esa pista, en dB. */
  lane?: number
  bass?: number
  treble?: number
}

/** Lo que pasa el sonido de una pista antes del maestro: sus graves y agudos, y un medidor. */
interface Bus {
  input: GainNode
  low: BiquadFilterNode
  high: BiquadFilterNode
  meter: AnalyserNode
  data: Float32Array<ArrayBuffer>
}

/** Ganancia de cada oído para un balance de -1 a 1: el mismo reparto que usa la exportación (ver AudioRenderer.cs). */
export const balanceGains = (pan: number): [left: number, right: number] => [Math.min(1, 1 - pan), Math.min(1, 1 + pan)]

/** La máscara de una capa tal como está a esos segundos de empezar el clip. */
const maskOf = (span: LayerSpan, clock: number): Mask | undefined =>
  span.mask && span.maskMotion ? maskAt(span.mask, span.maskMotion.keys, span.maskMotion.shift + span.maskMotion.rate * clock) : span.mask

interface LayerSpan extends PlacedSpan {
  geometry: Geometry
  title?: Title
  titleAt?: number
  titleLength?: number
  color?: Color
  filter?: Applied
  effects?: Applied[]
  blend?: string
  opacity?: number
  adjust?: boolean
  fxAt?: number
  move?: Motion
  moveAt?: number
  moveLength?: number
  solid?: Layer['solid']
  lead?: number
  until?: number
  keyed?: Layer['keyed']
  smear?: boolean
  smearAmount?: number
  moveBlur?: number
  chroma?: Layer['chroma']
  cutout?: Layer['cutout']
  mask?: Layer['mask']
  maskMotion?: Layer['maskMotion']
  puppet?: Layer['puppet']
  layerStyle?: Layer['layerStyle']
  corners?: Layer['corners']
  cornerMotion?: Layer['cornerMotion']
  group?: Layer['group']
}

type Picture = VideoFrame | ImageBitmap
interface Drawn {
  span: LayerSpan
  /** Null en las capas de efectos: actúan sobre lo ya pintado. */
  source: Picture | null
  /** Quitar el fondo: el cuadro del recorte que toca a este (ver cutout.ts). */
  matte?: Picture | null
  track: number
}

/** Todo lo que el reproductor necesita saber del timeline. */
export interface Scene {
  /** Lo que se ve arriba del todo en cada momento: para avanzar cuadro a cuadro. */
  picture: Placed[]
  /** Capas visibles por pista, con la principal primero. */
  tracks: Layer[][]
  /** Transiciones y lo que se ve del otro clip mientras duran. */
  windows?: Window[]
  partners?: Layer[]
  /** Tramos ya dibujados en un video (ver prerender.ts): mientras duran se ven ellos y nada más. */
  cached?: Layer[]
  /** Todo lo que suena; puede solaparse y se mezcla. */
  sound: Placed[]
  /** Forma del cuadro del proyecto. */
  canvas: Size
  duration: number
}

/** Qué capas llevan recorte y de qué video: si cambia, los videos que se decodifican cambian. */
const mattes = (scene: Scene): string => [...scene.tracks, scene.partners ?? []].map((list) => list.map((l) => l.cutout?.matte ?? '').join('|')).join('/')

const endOf = (s: Span & { until?: number }) => s.until ?? s.at + lengthOf(s)
/** El trozo que decodifica una capa: si empieza congelada, su video entra un poco después. */
const playable = (s: LayerSpan): LayerSpan => (s.lead ? { ...s, at: s.at + s.lead, lead: 0 } : s)
const visual = (asset: Asset) => Boolean(asset.media.videoConfig || asset.image)

/** Los textos no vienen de un archivo: se dibujan al pintarlos. */
const TEXT = {
  media: { video: [], videoConfig: null, audio: [], audioConfig: null, duration: 0, rotation: 0, width: 0, height: 0, frameTimes: [] },
} as unknown as Asset

export interface PlayerStats {
  drawn: number
  /** Cuadros que llegaron tarde y se saltaron. */
  dropped: number
  /** Veces que no había cuadro listo mientras se reproducía. */
  stalls: number
}

const PREPARE_AHEAD = 3
const MAX_RATE = 4

/** Cuántas veces se vuelven a abrir los videos en un mismo cuadro antes de dar la exportación por fallida. */
const REINTENTOS = 5

/**
 * Reproduce el timeline como si fuera un solo video, aunque venga de varios archivos.
 * El reloj es el de audio.
 */
export class Player {
  time = 0
  playing = false
  /** 1, 2 o 4 al reproducir; negativo al retroceder; 0 en pausa. */
  rate = 0
  stats: PlayerStats = { drawn: 0, dropped: 0, stalls: 0 }
  /** Se llama tras pintar cada cuadro, con su instante en el timeline. */
  onDraw: (at: number) => void = () => {}

  private listeners = new Set<() => void>()
  private scene: Scene = { picture: [], tracks: [], sound: [], canvas: { width: 1920, height: 1080 }, duration: 0 }
  private spans: PlacedSpan[] = []
  private tracks: LayerSpan[][] = []
  private sounds: SoundSpan[] = []
  /** Un decodificador por tramo y pista, con clave "pista:tramo". */
  private videos = new Map<string, VideoReader>()
  private audios = new Map<number, AudioReader>()
  private gains = new Map<number, GainNode>()
  /** Un canal por pista del mezclador, con clave «pista» (0 = la principal). */
  private buses = new Map<number, Bus>()
  private masterLevel = 1
  private limiter: DynamicsCompressorNode | null = null
  /** Desvío del balance de los sonidos que no están centrados (ver `balance`). */
  private stages = new Map<number, { left: GainNode; right: GainNode; nodes: AudioNode[] }>()
  /** Fundidos y música que baja: un nodo por cada cosa que está sonando. */
  private envelopes = new Map<number, GainNode>()
  private context: AudioContext | null = null
  private master: GainNode | null = null
  private analyser: AnalyserNode | null = null
  private silenced = false
  private sink: AudioNode | null = null
  private clockStart = 0
  private timeStart = 0
  private reverseFrom = 0
  private lastDrawn: { at: number; duration: number } | null = null
  private partnerTrack = 0
  /** Lienzos de trabajo para los efectos y las transiciones. */
  private scratch = new Map<string, OffscreenCanvas>()
  /** Qué cuadros hay pintados, para no repintar lo mismo. */
  private painted = ''
  private repaint = false
  /** El montaje y el instante que se compusieron la última vez en el bucle del visor (ver tick). */
  private composedScene: Scene | null = null
  private composedTime = -1
  private shown = new Map<string, number>()
  private stalled = false
  private pending = false
  private starting = false
  private frameRequest = 0
  private timer = 0
  private canvas: HTMLCanvasElement | null = null
  /** El visor deja pasar la transparencia (para verla sobre la cuadrícula); exportar y las vistas rápidas, no. */
  private transparent = false
  private grid = false

  /** Falta algo del cuadro pedido: un video aún sin decodificar. */
  private blocked = false
  /** Falló un dibujo porque no había gráfica: hasta este momento no se vuelve a intentar. */
  private esperaGrafica = 0
  /** Qué le faltaba al último cuadro que no se pudo completar, para decirlo si la exportación se rinde. */
  private falta = ''

  /** Exportando cuadro a cuadro (ver capture): se avanza a mano, sin reloj ni sonido, y cada cuadro tiene que ser el exacto. */
  private capturing = false
  /** Al exportar falló un video con la gráfica: el resto se descodifica con el procesador. */
  private conProcesador = false

  /** El cuadro del cursor ya está pintado entero. */
  get settled(): boolean {
    return !this.pending && !this.blocked
  }

  /** Deja de escuchar los cuadros de las capas HTML (al cerrar el visor). */
  private sinHtml: () => void = () => {}
  /** Deja de escuchar a la gráfica: el aviso de que volvió y el lienzo por el que se sabe. */
  private sinAvisoGrafica: () => void = () => {}
  private sinVigilar: () => void = () => {}

  /** `offline`: no se mueve solo; solo compone el cuadro que se le pide (ver renderAt). */
  constructor(private asset: (mediaId: string) => Asset | undefined, offline = false) {
    // Llega el cuadro de una capa HTML: lo pintado con el anterior se repite.
    this.sinHtml = alCuadroHtml(() => {
      this.repaint = true
      this.pending = true
    })
    // La gráfica se apagó y volvió: el lienzo y los de trabajo están vacíos, se pinta todo de nuevo.
    this.sinAvisoGrafica = alVolverGrafica(() => {
      this.scratch.clear()
      this.painted = ''
      this.repaint = true
      this.pending = true
      // Los descodificadores que usaban la gráfica también se apagaron. En pausa los reabre el siguiente refresco.
      if (this.playing || this.capturing) this.reposition()
    })
    if (offline) return
    this.frameRequest = requestAnimationFrame(this.tick)
    // El audio no puede depender del pintado: si la ventana se atasca o se tapa, sigue sonando.
    this.timer = window.setInterval(() => {
      if (!this.playing || this.rate <= 0 || !this.scene.duration) return
      this.advance()
      this.pumpAudio()
    }, 100)
  }

  /** Avisa cuando cambian el cursor o el estado de reproducción. */
  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  private changed(): void {
    for (const listener of this.listeners) listener()
  }

  private readonly aparatos = () => {
    if (this.context) alConectarAparato(this.context)
  }

  get audioContext(): AudioContext {
    if (!this.context) {
      this.context = new AudioContext({ sampleRate: 48000 })
      navigator.mediaDevices?.addEventListener('devicechange', this.aparatos)
    }
    return this.context
  }

  /** Por aquí sale todo: se puede silenciar y medir. */
  private get out(): GainNode {
    if (!this.master) {
      const context = this.audioContext
      this.master = context.createGain()
      this.master.gain.value = this.silenced ? 0 : this.masterLevel
      this.analyser = new AnalyserNode(context, { fftSize: 1024 })
      this.analyser.connect(context.destination)
      this.routeMaster()
    }
    return this.master
  }

  /** Volumen de todo el proyecto (el «Maestro» del mezclador): con más de 1, un limitador frena los picos, como al exportar. */
  set masterVolume(value: number) {
    this.masterLevel = value
    if (this.master && !this.silenced) this.master.gain.value = value
    this.routeMaster()
  }

  private routeMaster(): void {
    if (!this.master || !this.analyser) return
    this.master.disconnect()
    // Con volumen normal el sonido pasa tal cual; solo al subirlo entra el limitador.
    if (this.masterLevel > 1) {
      this.limiter ??= new DynamicsCompressorNode(this.audioContext, { threshold: -1.5, knee: 0, ratio: 20, attack: 0.003, release: 0.1 })
      this.master.connect(this.limiter)
      this.limiter.connect(this.analyser)
    } else {
      this.limiter?.disconnect()
      this.master.connect(this.analyser)
    }
  }

  /**
   * Demo web: lo que se ve y lo que suena, para grabarlo en tiempo real (ver demo/record.ts). Devuelve el lienzo del
   * visor, una pista con todo el sonido y cómo soltarla. null sin visor.
   */
  recordingTap(): { canvas: HTMLCanvasElement; audio: MediaStream; release: () => void } | null {
    const canvas = this.canvas
    if (!(canvas instanceof HTMLCanvasElement)) return null
    const tap = this.audioContext.createMediaStreamDestination()
    const out = this.out
    out.connect(tap)
    return { canvas, audio: tap.stream, release: () => out.disconnect(tap) }
  }

  /** Nivel de lo que está sonando, o null si aún no ha sonado nada. */
  get meter(): AnalyserNode | null {
    return this.analyser
  }

  /** Calla los altavoces sin parar (al grabar voz). */
  set muted(value: boolean) {
    this.silenced = value
    if (this.master) this.master.gain.value = value ? 0 : this.masterLevel
  }

  /** La autoprueba intercala aquí su micrófono. */
  set output(node: AudioNode) {
    this.sink = node
    this.dropGains()
  }

  /** Suelta los nodos de volumen y de balance: se vuelven a armar al sonar. */
  private dropGains(): void {
    for (const gain of this.gains.values()) gain.disconnect()
    for (const { left, right, nodes } of this.stages.values()) for (const node of [left, right, ...nodes]) node.disconnect()
    for (const { input, low, high, meter } of this.buses.values()) for (const node of [input, low, high, meter]) node.disconnect()
    this.gains.clear()
    this.stages.clear()
    this.buses.clear()
  }

  /** El canal de una pista, con sus graves y agudos puestos; se arma la primera vez que suena algo de ella. */
  private bus(span: SoundSpan): AudioNode {
    const lane = span.lane ?? 0
    let bus = this.buses.get(lane)
    if (!bus) {
      const context = this.audioContext
      const input = context.createGain()
      const low = new BiquadFilterNode(context, { type: 'lowshelf', frequency: 120, gain: span.bass ?? 0 })
      const high = new BiquadFilterNode(context, { type: 'highshelf', frequency: 5000, gain: span.treble ?? 0 })
      const meter = new AnalyserNode(context, { fftSize: 512 })
      input.connect(low).connect(high)
      high.connect(meter)
      high.connect(this.sink ?? this.out)
      bus = { input, low, high, meter, data: new Float32Array(512) }
      this.buses.set(lane, bus)
    }
    return bus.input
  }

  /** Nivel de cada pista que está sonando, de 0 a 1 (el pico del último momento), para los medidores del mezclador. */
  laneLevels(): Map<number, number> {
    const levels = new Map<number, number>()
    for (const [lane, { meter, data }] of this.buses) {
      meter.getFloatTimeDomainData(data)
      let peak = 0
      for (const value of data) peak = Math.max(peak, Math.abs(value))
      levels.set(lane, Math.min(1, peak))
    }
    return levels
  }

  /** Momento del reloj de audio en que se programa un instante del timeline. */
  clockAt(timeline: number): number {
    return this.clockStart + (timeline - this.timeStart) / (this.rate || 1)
  }

  get duration(): number {
    return this.scene.duration
  }

  /**
   * Para exportar sin videos: pinta en `canvas`, a su medida, tal como se ve en el
   * visor. Va después de setTimeline.
   */
  attachOffline(canvas: OffscreenCanvas): void {
    this.canvas = canvas as unknown as HTMLCanvasElement
    this.transparent = false
    this.sinVigilar()
    this.sinVigilar = vigilarGrafica(canvas)
  }

  /**
   * Qué hay detrás de lo montado: el fondo negro del proyecto o nada (se ve la cuadrícula que pone el visor
   * por detrás). Solo cambia lo que se ve en el visor, no el proyecto ni lo que se exporta.
   */
  set backdrop(mode: 'black' | 'grid') {
    const grid = mode === 'grid'
    if (grid === this.grid) return
    this.grid = grid
    this.painted = ''
    this.repaint = true
    this.pending = true
  }

  get backdrop(): 'black' | 'grid' {
    return this.grid ? 'grid' : 'black'
  }

  /** El lienzo donde se pinta, con o sin transparencia según sea el visor o un lienzo de trabajo. */
  private surface(): CanvasRenderingContext2D | null {
    return this.canvas?.getContext('2d', { alpha: this.transparent }) ?? null
  }

  /** El fondo de detrás de todo: negro, o transparente si lo que se pide es ver la cuadrícula. */
  private backdropFill(g: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, width: number, height: number): void {
    if (this.transparent && this.grid) g.clearRect(0, 0, width, height)
    else {
      g.fillStyle = '#000'
      g.fillRect(0, 0, width, height)
    }
  }

  /** La gráfica está apagada: hasta que vuelva no se puede pintar. */
  get sinGrafica(): boolean {
    return performance.now() < this.esperaGrafica || (this.surface()?.isContextLost() ?? false)
  }

  /** Compone ese instante. Devuelve una firma: si no cambia, el cuadro es el de antes. */
  renderAt(time: number): string {
    this.time = time
    this.present()
    return this.painted
  }

  /**
   * Para exportar con videos: recorre la línea de tiempo cuadro a cuadro y compone cada uno igual que el visor
   * (recortes de persona, cristal, mezclas, desenfoque de movimiento…), sin reloj ni sonido. Espera a que cada video
   * entregue el cuadro que toca y llama a `each` con el número y la firma del cuadro (si no cambia, es el de antes).
   * Devuelve false si `cancelled` pidió parar. Va después de setTimeline y attachOffline.
   */
  async capture(fps: number, count: number, each: (n: number, signature: string) => Promise<void>, cancelled: () => boolean, start = 0): Promise<boolean> {
    this.capturing = true
    try {
      this.time = start
      this.painted = ''
      this.repaint = true
      this.reposition()
      for (let n = 0; n < count; n++) {
        if (cancelled()) return false
        this.time = start + n / fps
        this.ensure()
        let intentos = 0
        for (let end = performance.now() + 30_000; ; ) {
          for (const reader of this.videos.values()) void reader.pump()
          this.present()
          if (!this.blocked) break
          const failed = [...this.videos.values()].find((r) => r.error)
          if (failed || performance.now() > end) {
            // Si la gráfica se reinició, sus descodificadores mueren con ella: se abren otra vez y se sigue en este cuadro.
            if (++intentos > REINTENTOS) throw new Error(failed?.error ? `No se pudo leer un video: ${failed.error.message}` : `El cuadro ${n + 1} no se pudo completar: faltó ${this.falta}.`)
            console.warn(`Exportar: el cuadro de ${this.time.toFixed(3)} s espera ${failed?.error ? failed.error.message : this.falta}; intento ${intentos}.`)
            await new Promise((resolve) => setTimeout(resolve, 1000 * intentos))
            if (cancelled()) return false
            this.conProcesador = true
            this.reposition()
            end = performance.now() + 30_000
          }
          await new Promise((resolve) => setTimeout(resolve, 1))
        }
        await each(n, this.painted)
      }
      return true
    } finally {
      this.capturing = false
      this.closeVideo()
    }
  }

  attach(canvas: HTMLCanvasElement | null): void {
    this.canvas = canvas
    this.transparent = Boolean(canvas)
    this.sinVigilar()
    this.sinVigilar = canvas ? vigilarGrafica(canvas) : () => {}
    this.resizeCanvas()
    this.seek(this.time)
  }

  /** Vuelve a montar todo: cambió el archivo de algún video. */
  refresh(): void {
    const scene = this.scene
    this.scene = { ...scene, picture: [], tracks: [], sound: [], duration: -1 }
    this.setTimeline(scene)
  }

  setTimeline(scene: Scene): void {
    const same = (a: Placed[], b: Placed[]) =>
      a.length === b.length &&
      a.every(
        (p, i) =>
          p.mediaId === b[i].mediaId && p.from === b[i].from && p.to === b[i].to && p.at === b[i].at && p.speed === b[i].speed && (p.lane ?? 0) === (b[i].lane ?? 0) &&
          // Con la misma duración, la curva puede repartirse de otra forma.
          (p.ramp?.time[48] ?? 0) === (b[i].ramp?.time[48] ?? 0),
      )
    const old = this.scene
    const sameCut =
      scene.duration === old.duration &&
      same(scene.picture, old.picture) &&
      same(scene.sound, old.sound) &&
      scene.tracks.length === old.tracks.length &&
      scene.tracks.every((list, t) => same(list as unknown as Placed[], old.tracks[t] as unknown as Placed[])) &&
      same((scene.partners ?? []) as unknown as Placed[], (old.partners ?? []) as unknown as Placed[]) &&
      same((scene.cached ?? []) as unknown as Placed[], (old.cached ?? []) as unknown as Placed[]) &&
      // Al quitar o poner el fondo hay que abrir (o cerrar) el video del recorte.
      mattes(scene) === mattes(old)
    this.scene = scene

    if (sameCut) {
      // Solo cambió el volumen, su curva o el encuadre: se ajusta sin interrumpir.
      let n = 0
      for (const item of scene.sound) {
        if (!this.asset(item.mediaId)?.media.audioConfig) continue
        this.sounds[n].volume = item.volume
        this.sounds[n].pan = item.pan
        this.sounds[n].pans = item.pans
        Object.assign(this.sounds[n], { lane: item.lane, bass: item.bass, treble: item.treble })
        const bus = this.buses.get(item.lane ?? 0)
        if (bus) {
          bus.low.gain.value = item.bass ?? 0
          bus.high.gain.value = item.treble ?? 0
        }
        const gain = this.gains.get(n)
        if (gain) {
          gain.gain.value = item.volume
          this.balance(n, gain, item.pan ?? 0)
        }
        const changed = JSON.stringify(this.sounds[n].envelope) !== JSON.stringify(item.envelope)
        this.sounds[n].envelope = item.envelope
        const node = this.envelopes.get(n)
        if (node && changed) this.automate(node, this.sounds[n])
        n++
      }
      ;[...scene.tracks, scene.partners ?? [], scene.cached ?? []].forEach((list, t) => {
        let i = 0
        for (const layer of list) {
          const span = this.tracks[t]?.[i]
          if (span && span.at === layer.at && (layer.title || layer.adjust || this.asset(layer.mediaId))) {
            span.geometry = layer.geometry
            span.title = layer.title
            span.titleAt = layer.titleAt
            span.titleLength = layer.titleLength
            span.color = layer.color
            span.filter = layer.filter
            span.effects = layer.effects
            span.fxAt = layer.fxAt
            span.move = layer.move
            span.solid = layer.solid
            span.moveAt = layer.moveAt
            span.moveLength = layer.moveLength
            span.blend = layer.blend
            span.opacity = layer.opacity
            span.keyed = layer.keyed
            span.smear = layer.smear
            span.smearAmount = layer.smearAmount
            span.moveBlur = layer.moveBlur
            span.chroma = layer.chroma
            span.cutout = layer.cutout
            span.mask = layer.mask
            span.maskMotion = layer.maskMotion
            span.puppet = layer.puppet
            span.layerStyle = layer.layerStyle
            span.corners = layer.corners
            span.cornerMotion = layer.cornerMotion
            span.group = layer.group
            i++
          }
        }
      })
      this.resizeCanvas()
      this.repaint = true
      return
    }

    const spans = <T extends Placed | Layer>(list: T[]) =>
      list.flatMap((p) => {
        const asset = this.asset(p.mediaId)
        return asset ? [{ ...p, asset }] : []
      })
    this.pause()
    this.closeVideo()
    this.dropGains()
    this.spans = spans(scene.picture).filter((p) => visual(p.asset))
    // Las dos últimas pistas son la de las transiciones y la de los tramos prerenderizados.
    this.partnerTrack = scene.tracks.length
    this.tracks = [...scene.tracks, scene.partners ?? [], scene.cached ?? []].map((list) =>
      list.flatMap((p) => {
        const asset = p.title || p.adjust ? TEXT : this.asset(p.mediaId)
        return asset && (p.title || p.adjust || visual(asset)) ? [{ ...p, asset }] : []
      }),
    )
    this.sounds = spans(scene.sound).filter((p) => p.asset.media.audioConfig)
    this.painted = ''
    this.resizeCanvas()
    if (this.spans.length === 0 && !this.tracks.some((t) => t.length)) this.clear()
    this.seek(Math.min(this.time, this.duration))
  }

  async play(rate = 1): Promise<void> {
    if (this.starting || this.duration === 0) return
    if (this.playing) {
      if (this.rate === rate) return
      this.pause()
    }
    this.starting = true
    try {
      this.rate = rate
      if (rate > 0 && this.time >= this.duration - 0.05) {
        this.time = 0
        this.pending = true
      }
      if (rate < 0) {
        this.reverseFrom = performance.now()
        this.timeStart = this.time
        this.playing = true
        return
      }
      await despertar(this.audioContext)
      if (this.pending) this.reposition()
      // Se espera al primer cuadro de cada capa para no arrancar con un tirón.
      this.ensure()
      const first = this.visible().flatMap(({ key }) => [this.videos.get(key), this.videos.get(`${key}:m`)].filter((r): r is VideoReader => Boolean(r)))
      while (first.some((r) => r.frames.length === 0 && !r.done && !r.error)) {
        for (const reader of first) void reader.pump()
        await new Promise((resolve) => setTimeout(resolve, 5))
        const alive = new Set(this.videos.values())
        if (first.some((r) => !alive.has(r))) return // se editó o se movió el cursor mientras
      }
      this.timeStart = this.time
      this.clockStart = this.audioContext.currentTime + 0.12
      this.playing = true
      this.stalled = false
    } finally {
      this.starting = false
      if (!this.playing) this.rate = 0
      this.changed()
    }
  }

  pause(): void {
    if (!this.playing) return
    if (this.rate < 0) this.pending = true
    this.playing = false
    this.rate = 0
    this.closeAudio()
    this.changed()
  }

  toggle(): void {
    if (this.playing) this.pause()
    else void this.play()
  }

  /** Tecla L: reproducir; repetida, más rápido. */
  forward(): void {
    void this.play(this.playing && this.rate > 0 ? Math.min(MAX_RATE, this.rate * 2) : 1)
  }

  /** Tecla J: retroceder; repetida, más rápido. */
  backward(): void {
    void this.play(this.playing && this.rate < 0 ? Math.max(-MAX_RATE, this.rate * 2) : -1)
  }

  seek(time: number): void {
    const resume = this.playing && this.rate > 0 ? this.rate : 0
    this.pause()
    this.time = Math.max(0, Math.min(time, this.duration))
    this.pending = true
    this.changed()
    if (resume) void this.play(resume)
  }

  /** Avanza o retrocede cuadros respetando los tiempos reales (fps variable). */
  /** Fotogramas por segundo del proyecto; 0 = los del video. */
  frameRate = 0

  step(frames: number): void {
    this.pause()
    if (this.frameRate) return this.seek(this.time + frames / this.frameRate + 0.0001)
    // Sin video que recorrer (fotos), pasos de un cuadro a 30.
    const nudge = () => this.seek(this.time + frames / 30 + 0.0001)
    if (this.spans.length === 0) return this.duration ? nudge() : undefined
    let index = this.spanAt(this.time)
    // Dentro de un hueco, o cruzando uno, se avanza igual.
    const current = this.spans[index]
    const previous = this.spans[index - 1]
    const next = this.time + frames / 30
    const inGap = this.time < current.at - 0.002
    const intoGap =
      (frames > 0 && next >= endOf(current) && this.spans[index + 1] && this.spans[index + 1].at > endOf(current) + 0.002) ||
      (frames < 0 && next < current.at && current.at > (previous ? endOf(previous) : 0) + 0.002)
    if (inGap || intoGap) return this.seek(next + 0.0001)
    let source = sourceAfter(current, this.time - current.at)
    const direction = Math.sign(frames)
    for (let n = 0; n < Math.abs(frames); n++) {
      const span = this.spans[index]
      const times = span.asset.media.frameTimes
      if (!times.length) return nudge()
      const current = firstAfter(times, source + 0.0005) - 1
      const next = times[current + direction]
      if (direction > 0 && (next === undefined || next >= span.to - 0.0005)) {
        if (index === this.spans.length - 1) break
        source = this.spans[++index].from
      } else if (direction < 0 && (next === undefined || times[current] <= span.from + 0.0005)) {
        if (index === 0) break
        const previous = this.spans[--index]
        const list = previous.asset.media.frameTimes
        source = list.length ? list[firstAfter(list, previous.to - 0.0005) - 1] : previous.from
      } else {
        source = next
      }
    }
    const span = this.spans[index]
    this.seek(span.at + Math.max(0, offsetAfter(span, source)) + 0.0001)
  }

  dispose(): void {
    this.sinHtml()
    this.sinAvisoGrafica()
    this.sinVigilar()
    cancelAnimationFrame(this.frameRequest)
    clearInterval(this.timer)
    this.closeAudio()
    this.closeVideo()
    navigator.mediaDevices?.removeEventListener('devicechange', this.aparatos)
    void this.context?.close()
    this.context = null
    this.master = this.analyser = null
  }

  private spanAt(time: number): number {
    const i = this.spans.findIndex((s) => time < endOf(s) - 0.0005)
    return i < 0 ? this.spans.length - 1 : i
  }

  /** El instante a pintar: en el último momento se sigue viendo el último cuadro. */
  private get viewing(): number {
    return Math.min(this.time, this.duration - 0.001)
  }

  /** Hasta cuándo dura el tramo prerenderizado que hay en ese instante; null si no hay ninguno. */
  private cachedUntil(time: number): number | null {
    const span = this.tracks[this.partnerTrack + 1]?.find((s) => time >= s.at - 0.002 && time < endOf(s) - 0.002)
    return span ? endOf(span) : null
  }

  /** Un tramo empezado a mitad, en ese instante del timeline. */
  private startedAt(span: LayerSpan, time: number): LayerSpan {
    const video = playable(span)
    const skip = Math.min(Math.max(0, time - video.at), lengthOf(video) - 0.001)
    return { ...video, from: sourceAfter(video, skip), at: video.at + skip }
  }

  /** Las capas que se ven ahora, de abajo arriba. */
  private visible(): { key: string; span: LayerSpan }[] {
    const time = this.viewing
    // Un tramo prerenderizado ya lleva dibujado todo lo demás.
    if (this.cachedUntil(time) !== null) {
      const track = this.partnerTrack + 1
      const index = this.tracks[track].findIndex((s) => time < endOf(s) - 0.002)
      return [{ key: `${track}:${index}`, span: this.tracks[track][index] }]
    }
    return this.tracks.flatMap((list, track) => {
      const index = list.findIndex((s) => time < endOf(s) - 0.0005)
      const span = list[index]
      return span && time >= span.at - 0.002 ? [{ key: `${track}:${index}`, span }] : []
    })
  }

  private reader(span: PlacedSpan): VideoReader {
    return new VideoReader(span.asset.media, span.asset.cache, span, this.conProcesador)
  }

  /** Mantiene decodificando, en cada pista, el tramo actual y los que empiezan pronto. */
  private ensure(): void {
    const time = this.viewing
    const ahead = PREPARE_AHEAD * (this.rate || 1)
    const wanted = new Map<string, LayerSpan>()
    const until = this.cachedUntil(time)
    this.tracks.forEach((list, track) => {
      const cached = track > this.partnerTrack
      // Durante un tramo prerenderizado, las demás pistas solo se preparan para cuando acabe.
      const from = cached || until === null ? time : until
      if (from - time > ahead) return
      const index = list.findIndex((s) => from < endOf(s) - 0.0005)
      if (index < 0) return
      // Con cortes muy seguidos hay que preparar hasta tres.
      for (let i = index; i <= index + 2 && i < list.length; i++) {
        // Lo que empieza dentro de un tramo prerenderizado no hace falta abrirlo hasta que acabe.
        if (!cached && list[i].at >= from && this.cachedUntil(list[i].at) !== null) continue
        const soon = list[i].at - time < ahead
        // La principal siempre tiene listo el siguiente; las demás, solo cuando se acerca.
        if (!soon && (track > 0 || i > index + 1)) break
        if (!list[i].asset.image && !list[i].title && !list[i].adjust) wanted.set(`${track}:${i}`, from > time && list[i].at < from ? this.startedAt(list[i], from) : playable(list[i]))
      }
    })
    for (const [key, reader] of this.videos)
      if (!wanted.has(key.replace(/:m$/, ''))) {
        reader.close()
        this.videos.delete(key)
      }
    for (const [key, span] of wanted)
      if (!this.videos.has(key)) {
        this.videos.set(key, this.reader(span))
        this.startMatte(key, span)
      }
  }

  /** El video (o la foto) en gris con el recorte de una capa a la que se le quita el fondo, si ya está abierto. */
  private matteAsset(span: LayerSpan): Asset | undefined {
    const asset = span.cutout ? this.asset(span.cutout.matte) : undefined
    return asset?.media.videoConfig || asset?.image ? asset : undefined
  }

  /** Decodifica el recorte junto a la imagen, con los mismos tiempos: así cada cuadro tiene el suyo. */
  private startMatte(key: string, span: LayerSpan): void {
    const asset = this.matteAsset(span)
    // El recorte de una foto es otra foto: no hay nada que decodificar.
    if (asset?.media.videoConfig && !this.videos.has(`${key}:m`)) this.videos.set(`${key}:m`, this.reader({ ...span, asset }))
  }

  private closeVideo(): void {
    for (const reader of this.videos.values()) reader.close()
    this.videos.clear()
  }

  private closeAudio(): void {
    for (const reader of this.audios.values()) reader.close()
    this.audios.clear()
    for (const node of this.envelopes.values()) node.disconnect()
    this.envelopes.clear()
  }

  /** Programa en el reloj de audio la curva de volumen desde el cursor. */
  private automate(node: GainNode, span: SoundSpan): void {
    const now = this.audioContext.currentTime
    node.gain.cancelScheduledValues(0)
    const envelope = span.envelope
    if (!envelope?.length) {
      node.gain.setValueAtTime(1, now)
      return
    }
    const from = Math.max(span.at, this.time)
    node.gain.setValueAtTime(valueAt(envelope, from - span.at), Math.max(now, this.clockAt(from)))
    for (const [time, gain] of envelope)
      if (span.at + time > from + 0.001) node.gain.linearRampToValueAtTime(gain, Math.max(now, this.clockAt(span.at + time)))
  }

  private gain(index: number): GainNode {
    let gain = this.gains.get(index)
    if (!gain) {
      gain = this.audioContext.createGain()
      gain.gain.value = this.sounds[index].volume
      gain.connect(this.bus(this.sounds[index]))
      this.gains.set(index, gain)
      this.balance(index, gain, this.sounds[index].pan ?? 0)
    }
    return gain
  }

  /**
   * Reparte el sonido entre los dos oídos. Solo se arma el desvío cuando hace falta; al volver al centro se deja con
   * las dos ganancias a 1. El sonido de un solo canal se copia a los dos antes de repartir.
   */
  private balance(index: number, gain: GainNode, pan: number): void {
    const span = this.sounds[index]
    const pans = span.pans?.length ? span.pans : undefined
    let stage = this.stages.get(index)
    if (!stage) {
      if (!pan && !pans) return
      const context = this.audioContext
      gain.channelCount = 2
      gain.channelCountMode = 'explicit'
      gain.channelInterpretation = 'speakers'
      const split = context.createChannelSplitter(2)
      const merge = context.createChannelMerger(2)
      const left = context.createGain()
      const right = context.createGain()
      gain.disconnect()
      gain.connect(split)
      split.connect(left, 0)
      split.connect(right, 1)
      left.connect(merge, 0, 0)
      right.connect(merge, 0, 1)
      merge.connect(this.bus(this.sounds[index]))
      stage = { left, right, nodes: [split, merge] }
      this.stages.set(index, stage)
    }
    const now = this.audioContext.currentTime
    const from = Math.max(span.at, this.time)
    const start = balanceGains(pans ? valueAt(pans, from - span.at) : pan)
    ;[stage.left, stage.right].forEach(({ gain: ear }, n) => {
      ear.cancelScheduledValues(0)
      ear.setValueAtTime(start[n], now)
      if (!pans) return
      ear.setValueAtTime(start[n], Math.max(now, this.clockAt(from)))
      for (const [time, at] of pans)
        if (span.at + time > from + 0.001) ear.linearRampToValueAtTime(balanceGains(at)[n], Math.max(now, this.clockAt(span.at + time)))
    })
  }

  private pumpAudio(): void {
    // Todo lo que suena pronto, en cualquier pista: pueden ser varios a la vez.
    const soon = this.time + 4 * this.rate
    for (let i = 0; i < this.sounds.length; i++) {
      const span = this.sounds[i]
      if (span.at > soon || endOf(span) <= this.time + 0.005) continue
      let reader = this.audios.get(i)
      if (!reader) {
        const skip = Math.max(0, this.time - span.at)
        const envelope = this.audioContext.createGain()
        envelope.connect(this.gain(i))
        this.automate(envelope, span)
        if (span.pans) this.balance(i, this.gain(i), 0)
        this.envelopes.set(i, envelope)
        reader = new AudioReader(
          span.asset.media,
          span.asset.cache,
          { from: sourceAfter(span, skip), to: span.to, at: span.at + skip, speed: span.speed },
          this.audioContext,
          envelope,
          (timeline) => this.clockAt(timeline),
          this.rate,
        )
        this.audios.set(i, reader)
      }
      void reader.pump(this.time)
    }
  }

  private tick = (): void => {
    this.frameRequest = requestAnimationFrame(this.tick)
    if (!this.scene.duration) return

    if (this.playing && this.rate > 0) {
      this.advance()
      this.changed()
    } else if (this.playing) {
      // Hacia atrás no se puede decodificar seguido: se salta cuadro a cuadro tan rápido como se pueda.
      const elapsed = (performance.now() - this.reverseFrom) / 1000
      this.time = Math.max(0, this.timeStart + elapsed * this.rate)
      this.pending = true
      this.changed()
    }
    const forward = this.playing && this.rate > 0

    // Mientras el anterior no entregue imagen no se cancela: así el arrastre va refrescando.
    const busy = [...this.videos.values()].some((r) => r.frames.length === 0 && !r.done && !r.error)
    if (this.pending && !forward && !busy && !this.starting) this.reposition()

    if (forward) {
      this.ensure()
      this.pumpAudio()
    }
    for (const reader of this.videos.values()) void reader.pump()
    // En pausa, con el mismo montaje, el mismo instante y nada pendiente ni videos abiertos, el cuadro es el de antes:
    // no se recalcula la firma de todas las capas 60 veces por segundo (con un proyecto grande eran casi dos núcleos
    // sin hacer nada, también en el pintor sin ventana). Lo que cambia el cuadro pasa por aquí: buscar marca
    // «pending», editar o el tamaño marcan «repaint», y las letras y fotos que llegan cambian el montaje (refresh).
    const idle = !this.playing && !this.pending && !this.repaint && !this.blocked && this.videos.size === 0 && this.scene === this.composedScene && this.time === this.composedTime
    if (!idle) {
      this.present()
      this.composedScene = this.scene
      this.composedTime = this.time
    }

    if (forward && this.time >= this.duration) this.pause()
    else if (this.playing && this.rate < 0 && this.time <= 0) this.pause()
  }

  /** Pone el cursor donde va el reloj de audio. */
  private advance(): void {
    // El sonido sale un poco después de programarse: la imagen lo espera.
    const heard = this.audioContext.currentTime - (this.audioContext.outputLatency ?? 0)
    this.time = Math.min(this.duration, this.timeStart + Math.max(0, heard - this.clockStart) * this.rate)
  }

  /** Decodifica desde el instante pedido. */
  private reposition(): void {
    this.pending = false
    this.lastDrawn = null
    this.painted = ''
    this.closeVideo()
    const time = this.viewing
    const backwards = this.playing && this.rate < 0
    const until = this.cachedUntil(time)
    this.tracks.forEach((list, track) => {
      const cached = track > this.partnerTrack
      const from = cached || until === null ? time : until
      if (from - time > PREPARE_AHEAD) return
      const index = list.findIndex((s) => from < endOf(s) - 0.0005)
      const span = list[index]
      if (!span || (track > 0 && span.at > time + PREPARE_AHEAD)) return
      if (!span.asset.image && !span.title && !span.adjust) {
        const started = this.startedAt(span, from)
        this.videos.set(`${track}:${index}`, this.reader(started))
        this.startMatte(`${track}:${index}`, started)
      }
      const next = list[index + 1]
      if (next && !next.asset.image && !next.title && !next.adjust && !backwards && (cached || this.cachedUntil(next.at) === null) && (track === 0 || next.at - time < PREPARE_AHEAD)) {
        this.videos.set(`${track}:${index + 1}`, this.reader(playable(next)))
        this.startMatte(`${track}:${index + 1}`, playable(next))
      }
    })
  }

  private present(): void {
    try {
      this.compose()
    } catch (e) {
      if (!(e instanceof SinGrafica)) throw e
      this.falta = 'la gráfica (al dibujar)'
      // El cuadro quedó a medias: se limpia el lienzo y se repite dentro de un momento.
      this.esperaGrafica = performance.now() + 500
      this.blocked = true
      this.surface()?.reset()
      darPorApagada()
    }
  }

  private compose(): void {
    // Lo pintado ahora se perdería: se espera a que la gráfica vuelva.
    if (this.sinGrafica) {
      if (this.surface()?.isContextLost()) this.falta = 'la gráfica (el lienzo)'
      this.blocked = true
      return
    }
    // Al exportar se avanza como al reproducir, pero sin dibujar «ligero» y sin dar por buenos cuadros que aún no llegaron.
    const forward = (this.playing && this.rate > 0) || this.capturing
    const layers: Drawn[] = []
    let waiting = false
    let signature = ''
    let top: { at: number; duration: number } | null = null
    let starved = false
    const htmlAntes = faltanHtml()

    for (const { key, span } of this.visible()) {
      const track = Number(key.split(':')[0])
      // El otro clip de una transición enseña su primer cuadro aunque aún no le toque.
      const partner = track === this.partnerTrack
      if (span.adjust) {
        layers.push({ span, track, source: null })
        signature += `${key};`
        continue
      }
      if (span.title) {
        const full = this.canvas ?? this.scene.canvas
        // Un texto animado cambia con el instante; uno quieto, no.
        const moment = { time: (span.titleAt ?? 0) + Math.max(0, this.viewing - span.at), length: span.titleLength ?? 0 }
        // Mientras reproduce, las piezas se dibujan más ligeras (más pequeñas y sin estela): a tamaño
        // completo tardan más que un cuadro y la imagen se queda por detrás del sonido. En pausa y al
        // exportar salen enteras. Las escritas con código, o con el desenfoque puesto a mano, conservan
        // una estela de pocos instantes: sin ella lo que corre se ve a saltos.
        const light = forward && !this.capturing && span.title.graphic
        const size = light ? { width: Math.round(full.width / 3) * 2, height: Math.round(full.height / 3) * 2 } : full
        const trail = light && keenShutter(span.title.graphic!) && shutterOf(span.title.graphic!) > 0
        const title = light ? { ...span.title, graphic: { ...span.title.graphic!, ...(trail ? { draft: true } : { blur: false }) } } : span.title
        layers.push({ span, track, source: titleImage(title, size, moment) })
        signature += `${key}:${titleKey(title, size, moment)};`
        continue
      }
      if (span.asset.image) {
        layers.push({ span, track, source: span.asset.image, matte: span.cutout ? (this.matteAsset(span)?.image ?? null) : null })
        signature += `${key};`
        continue
      }
      const reader = this.videos.get(key)
      if (!reader) {
        waiting = true
        continue
      }
      const queue = reader.frames
      while (forward && queue.length > 1 && queue[1].at <= this.time + 0.004) {
        const skipped = queue.shift()!
        skipped.frame.close()
        if (skipped.at !== this.shown.get(key)) this.stats.dropped++
      }
      const head = queue[0]
      // Al exportar, el cuadro que toca se sabe cuando ya llegó el siguiente (o no hay más): si no, saldría uno viejo.
      if (this.capturing && queue.length < 2 && !reader.done && !reader.error) {
        waiting = true
        continue
      }
      // Hacia atrás el cursor ya se movió cuando llega el cuadro: se pinta igualmente.
      if (!head || (!partner && this.rate >= 0 && head.at > this.time + 0.004)) {
        if (!reader.done) waiting = true
        if (!queue.length && !reader.done) starved = true
        continue
      }
      // Quitar el fondo: el cuadro del recorte que toca a este (mismos tiempos, otro decodificador).
      let matte: Picture | null = null
      let matteAt = -1
      if (span.cutout && this.matteAsset(span)?.media.videoConfig) {
        const reader2 = this.videos.get(`${key}:m`)
        if (!reader2) {
          waiting = true
          continue
        }
        const queue2 = reader2.frames
        while (forward && queue2.length > 1 && queue2[1].at <= this.time + 0.004) queue2.shift()!.frame.close()
        const head2 = queue2[0]
        if (this.capturing && queue2.length < 2 && !reader2.done && !reader2.error) {
          waiting = true
          continue
        }
        if (!head2 || (!partner && this.rate >= 0 && head2.at > this.time + 0.004)) {
          if (!reader2.done) waiting = true
          if (!queue2.length && !reader2.done) starved = true
          continue
        }
        matte = head2.frame
        matteAt = head2.at
      }
      layers.push({ span, track, source: head.frame, matte })
      signature += `${key}@${head.at}${matte ? `m${matteAt}` : ''};`
      this.shown.set(key, head.at)
      if (!partner) top = { at: head.at, duration: (head.frame.duration ?? 33_333) / 1e6 / (span.speed ?? 1) }
    }

    // Las capas con fotogramas clave van donde les toque en este instante.
    for (const layer of layers) {
      const { span } = layer
      if (!span.keyed) continue
      const now = span.keyed(Math.max(0, this.viewing - span.at))
      layer.span = { ...span, geometry: now.geometry, opacity: now.opacity }
      signature += JSON.stringify([now.geometry, now.opacity])
    }

    const mix = this.mixing()
    if (mix) signature += `mix:${mix.id}:${mix.progress.toFixed(4)};`
    for (const { span } of layers) {
      if (span.filter || span.effects) signature += JSON.stringify([span.filter, span.effects, this.viewing.toFixed(3)])
      if (span.color) signature += JSON.stringify(span.color)
      if (span.chroma) signature += JSON.stringify(span.chroma)
      if (span.cutout) signature += JSON.stringify(span.cutout)
      if (span.mask) signature += JSON.stringify(span.mask)
      if (span.maskMotion) signature += `mask:${this.viewing.toFixed(3)};`
      if (span.corners) signature += span.corners.join()
      if (span.cornerMotion) signature += `esquinas:${this.viewing.toFixed(3)};`
      if (span.puppet) signature += JSON.stringify(span.puppet) + this.viewing.toFixed(3)
      if (span.layerStyle) signature += JSON.stringify(span.layerStyle)
      if (span.move) signature += JSON.stringify([span.move, this.viewing.toFixed(3)])
      if (span.solid) signature += `3d:${this.viewing.toFixed(3)};`
      if (span.blend || span.opacity !== undefined) signature += `${span.blend}:${span.opacity};`
    }

    // Al exportar, una capa HTML a la que aún le falta su cuadro espera como un video.
    if (waiting) this.falta = 'un video'
    if (this.capturing && faltanHtml() !== htmlAntes) {
      waiting = true
      this.falta = 'una capa HTML'
    }
    this.blocked = waiting
    if (waiting) {
      // Se deja lo anterior en pantalla hasta que estén todas las capas.
      const last = this.lastDrawn
      if (forward && starved && !this.stalled && last && last.at >= 0 && this.time > last.at + last.duration * 1.5) {
        this.stats.stalls++
        this.stalled = true
      }
      return
    }
    // Un hueco también es una imagen distinta (negro): no puede confundirse con "nada pintado".
    if (!layers.length && !mix) signature = 'gap'
    if (signature === this.painted && !this.repaint) return
    this.painted = signature
    this.repaint = false
    if (!layers.length && !mix) {
      this.clear()
      this.lastDrawn = { at: -1, duration: 0 }
      return
    }
    this.paint(layers, mix)
    this.stats.drawn++
    this.stalled = false
    this.lastDrawn = top
    if (top) this.onDraw(top.at)
  }

  /** La transición que se ve ahora, si hay alguna. */
  private mixing(): (Window & { progress: number }) | null {
    const time = this.viewing
    if (this.cachedUntil(time) !== null) return null
    const window = this.scene.windows?.find((w) => time >= w.at - 0.002 && time < w.at + w.duration - 0.002)
    return window ? { ...window, progress: Math.max(0, Math.min(1, (time - window.at) / window.duration)) } : null
  }

  private work(name: string, width: number, height: number): OffscreenCanvasRenderingContext2D {
    let canvas = this.scratch.get(name)
    if (!canvas) this.scratch.set(name, (canvas = new OffscreenCanvas(width, height)))
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
    }
    const g = canvas.getContext('2d')!
    // Borra también transformaciones o recortes que dejara un pintado a medias.
    g.reset()
    return g
  }

  private paint(layers: Drawn[], mix: (Window & { progress: number }) | null): void {
    const canvas = this.canvas
    const g = this.surface()
    if (!canvas || !g) return
    // Si un cuadro falló a medias, que no deje descuadrados los siguientes.
    g.reset()
    const { width, height } = canvas
    let over = layers.filter((l) => l.track !== this.partnerTrack)
    if (mix) {
      const main = layers.find((l) => l.track === 0)
      const other = layers.find((l) => l.track === this.partnerTrack)
      // Antes del corte la principal enseña el que sale; después, el que entra.
      const before = this.viewing < mix.cut - 0.002
      const side = (name: string, layer: Drawn | undefined) => {
        const board = this.work(name, width, height)
        board.fillStyle = '#000'
        board.fillRect(0, 0, width, height)
        if (layer) this.draw(board, layer, width, height)
        return board.canvas
      }
      const leaving = side('a', before ? main : other)
      const entering = side('b', before ? other : main)
      if (isOwn(mix.id)) {
        // Cada lado se transforma y el que entra va encima del que sale.
        const sides = sidesAt(mix.id, mix.progress)
        g.fillStyle = '#000'
        g.fillRect(0, 0, width, height)
        g.drawImage(move(leaving, width, height, sides.a), 0, 0)
        g.drawImage(move(entering, width, height, sides.b), 0, 0)
      } else g.drawImage(transition(leaving, entering, width, height, mix.id, mix.progress), 0, 0)
      over = over.filter((l) => l.track !== 0)
    } else {
      const first = over[0]
      // El fondo negro solo hace falta si lo de abajo no llena el cuadro.
      if (!first || !covers(first.span.geometry) || first.span.asset.image || first.span.title || first.span.chroma || first.span.cutout || first.span.mask || first.span.corners || first.span.cornerMotion || first.span.layerStyle)
        this.backdropFill(g, width, height)
      // Sobre la cuadrícula, lo que ya estaba pintado de un cuadro anterior no puede quedarse detrás.
      else if (this.transparent && this.grid) g.clearRect(0, 0, width, height)
    }
    this.drawAll(g, over, width, height)
  }

  /**
   * Las capas en orden. Las de un compuesto que se funde entero se pintan juntas en una imagen aparte y esa imagen se
   * funde con la opacidad del compuesto, como una precomposición: así lo que va encima de otra cosa suya no la deja
   * ver. Si alguna mira lo de debajo (capas de efectos o cristal), cada una se funde por separado, como antes.
   */
  private drawAll(g: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, layers: Drawn[], width: number, height: number): void {
    for (let i = 0; i < layers.length; ) {
      const group = layers[i].span.group
      let j = i + 1
      if (group) while (j < layers.length && layers[j].span.group?.id === group.id) j++
      const run = layers.slice(i, j)
      i = j
      const opacity = group ? Math.max(0, Math.min(1, group.opacityAt(Math.max(0, this.viewing - run[0].span.at)))) : 1
      if (opacity > 0.999) {
        for (const layer of run) this.draw(g, layer, width, height)
        continue
      }
      if (opacity < 0.001) continue
      if (run.some((l) => l.span.adjust || (l.span.title && this.lensOf(l.span.title)))) {
        for (const layer of run) this.draw(g, faded(layer, opacity), width, height)
        continue
      }
      const board = this.work('group', width, height)
      for (const layer of run) this.draw(board, layer, width, height)
      g.save()
      g.globalAlpha = opacity
      g.drawImage(board.canvas, 0, 0)
      g.restore()
    }
  }

  /** Una capa sobre lo ya pintado: mezclada según su modo y su opacidad. */
  private draw(g: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, drawn: Drawn, canvasWidth: number, canvasHeight: number): void {
    const { span } = drawn
    if (span.adjust) return this.adjust(g, span, canvasWidth, canvasHeight)
    if (span.move || span.solid) return this.moving(g, drawn, canvasWidth, canvasHeight)
    if (span.smear && span.keyed && this.smeared(g, drawn, canvasWidth, canvasHeight)) return
    const mode = blendOf(span.blend)
    const opacity = span.opacity ?? 1
    if (!mode) {
      g.save()
      g.globalAlpha = opacity
      this.shape(g, drawn, canvasWidth, canvasHeight)
      g.restore()
      return
    }
    // Aparte no hay fondo que desenfocar: el cristal va primero, sobre lo ya pintado.
    this.veil(g, drawn, canvasWidth, canvasHeight)
    const alone = this.work('blend', canvasWidth, canvasHeight)
    this.shape(alone, drawn, canvasWidth, canvasHeight, false)
    const done = blend(g.canvas, alone.canvas, canvasWidth, canvasHeight, mode.id, mode.first === 'under', opacity)
    g.drawImage(done, 0, 0)
  }

  /**
   * Lo que mueven las claves, promediado entre varios instantes del mismo cuadro. Devuelve false
   * si en este momento está quieto: entonces se pinta como siempre.
   */
  private smeared(g: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, drawn: Drawn, width: number, height: number): boolean {
    const { span } = drawn
    const now = Math.max(0, this.viewing - span.at)
    const amount = span.smearAmount ?? 1
    const ends = smearTimes(now, 2, amount).map((t) => span.keyed!(t).geometry)
    const [from, to] = ends
    // Lo que se desplaza, crece y gira en lo que dura el obturador, en puntos.
    const travel =
      Math.max(Math.abs(to.x - from.x) * width + (Math.abs(to.width - from.width) * width) / 2, Math.abs(to.y - from.y) * height + (Math.abs(to.height - from.height) * height) / 2) +
      ((Math.abs(to.rotate - from.rotate) * Math.PI) / 180) * (Math.hypot(to.width * width, to.height * height) / 2)
    const count = smearCount(travel, amount)
    if (count === 1) return false
    const poses = smearTimes(now, count, amount).map((t) => span.keyed!(t))
    this.veil(g, drawn, width, height)
    const sum = average('claves', poses.length, { width, height }, (board, i) => {
      const one = this.work('shutterone', width, height)
      this.shape(one, { ...drawn, span: { ...span, geometry: poses[i].geometry } }, width, height, false)
      board.globalAlpha = poses[i].opacity
      board.drawImage(one.canvas, 0, 0)
    })
    this.blendOnto(g, sum, { ...span, opacity: 1 }, width, height)
    return true
  }

  /** Una capa animada: se pinta en su sitio sobre transparente y se transforma entera. */
  private moving(g: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, drawn: Drawn, width: number, height: number): void {
    const { span } = drawn
    // El cristal desenfoca lo ya pintado, por donde la animación vaya llevando la capa.
    this.veil(g, drawn, width, height, (hole) => {
      const kept = this.work('veilmoved', width, height)
      kept.drawImage(this.transformed(hole, span, width, height), 0, 0)
      return kept.canvas
    })
    const alone = this.work('move', width, height)
    this.shape(alone, drawn, width, height, false)
    this.blendOnto(g, this.transformed(alone.canvas, span, width, height), span, width, height)
  }

  /** La imagen con la animación de su clip; con desenfoque, la media de varios instantes. */
  private transformed(source: OffscreenCanvas, span: LayerSpan, width: number, height: number): OffscreenCanvas {
    const animated = span.move ? this.animated(source, span, width, height) : source
    if (!span.solid) return animated
    // En 3D: se inclina con perspectiva sobre su propio centro, con el desenfoque de campo si lo hay.
    const tilted = this.work('solid', width, height)
    tilted.drawImage(move(animated, width, height, span.solid(Math.max(0, this.viewing - span.at))), 0, 0)
    return tilted.canvas
  }

  private animated(source: OffscreenCanvas, span: LayerSpan, width: number, height: number): OffscreenCanvas {
    const time = (span.moveAt ?? 0) + Math.max(0, this.viewing - span.at)
    const at = (t: number) => motionParams(span.move!, t, span.moveLength ?? 0, [span.geometry.x, span.geometry.y], [span.geometry.width, span.geometry.height])
    const amount = span.moveBlur ?? (span.move!.blur ? 1 : 0)
    const count = amount > 0 ? Math.max(1, Math.min(16, Math.round(BLUR_SAMPLES * Math.min(6, amount)))) : 1
    const samples = amount > 0 ? blurTimes(time, amount, count).map(at) : [at(time)]
    // Quieto no hace falta promediar. El tiempo de los efectos no cuenta como movimiento.
    const still = samples.every((s) => s.every((v, i) => i === 30 || Math.abs(v - samples[0][i]) < 1e-5))
    const list = still ? [samples[samples.length >> 1]] : samples
    if (list.length > 1) return average('animacion', list.length, { width, height }, (board, i) => board.drawImage(move(source, width, height, list[i]), 0, 0))
    const moved = this.work('moved', width, height)
    moved.drawImage(move(source, width, height, list[0]), 0, 0)
    return moved.canvas
  }

  /** Pone una imagen del tamaño del cuadro con el modo de fusión y la opacidad de la capa. */
  private blendOnto(
    g: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
    image: OffscreenCanvas,
    span: LayerSpan,
    width: number,
    height: number,
  ): void {
    const mode = blendOf(span.blend)
    if (mode) {
      g.drawImage(blend(g.canvas, image, width, height, mode.id, mode.first === 'under', span.opacity ?? 1), 0, 0)
      return
    }
    g.save()
    g.globalAlpha = span.opacity ?? 1
    g.drawImage(image, 0, 0)
    g.restore()
  }

  /** Capa de efectos: lo pintado hasta aquí pasa por su color, filtro y efectos. */
  private adjust(g: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, span: LayerSpan, width: number, height: number): void {
    const grade = span.filter ? filterGrade(span.filter) : null
    const lut = tableOf(span.color, span.filter)
    const basic = span.color && !isBasicNeutral(span.color) ? span.color : undefined
    const board = this.work('adjust', width, height)
    board.drawImage(g.canvas, 0, 0)
    const clock = (span.fxAt ?? 0) + Math.max(0, this.viewing - span.at)
    const done = process(board.canvas, width, height, grade, span.effects ?? [], clock, lut, basic)
    let result = done
    const mask = maskOf(span, clock)
    if (span.move) {
      // Se copia: cada instante vuelve a usar la tarjeta gráfica sobre la misma imagen.
      const copy = this.work('still', width, height)
      copy.drawImage(done, 0, 0)
      result = this.transformed(copy.canvas, span, width, height)
    }
    if (mask) {
      // Con máscara los efectos solo actúan dentro de ella; fuera queda lo de debajo, sin tocar.
      const stencil = this.work('stencil', width, height)
      drawMask(stencil, mask, width, height)
      const masked = this.work('masked', width, height)
      masked.drawImage(result, 0, 0)
      masked.globalCompositeOperation = 'destination-in'
      masked.drawImage(stencil.canvas, 0, 0)
      masked.globalCompositeOperation = 'source-over'
      result = masked.canvas
    }
    // Lo que se aparta o se desvanece deja negro, como al exportar (o nada, si se mira sobre la cuadrícula).
    if (!mask && (span.opacity ?? 1) >= 1) this.backdropFill(g, width, height)
    g.save()
    g.globalAlpha = span.opacity ?? 1
    g.drawImage(result, 0, 0)
    g.restore()
  }

  /** Una capa en su sitio del cuadro, con su color, filtro y efectos. */
  private shape(g: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, drawn: Drawn, canvasWidth: number, canvasHeight: number, glass = true): void {
    const { span, source } = drawn
    const { geometry } = span
    if (!source) return
    if (span.layerStyle) {
      // Se pinta aparte, sin estilo, y su silueta da la sombra, el resplandor y el contorno.
      if (glass) this.veil(g, drawn, canvasWidth, canvasHeight)
      const alone = this.work('style', canvasWidth, canvasHeight)
      this.shape(alone, { ...drawn, span: { ...span, layerStyle: undefined } }, canvasWidth, canvasHeight, false)
      g.drawImage(dressed(alone.canvas, span.layerStyle, canvasWidth, canvasHeight, (name, w, h) => this.work(name, w, h)), 0, 0)
      return
    }
    const turn = span.asset.media.rotation
    const frameWidth = 'displayWidth' in source ? source.displayWidth : source.width
    const frameHeight = 'displayHeight' in source ? source.displayHeight : source.height
    const [left, top, right, bottom] = fileCrop(geometry.crop, turn)
    const width = geometry.width * canvasWidth
    const height = geometry.height * canvasHeight
    // Medidas antes de girar.
    const upright = turn % 180 === 0
    const w = upright ? width : height
    const h = upright ? height : width
    const crop = [left * frameWidth, top * frameHeight, frameWidth * (1 - left - right), frameHeight * (1 - top - bottom)] as const

    g.save()
    g.translate(geometry.x * canvasWidth, geometry.y * canvasHeight)
    g.rotate((geometry.rotate * Math.PI) / 180)
    const grade = span.filter ? filterGrade(span.filter) : null
    const lut = tableOf(span.color, span.filter)
    const basic = span.color && !isBasicNeutral(span.color) ? span.color : undefined
    const key = span.chroma ? keying(span.chroma) : null
    // Cristal: lo que ya está pintado se ve desenfocado a través de sus piezas.
    if (glass) this.veil(g, drawn, canvasWidth, canvasHeight)
    // La máscara y las esquinas animadas van con el reloj de la capa (en segundos del original, como sus claves).
    const clock = (span.fxAt ?? 0) + Math.max(0, this.viewing - span.at)
    const corners = span.cornerMotion ? cornersAt(span.cornerMotion.keys, span.cornerMotion.shift + span.cornerMotion.rate * clock) : span.corners
    const mask = maskOf(span, clock)
    // Con el recorte todavía sin cuadro (o sin abrir) la capa se ve entera, no desaparece.
    const matte = span.cutout && drawn.matte ? drawn.matte : null
    const { puppet } = span
    if (grade || lut || basic || key || matte || mask || corners || puppet || span.effects?.length) {
      // Los efectos trabajan sobre la imagen ya derecha y a su tamaño, como al exportar.
      const scale = Math.min(1, 2048 / Math.max(width, height))
      const boardWidth = Math.max(2, Math.round((width * scale) / 2) * 2)
      const boardHeight = Math.max(2, Math.round((height * scale) / 2) * 2)
      const board = this.work('layer', boardWidth, boardHeight)
      board.translate(boardWidth / 2, boardHeight / 2)
      board.rotate((turn * Math.PI) / 180)
      const bw = upright ? boardWidth : boardHeight
      const bh = upright ? boardHeight : boardWidth
      board.drawImage(source, ...crop, -bw / 2, -bh / 2, bw, bh)
      board.setTransform(1, 0, 0, 1, 0, 0)
      const time = clock
      // El croma va primero, sobre los colores tal como vienen.
      let ready: OffscreenCanvas = board.canvas
      if (key) {
        const cut = this.work('keyed', boardWidth, boardHeight)
        cut.drawImage(keyOut(board.canvas, boardWidth, boardHeight, key), 0, 0)
        ready = cut.canvas
      }
      const done = grade || lut || basic || span.effects?.length ? process(ready, boardWidth, boardHeight, grade, span.effects ?? [], time, lut, basic) : ready
      let result: OffscreenCanvas = done
      if (matte && span.cutout) {
        // El recorte se coloca igual que la imagen (ya viene derecho: el motor lo escribió con el video enderezado).
        const mw = 'displayWidth' in matte ? matte.displayWidth : matte.width
        const mh = 'displayHeight' in matte ? matte.displayHeight : matte.height
        const [ml, mt, mr, mb] = geometry.crop
        const sheet = this.work('matte', boardWidth, boardHeight)
        sheet.drawImage(matte, ml * mw, mt * mh, mw * (1 - ml - mr), mh * (1 - mt - mb), 0, 0, boardWidth, boardHeight)
        const cut = this.work('cutout', boardWidth, boardHeight)
        cut.drawImage(cutOut(result, sheet.canvas, boardWidth, boardHeight, edgeSteps(span.cutout), span.cutout.halo / 100), 0, 0)
        result = cut.canvas
      }
      if (mask) {
        const stencil = this.work('stencil', boardWidth, boardHeight)
        drawMask(stencil, mask, boardWidth, boardHeight)
        const masked = this.work('masked', boardWidth, boardHeight)
        masked.drawImage(result, 0, 0)
        masked.globalCompositeOperation = 'destination-in'
        masked.drawImage(stencil.canvas, 0, 0)
        masked.globalCompositeOperation = 'source-over'
        result = masked.canvas
      }
      let [mx, my] = [0, 0]
      if (puppet) {
        const flat = this.work('puppet', boardWidth, boardHeight)
        flat.drawImage(result, 0, 0)
        const at = puppet.shift + puppet.rate * clock
        // Con las esquinas movidas no hay aire alrededor: la perspectiva espera la imagen a su medida.
        const room = corners ? 0 : PUPPET_ROOM
        result = puppetWarp(flat.canvas, boardWidth, boardHeight, puppet.pins.map((p) => [p.x, p.y]), puppet.pins.map((p) => pinAt(p, at)), room)
        mx = my = room
      }
      if (corners) {
        // Lo que sobresale se dibuja también, con la imagen en su sitio.
        const [over, under] = overhang(corners)
        mx = (Math.ceil(over * boardWidth) + 2) / boardWidth
        my = (Math.ceil(under * boardHeight) + 2) / boardHeight
        const flat = this.work('flat', boardWidth, boardHeight)
        flat.drawImage(result, 0, 0)
        result = warpCorners(flat.canvas, corners, [mx, my])
      }
      g.drawImage(result, -(width * (1 + 2 * mx)) / 2, -(height * (1 + 2 * my)) / 2, width * (1 + 2 * mx), height * (1 + 2 * my))
    } else {
      g.rotate((turn * Math.PI) / 180)
      g.drawImage(source, ...crop, -w / 2, -h / 2, w, h)
    }
    g.restore()
  }

  /** Lo que una capa de cristal le hace a lo que tiene detrás: cuánto desenfoca y si además lo tuerce. */
  private lens(title: Title): { amount: number; tone: string; liquid: Material | null } | null {
    const found = this.lensOf(title)
    return found && title.clearGlass ? { ...found, tone: '' } : found
  }

  private lensOf(title: Title): { amount: number; tone: string; liquid: Material | null } | null {
    if (title.graphic) {
      if (!usesGlass(title)) return null
      const amount = frostOf(title.graphic) / 1000
      // El líquido además tuerce lo de debajo en el canto, como una lente.
      const liquid = /liquido/.test(title.graphic.style ?? '') ? { ...materialOf('liquid'), depth: 0.022, refraction: 0.05 } : null
      return amount > 0 || liquid ? { amount, tone: 'saturate(1.5) brightness(1.04)', liquid } : null
    }
    if (title.material) {
      if (!seeThrough(title.material)) return null
      const material = filled(title.material)
      return { amount: material.frost ?? 0, tone: 'saturate(1.35) brightness(1.03)', liquid: material.kind === 'liquid' ? material : null }
    }
    const amount = backdropOf(title)
    return amount > 0 ? { amount, tone: 'saturate(1.3) brightness(1.02)', liquid: null } : null
  }

  /**
   * Pinta en `g` lo que ya hay en él, desenfocado a través del cristal de la capa. `moved` lleva la
   * silueta por la misma animación de clip que la capa.
   */
  private veil(
    g: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
    drawn: Drawn,
    width: number,
    height: number,
    moved?: (hole: OffscreenCanvas) => OffscreenCanvas,
  ): void {
    const { span, source } = drawn
    const title = span.title
    if (!title || !source) return
    const time = (span.titleAt ?? 0) + Math.max(0, this.viewing - span.at)
    const lens = this.lens(titleAt(title, time + (title.fxShift ?? 0)))
    if (!lens) return
    const picture = source as unknown as OffscreenCanvas
    const mask = drawFrost(title, { width: picture.width, height: picture.height }, { time, length: span.titleLength ?? 0 })
    // La silueta, colocada igual que la capa.
    const hole = this.work('frosthole', width, height)
    const { geometry } = span
    hole.translate(geometry.x * width, geometry.y * height)
    hole.rotate((geometry.rotate * Math.PI) / 180)
    hole.drawImage(mask, (-geometry.width * width) / 2, (-geometry.height * height) / 2, geometry.width * width, geometry.height * height)
    const cut = moved ? moved(hole.canvas) : hole.canvas
    const behind = this.work('frost', width, height)
    behind.filter = `blur(${(lens.amount * height).toFixed(2)}px) ${lens.tone}`
    behind.drawImage(g.canvas, 0, 0, width, height)
    behind.filter = 'none'
    let seen: OffscreenCanvas = behind.canvas
    if (lens.liquid) seen = refracted(cut, behind.canvas, lens.liquid, time)
    else {
      behind.globalCompositeOperation = 'destination-in'
      behind.drawImage(cut, 0, 0)
      behind.globalCompositeOperation = 'source-over'
    }
    g.save()
    // Quien llama puede estar centrado y girado; esto es el cuadro entero.
    g.resetTransform()
    g.globalAlpha = span.opacity ?? 1
    g.drawImage(seen, 0, 0, width, height)
    g.restore()
  }

  /** El lienzo toma la forma del cuadro del proyecto. */
  private resizeCanvas(): void {
    const size = this.scene.canvas
    if (!this.canvas) return
    const scale = Math.min(1, 1280 / Math.max(size.width, size.height))
    const width = Math.round(size.width * scale)
    const height = Math.round(size.height * scale)
    if (this.canvas.width === width && this.canvas.height === height) return
    this.canvas.width = width
    this.canvas.height = height
    this.repaint = true
  }

  private clear(): void {
    const g = this.surface()
    if (!g) return
    g.reset()
    // Un lienzo con transparencia empieza vacío: el negro del proyecto hay que pintarlo.
    if (this.transparent && !this.grid) this.backdropFill(g, g.canvas.width, g.canvas.height)
  }
}

/** El recorte se elige sobre la imagen ya derecha; aquí se lleva a como está en el archivo. */
/** Una capa con su opacidad multiplicada (también la de sus claves, que usa el desenfoque de movimiento). */
function faded(layer: Drawn, opacity: number): Drawn {
  const { span } = layer
  const keyed = span.keyed
  return {
    ...layer,
    span: {
      ...span,
      opacity: (span.opacity ?? 1) * opacity,
      ...(keyed
        ? {
            keyed: (offset: number) => {
              const now = keyed(offset)
              return { ...now, opacity: now.opacity * opacity }
            },
          }
        : {}),
    },
  }
}

function fileCrop([left, top, right, bottom]: Geometry['crop'], turn: number): Geometry['crop'] {
  if (turn === 90) return [top, right, bottom, left]
  if (turn === 180) return [right, bottom, left, top]
  if (turn === 270) return [bottom, left, top, right]
  return [left, top, right, bottom]
}

/** Primer índice cuyo instante es mayor que `time`. */
export function firstAfter(times: number[], time: number): number {
  let low = 0
  let high = times.length
  while (low < high) {
    const mid = (low + high) >> 1
    if (times[mid] <= time) low = mid + 1
    else high = mid
  }
  return low
}
