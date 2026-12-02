import { PathEditor } from './PathEditor'
import { PAINTS } from '../media/shapepaint'
import { saveElement } from '../store'
import { saveEffect } from '../myEffects'
import { ChromaSection } from './ChromaSection'
import { CutoutSection } from './CutoutSection'
import { everyClip } from '../model/compound'
import { FollowSection, ReframeSection, SteadySection } from './MotionTools'
import { SoundFxSection } from './SoundFxSection'
import { CornersSection, MaskSection } from './MaskSection'
import { Keyframes } from './Keyframes'
import { Properties } from './Properties'
import { CameraControls } from './CameraControls'
import { TextAnimators } from './TextAnimators'
import { TextTiming } from './TextTiming'
import { slotsOf } from '../model/animslots'
import { AudioLines, ChevronRight, Ellipsis, Eye, EyeOff, Palette, RotateCcw, SlidersHorizontal, Type, Volume2, VolumeX, Wand2, X } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { commands } from '../commands'
import { DUCK_LEVEL } from '../model/audio'
import { BLENDS } from '../model/blend'
import { isNeutral, type Color } from '../model/color'
import { centreOf, isAnimated, movesAlone, tintOf, tunableOf, zoneOf } from '../model/animfx'
import { ADJUSTMENT, ALL_EFFECTS, FILTERS, hasAmount, nameOf, TRANSITIONS, type Applied, type Zone, type ZoneKind } from '../model/fx'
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
import { TextStudio, Touches } from './TextStudio'
import { useEditor } from '../textStudio'
import { PerspectiveControls } from './PerspectiveControls'
import { ElementSound } from './ElementSound'
import { PieceLogo } from './PieceLogo'
import { ShapePhoto } from './PieceMedia'
import { MontageSection } from './MontageSection'
import { graphicKind } from '../model/graphics'
import { GraphicControls, hasContent } from './GraphicControls'
import { LayerEffects } from './LayerEffects'
import { LinkControls } from './LinkControls'
import { BackdropControl, MaterialControls } from './MaterialControls'
import { PenControls } from './Pen'
import { MoreMenu } from './MoreMenu'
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

type Tab = 'text' | 'style' | 'video' | 'color' | 'audio' | 'motion' | 'more'
/** Las mismas pestañas siempre en el mismo orden: qué lleva, cómo se ve, cómo se mueve y lo demás. */
const TABS: Record<Tab, [name: string, icon: typeof Type]> = {
  text: ['Contenido', Type],
  style: ['Estilo', Palette],
  video: ['Básico', SlidersHorizontal],
  color: ['Color', Palette],
  audio: ['Audio', AudioLines],
  motion: ['Animar', Wand2],
  more: ['Más', Ellipsis],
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
  const penEdit = useStore((s) => s.penEdit)
  const wanted = useStore((s) => s.inspectorTab)
  const editorMode = useEditor((s) => s.mode)
  const setEditorMode = useEditor((s) => s.setMode)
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
  const slots = slotsOf(first as Clip)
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
  const single = chosen.length === 1
  // Solo las pestañas que sirven para lo elegido; una cámara solo tiene la suya.
  const camera = single && Boolean(first.cam)
  // Un texto suelto se edita por defecto con el editor sencillo; «Avanzado» es el de siempre (fotogramas clave y propiedades).
  const plainText = single && Boolean(text) && !shape && !graphic && !camera
  const studio = plainText && editorMode === 'studio'
  const tabs: Tab[] = camera
    ? ['video']
    : text
    ? [
        ...(shape?.photo || (!shape && (!graphic || hasContent(graphic))) ? (['text'] as const) : []),
        'style',
        ...(single ? (['motion'] as const) : []),
        'more',
      ]
    : [
        ...(visual ? (['video', 'color'] as const) : []),
        ...(hasAudio ? (['audio'] as const) : []),
        ...(visual && single ? (['motion'] as const) : []),
        'more',
      ]
  // La pestaña elegida se mantiene al cambiar de clip. «Velocidad» está en la primera.
  const asked = wanted === 'speed' ? (visual ? 'video' : 'audio') : wanted === 'info' ? 'more' : wanted
  const tab = tabs.includes(asked as Tab) ? (asked as Tab) : tabs[0]
  const opening = tab === tabs[0]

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
    chosen.length === 1 && first.name
      ? first.name
      : chosen.length > 1
      ? `${chosen.length} clips`
      : first.inner
        ? 'Clip compuesto'
        : first.cam
        ? 'Cámara'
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

  /** La máscara de un texto, una forma o una pieza (las de video y foto van con su croma). */
  const maskSection = single && !adjustment && (
    <Section id="mask" title="Máscara">
      <MaskSection key={first.id} clip={first as Clip} />
    </Section>
  )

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

  /** Dónde actúa un efecto de zona, o de dónde sale una lente: forma, sitio, suavidad e invertir. */
  const zoneControls = (effect: Applied) => {
    const own = zoneOf(effect.id)
    const centre = centreOf(effect.id)
    if (!own && !centre) return null
    const zone = { ...own, ...centre, ...effect.zone }
    const set = (change: Zone) => commands.tuneEffect(ids, effect.id, { zone: { ...effect.zone, ...change } })
    /** Los de un clic quedan como un paso del historial. */
    const once = (change: Zone) => {
      start()
      set(change)
      end()
    }
    const percent = (key: 'x' | 'y' | 'size' | 'soft' | 'fade', label: string, min: number, max: number) => {
      const value = Math.round((zone[key] ?? 0) * 100)
      return slider(`effect-${effect.id}-zone-${key}`, label, `${value} %`, min, max, 1, value, (v) => set({ [key]: v / 100 }))
    }
    const place = (
      <>
        {percent('x', 'Centro: de lado', 0, 100)}
        {percent('y', 'Centro: arriba y abajo', 0, 100)}
      </>
    )
    if (!own) return place
    const kind = zone.kind ?? 'all'
    return (
      <>
        <label className="row switch">
          <span>Forma de la zona</span>
          <select value={kind} onChange={(e) => once({ kind: e.target.value as ZoneKind })}>
            <option value="all">Todo el cuadro</option>
            <option value="linear">Lineal</option>
            <option value="radial">Radial</option>
            <option value="band">Franja</option>
          </select>
        </label>
        {kind !== 'all' && (
          <>
            <label className="row switch">
              <span>Invertir</span>
              <input type="checkbox" role="switch" checked={zone.invert ?? false} onChange={(e) => once({ invert: e.target.checked })} />
            </label>
            {place}
            {kind !== 'radial' &&
              slider(`effect-${effect.id}-zone-angle`, 'Ángulo', `${zone.angle ?? 90}°`, -180, 180, 5, zone.angle ?? 90, (v) => set({ angle: v }))}
            {percent('size', 'Desde', -50, 100)}
            {percent('soft', 'Suavidad', 1, 150)}
          </>
        )}
        {percent('fade', 'Desvanecer', 0, 100)}
      </>
    )
  }

  /** Todo lo que se puede cambiar de un efecto puesto. */
  const effectControls = (effect: Applied) => {
    const name = nameOf(ALL_EFFECTS, effect.id)
    const animated = isAnimated(effect.id)
    const tint = animated ? tintOf(effect.id) : null
    const changed = Boolean(effect.speed || effect.tune || effect.tint || effect.zone)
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
        {effect.id === 'glow' && (
          <>
            {slider('effect-glow-size', 'Tamaño', `${Math.round((effect.tune?.size ?? 1) * 100)} %`, 20, 400, 5, Math.round((effect.tune?.size ?? 1) * 100), (v) =>
              commands.tuneEffect(ids, effect.id, {}, ['size', v / 100]),
            )}
            <label className="row switch">
              <span>Color de la luz</span>
              <input type="color" aria-label="Color del glow" value={effect.tint ?? '#ffffff'} onChange={(e) => commands.tuneEffect(ids, effect.id, { tint: e.target.value })} />
            </label>
          </>
        )}
        {zoneControls(effect)}
        {animated &&
          movesAlone(effect.id) &&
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

  /** Con varios efectos puestos, guardarlos juntos como uno propio. */
  const saveMine = () =>
    Boolean(first.effects?.length) && (
      <button
        className="secondary"
        onClick={() => {
          const name = saveEffect(first.effects!)
          notify(name ? `Guardado como «${name}» en el panel Efectos.` : 'No hay sitio para guardarlo.', { kind: name ? 'success' : 'error' })
        }}
      >
        Guardar como efecto mío
      </button>
    )

  /** Medidas y colores de una forma. */
  const shapeControls = () => {
    const figure = shape!
    const layer = ids.size === 1 ? items.find((i) => ids.has(i.id)) : undefined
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
          {single && filled && !figure.photo && (
            <button type="button" className="secondary" onClick={() => (replaceTitle({ shape: { ...figure, photo: 'muestra:lago-montana' } }), setWanted('text'))}>
              Rellenar con una foto
            </button>
          )}
          {toggle('Borde de otro color', Boolean(text!.outline), () => replaceTitle({ outline: text!.outline ? undefined : '#ffffff' }))}
          {text!.outline && color('Color del borde', text!.outline, (v) => replaceTitle({ outline: v }))}
          {(text!.outline || !filled) &&
            slider('shape-stroke', 'Grosor', `${Math.round((figure.stroke ?? 0.008) * 1000)}`, 2, 60, 1, Math.round((figure.stroke ?? 0.008) * 1000), (v) =>
              set({ stroke: v / 1000 }),
            )}
          {toggle('Sombra', !text!.flat, () => replaceTitle({ flat: text!.flat ? undefined : true }))}
        </Section>
        {figure.kind === 'custom' || figure.kind === 'free' ? (
          <Section id="shape-points" title="Puntos" initially>
            {layer && <PenControls clip={layer} />}
            {/* El dibujo rápido no sabe de tiradores ni de claves: con ellos manda la pluma sobre el visor. */}
            {!figure.handles && !text!.pathKeys && penEdit !== layer?.id && <PathEditor shape={figure} start={start} end={end} change={set} />}
          </Section>
        ) : (
          layer && <PenControls clip={layer} />
        )}
        <Section id="shape-size" title="Posición y tamaño" initially>
          {percent('shape-width', 'Ancho', 2, 200, figure.width * 100, (v) => set({ width: v / 100 }))}
          {percent('shape-height', 'Alto', 1, 120, figure.height * 100, (v) => set({ height: v / 100 }))}
          {percent('shape-x', 'Horizontal', 0, 100, text!.x * 100, (v) => commands.setTitle(ids, { x: v / 100 }))}
          {percent('shape-y', 'Vertical', 0, 100, text!.y * 100, (v) => commands.setTitle(ids, { y: v / 100 }))}
          {slider('shape-turn', 'Giro', `${Math.round(figure.turn ?? 0)}°`, -180, 180, 1, Math.round(figure.turn ?? 0), (v) => set({ turn: v }))}
          {slider('shape-skew', 'Inclinación', `${Math.round(text!.skew ?? 0)}°`, -45, 45, 1, Math.round(text!.skew ?? 0), (v) => commands.setTitle(ids, { skew: v || undefined }))}
          <p className="note">También puedes arrastrarla sobre el video; con Alt y la rueda cambia de tamaño.</p>
        </Section>
      </>
    )
  }

  const transformed = Boolean(look.fill || look.zoom || look.x || look.y || look.rotate)
  const cropped = crop.some((c) => c > 0)

  const speedButtons = (
    <>
      <h3 className="panel-title">Velocidad{first.curve ? ' · curva' : speedOf(first) === 1 ? '' : ` · ${speedOf(first)}×`}</h3>
      <div className="segmented speeds" role="group" aria-label="Velocidad">
        {SPEEDS.map((speed) => (
          <button key={speed} aria-pressed={!first.curve && speedOf(first) === speed} onClick={() => commands.setSpeed(ids, speed)}>
            {speed}×
          </button>
        ))}
      </div>
    </>
  )

  const volumeRow = slider('volume', 'Volumen', muted ? 'Silencio' : `${volume} %`, 0, Math.max(200, volume), 5, muted ? 0 : volume, (v) => commands.setVolume(ids, v / 100))
  const muteButton = (
    <button className="toggle" onClick={commands.toggleMute} aria-pressed={muted}>
      {muted ? <VolumeX size={14} /> : <Volume2 size={14} />} {muted ? 'Activar sonido' : 'Silenciar'}
    </button>
  )

  const information = (
    <Section id="info" title="Información">
      {single && (
        <label className="field">
          <span>Nombre de la capa</span>
          <input type="text" maxLength={60} value={first.name ?? ''} placeholder="El de siempre" onFocus={start} onChange={(e) => commands.setName(first.id, e.target.value)} onBlur={end} />
        </label>
      )}
      {single && <LinkControls id={first.id} />}
      <dl>
        <dt>Duración</dt>
        <dd>{timecode(chosen.reduce((sum, c) => sum + length(c), 0))}</dd>
        {single && connected && (
          <>
            <dt>Empieza en</dt>
            <dd>{timecode(connected.at)}</dd>
          </>
        )}
        {single && !photo && !text && !adjustment && (
          <>
            <dt>Entrada</dt>
            <dd>{timecode(first.from)}</dd>
            <dt>Salida</dt>
            <dd>{timecode(first.to)}</dd>
          </>
        )}
        {single && info && !info.audioOnly && info.width > 0 && (
          <>
            <dt>Tamaño</dt>
            <dd>
              {info.width}×{info.height}
            </dd>
          </>
        )}
        {single && info && !info.image && info.fps > 0 && (
          <>
            <dt>Cuadros</dt>
            <dd>{Math.round(info.fps * 100) / 100} fps</dd>
          </>
        )}
        {single && info?.codec && !photo && (
          <>
            <dt>Códec</dt>
            <dd>{info.codec}</dd>
          </>
        )}
      </dl>
      {single && info?.path && <p className="path">{info.path}</p>}
    </Section>
  )

  /** Lo que se mueve, igual para todo. */
  const motionPanel = slots.clipMotion && <MotionPanel key={first.id} clip={first as Clip} ids={ids} start={connected ? connected.at : (place(main).find((p) => p.clip.id === first.id)?.start ?? 0)} />
  // Una capa de efectos no se coloca ni se rota, pero sí abre, cierra o mueve toda la imagen de debajo.
  const movement =
    single &&
    (adjustment ? (
      motionPanel
    ) : (
      <>
        <Keyframes key={`keys-${first.id}`} clip={first as Clip} />
        <Properties key={`props-${first.id}`} clip={first as Clip} />
        {slots.animators && <TextAnimators key={`letters-${first.id}`} clip={first as Clip} block={slots.asBlock} />}
        {connected && <FollowSection key={`follow-${first.id}`} clip={first as Clip} />}
        {motionPanel}
      </>
    ))

  return (
    <aside className="inspector" aria-label="Inspector">
      <div className="inspector-top">
        <div className="inspector-name">
          <h2>{kind}</h2>
          <output>{timecode(chosen.reduce((sum, c) => sum + length(c), 0))}</output>
          <MoreMenu
            items={[
              ...(chosen.every((c) => c.title || c.inner) ? [{ label: 'Guardar como elemento', run: () => saveElement() }] : []),
              ...(text && !shape && !graphic ? [{ label: 'Guardar como mi estilo', run: () => notify(`Guardado como «${saveStyle(text, (first as Clip).blend)}» en el panel Texto.`) }] : []),
              ...(visual && !text && !adjustment ? [{ label: 'Guardar preajuste', run: () => notify(`Guardado como «${savePreset(first as Clip)}».`) }] : []),
              { label: 'Duplicar', run: commands.duplicate },
              { label: 'Eliminar', run: commands.deleteSelection },
            ]}
          />
        </div>
        {single && (info?.name ?? text?.text) && <p className="name">{info?.name ?? text?.text}</p>}
        {plainText && (
          <div className="editor-switch" role="group" aria-label="Cómo editar el texto">
            <button aria-pressed={studio} onClick={() => setEditorMode('studio')} title="Controles visuales, sin fotogramas clave">
              Editor
            </button>
            <button aria-pressed={!studio} onClick={() => setEditorMode('advanced')} title="Fotogramas clave, propiedades y todos los ajustes">
              Avanzado
            </button>
          </div>
        )}
        {!studio && (
        <div className="inspector-tabs" role="tablist" aria-label="Ajustes">
          {tabs.map((id) => {
            const Icon = TABS[id][1]
            return (
              <button key={id} role="tab" aria-selected={tab === id} onClick={() => setWanted(id)} aria-label={TABS[id][0]}>
                <Icon size={16} aria-hidden />
                <span>{TABS[id][0]}</span>
              </button>
            )
          })}
        </div>
        )}
      </div>

      {studio && (
        <div className="inspector-body studio-host">
          <TextStudio key={first.id} clip={first as Clip} />
        </div>
      )}
      {!studio && (
      <div className="inspector-body" data-tab={tab}>
        {opening && <Montage ids={ids} />}
        {plainText && (tab === 'text' || tab === 'motion') && <Touches clip={first as Clip} />}

        {text && tab === 'style' && Boolean(first.effects?.length) && (
          <Section id="fx" title="Efectos puestos" initially used>
            {first.effects?.map((effect) => effectControls(effect))}
            {saveMine()}
          </Section>
        )}

        {graphic && (
          <div role="tabpanel" key={tab}>
            {tab === 'text' && (
              <>
                <GraphicControls part="content" title={text!} ids={ids} slider={slider} />
                {single && <PieceLogo id={first.id} />}
              </>
            )}
            {tab === 'style' && (
              <>
                <LayerEffects title={text!} ids={ids} slider={slider} />
                <GraphicControls part="style" title={text!} ids={ids} slider={slider} />
              </>
            )}
            {tab === 'motion' && (
              <>
                <GraphicControls part="motion" title={text!} ids={ids} slider={slider} />
                {single && <ElementSound id={first.id} />}
                {single && slots.textMotion && <TextTiming key={`timing-${first.id}`} clip={first as Clip} block={slots.asBlock} />}
                {movement}
              </>
            )}
            {tab === 'more' && (
              <>
                <PerspectiveControls title={text!} ids={ids} slider={slider} />
                <GraphicControls part="more" title={text!} ids={ids} slider={slider} />
                {maskSection}
                {blendSection}
                {information}
              </>
            )}
          </div>
        )}

        {shape && (
          <div role="tabpanel" key={tab}>
            {tab === 'text' && shape.photo && <ShapePhoto key={first.id} id={first.id} title={text!} slider={slider} />}
            {tab === 'style' && (
              <>
                <MaterialControls title={text!} ids={ids} slider={slider} />
                <BackdropControl title={text!} ids={ids} slider={slider} />
                <LayerEffects title={text!} ids={ids} slider={slider} />
                {shapeControls()}
              </>
            )}
            {tab === 'motion' && (
              <>
                {single && slots.textMotion && <TextTiming key={`timing-${first.id}`} clip={first as Clip} block={slots.asBlock} />}
                {movement}
              </>
            )}
            {tab === 'more' && (
              <>
                <PerspectiveControls title={text!} ids={ids} slider={slider} />
                {maskSection}
                {blendSection}
                {information}
              </>
            )}
          </div>
        )}

        {text && !shape && !graphic && (
          <div role="tabpanel" key={tab}>
            {tab === 'text' && (
              <div className="section-body">
                <label className="field">
                  <span>Texto</span>
                  <textarea
                    id="title-text"
                    rows={3}
                    value={text.text}
                    aria-label="Texto en pantalla"
                    onFocus={start}
                    onChange={(e) => commands.setTitle(new Set([first.id]), { text: e.target.value })}
                    onBlur={end}
                  />
                </label>
                <label className="row switch">
                  <span>Estilo listo</span>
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
              </div>
            )}
            {tab === 'style' && (
              <>
                <MaterialControls title={text} ids={ids} slider={slider} />
                <BackdropControl title={text} ids={ids} slider={slider} />
                <LayerEffects title={text} ids={ids} slider={slider} />
                <Section id="text" title="Letra" initially>
                  <FontPicker value={text.font} onPick={(font) => replaceTitle({ font })} text={text.text} />
                  {slider('title-size', 'Tamaño', `${Math.round(text.size * 1000) / 10} %`, 2, 25, 0.5, Math.round(text.size * 200) / 2, (v) =>
                    commands.setTitle(ids, { size: v / 100 }),
                  )}
                  <label className="row switch">
                    <span>Color</span>
                    <input type="color" value={text.color} onChange={(e) => replaceTitle({ color: e.target.value })} />
                  </label>
                  {toggle('Negrita', text.bold, () => replaceTitle({ bold: !text.bold }))}
                  {toggle('Cursiva', Boolean(text.italic), () => replaceTitle({ italic: !text.italic }))}
                  {toggle('Mayúsculas', Boolean(text.uppercase), () => replaceTitle({ uppercase: !text.uppercase }))}
                </Section>
                <Section id="text-place" title="Posición y espaciado" initially>
                  <div className="segmented" role="group" aria-label="Alineación">
                    {(['left', 'center', 'right'] as const).map((align) => (
                      <button key={align} aria-pressed={text.align === align} onClick={() => replaceTitle({ align })}>
                        {{ left: 'Izquierda', center: 'Centro', right: 'Derecha' }[align]}
                      </button>
                    ))}
                  </div>
                  {slider('title-x', 'Horizontal', `${Math.round(text.x * 100)} %`, 0, 100, 1, Math.round(text.x * 100), (v) => commands.setTitle(ids, { x: v / 100 }))}
                  {slider('title-y', 'Altura', `${Math.round(text.y * 100)} %`, 0, 100, 1, Math.round(text.y * 100), (v) => commands.setTitle(ids, { y: v / 100 }))}
                  {slider('title-spacing', 'Entrecaracteres', `${Math.round((text.spacing ?? 0) * 100)}`, -10, 100, 1, Math.round((text.spacing ?? 0) * 100), (v) =>
                    commands.setTitle(ids, { spacing: v / 100 }),
                  )}
                  {slider('title-leading', 'Entrelineado', (text.leading ?? 1.25).toFixed(2), 70, 300, 5, Math.round((text.leading ?? 1.25) * 100), (v) =>
                    commands.setTitle(ids, { leading: v / 100 }),
                  )}
                  {slider('title-skew', 'Inclinación', `${Math.round(text.skew ?? 0)}°`, -45, 45, 1, Math.round(text.skew ?? 0), (v) => commands.setTitle(ids, { skew: v || undefined }))}
                </Section>
                <Section id="text-look" title="Contorno, sombra y caja">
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
              </>
            )}
            {tab === 'motion' && (
              <>
                {single && slots.textMotion && <TextTiming key={`timing-${first.id}`} clip={first as Clip} block={slots.asBlock} />}
                <h3 className="panel-title">El texto entero</h3>
                {movement}
              </>
            )}
            {tab === 'more' && (
              <>
                <PerspectiveControls title={text!} ids={ids} slider={slider} />
                {maskSection}
                {blendSection}
                {information}
              </>
            )}
          </div>
        )}

        {!text && visual && (
          <div role="tabpanel" hidden={tab !== 'video'}>
            {single || adjustment ? null : <MontageSection ids={ids} />}
            {camera && (
              <>
                <Section id="camera" title="Cámara" initially>
                  <CameraControls key={`camera-${first.id}`} clip={first as Clip} />
                </Section>
                <Properties key={`camera-props-${first.id}`} clip={first as Clip} />
              </>
            )}
            {!camera && (adjustment || Boolean(first.effects?.length)) && (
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
                {saveMine()}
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

            {!adjustment && (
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
                {(timed || hasAudio) && (
                  <div className="section-body basic">
                    {timed && speedButtons}
                    {hasAudio && (
                      <>
                        <h3 className="panel-title">Sonido</h3>
                        {volumeRow}
                        {muteButton}
                      </>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {visual && !text && (
          <div role="tabpanel" hidden={tab !== 'color'}>
            {tab === 'color' && <LayerEffects clip={first as Clip} ids={ids} slider={slider} />}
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

        {hasAudio && tab === 'audio' && (
          <div role="tabpanel">
            {!visual && timed && <div className="section-body">{speedButtons}</div>}
            <Section id="audio" title="Volumen" initially>
              {volumeRow}
              {muteButton}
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

        {!text && (
          <div role="tabpanel" hidden={tab !== 'motion'}>
            {visual && tab === 'motion' && movement}
          </div>
        )}

        {!text && (
          <div role="tabpanel" hidden={tab !== 'more'}>
            {!adjustment && visual && (
              <>
                {chosen.length === 1 && !first.inner && (
                  <Section id="cutout" title="Quitar fondo (personas)" initially>
                    <CutoutSection key={`${first.id}-${(first as Clip).mediaId}`} clip={first as Clip} />
                  </Section>
                )}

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
            {timed && (
              <Section id="curve" title="Curva de velocidad y cuadros">
                <CurveEditor curve={first.curve} onChange={(curve) => commands.setCurve(ids, curve)} />
                {visual && (
                  <>
                    <button className="toggle" onClick={() => void commands.freeze()}>
                      Congelar el cuadro del cursor
                    </button>
                    <button className="toggle" onClick={() => void commands.reverse()}>
                      Invertir (al revés)
                    </button>
                  </>
                )}
              </Section>
            )}
            {visual && blendSection}
            {visual && !adjustment && (
              <div className="inspector-foot">
                <div className="presets-row">
                  {presets.length > 0 && (
                    <select value="" aria-label="Aplicar un preajuste" onChange={(e) => commands.applyPreset(ids, presets.find((p) => p.name === e.target.value)!.values)}>
                      <option value="" disabled>
                        Aplicar preajuste…
                      </option>
                      {presets.map((p) => (
                        <option key={p.name}>{p.name}</option>
                      ))}
                    </select>
                  )}
                  <button className="secondary" onClick={() => notify(`Guardado como «${savePreset(first as Clip)}».`)}>
                    Guardar preajuste
                  </button>
                  {presets.length > 0 && (
                    <button className="icon" onClick={() => removePreset(presets.at(-1)!.name)} title={`Borrar «${presets.at(-1)!.name}»`} aria-label="Borrar el último preajuste">
                      <X size={12} />
                    </button>
                  )}
                </div>
              </div>
            )}
            {information}
          </div>
        )}
      </div>
      )}
    </aside>
  )
}
