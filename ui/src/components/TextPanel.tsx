/** El módulo «Texto»: estilos, textos animados y movimientos, juntos en «Todo» o cada uno en su pestaña. */
import { Captions, Ellipsis, Plus, Shuffle, X } from '../icons'
import { useMemo, useState } from 'react'
import { commands, textTargets } from '../commands'
import { useFavorites } from '../favorites'
import { SIDE } from '../media/sample'
import { drawTitle, type Moment } from '../media/titles'
import { ANIMATION_TIME, everyEffect, KINDS, loopOf, LOOPS, motionId, motionOf, MOTIONS, ORDERS, ordersOf, UNITS, type Order, type Unit } from '../model/anim'
import type { ProjectText } from '../model/library'
import type { MyPack } from '../model/mylibrary'
import { search as searchCatalog } from '../model/search'
import { PACKS, type TextPack } from '../model/textpacks'
import { projectTextStyles } from '../model/textstyles'
import { STYLES, type Title } from '../model/title'
import { useMyLibrary } from '../myLibrary'
import { removeStyle, useMyStyles } from '../myStyles'
import { useStore, type TextDrag, type TextTab } from '../store'
import { useEditor } from '../textStudio'
import { useReady } from '../useReady'
import { ALL, Catalog, emptyNote, filterChoices, groupNames, sections } from './Catalog'
import { MenuButton, ModuleHeader } from './ModuleHeader'
import { Dock } from './Dock'
import { Amount, NEED_VIDEO } from './Panels'
import { firstOfGroups, LoadMore, TILE_STEP, useScrollLoad } from './ScrollLoad'
import { MyPackTile, PackTile, ProjectTextTile } from './TextPackTiles'
import { Tile } from './Tile'
import { TEXT_DRAG } from './Timeline'
import { searchable } from '../i18n/lang'

const plain = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

const TABS: [TextTab, string][] = [
  ['all', 'Todo'],
  ['styles', 'Estilos'],
  ['animations', 'Animados'],
  ['moves', 'Movimientos'],
]

const textDrag = (data: TextDrag): [string, string] => [TEXT_DRAG, JSON.stringify(data)]

/** Un texto de muestra sobre negro. */
function paintTitle(g: CanvasRenderingContext2D, title: Title, moment?: Moment): void {
  g.fillStyle = '#000'
  g.fillRect(0, 0, SIDE, SIDE)
  g.drawImage(drawTitle(title, { width: SIDE, height: SIDE }, moment), 0, 0)
}

/** El estilo en pequeño, con la letra agrandada para que se lea. */
const preview = (style: Omit<Title, 'text'>): Title => ({
  ...style,
  text: 'Texto',
  size: Math.min(0.3, style.size * 2.6),
  x: 0.5,
  y: 0.5,
})

type Kind = 'animIn' | 'animOut' | 'animLoop'
const KINDS_OF_TIME: [Kind, string][] = [
  ['animIn', 'Entrada'],
  ['animOut', 'Salida'],
  ['animLoop', 'Mientras dura'],
]
/** Las de muestra: dos líneas, para que se note la diferencia entre letra, palabra y línea. */
const DEMO: Title = { text: 'Texto en\nmarcha', size: 0.17, color: '#ffffff', box: false, bold: true, align: 'center', x: 0.5, y: 0.5, animTime: 1 }
const LENGTH = 4

/** La ficha de un movimiento: se ve en marcha y, al pulsarla, se pone en los textos elegidos. */
function moveTile(kind: Kind, id: string, name: string, pressed: boolean) {
  return (
    <Tile
      key={`${kind}-${id}`}
      name={name}
      loop
      drag={textDrag({ animation: { kind, id } })}
      pressed={pressed}
      onClick={() => commands.setAnimation(kind, id)}
      paint={(g, seconds) => {
        // El bucle dura dos segundos de muestra; la entrada y la salida, uno, y una pausa.
        const p = Math.min(1, (seconds % 1.6) / 1.05)
        const time = kind === 'animIn' ? p : kind === 'animOut' ? LENGTH - 1 + p : 1 + (seconds % 2)
        paintTitle(g, { ...DEMO, [kind]: id }, { time, length: LENGTH })
      }}
    />
  )
}

function Animations({ search, group }: { search: string; group: string }) {
  const items = useStore((s) => s.items)
  useStore((s) => s.selection)
  const [kind, setKind] = useState<Kind>('animIn')
  const [unit, setUnit] = useState<Unit>('char')
  const [order, setOrder] = useState<Order>('forward')
  const [all, setAll] = useState(true)
  const ids = textTargets()
  const current = items.find((i) => ids.has(i.id))?.title
  const chosen = kind === 'animLoop' ? current?.animLoop : motionOf(current?.[kind])?.id

  const tile = (id: string, name: string) => moveTile(kind, id, name, chosen === id)

  const looping = kind === 'animLoop'
  const pool = looping
    ? LOOPS.map((loop) => ({ id: loop.id, name: loop.name, group: 'Bucles' }))
    : all
      ? everyEffect()
      : KINDS
  const shown = searchCatalog(pool.filter((k) => group === ALL || k.group === group), search, (k) => searchable(k.name, k.group)).items
  const groups = groupNames(shown).map((name): [string, typeof shown] => [name, shown.filter((k) => k.group === name)])
  const scroll = useScrollLoad(shown.length, TILE_STEP, `${search}|${group}|${kind}|${all}|${unit}|${order}`)
  const page = firstOfGroups(groups, scroll.shown)
  const surprise = () => {
    const pool = MOTIONS.filter((m) => m.id !== chosen)
    commands.setAnimation(kind, pool[Math.floor(Math.random() * pool.length)].id)
  }

  return (
    <>
      <div className="segmented" role="group" aria-label="Momento de la animación">
        {KINDS_OF_TIME.map(([id, name]) => (
          <button key={id} aria-pressed={kind === id} onClick={() => setKind(id)}>
            {name}
          </button>
        ))}
      </div>
      {current?.[kind] && <p className="note chosen">Puesta: {kind === 'animLoop' ? loopOf(current.animLoop)?.name : motionOf(current[kind])?.name}</p>}
      <div className="fx-actions">
        <button className="secondary" disabled={!current?.[kind]} title={current?.[kind] ? undefined : 'El texto elegido no tiene esta animación'} onClick={() => commands.setAnimation(kind, undefined)}>
          Sin animación
        </button>
        {!looping && (
          <button className="secondary" onClick={surprise}>
            <Shuffle size={13} /> Al azar
          </button>
        )}
      </div>
      {!looping && (
        <div className="pickers">
          <select value={unit} onChange={(e) => setUnit(e.target.value as Unit)} aria-label="Qué entra cada vez">
            {UNITS.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
          <select value={ordersOf(unit).includes(order) ? order : 'forward'} disabled={unit === 'all'} onChange={(e) => setOrder(e.target.value as Order)} aria-label="Orden">
            {ORDERS.filter(([id]) => ordersOf(unit).includes(id) || unit === 'all').map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
          <select value={all ? 'all' : 'basic'} aria-label="Cuántas se ven" onChange={(e) => setAll(e.target.value === 'all')}>
            <option value="all">Miles</option>
            <option value="basic">Básicas</option>
          </select>
        </div>
      )}
      {!shown.length && <p className="note">No hay nada que se llame así.</p>}
      {page.map(([name, list]) => (
        <section key={name || 'todas'}>
          {name && <h3>{name}</h3>}
          <div className="fx-grid">
            {list.map((k) => {
              const id = looping ? k.id : motionId(k.id, unit, order)
              return tile(id, looping || all ? k.name : motionOf(id)?.name ?? k.name)
            })}
          </div>
        </section>
      ))}
      <LoadMore {...scroll} />
      {current && (current.animIn || current.animOut) && (
        <Amount
          id="anim-time"
          label="Duración de entrada y salida"
          text={`${(current.animTime ?? ANIMATION_TIME).toFixed(1)} s`}
          min={0.2}
          max={3}
          step={0.1}
          value={current.animTime ?? ANIMATION_TIME}
          onChange={(v) => commands.setAnimationTime(ids, v)}
        />
      )}
      <button className="link" onClick={() => useStore.setState({ section: 'animations' })} title="Allí están también las de letra a letra, con las que cambias cada número">
        Abrir «Animaciones»
      </button>
    </>
  )
}

type StyleEntry = { id: string; name: string; group: string; pack?: TextPack; text?: ProjectText; mine?: MyPack }

/** Una ficha del catálogo: un estilo de siempre, uno de dos textos o un texto de un proyecto. */
function renderStyle(entry: StyleEntry, animated: boolean): React.ReactNode {
  if (entry.mine) return <MyPackTile key={entry.id} pack={entry.mine} />
  if (entry.pack) return <PackTile key={entry.id} pack={entry.pack} animated={animated} />
  if (entry.text) return <ProjectTextTile key={entry.id} text={entry.text} animated={animated} />
  const style = STYLES.find((s) => s.id === entry.id)!.style
  return (
    <Tile key={entry.id} fav={['style', entry.id]} name={entry.name} drag={textDrag({ style })} onClick={() => commands.applyStyle(style)} paint={(g) => paintTitle(g, preview(style))} />
  )
}

type Drawn = () => React.ReactNode
interface Block {
  title: string
  groups: [string, Drawn[]][]
}

const size = (block: Block) => block.groups.reduce((sum, [, list]) => sum + list.length, 0)

/** Todo el módulo en una sola lista: textos animados, estilos y movimientos, que van llegando según se baja. */
function Everything({ mine, styles, moving, search, chosen }: { mine: Drawn[]; styles: StyleEntry[]; moving: StyleEntry[]; search: string; chosen: string }) {
  const marked = useFavorites((s) => s.marked)
  const recent = useFavorites((s) => s.recent)
  const items = useStore((s) => s.items)
  useStore((s) => s.selection)
  const ids = textTargets()
  const worn = motionOf(items.find((i) => ids.has(i.id))?.title?.animIn)?.id
  const cards = (entries: StyleEntry[], kind: string, animated: boolean): [string, Drawn[]][] =>
    sections(entries, chosen, kind, (e) => e.id, (e) => e.group, marked[kind] ?? [], recent[kind] ?? []).map(([name, list]) => [name, list.map((e) => () => renderStyle(e, animated))])
  const movements = searchCatalog(everyEffect().filter((k) => chosen === ALL || k.group === chosen), search, (k) => searchable(k.name, k.group)).items
  const moves = groupNames(movements).map((name): [string, Drawn[]] => [
    name,
    movements.filter((k) => k.group === name).map((k) => () => {
      const id = motionId(k.id, 'char', 'forward')
      return moveTile('animIn', id, k.name, worn === id)
    }),
  ])
  const blocks: Block[] = [
    { title: 'Mis estilos', groups: mine.length ? [['', mine] as [string, Drawn[]]] : [] },
    { title: 'Textos animados', groups: cards(moving, 'animated-text', true) },
    // Los de dos textos ya salen arriba, en movimiento.
    { title: 'Estilos', groups: cards(styles.filter((e) => !e.pack), 'style', false) },
    { title: 'Movimientos', groups: moves },
  ].filter((block) => size(block) > 0)
  const total = blocks.reduce((sum, block) => sum + size(block), 0)
  const scroll = useScrollLoad(total, TILE_STEP, `${search}|${chosen}`)
  let left = scroll.shown

  return (
    <>
      {total > 0 && <p className="note">{blocks.map((block) => `${size(block)} ${block.title.toLowerCase()}`).join(' · ')}. Van llegando según bajas.</p>}
      {!total && <p className="note">{emptyNote(chosen)}</p>}
      {blocks.map((block) => {
        const part = firstOfGroups(block.groups, left)
        left -= size(block)
        if (!part.length) return null
        return (
          <div key={block.title}>
            <h2 className="text-block">{block.title}</h2>
            {part.map(([name, list]) => (
              <section key={name || block.title}>
                {name && <h3>{name}</h3>}
                <div className="fx-grid">{list.map((draw) => draw())}</div>
              </section>
            ))}
          </div>
        )
      })}
      <LoadMore {...scroll} />
    </>
  )
}

export function TextPanel({ filter = '', onFilter }: { filter?: string; onFilter?: (value: string) => void }) {
  const empty = useStore((s) => s.clips.length === 0)
  const mine = useMyStyles((s) => s.list)
  const tab = useStore((s) => s.textTab)
  const setTab = (textTab: TextTab) => useStore.setState({ textTab })
  const [chosen, setChosen] = useState(ALL)
  const mineAll = useMyLibrary((s) => s.packs)
  // Calcularlo recorre todos los proyectos: se hace una vez, y otra cuando llegan las recreaciones.
  const ready = useReady()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const found = useMemo(() => projectTextStyles(), [ready])
  const groups: StyleEntry[] = useMemo(
    () => [
      ...mineAll.filter((p) => !p.animated).map((mine): StyleEntry => ({ id: `mine-${mine.id}`, name: mine.name, group: mine.group, mine })),
      ...PACKS.map((pack): StyleEntry => ({ id: `pack-${pack.id}`, name: pack.name, group: pack.group, pack })),
      ...found.still.filter((t) => found.latest.has(t.id)).map((text): StyleEntry => ({ id: `text-${text.id}`, name: text.name, group: 'Del último video', text })),
      ...STYLES.map((s): StyleEntry => ({ id: s.id, name: s.label, group: s.group })),
      ...found.still.filter((t) => !found.latest.has(t.id)).map((text): StyleEntry => ({ id: `text-${text.id}`, name: text.name, group: 'De plantillas', text })),
    ],
    [found, mineAll],
  )
  const movingGroups: StyleEntry[] = useMemo(
    () => [
      ...mineAll.filter((p) => p.animated).map((mine): StyleEntry => ({ id: `mine-${mine.id}`, name: mine.name, group: mine.group, mine })),
      ...PACKS.map((pack): StyleEntry => ({ id: `pack-${pack.id}`, name: pack.name, group: pack.group, pack })),
      ...found.animated.filter((t) => found.latest.has(t.id)).map((text): StyleEntry => ({ id: `text-${text.id}`, name: text.name, group: 'Del último video', text })),
      ...found.animated.filter((t) => !found.latest.has(t.id)).map((text): StyleEntry => ({ id: `text-${text.id}`, name: text.name, group: 'De plantillas', text })),
    ],
    [found, mineAll],
  )

  const wanted = plain(filter.trim())
  const filteredGroups = groups.filter((entry) => !wanted || plain(searchable(entry.name, entry.group)).includes(wanted))
  const filteredMoving = movingGroups.filter((entry) => !wanted || plain(searchable(entry.name, entry.group)).includes(wanted))
  const filterGroups =
    tab === 'styles' ? groupNames(groups) : tab === 'animations' ? groupNames(movingGroups) : tab === 'moves' ? groupNames(everyEffect()) : groupNames([...movingGroups, ...groups, ...everyEffect()])
  const mineStyles = mine.filter(({ name }) => (!wanted || plain(name).includes(wanted)) && chosen === ALL)
  const changeTab = (next: TextTab) => {
    setTab(next)
    setChosen(ALL)
  }
  const myTile = ({ name, style, blend }: (typeof mineStyles)[number]) => (
    <div key={name} className="mine">
      <Tile name={name} drag={textDrag({ style, ...(blend ? { blend } : {}) })} onClick={() => commands.applyStyle(style)} paint={(g) => paintTitle(g, preview(style))} />
      <button className="icon" onClick={() => removeStyle(name)} aria-label={`Borrar ${name}`} title="Borrar este estilo">
        <X size={12} />
      </button>
    </div>
  )

  return (
    <>
      <ModuleHeader
        title="Texto"
        search={filter}
        onSearch={(value) => onFilter?.(value)}
        searchPlaceholder="Buscar"
        filterOptions={filterChoices(filterGroups)}
        filterValue={chosen}
        onFilter={setChosen}
        tabs={false}
        hint={tab === 'animations' ? 'Textos que ya entran moviéndose. Los de dos textos salen como dos capas.' : 'Arrástralo al timeline, o haz clic para ponerlo en el cursor.'}
        action={
          <MenuButton
            compact
            label="Más"
            icon={<Ellipsis size={14} aria-hidden />}
            title="Más acciones de texto"
            items={[{ id: 'subtitles', label: 'Subtítulos…', icon: <Captions size={14} aria-hidden />, run: commands.showSubtitles, disabled: empty, reason: NEED_VIDEO }]}
          />
        }
      />
      <Dock>
        <button
          className="primary"
          onClick={() => {
            useEditor.getState().setMode('studio')
            commands.addTitle()
          }}
          title="Pone un texto nuevo en el cursor y abre el editor para darle estilo y animarlo"
        >
          <Plus size={14} aria-hidden /> Nuevo texto
        </button>
      </Dock>
      <div className="segmented text-tabs" role="tablist" aria-label="Texto">
        {TABS.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} aria-pressed={tab === id} onClick={() => changeTab(id)}>
            {label}
          </button>
        ))}
      </div>
      {tab === 'all' && <Everything mine={mineStyles.map((style) => () => myTile(style))} styles={filteredGroups} moving={filteredMoving} search={filter} chosen={chosen} />}
      {tab === 'animations' && (
        <>
          <Catalog kind="animated-text" entries={filteredMoving} chosen={chosen} onChosen={setChosen} resetKey={filter} render={(entry) => renderStyle(entry, true)} />
        </>
      )}
      {tab === 'moves' && <Animations search={filter} group={chosen} />}
      {tab === 'styles' && (
        <>
          {mineStyles.length > 0 && (
            <section>
              <h3>Mis estilos</h3>
              <div className="fx-grid">{mineStyles.map(myTile)}</div>
            </section>
          )}
          <Catalog kind="style" entries={filteredGroups} chosen={chosen} onChosen={setChosen} resetKey={filter} render={(entry) => renderStyle(entry, false)} />
        </>
      )}
    </>
  )
}
