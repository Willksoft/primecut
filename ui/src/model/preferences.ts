/** Las preferencias de la aplicación: sus valores y cómo se leen de lo guardado. */
import { DEFAULT_LAYOUT, isLayout, type LayoutId } from './layouts.ts'

/** Cómo se ven los archivos del proyecto en «Medios». */
export type MediaView = 'grid' | 'list'
/** En qué orden se enseñan los archivos del proyecto. */
export type MediaSort = 'added' | 'name' | 'duration'

export interface Preferences {
  /** Qué se enseña al abrir la aplicación. */
  startup: 'home' | 'last'
  /** `auto`: se guarda solo. `ask`: se pregunta al cerrar o al cambiar de proyecto. */
  saveMode: 'auto' | 'ask'
  /** Lo que dura una foto o un texto recién puestos. */
  photoSeconds: number
  textSeconds: number
  /** Las piezas recién puestas traen entrada y salida. */
  entrances: boolean
  /** Preajuste con el que se abre «Exportar». */
  exportPreset: string
  /** Carpeta que propone «Exportar»; vacía, la del primer video. */
  exportFolder: string
  /** Permitir que una IA de este usuario de Windows maneje la aplicación abierta. */
  aiControl: boolean
  /** La persona ya eligió ella misma: sin esto, lo guardado de antes no cuenta y queda encendido. */
  aiChosen: boolean
  /** Dónde va cada panel de la ventana. */
  layout: LayoutId
  /** Cuadrícula o lista en «Medios». */
  mediaView: MediaView
  /** El orden de los archivos en «Medios». */
  mediaOrder: MediaSort
  /** Cada cuántos segundos se guarda solo lo que cambia; 0, en cuanto se deja de tocar. */
  autosaveSeconds: number
  /** Buscar una versión nueva al abrir (una vez al día). */
  updateChecks: boolean
  /** Bajarla en segundo plano e instalarla al cerrar, sin pulsar nada. */
  autoUpdate: boolean
  /** Editar con copias ligeras: los videos de más de 1080p, todos o ninguno. Al exportar se usa el original. */
  proxies: 'auto' | 'all' | 'off'
}

export const DEFAULTS: Preferences = {
  startup: 'home',
  saveMode: 'auto',
  photoSeconds: 5,
  textSeconds: 3,
  entrances: true,
  exportPreset: 'smart',
  exportFolder: '',
  aiControl: true,
  aiChosen: false,
  layout: DEFAULT_LAYOUT,
  mediaView: 'grid',
  mediaOrder: 'added',
  autosaveSeconds: 0,
  updateChecks: true,
  autoUpdate: true,
  proxies: 'auto',
}

/** 0: en cuanto se deja de tocar (medio segundo). */
export const AUTOSAVE_CHOICES = [0, 5, 15, 30, 60, 300]

export const PHOTO_CHOICES = [3, 5, 8, 10]
export const TEXT_CHOICES = [2, 3, 4, 6]

/** Lo guardado que no valga se queda como de fábrica. */
export function parsePreferences(raw: string | null): Preferences {
  let data: Partial<Preferences> = {}
  try {
    const read = JSON.parse(raw ?? '{}')
    if (read && typeof read === 'object') data = read
  } catch {
    // Dañado: de fábrica.
  }
  const one = <T>(value: unknown, allowed: readonly T[], usual: T): T => (allowed.includes(value as T) ? (value as T) : usual)
  return {
    startup: one(data.startup, ['home', 'last'] as const, DEFAULTS.startup),
    saveMode: one(data.saveMode, ['auto', 'ask'] as const, DEFAULTS.saveMode),
    photoSeconds: one(data.photoSeconds, PHOTO_CHOICES, DEFAULTS.photoSeconds),
    textSeconds: one(data.textSeconds, TEXT_CHOICES, DEFAULTS.textSeconds),
    entrances: typeof data.entrances === 'boolean' ? data.entrances : DEFAULTS.entrances,
    exportPreset: typeof data.exportPreset === 'string' ? data.exportPreset : DEFAULTS.exportPreset,
    exportFolder: typeof data.exportFolder === 'string' ? data.exportFolder : DEFAULTS.exportFolder,
    // Encendido de fábrica (es para los agentes); solo se respeta apagarlo si lo apagó la persona.
    aiControl: data.aiChosen === true && typeof data.aiControl === 'boolean' ? data.aiControl : DEFAULTS.aiControl,
    aiChosen: data.aiChosen === true,
    layout: isLayout(data.layout) ? data.layout : DEFAULTS.layout,
    mediaView: one(data.mediaView, ['grid', 'list'] as const, DEFAULTS.mediaView),
    mediaOrder: one(data.mediaOrder, ['added', 'name', 'duration'] as const, DEFAULTS.mediaOrder),
    autosaveSeconds: one(data.autosaveSeconds, AUTOSAVE_CHOICES, DEFAULTS.autosaveSeconds),
    updateChecks: typeof data.updateChecks === 'boolean' ? data.updateChecks : DEFAULTS.updateChecks,
    autoUpdate: typeof data.autoUpdate === 'boolean' ? data.autoUpdate : DEFAULTS.autoUpdate,
    proxies: one(data.proxies, ['auto', 'all', 'off'] as const, DEFAULTS.proxies),
  }
}
