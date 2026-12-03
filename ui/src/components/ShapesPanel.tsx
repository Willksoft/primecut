import { useState } from 'react'
import { SIDE } from '../media/sample'
import { drawShape } from '../media/shapes'
import { LOOKS_OF_SHAPE, MOVES, SHAPE_BASICS, shaped, type ShapeEntry } from '../model/shapes'
import type { Title } from '../model/title'
import { addShape, type TextDrag } from '../store'
import { ALL, Catalog, filterChoices, groupNames } from './Catalog'
import { Dropdown, Dropdowns } from './Dropdown'
import { ModuleHeader } from './ModuleHeader'
import { Tile } from './Tile'
import { TEXT_DRAG } from './Timeline'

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

const plain = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

/** Formas: con un clic se pone una en el cursor; también se arrastran al timeline. */
export function ShapesPanel({ filter = '', onFilter }: { filter?: string; onFilter?: (value: string) => void }) {
  const [animated, setAnimated] = useState(false)
  const [look, setLook] = useState('relleno')
  const [move, setMove] = useState('gira')
  const [chosen, setChosen] = useState(ALL)
  const all = animated ? LIVELY : SHAPE_BASICS
  const wanted = plain(filter.trim())
  const entries = all.filter((shape) => !wanted || plain(`${shape.name} ${shape.group}`).includes(wanted))

  return (
    <>
      <ModuleHeader
        title="Formas"
        count={STILL + ANIMATED}
        search={filter}
        onSearch={(value) => onFilter?.(value)}
        searchPlaceholder={`Buscar entre ${STILL + ANIMATED} formas`}
        filterOptions={filterChoices(groupNames(all))}
        filterValue={chosen}
        onFilter={setChosen}
        action={
          <div className="segmented" role="tablist" aria-label="Formas">
            <button role="tab" aria-selected={!animated} aria-pressed={!animated} onClick={() => setAnimated(false)}>
              Quietas ({STILL})
            </button>
            <button role="tab" aria-selected={animated} aria-pressed={animated} onClick={() => setAnimated(true)}>
              Animadas ({ANIMATED})
            </button>
          </div>
        }
      />
      <Dropdowns>
        <Dropdown
          label={animated ? 'Movimiento' : 'Cómo se pinta'}
          value={animated ? move : look}
          onPick={(id) => (animated ? setMove(id) : setLook(id))}
          options={(animated ? MOVES : LOOKS_OF_SHAPE).map(([id, name]) => ({ id, label: name }))}
        />
      </Dropdowns>
      <Catalog
        key={animated ? 'live' : 'still'}
        kind={animated ? 'shape-live' : 'shape'}
        entries={entries.map((s) => ({ ...s, id: s.kind }))}
        chosen={chosen}
        onChosen={setChosen}
        resetKey={`${filter}|${animated ? 'live' : 'still'}`}
        render={({ kind, name }) => {
          const style = animated ? 'relleno' : look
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
              fav={[animated ? 'shape-live' : 'shape', kind]}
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
