/**
 * Ondas de los sonidos de la biblioteca. Los cuadros visibles se juntan y se piden en una sola
 * llamada por tanda; lo que deja de verse antes de pedirse no se pide, y la caché en memoria
 * hace que al volver a una página la onda salga al momento.
 */
import { platform } from '../platform'

export interface Wave {
  peaks: number[]
  seconds: number
}

const BARS = 85
const BATCH_WAIT = 40

const known = new Map<string, Wave>()
const failed = new Set<string>()
const wanted = new Set<string>()
const listeners = new Map<string, Set<(wave: Wave | null) => void>>()
let timer: ReturnType<typeof setTimeout> | null = null
let running = false

/** La onda ya dibujada de este sonido, si está en memoria. */
export function cachedWave(path: string): Wave | undefined {
  return known.get(path)
}

/**
 * Pide la onda de un sonido cuando su cuadro se ve. Devuelve con qué dejar de esperarla:
 * si se llama antes de que salga la tanda, ese sonido no llega a pedirse.
 */
export function requestWave(path: string, listener: (wave: Wave | null) => void): () => void {
  const ready = known.get(path)
  if (ready) {
    listener(ready)
    return () => undefined
  }
  if (failed.has(path)) {
    listener(null)
    return () => undefined
  }
  let waiting = listeners.get(path)
  if (!waiting) {
    waiting = new Set()
    listeners.set(path, waiting)
  }
  waiting.add(listener)
  wanted.add(path)
  schedule()
  return () => {
    const set = listeners.get(path)
    if (!set) return
    set.delete(listener)
    if (set.size > 0) return
    listeners.delete(path)
    // Si aún no se había pedido, deja de pedirse: ya no se ve.
    wanted.delete(path)
  }
}

/** Solo para las pruebas: deja el módulo como recién cargado. */
export function resetWaves(): void {
  if (timer !== null) clearTimeout(timer)
  timer = null
  running = false
  known.clear()
  failed.clear()
  wanted.clear()
  listeners.clear()
}

function schedule(): void {
  if (timer !== null || running) return
  timer = setTimeout(() => {
    timer = null
    void flush()
  }, BATCH_WAIT)
}

async function flush(): Promise<void> {
  if (running) return
  // La aplicación admite 200 por llamada: lo que sobre sale en la tanda siguiente.
  const paths = [...wanted].slice(0, 200)
  for (const path of paths) wanted.delete(path)
  if (paths.length === 0) return
  running = true
  try {
    const found = await platform.soundPeaks(paths)
    const seen = new Set<string>()
    for (const one of found) {
      const wave = decode(one)
      if (!wave) continue
      seen.add(one.path)
      known.set(one.path, wave)
      answer(one.path, wave)
    }
    // La aplicación solo contesta las que pudo: las demás se quedan sin onda y sin reintentos.
    for (const path of paths) if (!seen.has(path)) fail(path)
  } catch {
    // La llamada entera falló (no un archivo): se puede volver a intentar más tarde, sin bucle.
    for (const path of paths) answer(path, null)
  } finally {
    running = false
    if (wanted.size > 0) schedule()
  }
}

function decode(one: { peaks: string; seconds: number }): Wave | null {
  try {
    const bytes = atob(one.peaks)
    if (bytes.length !== BARS || !Number.isFinite(one.seconds) || one.seconds < 0) return null
    return { peaks: Array.from(bytes, (char) => char.charCodeAt(0)), seconds: one.seconds }
  } catch {
    // Un base64 roto deja el cuadro sin onda, como un archivo dañado.
    return null
  }
}

function fail(path: string): void {
  failed.add(path)
  answer(path, null)
}

function answer(path: string, wave: Wave | null): void {
  const set = listeners.get(path)
  if (!set) return
  listeners.delete(path)
  for (const listener of set) listener(wave)
}
