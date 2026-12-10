/** Presets de exportación, combinaciones válidas y tamaño estimado. */

export type ExportMode = 'smart' | 'instant' | 'full'
export type Quality = 'high' | 'medium' | 'light'

export interface ExportSettings {
  mode: ExportMode
  /** Extensión del archivo. */
  format: string
  codec: string
  /** 0 = como el primer clip. */
  width: number
  height: number
  fps: number
  quality: Quality
  /** Recortar para llenar en vez de añadir franjas. */
  fill: boolean
  /** Mbit/s; 0 = automática según la calidad. */
  videoBitrate: number
  /** Incluir sonido. */
  audio: boolean
  /** kbit/s; 0 = la habitual del formato. */
  audioBitrate: number
  /** Nombre del archivo, sin extensión. */
  name: string
  /** Carpeta de destino; vacía = preguntar. */
  folder: string
  /** Solo lo que hay entre las marcas de entrada y salida. */
  range?: boolean
  /** Guardar los marcadores como capítulos (por defecto, sí). */
  chapters?: boolean
  /** Fondo transparente: el fondo del proyecto no se pinta y el cuadro lleva alfa. */
  transparent?: boolean
  /** Conservar el HDR del original: HEVC de 10 bits. Solo con montajes de cortes, velocidad y sonido. */
  hdr?: boolean
  /** Sonoridad objetivo en LUFS (por ejemplo -14 para redes); 0 o sin definir = no se toca. */
  loudness?: number
  /** Sonido 5.1: cada pista suena por el altavoz que tenga en el mezclador. */
  surround?: boolean
}

/** Formatos que admiten sonido de seis canales. */
export const SURROUND_FORMATS = ['mp4', 'mov', 'mkv', 'webm', 'm4a', 'wav', 'flac', 'opus']

/** ¿Ese archivo puede salir en 5.1? Sin recodificar siempre se guarda en MP4. */
export const canSurround = (s: Pick<ExportSettings, 'mode' | 'format'>): boolean => s.mode !== 'instant' && SURROUND_FORMATS.includes(s.mode === 'full' ? s.format : 'mp4')

/** Sonoridades que se ofrecen al exportar. */
export const LOUDNESS_TARGETS: { value: number; label: string }[] = [
  { value: -14, label: '-14 LUFS · YouTube, Instagram, TikTok' },
  { value: -16, label: '-16 LUFS · podcast y Apple' },
  { value: -23, label: '-23 LUFS · televisión' },
]

/** Formatos donde cabe un video HDR. */
export const HDR_FORMATS = ['mp4', 'mov', 'mkv']

export const FORMATS: { id: string; label: string; codecs: string[] }[] = [
  { id: 'mp4', label: 'MP4', codecs: ['h264', 'hevc', 'av1'] },
  { id: 'mov', label: 'MOV', codecs: ['h264', 'hevc', 'prores', 'dnxhr'] },
  { id: 'mkv', label: 'MKV', codecs: ['h264', 'hevc', 'av1', 'vp9'] },
  { id: 'webm', label: 'WebM', codecs: ['vp9', 'av1'] },
  { id: 'avi', label: 'AVI', codecs: ['mpeg4'] },
  { id: 'mxf', label: 'MXF', codecs: ['dnxhr'] },
  { id: 'gif', label: 'GIF animado', codecs: [] },
  { id: 'png', label: 'Secuencia PNG (carpeta)', codecs: [] },
  { id: 'mp3', label: 'Audio MP3', codecs: [] },
  { id: 'm4a', label: 'Audio M4A (AAC)', codecs: [] },
  { id: 'wav', label: 'Audio WAV', codecs: [] },
  { id: 'flac', label: 'Audio FLAC', codecs: [] },
  { id: 'opus', label: 'Audio Opus', codecs: [] },
]

export const CODEC_NAMES: Record<string, string> = {
  h264: 'H.264',
  hevc: 'HEVC (H.265)',
  av1: 'AV1 (lento sin GPU nueva)',
  vp9: 'VP9 (lento)',
  prores: 'ProRes (muy lento, archivos grandes)',
  dnxhr: 'DNxHR (archivos grandes)',
  mpeg4: 'MPEG-4',
}

export const SIZES: { id: string; label: string; width: number; height: number }[] = [
  { id: 'original', label: 'Original', width: 0, height: 0 },
  { id: '4k', label: '4K · 3840×2160', width: 3840, height: 2160 },
  { id: '1080', label: '1080p · 1920×1080', width: 1920, height: 1080 },
  { id: '720', label: '720p · 1280×720', width: 1280, height: 720 },
  { id: 'vertical', label: 'Vertical 9:16 · 1080×1920', width: 1080, height: 1920 },
  { id: 'square', label: 'Cuadrado 1:1 · 1080×1080', width: 1080, height: 1080 },
  { id: 'portrait', label: 'Retrato 4:5 · 1080×1350', width: 1080, height: 1350 },
]

const base: ExportSettings = {
  mode: 'full',
  format: 'mp4',
  codec: 'h264',
  width: 0,
  height: 0,
  fps: 0,
  quality: 'high',
  fill: false,
  videoBitrate: 0,
  audio: true,
  audioBitrate: 0,
  name: '',
  folder: '',
}

export interface Preset {
  id: string
  name: string
  hint: string
  settings: ExportSettings
}

export const PRESETS: Preset[] = [
  {
    id: 'smart',
    name: 'Sin recodificar',
    hint: 'El más rápido. Corta al cuadro y conserva la calidad.',
    settings: { ...base, mode: 'smart' },
  },
  {
    id: 'instant',
    name: 'Instantáneo',
    hint: 'No recodifica nada: cada corte se amplía hasta el keyframe.',
    settings: { ...base, mode: 'instant' },
  },
  {
    id: 'youtube',
    name: 'YouTube 1080p',
    hint: 'MP4 H.264, 1920×1080.',
    settings: { ...base, width: 1920, height: 1080 },
  },
  {
    id: 'reels',
    name: 'Reels / TikTok',
    hint: 'Vertical 1080×1920, llenando la pantalla.',
    settings: { ...base, width: 1080, height: 1920, fill: true },
  },
  { id: 'square', name: 'Cuadrado', hint: '1080×1080, llenando.', settings: { ...base, width: 1080, height: 1080, fill: true } },
  { id: 'audio', name: 'Solo audio', hint: 'MP3.', settings: { ...base, format: 'mp3' } },
  {
    id: 'prores-alfa',
    name: 'ProRes con alfa',
    hint: 'MOV con fondo transparente, para Premiere, After Effects o Final Cut.',
    settings: { ...base, format: 'mov', codec: 'prores', transparent: true },
  },
  {
    id: 'webm-alfa',
    name: 'WebM con alfa',
    hint: 'VP9 con fondo transparente, para web y navegador.',
    settings: { ...base, format: 'webm', codec: 'vp9', transparent: true },
  },
  {
    id: 'png-alfa',
    name: 'PNG con alfa',
    hint: 'Una carpeta con fotogramas PNG numerados y fondo transparente.',
    settings: { ...base, format: 'png', codec: 'png', transparent: true },
  },
]

export const isAudioOnly = (format: string) => ['mp3', 'm4a', 'wav', 'flac', 'opus'].includes(format)

/** Combinaciones que guardan el fondo transparente (alfa). */
export const keepsAlpha = (s: Pick<ExportSettings, 'format' | 'codec'>) =>
  s.format === 'png' || (s.format === 'mov' && s.codec === 'prores') || (s.format === 'webm' && s.codec === 'vp9')

/** Al cambiar de formato, el códec debe seguir siendo válido. */
export function withFormat(settings: ExportSettings, format: string): ExportSettings {
  const codecs = FORMATS.find((f) => f.id === format)?.codecs ?? []
  return { ...settings, format, codec: codecs.includes(settings.codec) ? settings.codec : (codecs[0] ?? 'h264') }
}

/** Mbit/s a 1080p30 en calidad alta, media y ligera. */
const VIDEO_RATES: Record<string, [number, number, number]> = {
  h264: [12, 7, 3.5],
  hevc: [8, 4.5, 2.5],
  av1: [6, 3.5, 2],
  vp9: [8, 5, 2.8],
  mpeg4: [18, 10, 5],
  prores: [220, 147, 102],
  dnxhr: [175, 115, 36],
}

const AUDIO_RATES: Record<string, number> = { mp3: 0.19, m4a: 0.192, wav: 1.536, flac: 0.8, opus: 0.16 }

/** Tamaño aproximado en bytes, o null si no se puede estimar (GIF). */
export function estimateBytes(
  settings: ExportSettings,
  seconds: number,
  source: { width: number; height: number; fps: number; bytesPerSecond: number },
): number | null {
  if (settings.mode !== 'full') return source.bytesPerSecond * seconds
  if (settings.format === 'gif' || settings.format === 'png') return null
  const sound = settings.audioBitrate ? settings.audioBitrate / 1000 : null
  if (isAudioOnly(settings.format)) {
    const lossless = settings.format === 'wav' || settings.format === 'flac'
    return (((!lossless && sound) || AUDIO_RATES[settings.format]) * 1e6 * seconds) / 8
  }
  const pixels = (settings.width || source.width) * (settings.height || source.height)
  const fps = settings.fps || source.fps || 30
  const rate = VIDEO_RATES[settings.codec][{ high: 0, medium: 1, light: 2 }[settings.quality]]
  const pcm = settings.format === 'mxf' || settings.codec === 'prores' || settings.codec === 'dnxhr'
  const fixed = settings.codec !== 'prores' && settings.codec !== 'dnxhr' ? settings.videoBitrate : 0
  const video = fixed || rate * Math.pow(pixels / (1920 * 1080), 0.85) * Math.pow(fps / 30, 0.7)
  const audio = !settings.audio ? 0 : pcm ? 1.536 : (sound ?? 0.192)
  return ((video + audio) * 1e6 * seconds) / 8
}
