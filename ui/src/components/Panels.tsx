import { AudioLines, Captions, MessageSquare, Mic, Music, Shuffle, VolumeX, X, Plus } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { addAdjustment, applyEffect, commands, effectTargets, layerOfEffect, SHINE, textTargets, transitionTarget, visualTargets, applyMyEffect } from '../commands'
import { process, transition } from '../media/gl'
import { sample, SIDE } from '../media/sample'
import { Tile } from './Tile'
import { Catalog } from './Catalog'
import { baseOf, isOwn, rhythmOf } from '../model/ktrans'
import { accentsOf } from '../model/ktrans-mil'
import { EASES } from '../model/motion'
import { drawTitle, fontsReady, type Moment } from '../media/titles'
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
import { MyLibraryTools } from './MyLibraryTools'
import { useEditor } from '../textStudio'
import { beginChange, markRhythm, player, useStore, type TextDrag } from '../store'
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

/** Fichas repartidas por grupos. */
function Grid({ entries, render }: { entries: Entry[]; render: (entry: Entry) => React.ReactNode }) {
  if (!entries.length) return <p className="note">No hay nada que se llame así.</p>
  return (
    <>
      {[...new Set(entries.map((e) => e.group))].map((group) => (
        <section key={group}>
          <h3>{group}</h3>
          <div className="fx-grid">{entries.filter((e) => e.group === group).map(render)}</div>
        </section>
      ))}
    </>
  )
}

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

export function TransitionsPanel({ filter = '' }: { filter?: string }) {
  const clips = useStore((s) => s.clips)
  useStore((s) => s.selection)
  const current = transitionTarget()?.clip
  const chosen = current?.transition

  return (
    <>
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
        // Cada movimiento una vez: su acabado se cambia arriba cuando está puesta.
        entries={matching(TRANSITIONS, filter)
          .filter((t) => !t.id.startsWith('k-m-') || t.id.endsWith('-limpio'))
          .map((t) => (t.id.startsWith('k-m-') ? { ...t, name: t.name.replace(' · limpio', ''), group: t.group.replace('Mil · ', 'Más · ') } : t))}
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

export function EffectsPanel({ filter = '' }: { filter?: string }) {
  // Los efectos nuevos de la biblioteca propia entran y salen de la lista: se repinta cuando cambian.
  useMyLibrary((st) => st.efectosNuevos)
  const clips = useStore((s) => s.clips)
  const items = useStore((s) => s.items)
  const selection = useStore((s) => s.selection)
  const live = useStore((s) => s.liveFx)
  const chosen = [...clips, ...items].filter((c) => selection.includes(c.id))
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
      <p className="note">
        Arrástralo sobre un elemento para ponérselo solo a él, o a un hueco libre de arriba para crear una capa de ajuste que afecta a
        todo lo de debajo. Con un clic va a lo elegido; sin nada elegido, como capa de ajuste.
      </p>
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
      <Catalog
        kind="effect"
        // El resplandor fijo ya está arriba, como «Glow»: no se repite.
        entries={matching([...ANIMATED_ENTRIES, ...EFFECTS.filter((e) => e.id !== 'glow').map((e) => ({ ...e, group: `Clásicos: ${e.group.toLowerCase()}` }))], filter)}
        render={tile}
      />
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

export function LutsPanel({ filter = '' }: { filter?: string }) {
  const { ids, chosen } = useTargets()
  const applied = chosen[0]?.filter

  return (
    <>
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
        entries={matching(FILTERS, filter).filter((f) => !f.id.includes('+'))}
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

function Animations() {
  const items = useStore((s) => s.items)
  useStore((s) => s.selection)
  const [kind, setKind] = useState<Kind>('animIn')
  const [unit, setUnit] = useState<Unit>('char')
  const [order, setOrder] = useState<Order>('forward')
  const [search, setSearch] = useState('')
  const [all, setAll] = useState(true)
  const [pages, setPages] = useState(1)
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

  const wanted = search.trim().toLowerCase()
  const pool = all ? everyEffect() : KINDS
  const shown = pool.filter((k) => `${k.name} ${k.group}`.toLowerCase().includes(wanted))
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
        {kind !== 'animLoop' && (
          <button className="secondary" onClick={surprise}>
            <Shuffle size={13} /> Al azar
          </button>
        )}
      </div>
      {kind === 'animLoop' ? (
        <>
          <input className="finder" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={`Buscar entre ${LOOPS.length} bucles`} aria-label="Buscar bucle" />
          <div className="fx-grid">{LOOPS.filter((l) => l.name.toLowerCase().includes(wanted)).map((l) => tile(l.id, l.name))}</div>
        </>
      ) : (
        <>
          <input
            className="finder"
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPages(1)
            }}
            placeholder={`Buscar entre ${pool.length.toLocaleString('es')} movimientos`}
            aria-label="Buscar efecto"
          />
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
            <select
              value={all ? 'all' : 'basic'}
              aria-label="Cuántas se ven"
              onChange={(e) => {
                setAll(e.target.value === 'all')
                setPages(1)
              }}
            >
              <option value="all">Miles</option>
              <option value="basic">Básicas</option>
            </select>
          </div>
          {all ? (
            // De 60 en 60, sin repartir en grupos: son miles.
            <>
              <div className="fx-grid">{shown.slice(0, pages * 60).map((k) => tile(motionId(k.id, unit, order), k.name, k.name))}</div>
              {shown.length > pages * 60 && (
                <button className="secondary" onClick={() => setPages(pages + 1)}>
                  Mostrar más ({(shown.length - pages * 60).toLocaleString('es')})
                </button>
              )}
              {!shown.length && <p className="note">No hay nada que se llame así.</p>}
            </>
          ) : (
            <Grid entries={shown} render={(k) => tile(motionId(k.id, unit, order), motionOf(motionId(k.id, unit, order))!.name, k.name)} />
          )}
        </>
      )}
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

export function TextPanel() {
  const empty = useStore((s) => s.clips.length === 0)
  const mine = useMyStyles((s) => s.list)
  const tab = useStore((s) => s.textTab)
  const setTab = (textTab: 'styles' | 'animations') => useStore.setState({ textTab })
  const [animatedView, setAnimatedView] = useState<'texts' | 'moves'>('texts')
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

  return (
    <>
      <button
        className="studio-create"
        onClick={() => {
          useEditor.getState().setMode('studio')
          commands.addTitle()
        }}
        title="Pone un texto nuevo en el cursor y abre el editor para darle estilo y animarlo"
      >
        <Plus size={15} aria-hidden /> Crear texto nuevo
      </button>
      <div className="segmented" role="tablist" aria-label="Texto">
        <button role="tab" aria-selected={tab === 'styles'} aria-pressed={tab === 'styles'} onClick={() => setTab('styles')}>
          Estilos
        </button>
        <button role="tab" aria-selected={tab === 'animations'} aria-pressed={tab === 'animations'} onClick={() => setTab('animations')}>
          Animados
        </button>
      </div>
      {tab === 'animations' ? (
        <>
          <div className="segmented" role="group" aria-label="Qué animar">
            <button aria-pressed={animatedView === 'texts'} onClick={() => setAnimatedView('texts')}>
              Textos animados
            </button>
            <button aria-pressed={animatedView === 'moves'} onClick={() => setAnimatedView('moves')}>
              Movimientos
            </button>
          </div>
          {animatedView === 'texts' ? (
            <>
              <p className="note">Textos que ya entran moviéndose. Los de dos textos salen como dos capas: cambia cada uno por separado.</p>
              <Catalog kind="animated-text" entries={movingGroups} render={(entry) => renderStyle(entry, true)} />
            </>
          ) : (
            <Animations />
          )}
        </>
      ) : (
        <>
          <p className="note">Arrástralo al timeline, o haz clic para ponerlo en el cursor. Con un texto elegido, cambia su aspecto.</p>
          <div className="fx-actions">
            <button className="secondary" disabled={empty} title={empty ? NEED_VIDEO : undefined} onClick={commands.showSubtitles}>
              <Captions size={14} /> Subtítulos…
            </button>
          </div>
          {mine.length > 0 && (
            <section>
              <h3>Mis estilos</h3>
              <div className="fx-grid">
                {mine.map(({ name, style, blend }) => (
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
          <Catalog kind="style" entries={groups} render={(entry) => renderStyle(entry, false)} />
          <MyLibraryTools />
        </>
      )}
    </>
  )
}

/** Acciones de sonido; los archivos de audio van debajo, en la biblioteca. */
export function AudioActions() {
  const empty = useStore((s) => s.clips.length === 0)
  const recording = useStore((s) => s.recording)
  return (
    <div className="fx-actions">
      <button className="secondary" disabled={empty} title={empty ? NEED_VIDEO : undefined} onClick={commands.addMusic}>
        <Music size={14} /> Añadir música o sonido…
      </button>
      <button className="secondary" disabled={empty} title={empty ? NEED_VIDEO : undefined} onClick={commands.voiceover} aria-pressed={recording}>
        <Mic size={14} /> {recording ? 'Parar la grabación' : 'Voz en off'}
      </button>
      <button className="secondary" disabled={empty} title={empty ? NEED_VIDEO : undefined} onClick={commands.showSilence}>
        <VolumeX size={14} /> Quitar silencios…
      </button>
      <button className="secondary" disabled={empty} title={empty ? NEED_VIDEO : undefined} onClick={() => useStore.setState({ dialog: 'wordcut' })}>
        <Captions size={14} /> Cortar por el texto…
      </button>
      <button className="secondary" onClick={() => useStore.setState({ dialog: 'speak' })}>
        <MessageSquare size={14} /> Narrar un texto…
      </button>
      <label className="row switch">
        <span>Marcar picos o ritmo</span>
        <select value="" disabled={empty} onChange={(e) => markRhythm(e.target.value === 'peaks' ? 'peaks' : Number(e.target.value))}>
          <option value="" disabled>
            Marcar…
          </option>
          <option value="peaks">Picos (puntos altos)</option>
          <option value="1">Cada golpe</option>
          <option value="2">Cada 2 golpes</option>
          <option value="4">Cada 4 golpes</option>
          <option value="8">Cada 8 golpes</option>
        </select>
      </label>
      <button className="secondary" onClick={commands.importVideos}>
        <AudioLines size={14} /> Importar audio…
      </button>
    </div>
  )
}
