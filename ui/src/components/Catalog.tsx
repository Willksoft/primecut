/** Fichas con sus botones de arriba: Todo, favoritos, usados hace poco y cada categoría. */
import { useState } from 'react'
import { useFavorites } from '../favorites'
import { Dropdown, Dropdowns, type Choice } from './Dropdown'

export const ALL = ''
export const MARKED = '★'
export const RECENT = '↺'

/** Los botones. `groups` son las categorías, en orden. */
export function Chips({ groups, value, onPick }: { groups: string[]; value: string; onPick: (group: string) => void }) {
  const options: Choice[] = [
    { id: ALL, label: 'Todo' },
    { id: MARKED, label: '★ Favoritos', section: 'Tuyos' },
    { id: RECENT, label: 'Recientes', section: 'Tuyos' },
    ...groups.map((g) => ({ id: g, label: g, section: 'Categorías' })),
  ]
  return (
    <Dropdowns>
      <Dropdown label="Categoría" options={options} value={value} onPick={onPick} title="Elige una categoría, tus favoritos o lo último que usaste" />
    </Dropdowns>
  )
}

/** Lo que toca enseñar según el botón elegido, repartido en secciones con su título. */
export function sections<T>(entries: T[], chosen: string, kind: string, id: (e: T) => string, group: (e: T) => string, marked: string[], recent: string[]): [string, T[]][] {
  if (chosen === MARKED || chosen === RECENT) {
    const by = new Map(entries.map((e) => [id(e), e]))
    const list = (chosen === MARKED ? marked : recent).flatMap((i) => by.get(i) ?? [])
    return list.length ? [['', list]] : []
  }
  const shown = chosen === ALL ? entries : entries.filter((e) => group(e) === chosen)
  return [...new Set(shown.map(group))].map((name) => [name, shown.filter((e) => group(e) === name)])
}

export const emptyNote = (chosen: string) =>
  chosen === MARKED
    ? 'Aún no hay favoritos. Pasa el ratón por una ficha y pulsa su estrella.'
    : chosen === RECENT
      ? 'Aquí quedan los últimos que uses.'
      : 'No hay nada que se llame así.'

const PAGE = 48
/** En «Todo», cuántas se asoman de cada categoría. */
const PEEK = 8

export function Catalog<T extends { id: string; group: string }>({
  kind,
  entries,
  render,
  grid = 'fx-grid',
}: {
  kind: string
  entries: T[]
  render: (entry: T) => React.ReactNode
  grid?: string
}) {
  const [chosen, setChosen] = useState(ALL)
  const marked = useFavorites((s) => s.marked[kind])
  const recent = useFavorites((s) => s.recent[kind])
  const groups = [...new Set(entries.map((e) => e.group))]
  // Al buscar puede desaparecer la categoría elegida.
  const current = chosen === ALL || chosen === MARKED || chosen === RECENT || groups.includes(chosen) ? chosen : ALL
  const found = sections(entries, current, kind, (e) => e.id, (e) => e.group, marked ?? [], recent ?? [])
  /** Con miles de fichas se enseñan por tandas: si no, el equipo se traba. */
  const [more, setMore] = useState<{ at: string; count: number }>({ at: '', count: PAGE })
  const shown = more.at === current ? more.count : PAGE
  const everything = current === ALL && entries.length > PAGE * 2

  return (
    <>
      <Chips groups={groups} value={current} onPick={setChosen} />
      {!found.length && <p className="note">{emptyNote(current)}</p>}
      {found.map(([name, list]) => {
        const limit = everything ? PEEK : shown
        return (
          <section key={name || current}>
            {name && <h3>{name}</h3>}
            <div className={grid}>{list.slice(0, limit).map(render)}</div>
            {list.length > limit && (
              <button className="secondary" onClick={() => (everything ? setChosen(name) : setMore({ at: current, count: shown + PAGE }))}>
                {everything ? `Ver las ${list.length}` : `Mostrar más (${list.length - limit})`}
              </button>
            )}
          </section>
        )
      })}
    </>
  )
}
