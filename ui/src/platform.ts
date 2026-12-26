/**
 * Puente con la aplicación C#. En un navegador normal (desarrollo) importa archivos
 * locales, sin proxies, forma de onda, proyectos ni exportación.
 */
import type { VstParam, VstPlugin, VstSlot } from './model/vst'
import type { SoundFx } from './model/voice'
import type { CleanFx, Sphere } from './model/clean'
import type { ExportSettings } from './model/export'
import type { ProjectFile } from './model/project'
import type { Chapter } from './model/chapters'
import type { Chunk } from './model/srt'
import { inTab, ownWindow, served, servedView } from './servedChannel'

/** Un sonido guardado en la biblioteca propia. */
export interface LibrarySound {
  path: string
  name: string
  group: string
}

/** Una letra importada por la persona (ver media/ownfonts.ts). */
export interface OwnFont {
  id: string
  name: string
  weight: number
}

/** Una familia instalada en Windows, con los pesos y la cursiva que trae de verdad. */
export interface InstalledFont {
  name: string
  weights: number[]
  italic: boolean
}

/** Las barras de un sonido (85 bytes en base64) y su duración, para dibujar la onda. */
export interface SoundPeak {
  path: string
  peaks: string
  seconds: number
}

/** Un sonido del catálogo remoto: se ve sin tenerlo y se baja cuando se pide. */
export interface RemoteSound {
  /** La ruta `file` del catálogo, que hace de identificador. */
  id: string
  group: string
  name: string
  bytes: number
}

/** Lo que contesta la aplicación al bajar sonidos remotos. */
export interface SoundDownloadResult {
  /** Rutas completas de los que ya quedaron en la biblioteca. */
  paths: string[]
  failed: { id: string; error: string }[]
}

/** Lo que contesta la aplicación al importar una carpeta de sonidos. */
export interface SoundFolderResult {
  added: number
  skipped: number
  failed: number
  categories: number
}

export interface MediaDto {
  id: string
  name: string
  /** Ruta del original (vacía en el navegador). */
  path: string
  /** Bytes del original. */
  size: number
  duration: number
  width: number
  height: number
  codec: string
  fps: number
  hasAudio: boolean
  /** Segundos entre el inicio del archivo y su primer cuadro de video. */
  videoStart: number
  /** Música, voz o efectos: solo va en las pistas conectadas. */
  audioOnly: boolean
  /** El visor lee una copia ligera (proxy), no el video a su tamaño. */
  light?: boolean
  /** El video a su tamaño, si se puede leer: de ahí salen los cuadros al exportar. */
  fullUrl?: string | null
  fullSize?: number
  /** Avance de la copia ligera que se hace por detrás. */
  proxying?: number | null
  /** Null mientras se prepara el proxy. */
  previewUrl: string | null
  previewSize: number
  preparing: number | null
  peaksUrl: string | null
  exportProblem: string | null
  signature: string | null
  error: string | null
  /** Foto o logo: no tiene duración propia. */
  image?: boolean
  /** Video HDR (PQ o HLG). */
  hdr?: boolean
  /** El original no está donde el proyecto lo dejó. */
  missing?: boolean
  /** Solo en el navegador: el archivo elegido. */
  file?: File
}

export interface ProjectSummary {
  id: string
  name: string
  /** Milisegundos desde 1970. */
  modified: number
  duration: number
  thumbnail: string | null
}

export interface ExportClip {
  media: string
  from: number
  to: number
  volume: number
  /** Instante de la salida donde empieza (solo en lo que se mezcla). */
  at?: number
  /** Solo si no es 1. */
  speed?: number
  envelope?: [number, number][]
  /** Balance del sonido de -1 (izquierda) a 1 (derecha); sin él, centrado. */
  pan?: number
  /** Balance que cambia: [segundos desde su inicio, balance]. */
  pans?: [number, number][]
  /** Graves y agudos de la pista, en dB; sin ellos, sin tocar. */
  bass?: number
  treble?: number
  /** Por dónde suena la pista al exportar en 5.1; sin él, delante. */
  speaker?: string
  /** Tramo con varias imágenes o con encuadre propio: de abajo arriba. */
  layers?: ExportLayer[]
  /** Transición debajo de las capas. */
  mix?: {
    id: string
    duration: number
    offset: number
    a: ExportLayer | null
    b: ExportLayer | null
    /** Transición propia: los números de cada lado. */
    moveA?: { effects: number; data: string }
    moveB?: { effects: number; data: string }
  }
}

export interface ExportLayer {
  /** Animaciones del clip: los números cuadro a cuadro, sobre el cuadro entero. */
  move?: { effects: number; data: string; samples?: number }
  /** Imagen de la máscara (PNG en base64) y esquinas movidas. */
  mask?: string
  corners?: number[]
  /** Cristal: número del dibujo con su silueta y cuánto desenfoca (en fracción del alto). */
  glass?: string
  frost?: number
  /** El cristal solo desenfoca, sin avivar ni aclarar lo de detrás. */
  clearGlass?: boolean
  /** Quitar el fondo: el recorte (un video o foto en gris) y el ajuste de su borde (ver cutout.ts). */
  matte?: { media: string; sigma?: number; low?: number; high?: number; halo?: number }
  /** Croma (ver chroma.ts). */
  key?: { u: number; v: number; similarity: number; blend: number; spill: number; blue: boolean }
  /** Fotogramas clave: por cuadro, centro x e y, ancho, alto (fracciones), giro (radianes) y opacidad, en bytes. */
  boxes?: string
  /** Instantes por cuadro en `boxes` que se promedian (desenfoque de movimiento). */
  boxSamples?: number
  /** Capa de efectos sobre lo de debajo. */
  adjust?: boolean
  /** Efectos animados: bytes (cuadros × efectos × números) en base64. */
  motion?: { effects: number; data: string }
  /** Número de la tabla de color en `luts`. */
  lut?: number
  /** Curva de velocidad: [segundos de original, segundos de salida] desde el inicio de la capa. */
  ramp?: [number, number][]
  /** Modo de fusión (nombre de `blend`) y quién es su primera entrada. */
  blend?: string
  underFirst?: boolean
  opacity?: number
  /** Filtro de color: matriz (9), contraste y desplazamiento (3). */
  grade?: number[]
  effects?: { id: string; amount: number }[]
  /** Segundos con el primer cuadro quieto. */
  lead?: number
  media: string
  /** Segundos del original donde empieza este tramo. */
  from: number
  speed?: number
  /** Recorte (4), ancho, alto, centro x, centro y y giro; en fracciones del cuadro. */
  box: number[]
  /** Ganancia por canal (3), contraste (1) y matriz de saturación (9). */
  color?: number[]
  /** En vez de un archivo: número del texto ya dibujado. */
  title?: string
}

export interface ExportSummary {
  name: string
  path: string
  seconds: number
  detail: string
}

export interface Events {
  /** Un video recién importado, en el orden en que se eligieron. */
  imported(media: MediaDto): void
  /** Cambios en un video ya importado (proxy, ondas, análisis). */
  updated(media: MediaDto): void
  progress(value: number): void
  /** Avance de un trabajo largo (quitar el fondo), por el identificador del video. */
  work(key: string, value: number): void
  notice(text: string): void
  /** Se intentó cerrar la ventana durante una exportación. */
  confirmClose(): void
}

interface WebView {
  postMessage(message: unknown): void
  postMessageWithAdditionalObjects(message: unknown, objects: ArrayLike<File>): void
  addEventListener(type: 'message', listener: (event: { data: HostMessage }) => void): void
}

type HostMessage =
  | { type: 'reply'; id: number; result?: unknown; error?: string }
  | { type: 'imported'; media: MediaDto }
  | { type: 'media'; media: MediaDto }
  | { type: 'progress'; value: number }
  | { type: 'work'; key: string; value: number }
  | { type: 'notice'; text: string }
  | { type: 'confirmClose' }
  | { type: 'ai'; request: number; order: AiOrder }
  | { type: 'agent'; evento: unknown }
  | ({ type: 'plugin' } & PluginFileText)

/** Un archivo de plugin leído por la aplicación: el texto de un .json o el `plugin.json` de un .pcp, o por qué no se pudo. */
export interface PluginFileText {
  file: string
  text: string
  problem?: string | null
}

export interface AiStatus {
  node: { path: string; version: string; included: boolean } | null
  /** Si la aplicación trae la parte para IA. */
  available: boolean
  nodeVersion: string
  nodeMegabytes: number
  ffmpeg: boolean
  editors: { id: string; nombre: string; instalado: boolean; conectado: boolean }[] | null
}

/** Lo que hay que pegar en un editor para que vea el servidor MCP (lo da agent/setup.ts). */
export interface AiEditorConfig {
  nombre: string
  archivo: string
  formato: 'json' | 'toml'
  bloque: string
  orden: string
  nota: string
}

/** La copia servida al navegador: su dirección lleva la clave de un solo uso para entrar. */
export interface ServedApp {
  direccion: string
  pid: number
}

/** Lo que contesta la aplicación al buscar versiones nuevas: `text` es el version.json de la web, sin leer. */
export interface UpdateCheck {
  current: string
  /** Instalada desde la Microsoft Store: se actualiza allí. */
  store: boolean
  text: string | null
  problem: string | null
}

/**
 * Cómo quedó: lista para instalarse al cerrar, esta copia no salió del instalador (se descarga a mano), la conexión
 * cobra por lo que se baja o esa versión ya falló al instalarse sola.
 */
export type UpdateState = 'ready' | 'manual' | 'metered' | 'failed'

/** Una guía o skill que se le puede pegar a un agente. */
export interface AiGuide {
  nombre: string
  texto: string
}

/** Un .mjs abierto en el módulo «Código». */
export interface CodigoAbierto {
  ruta: string
  codigo: string
}

/** El video del módulo «Código» ya montado: el proyecto entero (se lee como cualquier .primecut) y su resumen. */
export interface CodigoMontado {
  proyecto: unknown
  nombre: string
  segundos: number
  capas: number
  aviso?: string
}

/** El modelo del agente: proveedor, modelo y si hay clave (la clave nunca vuelve a la interfaz). */
export interface AgentSettings {
  /** Si la aplicación trae el agente. */
  available: boolean
  proveedor: string
  modelo: string
  /** El nombre con que se enseña el modelo (sin guiones), si se eligió de la lista. */
  nombreModelo?: string | null
  proveedores: { id: string; nombre: string; variable: string; guardada: boolean; entorno: boolean }[]
}

/** Un encargo para el agente (ver agent/harness). */
export interface AgentRequest {
  encargo: string
  archivos?: string[]
  referencia?: string
  /** El proyecto abierto, para cambiarlo encima (va una copia). */
  base?: unknown
  /** O un proyecto que hizo el agente antes. */
  baseRuta?: string
  nombre?: string
  historial?: { encargo: string; resumen?: string }[]
}

/** Una orden de la IA que maneja la aplicación (ver ia.ts). */
export type AiOrder = { orden: string } & Record<string, unknown>

let aiHandler: (request: number, order: AiOrder) => void = () => {}
let agentHandler: (evento: unknown) => void = () => {}
let pluginHandler: (opened: PluginFileText) => void = () => {}

// Servida al navegador por la propia aplicación («--servidor»), habla con ella por un WebSocket que imita a la WebView2.
const webview: WebView | undefined = (window as unknown as { chrome?: { webview?: WebView } }).chrome?.webview ?? (served ? servedView() : undefined)

/** Con la aplicación detrás: en su ventana o servida al navegador. */
export const hosted = Boolean(webview)

export interface VstList {
  /** Falso si esta copia no trae la pieza de VST (o no es Windows). */
  available: boolean
  plugins: VstPlugin[]
  /** Archivos que no se pudieron abrir. */
  failed: string[]
  /** Carpetas añadidas por la persona, además de las de siempre. */
  folders: string[]
}
export { inTab, served }

let events: Events = { imported: () => {}, updated: () => {}, progress: () => {}, work: () => {}, notice: () => {}, confirmClose: () => {} }
const waiting = new Map<number, { resolve: (v: never) => void; reject: (e: Error) => void }>()
let counter = 0

webview?.addEventListener('message', ({ data }) => {
  if (data.type === 'imported') events.imported(data.media)
  else if (data.type === 'media') events.updated(data.media)
  else if (data.type === 'progress') events.progress(data.value)
  else if (data.type === 'work') events.work(data.key, data.value)
  else if (data.type === 'notice') events.notice(data.text)
  else if (data.type === 'confirmClose') events.confirmClose()
  else if (data.type === 'ai') aiHandler(data.request, data.order)
  else if (data.type === 'agent') agentHandler(data.evento)
  else if (data.type === 'plugin') pluginHandler({ file: data.file, text: data.text, problem: data.problem })
  else {
    const request = waiting.get(data.id)
    waiting.delete(data.id)
    if (data.error) request?.reject(new Error(data.error))
    else request?.resolve(data.result as never)
  }
})

export function call<T>(type: string, payload: object = {}): Promise<T> {
  if (!webview) return Promise.reject(new Error('Esto solo funciona en la aplicación, no en el navegador de vista previa.'))
  const id = ++counter
  return new Promise<T>((resolve, reject) => {
    waiting.set(id, { resolve, reject })
    // El número de la petición y la orden van detrás: un dato que se llame igual no los puede pisar.
    webview.postMessage({ ...payload, id, type })
  })
}

/** Como `call`, con archivos soltados encima: la aplicación lee su ruta (los File no la dicen). */
function callWithFiles<T>(type: string, files: ArrayLike<File>): Promise<T> {
  if (!webview) return Promise.reject(new Error('Esto solo funciona en la aplicación, no en el navegador de vista previa.'))
  const id = ++counter
  return new Promise<T>((resolve, reject) => {
    waiting.set(id, { resolve, reject })
    webview.postMessageWithAdditionalObjects({ id, type }, files)
  })
}

let localCounter = 0

/** Sin la aplicación detrás, la imagen hecha aquí se queda en memoria: así el lienzo también sale en el navegador. */
function madeHere(name: string, extension: '.wav' | '.png', data: string): Promise<MediaDto> {
  if (extension !== '.png') return Promise.reject(new Error('Los sonidos hechos aquí solo funcionan en la aplicación.'))
  const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0))
  const file = new File([bytes], `${name} - prueba.png`, { type: 'image/png' })
  return Promise.resolve({
    id: `local${++localCounter}`, name: file.name, path: '', size: file.size, duration: 0, width: 0, height: 0, codec: '', fps: 0, hasAudio: false,
    videoStart: 0, audioOnly: false, image: true, previewUrl: 'local', previewSize: file.size, preparing: null, peaksUrl: null, exportProblem: null, signature: null, error: null, file,
  })
}

function importLocal(files: Iterable<File>): void {
  for (const file of files)
    events.imported({
      id: `local${++localCounter}`,
      name: file.name,
      path: '',
      size: file.size,
      duration: 0,
      width: 0,
      height: 0,
      codec: '',
      fps: 0,
      hasAudio: !file.type.startsWith('image/'),
      videoStart: 0,
      audioOnly: file.type.startsWith('audio/'),
      image: file.type.startsWith('image/'),
      previewUrl: 'local',
      previewSize: file.size,
      preparing: null,
      peaksUrl: null,
      exportProblem: null,
      signature: null,
      error: null,
      file,
    })
}

export const platform = {
  /** La versión instalada y el `version.json` de la web (sin preguntar si es la copia de la Microsoft Store). */
  updates: () => (webview ? call<UpdateCheck>('updates') : Promise.resolve(null)),
  /** Guarda un informe del equipo y de los últimos errores (sin proyectos) en la carpeta del registro y la enseña. */
  diagnostic: (data: Record<string, string | number>) => call<{ path: string; text: string }>('diagnostic', { data }),
  /** Abre en el navegador el enlace de descarga de una versión nueva. */
  openUpdate: (url: string) => call<void>('openUpdate', { url }),
  /** Baja la versión nueva y la deja lista para instalarse al cerrar. `auto`: va sola, sin que nadie lo pida. */
  installUpdate: (url: string, version: string, auto: boolean) => call<{ state: UpdateState } | null>('installUpdate', { url, version, auto }),
  /** No instalar al cerrar lo que ya estaba listo. */
  holdUpdate: () => call<void>('holdUpdate'),
  /** Cierra (preguntando si hay cambios sin guardar) para instalar la versión nueva y volver a abrir. */
  restartToUpdate: () => call<void>('restartToUpdate'),
  /** La aplicación servida a un navegador (otra copia con `--servidor`), si está en marcha. */
  serverStatus: () => call<ServedApp | null>('serverStatus'),
  serverStart: () => call<ServedApp>('serverStart'),
  serverStop: () => call<void>('serverStop'),
  /** Abre la dirección del servidor (con su clave) en el navegador de Windows. */
  serverOpen: () => call<void>('serverOpen'),
  /** Node, FFmpeg y los editores con IA que hay en el equipo. */
  aiStatus: () => (webview ? call<AiStatus>('aiStatus') : Promise.resolve(null)),
  /** Baja el Node oficial a la carpeta de la aplicación (solo porque la persona lo pide). */
  aiNodeDownload: () => call<AiStatus>('aiNodeDownload'),
  /** Escribe la configuración de ese editor para que vea la aplicación. */
  aiConnect: (editor: string) => call<string>('aiConnect', { editor }),
  /** Lo que hay que pegar en ese editor, sin escribir nada. */
  aiConfig: (editor: string) => call<AiEditorConfig>('aiConfig', { editor }),
  /** El texto de una guía cerrada («instrucciones», «primecut»…). */
  aiGuide: (name: string) => call<AiGuide>('aiGuide', { name }),
  /** Módulo «Código»: abrir un .mjs (con la ventana de Windows); null si se cancela. */
  codigoAbrir: () => call<CodigoAbierto | null>('codigoAbrir'),
  /** Lo guarda en su archivo (solo uno abierto o guardado aquí) o pregunta dónde; devuelve la ruta o null. */
  codigoGuardar: (codigo: string, ruta: string | null, nombre: string) => call<string | null>('codigoGuardar', { codigo, ruta, nombre }),
  /** Lo convierte en proyecto con la consola para agentes (la de `cli codigo`); con `ruta`, antes lo guarda en ella. */
  codigoMontar: (codigo: string, ruta: string | null) => call<CodigoMontado>('codigoMontar', { codigo, ruta }),
  /** Enciende o apaga el canal por el que una IA maneja la aplicación. */
  aiControl: (on: boolean) => webview?.postMessage({ id: 0, type: 'aiControl', on }),
  onAi: (handler: (request: number, order: AiOrder) => void) => {
    aiHandler = handler
  },
  aiReply: (request: number, data?: unknown, error?: string) => webview?.postMessage({ id: 0, type: 'aiReply', request, data: data ?? null, error: error ?? null }),
  /** Servida al navegador: una orden de window.primecut, que la aplicación atiende como las de su canal para IA. */
  aiOrder: (order: AiOrder) => call<unknown>('aiOrder', { order }),
  /** La pantalla «Agente»: el modelo y su clave, elegir material, lanzar, hablarle y pararlo. */
  agentSettings: () => (webview ? call<AgentSettings>('agentSettings') : Promise.resolve(null)),
  /** Sin `clave` se queda la guardada; vacía, se borra. Se guarda cifrada en el equipo. */
  agentSaveSettings: (proveedor: string, modelo: string, clave?: string, nombre?: string) =>
    call<AgentSettings>('agentSaveSettings', { proveedor, modelo, ...(clave !== undefined ? { clave } : {}), ...(nombre ? { nombre } : {}) }),
  /** Los modelos del proveedor para la clave pegada (o la guardada); llega de fuera: se lee con leerListaModelos. */
  agentModels: (proveedor: string, clave?: string) => call<unknown>('agentModels', { proveedor, ...(clave ? { clave } : {}) }),
  /** Traduce unas frases con el modelo elegido en «Agentes»; llega de fuera: `{ lineas }`, por leer. */
  agentTranslate: (idioma: string, lineas: string[]) => call<unknown>('agentTranslate', { idioma, lineas }),
  agentPick: (kind: 'referencia' | 'material') => (webview ? call<string[]>('agentPick', { kind }) : Promise.resolve<string[]>([])),
  /** Las rutas de los archivos soltados sobre la pantalla «Agente» (no se importan al editor). */
  agentDrop: (files: ArrayLike<File>) => (webview ? callWithFiles<string[]>('agentDrop', files) : Promise.resolve<string[]>([])),
  /** La dirección de cada imagen dada al agente, para enseñarla en la conversación (null si no se puede). */
  agentThumbs: (rutas: string[]) => (webview ? call<(string | null)[]>('agentThumbs', { rutas }) : Promise.resolve(rutas.map(() => null))),
  agentStart: (request: AgentRequest) => call<{ carpeta: string; proveedor: string; modelo: string }>('agentStart', request),
  agentSay: (texto: string) => call<null>('agentSay', { texto }),
  agentStop: () => call<null>('agentStop'),
  /** Un proyecto que hizo el agente, tal como está en el disco. */
  agentProject: (ruta: string) => call<unknown>('agentProject', { ruta }),
  /** Mete en «Tus videos» el proyecto que hizo el agente y lo devuelve para abrirlo. */
  agentOpen: (ruta: string) => call<{ id: string; project: unknown }>('agentOpen', { ruta }),
  onAgent: (handler: (evento: unknown) => void) => {
    agentHandler = handler
  },
  listen: (listener: Events) => {
    events = listener
  },

  /** Abre el diálogo; los videos llegan por el evento `imported`. */
  async import(): Promise<void> {
    if (webview) return call('import')
    const input = document.createElement('input')
    input.type = 'file'
    input.multiple = true
    input.accept = 'video/mp4,video/quicktime,image/*,audio/mp4'
    input.onchange = () => importLocal(input.files ?? [])
    input.click()
  },

  drop(files: FileList): void {
    if (webview) webview.postMessageWithAdditionalObjects({ id: 0, type: 'drop' }, files)
    else importLocal(files)
  },

  requestProxy: (media: string) => (webview ? call<null>('proxy', { media }) : Promise.resolve(null)),

  export: (
    clips: ExportClip[],
    settings: ExportSettings,
    sound?: { main: ExportClip[]; extra: ExportClip[]; master?: number; loudness?: number; surround?: boolean },
    canvas?: { width: number; height: number },
    /** Textos como PNG (data URL) o, animados, como cuadros; en el orden de sus números. */
    titles: (string | { frames: string[]; order: number[]; fps: number })[] = [],
    chapters: Chapter[] = [],
    /** Tablas de color en base64, en el orden de sus números. */
    luts: string[] = [],
  ) => call<ExportSummary | null>('export', { clips, settings, sound, canvas, titles, chapters, luts }),
  /** Pregunta dónde guardar (si no hay carpeta fija) antes de preparar nada; false si se cancela. */
  pickOutput: (settings: ExportSettings, media: string) =>
    webview ? call<boolean>('pickOutput', { settings, media }) : Promise.resolve(true),
  /** Los cuadros animados se entregan de uno en uno: todos juntos no caben en un mensaje. */
  clearFrames: () => (webview ? call<null>('clearFrames') : Promise.resolve(null)),
  frame: (png: string) => (webview ? call<string>('frame', { png }) : Promise.resolve(png)),
  /** Un cuadro ya montado, en JPEG; con sus medidas, que no se leen del archivo. */
  picture: (jpeg: string, width: number, height: number) =>
    webview ? call<string>('frame', { png: jpeg, width, height }) : Promise.resolve(jpeg),
  /** Familias de letra instaladas en Windows. */
  fonts: () => (webview ? call<string[]>('fonts') : Promise.resolve([])),
  /** Las instaladas con sus pesos y su cursiva; se vuelve a pedir al abrir el selector. */
  installedFonts: () => (webview ? call<InstalledFont[]>('installedFonts') : Promise.resolve([])),
  /** Las letras que la persona importó a su biblioteca. */
  ownFonts: () => (webview ? call<OwnFont[]>('ownFonts') : Promise.resolve([])),
  /** El archivo de una letra importada, en base64. */
  fontData: (id: string) => call<string>('fontData', { font: id }),
  /** Elegir un archivo de letra (.ttf, .otf, .woff, .woff2) e importarlo. */
  importFont: () => (webview ? call<OwnFont | null>('importFont') : Promise.resolve(null)),
  /** Guardar una letra que se arrastró hasta el selector. */
  saveFont: (name: string, data: string) => call<OwnFont>('saveFont', { name, data }),
  /** Tamaño de toda la interfaz: 1 = el normal de Windows. */
  zoom: (factor: number) => {
    if (ownWindow) ownWindow.zoom(factor)
    else if (webview) void call<null>('zoom', { factor })
  },
  /** Para que la barra de título y el fondo de la ventana sigan el tema. */
  theme: (dark: boolean) => {
    if (webview) void call<null>('theme', { dark })
  },
  /**
   * La carpeta «Plugins» de Documentos y lo que hay en ella (para instalarlo solo): de cada .json su texto y de cada
   * .pcp el de su `plugin.json` (o por qué no se pudo leer). Sin la aplicación, ninguna.
   */
  pluginFolder: () => (webview ? call<{ folder: string; files: PluginFileText[] }>('pluginFolder') : Promise.resolve(null)),
  /** Abre la carpeta «Plugins» en el Explorador. */
  openPluginFolder: () => webview?.postMessage({ id: 0, type: 'openPluginFolder' }),
  /** El .pcp con el que se abrió la aplicación (doble clic en el archivo); solo la primera vez. */
  startupPlugin: () => (webview ? call<PluginFileText | null>('startupPlugin') : Promise.resolve(null)),
  /** Los .pcp que se abren con la aplicación ya abierta (doble clic en otro): llegan aquí. */
  onPlugin: (handler: (opened: PluginFileText) => void) => {
    pluginHandler = handler
  },
  /** Guarda un texto donde se elija; devuelve el nombre del archivo. */
  saveText: (name: string, text: string) => call<string | null>('saveText', { name, text }),
  /** Guarda unos bytes (en base64) donde se elija; devuelve el nombre del archivo. */
  saveFile: (name: string, data: string) => call<string | null>('saveFile', { name, data }),
  /** Transcribe por trozos cortados en las pausas (y en `cuts`); `speech` son los tramos con voz. */
  transcribe: (sound: { main: ExportClip[]; extra: ExportClip[] }, language: string, words = false, cuts: number[] = []) =>
    call<{ chunks: (Chunk & { words: string })[]; speech: [number, number][] }>('transcribe', { sound, language, words, cuts }),
  /** Estado del modelo de voz que necesitan los subtítulos automáticos. */
  speechModel: () =>
    webview ? call<{ ready: boolean; name: string; megabytes: number }>('speechModel') : Promise.resolve({ ready: false, name: '', megabytes: 0 }),
  downloadSpeechModel: () => call<null>('downloadSpeechModel'),
  /** Sonoridad (LUFS) y pico (0..1) de un tramo. */
  loudness: (media: string, from: number, to: number) => call<{ loudness: number; peak: number }>('loudness', { media, from, to }),
  /** Segundos (desde `from`) en los que la imagen cambia de golpe; `sensitivity` de 0 a 1, mÃ¡s baja cuenta mÃ¡s cambios. */
  scenes: (media: string, from: number, to: number, sensitivity: number) => call<number[]>('scenes', { media, from, to, sensitivity }),
  /** Los efectos VST3 de este equipo. `again` vuelve a mirar los archivos. */
  vstList: (again = false) => (webview ? call<VstList>('vstList', { again }) : Promise.resolve<VstList>({ available: false, plugins: [], failed: [], folders: [] })),
  /** Añade una carpeta de plugins (pregunta cuál) o quita la que se diga. */
  vstFolder: (remove?: string) => call<VstList>('vstFolder', remove ? { remove } : {}),
  vstParams: (slot: VstSlot) => call<VstParam[]>('vstParams', { slot }),
  /** Abre la ventana del plugin y espera a que se cierre. */
  vstEdit: (slot: VstSlot) => call<{ window: boolean; changed: Record<string, number>; state: string | null }>('vstEdit', { slot }),
  /** Copia del archivo con la cadena de plugins puesta en el sonido. */
  vstApply: (media: string, chain: VstSlot[]) => call<MediaDto>('vstApply', { media, chain }),
  /** Copia del archivo con el ruido de fondo reducido. */
  denoise: (media: string) => call<MediaDto>('denoise', { media }),
  soundFx: (media: string, fx: SoundFx) => call<MediaDto>('soundFx', { media, ...fx }),
  /** Quitar el fondo: analiza el video (o foto) una vez y devuelve el recorte, un video en gris con los mismos cuadros. */
  cutout: (media: string, detail = 352) => call<{ matte: MediaDto; cached: boolean; seconds: number; version: number }>('cutout', { media, detail }),
  cancelCutout: () => webview?.postMessage({ id: 0, type: 'cancelCutout' }),
  /** Si el modelo de recorte viene con la aplicación. */
  cutoutModel: () => (webview ? call<{ ready: boolean }>('cutoutModel') : Promise.resolve({ ready: false })),
  steady: (media: string, smoothing: number, shutter: number) => call<MediaDto>('steady', { media, smoothing, shutter }),
  /** Copia del video sin ruido, sin parpadeo, con el lente derecho o mirando hacia un lado de un 360. */
  clean: (media: string, settings: Omit<CleanFx, 'sphere'> & { sphere?: Sphere & { from: number; to: number; width: number; height: number } }) => call<MediaDto>('clean', { media, settings }),
  fluid: (media: string, from: number, to: number, fps: number, blend: boolean) => call<MediaDto>('fluid', { media, from, to, fps, blend }),
  /** Los dos devuelven [segundos, x, y, parecido] por instante, en fracciones del cuadro original. */
  track: (media: string, from: number, to: number, box: { x: number; y: number; width: number; height: number }) =>
    call<[at: number, x: number, y: number, score: number, size?: number][]>('track', { media, from, to, ...box }),
  /** Una superficie plana: sus cuatro esquinas (x, y de arriba izquierda, arriba derecha, abajo derecha y abajo izquierda) en cada instante, y el parecido. */
  plane: (media: string, from: number, to: number, corners: number[]) => call<[at: number, corners: number[], score: number][]>('plane', { media, from, to, corners }),
  subject: (media: string, from: number, to: number, window: number) =>
    call<[number, number, number, number][]>('subject', { media, from, to, window }),
  soundLibrary: () =>
    webview
      ? call<{ folder: string; sounds: LibrarySound[] }>('soundLibrary')
      : Promise.resolve({ folder: '', sounds: [] as LibrarySound[] }),
  /** Las ondas de los sonidos pedidos, sin traer el audio entero; fuera de la aplicación, ninguna. */
  soundPeaks: (paths: string[]) =>
    webview ? call<SoundPeak[]>('soundPeaks', { paths }) : Promise.resolve<SoundPeak[]>([]),
  /** Catálogo de sonidos remotos sin descargar; sin catálogo, la lista sale vacía. */
  remoteSounds: () =>
    webview
      ? call<{ sounds: RemoteSound[]; error: string | null }>('soundRemote')
      : Promise.resolve<{ sounds: RemoteSound[]; error: string | null }>({ sounds: [], error: null }),
  /** Baja los sonidos pedidos (como mucho 20 por mensaje); los que fallan vienen con su motivo. */
  soundDownload: (ids: string[]) =>
    webview
      ? call<SoundDownloadResult>('soundDownload', { ids })
      : Promise.resolve<SoundDownloadResult>({
          paths: [],
          failed: ids.map((id) => ({ id, error: 'Los sonidos remotos solo se descargan en la aplicación, no en el navegador de vista previa.' })),
        }),
  /** La clave va al programa, que la guarda cifrada; vacía, la borra. */
  soundData: (path: string) => call<string>('soundData', { path }),
  soundImport: (path: string) => call<MediaDto>('soundImport', { path }),
  /** Elegir audios del equipo y copiarlos a la biblioteca; dice cuántos. */
  soundAdd: () => (webview ? call<number>('soundAdd') : Promise.resolve(0)),
  /** Elegir una carpeta y copiar todos sus audios (también los de subcarpetas); null si se cancela. */
  soundAddFolder: () =>
    webview ? call<SoundFolderResult | null>('soundAddFolder') : Promise.resolve<SoundFolderResult | null>(null),
  openSounds: () => webview?.postMessage({ id: 0, type: 'openSounds' }),
  /** Guarda un sonido (.wav) o una imagen (.png) hechos aquí, en base64. */
  generate: (name: string, extension: '.wav' | '.png', data: string) => (webview ? call<MediaDto>('generate', { name, extension, data }) : madeHere(name, extension, data)),
  /** Guarda una grabación (base64) como audio. */
  voiceover: (data: string) => call<MediaDto>('voiceover', { data }),
  /** Pregunta dónde está ahora un original; null si se cancela. */
  locate: (path: string) => call<MediaDto | null>('locate', { path }),
  /** Elige un logo o una imagen (también SVG). Null si se cancela o fuera de la aplicación. */
  pickPicture: () => (webview ? call<MediaDto | null>('pickPicture', {}) : Promise.resolve(null)),
  /** Crea una foto con ese cuadro, para congelar la imagen. */
  freeze: (media: string, time: number) => call<MediaDto>('freeze', { media, time }),
  /** Crea un video nuevo con ese tramo al revés. */
  reverse: (media: string, from: number, to: number) => call<MediaDto>('reverse', { media, from, to }),
  cancelExport: () => webview?.postMessage({ id: 0, type: 'cancel' }),
  chooseFolder: (current: string) => (webview ? call<string | null>('chooseFolder', { current }) : Promise.resolve(null)),
  reveal: (path: string) => webview?.postMessage({ id: 0, type: 'reveal', path }),
  closeConfirmed: () => webview?.postMessage({ id: 0, type: 'closeConfirmed' }),
  closeCancelled: () => webview?.postMessage({ id: 0, type: 'closeCancelled' }),
  /** Con `value`, la ventana pregunta a la interfaz antes de cerrarse. */
  guardClose: (value: boolean) => webview?.postMessage({ id: 0, type: 'guardClose', value }),
  openFolder: (which: 'projects' | 'sounds') => webview?.postMessage({ id: 0, type: 'openFolder', which }),
  /** El idioma de las ventanas de Windows (abrir, guardar), para que sea el mismo de la interfaz. */
  language: (code: 'es' | 'en') => webview?.postMessage({ id: 0, type: 'language', code }),
  /** Cuándo se edita con copias ligeras. */
  proxyMode: (mode: 'auto' | 'all' | 'off') => webview?.postMessage({ id: 0, type: 'proxyMode', mode }),
  /** Poner o quitar la copia ligera de un archivo. */
  proxyMedia: (media: string, on: boolean) => webview?.postMessage({ id: 0, type: 'proxyMedia', media, on }),
  /** Guarda como PNG el cuadro de un original; devuelve la ruta. */
  snapshot: (media: string, time: number) => call<string>('snapshot', { media, time }),

  /** Importa las rutas de un proyecto; null en las que no se encontraron. */
  resolve: (paths: string[]) => call<(MediaDto | null)[]>('resolve', { paths }),

  // Proyectos de la pantalla de inicio.
  projects: () => (webview ? call<ProjectSummary[]>('projects') : Promise.resolve([])),
  createProject: (name: string) => (webview ? call<string>('createProject', { name }) : Promise.resolve('local')),
  openProject: (project: string) => call<unknown>('openProject', { project }),
  closeProject: () => (webview ? call<null>('closeProject') : Promise.resolve(null)),
  autosave: (project: ProjectFile, duration: number, thumbnail: string | null) =>
    webview ? call<null>('autosave', { project, duration, thumbnail }) : Promise.resolve(null),
  renameProject: (project: string, name: string) => call<null>('renameProject', { project, name }),
  duplicateProject: (project: string) => call<string>('duplicateProject', { project }),
  deleteProject: (project: string) => call<null>('deleteProject', { project }),
  /** Abre un .primecut de cualquier carpeta; null si se cancela. */
  importProject: () => call<{ id: string | null; project: unknown } | null>('importProject'),
  /** El proyecto pasado al arrancar, solo la primera vez; null si no hubo. */
  /** Al volver de una caída de la ventana: el proyecto que estaba abierto y si el motor sigue exportando. */
  /** Apunta en el registro un fallo de la interfaz, para el informe. */
  uiError(text: string): void {
    if (!hosted) return
    call<void>('uiError', { text: text.slice(0, 2000) }).catch((e: unknown) => console.warn('No se pudo apuntar el fallo', e))
  },
  recoverProject: () => call<{ id: string | null; exporting: boolean; finished: string | null; failed: boolean }>('recoverProject'),
  startupProject: () => call<{ id: string; project: unknown } | null>('startupProject'),
  /** Modo «cuadros»: qué proyecto abrir y de qué segundos sacar imagen. null si el pintor espera otro pedido. */
  stillsJob: () => call<{ id: string; project: unknown; times: number[]; width: number; reusar?: boolean } | null>('stillsJob'),
  stillsSave: (index: number, data: string) => call<null>('stillsSave', { index, data }),
  stillsDone: (error: string) => call<null>('stillsDone', { error }),
  /** Modo «tarea»: qué proyecto abrir y qué hacerle; el resultado se entrega al acabar. */
  taskJob: () => call<{ id: string; project: unknown; actions: unknown[] }>('taskJob'),
  taskDone: (report: unknown) => call<null>('taskDone', { report }),
  /** Guarda una copia del proyecto donde se elija; devuelve el nombre del archivo. */
  saveCopy: (project: ProjectFile, name: string) => call<string | null>('saveCopy', { project, name }),
  /** Voces instaladas en Windows y texto convertido en un audio. */
  voices: () => (webview ? call<{ name: string; language: string }[]>('voices') : Promise.resolve([])),
  speak: (text: string, voice: string, rate: number) => call<MediaDto>('speak', { text, voice, rate }),
  /** Copia el proyecto y sus archivos a una carpeta; null si se cancela. */
  collect: (project: ProjectFile, name: string) => call<{ folder: string; copied: number; missing: string[] } | null>('collect', { project, name }),

  /** Cuánto ocuparía el proyecto empaquetado en un solo archivo. */
  packInfo: (project: ProjectFile) => call<{ files: number; missing: string[]; bytes: number }>('packInfo', { project }),
  /** El proyecto y sus archivos en UN solo .primecutpack (un .zip); null si se cancela. */
  pack: (project: ProjectFile, name: string) => call<{ file: string; bytes: number; copied: number; missing: string[] } | null>('pack', { project, name }),

  selftest: () => call<{ script: string }>('selftest'),
  /** Solo en la autoprueba: arrastre de verdad hasta un punto. */
  dragAt: (kind: 'dragEnter' | 'dragOver' | 'drop', x: number, y: number, mime: string, payload: string) =>
    call<null>('drag', { kind, x, y, mime, payload }),
  /** Solo en la autoprueba: ratón de verdad, en píxeles de la página. */
  mouse: (kind: 'mousePressed' | 'mouseMoved' | 'mouseReleased', x: number, y: number) => call<null>('mouse', { kind, x, y }),
  /** Solo en la autoprueba: tamaño y densidad de la página, y fotos nítidas de ella. */
  device: (width: number, height: number, scale: number) => call<null>('device', { width, height, scale }),
  /** Solo en la autoprueba: tira la página o el navegador entero de la ventana. */
  crash: (what: 'pagina' | 'navegador', note: string) => call<null>('crash', { what, note }),
  /** Lo que se dejó dicho al tirarla. */
  crashNote: () => call<string | null>('crashNote'),
  snap: (name: string) => call<null>('snap', { name }),
  /** Solo en la autoprueba: foto de la ventana. */
  shot: (name: string) => call<null>('shot', { name }),
  report: (report: unknown) => call<null>('report', { report }),
}
