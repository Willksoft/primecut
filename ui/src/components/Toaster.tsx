import { CircleAlert, CircleCheck, Info, X } from '../icons'
import { useEffect, useRef, useState } from 'react'
import { cancelExport, dismiss, useStore, type Toast } from '../store'
import { Rebote } from './Rebote'
import { useIslandRoom } from '../islandSpace'

const ICONS = { info: Info, success: CircleCheck, error: CircleAlert }
const BRIEF = 6000

function Icono({ kind }: { kind: keyof typeof ICONS }) {
  const Icon = ICONS[kind]
  return <Icon size={17} aria-hidden />
}

/** Para lectores de pantalla: ariaNotify donde exista y, si no, una región viva. */
function announce(region: HTMLElement | null, text: string): void {
  const notifier = document as Document & { ariaNotify?: (message: string) => void }
  if (notifier.ariaNotify) notifier.ariaNotify(text)
  else if (region) region.textContent = text
}

function Card({ toast }: { toast: Toast }) {
  const [held, setHeld] = useState(false)
  // Solo los avisos informativos se van solos; los resultados y errores esperan.
  const brief = toast.kind === 'info' && !toast.action

  useEffect(() => {
    if (!brief || held) return
    const timer = setTimeout(() => dismiss(toast.id), BRIEF)
    return () => clearTimeout(timer)
  }, [brief, held, toast.id])

  return (
    <div
      className={`toast ${toast.kind}`}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      {toast.kind === 'busy' ? (
        // Lo que está pasando: la frase con el degradado que la recorre y los puntos que rebotan, como el agente.
        <>
          <Rebote />
          <span className="agente-vivo">{toast.text}</span>
        </>
      ) : (
        <>
          <Icono kind={toast.kind} />
          <span>{toast.text}</span>
        </>
      )}
      {toast.action && (
        <button className="toast-action" onClick={toast.action.run}>
          {toast.action.label}
        </button>
      )}
      <button className="toast-close" onClick={() => dismiss(toast.id)} aria-label="Cerrar aviso">
        <X size={13} />
      </button>
    </div>
  )
}

/** El avance de la exportación, con tiempo restante y cancelar. */
function Progress({ value }: { value: number }) {
  const since = useStore((s) => s.progressSince)
  const [, tick] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => tick((n) => n + 1), 1000)
    return () => clearInterval(timer)
  }, [])

  const elapsed = (Date.now() - since) / 1000
  const left = value > 0.05 && elapsed > 3 ? (elapsed * (1 - value)) / value : null

  return (
    <div className="toast progress-toast">
      <span>
        Exportando {Math.round(value * 100)} %
        {left !== null ? ` · quedan ${left < 90 ? `${Math.ceil(left)} s` : `${Math.ceil(left / 60)} min`}` : ''}
      </span>
      <button className="toast-action" onClick={cancelExport}>
        Cancelar
      </button>
      <progress value={value} max={1} aria-label="Avance de la exportación" />
    </div>
  )
}

export function Toaster() {
  const all = useStore((s) => s.toasts)
  const progress = useStore((s) => s.progress)
  // Con la isla a la vista, lo que está en marcha (y el avance de exportar) sale en ella.
  const island = useIslandRoom()
  const toasts = island ? all.filter((t) => t.kind !== 'busy') : all
  // Con un diálogo modal abierto no se podrían tocar: esperan a que se cierre.
  const blocked = useStore((s) => s.dialog !== null || s.confirm !== null)
  const stack = useRef<HTMLDivElement>(null)
  const live = useRef<HTMLParagraphElement>(null)
  const announced = useRef(0)
  const visible = !blocked && (toasts.length > 0 || (progress !== null && !island))

  useEffect(() => {
    const element = stack.current!
    if (visible && !element.matches(':popover-open')) element.showPopover()
    else if (!visible && element.matches(':popover-open')) element.hidePopover()
  }, [visible])

  useEffect(() => {
    const latest = toasts.at(-1)
    if (!latest || blocked || latest.id <= announced.current) return
    announced.current = latest.id
    announce(live.current, latest.action ? `${latest.text}. Hay acciones disponibles` : latest.text)
  }, [toasts, blocked])

  return (
    <>
      <p ref={live} className="visually-hidden" aria-live="polite" />
      <div ref={stack} popover="manual" className="toasts" role="region" aria-label="Notificaciones">
        {progress !== null && !island && <Progress value={progress} />}
        {toasts.map((toast) => (
          <Card key={toast.id} toast={toast} />
        ))}
      </div>
    </>
  )
}
