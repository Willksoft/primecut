import { Activity, AudioLines, Captions, Check, Ellipsis, FolderOpen, FolderPlus, MessageSquare, Mic, Music, RefreshCw, VolumeX, X } from '../icons'
import { useRef, useState } from 'react'
import { addAdjustment, applyEffect, commands, effectTargets, layerOfEffect, SHINE, transitionTarget, visualTargets, applyMyEffect } from '../commands'
import { process, transition } from '../media/gl'
import { sample, SIDE } from '../media/sample'
import { Tile } from './Tile'
import { ALL, Catalog, filterChoices, groupNames } from './Catalog'
import { MenuButton, ModuleHeader, type MenuItem } from './ModuleHeader'
import { Dock } from './Dock'
import { baseOf, isOwn, rhythmOf } from '../model/ktrans'
import { accentsOf, milParts } from '../model/ktrans-mil'
import { familyOf, groupFamilyOf, isVariantOnly, variantOf, withVariant } from '../model/ktrans-familias'
import { EASES } from '../model/motion'
import { ANIMATED_ENTRIES, isAnimated, movesAlone } from '../model/animfx'
import type { MyEffect } from '../model/myeffects'
import { removeEffect, renameEffect, useMyEffects } from '../myEffects'
import { ALL_EFFECTS, defaultAmount, EFFECTS, filterGrade, FILTERS, hasAmount, nameOf, TRANSITIONS, type Entry, recipe } from '../model/fx'
import { tableOf } from '../model/luts'
import { search as searchCatalog } from '../model/search'
import { useMyLibrary } from '../myLibrary'
import { beginChange, markRhythm, markScenes, useStore } from '../store'
import { Slider } from './Slider'
import { FX_DRAG } from './Timeline'
import { locale, searchable } from '../i18n/lang'

/** Las que se llaman así o están en un grupo que se llama así. */
export const matching = (entries: Entry[], filter: string) => searchCatalog(entries, filter, (e) => searchable(e.name, e.group)).items

/** Cómo puede repartir su tiempo una transición. */
const RHYTHMS: [string, string][] = [
  ['', 'Como viene'],
  ...EASES.filter((e) => ['expoout', 'expoin', 'expoinout', 'snap', 'smooth', 'brake', 'speedup', 'back', 'elastic', 'bounce'].includes(e.id)).map((e): [string, string] => [e.id, e.name]),
]

/** Deslizador que cuenta como un solo paso de deshacer. */
export function Amount({ id, label, text, ...range }: { id: string; label: string; text: string; min: number; max: number; step: number; value: number; onChange: (v: number) => void }) {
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
  // Cada familia una vez: dirección, tamaño y acabado se cambian arriba cuando está puesta.
  const all = TRANSITIONS.filter((t) => !isVariantOnly(t.id)).map((t) => {
    const broad = groupFamilyOf(t.id)
    if (broad && broad.id === baseOf(t.id)) return { ...t, name: broad.name, group: broad.group }
    const family = familyOf(t.id)
    if (!family || family.id !== baseOf(t.id)) return t
    const group = family.group.replace('Mil · ', 'Más · ')
    return { ...t, name: family.name, group }
  })
  const entries = matching(all, filter)
  const family = chosen ? familyOf(chosen.id) : undefined
  const variant = family && chosen ? variantOf(family, chosen.id) : undefined
  const broad = chosen ? groupFamilyOf(chosen.id) : undefined
  const broadVariant =
    broad && chosen
      ? (broad.variants.find((one) => one.id === baseOf(chosen.id)) ?? broad.variants.find((one) => one.id === family?.id) ?? broad.variants[0])
      : undefined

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
        hint="Arrástrala a un corte, o haz clic: entra en el elegido o en el más cercano al cursor."
      />
      {broad && broadVariant && broad.variants.length > 1 && (
        <label className="row switch">
          <span>Diseño</span>
          <select
            value={broadVariant.id}
            onChange={(e) => {
              const next = broad.variants.find((one) => one.id === e.target.value)
              if (next) commands.setTransition(withVariant(broad, next, chosen!.id))
            }}
          >
            {broad.variants.map((one) => (
              <option key={one.id} value={one.id}>
                {one.name}
              </option>
            ))}
          </select>
        </label>
      )}
      {family && variant && family.variants.length > 1 && (
        <label className="row switch">
          <span>{family.mil ? 'Dirección o tamaño' : 'Variante'}</span>
          <select
            value={variant.id}
            onChange={(e) => {
              const next = family.variants.find((one) => one.id === e.target.value)
              if (next) commands.setTransition(withVariant(family, next, chosen!.id))
            }}
          >
            {family.variants.map((one) => (
              <option key={one.id} value={one.id}>
                {one.name}
              </option>
            ))}
          </select>
        </label>
      )}
      {chosen && milParts(baseOf(chosen.id)) && (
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
      <Dock>
        <button className="secondary" disabled={!chosen} title={chosen ? undefined : NEED_CUT} onClick={() => commands.removeTransition(new Set([current!.id]))}>
          Quitar
        </button>
        <button className="secondary" disabled={!clips.some((c) => c.transition)} title={clips.some((c) => c.transition) ? undefined : 'No hay ninguna transición puesta'} onClick={() => commands.removeTransition()}>
          Quitar todas
        </button>
        <button className="primary" disabled={!chosen} title={chosen ? undefined : NEED_CUT} onClick={() => commands.transitionEverywhere(chosen!.id)}>
          En todos los cortes
        </button>
      </Dock>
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
            pressed={Boolean(chosen && (baseOf(chosen.id) === t.id || familyOf(chosen.id)?.id === t.id || groupFamilyOf(chosen.id)?.id === t.id))}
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
        searchPlaceholder={`Buscar entre ${all.length.toLocaleString(locale)} efectos`}
        filterOptions={filterChoices(groupNames(all))}
        filterValue={group}
        onFilter={setGroup}
        hint="Arrástralo a un elemento o a un hueco de arriba; con un clic va a lo elegido o crea una capa de ajuste."
      />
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
        Abrir «Cámaras»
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
        hint="Arrastra uno a un clip, o haz clic para el elegido o el del cursor."
      />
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
export const NEED_VIDEO = 'Primero pon un video o una foto en el timeline'
const NEED_CUT = 'Primero elige un corte entre dos clips'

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
    { group: 'Editar el sonido', id: 'takes', label: 'Elegir la mejor toma…', icon: <Check size={14} aria-hidden />, run: () => useStore.setState({ dialog: 'takes' }), disabled: empty, reason: NEED_VIDEO },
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
    { group: 'Marcar ritmo', id: 'scenes', label: 'Cambios de plano del video', icon: <Activity size={14} aria-hidden />, run: () => void markScenes(), disabled: empty, reason: NEED_VIDEO },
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
