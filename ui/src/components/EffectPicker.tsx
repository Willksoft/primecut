/**
 * «Añadir efecto» dentro de las propiedades, como en After Effects: un buscador con todos los efectos, por grupos,
 * sin tener que ir al panel FX. Al elegir uno se pone en la lista de «Efectos puestos» y queda abierto para ajustarlo.
 */
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { commands } from '../commands'
import { searchable } from '../i18n/lang'
import { Check, Plus, Search, X } from '../icons'
import { ALL_EFFECTS } from '../model/fx'

/** Sin tildes ni mayúsculas, para que «vineta» encuentre «Viñeta». */
const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export function EffectPicker({ ids, worn }: { ids: Set<number>; /** Los que ya lleva el clip. */ worn: string[] }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState('')
  const box = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return
    input.current?.focus({ preventScroll: true })
    // La tarjeta suele quedar abajo del panel: se sube hasta que se vea la lista.
    box.current?.scrollIntoView?.({ block: 'nearest' })
  }, [open])

  if (!open)
    return (
      <button className="secondary effect-add" onClick={() => setOpen(true)} aria-expanded="false">
        <Plus size={14} aria-hidden /> Añadir efecto
      </button>
    )

  // Primero los que traen controles propios («Pro · …»): son los que se ajustan por dentro, como en After Effects.
  // La lista cambia (efectos propios que entran y salen): se lee entera cada vez que se abre.
  const sorted = [...ALL_EFFECTS].sort((a, b) => Number(b.group.startsWith('Pro · ')) - Number(a.group.startsWith('Pro · ')))
  const groups = [...new Set(sorted.map((e) => e.group))]
  const q = plain(query.trim())
  const matching = sorted.filter((e) => !q || plain(searchable(e.name, e.group)).includes(q))
  const found = group ? matching.filter((e) => e.group === group) : matching
  const shown = groups.map((name) => ({ name, effects: found.filter((e) => e.group === name) })).filter((g) => g.effects.length)

  const close = () => {
    setOpen(false)
    setQuery('')
    setGroup('')
  }

  const add = (id: string) => {
    commands.addEffect(id, ids)
    close()
  }

  /** Flechas para recorrer la lista desde el buscador, Intro para poner el primero y Escape para cerrar. */
  const keys = (e: KeyboardEvent) => {
    // En el desplegable de grupos, Escape cierra el desplegable y no la lista entera.
    const choosing = e.target instanceof HTMLSelectElement || e.target instanceof HTMLOptionElement
    if (e.key === 'Escape') e.stopPropagation()
    if (choosing) return
    if (e.key === 'Escape') return close()
    const searching = e.target === input.current
    if (searching && e.key === 'Enter' && shown.length) {
      e.preventDefault()
      return add(shown[0].effects[0].id)
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    e.stopPropagation()
    const rows = [...(box.current?.querySelectorAll<HTMLButtonElement>('.effect-picker-list button') ?? [])]
    const at = searching ? -1 : rows.indexOf(e.target as HTMLButtonElement)
    const next = at + (e.key === 'ArrowDown' ? 1 : -1)
    if (next < 0) input.current?.focus()
    else rows[next]?.focus()
  }

  return (
    <div className="effect-picker" ref={box} role="group" aria-label="Añadir efecto" onKeyDown={keys}>
      <div className="effect-picker-bar">
        <label className="search effect-picker-search">
          <Search size={13} aria-hidden />
          <input ref={input} type="search" value={query} placeholder="Buscar un efecto" aria-label="Buscar un efecto" onChange={(e) => setQuery(e.target.value)} />
        </label>
        <button className="icon" onClick={close} aria-label="Cerrar la lista de efectos" title="Cerrar">
          <X size={14} aria-hidden />
        </button>
      </div>
      <select value={group} onChange={(e) => setGroup(e.target.value)} aria-label="Grupo de efectos">
        <option value="">Todos los grupos</option>
        {groups.map((g) => (
          <option key={g} value={g}>
            {g}
          </option>
        ))}
      </select>
      <div className="effect-picker-list">
        {shown.map((g) => (
          <section key={g.name} aria-label={g.name}>
            {!group && <h4>{g.name}</h4>}
            {g.effects.map((e) => {
              const has = worn.includes(e.id)
              return (
                <button key={e.id} disabled={has} onClick={() => add(e.id)} aria-label={`Añadir ${e.name}`} title={has ? 'Ya puesto' : e.name}>
                  <span>{e.name}</span>
                  {has && <Check size={13} aria-hidden />}
                </button>
              )
            })}
          </section>
        ))}
        {!found.length && <p className="note">Ningún efecto con ese nombre.</p>}
        {!found.length && matching.length > 0 && (
          <button className="link" onClick={() => setGroup('')}>
            Buscar en todos los grupos
          </button>
        )}
      </div>
    </div>
  )
}
