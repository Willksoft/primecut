import { PathEditor } from './PathEditor'
import { PAINTS } from '../media/shapepaint'
import { saveEffect } from '../myEffects'
import { everyClip } from '../model/compound'
import { FollowSection } from './MotionTools'
import { MaskSection } from './MaskSection'
import { PuppetSection } from './PuppetSection'
import { Keyframes } from './Keyframes'
import { MotionBlurControl } from './MotionBlurControl'
import { Properties } from './Properties'
import { TextAnimators } from './TextAnimators'
import { slotsOf } from '../model/animslots'
import { Activity, ArrowDown, ArrowUp, Blend, Crosshair, Diamond, Droplet, Eye, EyeOff, Info, Motion, Pencil, RotateCcw, SlidersHorizontal, Square, Type, Volume2, VolumeX, X } from '../icons'
import { useRef } from 'react'
import { commands } from '../commands'
import { DUCK_LEVEL } from '../model/audio'
import { BLENDS } from '../model/blend'
import { changedValues, controlledById, showValue, valuesOf, type Controlled } from '../model/aefx'
import { centreOf, isAnimated, movesAlone, tintOf, tunableOf, zoneOf } from '../model/animfx'
import { ADJUSTMENT, ALL_EFFECTS, hasAmount, nameOf, type Applied, type Zone, type ZoneKind } from '../model/fx'
import { MOVES, paramsOf, shapeName, SHAPE_ENTRIES, withParam, type Shape } from '../model/shapes'
import { length, place, speedOf, type Clip, type Look, type Part } from '../model/timeline'
import { type Title } from '../model/title'
import { usePresets } from '../myPresets'
import { beginChange, commit, notify, useStore } from '../store'
import { useEditor } from '../textStudio'
import { graphicKind } from '../model/graphics'
import { hasContent } from './GraphicControls'
import { LinkControls } from './LinkControls'
import { PenControls } from './Pen'
import { MotionPanel } from './MotionPanel'
import { timecode } from './format'
import { Slider } from './Slider'
import { SPEEDS, Section, type Tab } from './InspectorParts'
import { layerBlur } from '../model/blur'

/** Todo lo que el inspector calcula de lo elegido: lo que hay, sus ajustes y las funciones que usan sus pestañas. */
export function useInspector() {
  const main = useStore((s) => s.clips)
  const items = useStore((s) => s.items)
  const selection = useStore((s) => s.selection)
  const media = useStore((s) => s.media)
  const scope = useStore((s) => s.scope)
  const presets = usePresets((s) => s.list)
  const finish = useRef<(() => void) | null>(null)
  const penEdit = useStore((s) => s.penEdit)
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

  const toggle = (label: string, checked: boolean, onChange: () => void, disabled = false) => (
    <label className="row switch" title={disabled ? 'Esta letra no trae esa variante' : undefined}>
      <span>{label}</span>
      <input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={onChange} />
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

  /** Qué es lo elegido; arriba va su nombre y esto al lado. */
  const kind =
    chosen.length > 1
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
                : 'Pista'
              : info?.audioOnly
                ? 'Música o efecto'
                : 'Audio conectado'
  // De un texto no se repite aquí lo escrito (ya se ve en el visor y en su campo): solo el nombre que se le haya puesto.
  const name = (single ? (first.name ?? info?.name) : undefined) || kind

  /** La máscara de un texto, una forma o una pieza (las de video y foto van con su croma). */
  const maskSection = single && (
    <>
      <Section id="mask" ask={adjustment ? 'video more' : 'more'} title="Máscara" icon={Square} initially={adjustment && Boolean(first.mask)} used={Boolean(first.mask)}>
        <MaskSection key={first.id} clip={first as Clip} />
      </Section>
      {!first.inner && !adjustment && (
        <Section id="puppet" ask="more" title="Marioneta" icon={Crosshair} used={Boolean(first.puppet)} keywords="puntos doblar deformar animar">
          <PuppetSection key={first.id} clip={first as Clip} />
        </Section>
      )}
    </>
  )

  /** Fusión y opacidad: valen para cualquier capa. */
  const blendSection = (
    <Section id="blend" ask="more" title="Mezcla y opacidad" icon={Blend} used={Boolean(first.blend) || (first.opacity ?? 1) !== 1}>
      {slider('opacity', 'Opacidad', `${Math.round((first.opacity ?? 1) * 100)} %`, 0, 100, 1, Math.round((first.opacity ?? 1) * 100), (v) =>
        commands.setOpacity(ids, v / 100),
      )}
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
            <option value="tiles">Baldosas</option>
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

  /** Los ajustes con nombre de un efecto que los trae propios (ver model/aefx.ts): un control por cada uno, como en After Effects. */
  const ownControls = (effect: Applied, definition: Controlled) => {
    const shown = valuesOf(definition, effect.values)
    return definition.controls.map((control) => {
      const id = `effect-${effect.id}-${control.id}`
      const value = shown[control.id]
      if (control.options)
        return (
          <label className="row switch" key={id}>
            <span>{control.label}</span>
            <select value={Math.round(value)} onChange={(e) => commands.setEffectValue(ids, effect.id, control.id, Number(e.target.value))}>
              {control.options.map((option, at) => (
                <option key={option} value={at}>
                  {option}
                </option>
              ))}
            </select>
          </label>
        )
      if (control.kind === 'switch')
        return (
          <label className="row switch" key={id}>
            <span>{control.label}</span>
            <input type="checkbox" role="switch" checked={value > 0} onChange={(e) => commands.setEffectValue(ids, effect.id, control.id, e.target.checked ? 1 : 0)} />
          </label>
        )
      return slider(id, control.label, showValue(control, value), control.min, control.max, control.step, value, (v) => commands.setEffectValue(ids, effect.id, control.id, v))
    })
  }

  /** Todo lo que se puede cambiar de un efecto puesto. */
  const effectControls = (effect: Applied) => {
    const name = nameOf(ALL_EFFECTS, effect.id)
    const animated = isAnimated(effect.id)
    const definition = controlledById.get(effect.id)
    const tint = animated ? tintOf(effect.id) : null
    const changed = Boolean(effect.speed || effect.tune || effect.tint || effect.zone || (definition && changedValues(definition, effect.values)))
    return (
      <div className="effect" key={effect.id}>
        <div className={effect.off ? 'effect-head effect-off' : 'effect-head'}>
          <button
            className="icon"
            onClick={() => commands.toggleEffectOff(ids, effect.id)}
            aria-label={`${effect.off ? 'Encender' : 'Apagar'} ${name.toLowerCase()}`}
            aria-pressed={!effect.off}
            title={effect.off ? 'Encender' : 'Apagar sin quitarlo'}
          >
            {effect.off ? <EyeOff size={12} /> : <Eye size={12} />}
          </button>
          <h4>{name}</h4>
          {(first.effects?.length ?? 0) > 1 && (
            <>
              <button className="icon" disabled={first.effects?.[0]?.id === effect.id} onClick={() => commands.moveEffect(ids, effect.id, -1)} aria-label={`Subir ${name.toLowerCase()}`} title="Subir: se aplica antes">
                <ArrowUp size={12} />
              </button>
              <button className="icon" disabled={first.effects?.at(-1)?.id === effect.id} onClick={() => commands.moveEffect(ids, effect.id, 1)} aria-label={`Bajar ${name.toLowerCase()}`} title="Bajar: se aplica después">
                <ArrowDown size={12} />
              </button>
            </>
          )}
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
          slider(`effect-${effect.id}`, definition ? 'Mezcla con el original' : 'Intensidad', `${Math.round(effect.amount * 100)} %`, definition ? 0 : 5, 100, 5, Math.round(effect.amount * 100), (v) =>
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
        {definition && ownControls(effect, definition)}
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
        <Section id="shape-look" ask="style" title="Color y borde" icon={Droplet} initially keywords="figura relleno degradado sombra esquinas grosor foto">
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
          <Section id="shape-points" ask="style" title="Puntos y pluma" icon={Pencil} initially>
            {layer && <PenControls clip={layer} />}
            {/* El dibujo rápido no sabe de tiradores ni de claves: con ellos manda la pluma sobre el visor. */}
            {!figure.handles && !text!.pathKeys && penEdit !== layer?.id && <PathEditor shape={figure} start={start} end={end} change={set} />}
          </Section>
        ) : (
          layer && (
            <Section id="shape-pen" ask="style" title="Pluma y trazado" icon={Pencil}>
              <PenControls clip={layer} />
            </Section>
          )
        )}
        <Section id="shape-size" ask="style" title="Posición y tamaño" icon={Crosshair} initially keywords="ancho alto horizontal vertical giro inclinación">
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
    <Section id="info" ask="info more" title="Información" icon={Info} keywords="duración tamaño códec archivo enlace">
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

  /** Lo que se mueve, igual para todo: una tarjeta por cosa. */
  const motionPanel = slots.clipMotion && <MotionPanel key={first.id} clip={first as Clip} ids={ids} start={connected ? connected.at : (place(main).find((p) => p.clip.id === first.id)?.start ?? 0)} />
  // Una capa de efectos no se coloca ni se rota, pero sí abre, cierra o mueve toda la imagen de debajo.
  const movement = single && (
    <>
      {motionPanel && (
        <Section id="motion-presets" ask="motion" title="Animar" icon={Motion} initially used={Boolean(first.motion)} keywords="animación entrada salida mientras dura intensidad">
          {motionPanel}
        </Section>
      )}
      <Section id="motion-blur" ask="motion" title="Desenfoque de movimiento" icon={Activity} used={Boolean(layerBlur(first as Clip))} keywords="estela obturador">
        <MotionBlurControl key={`blur-${first.id}`} clip={first as Clip} ids={ids} />
      </Section>
      {!adjustment && (
        <>
          <Section id="motion-keys" ask="motion" title="Fotogramas clave" icon={Diamond} used={Boolean(first.keys?.length)} keywords="recorrido curva posición escala rotación">
            <Keyframes key={`keys-${first.id}`} clip={first as Clip} />
          </Section>
          <Section id="motion-props" ask="motion" title="Propiedades, cada una con su curva" icon={SlidersHorizontal}>
            <Properties key={`props-${first.id}`} clip={first as Clip} />
          </Section>
          {slots.animators && (
            <Section id="motion-letters" ask="motion" title={slots.asBlock ? 'Animadores del bloque' : 'Animadores de letras'} icon={Type}>
              <TextAnimators key={`letters-${first.id}`} clip={first as Clip} block={slots.asBlock} />
            </Section>
          )}
          {connected && (
            <Section id="motion-follow" ask="motion" title="Seguimiento de movimiento" icon={Crosshair} used={Boolean(first.follow)} keywords="seguir un objeto">
              <FollowSection key={`follow-${first.id}`} clip={first as Clip} />
            </Section>
          )}
        </>
      )}
    </>
  )

  return { main, items, selection, media, scope, presets, finish, penEdit, editorMode, setEditorMode, chosen, first, ids, muted, volume, connected, entry, hasAudio, info, photo, visual, timed, text, adjustment, slots, look, crop, shortest, longestFade, music, ducking, level, on, shape, graphic, single, camera, plainText, studio, tabs, end, start, slider, toggle, fade, framing, replaceTitle, toggleDuck, kind, name, setWanted, maskSection, blendSection, zoneControls, effectControls, saveMine, shapeControls, transformed, cropped, speedButtons, volumeRow, muteButton, information, movement }
}

type Ctx = NonNullable<ReturnType<typeof useInspector>>
export type InspectorCtx = Ctx
