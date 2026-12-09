import { useState } from 'react'
import { SIDE } from '../media/sample'
import { drawShape } from '../media/shapes'
import { search as searchCatalog } from '../model/search'
import { CURATED_ICONS, ICON_NAMES, iconShape, searchIcons } from '../model/icons'
import { LOOKS_OF_SHAPE, MOVES, SHAPE_BASICS, shaped, type ShapeEntry } from '../model/shapes'
import type { Title } from '../model/title'
import { addShape, type TextDrag } from '../store'
import { ALL, Catalog, filterChoices, groupNames } from './Catalog'
import { Dropdown, Dropdowns } from './Dropdown'
import { ModuleHeader } from './ModuleHeader'
import { Tile } from './Tile'
import { TEXT_DRAG } from './Timeline'
import { searchable } from '../i18n/lang'

/** En la miniatura todas caben igual de grandes. */
function small(title: Title, moves: boolean): Title {
  const shape = title.shape!
  const fit = (moves ? 0.6 : 0.76) / Math.max(shape.width, shape.height)
  return {
    ...title,
    shape: { ...shape, width: shape.width * fit, height: Math.max(0.06, shape.height * fit), stroke: shape.stroke && Math.min(0.05, Math.max(0.025, shape.stroke * fit)) },
  }
}

/** Para las animadas, las que mejor se ven en movimiento de cada familia. */
const LIVELY = (() => {
  const by = new Map<string, ShapeEntry[]>()
  for (const s of SHAPE_BASICS) by.set(s.group, [...(by.get(s.group) ?? []), s])
  return [...by.values()].flatMap((list) => list.filter((_, i) => i % Math.max(1, Math.floor(list.length / 18)) === 0).slice(0, 18))
})()

/** Cuántas hay, contando cada manera de pintarlas y de moverse. */
const STILL = SHAPE_BASICS.reduce((sum, s) => sum + LOOKS_OF_SHAPE.length - (s.open ? 1 : 0), 0)
const ANIMATED = LIVELY.length * MOVES.length

/** Formas: con un clic se pone una en el cursor; también se arrastran al timeline. */
export function ShapesPanel({ filter = '', onFilter }: { filter?: string; onFilter?: (value: string) => void }) {
  const [tab, setTab] = useState<'still' | 'live' | 'icons'>('still')
  const animated = tab === 'live'
  const icons = tab === 'icons'
  const [look, setLook] = useState('relleno')
  const [move, setMove] = useState('gira')
  const [chosen, setChosen] = useState(ALL)
  const iconEntries: ShapeEntry[] = !icons
    ? []
    : (filter.trim() ? searchIcons(filter).slice(0, 400) : CURATED_ICONS).flatMap((name) => {
        const shape = iconShape(`icon-${name}`)
        return shape ? [{ kind: `icon-${name}`, name, group: 'Iconos', shape }] : []
      })
  const all = icons ? iconEntries : animated ? LIVELY : SHAPE_BASICS
  const entries = icons ? iconEntries : searchCatalog(all, filter, (shape) => searchable(shape.name, shape.group)).items
  const go = (next: 'still' | 'live' | 'icons') => {
    setTab(next)
    setChosen(ALL)
  }

  return (
    <>
      <ModuleHeader
        title="Formas"
        count={STILL + ANIMATED + ICON_NAMES.length}
        search={filter}
        onSearch={(value) => onFilter?.(value)}
        searchPlaceholder={`Buscar entre ${STILL + ANIMATED + ICON_NAMES.length} formas e iconos`}
        filterOptions={filterChoices(groupNames(all))}
        filterValue={chosen}
        onFilter={setChosen}
      />
      <div className="segmented module-modes" role="tablist" aria-label="Formas">
        <button role="tab" aria-selected={!animated && !icons} aria-pressed={!animated && !icons} title={`${STILL} formas quietas`} onClick={() => go('still')}>
          Quietas
        </button>
        <button role="tab" aria-selected={animated} aria-pressed={animated} title={`${ANIMATED} formas animadas`} onClick={() => go('live')}>
          Animadas
        </button>
        <button role="tab" aria-selected={icons} aria-pressed={icons} title={`${CURATED_ICONS.length} iconos a mano; el buscador llega a los ${ICON_NAMES.length}`} onClick={() => go('icons')}>
          Iconos
        </button>
      </div>
      {!icons && (
        <Dropdowns>
          <Dropdown
            label={animated ? 'Movimiento' : 'Cómo se pinta'}
            value={animated ? move : look}
            onPick={(id) => (animated ? setMove(id) : setLook(id))}
            options={(animated ? MOVES : LOOKS_OF_SHAPE).map(([id, name]) => ({ id, label: name }))}
          />
        </Dropdowns>
      )}
      <Catalog
        key={icons ? `icons-${filter.trim().toLowerCase()}` : animated ? 'live' : 'still'}
        kind={icons ? 'icon-shape' : animated ? 'shape-live' : 'shape'}
        entries={entries.map((s) => ({ ...s, id: s.kind }))}
        chosen={chosen}
        onChosen={setChosen}
        resetKey={`${filter}|${icons ? 'icons' : animated ? 'live' : 'still'}`}
        render={({ kind, name }) => {
          const style = icons ? 'contorno' : animated ? 'relleno' : look
          const anim = animated ? move : undefined
          const title = shaped(kind, style, anim)
          const drag: TextDrag = { shape: title }
          const draw = (g: CanvasRenderingContext2D, time?: number) => {
            g.fillStyle = '#000'
            g.fillRect(0, 0, SIDE, SIDE)
            drawShape(g, small(title, animated), { width: SIDE, height: SIDE }, time)
          }
          return (
            <Tile
              key={`${kind}-${style}-${anim}`}
              fav={[icons ? 'icon-shape' : animated ? 'shape-live' : 'shape', kind]}
              name={name}
              drag={[TEXT_DRAG, JSON.stringify(drag)]}
              onClick={() => addShape(kind, style, anim)}
              loop={animated}
              paint={(g, time) => draw(g, animated ? time : undefined)}
            />
          )
        }}
      />
    </>
  )
}
