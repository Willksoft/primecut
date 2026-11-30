import { useMemo, useState } from 'react'
import { EMOJI_COUNT, EMOJI_GROUPS, ICON_MOVES, ICON_NAMES, ICON_STYLES, iconPaths, searchIcons } from '../model/icons'
import { stickerTitle } from '../model/graphics'
import { addGraphic, type TextDrag } from '../store'
import { TEXT_DRAG } from './Timeline'

const COLORS = ['#c6f432', '#37e8de', '#0a84ff', '#8b5cf6', '#ff3d81', '#ff7a45', '#ffc247', '#ffffff', '#111312']
/** De cuántos en cuántos se enseñan: miles a la vez dejarían el equipo parado. */
const PAGE = 120

/** Miles de iconos y emojis animados: clic para ponerlos o arrastrarlos al timeline. */
export function Stickers({ kind }: { kind: 'icon' | 'emoji' }) {
  const [query, setQuery] = useState('')
  /** '' = todos los grupos. */
  const [group, setGroup] = useState('')
  const [style, setStyle] = useState(kind === 'icon' ? 'tarjeta' : 'plano')
  const [move, setMove] = useState(kind === 'icon' ? 'draw' : 'pop')
  const [color, setColor] = useState(COLORS[0])
  const [pages, setPages] = useState(1)

  const found = useMemo(
    () => (kind === 'icon' ? searchIcons(query) : [...new Set(EMOJI_GROUPS.filter((g) => !group || g.name === group).flatMap((g) => g.emojis))]),
    [kind, query, group],
  )

  return (
    <>
      {kind === 'icon' ? (
        <input
          className="finder"
          type="search"
          value={query}
          placeholder={`Buscar entre ${ICON_NAMES.length} iconos (casa, corazón…)`}
          aria-label="Buscar iconos"
          onChange={(e) => {
            setQuery(e.target.value)
            setPages(1)
          }}
        />
      ) : (
        <div className="chips" role="group" aria-label={`${EMOJI_COUNT} emojis`}>
          <button
            className="chip"
            aria-pressed={!group}
            onClick={() => {
              setGroup('')
              setPages(1)
            }}
          >
            Todos
          </button>
          {EMOJI_GROUPS.map((g) => (
            <button
              key={g.name}
              className="chip"
              aria-pressed={group === g.name}
              onClick={() => {
                setGroup(g.name)
                setPages(1)
              }}
            >
              {g.name}
            </button>
          ))}
        </div>
      )}
      <div className="pickers">
        <select value={style} aria-label="Estilo" onChange={(e) => setStyle(e.target.value)}>
          {ICON_STYLES.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <select value={move} aria-label="Movimiento" onChange={(e) => setMove(e.target.value)}>
          {ICON_MOVES.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </div>
      <div className="swatches" role="group" aria-label="Color">
        {COLORS.map((c) => (
          <button key={c} aria-pressed={color === c} aria-label={`Color ${c}`} style={{ background: c }} onClick={() => setColor(c)} />
        ))}
      </div>
      <div className="stickers">
        {found.slice(0, pages * PAGE).map((item) => {
          const title = () => stickerTitle(kind, item, style, move, color)
          return (
            <button
              key={item}
              title={item}
              aria-label={`Poner ${item}`}
              draggable
              onClick={() => void addGraphic(title())}
              onDragStart={(e) => {
                const drag: TextDrag = { shape: title() }
                e.dataTransfer.setData(TEXT_DRAG, JSON.stringify(drag))
                e.dataTransfer.effectAllowed = 'copy'
              }}
            >
              {kind === 'emoji' ? (
                item
              ) : (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  {iconPaths(item).map((d, i) => (
                    <path key={i} d={d} />
                  ))}
                </svg>
              )}
            </button>
          )
        })}
      </div>
      {found.length > pages * PAGE && (
        <button className="secondary" onClick={() => setPages(pages + 1)}>
          Mostrar más ({found.length - pages * PAGE})
        </button>
      )}
      {!found.length && <p className="note">No hay ningún icono que se llame así.</p>}
    </>
  )
}
