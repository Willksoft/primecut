import { Activity, AudioLines, Captions, Ellipsis, FolderOpen, FolderPlus, MessageSquare, Mic, Music, RefreshCw, Shuffle, VolumeX, X, Plus } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { addAdjustment, applyEffect, commands, effectTargets, layerOfEffect, SHINE, textTargets, transitionTarget, visualTargets, applyMyEffect } from '../commands'
import { process, transition } from '../media/gl'
import { sample, SIDE } from '../media/sample'
import { Tile } from './Tile'
import { ALL, Catalog, filterChoices, groupNames } from './Catalog'
import { MenuButton, ModuleHeader, type MenuItem } from './ModuleHeader'
import { pageGroups, Pager, TILE_PAGE, usePager } from './Pager'
import { baseOf, isOwn, rhythmOf } from '../model/ktrans'
import { accentsOf } from '../model/ktrans-mil'
import { EASES } from '../model/motion'
import { drawTitle, type Moment } from '../media/titles'
import { ANIMATION_TIME, KINDS, LOOPS, loopOf, everyEffect, motionId, motionOf, MOTIONS, ORDERS, ordersOf, UNITS, type Order, type Unit } from '../model/anim'
import { ANIMATED_ENTRIES, isAnimated, movesAlone } from '../model/animfx'
import type { MyEffect } from '../model/myeffects'
import { removeEffect, renameEffect, useMyEffects } from '../myEffects'
import { ALL_EFFECTS, defaultAmount, EFFECTS, filterGrade, FILTERS, hasAmount, nameOf, TRANSITIONS, type Entry, recipe } from '../model/fx'
import { tableOf } from '../model/luts'
import { STYLES, type Title } from '../model/title'
import { removeStyle, useMyStyles } from '../myStyles'
import type { ProjectText } from '../model/library'
import { PACKS, type TextPack } from '../model/textpacks'
import { projectTextStyles } from '../model/textstyles'
import { MyPackTile, PackTile, ProjectTextTile } from './TextPackTiles'
import type { MyPack } from '../model/mylibrary'
import { useMyLibrary } from '../myLibrary'
import { useEditor } from '../textStudio'
import { beginChange, markRhythm, useStore, type TextDrag } from '../store'
import { Slider } from './Slider'
import { FX_DRAG, TEXT_DRAG } from './Timeline'

const plain = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

/** Las que se llaman así o están en un grupo que se llama así. */
export const matching = (entries: Entry[], filter: string) => {
  const wanted = plain(filter.trim())
  return wanted ? entries.filter((e) => plain(`${e.name} ${e.group}`).includes(wanted)) : entries
}

/** Cómo puede repartir su tiempo una transición. */
const RHYTHMS: [string, string][] = [
  ['', 'Como viene'],
  ...EASES.filter((e) => ['expoout', 'expoin', 'expoinout', 'snap', 'smooth', 'brake', 'speedup', 'back', 'elastic', 'bounce'].includes(e.id)).map((e): [string, string] => [e.id, e.name]),
]

/** Deslizador que cuenta como un solo paso de deshacer. */
function Amount({ id, label, text, ...range }: { id: string; label: string; text: string; min: number; max: number; step: number; value: number; onChange: (v: number) => void }) {
  const finish = useRef<(() => void) | null>(null)
  const end = () => {
    finish.current?.()
    finish.current = null
  }
  return (
    <div className="volume">
      <label htmlFor={id}>
        {label} <span>{text}</span>
      </label>
      <Slider
        id={id}
        min={range.min}
        max={range.max}
        step={range.step}
        value={range.value}
        onChange={(e) => {
          finish.current ??= beginChange()
          range.onChange(Number(e.target.value))
        }}
        onPointerUp={end}
        onKeyUp={end}
        onBlur={end}
      />
    </div>
  )
}

/** Lo elegido, para marcar las fichas puestas. */
function useTargets() {
  const clips = useStore((s) => s.clips)
  const items = useStore((s) => s.items)
  useStore((s) => s.selection)
  const ids = visualTargets()
  return { ids, chosen: [...clips, ...items].filter((c) => ids.has(c.id)) }
}

export function TransitionsPanel({ filter = '', onFilter }: { filter?: string; onFilter?: (value: string) => void }) {
  const clips = useStore((s) => s.clips)
  useStore((s) => s.selection)
  const [group, setGroup] = useState(ALL)
  const current = transitionTarget()?.clip
  const chosen = current?.transition
  // Cada movimiento una vez: su acabado se cambia arriba cuando está puesta.
  const all = TRANSITIONS.filter((t) => !t.id.startsWith('k-m-') || t.id.endsWith('-limpio')).map((t) =>
    t.id.startsWith('k-m-') ? { ...t, name: t.name.replace(' · limpio', ''), group: t.group.replace('Mil · ', 'Más · ') } : t,
  )
  const entries = matching(all, filter)

  return (
    <>
      <ModuleHeader
        title="Transiciones"
        count={entries.length}
        search={filter}
        onSearch={(value) => onFilter?.(value)}
        searchPlaceholder={`Buscar entre ${all.length} transiciones`}
        filterOptions={filterChoices(groupNames(all))}
        filterValue={group}
        onFilter={setGroup}
      />
      <p className="note">Arrástrala a un corte, o haz clic: entra en el elegido o en el más cercano al cursor.</p>
      {chosen && /^k-m-/.test(chosen.id) && (
        <label className="row switch">
          <span>Acabado</span>
          <select
            value={baseOf(chosen.id).split('-').at(-1)}
            onChange={(e) => commands.setTransition(`${baseOf(chosen.id).replace(/[a-z]+$/, e.target.value)}${rhythmOf(chosen.id) && rhythmOf(chosen.id) !== 'linear' ? `~${rhythmOf(chosen.id)}` : ''}`)}
          >
            {accentsOf().map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
      )}
      {chosen && isOwn(chosen.id) && (
        <label className="row switch">
          <span>Ritmo</span>
          <select value={rhythmOf(chosen.id) === 'linear' ? '' : rhythmOf(chosen.id)} onChange={(e) => commands.setTransitionRhythm(e.target.value)}>
            {RHYTHMS.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
      )}
      {chosen && current && (
        <Amount
          id="transition-time"
          label={`Duración de «${nameOf(TRANSITIONS, baseOf(chosen.id))}»`}
          text={`${chosen.duration.toFixed(1)} s`}
          min={0.2}
          max={3}
          step={0.1}
          value={chosen.duration}
          onChange={(v) => commands.setTransitionDuration(new Set([current.id]), v)}
        />
      )}
      <div className="fx-actions">
        <button className="secondary" disabled={!chosen} title={chosen ? undefined : NEED_CUT} onClick={() => commands.transitionEverywhere(chosen!.id)}>
          En todos los cortes
        </button>
        <button className="secondary" disabled={!chosen} title={chosen ? undefined : NEED_CUT} onClick={() => commands.removeTransition(new Set([current!.id]))}>
          Quitar
        </button>
        <button className="secondary" disabled={!clips.some((c) => c.transition)} title={clips.some((c) => c.transition) ? undefined : 'No hay ninguna transición puesta'} onClick={() => commands.removeTransition()}>
          Quitar todas
        </button>
      </div>
      <Catalog
        kind="transition"
        entries={entries}
        chosen={group}
        onChosen={setGroup}
        resetKey={filter}
        render={(t) => (
          <Tile
            key={t.id}
            fav={['transition', t.id]}
            name={t.name}
            loop
            drag={[FX_DRAG.transition, t.id]}
            pressed={Boolean(chosen && (baseOf(chosen.id) === t.id || (t.id.startsWith('k-m-') && baseOf(chosen.id).startsWith(t.id.replace(/limpio$/, '')))))}
            onClick={() => commands.setTransition(t.id)}
            // Un segundo de paso y medio quieto en la otra imagen, una y otra vez.
            paint={(g, time) => g.drawImage(transition(sample(0), sample(1), SIDE, SIDE, t.id, Math.min(1, (time % 1.6) / 1.1)), 0, 0)}
          />
        )}
      />
    </>
  )
}

/** Las combinaciones de efectos que la persona ha guardado: ponerlas, renombrarlas o quitarlas. */
function MyEffects({ pick }: { pick: (mine: MyEffect) => void }) {
  const list = useMyEffects((s) => s.list)
  if (!list.length) return null
  return (
    <>
      <h3 className="panel-title">Mis efectos</h3>
      {list.map((mine) => (
        <div className="applied" key={mine.name}>
          <input
            aria-label={`Nombre de ${mine.name}`}
            defaultValue={mine.name}
            onBlur={(e) => (e.target.value.trim() === mine.name ? undefined : renameEffect(mine.name, e.target.value))}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          />
          <button className="secondary" onClick={() => pick(mine)} title={mine.effects.map((e) => nameOf(ALL_EFFECTS, e.id)).join(' + ')}>
            Poner
          </button>
          <button className="icon" aria-label={`Quitar ${mine.name}`} onClick={() => removeEffect(mine.name)}>
            <X size={13} />
          </button>
        </div>
      ))}
    </>
  )
}

export function EffectsPanel({ filter = '', onFilter }: { filter?: string; onFilter?: (value: string) => void }) {
  // Los efectos nuevos de la biblioteca propia entran y salen de la lista: se repinta cuando cambian.
  useMyLibrary((st) => st.efectosNuevos)
  const [group, setGroup] = useState(ALL)
  const clips = useStore((s) => s.clips)
  const items = useStore((s) => s.items)
  const selection = useStore((s) => s.selection)
  const live = useStore((s) => s.liveFx)
  const chosen = [...clips, ...items].filter((c) => selection.includes(c.id))
  // El resplandor fijo ya está arriba, como «Glow»: no se repite.
  const all = [...ANIMATED_ENTRIES, ...EFFECTS.filter((e) => e.id !== 'glow').map((e) => ({ ...e, group: `Clásicos: ${e.group.toLowerCase()}` }))]
  const entries = matching(all, filter)
  const applied = chosen[0]?.effects ?? []
  const parts = (id: string) => recipe(id, live).map((part) => ({ id: part, amount: defaultAmount(part) }))
  // Con algo elegido se le pone a eso; sin nada elegido, como capa de ajuste.
  const pick = (id: string) => {
    const ids = effectTargets()
    if (ids.size) applyEffect(id, ids)
    else addAdjustment(layerOfEffect(id))
  }
  /** Los dos fijos de siempre: luz sin movimiento y ajustable. */
  const light = (id: string, name: string, paint: (g: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D) => void) => (
    <Tile key={id} name={name} rest={0.35} drag={[FX_DRAG.effect, id]} onClick={() => pick(id)} paint={(g) => paint(g)} />
  )

  const tile = (e: Entry) => {
    // El grano y la vibración se mueven aunque estén en la lista de fijos.
    const moves = (isAnimated(e.id) && movesAlone(e.id)) || e.id === 'grain' || e.id === 'shake' || live
    return (
      <Tile
        key={e.id}
        fav={['effect', e.id]}
        name={e.name}
        loop={moves}
        rest={0.35}
        drag={[FX_DRAG.effect, e.id]}
        pressed={[recipe(e.id, true), [e.id]].some((list) => list.every((id) => applied.some((a) => a.id === id)))}
        onClick={() => pick(e.id)}
        paint={(g, time) => g.drawImage(process(sample(0), SIDE, SIDE, null, parts(e.id), moves ? time : 0.1), 0, 0)}
      />
    )
  }

  return (
    <>
      <ModuleHeader
        title="Efectos"
        count={entries.length}
        search={filter}
        onSearch={(value) => onFilter?.(value)}
        searchPlaceholder={`Buscar entre ${all.length.toLocaleString('es')} efectos`}
        filterOptions={filterChoices(groupNames(all))}
        filterValue={group}
        onFilter={setGroup}
      />
      <p className="note">Arrástralo a un elemento o a un hueco de arriba; con un clic va a lo elegido o crea una capa de ajuste.</p>
      <h3 className="panel-title">Luz fija</h3>
      <div className="fx-grid">
        {light('glow', 'Glow', (g) => {
          g.filter = 'none'
          g.drawImage(sample(0), 0, 0, SIDE, SIDE)
          g.globalCompositeOperation = 'screen'
          g.filter = 'blur(8px)'
          g.drawImage(sample(0), 0, 0, SIDE, SIDE)
          g.filter = 'none'
          g.globalCompositeOperation = 'source-over'
        })}
        {light(SHINE, 'Brillo', (g) => {
          g.filter = 'brightness(1.35)'
          g.drawImage(sample(0), 0, 0, SIDE, SIDE)
          g.filter = 'none'
        })}
      </div>
      {applied.map((effect) => (
          <div className="applied" key={effect.id}>
            <span>{nameOf(ALL_EFFECTS, effect.id)}</span>
            {hasAmount(effect.id) ? (
              <Amount
                id={`panel-effect-${effect.id}`}
                label={`Intensidad de ${nameOf(ALL_EFFECTS, effect.id)}`}
                text={`${Math.round(effect.amount * 100)} %`}
                min={5}
                max={100}
                step={5}
                value={Math.round(effect.amount * 100)}
                onChange={(v) => commands.setEffectAmount(new Set(chosen.map((c) => c.id)), effect.id, v / 100)}
              />
            ) : (
              <span />
            )}
            <button className="icon" onClick={() => commands.toggleEffect(effect.id, new Set(chosen.map((c) => c.id)))} aria-label={`Quitar ${nameOf(ALL_EFFECTS, effect.id)}`}>
              <X size={13} />
            </button>
          </div>
        ))}
      <MyEffects pick={(mine) => applyMyEffect(mine, effectTargets())} />
      <label className="row switch">
        <span>Los clásicos, en movimiento</span>
        <input type="checkbox" role="switch" checked={live} onChange={() => useStore.setState({ liveFx: !live })} />
      </label>
      <Catalog kind="effect" entries={entries} chosen={group} onChosen={setGroup} resetKey={filter} render={tile} />
      <button className="link" onClick={() => useStore.setState({ section: 'cameras' })} title="Las cámaras para las capas en 3D están en su propio módulo">
        Cámaras 3D: abrir el módulo «Cámaras»
      </button>
    </>
  )
}

/** El remate del LUT puesto: cálido, mate, luces doradas… */
export function LutFinish({ id }: { id: string }) {
  const base = id.split('+')[0]
  const options = FILTERS.filter((f) => f.id.startsWith(`${base}+`))
  if (!options.length) return null
  return (
    <label className="row switch">
      <span>Remate</span>
      <select value={id} onChange={(e) => commands.setFilter(e.target.value)}>
        <option value={base}>Sin remate</option>
        {options.map((f) => (
          <option key={f.id} value={f.id}>
            {f.name.split(' · ')[1]}
          </option>
        ))}
      </select>
    </label>
  )
}

export function LutsPanel({ filter = '', onFilter }: { filter?: string; onFilter?: (value: string) => void }) {
  const { ids, chosen } = useTargets()
  const [group, setGroup] = useState(ALL)
  const applied = chosen[0]?.filter
  const all = FILTERS.filter((f) => !f.id.includes('+'))
  const entries = matching(all, filter)

  return (
    <>
      <ModuleHeader
        title="LUTs"
        count={entries.length}
        search={filter}
        onSearch={(value) => onFilter?.(value)}
        searchPlaceholder={`Buscar entre ${all.length} LUTs`}
        filterOptions={filterChoices(groupNames(all))}
        filterValue={group}
        onFilter={setGroup}
      />
      <p className="note">Arrastra uno a un clip, o haz clic para el elegido o el del cursor.</p>
      {applied && (
        <Amount
          id="panel-filter"
          label={`«${nameOf(FILTERS, applied.id)}»`}
          text={`${Math.round(applied.amount * 100)} %`}
          min={5}
          max={100}
          step={5}
          value={Math.round(applied.amount * 100)}
          onChange={(v) => commands.setFilterAmount(ids, v / 100)}
        />
      )}
      {applied && <LutFinish id={applied.id} />}
      <div className="fx-grid">
        <Tile name="Original" pressed={!applied} onClick={() => commands.setFilter(null)} paint={(g) => g.drawImage(sample(0), 0, 0)} />
      </div>
      <Catalog
        kind="filter"
        entries={entries}
        chosen={group}
        onChosen={setGroup}
        resetKey={filter}
        render={(f) => (
          <Tile
            key={f.id}
            fav={['filter', f.id]}
            name={f.name}
            drag={[FX_DRAG.filter, f.id]}
            pressed={applied?.id.split('+')[0] === f.id}
            onClick={() => commands.setFilter(f.id)}
            paint={(g) => {
              const full = { id: f.id, amount: 1 }
              g.drawImage(process(sample(0), SIDE, SIDE, filterGrade(full), [], 0, tableOf(undefined, full)), 0, 0)
            }}
          />
        )}
      />
    </>
  )
}

/** Por qué un botón está apagado: así nadie se queda sin saber qué falta. */
const NEED_VIDEO = 'Primero pon un video o una foto en el timeline'
const NEED_CUT = 'Primero elige un corte entre dos clips'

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

  const tile = (id: string, name: string, label = name) => (
    <Tile
      key={`${kind}-${id}`}
      name={label}
      loop
      drag={textDrag({ animation: { kind, id } })}
      pressed={chosen === id}
      onClick={() => commands.setAnimation(kind, id)}
      paint={(g, seconds) => {
        // El bucle dura dos segundos de muestra; la entrada y la salida, uno, y una pausa.
        const p = Math.min(1, (seconds % 1.6) / 1.05)
        const time = kind === 'animIn' ? p : kind === 'animOut' ? LENGTH - 1 + p : 1 + (seconds % 2)
        paintTitle(g, { ...DEMO, [kind]: id }, { time, length: LENGTH })
      }}
    />
  )

  const wanted = plain(search)
  const looping = kind === 'animLoop'
  const pool = looping
    ? LOOPS.map((loop) => ({ id: loop.id, name: loop.name, group: 'Bucles' }))
    : all
      ? everyEffect()
      : KINDS
  const shown = pool.filter((k) => (group === ALL || k.group === group) && plain(`${k.name} ${k.group}`).includes(wanted))
  const groups = groupNames(shown).map((name): [string, typeof shown] => [name, shown.filter((k) => k.group === name)])
  const pager = usePager(shown.length, TILE_PAGE, `${search}|${group}|${kind}|${all}|${unit}|${order}`)
  const page = pageGroups(groups, pager.from, pager.to)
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
              return tile(id, k.name, looping || all ? k.name : motionOf(id)?.name ?? k.name)
            })}
          </div>
        </section>
      ))}
      <Pager page={pager.page} pages={pager.pages} onPage={pager.go} />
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
        Letra a letra y animadores: abrir el módulo «Animaciones»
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

export function TextPanel({ filter = '', onFilter }: { filter?: string; onFilter?: (value: string) => void }) {
  const empty = useStore((s) => s.clips.length === 0)
  const mine = useMyStyles((s) => s.list)
  const tab = useStore((s) => s.textTab)
  const setTab = (textTab: 'styles' | 'animations') => useStore.setState({ textTab })
  const [animatedView, setAnimatedView] = useState<'texts' | 'moves'>('texts')
  const [chosen, setChosen] = useState(ALL)
  const mineAll = useMyLibrary((s) => s.packs)
  // Calcularlo recorre todos los proyectos: se hace una vez, al abrir.
  const found = useMemo(() => projectTextStyles(), [])
  const groups: StyleEntry[] = useMemo(
    () => [
      ...mineAll.filter((p) => !p.animated).map((mine): StyleEntry => ({ id: `mine-${mine.id}`, name: mine.name, group: mine.group, mine })),
      ...PACKS.map((pack): StyleEntry => ({ id: `pack-${pack.id}`, name: pack.name, group: pack.group, pack })),
      ...found.still.filter((t) => found.latest.has(t.id)).map((text): StyleEntry => ({ id: `text-${text.id}`, name: text.name, group: 'Del último video', text })),
      ...STYLES.map((s): StyleEntry => ({ id: s.id, name: s.label, group: s.group })),
      ...found.still.filter((t) => !found.latest.has(t.id)).map((text): StyleEntry => ({ id: `text-${text.id}`, name: text.name, group: 'De proyectos', text })),
    ],
    [found, mineAll],
  )
  const movingGroups: StyleEntry[] = useMemo(
    () => [
      ...mineAll.filter((p) => p.animated).map((mine): StyleEntry => ({ id: `mine-${mine.id}`, name: mine.name, group: mine.group, mine })),
      ...PACKS.map((pack): StyleEntry => ({ id: `pack-${pack.id}`, name: pack.name, group: pack.group, pack })),
      ...found.animated.filter((t) => found.latest.has(t.id)).map((text): StyleEntry => ({ id: `text-${text.id}`, name: text.name, group: 'Del último video', text })),
      ...found.animated.filter((t) => !found.latest.has(t.id)).map((text): StyleEntry => ({ id: `text-${text.id}`, name: text.name, group: 'De proyectos', text })),
    ],
    [found, mineAll],
  )

  const wanted = plain(filter.trim())
  const filteredGroups = groups.filter((entry) => !wanted || plain(`${entry.name} ${entry.group}`).includes(wanted))
  const filteredMoving = movingGroups.filter((entry) => !wanted || plain(`${entry.name} ${entry.group}`).includes(wanted))
  const filterGroups =
    tab === 'styles' ? groupNames(groups) : animatedView === 'texts' ? groupNames(movingGroups) : groupNames(everyEffect())
  const mineStyles = mine.filter(({ name }) => (!wanted || plain(name).includes(wanted)) && chosen === ALL)
  const changeTab = (next: 'styles' | 'animations') => {
    setTab(next)
    setChosen(ALL)
  }
  const changeView = (next: 'texts' | 'moves') => {
    setAnimatedView(next)
    setChosen(ALL)
  }

  return (
    <>
      <ModuleHeader
        title="Texto"
        search={filter}
        onSearch={(value) => onFilter?.(value)}
        searchPlaceholder="Buscar estilos, textos animados y movimientos"
        filterOptions={filterChoices(filterGroups)}
        filterValue={chosen}
        onFilter={setChosen}
        action={
          <>
            <button
              className="primary"
              onClick={() => {
                useEditor.getState().setMode('studio')
                commands.addTitle()
              }}
              title="Pone un texto nuevo en el cursor y abre el editor para darle estilo y animarlo"
            >
              <Plus size={14} aria-hidden /> Nuevo
            </button>
            <MenuButton
              label="Más"
              icon={<Ellipsis size={14} aria-hidden />}
              title="Más acciones de texto"
              items={[{ id: 'subtitles', label: 'Subtítulos…', icon: <Captions size={14} aria-hidden />, run: commands.showSubtitles, disabled: empty, reason: NEED_VIDEO }]}
            />
          </>
        }
      />
      <div className="segmented" role="tablist" aria-label="Texto">
        <button role="tab" aria-selected={tab === 'styles'} aria-pressed={tab === 'styles'} onClick={() => changeTab('styles')}>
          Estilos
        </button>
        <button role="tab" aria-selected={tab === 'animations'} aria-pressed={tab === 'animations'} onClick={() => changeTab('animations')}>
          Animados
        </button>
      </div>
      {tab === 'animations' ? (
        <>
          <div className="segmented" role="group" aria-label="Qué animar">
            <button aria-pressed={animatedView === 'texts'} onClick={() => changeView('texts')}>
              Textos animados
            </button>
            <button aria-pressed={animatedView === 'moves'} onClick={() => changeView('moves')}>
              Movimientos
            </button>
          </div>
          {animatedView === 'texts' ? (
            <>
              <p className="note">Textos que ya entran moviéndose. Los de dos textos salen como dos capas.</p>
              <Catalog kind="animated-text" entries={filteredMoving} chosen={chosen} onChosen={setChosen} resetKey={filter} render={(entry) => renderStyle(entry, true)} />
            </>
          ) : (
            <Animations search={filter} group={chosen} />
          )}
        </>
      ) : (
        <>
          <p className="note">Arrástralo al timeline, o haz clic para ponerlo en el cursor.</p>
          {mineStyles.length > 0 && (
            <section>
              <h3>Mis estilos</h3>
              <div className="fx-grid">
                {mineStyles.map(({ name, style, blend }) => (
                  <div key={name} className="mine">
                    <Tile name={name} drag={textDrag({ style, ...(blend ? { blend } : {}) })} onClick={() => commands.applyStyle(style)} paint={(g) => paintTitle(g, preview(style))} />
                    <button className="icon" onClick={() => removeStyle(name)} aria-label={`Borrar ${name}`} title="Borrar este estilo">
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
          <Catalog kind="style" entries={filteredGroups} chosen={chosen} onChosen={setChosen} resetKey={filter} render={(entry) => renderStyle(entry, false)} />
        </>
      )}
    </>
  )
}

/** Acciones de sonido; los archivos de audio van debajo, en la biblioteca. */
export interface AudioActionsProps {
  onAddToLibrary?: () => void
  onImportFolder?: () => void
  importingFolder?: boolean
  onOpenFolder?: () => void
  onRefresh?: () => void
}

/** Todo lo de audio en un solo menú; fuera solo queda parar la grabación. */
export function AudioActions({ onAddToLibrary, onImportFolder, importingFolder = false, onOpenFolder, onRefresh }: AudioActionsProps) {
  const empty = useStore((s) => s.clips.length === 0)
  const recording = useStore((s) => s.recording)
  const noop = () => undefined
  const items: MenuItem[] = [
    { group: 'Añadir', id: 'music', label: 'Añadir música o sonido…', icon: <Music size={14} aria-hidden />, run: commands.addMusic, disabled: empty, reason: NEED_VIDEO },
    { group: 'Añadir', id: 'import', label: 'Importar audio…', icon: <AudioLines size={14} aria-hidden />, run: commands.importVideos },
    { group: 'Editar el sonido', id: 'voice', label: recording ? 'Parar la grabación' : 'Voz en off', icon: <Mic size={14} aria-hidden />, run: commands.voiceover, disabled: empty, reason: NEED_VIDEO },
    { group: 'Editar el sonido', id: 'silence', label: 'Quitar silencios…', icon: <VolumeX size={14} aria-hidden />, run: commands.showSilence, disabled: empty, reason: NEED_VIDEO },
    { group: 'Editar el sonido', id: 'wordcut', label: 'Cortar por el texto…', icon: <Captions size={14} aria-hidden />, run: () => useStore.setState({ dialog: 'wordcut' }), disabled: empty, reason: NEED_VIDEO },
    { group: 'Editar el sonido', id: 'speak', label: 'Narrar un texto…', icon: <MessageSquare size={14} aria-hidden />, run: () => useStore.setState({ dialog: 'speak' }) },
    { group: 'Marcar ritmo', id: 'peaks', label: 'Picos (puntos altos)', icon: <Activity size={14} aria-hidden />, run: () => markRhythm('peaks'), disabled: empty, reason: NEED_VIDEO },
    ...[1, 2, 4, 8].map((beats): MenuItem => ({
      group: 'Marcar ritmo',
      id: `beats-${beats}`,
      label: beats === 1 ? 'Cada golpe' : `Cada ${beats} golpes`,
      icon: <Activity size={14} aria-hidden />,
      run: () => markRhythm(beats),
      disabled: empty,
      reason: NEED_VIDEO,
    })),
    { group: 'Mi biblioteca', id: 'add-library', label: 'Añadir a mi biblioteca…', icon: <FolderPlus size={14} aria-hidden />, run: onAddToLibrary ?? noop, disabled: !onAddToLibrary, reason: 'Solo desde el módulo Audio' },
    {
      group: 'Mi biblioteca',
      id: 'folder',
      label: importingFolder ? 'Importando carpeta…' : 'Importar carpeta…',
      icon: <FolderPlus size={14} aria-hidden />,
      run: onImportFolder ?? noop,
      disabled: !onImportFolder || importingFolder,
      reason: importingFolder ? 'Ya se está copiando una carpeta' : 'Solo desde el módulo Audio',
    },
    { group: 'Mi biblioteca', id: 'open', label: 'Abrir carpeta', icon: <FolderOpen size={14} aria-hidden />, run: onOpenFolder ?? noop, disabled: !onOpenFolder, reason: 'Solo desde el módulo Audio' },
    { group: 'Mi biblioteca', id: 'refresh', label: 'Actualizar', icon: <RefreshCw size={14} aria-hidden />, run: onRefresh ?? noop, disabled: !onRefresh, reason: 'Solo desde el módulo Audio' },
  ]

  return (
    <>
      {recording && (
        <button className="secondary" onClick={commands.voiceover} title="Detener la voz en off y guardarla en el cursor">
          <Mic size={14} aria-hidden /> Parar la grabación
        </button>
      )}
      <MenuButton label="Acciones" icon={<Ellipsis size={14} aria-hidden />} items={items} title="Añadir, editar y marcar el sonido" />
    </>
  )
}
