/** La cabecera de todos los módulos: nombre, filtros y acciones; debajo el buscador y las categorías. */
import { AudioLines, Blend, Blocks, Captions, Code, Info, MediaStack, Motion, Plug, Search, Shapes, SlidersHorizontal, Sparkles, Sphere, Templates, Transition, Type, Video, X } from '../icons'
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { showLibrary } from '../layout'
import { Dropdown, type Choice } from './Dropdown'
import { ModuleTabs } from './ModuleTabs'
import { locale } from '../i18n/lang'

type Place = { left: number; top: number; width: number; up: boolean; maxHeight: number }

/** El mismo icono que el módulo tiene en la barra de arriba. */
const ICONS: Record<string, typeof Type> = {
  Medios: MediaStack,
  Audio: AudioLines,
  Texto: Type,
  Subtítulos: Captions,
  Transiciones: Transition,
  Efectos: Sparkles,
  Formas: Shapes,
  Materiales: Sphere,
  Animaciones: Motion,
  Plugins: Plug,
  Cámaras: Video,
  Gráficos: Blocks,
  LUTs: Blend,
  Plantillas: Templates,
  Código: Code,
}

/** Nombre del módulo, botón de filtros y acciones; el buscador a todo lo ancho y las categorías en pestañas. */
export function ModuleHeader({
  title,
  count,
  search,
  onSearch,
  searchPlaceholder = 'Buscar',
  searchLabel,
  filterOptions,
  filterValue = '',
  onFilter,
  filterTitle = 'Elegir una categoría, tus favoritos o lo último que usaste',
  action,
  allValue = '',
  tabs = true,
  hint,
}: {
  title: string
  count?: number
  /** Sin `onSearch` no lleva buscador (el módulo «Código» no tiene nada que buscar). */
  search?: string
  onSearch?: (value: string) => void
  searchPlaceholder?: string
  searchLabel?: string
  filterOptions?: Choice[]
  filterValue?: string
  onFilter?: (value: string) => void
  filterTitle?: string
  action?: ReactNode
  /** El valor de «todo»: con él no se enseña el chip del filtro. */
  allValue?: string
  /** Sin pestañas de categorías (el módulo ya tiene las suyas): el filtro elegido sale en un chip. */
  tabs?: boolean
  /** Cómo se usa el módulo: se lee al pasar por encima del icono de ayuda. */
  hint?: string
}) {
  const chosen = filterOptions?.find((option) => option.id === filterValue)
  const Icon = ICONS[title]
  return (
    <div className="module-head">
      <div className="module-head-row">
        <h2>
          {Icon && <Icon size={17} aria-hidden />}
          {title}
          {count !== undefined && (
            <span className="module-count" aria-label={`${count} elementos`}>
              {count.toLocaleString(locale)}
            </span>
          )}
        </h2>
        {hint && (
          <span className="module-hint" role="img" aria-label={hint} title={hint} tabIndex={0}>
            <Info size={14} aria-hidden />
          </span>
        )}
        {filterOptions && onFilter && (
          <Dropdown
            label="Filtros"
            icon={<SlidersHorizontal size={15} aria-hidden />}
            title={filterTitle}
            className={`filter-button${filterValue !== allValue ? ' active' : ''}`}
            options={filterOptions}
            value={filterValue}
            onPick={onFilter}
          />
        )}
        {action && <div className="module-actions">{action}</div>}
        <button type="button" className="icon module-close" onClick={() => showLibrary(false)} aria-label="Cerrar el panel" title="Cerrar el panel (se abre pulsando un módulo)">
          <X size={14} aria-hidden />
        </button>
      </div>
      {onSearch && (
        <label className="search module-search">
          <Search size={13} aria-hidden />
          <input type="search" value={search ?? ''} onChange={(e) => onSearch(e.target.value)} placeholder={searchPlaceholder} aria-label={searchLabel ?? `Buscar en ${title}`} />
        </label>
      )}
      {tabs && filterOptions && onFilter && <ModuleTabs label={`Categorías de ${title}`} options={filterOptions} value={filterValue} onPick={onFilter} />}
      {!tabs && chosen && filterValue !== allValue && onFilter && (
        <span className="filter-chip">
          <span>{chosen.label}</span>
          <button type="button" aria-label={`Quitar el filtro ${chosen.label}`} title="Quitar el filtro" onClick={() => onFilter(allValue)}>
            <X size={11} aria-hidden />
          </button>
        </span>
      )}
    </div>
  )
}

export interface MenuItem {
  id: string
  label: string
  run: () => void
  icon?: ReactNode
  /** Un título encima de las entradas que van juntas. */
  group?: string
  disabled?: boolean
  /** Por qué está apagada. */
  reason?: string
}

/** Un botón que abre un menú con apartados; se maneja con el teclado y se cierra al pulsar fuera. `look` cambia sus clases y `extra` va detrás del texto. */
export function MenuButton({ label, items, icon, title, compact, look, extra, sinIa }: { label: string; items: MenuItem[]; icon?: ReactNode; title?: string; compact?: boolean; look?: string; extra?: ReactNode; sinIa?: boolean }) {
  const [place, setPlace] = useState<Place | null>(null)
  const button = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const listId = useId()

  const open = () => {
    const box = button.current!.getBoundingClientRect()
    const below = window.innerHeight - box.bottom - 12
    const above = box.top - 12
    const up = below < 260 && above > below
    const width = Math.max(box.width, 250)
    setPlace({
      left: Math.max(8, Math.min(box.left + box.width - width, window.innerWidth - 8 - width)),
      top: up ? box.top - 4 : box.bottom + 4,
      width,
      up,
      maxHeight: Math.max(180, Math.min(460, up ? above : below)),
    })
  }

  const close = (back = false) => {
    setPlace(null)
    if (back) button.current?.focus()
  }

  useEffect(() => {
    if (!place) return
    list.current?.querySelector<HTMLElement>('[role="menuitem"]:not([disabled])')?.focus()
    const outside = (e: PointerEvent) => {
      const at = e.target as Node
      if (!list.current?.contains(at) && !button.current?.contains(at)) setPlace(null)
    }
    const away = (e: Event) => {
      if (!list.current?.contains(e.target as Node)) setPlace(null)
    }
    const escape = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      setPlace(null)
      button.current?.focus()
    }
    document.addEventListener('pointerdown', outside, true)
    window.addEventListener('scroll', away, true)
    window.addEventListener('resize', away)
    window.addEventListener('keydown', escape, true)
    return () => {
      document.removeEventListener('pointerdown', outside, true)
      window.removeEventListener('scroll', away, true)
      window.removeEventListener('resize', away)
      window.removeEventListener('keydown', escape, true)
    }
  }, [place])

  const entries = () => [...(list.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([disabled])') ?? [])]

  const move = (e: KeyboardEvent) => {
    const all = entries()
    const at = all.indexOf(document.activeElement as HTMLElement)
    if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      close(true)
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      all[(at + (e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length]?.focus()
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault()
      all[e.key === 'Home' ? 0 : all.length - 1]?.focus()
    } else if (e.key === 'Tab') close()
  }

  let group: string | undefined
  return (
    <>
      <button
        ref={button}
        type="button"
        className={look ?? `dropdown menu-button${compact ? ' compact' : ''}`}
        data-sin-ia={sinIa || undefined}
        aria-haspopup="menu"
        aria-expanded={place !== null}
        aria-controls={place ? listId : undefined}
        aria-label={label}
        title={title ?? label}
        onClick={() => (place ? close() : open())}
        onKeyDown={(e) => {
          if (!place && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
            e.preventDefault()
            open()
          }
        }}
      >
        {icon}
        {!compact && <span>{label}</span>}
        {extra}
      </button>
      {place &&
        createPortal(
          <div
            ref={list}
            id={listId}
            role="menu"
            data-sin-ia={sinIa || undefined}
            className="menu-list glass"
            aria-label={label}
            style={{
              left: place.left,
              width: place.width,
              maxHeight: place.maxHeight,
              ...(place.up ? { bottom: window.innerHeight - place.top } : { top: place.top }),
            }}
            onKeyDown={move}
          >
            {items.map((item) => {
              const heading = item.group !== group && item.group ? item.group : null
              group = item.group
              return (
                <div key={item.id} role="none">
                  {heading && <h4>{heading}</h4>}
                  <button
                    type="button"
                    role="menuitem"
                    disabled={item.disabled}
                    title={item.disabled ? item.reason : undefined}
                    onClick={() => {
                      close(true)
                      item.run()
                    }}
                  >
                    {item.icon && <i aria-hidden>{item.icon}</i>}
                    <span>{item.label}</span>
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
