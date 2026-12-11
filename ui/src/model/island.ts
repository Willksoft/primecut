/**
 * La isla de la cabecera: qué tareas largas hay en marcha, en qué orden se enseñan y con qué texto.
 * Es puro (sin navegador ni almacén): el componente le pasa lo que ve y pinta lo que devuelve.
 */

export interface ActivityInput {
  /** Avance de la exportación (0 a 1) o null si no se exporta. */
  progress: number | null
  progressSince: number
  /** «Quitar fondo» en marcha: el avance de cada video, por su identificador. */
  cutting: Record<string, number>
  /** Nombre de cada video por su identificador (para decir de cuál se trata). */
  names: Record<string, string>
  toasts: readonly { id: number; kind: string; text: string; key?: string; action?: unknown }[]
}

export interface Activity {
  /** Estable mientras la tarea dura: sirve para saber cuándo empieza una nueva. */
  id: string
  kind: 'export' | 'cutout' | 'busy'
  label: string
  /** Con qué se hace (el video del que se quita el fondo). */
  detail?: string
  /** 0 a 1, o null si no se sabe cuánto falta. */
  fraction: number | null
  /** Desde cuándo (ms), si se sabe; el resto lo anota el componente al verla. */
  since: number | null
  cancelable: boolean
}

/** Las tareas en marcha, la exportación primero, después el recorte de personas y el resto en orden de llegada. */
export function activitiesOf(input: ActivityInput): Activity[] {
  const out: Activity[] = []
  if (input.progress !== null) {
    out.push({ id: 'export', kind: 'export', label: 'Exportando', fraction: clamp(input.progress), since: input.progressSince, cancelable: true })
  }
  for (const [media, value] of Object.entries(input.cutting)) {
    out.push({
      id: `cutout:${media}`,
      kind: 'cutout',
      label: 'Quitando el fondo',
      detail: input.names[media],
      fraction: clamp(value),
      since: null,
      cancelable: false,
    })
  }
  for (const toast of input.toasts) {
    if (toast.kind !== 'busy') continue
    // «Quitar fondo» ya está arriba, con su avance.
    if (toast.key === 'cutout' && Object.keys(input.cutting).length > 0) continue
    out.push({ id: `busy:${toast.key ?? toast.id}`, kind: 'busy', label: toast.text, fraction: null, since: null, cancelable: toast.action !== undefined })
  }
  return out
}

function clamp(value: number): number {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0
}

/** La primera frase, sin el punto final: lo que cabe en la isla cerrada («Pasando el sonido por los plugins»). */
export function shortLabel(text: string): string {
  const first = text.split(/(?<=[.!?…])\s+/)[0] ?? text
  return first.replace(/[.\s]+$/, '')
}

/** Lo que cabe en la isla al acabar; un resultado más largo se lee mejor en su aviso. */
export const ENDING = 60

/**
 * Cómo acaba la isla, para que el resultado se diga una sola vez: con su propio texto si es corto (y entonces su aviso
 * sobra), callada si lo cuenta un aviso (errores, resultados largos o con un botón) o con «Terminado» si nadie dice nada.
 */
export function ending<T extends { kind: string; text: string; action?: unknown }>(result: T | undefined, translate: (text: string) => string, most = ENDING): { say: string; instead?: T } | null {
  if (!result) return { say: translate('Terminado') }
  const say = translate(result.text).replace(/[.\s]+$/, '')
  return result.kind === 'success' && !result.action && say.length <= most ? { say, instead: result } : null
}

/** Segundos que faltan, o null mientras no haya datos para decirlo con sentido. */
export function remainingSeconds(fraction: number | null, since: number | null, now: number): number | null {
  if (fraction === null || since === null) return null
  const elapsed = (now - since) / 1000
  if (fraction <= 0.05 || elapsed <= 3 || fraction >= 1) return null
  return (elapsed * (1 - fraction)) / fraction
}

/** «12 s» o «3 min». */
export function clockLeft(seconds: number): string {
  return seconds < 90 ? `${Math.ceil(seconds)} s` : `${Math.ceil(seconds / 60)} min`
}

/** El avance de todo junto, para el anillo de la isla cerrada: la media de lo que se sabe; null si nada lo sabe. */
export function overall(activities: readonly Activity[]): number | null {
  const known = activities.flatMap((a) => (a.fraction === null ? [] : [a.fraction]))
  if (known.length === 0) return null
  return known.reduce((sum, value) => sum + value, 0) / known.length
}

/** Qué tareas son nuevas respecto a las que había (para abrir la isla un momento al empezar una). */
export function started(before: readonly Activity[], now: readonly Activity[]): Activity[] {
  const had = new Set(before.map((a) => a.id))
  return now.filter((a) => !had.has(a.id))
}
