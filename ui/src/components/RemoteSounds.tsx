/**
 * Los sonidos remotos del catálogo: se ven sin tenerlos y se bajan cuando se piden.
 * Un sonido bajado se refresca en la biblioteca normal y deja de salir aquí.
 */
import { useEffect, useRef, useState } from 'react'
import { platform, type RemoteSound } from '../platform'
import { notify } from '../store'

/** La aplicación no acepta más de 20 identificadores por mensaje. */
export const BATCH = 20
/** Con «Todos» elegido, cuántos remotos se ven por categoría. */
export const PER_GROUP = 12
/** En una categoría, cuántos más se ven al pulsar «Ver más». */
export const PAGE = 100

export interface RemoteOperation {
  group: string
  done: number
  total: number
}

export interface RemoteController {
  sounds: RemoteSound[]
  error: string | null
  pending: ReadonlySet<string>
  operation: RemoteOperation | null
  download: (id: string) => void
  /** Baja exactamente esos ids (los remotos de una categoría que pasan el buscador). */
  downloadAll: (ids: string[], group: string) => void
  stop: () => void
}

/** Cuánto ocupa algo, corto: 684 KB o 12,4 MB. */
export function peso(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return megas(bytes)
}

/** El total de una categoría, siempre en MB, como en la etiqueta de «Descargar todo». */
function megas(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`
}

const message = (error: unknown) => (error instanceof Error ? error.message : String(error))

/** El estado del catálogo remoto y las descargas, compartido por todas las categorías. */
export function useRemoteSounds(onDownloaded: () => void): RemoteController {
  const [sounds, setSounds] = useState<RemoteSound[]>([])
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState<ReadonlySet<string>>(() => new Set())
  const [operation, setOperation] = useState<RemoteOperation | null>(null)
  const stopRef = useRef(false)
  const refreshed = useRef(onDownloaded)

  useEffect(() => {
    refreshed.current = onDownloaded
  }, [onDownloaded])

  useEffect(() => {
    let gone = false
    platform
      .remoteSounds()
      .then((found) => {
        if (gone) return
        setSounds(found.sounds)
        setError(found.error)
      })
      .catch((e: unknown) => {
        if (gone) return
        setSounds([])
        setError(message(e))
      })
    return () => {
      gone = true
      stopRef.current = true
    }
  }, [])

  /** Un solo aviso por tanda: con veinte fallos seguidos no se llena la pantalla de tosts. */
  const complain = (count: number, reason: string) => {
    notify(count === 1 ? reason : `No se pudieron descargar ${count} sonidos: ${reason}`, {
      kind: 'error',
      key: 'sonidos-remotos',
    })
  }

  /** Devuelve si la tanda dejó algo en la biblioteca; una tanda entera fallida detiene «Descargar todo». */
  const send = async (ids: string[]): Promise<boolean> => {
    if (!ids.length) return true
    try {
      const result = await platform.soundDownload(ids)
      const failed = new Set(result.failed.map((item) => item.id))
      const done = ids.filter((id) => !failed.has(id))
      if (result.failed.length) complain(result.failed.length, result.failed[0].error)
      if (done.length) {
        setSounds((previous) => previous.filter((sound) => !done.includes(sound.id)))
        refreshed.current()
      }
      return done.length > 0
    } catch (e: unknown) {
      complain(ids.length, message(e))
      return false
    }
  }

  const download = (id: string) => {
    if (pending.has(id)) return
    setPending((previous) => new Set(previous).add(id))
    void (async () => {
      await send([id])
      setPending((previous) => {
        if (!previous.has(id)) return previous
        const next = new Set(previous)
        next.delete(id)
        return next
      })
    })()
  }

  const downloadAll = (ids: string[], group: string) => {
    if (operation) return
    if (!ids.length) return
    stopRef.current = false
    setOperation({ group, done: 0, total: ids.length })
    void (async () => {
      for (let at = 0; at < ids.length; at += BATCH) {
        if (stopRef.current) break
        const finished = await send(ids.slice(at, at + BATCH))
        if (!finished) break
        setOperation((previous) => (previous ? { ...previous, done: Math.min(at + BATCH, ids.length) } : previous))
      }
      setOperation(null)
    })()
  }

  const stop = () => {
    stopRef.current = true
  }

  return { sounds, error, pending, operation, download, downloadAll, stop }
}

/** Una categoría de sonidos remotos: lo que pesa, el botón de bajarlos todos y cada ficha. */
export function RemoteCategory({
  group,
  sounds,
  total,
  bytes,
  all,
  pending,
  operation,
  onDownload,
  onDownloadAll,
  onStop,
  onSeeAll,
  onMore,
}: {
  group: string
  /** Los que se enseñan ahora (puede ser una parte de `total`). */
  sounds: RemoteSound[]
  total: number
  bytes: number
  /** «Todos» elegido: el botón de la categoría la elige en vez de cargar más. */
  all: boolean
  pending: ReadonlySet<string>
  operation: RemoteOperation | null
  onDownload: (id: string) => void
  onDownloadAll: () => void
  onStop: () => void
  onSeeAll: (group: string) => void
  onMore: (group: string) => void
}) {
  const busy = operation !== null
  const mine = operation?.group === group

  return (
    <div className="remote-sounds">
      <div className="remote-head">
        <span className="remote-count">
          {total} {total === 1 ? 'sonido remoto' : 'sonidos remotos'} · {peso(bytes)}
        </span>
        {mine && operation ? (
          <>
            <progress value={operation.done} max={operation.total} aria-label="Avance de la descarga" />
            <span className="remote-progress">
              Descargando… {operation.done} de {operation.total}
            </span>
            <button className="secondary" onClick={onStop}>
              Detener
            </button>
          </>
        ) : (
          <button className="secondary" disabled={busy} onClick={onDownloadAll}>
            Descargar todo ({total} · {megas(bytes)})
          </button>
        )}
      </div>
      <ul className="remote-list">
        {sounds.map((sound) => (
          <li key={sound.id} className="sound-tile remote-sound" title={`${sound.name} · ${group}`}>
            <span className="name">{sound.name}</span>
            <span className="detail">{peso(sound.bytes)}</span>
            {pending.has(sound.id) ? (
              <span className="remote-working">Descargando…</span>
            ) : (
              <button className="secondary" onClick={() => onDownload(sound.id)} aria-label={`Descargar ${sound.name}`}>
                Descargar
              </button>
            )}
          </li>
        ))}
      </ul>
      {all && total > sounds.length && (
        <button className="secondary remote-more" onClick={() => onSeeAll(group)}>
          Ver los {total}
        </button>
      )}
      {!all && total > sounds.length && (
        <button className="secondary remote-more" onClick={() => onMore(group)}>
          Ver más
        </button>
      )}
    </div>
  )
}
