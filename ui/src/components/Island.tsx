import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Notice, Pieces, Segment } from './IslandPieces'
import { setIslandRoom, setIslandShown, useIslandRoom, useOpenDialog } from '../islandSpace'
import { floatingSpot, headerSpot, shiftFor } from '../islandSpot'
import { tr } from '../i18n/lang'
import { activitiesOf, noticeTime, passing, shortLabel, started, type Activity } from '../model/island'
import { cancelExport, dismiss, useStore, type Toast } from '../store'

/** Lo que dura abierta al empezar algo, y lo que dura el «Terminado». */
const PEEK = 2400
const FLASH = 2000
/** Lo que tiene que haberse visto un aviso pasajero para que otro lo quite del todo. */
const SEEN = 1200
/** Lo que tarda en irse (36-isla.css). */
const LEAVING = 400

/** La isla cuando la cabecera no la puede enseñar (inicio, agente, un diálogo, pantalla completa, ventana estrecha): flota arriba, por encima de todo. */
export function FloatingIsland() {
  return <Island room={!useIslandRoom()} floating />
}

/**
 * La isla: el único sitio donde la aplicación dice lo que pasa, en el centro de la cabecera y solo cuando hay algo que
 * decir. Mientras se ve, se traga los iconos de la barra (la cabecera los esconde hacia el centro, ver Header en App.tsx).
 * - Lo que tarda (exportar, quitar el fondo…): un icono con su anillo por tarea, la primera con su nombre y su cifra; se
 *   ensancha un momento al empezar y, con un toque, enseña todas con su tiempo restante y «Cancelar».
 * - Los avisos (un resultado, un error, algo con un botón): el texto a todo el ancho libre de la cabecera y sin ganar altura;
 *   si no cabe en una línea, va en dos más pequeñas, y lo que aún no quepa se ve al poner el ratón encima.
 *   Se van solos (los errores y los que llevan botón tardan más) y el último es el que se ve.
 * `floating`: la copia que flota cuando la cabecera no está a la vista; nunca se ven las dos.
 */
export function Island({ room: wanted, floating = false }: { room: boolean; floating?: boolean }) {
  const progress = useStore((s) => s.progress)
  const progressSince = useStore((s) => s.progressSince)
  const cutting = useStore((s) => s.cutting)
  const toasts = useStore((s) => s.toasts)
  const media = useStore((s) => s.media)
  const recording = useStore((s) => s.recording)

  const names = useMemo(() => {
    const out: Record<string, string> = {}
    for (const id of Object.keys(cutting)) out[id] = media[id]?.info.name ?? ''
    return out
  }, [cutting, media])
  const activities = useMemo(() => activitiesOf({ progress, progressSince, cutting, names, toasts }), [progress, progressSince, cutting, names, toasts])

  const [pinned, setPinned] = useState(false)
  const [peek, setPeek] = useState(false)
  const [flash, setFlash] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  /** Lo que mide la isla como está ahora y lo que se aparta del centro: crece, encoge y se mueve hasta ahí. */
  const [size, setSize] = useState<{ width: number; height: number; shift: number; top: number | null } | null>(null)
  const zone = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const previous = useRef<Activity[]>([])
  const seen = useRef(new Map<string, number>())
  const cancelled = useRef(false)
  /** El último aviso que ya se había visto: los de después cuentan cómo acabó la tarea. */
  const noted = useRef(0)
  const live = useRef<HTMLParagraphElement>(null)

  // Con un diálogo abierto, la cabecera queda detrás: sale la que flota, dentro de él (fuera no se podría tocar).
  const pending = activities.length > 0 || recording || flash || toasts.length > 0
  const dialog = useOpenDialog(pending)
  const room = wanted && (floating || !dialog)

  // Desde cuándo va cada tarea (las que no lo traen): se anota la primera vez que se ven.
  const timed = useMemo(
    () =>
      activities.map((a) => {
        if (a.since !== null) return a
        if (!seen.current.has(a.id)) seen.current.set(a.id, Date.now())
        return { ...a, since: seen.current.get(a.id)! }
      }),
    [activities],
  )

  const hasActivities = timed.length > 0

  // Al empezar una tarea se abre un momento; al acabar la última sin que nadie diga nada, un «Terminado».
  useLayoutEffect(() => {
    const before = previous.current
    previous.current = activities
    const told = toasts.some((t) => t.kind !== 'busy' && t.id > noted.current)
    noted.current = toasts.reduce((most, t) => Math.max(most, t.id), noted.current)
    const fresh = started(before, activities)
    if (fresh.length > 0) {
      setFlash(false)
      setPeek(true)
      if (room) announce(live.current, shortLabel(tr(fresh[0]!.label)))
    }
    if (before.length > 0 && activities.length === 0) {
      setPeek(false)
      setPinned(false)
      for (const gone of before) seen.current.delete(gone.id)
      if (cancelled.current) cancelled.current = false
      else if (!told && room) {
        setFlash(true)
        announce(live.current, tr('Terminado'))
      }
    }
  }, [activities, toasts, room])

  useEffect(() => {
    if (!peek) return
    const timer = setTimeout(() => setPeek(false), PEEK)
    return () => clearTimeout(timer)
  }, [peek])

  useEffect(() => {
    if (!flash) return
    const timer = setTimeout(() => setFlash(false), FLASH)
    return () => clearTimeout(timer)
  }, [flash])

  useEffect(() => {
    if (activities.length === 0) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [activities.length])

  // El aviso que se ve: el último. Con la lista de tareas abierta a mano, espera.
  const notice = !room || (pinned && hasActivities) ? null : (toasts.filter((t) => t.kind !== 'busy').at(-1) ?? null)
  const hold = useNoticeTime(notice, live)

  // Un toque fuera o Esc la cierran; un toque en la barra, además, quita el aviso pasajero para soltar los iconos.
  const openList = hasActivities && !notice && (pinned || peek)
  const brief = notice && passing(notice) ? notice.id : null
  useEffect(() => {
    if (!openList && brief === null) return
    const shut = () => {
      setPinned(false)
      setPeek(false)
    }
    const outside = (event: PointerEvent) => {
      const target = event.target as Element
      if (zone.current?.contains(target)) return
      shut()
      if (brief !== null && target.closest('.bar')) dismiss(brief)
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') shut()
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [openList, brief])

  // ¿La enseña la cabecera? Si no, sale la que flota.
  useEffect(() => {
    if (floating) return
    setIslandRoom(room)
    return () => setIslandRoom(false)
  }, [floating, room])

  const state = notice ? 'notice' : flash ? 'done' : recording ? 'recording' : hasActivities ? 'active' : 'rest'
  // Solo se ve mientras hay algo que contar.
  const shown = room && state !== 'rest'
  // Lo que ocupa el contenido: la isla crece o encoge hasta él con un movimiento suave.
  useLayoutEffect(() => {
    const element = content.current
    const place = zone.current
    if (!element || !place) return
    const bar = floating ? null : place.closest('.bar')
    const measure = () => {
      // Todo el ancho libre de la fila: lo que no cabe en una línea se aprieta en dos, sin ganar altura.
      const spot = bar ? headerSpot(bar) : floatingSpot(dialog)
      if (spot.right > spot.left) place.style.setProperty('--isla-ancho', `${Math.floor(spot.right - spot.left)}px`)
      const [width, height] = [element.offsetWidth, element.offsetHeight]
      if (!width) return
      const center = bar ? place.getBoundingClientRect().left : window.innerWidth / 2
      const next = { width, height, shift: shiftFor(spot, center, width), top: bar || spot.middle === null ? null : Math.max(6, Math.round(spot.middle - place.offsetHeight / 2)) }
      setSize((was) => (was && was.width === width && was.height === height && was.shift === next.shift && was.top === next.top ? was : next))
    }
    const watcher = new ResizeObserver(measure)
    watcher.observe(element)
    if (bar) for (const el of [bar, ...bar.querySelectorAll('.actions')]) watcher.observe(el)
    window.addEventListener('resize', measure)
    measure()
    // La que flota no se entera de que cambia la pantalla de debajo: mientras se ve, lo mira.
    const timer = floating && shown ? setInterval(measure, 250) : undefined
    return () => {
      clearInterval(timer)
      watcher.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [dialog, floating, wanted, shown])

  // La cabecera esconde sus iconos mientras la isla se ve.
  useEffect(() => {
    if (floating) return
    setIslandShown(shown)
    return () => setIslandShown(false)
  }, [floating, shown])
  // La que flota va en la capa de arriba del todo; al retirarse espera a que acabe su movimiento.
  useEffect(() => {
    const element = zone.current
    if (!floating || !element?.showPopover) return
    if (shown) {
      if (!element.matches(':popover-open')) element.showPopover()
      return
    }
    const timer = setTimeout(() => element.matches(':popover-open') && element.hidePopover(), LEAVING)
    return () => clearTimeout(timer)
  }, [floating, shown, dialog])

  const cancelable = openList && timed.some((a) => a.cancelable)
  const cancelAll = () => {
    cancelled.current = true
    if (progress !== null) cancelExport()
    for (const toast of toasts) if (toast.kind === 'busy') toast.action?.run()
  }
  const toggle = () => (openList ? (setPinned(false), setPeek(false)) : setPinned(true))
  const pieces = <Pieces state={state} activities={timed} now={now} open={openList} />

  const island = (
    <>
      <p ref={live} className="visually-hidden" aria-live="polite" />
      <div ref={zone} className={floating ? 'isla-zona flotante' : 'isla-zona'} popover={floating ? 'manual' : undefined} data-visible={shown ? 'si' : 'no'} style={floating && size && size.top !== null ? { top: size.top } : undefined}>
        <div
          className="isla"
          role="region"
          aria-label="Notificaciones"
          data-estado={state}
          data-abierta={openList ? 'si' : 'no'}
          data-alta={notice && size && size.height > 40 ? 'si' : undefined}
          style={size === null ? undefined : { width: size.width, height: notice ? size.height : undefined, translate: `calc(-50% + ${size.shift}px) 0` }}
        >
          <div className="isla-recorte">
            <div ref={content} className="isla-contenido">
              {notice ? (
                <>
                  {hasActivities && (
                    <button className="isla-tareas" onClick={() => setPinned(true)} aria-label="Ver lo que está en marcha">
                      {timed.map((activity) => (
                        <Segment key={activity.id} activity={activity} now={now} full={false} open={false} />
                      ))}
                    </button>
                  )}
                  <Notice key={notice.id} toast={notice} onHold={hold} />
                </>
              ) : hasActivities ? (
                <button className="isla-cabeza" aria-expanded={openList} onClick={toggle}>
                  {pieces}
                </button>
              ) : (
                <div className="isla-cabeza">{pieces}</div>
              )}
              {cancelable && (
                <button className="isla-cancelar" onClick={cancelAll}>
                  Cancelar
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  )
  return floating ? createPortal(island, dialog ?? document.body) : island
}

/**
 * Lo que dura un aviso a la vista: se va solo, salvo mientras el ratón está encima o, si es un error o lleva un botón,
 * mientras la persona está en otra ventana (al exportar, por ejemplo). Devuelve con qué decir que el ratón está encima.
 */
function useNoticeTime(notice: Toast | null, live: { current: HTMLElement | null }): (held: boolean) => void {
  const away = useAway()
  const [heldId, setHeldId] = useState<number | null>(null)
  const spent = useRef(new Map<number, number>())
  const last = useRef<Toast | null>(null)
  const announced = useRef(0)
  const id = notice?.id ?? null
  const waits = notice !== null && (heldId === id || (away && !passing(notice)))
  const time = notice ? noticeTime(notice) : 0

  useEffect(() => {
    if (id === null || waits) return
    const times = spent.current
    const before = times.get(id) ?? 0
    const since = Date.now()
    const timer = setTimeout(() => dismiss(id), Math.max(600, time - before))
    return () => {
      clearTimeout(timer)
      times.set(id, before + Date.now() - since)
    }
  }, [id, waits, time])

  useEffect(() => {
    const was = last.current
    last.current = notice
    if (!notice) return
    // Uno pasajero que ya se había leído no vuelve cuando se va el que lo tapó.
    if (was && was.id !== notice.id && passing(was) && (spent.current.get(was.id) ?? 0) > SEEN) dismiss(was.id)
    if (notice.id <= announced.current) return
    announced.current = notice.id
    const text = tr(notice.text)
    announce(live.current, notice.action ? `${text}. ${tr('Hay acciones disponibles')}` : text)
  }, [notice, live])

  return (held) => setHeldId(held ? id : null)
}

/** ¿La persona está en otra ventana? */
function useAway(): boolean {
  const [away, setAway] = useState(false)
  useEffect(() => {
    const leave = () => setAway(true)
    const back = () => setAway(false)
    window.addEventListener('blur', leave)
    window.addEventListener('focus', back)
    return () => {
      window.removeEventListener('blur', leave)
      window.removeEventListener('focus', back)
    }
  }, [])
  return away
}

/** Para lectores de pantalla: ariaNotify donde exista y, si no, una región viva. */
function announce(region: HTMLElement | null, text: string): void {
  const notifier = document as Document & { ariaNotify?: (message: string) => void }
  if (notifier.ariaNotify) notifier.ariaNotify(text)
  else if (region) region.textContent = text
}
