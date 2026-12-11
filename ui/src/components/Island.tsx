import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ComponentType } from 'react'
import { CircleCheck, Scissors, Sparkles, Upload } from '../icons'
import { setIslandRoom, setIslandShown } from '../islandSpace'
import { locale, tr } from '../i18n/lang'
import { activitiesOf, clockLeft, ending, ENDING, remainingSeconds, shortLabel, started, type Activity } from '../model/island'
import { cancelExport, dismiss, useStore } from '../store'

/** Lo que dura abierta al empezar algo, y lo que dura el «Terminado» o, si el resultado cabe, su texto. */
const PEEK = 2400
const FLASH = 2000
const FLASH_TEXT = 4000
/** Las letras que caben en la isla según el ancho de la ventana (ver .isla-contenido): un resultado nunca sale cortado. */
const lettersThatFit = () => Math.min(ENDING, Math.floor((window.innerWidth - 660) / 7.4))

/** Un icono para cada clase de tarea. */
const ICONS: Record<Activity['kind'], ComponentType<{ size?: number; className?: string }>> = {
  export: Upload,
  cutout: Scissors,
  busy: Sparkles,
}

/** Anillo de avance con los tonos de la marca y el icono de la tarea dentro; sin dato, un arco que gira. */
function Ring({ fraction, kind }: { fraction: number | null; kind: Activity['kind'] }) {
  const id = useId()
  const radius = 10
  const length = 2 * Math.PI * radius
  const Icon = ICONS[kind]
  return (
    <span className="isla-anillo-caja" aria-hidden>
      <svg className={fraction === null ? 'isla-anillo indefinido' : 'isla-anillo'} width="25" height="25" viewBox="0 0 25 25">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#c9b8ff" />
            <stop offset="0.35" stopColor="#9fd8ff" />
            <stop offset="0.65" stopColor="#b8ffe4" />
            <stop offset="1" stopColor="#ffc2ea" />
          </linearGradient>
        </defs>
        <circle cx="12.5" cy="12.5" r={radius} className="isla-pista" />
        <circle
          cx="12.5"
          cy="12.5"
          r={radius}
          className="isla-trazo"
          stroke={`url(#${id})`}
          strokeDasharray={fraction === null ? `${length * 0.28} ${length}` : `${length * fraction} ${length}`}
          transform="rotate(-90 12.5 12.5)"
        />
      </svg>
      <Icon size={12} className="isla-anillo-icono" />
    </span>
  )
}

/** Una tarea: su anillo y, si hay sitio (la primera, o todas con la isla abierta), el nombre y la cifra. */
function Segment({ activity, now, full, open }: { activity: Activity; now: number; full: boolean; open: boolean }) {
  const left = remainingSeconds(activity.fraction, activity.since, now)
  const percent = activity.fraction === null ? null : Math.round(activity.fraction * 100)
  const label = shortLabel(tr(activity.label)) + (activity.detail ? ` · ${activity.detail}` : '')
  if (!full) {
    return (
      <span className="isla-seg chip" title={label}>
        <Ring fraction={activity.fraction} kind={activity.kind} />
      </span>
    )
  }
  const time = open && left !== null ? (locale.startsWith('en') ? `${clockLeft(left)} left` : `quedan ${clockLeft(left)}`) : ''
  return (
    <span className="isla-seg">
      <Ring fraction={activity.fraction} kind={activity.kind} />
      <span className="isla-texto" translate="no">
        {label}
      </span>
      {(percent !== null || time) && (
        <span className="isla-cifra">
          {percent !== null ? `${percent} %` : ''}
          {time ? `${percent !== null ? ' · ' : ''}${time}` : ''}
        </span>
      )}
    </span>
  )
}

/** Lo de dentro de la isla: todo en una sola fila, siempre a la misma altura; cambia el ancho. */
function Pieces({ state, said, activities, now, open }: { state: string; said: string; activities: readonly Activity[]; now: number; open: boolean }) {
  if (state === 'done') {
    return (
      <span className="isla-seg">
        <span className="isla-anillo-caja" aria-hidden>
          <CircleCheck size={20} className="isla-ok" />
        </span>
        <span className="isla-texto" translate="no" title={said}>
          {said}
        </span>
      </span>
    )
  }
  if (state === 'recording') {
    return (
      <span className="isla-seg">
        <span className="isla-anillo-caja" aria-hidden>
          <span className="isla-rec" />
        </span>
        <span className="isla-texto" translate="no">
          {tr('Grabando')}
        </span>
      </span>
    )
  }
  return (
    <>
      {activities.map((activity, index) => (
        <Segment key={activity.id} activity={activity} now={now} full={open || index === 0} open={open} />
      ))}
    </>
  )
}

/**
 * La isla de la cabecera, en el centro de la barra y solo mientras hay actividad: cuando algo tarda (exportar, quitar el
 * fondo, calcular la cámara lenta, pasar el sonido por un plugin…) se traga los iconos de la barra (la cabecera los
 * esconde hacia el centro, ver Header en App.tsx) y enseña su avance. Siempre tiene la altura de los iconos y solo cambia
 * de ancho, con un movimiento suave: cada tarea es un icono con su anillo, la primera con su nombre y su cifra; se
 * ensancha un momento al empezar cada tarea y, con un toque, enseña todas con su tiempo restante y el botón de
 * cancelar. Al acabar dice el resultado si es corto (o «Terminado») y se retira soltando los iconos con un rebote; si lo
 * cuenta un aviso (un error, un resultado largo o con un botón), se retira sin más. En una ventana estrecha no hay isla y
 * los avisos salen como siempre.
 */
export function Island({ room }: { room: boolean }) {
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
  const [flash, setFlash] = useState<string | null>(null)
  const [now, setNow] = useState(() => Date.now())
  /** Lo que mide la isla como está ahora: crece o encoge hasta ahí. */
  const [width, setWidth] = useState<number | null>(null)
  const zone = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const previous = useRef<Activity[]>([])
  const seen = useRef(new Map<string, number>())
  const cancelled = useRef(false)
  /** El último aviso que ya se había visto: los de después cuentan cómo acabó la tarea. */
  const noted = useRef(0)
  const live = useRef<HTMLParagraphElement>(null)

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

  // Al empezar una tarea se abre un momento; al acabar la última, su resultado y reposo. Antes de pintar, para que el
  // aviso que dice lo mismo no llegue a verse en la esquina.
  useLayoutEffect(() => {
    const before = previous.current
    previous.current = activities
    const result = toasts.filter((t) => t.kind !== 'busy' && t.id > noted.current).at(-1)
    noted.current = toasts.reduce((most, t) => Math.max(most, t.id), noted.current)
    const fresh = started(before, activities)
    if (fresh.length > 0) {
      setFlash(null)
      setPeek(true)
      announce(live.current, shortLabel(tr(fresh[0]!.label)))
    }
    if (before.length > 0 && activities.length === 0) {
      setPeek(false)
      setPinned(false)
      for (const gone of before) seen.current.delete(gone.id)
      if (cancelled.current) cancelled.current = false
      else {
        const end = ending(result, tr, lettersThatFit())
        if (!end || (end.instead && !room)) return
        if (end.instead) dismiss(end.instead.id)
        setFlash(end.say)
        announce(live.current, end.say)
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
    const timer = setTimeout(() => setFlash(null), flash === tr('Terminado') ? FLASH : FLASH_TEXT)
    return () => clearTimeout(timer)
  }, [flash])

  useEffect(() => {
    if (activities.length === 0) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [activities.length])

  // Un toque fuera o Esc la cierran.
  const openList = hasActivities && (pinned || peek)
  useEffect(() => {
    if (!openList) return
    const outside = (event: PointerEvent) => {
      if (!zone.current?.contains(event.target as Node)) {
        setPinned(false)
        setPeek(false)
      }
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setPinned(false)
      setPeek(false)
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [openList])

  // El ancho natural del contenido: la isla crece o encoge hasta él con un movimiento suave.
  useLayoutEffect(() => {
    const element = content.current
    if (!element) return
    const measure = () => setWidth(element.offsetWidth)
    const watcher = new ResizeObserver(measure)
    watcher.observe(element)
    measure()
    return () => watcher.disconnect()
  }, [])

  // Mientras la isla está a la vista, los avisos de «en marcha» y el avance de exportar dejan de salir aparte.
  useEffect(() => {
    setIslandRoom(room)
    return () => setIslandRoom(false)
  }, [room])

  const state = flash ? 'done' : (recording ? 'recording' : timed.length > 0 ? 'active' : 'rest')
  // Solo se ve mientras hay algo que contar.
  const shown = room && state !== 'rest'
  // La cabecera esconde sus iconos mientras la isla se ve.
  useEffect(() => {
    setIslandShown(shown)
    return () => setIslandShown(false)
  }, [shown])
  const cancelable = openList && timed.some((a) => a.cancelable)
  const cancelAll = () => {
    cancelled.current = true
    if (progress !== null) cancelExport()
    for (const toast of toasts) if (toast.kind === 'busy') toast.action?.run()
  }
  const toggle = () => (openList ? (setPinned(false), setPeek(false)) : setPinned(true))

  return (
    <>
      <p ref={live} className="visually-hidden" aria-live="polite" />
      <div ref={zone} className="isla-zona" data-visible={shown ? 'si' : 'no'}>
        <div className="isla" data-estado={state} data-abierta={openList ? 'si' : 'no'} style={width === null ? undefined : { width }}>
          <div className="isla-recorte">
            <div ref={content} className="isla-contenido">
              {hasActivities ? (
                <button className="isla-cabeza" aria-expanded={openList} onClick={toggle}>
                  <Pieces state={state} said={flash ?? ''} activities={timed} now={now} open={openList} />
                </button>
              ) : (
                <div className="isla-cabeza">
                  <Pieces state={state} said={flash ?? ''} activities={timed} now={now} open={false} />
                </div>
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
}

/** Para lectores de pantalla: ariaNotify donde exista y, si no, una región viva. */
function announce(region: HTMLElement | null, text: string): void {
  const notifier = document as Document & { ariaNotify?: (message: string) => void }
  if (notifier.ariaNotify) notifier.ariaNotify(text)
  else if (region) region.textContent = text
}
