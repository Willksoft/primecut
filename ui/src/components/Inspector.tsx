import { PathEditor } from './PathEditor'
import { PAINTS } from '../media/shapepaint'
import { saveElement } from '../store'
import { ChromaSection } from './ChromaSection'
import { everyClip } from '../model/compound'
import { FollowSection, ReframeSection, SteadySection } from './MotionTools'
import { SoundFxSection } from './SoundFxSection'
import { CornersSection, MaskSection } from './MaskSection'
import { Keyframes } from './Keyframes'
import { AudioLines, ChevronRight, Eye, EyeOff, Gauge, Info, Palette, RotateCcw, Shapes, Type, Video, Volume2, VolumeX, Wand2, X } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { commands } from '../commands'
import { ANIMATION_TIME, loopOf, motionOf } from '../model/anim'
import { DUCK_LEVEL } from '../model/audio'
import { BLENDS } from '../model/blend'
import { isNeutral, type Color } from '../model/color'
import { isAnimated, tintOf, tunableOf } from '../model/animfx'
import { ADJUSTMENT, ALL_EFFECTS, FILTERS, hasAmount, nameOf, TRANSITIONS, type Applied } from '../model/fx'
import { MOVES, paramsOf, shapeName, SHAPE_ENTRIES, withParam, type Shape } from '../model/shapes'
import { length, place, speedOf, type Clip, type Look, type Part } from '../model/timeline'
import { STYLES, type Title } from '../model/title'
import { removePreset, savePreset, usePresets } from '../myPresets'
import { MatchColor } from './MatchColor'
import { saveStyle } from '../myStyles'
import { beginChange, commit, notify, useStore } from '../store'
import { ColorWheels } from './ColorWheels'
import { CurveEditor } from './CurveEditor'
import { LutFinish } from './Panels'
import { FontPicker } from './FontPicker'
import { PerspectiveControls } from './PerspectiveControls'
import { ElementSound } from './ElementSound'
import { PieceLogo } from './PieceLogo'
import { MontageSection } from './MontageSection'
import { graphicKind } from '../model/graphics'
import { GraphicControls } from './GraphicControls'
import { MotionPanel } from './MotionPanel'
import { timecode } from './format'
import { Slider } from './Slider'

const SPEEDS = [0.25, 0.5, 1, 1.5, 2, 4]
const CROP = ['Izquierda', 'Arriba', 'Derecha', 'Abajo']
/** Imagen pequeña en una esquina. */
const CORNERS: [label: string, symbol: string, x: number, y: number][] = [
  ['Arriba a la izquierda', '↖', -0.3, -0.3],
  ['Arriba a la derecha', '↗', 0.3, -0.3],
  ['Abajo a la izquierda', '↙', -0.3, 0.3],
  ['Abajo a la derecha', '↘', 0.3, 0.3],
]

const COLORS: [key: 'exposure' | 'contrast' | 'saturation' | 'temperature' | 'tint' | 'hue', name: string][] = [
  ['exposure', 'Exposición'],
  ['contrast', 'Contraste'],
  ['saturation', 'Saturación'],
  ['temperature', 'Temperatura'],
  ['tint', 'Tinte'],
  ['hue', 'Tono'],
]

type Tab = 'text' | 'video' | 'motion' | 'speed' | 'color' | 'audio' | 'info'
const TABS: Record<Tab, [name: string, icon: typeof Video]> = {
  text: ['Texto', Type],
  video: ['Video', Video],
  motion: ['Animar', Wand2],
  speed: ['Velocidad', Gauge],
  color: ['Color', Palette],
  audio: ['Audio', AudioLines],
  info: ['Info', Info],
}

/** Apartado plegable, con botón para apagarlo y para dejarlo como estaba. */
function Section({
  id,
  title,
  initially = false,
  on,
  onToggle,
  onReset,
  used,
  children,
}: {
  id: string
  title: string
  initially?: boolean
  /** Si lo del apartado se aplica; sin `onToggle` no se puede apagar. */
  on?: boolean
  onToggle?: () => void
  /** Solo se ofrece cuando hay algo que restablecer. */
  onReset?: () => void
  /** Hay algo puesto que se pueda apagar; si no se dice, cuando hay algo que restablecer. */
  used?: boolean
  children: ReactNode
}) {
  const key = `inspector-${id}`
  const [open, setOpen] = useState(() => (localStorage.getItem(key) ?? String(initially)) === 'true')
  const toggle = () => {
    localStorage.setItem(key, String(!open))
    setOpen(!open)
  }
  return (
    <section className="section" data-off={on === false || undefined} data-changed={Boolean(onReset || used) || undefined}>
      <header>
        <button className="section-title" aria-expanded={open} onClick={toggle}>
          <ChevronRight size={13} aria-hidden />
          <span>{title}</span>
        </button>
        {onReset && (
          <button className="icon" onClick={onReset} aria-label={`Restablecer ${title.toLowerCase()}`} title="Restablecer">
            <RotateCcw size={13} />
          </button>
        )}
        {onToggle && (on === false || (used ?? Boolean(onReset))) && (
          <button
            className="icon"
            aria-pressed={on !== false}
            onClick={onToggle}
            aria-label={`Aplicar ${title.toLowerCase()}`}
            title={on === false ? 'Apagado: clic para aplicarlo' : 'Apagar sin perder los valores'}
          >
            {on === false ? <EyeOff size={13} /> : <Eye size={13} />}
          </button>
        )}
      </header>
      <div className="section-body" hidden={!open}>
        {children}
      </div>
    </section>
  )
}

/** Grupos, sincronía por sonido y multicámara, según lo que haya elegido. */
function Montage({ ids }: { ids: Set<number> }) {
  const clips = useStore((s) => s.clips)
  const items = useStore((s) => s.items)
  const media = useStore((s) => s.media)
  const active = useStore((s) => s.activeMedia)
  const grouped = [...clips, ...items].some((c) => ids.has(c.id) && c.group)
  const main = ids.size === 1 ? clips.find((c) => ids.has(c.id) && media[c.mediaId]?.info.hasAudio) : undefined
  const other = main && active && active !== main.mediaId && media[active]?.info.hasAudio ? media[active].info.name : null
  const angles = [...new Set(items.flatMap((i) => (i.angle ? [i.angle] : [])))].sort((a, b) => a - b)

  if (ids.size < 2 && !grouped && !other && !angles.length) return null
  return (
    <div className="montage">
      {ids.size > 1 && !grouped && (
        <button className="toggle" onClick={commands.group}>
          Agrupar (Ctrl+G)
        </button>
      )}
      {grouped && (
        <button className="toggle" onClick={commands.ungroup}>
          Desagrupar
        </button>
      )}
      {other && (
        <button className="toggle" onClick={commands.sync} title="Alinea las dos grabaciones comparando su sonido">
          Sincronizar con {other}
        </button>
      )}
      {angles.length > 0 && (
        <>
          <span>Cámara desde el cursor</span>
          <div className="segmented" role="group" aria-label="Cámara desde el cursor">
            {[1, ...angles].map((n) => (
              <button key={n} onClick={() => commands.angle(n)}>
                {n}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

/** Solo aparece cuando hay clips elegidos. */
export function Inspector() {
  const main = useStore((s) => s.clips)
  const items = useStore((s) => s.items)
  const selection = useStore((s) => s.selection)
  const media = useStore((s) => s.media)
  const scope = useStore((s) => s.scope)
  const presets = usePresets((s) => s.list)
  const finish = useRef<(() => void) | null>(null)
  const wanted = useStore((s) => s.inspectorTab)
  const setWanted = (inspectorTab: Tab) => useStore.setState({ inspectorTab })

  const chosen = [...main, ...items].filter((c) => c.mediaId && selection.includes(c.id))
  if (!chosen.length) return null
  const [first] = chosen
  const ids = new Set(chosen.map((c) => c.id))
  const muted = chosen.every((c) => c.muted)
  const volume = Math.round(first.volume * 100)
  const connected = items.find((i) => i.id === first.id)
  // La transición es del clip de la principal al que se entra.
  const entry = chosen.length === 1 ? main.find((c) => c.id === first.id) : undefined
  const hasAudio = chosen.some((c) => media[c.mediaId]?.info.hasAudio || (c.inner && everyClip([...c.inner.clips, ...c.inner.items]).some((i) => media[i.mediaId]?.info.hasAudio)))
  const info = media[first.mediaId]?.info
  const photo = Boolean(info?.image)
  // Se ve en pantalla: está en la principal o en una pista de video.
  const visual = chosen.every((c) => !media[c.mediaId]?.info.audioOnly && !items.some((i) => i.id === c.id && i.lane < 0))
  const timed = chosen.some((c) => !c.title && !c.inner && c.mediaId !== ADJUSTMENT && !media[c.mediaId]?.info.image)
  const text: Title | undefined = first.title
  const adjustment = first.mediaId === ADJUSTMENT
  const look: Look = first.look ?? {}
  const crop = look.crop ?? [0, 0, 0, 0]
  const shortest = Math.min(...chosen.map(length))
  const longestFade = Math.min(5, Math.round(shortest * 10) / 10)
  // Solo lo que vive en las pistas de audio puede apartarse para la voz.
  const music = chosen.every((c) => items.some((i) => i.id === c.id && i.lane < 0))
  const ducking = music && chosen.every((c) => items.find((i) => i.id === c.id)!.duck)
  const level = Math.round((items.find((i) => i.id === first.id)?.duckLevel ?? DUCK_LEVEL) * 100)
  const on = (part: Part) => !first.off?.includes(part)

  const shape = text?.shape
  const graphic = text?.graphic
  // Solo las pestañas que sirven para lo elegido; un texto o una forma tienen dos.
  const tabs: Tab[] = text
    ? ['text', ...(chosen.length === 1 ? (['motion'] as const) : [])]
    : [
        ...(visual ? (['video'] as const) : []),
        ...(visual && chosen.length === 1 ? (['motion'] as const) : []),
        ...(visual ? (['color'] as const) : []),
        ...(timed && visual ? (['speed'] as const) : []),
        ...(hasAudio ? (['audio'] as const) : []),
        ...(timed && !visual ? (['speed'] as const) : []),
      ]
  // La pestaña elegida se mantiene al cambiar de clip, si ese clip la tiene.
  const tab = tabs.includes(wanted) ? wanted : (tabs[0] ?? 'info')
  const nameOfTab = (id: Tab) =>
    id === 'text' && graphic ? 'Gráfico' : id === 'text' && shape ? 'Forma' : id === 'video' ? (adjustment ? 'Efectos' : 'Ajustes') : TABS[id][0]

  const end = () => {
    finish.current?.()
    finish.current = null
  }
  const start = () => {
    finish.current ??= beginChange()
  }

  /** Una fila: nombre, deslizador y valor. Todo el arrastre es un solo paso de deshacer. */
  const slider = (id: string, label: string, shown: string, min: number, max: number, step: number, value: number, apply: (value: number) => void) => (
    <div className="row" key={id}>
      <label htmlFor={id}>{label}</label>
      <Slider
        id={id}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => {
          start()
          apply(Number(e.target.value))
        }}
        onPointerUp={end}
        onKeyUp={end}
        onBlur={end}
      />
      <output htmlFor={id}>{shown}</output>
    </div>
  )

  const toggle = (label: string, checked: boolean, onChange: () => void) => (
    <label className="row switch">
      <span>{label}</span>
      <input type="checkbox" role="switch" checked={checked} onChange={onChange} />
    </label>
  )

  const fade = (edge: 'fadeIn' | 'fadeOut', label: string) => {
    const value = Math.min(first[edge] ?? 0, longestFade)
    return slider(edge, label, value ? `${value.toFixed(1)} s` : 'No', 0, longestFade, 0.1, value, (v) => commands.adjust(ids, { [edge]: v }))
  }

  /** Deslizador de encuadre en porcentaje o grados. */
  const framing = (id: string, label: string, min: number, max: number, value: number, unit: string, apply: (v: number) => Partial<Look>) =>
    slider(id, label, `${Math.round(value)}${unit}`, min, max, 1, Math.round(value), (v) => commands.setLook(ids, apply(v)))

  /** Cambio de estilo del texto como un paso de deshacer. */
  const replaceTitle = (change: Partial<Title>) => {
    const done = beginChange()
    commands.setTitle(ids, change)
    done()
  }

  const toggleDuck = () => commit(main, { items: items.map((i) => (ids.has(i.id) ? { ...i, duck: !ducking } : i)) })

  const kind =
    chosen.length > 1
      ? `${chosen.length} clips`
      : first.inner
        ? 'Clip compuesto'
        : adjustment
        ? 'Capa de efectos'
        : graphic
          ? graphicKind(graphic.kind).name
          : shape
          ? shapeName(shape.kind)
          : text
          ? text.subtitle
            ? 'Subtítulo'
            : 'Texto'
          : !connected
            ? 'Clip'
            : connected.lane > 0
              ? photo
                ? 'Foto o logo'
                : 'B-roll'
              : info?.audioOnly
                ? 'Música o efecto'
                : 'Audio conectado'

  /** Fusión y opacidad: valen para cualquier capa. */
  const blendSection = (
    <Section id="blend" title="Mezcla y opacidad">
      {!adjustment && (
        <label className="row switch">
          <span>Modo de fusión</span>
          <select value={first.blend ?? ''} onChange={(e) => commands.setBlend(ids, e.target.value || undefined)}>
            <option value="">Normal</option>
            {[...new Set(BLENDS.map((b) => b.group))].map((group) => (
              <optgroup key={group} label={group}>
                {BLENDS.filter((b) => b.group === group).map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
      )}
      {slider('opacity', 'Opacidad', `${Math.round((first.opacity ?? 1) * 100)} %`, 0, 100, 1, Math.round((first.opacity ?? 1) * 100), (v) =>
        commands.setOpacity(ids, v / 100),
      )}
    </Section>
  )

  /** Todo lo que se puede cambiar de un efecto puesto. */
  const effectControls = (effect: Applied) => {
    const name = nameOf(ALL_EFFECTS, effect.id)
    const animated = isAnimated(effect.id)
    const tint = animated ? tintOf(effect.id) : null
    const changed = Boolean(effect.speed || effect.tune || effect.tint)
    return (
      <div className="effect" key={effect.id}>
        <div className="effect-head">
          <h4>{name}</h4>
          {changed && (
            <button className="icon" onClick={() => commands.resetEffect(ids, effect.id)} aria-label={`Restablecer ${name.toLowerCase()}`} title="Como venía">
              <RotateCcw size={12} />
            </button>
          )}
          <button className="icon" onClick={() => commands.toggleEffect(effect.id, ids)} aria-label={`Quitar ${name.toLowerCase()}`} title="Quitar">
            <X size={12} />
          </button>
        </div>
        {hasAmount(effect.id) ? (
          slider(`effect-${effect.id}`, 'Intensidad', `${Math.round(effect.amount * 100)} %`, 5, 100, 5, Math.round(effect.amount * 100), (v) =>
            commands.setEffectAmount(ids, effect.id, v / 100),
          )
        ) : (
          <p className="note">Este no tiene ajustes: está puesto o no.</p>
        )}
        {animated &&
          slider(`effect-${effect.id}-speed`, 'Velocidad', `${(effect.speed ?? 1).toFixed(2)}×`, 10, 400, 5, Math.round((effect.speed ?? 1) * 100), (v) =>
            commands.tuneEffect(ids, effect.id, { speed: v / 100 }),
          )}
        {animated &&
          tunableOf(effect.id).map(([param, label]) => {
            const weight = Math.round((effect.tune?.[param] ?? 1) * 100)
            return slider(`effect-${effect.id}-${param}`, label, `${weight} %`, 0, 300, 5, weight, (v) =>
              commands.tuneEffect(ids, effect.id, {}, [param, v / 100]),
            )
          })}
        {tint && (
          <label className="row switch">
            <span>Color de la luz</span>
            <input
              type="color"
              value={effect.tint ?? tint}
              onFocus={start}
              onChange={(e) => commands.tuneEffect(ids, effect.id, { tint: e.target.value })}
              onBlur={end}
            />
          </label>
        )}
      </div>
    )
  }

  /** Medidas y colores de una forma. */
  const shapeControls = () => {
    const figure = shape!
    const set = (change: Partial<Shape>) => commands.setTitle(ids, { shape: { ...figure, ...change } })
    const percent = (id: string, label: string, min: number, max: number, value: number, apply: (v: number) => void) =>
      slider(id, label, `${Math.round(value)} %`, min, max, 1, Math.round(value), apply)
    const color = (label: string, value: string, apply: (v: string) => void) => (
      <label className="row switch">
        <span>{label}</span>
        <input type="color" value={value} onChange={(e) => apply(e.target.value)} />
      </label>
    )
    const filled = figure.fill !== false
    return (
      <>
        <Section id="shape-look" title="Color y borde" initially>
          <label className="row switch">
            <span>Figura</span>
            <select value={figure.kind} onChange={(e) => set({ kind: e.target.value })}>
              {SHAPE_ENTRIES.filter((s) => s.group === SHAPE_ENTRIES.find((o) => o.kind === figure.kind)?.group).map((s) => (
                <option key={s.kind} value={s.kind}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          {paramsOf(figure.kind).map((param, i) => (
            <label className="row switch" key={param.name}>
              <span>{param.name}</span>
              <select value={param.value} onChange={(e) => replaceTitle({ shape: { ...figure, kind: withParam(figure.kind, i, Number(e.target.value)) } })}>
                {param.values.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
          ))}
          <label className="row switch">
            <span>Movimiento</span>
            <select value={figure.anim ?? ''} onChange={(e) => replaceTitle({ shape: { ...figure, anim: e.target.value || undefined } })}>
              <option value="">Quieta</option>
              {MOVES.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          {color('Color', text!.color, (v) => replaceTitle({ color: v }))}
          {filled && (
            <label className="row switch">
              <span>Relleno</span>
              <select
                value={figure.paint ?? ''}
                onChange={(e) => replaceTitle({ shape: { ...figure, paint: e.target.value || undefined, ...(e.target.value && !figure.color2 ? { color2: '#ffffff' } : {}) } })}
              >
                {PAINTS.map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {!figure.paint && toggle('Degradado', Boolean(figure.color2), () => replaceTitle({ shape: { ...figure, color2: figure.color2 ? undefined : '#ff375f' } }))}
          {figure.color2 && figure.paint !== 'cristal' && color('Segundo color', figure.color2, (v) => set({ color2: v }))}
          {figure.paint && figure.paint !== 'cristal' && toggle('Tercer color', Boolean(figure.color3), () => replaceTitle({ shape: { ...figure, color3: figure.color3 ? undefined : '#7b2cff' } }))}
          {figure.paint && figure.color3 && figure.paint !== 'cristal' && color('Color del medio', figure.color3, (v) => set({ color3: v }))}
          {figure.paint === 'angulo' && slider('shape-angle', 'Ángulo', `${figure.angle ?? 90}°`, 0, 360, 5, figure.angle ?? 90, (v) => set({ angle: v }))}
          {['rect', 'round', 'pill'].includes(figure.kind) &&
            slider('shape-corner', 'Esquinas', `${Math.round((figure.corner ?? 0.36) * 100)} %`, 0, 100, 1, Math.round((figure.corner ?? 0.36) * 100), (v) => set({ corner: v / 100 }))}
          {slider('shape-shadow', 'Sombra suave', `${Math.round((figure.shadow ?? 0) * 100)} %`, 0, 100, 1, Math.round((figure.shadow ?? 0) * 100), (v) => set({ shadow: v / 100 || undefined }))}
          {toggle('Rellena', filled, () => replaceTitle({ shape: { ...figure, fill: !filled } }))}
          {toggle('Borde de otro color', Boolean(text!.outline), () => replaceTitle({ outline: text!.outline ? undefined : '#ffffff' }))}
          {text!.outline && color('Color del borde', text!.outline, (v) => replaceTitle({ outline: v }))}
          {(text!.outline || !filled) &&
            slider('shape-stroke', 'Grosor', `${Math.round((figure.stroke ?? 0.008) * 1000)}`, 2, 60, 1, Math.round((figure.stroke ?? 0.008) * 1000), (v) =>
              set({ stroke: v / 1000 }),
            )}
          {toggle('Sombra', !text!.flat, () => replaceTitle({ flat: text!.flat ? undefined : true }))}
          {toggle('Resplandor', Boolean(text!.glow), () => replaceTitle({ glow: text!.glow ? undefined : '#00d4ff' }))}
          {text!.glow && color('Color del resplandor', text!.glow, (v) => replaceTitle({ glow: v }))}
        </Section>
        {(figure.kind === 'custom' || figure.kind === 'free') && (
          <Section id="shape-points" title="Puntos" initially>
            <PathEditor shape={figure} start={start} end={end} change={set} />
          </Section>
        )}
        <Section id="shape-size" title="Posición y tamaño" initially>
          {percent('shape-width', 'Ancho', 2, 200, figure.width * 100, (v) => set({ width: v / 100 }))}
          {percent('shape-height', 'Alto', 1, 120, figure.height * 100, (v) => set({ height: v / 100 }))}
          {percent('shape-x', 'Horizontal', 0, 100, text!.x * 100, (v) => commands.setTitle(ids, { x: v / 100 }))}
          {percent('shape-y', 'Vertical', 0, 100, text!.y * 100, (v) => commands.setTitle(ids, { y: v / 100 }))}
          {slider('shape-turn', 'Giro', `${Math.round(figure.turn ?? 0)}°`, -180, 180, 1, Math.round(figure.turn ?? 0), (v) => set({ turn: v }))}
          <p className="note">También puedes arrastrarla sobre el video; con Alt y la rueda cambia de tamaño.</p>
        </Section>
      </>
    )
  }

  const transformed = Boolean(look.fill || look.zoom || look.x || look.y || look.rotate)
  const cropped = crop.some((c) => c > 0)
  const adjusted = first as Clip

  return (
    <aside className="inspector" aria-label="Inspector">
      <div className="inspector-top">
        <div className="inspector-name">
          <h2>{kind}</h2>
          <output>{timecode(chosen.reduce((sum, c) => sum + length(c), 0))}</output>
        </div>
        {chosen.length === 1 && (info?.name ?? text?.text) && <p className="name">{info?.name ?? text?.text}</p>}
        {chosen.every((c) => c.title || c.inner) && (
          <button className="secondary save-element" onClick={() => saveElement()} title="Queda en Gráficos → Mis elementos">
            Guardar como elemento
          </button>
        )}
        {tabs.length > 1 && (
          <div className="inspector-tabs" role="tablist" aria-label="Ajustes">
            {tabs.map((id) => {
              const Icon = id === 'text' && shape ? Shapes : TABS[id][1]
              return (
                <button key={id} role="tab" aria-selected={tab === id} onClick={() => setWanted(id)} aria-label={nameOfTab(id)}>
                  <Icon size={16} aria-hidden />
                  <span>{nameOfTab(id)}</span>
                </button>
              )
            })}
          </div>
        )}
      </div>

      <div className="inspector-body">
        {shape && (
          <div role="tabpanel" hidden={tab !== 'text'}>
            {shapeControls()}
            <PerspectiveControls title={text!} ids={ids} slider={slider} />
            {blendSection}
          </div>
        )}
        {graphic && (
          <div role="tabpanel" hidden={tab !== 'text'}>
            {/* El logo, arriba: es lo primero que se cambia de una plantilla. */}
            {ids.size === 1 && <PieceLogo id={[...ids][0]} />}
            <PerspectiveControls title={text!} ids={ids} slider={slider} />
            <GraphicControls title={text!} ids={ids} slider={slider} />
            {ids.size === 1 && <ElementSound id={[...ids][0]} />}
            {blendSection}
          </div>
        )}
        {text && !shape && !graphic && (
          <div role="tabpanel" hidden={tab !== 'text'}>
            <PerspectiveControls title={text!} ids={ids} slider={slider} />
            <Section id="text" title="Texto" initially>
              <textarea
                id="title-text"
                rows={3}
                value={text.text}
                aria-label="Texto en pantalla"
                onFocus={start}
                onChange={(e) => commands.setTitle(new Set([first.id]), { text: e.target.value })}
                onBlur={end}
              />
              <label className="row switch">
                <span>Estilo</span>
                <select value="" onChange={(e) => commands.applyStyle(STYLES.find((s) => s.id === e.target.value)!.style)}>
                  <option value="" disabled>
                    Elegir…
                  </option>
                  {STYLES.map(({ id, label }) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <div className="segmented" role="group" aria-label="Alineación">
                {(['left', 'center', 'right'] as const).map((align) => (
                  <button key={align} aria-pressed={text.align === align} onClick={() => replaceTitle({ align })}>
                    {{ left: 'Izquierda', center: 'Centro', right: 'Derecha' }[align]}
                  </button>
                ))}
              </div>
              <FontPicker value={text.font} onPick={(font) => replaceTitle({ font })} />
              {slider('title-size', 'Tamaño', `${Math.round(text.size * 1000) / 10} %`, 2, 25, 0.5, Math.round(text.size * 200) / 2, (v) =>
                commands.setTitle(ids, { size: v / 100 }),
              )}
              {slider('title-x', 'Horizontal', `${Math.round(text.x * 100)} %`, 0, 100, 1, Math.round(text.x * 100), (v) => commands.setTitle(ids, { x: v / 100 }))}
              {slider('title-y', 'Altura', `${Math.round(text.y * 100)} %`, 0, 100, 1, Math.round(text.y * 100), (v) => commands.setTitle(ids, { y: v / 100 }))}
              {slider('title-spacing', 'Entrecaracteres', `${Math.round((text.spacing ?? 0) * 100)}`, -10, 100, 1, Math.round((text.spacing ?? 0) * 100), (v) =>
                commands.setTitle(ids, { spacing: v / 100 }),
              )}
              {slider('title-leading', 'Entrelineado', (text.leading ?? 1.25).toFixed(2), 70, 300, 5, Math.round((text.leading ?? 1.25) * 100), (v) =>
                commands.setTitle(ids, { leading: v / 100 }),
              )}
              <label className="row switch">
                <span>Color</span>
                <input type="color" value={text.color} onChange={(e) => replaceTitle({ color: e.target.value })} />
              </label>
              {toggle('Negrita', text.bold, () => replaceTitle({ bold: !text.bold }))}
              {toggle('Cursiva', Boolean(text.italic), () => replaceTitle({ italic: !text.italic }))}
              {toggle('Mayúsculas', Boolean(text.uppercase), () => replaceTitle({ uppercase: !text.uppercase }))}
            </Section>
            <Section id="text-look" title="Contorno, caja y resplandor">
              {toggle('Contorno', Boolean(text.outline), () => replaceTitle({ outline: text.outline ? undefined : '#000000' }))}
              {text.outline && (
                <>
                  <label className="row switch">
                    <span>Color del contorno</span>
                    <input type="color" value={text.outline} onChange={(e) => replaceTitle({ outline: e.target.value })} />
                  </label>
                  {slider('title-outline', 'Grosor', `${Math.round((text.outlineWidth ?? 0.1) * 100)}`, 2, 25, 1, Math.round((text.outlineWidth ?? 0.1) * 100), (v) =>
                    commands.setTitle(ids, { outlineWidth: v / 100 }),
                  )}
                </>
              )}
              {toggle('Sombra suave', !text.flat, () => replaceTitle({ flat: text.flat ? undefined : true }))}
              {toggle('Resplandor', Boolean(text.glow), () => replaceTitle({ glow: text.glow ? undefined : '#00d4ff' }))}
              {text.glow && (
                <label className="row switch">
                  <span>Color del resplandor</span>
                  <input type="color" value={text.glow} onChange={(e) => replaceTitle({ glow: e.target.value })} />
                </label>
              )}
              {toggle('Caja de fondo', text.box, () => replaceTitle({ box: !text.box }))}
              {text.box && (
                <>
                  <label className="row switch">
                    <span>Color de la caja</span>
                    <input type="color" value={text.boxColor ?? '#000000'} onChange={(e) => replaceTitle({ boxColor: e.target.value })} />
                  </label>
                  {slider('title-box', 'Opacidad', `${Math.round((text.boxOpacity ?? 0.62) * 100)} %`, 10, 100, 2, Math.round((text.boxOpacity ?? 0.62) * 100), (v) =>
                    commands.setTitle(ids, { boxOpacity: v / 100 }),
                  )}
                </>
              )}
            </Section>
            {blendSection}
          </div>
        )}

        {visual && !text && (
          <div role="tabpanel" hidden={tab !== 'video'}>
            {chosen.length > 1 && !text && !adjustment && <MontageSection ids={ids} />}
            {(adjustment || Boolean(first.effects?.length)) && (
              <Section
                // Al poner o quitar uno se vuelve a leer si debe estar abierto.
                key={`fx-${first.effects?.length ?? 0}`}
                id="fx"
                title="Efectos puestos"
                initially
                used={Boolean(first.effects?.length)}
                on={on('effects')}
                onToggle={() => commands.togglePart(ids, 'effects')}
              >
                {adjustment && <p className="note">Actúa sobre todo lo que tiene debajo mientras dura.</p>}
                {!first.effects?.length && <p className="note">Añádelos desde el panel FX.</p>}
                {first.effects?.map((effect) => effectControls(effect))}
              </Section>
            )}
            {entry?.transition && (
              <Section id="transition" title="Transición" initially>
                <label className="row switch">
                  <span>Tipo</span>
                  <select value={entry.transition.id.split('~')[0]} onChange={(e) => commands.setTransition(e.target.value)}>
                    {TRANSITIONS.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </label>
                {slider('transition-duration', 'Duración', `${entry.transition.duration.toFixed(1)} s`, 0.2, 3, 0.1, entry.transition.duration, (v) =>
                  commands.setTransitionDuration(ids, v),
                )}
                <button className="toggle" onClick={() => commands.removeTransition(ids)}>
                  Quitar la transición
                </button>
              </Section>
            )}

            {!text && !adjustment && (
              <>
                <Section
                  id="framing"
                  title="Posición y tamaño"
                  initially
                  on={on('transform')}
                  onToggle={() => commands.togglePart(ids, 'transform')}
                  onReset={transformed ? () => commands.replaceLook(ids, cropped ? { crop: look.crop } : undefined) : undefined}
                >
                  {framing('pos-x', 'Posición X', -100, 100, (look.x ?? 0) * 100, ' %', (v) => ({ x: v / 100 }))}
                  {framing('pos-y', 'Posición Y', -100, 100, (look.y ?? 0) * 100, ' %', (v) => ({ y: v / 100 }))}
                  {framing('zoom', 'Escala', 10, 400, (look.zoom ?? 1) * 100, ' %', (v) => ({ zoom: v / 100 }))}
                  {framing('rotate', 'Rotación', -180, 180, look.rotate ?? 0, '°', (v) => ({ rotate: v }))}
                  <div className="segmented" role="group" aria-label="Ajuste al cuadro">
                    <button
                      aria-pressed={!look.fill}
                      onClick={() => commands.replaceLook(ids, transformed || cropped ? { ...look, fill: false } : undefined)}
                    >
                      Ajustar
                    </button>
                    <button aria-pressed={Boolean(look.fill)} onClick={() => commands.replaceLook(ids, { ...look, fill: true })}>
                      Rellenar
                    </button>
                  </div>
                  <div className="corners" role="group" aria-label="Imagen pequeña en una esquina">
                    {CORNERS.map(([label, symbol, x, y]) => (
                      <button key={label} title={label} aria-label={label} onClick={() => commands.replaceLook(ids, { zoom: 0.35, x, y })}>
                        {symbol}
                      </button>
                    ))}
                    <button onClick={() => commands.replaceLook(ids, undefined)} disabled={!first.look}>
                      Restablecer
                    </button>
                  </div>
                </Section>

                {chosen.length === 1 && !first.inner && (
                  <Section id="chroma" title="Croma (pantalla verde)">
                    <ChromaSection key={first.id} clip={first as Clip} />
                  </Section>
                )}

                {chosen.length === 1 && !first.inner && (
                  <>
                    <Section id="mask" title="Máscara">
                      <MaskSection key={first.id} clip={first as Clip} />
                    </Section>
                    <Section id="corners" title="Esquinas (perspectiva)">
                      <CornersSection key={first.id} clip={first as Clip} />
                    </Section>
                  </>
                )}

                {chosen.length === 1 && info && !info.image && (
                  <Section id="steady" title="Estabilizar y obturador">
                    <SteadySection key={`${first.id}-${(first as Clip).mediaId}`} clip={first as Clip} />
                  </Section>
                )}
                {!connected && !first.inner && (
                  <Section id="reframe" title="Reencuadre automático">
                    <ReframeSection />
                  </Section>
                )}

                {!first.inner && <Section
                  id="crop"
                  title="Recortar"
                  on={on('crop')}
                  onToggle={() => commands.togglePart(ids, 'crop')}
                  onReset={cropped ? () => commands.setLook(ids, { crop: [0, 0, 0, 0] }) : undefined}
                >
                  {CROP.map((label, side) =>
                    framing(`crop-${side}`, label, 0, 45, crop[side] * 100, ' %', (v) => ({
                      crop: crop.map((c, i) => (i === side ? v / 100 : c)) as Look['crop'],
                    })),
                  )}
                </Section>}
              </>
            )}

            {blendSection}

          </div>
        )}

        {visual && chosen.length === 1 && tab === 'motion' && (
          <div role="tabpanel">
            {text && !shape && !graphic && (
              <Section id="text-motion" title="Letra por letra" initially>
                {(
                  [
                    ['animIn', 'Entrada'],
                    ['animOut', 'Salida'],
                    ['animLoop', 'Bucle'],
                  ] as const
                ).map(([key, label]) => (
                  <label className="row switch" key={key}>
                    <span>{label}</span>
                    <span className="anim-name">{(key === 'animLoop' ? loopOf(text.animLoop)?.name : motionOf(text[key])?.name) ?? 'Sin animación'}</span>
                    {text[key] && (
                      <button className="icon" onClick={() => commands.setAnimation(key, undefined)} aria-label={`Quitar la animación de ${label.toLowerCase()}`}>
                        <X size={12} />
                      </button>
                    )}
                  </label>
                ))}
                {(text.animIn || text.animOut) &&
                  slider('title-anim-time', 'Duración', `${(text.animTime ?? ANIMATION_TIME).toFixed(1)} s`, 0.2, 3, 0.1, text.animTime ?? ANIMATION_TIME, (v) =>
                    commands.setAnimationTime(ids, v),
                  )}
                <button className="toggle" onClick={() => useStore.setState({ section: 'text' })}>
                  Elegir animaciones de letras
                </button>
              </Section>
            )}
            {text && !shape && !graphic && <h3 className="panel-title">El texto entero</h3>}
            {first.mediaId !== ADJUSTMENT && <Keyframes key={`keys-${first.id}`} clip={first as Clip} />}
            {connected && first.mediaId !== ADJUSTMENT && <FollowSection key={`follow-${first.id}`} clip={first as Clip} />}
            {!first.inner && <MotionPanel key={first.id} clip={first as Clip} ids={ids} start={connected ? connected.at : (place(main).find((p) => p.clip.id === first.id)?.start ?? 0)} />}
          </div>
        )}

        {timed && (
          <div role="tabpanel" hidden={tab !== 'speed'}>
            <h3 className="panel-title">Velocidad{first.curve ? ' · curva' : speedOf(first) === 1 ? '' : ` · ${speedOf(first)}×`}</h3>
            <div className="segmented speeds" role="group" aria-label="Velocidad">
              {SPEEDS.map((speed) => (
                <button key={speed} aria-pressed={!first.curve && speedOf(first) === speed} onClick={() => commands.setSpeed(ids, speed)}>
                  {speed}×
                </button>
              ))}
            </div>
            <h3 className="panel-title">Curva de velocidad</h3>
            <CurveEditor curve={first.curve} onChange={(curve) => commands.setCurve(ids, curve)} />
            {visual && (
              <div className="section-body">
                <button className="toggle" onClick={() => void commands.freeze()}>
                  Congelar el cuadro del cursor
                </button>
                <button className="toggle" onClick={() => void commands.reverse()}>
                  Invertir (al revés)
                </button>
              </div>
            )}
          </div>
        )}

        {visual && !text && (
          <div role="tabpanel" hidden={tab !== 'color'}>
            <button className="toggle" aria-pressed={scope} onClick={() => useStore.setState({ scope: !scope })}>
              {scope ? 'Ocultar la parada RGB' : 'Ver la parada RGB'}
            </button>
            {!adjustment && <MatchColor ids={ids} />}
            <Section
              id="wheels"
              title="Ruedas de color"
              initially
              on={on('color')}
              onToggle={() => commands.togglePart(ids, 'color')}
              onReset={!isNeutral(first.color) ? () => commands.resetColor(ids) : undefined}
            >
              <ColorWheels color={first.color} onStart={start} onChange={(change: Partial<Color>) => commands.setColor(ids, change)} onEnd={end} />
            </Section>
            <Section id="color" title="Ajustes" initially>
              {COLORS.map(([key, label]) =>
                slider(`color-${key}`, label, `${Math.round((first.color?.[key] ?? 0) * 100)}`, -100, 100, 1, Math.round((first.color?.[key] ?? 0) * 100), (v) =>
                  commands.setColor(ids, { [key]: v / 100 }),
                ),
              )}
              <button className="toggle" onClick={() => commands.resetColor(ids)} disabled={isNeutral(first.color)}>
                Restablecer color
              </button>
            </Section>
            {first.filter && (
              <Section id="filter" title={`LUT · ${nameOf(FILTERS, first.filter.id)}`} initially>
                {slider('filter-amount', 'Intensidad', `${Math.round(first.filter.amount * 100)} %`, 5, 100, 5, Math.round(first.filter.amount * 100), (v) =>
                  commands.setFilterAmount(ids, v / 100),
                )}
                <LutFinish id={first.filter.id} />
                <button className="toggle" onClick={() => commands.setFilter(null)}>
                  Quitar el LUT
                </button>
              </Section>
            )}
          </div>
        )}

        {hasAudio && (
          <div role="tabpanel" hidden={tab !== 'audio'}>
            <Section id="audio" title="Volumen" initially>
              {slider('volume', 'Volumen', muted ? 'Silencio' : `${volume} %`, 0, Math.max(200, volume), 5, muted ? 0 : volume, (v) =>
                commands.setVolume(ids, v / 100),
              )}
              <button className="toggle" onClick={commands.toggleMute} aria-pressed={muted}>
                {muted ? <VolumeX size={14} /> : <Volume2 size={14} />} {muted ? 'Activar sonido' : 'Silenciar'}
              </button>
              {chosen.length === 1 && (
                <button className="toggle" onClick={() => commands.addPoint(first.id)} title="También con Alt+clic sobre la onda del clip">
                  Punto de volumen en el cursor
                </button>
              )}
              {chosen.some((c) => c.points?.length) && (
                <button className="toggle" onClick={() => commands.clearPoints(ids)}>
                  Quitar los puntos
                </button>
              )}
              {fade('fadeIn', 'Fundido entrada')}
              {fade('fadeOut', 'Fundido salida')}
              {music && (
                <>
                  {toggle('Bajar cuando hay voz', ducking, toggleDuck)}
                  {ducking && slider('duck-level', 'Mientras hablan', `${level} %`, 5, 80, 5, level, (v) => commands.adjust(ids, { duckLevel: v / 100 }))}
                </>
              )}
            </Section>
            <Section id="audio-voice" title="Voz, ecualizador y compresor">
              <SoundFxSection key={`${first.id}-${(first as Clip).mediaId}`} clip={first as Clip} />
            </Section>
            <Section id="audio-fix" title="Mejorar" initially>
              <button className="toggle" onClick={commands.matchLoudness} title="Ajusta el volumen para que todos los elegidos suenen parecido">
                Igualar volumen
              </button>
              <button className="toggle" onClick={commands.reduceNoise} title="Crea una copia con el ruido de fondo reducido">
                Reducir ruido
              </button>
            </Section>
          </div>
        )}

        <div hidden={tab !== (tabs[0] ?? 'info')}>
          <Montage ids={ids} />
          <Section id="info" title="Información">
          <dl>
            <dt>Duración</dt>
            <dd>{timecode(chosen.reduce((sum, c) => sum + length(c), 0))}</dd>
            {chosen.length === 1 && connected && (
              <>
                <dt>Empieza en</dt>
                <dd>{timecode(connected.at)}</dd>
              </>
            )}
            {chosen.length === 1 && !photo && !text && !adjustment && (
              <>
                <dt>Entrada</dt>
                <dd>{timecode(first.from)}</dd>
                <dt>Salida</dt>
                <dd>{timecode(first.to)}</dd>
              </>
            )}
            {chosen.length === 1 && info && !info.audioOnly && info.width > 0 && (
              <>
                <dt>Tamaño</dt>
                <dd>
                  {info.width}×{info.height}
                </dd>
              </>
            )}
            {chosen.length === 1 && info && !info.image && info.fps > 0 && (
              <>
                <dt>Cuadros</dt>
                <dd>{Math.round(info.fps * 100) / 100} fps</dd>
              </>
            )}
            {chosen.length === 1 && info?.codec && !photo && (
              <>
                <dt>Códec</dt>
                <dd>{info.codec}</dd>
              </>
            )}
          </dl>
          {chosen.length === 1 && info?.path && <p className="path">{info.path}</p>}
          </Section>
        </div>
        {/* Lo de guardar va siempre abajo del todo. */}
        {((visual && !text && !adjustment && tab === 'video') || (text && !shape && !graphic && tab === 'text')) && (
          <div className="inspector-foot">
            {text && tab === 'text' ? (
              <button className="secondary" onClick={() => notify(`Guardado como «${saveStyle(text)}» en el panel Texto.`)}>
                Guardar como mi estilo
              </button>
            ) : (
              <div className="presets-row">
                {presets.length > 0 && (
                  <select
                    value=""
                    aria-label="Aplicar un preajuste"
                    onChange={(e) => commands.applyPreset(ids, presets.find((p) => p.name === e.target.value)!.values)}
                  >
                    <option value="" disabled>
                      Aplicar preajuste…
                    </option>
                    {presets.map((p) => (
                      <option key={p.name}>{p.name}</option>
                    ))}
                  </select>
                )}
                <button className="secondary" onClick={() => notify(`Guardado como «${savePreset(adjusted)}».`)}>
                  Guardar preajuste
                </button>
                {presets.length > 0 && (
                  <button className="icon" onClick={() => removePreset(presets.at(-1)!.name)} title={`Borrar «${presets.at(-1)!.name}»`} aria-label="Borrar el último preajuste">
                    <X size={12} />
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  )
}
