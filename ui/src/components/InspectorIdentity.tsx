import { useEffect, useRef, useState } from 'react'
import { commands } from '../commands'
import { TAGS, tagById } from '../model/tags'

/** Nombre propio del elemento y color de su tarjeta, arriba del inspector. */
export function InspectorIdentity({
  id,
  name,
  tag,
  automatic,
  ids,
}: {
  /** Solo con un elemento elegido; con varios, se cambia el color. */
  id?: number
  name?: string
  tag?: string
  /** El nombre que sale cuando no hay uno propio. */
  automatic: string
  ids: Set<number>
}) {
  const [draft, setDraft] = useState(name ?? '')
  const written = useRef(name ?? '')
  const cancelled = useRef(false)

  useEffect(() => {
    setDraft(name ?? '')
    written.current = name ?? ''
  }, [id, name])

  const save = () => {
    if (cancelled.current) {
      cancelled.current = false
      setDraft(name ?? '')
      written.current = name ?? ''
      return
    }
    if (id === undefined) return
    const clean = written.current.trim()
    if (clean !== (name ?? '')) commands.renameClip(id, clean)
  }

  const selected = tagById(tag)?.id

  return (
    <div className="inspector-identity">
      {id !== undefined && (
        <label className="field inspector-name-field">
          <span>Nombre</span>
          <input
            type="text"
            maxLength={60}
            value={draft}
            placeholder={automatic}
            onFocus={() => (cancelled.current = false)}
            onChange={(e) => {
              setDraft(e.target.value)
              written.current = e.target.value
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                cancelled.current = false
                e.currentTarget.blur()
              } else if (e.key === 'Escape') {
                cancelled.current = true
                e.currentTarget.blur()
              }
            }}
            onBlur={save}
          />
        </label>
      )}
      <div className="tag-picker" role="group" aria-label="Color de la tarjeta">
        {TAGS.map((option) => (
          <button
            key={option.id}
            type="button"
            className="tag-swatch"
            style={{ background: option.color }}
            aria-label={option.name}
            title={option.name}
            aria-pressed={selected === option.id}
            onClick={() => commands.setTag(ids, option.id)}
          />
        ))}
        <button
          type="button"
          className="tag-swatch none"
          aria-label="Sin color"
          title="Sin color"
          aria-pressed={!selected}
          onClick={() => commands.setTag(ids, undefined)}
        >
          ×
        </button>
      </div>
    </div>
  )
}
