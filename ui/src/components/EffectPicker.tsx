/**
 * «Añadir efecto» dentro de las propiedades, como en After Effects: un buscador con todos los efectos, por grupos,
 * sin tener que ir al panel FX. Al elegir uno se pone en la lista de «Efectos puestos» y queda abierto para ajustarlo.
 */
import { useEffect, useRef, useState } from 'react'
import { commands } from '../commands'
import { Plus, Search } from '../icons'
import { ALL_EFFECTS } from '../model/fx'

/** Sin tildes ni mayúsculas, para que «resplandor» encuentre «Resplandor» y «caleidoscopio», «Caleidoscopio». */
const plain = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Cuántos resultados se enseñan a la vez: con cientos de efectos, el buscador es lo que ayuda. */
const SHOWN = 60

export function EffectPicker({ ids, worn }: { ids: Set<number>; /** Los que ya lleva el clip. */ worn: string[] }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState('')
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) input.current?.focus()
  }, [open])

  // Primero los que traen controles propios («Pro · …»): son los que se ajustan por dentro, como en After Effects.
  // La lista cambia (efectos propios que entran y salen): se lee entera cada vez que se abre.
  const sorted = open ? [...ALL_EFFECTS].sort((a, b) => Number(b.group.startsWith('Pro · ')) - Number(a.group.startsWith('Pro · '))) : []
  const groups = [...new Set(sorted.map((e) => e.group))]
  const q = plain(query.trim())
  const found = sorted.filter((e) => (!group || e.group === group) && (!q || plain(e.name).includes(q) || plain(e.group).includes(q)))

  const close = () => {
    setOpen(false)
    setQuery('')
  }

  if (!open)
    return (
      <button className="secondary effect-add" onClick={() => setOpen(true)} aria-expanded="false">
        <Plus size={14} /> Añadir efecto
      </button>
    )

  return (
    <div className="effect-picker" role="group" aria-label="Añadir efecto" onKeyDown={(e) => e.key === 'Escape' && close()}>
      <div className="effect-picker-bar">
        <label className="effect-picker-search">
          <Search size={13} />
          <input
            ref={input}
            type="search"
            value={query}
            placeholder="Buscar un efecto"
            aria-label="Buscar un efecto"
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <select value={group} onChange={(e) => setGroup(e.target.value)} aria-label="Grupo de efectos">
          <option value="">Todos los grupos</option>
          {groups.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
        <button className="icon" onClick={close} aria-label="Cerrar la lista de efectos" title="Cerrar">
          ×
        </button>
      </div>
      <ul className="effect-picker-list">
        {found.slice(0, SHOWN).map((e) => (
          <li key={e.id}>
            <button
              onClick={() => {
                commands.addEffect(e.id, ids)
                close()
              }}
              aria-label={`Añadir ${e.name}`}
            >
              <span>{e.name}</span>
              <small>{worn.includes(e.id) ? 'Ya puesto' : e.group}</small>
            </button>
          </li>
        ))}
        {!found.length && <li className="note">Ningún efecto con ese nombre.</li>}
        {found.length > SHOWN && <li className="note">{`Hay ${found.length - SHOWN} más: escribe para afinar.`}</li>}
      </ul>
    </div>
  )
}
