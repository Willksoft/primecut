/** Lo que se baja de internet la primera vez (letras, mapas) y queda guardado en el equipo. */

const box = () => globalThis.caches?.open('prime-fuentes').catch(() => undefined) ?? Promise.resolve(undefined)

/** Primero lo guardado; si no está, se baja y se guarda. `fresh`: al revés. */
export async function stored(url: string, what: string, fresh = false): Promise<Response> {
  const store = await box()
  const kept = await store?.match(url)
  if (kept && !fresh) return kept
  try {
    const got = await fetch(url)
    if (!got.ok) throw new Error(`No se pudo bajar ${what} (${got.status}).`)
    await store?.put(url, got.clone()).catch(() => {})
    return got
  } catch (e) {
    if (kept) return kept
    throw new Error(e instanceof TypeError ? `Sin conexión: ${what} necesita internet la primera vez.` : (e as Error).message)
  }
}

const watchers = new Set<() => void>()

/** Avisa cuando llega algo: lo dibujado sin ello ya no vale. */
export const onArrival = (watcher: () => void): (() => void) => {
  watchers.add(watcher)
  return () => watchers.delete(watcher)
}

export const arrived = () => {
  for (const watcher of watchers) watcher()
}
