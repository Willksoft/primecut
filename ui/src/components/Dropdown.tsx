/** Un desplegable para elegir categoría o subcategoría: un solo botón que enseña lo elegido y abre la lista con sus apartados. */
import { Check, ChevronDown } from 'lucide-react'
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

export type Choice = {
  id: string
  label: string
  /** Una línea pequeña a la derecha (cuántos hay, por ejemplo). */
  note?: string
  /** Los que comparten apartado salen juntos bajo su título. */
  section?: string
  /** Una línea que explica la opción, debajo de su nombre. */
  hint?: string
  /** Un dibujo pequeño delante del nombre. */
  art?: ReactNode
}

type Place = { left: number; top: number; width: number; maxHeight: number; up: boolean }

export function Dropdown({
  label,
  options,
  value,
  onPick,
  title,
  className,
  icon,
  wide,
}: {
  /** Qué se está eligiendo («Categoría», «Estilo»…): sale pequeño dentro del botón y como nombre accesible. */
  label: string
  options: Choice[]
  value: string
  onPick: (id: string) => void
  title?: string
  className?: string
  /** Solo un icono en el botón (el nombre de lo elegido queda como nombre accesible). */
  icon?: ReactNode
  /** Ancho mínimo de la lista. */
  wide?: number
}) {
  const [place, setPlace] = useState<Place | null>(null)
  const button = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const listId = useId()
  const current = options.find((o) => o.id === value) ?? options[0]

  const open = () => {
    const box = button.current!.getBoundingClientRect()
    const below = window.innerHeight - box.bottom - 12
    const above = box.top - 12
    const up = below < 220 && above > below
    const room = up ? above : below
    const width = Math.max(box.width, wide ?? 200)
    setPlace({ left: Math.max(8, Math.min(box.left, window.innerWidth - 8 - width)), top: up ? box.top - 4 : box.bottom + 4, width, maxHeight: Math.max(160, Math.min(420, room)), up })
  }
  const close = (back = false) => {
    setPlace(null)
    if (back) button.current?.focus()
  }

  // Abierto: se cierra al pulsar fuera, al desplazar o al cambiar el tamaño; al abrir, la elegida recibe el foco.
  useEffect(() => {
    if (!place) return
    list.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus()
    const outside = (e: PointerEvent) => {
      const at = e.target as Node
      if (!list.current?.contains(at) && !button.current?.contains(at)) setPlace(null)
    }
    const away = (e: Event) => {
      if (!list.current?.contains(e.target as Node)) setPlace(null)
    }
    document.addEventListener('pointerdown', outside, true)
    window.addEventListener('scroll', away, true)
    window.addEventListener('resize', away)
    return () => {
      document.removeEventListener('pointerdown', outside, true)
      window.removeEventListener('scroll', away, true)
      window.removeEventListener('resize', away)
    }
  }, [place])

  const move = (e: KeyboardEvent) => {
    const items = [...(list.current?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])]
    const at = items.indexOf(document.activeElement as HTMLElement)
    if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      close(true)
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      items[(at + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus()
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault()
      items[e.key === 'Home' ? 0 : items.length - 1]?.focus()
    } else if (e.key === 'Tab') close()
  }

  let section: string | undefined
  return (
    <>
      <button
        ref={button}
        type="button"
        className={`dropdown ${icon ? 'dropdown-icon' : ''} ${className ?? ''}`.trim()}
        aria-haspopup="listbox"
        aria-expanded={place !== null}
        aria-controls={place ? listId : undefined}
        aria-label={`${label}: ${current?.label ?? ''}`}
        title={title}
        onClick={() => (place ? close() : open())}
        onKeyDown={(e) => {
          if (!place && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
            e.preventDefault()
            open()
          }
        }}
      >
        {icon ?? (
          <>
            <small>{label}</small>
            <span>{current?.label}</span>
            <ChevronDown size={14} aria-hidden />
          </>
        )}
      </button>
      {place &&
        createPortal(
          <div
            ref={list}
            id={listId}
            className="dropdown-list"
            role="listbox"
            aria-label={label}
            style={{ left: place.left, width: place.width, maxHeight: place.maxHeight, ...(place.up ? { bottom: window.innerHeight - place.top } : { top: place.top }) }}
            onKeyDown={move}
          >
            {options.map((o) => {
              const heading = o.section !== section && o.section ? o.section : null
              section = o.section
              return (
                <div key={o.id || 'todo'} role="none">
                  {heading && <h4>{heading}</h4>}
                  <button
                    type="button"
                    role="option"
                    aria-selected={o.id === current?.id}
                    onClick={() => {
                      onPick(o.id)
                      close(true)
                    }}
                  >
                    {o.art && <i className="dropdown-art">{o.art}</i>}
                    <span>
                      {o.label}
                      {o.hint && <em>{o.hint}</em>}
                    </span>
                    {o.note && <small>{o.note}</small>}
                    {o.id === current?.id && <Check size={13} aria-hidden />}
                  </button>
                </div>
              )
            })}
          </div>,
          document.body,
        )}
    </>
  )
}

/** Varios desplegables en una fila (categoría y, a su lado, la subcategoría), pegada arriba al desplazar el panel. */
export function Dropdowns({ children }: { children: React.ReactNode }) {
  return <div className="dropdowns">{children}</div>
}
