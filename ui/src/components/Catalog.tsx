/** Fichas con sus filtros y un paginador único para todo el módulo. */
import { useRef, useState } from 'react'
import { useFavorites } from '../favorites'
import { Dropdown, Dropdowns, type Choice } from './Dropdown'
import { pageGroups, Pager, TILE_PAGE, usePager } from './Pager'

export const ALL = ''
export const MARKED = '★'
export const RECENT = '↺'

/** Las categorías de las fichas, en el orden en que salen. */
export const groupNames = <T extends { group: string }>(entries: T[]): string[] => [...new Set(entries.map((entry) => entry.group))]

/** Las opciones del botón de filtros: todo, tus favoritos, lo último y cada categoría. */
export function filterChoices(groups: string[]): Choice[] {
  return [
    { id: ALL, label: 'Todo' },
    { id: MARKED, label: '★ Favoritos', section: 'Tuyos' },
    { id: RECENT, label: 'Recientes', section: 'Tuyos' },
    ...groups.map((group) => ({ id: group, label: group, section: 'Categorías' })),
  ]
}

/** Los botones. `groups` son las categorías, en orden. */
export function Chips({ groups, value, onPick }: { groups: string[]; value: string; onPick: (group: string) => void }) {
  return (
    <Dropdowns>
      <Dropdown label="Categoría" options={filterChoices(groups)} value={value} onPick={onPick} title="Elige una categoría, tus favoritos o lo último que usaste" />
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

export function Catalog<T extends { id: string; group: string }>({
  kind,
  entries,
  render,
  grid = 'fx-grid',
  chosen: outerChosen,
  onChosen,
  resetKey = '',
}: {
  kind: string
  entries: T[]
  render: (entry: T) => React.ReactNode
  grid?: string
  /** Con esto el filtro vive en la cabecera del módulo y aquí no se repiten los botones. */
  chosen?: string
  onChosen?: (chosen: string) => void
  /** Lo que, al cambiar, vuelve a la primera página (el buscador, por ejemplo). */
  resetKey?: string
}) {
  const [inner, setInner] = useState(ALL)
  const chosen = outerChosen ?? inner
  const pick = onChosen ?? setInner
  const marked = useFavorites((s) => s.marked[kind])
  const recent = useFavorites((s) => s.recent[kind])
  const groups = groupNames(entries)
  // Al buscar puede desaparecer la categoría elegida.
  const current = chosen === ALL || chosen === MARKED || chosen === RECENT || groups.includes(chosen) ? chosen : ALL
  const found = sections(entries, current, kind, (e) => e.id, (e) => e.group, marked ?? [], recent ?? [])
  const total = found.reduce((sum, [, list]) => sum + list.length, 0)
  const top = useRef<HTMLDivElement>(null)
  const pager = usePager(total, TILE_PAGE, `${kind}|${current}|${resetKey}`, top)

  return (
    <>
      {outerChosen === undefined && <Chips groups={groups} value={current} onPick={pick} />}
      <div ref={top}>
        {!found.length && <p className="note">{emptyNote(current)}</p>}
        {pageGroups(found, pager.from, pager.to).map(([name, list], index) => (
          <section key={name || `${current}-${index}`}>
            {name && <h3>{name}</h3>}
            <div className={grid}>{list.map(render)}</div>
          </section>
        ))}
      </div>
      <Pager page={pager.page} pages={pager.pages} onPage={pager.go} />
    </>
  )
}
