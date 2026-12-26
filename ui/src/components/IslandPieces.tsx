/** Lo de dentro de la isla: las tareas con su anillo, el resultado y los avisos. */
import { useEffect, useId, useLayoutEffect, useRef, type ComponentProps, type ComponentType } from 'react'
import { CircleAlert, CircleCheck, Info, Scissors, Sparkles, Upload, X } from '../icons'
import { locale, tr } from '../i18n/lang'
import { sacarDelBoton, useCaraEnLaIsla, useEsperaAlSalto } from '../islandSpace'
import { useMascotaActiva } from '../mascota.ts'
import { clockLeft, remainingSeconds, shortLabel, type Activity } from '../model/island'
import { dismiss, type Toast } from '../store'
import { Personaje } from './Personaje'

/** El personaje dentro de la isla: mientras está aquí, no está en el botón «Agente». */
function EnLaIsla(props: ComponentProps<typeof Personaje>) {
  useEffect(sacarDelBoton, [])
  return <Personaje {...props} />
}

/** Un icono para cada clase de tarea. */
const ICONS: Record<Activity['kind'], ComponentType<{ size?: number; className?: string }>> = {
  export: Upload,
  cutout: Scissors,
  busy: Sparkles,
}

/**
 * Anillo de avance con los tonos de la marca y, dentro, el icono de la tarea; sin dato, un arco que gira. La primera
 * tarea lleva al personaje, que mira a los lados mientras se hace (`cara`).
 */
function Ring({ fraction, kind, cara: lleva }: { fraction: number | null; kind: Activity['kind']; cara: boolean }) {
  const id = useId()
  const radius = 10
  const length = 2 * Math.PI * radius
  const Icon = ICONS[kind]
  const orden = useCaraEnLaIsla()
  const activa = useMascotaActiva()
  const cara = !useEsperaAlSalto() && activa && lleva
  return (
    <span className="isla-anillo-caja" data-cara={cara || undefined} aria-hidden>
      <svg className={fraction === null ? 'isla-anillo indefinido' : 'isla-anillo'} viewBox="0 0 25 25">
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
      {cara ? <EnLaIsla animo="atento" lado={19} orden={orden} juega /> : <Icon size={12} className="isla-anillo-icono" />}
    </span>
  )
}

/** Una tarea: su anillo y, si hay sitio (la primera, o todas con la isla abierta), el nombre y la cifra. */
export function Segment({ activity, now, full, open, cara = false }: { activity: Activity; now: number; full: boolean; open: boolean; cara?: boolean }) {
  const left = remainingSeconds(activity.fraction, activity.since, now)
  const percent = activity.fraction === null ? null : Math.round(activity.fraction * 100)
  const label = shortLabel(tr(activity.label)) + (activity.detail ? ` · ${activity.detail}` : '')
  if (!full) {
    return (
      <span className="isla-seg chip" title={label}>
        <Ring fraction={activity.fraction} kind={activity.kind} cara={false} />
      </span>
    )
  }
  const time = open && left !== null ? (locale.startsWith('en') ? `${clockLeft(left)} left` : `quedan ${clockLeft(left)}`) : ''
  return (
    <span className="isla-seg">
      <Ring fraction={activity.fraction} kind={activity.kind} cara={cara} />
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
export function Pieces({ state, activities, now, open }: { state: string; activities: readonly Activity[]; now: number; open: boolean }) {
  if (state === 'done') {
    return (
      <span className="isla-seg">
        <span className="isla-anillo-caja" aria-hidden>
          <CircleCheck size={20} className="isla-ok" />
        </span>
        <span className="isla-texto" translate="no" >
          {tr('Terminado')}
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
        <Segment key={activity.id} activity={activity} now={now} full={open || index === 0} open={open} cara={index === 0} />
      ))}
    </>
  )
}

const NOTICE = { info: Info, success: CircleCheck, error: CircleAlert }

/** Un aviso: su icono, el texto (en una línea o, si no cabe, en dos más pequeñas), su botón si lo tiene y la equis. */
export function Notice({ toast, onHold }: { toast: Toast; onHold: (held: boolean) => void }) {
  const kind = toast.kind === 'busy' ? 'info' : toast.kind
  const Icon = NOTICE[kind]
  const activa = useMascotaActiva()
  const { action } = toast
  const box = useRef<HTMLDivElement>(null)
  const text = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    const [outer, inner] = [box.current, text.current]
    if (!outer || !inner) return
    const fit = () => {
      outer.dataset.lineas = '1'
      if (inner.scrollWidth > inner.clientWidth + 1) outer.dataset.lineas = '2'
    }
    const watcher = new ResizeObserver(fit)
    watcher.observe(outer)
    fit()
    return () => watcher.disconnect()
  }, [])

  return (
    <div ref={box} className={`isla-aviso ${kind}`} onPointerEnter={() => onHold(true)} onPointerLeave={() => onHold(false)}>
      {toast.gesto && activa ? (
        <EnLaIsla lado={20} entra={toast.gesto} />
      ) : (
        <Icon size={18} className={kind === 'success' ? 'isla-ok' : kind === 'error' ? 'isla-mal' : 'isla-info'} aria-hidden />
      )}
      <span ref={text} className="isla-aviso-texto" translate="no">
        {tr(toast.text)}
      </span>
      {action && (
        <button
          className="isla-accion"
          onClick={() => {
            dismiss(toast.id)
            action.run()
          }}
        >
          {action.label}
        </button>
      )}
      <button className="isla-cerrar" onClick={() => dismiss(toast.id)} aria-label="Cerrar aviso">
        <X size={12} />
      </button>
    </div>
  )
}
