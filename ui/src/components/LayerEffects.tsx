/**
 * Las propiedades que se le añaden a una capa y cómo cambian con el tiempo: cada número y cada
 * color tiene su rombo (una clave en el cursor) y cada propiedad, animaciones de un clic.
 * Los textos, formas y piezas admiten todas; los videos y las fotos, las de luz, color y desenfoque.
 */
import { Diamond, Plus, X } from 'lucide-react'
import { useSyncExternalStore, type ReactNode } from 'react'
import { commands } from '../commands'
import {
  ANIMATABLE, colorKeyIndex, FX_PRESETS, fxAt, keyIndex, ownerOf, presetTrack, readFx, removeColorKey, removeFxKey, setColorKey, setFxKey, titleAt, writeFx,
  type ColorKeys, type ColorParam, type FxKeys, type FxParam, type FxPreset, type FxTrack,
} from '../model/fxanim'
import { KEY_EASES, type KeyEase } from '../model/keyframes'
import { FX_START, LAYER_FX, type FxId, type LayerFx } from '../model/layerfx'
import { length, place, speedOf, type Clip } from '../model/timeline'
import type { Title } from '../model/title'
import { beginChange, player, useStore } from '../store'

type SliderRow = (id: string, label: string, shown: string, min: number, max: number, step: number, value: number, apply: (value: number) => void) => ReactNode

/** Cómo se lee cada número en su deslizador: cuánto se multiplica, hasta dónde va y qué detrás. */
const SCALE: Record<FxParam, [factor: number, min: number, max: number, unit: string]> = {
  'glow.size': [1000, 0, 120, ''],
  'shadow.size': [1000, 0, 100, ''],
  'shadow.x': [1000, -80, 80, ''],
  'shadow.y': [1000, -80, 80, ''],
  blur: [1000, 0, 60, ''],
  brightness: [100, -100, 100, ' %'],
  contrast: [100, -100, 100, ' %'],
  saturation: [100, -100, 100, ' %'],
  hue: [1, -180, 180, '°'],
}

/** Las que se pueden poner a un video o una foto. */
const FOR_MEDIA: FxId[] = ['blur', 'brightness', 'contrast', 'saturation', 'hue']

const seconds = (v: number) => `${Math.round(v * 100) / 100} s`.replace('.', ',')

export function LayerEffects({ title, clip, ids, slider }: { title?: Title; clip?: Clip; ids: Set<number>; slider: SliderRow }) {
  const items = useStore((s) => s.items)
  const clips = useStore((s) => s.clips)
  const time = useSyncExternalStore(
    (changed) => player.subscribe(changed),
    () => player.time,
  )

  // La capa elegida y dónde empieza: solo con una se puede animar.
  const one = ids.size === 1 ? [...ids][0] : null
  const item = items.find((i) => i.id === one)
  const placed = item ? undefined : place(clips).find((p) => p.clip.id === one)
  const layer = item ?? placed?.clip
  const start = item?.at ?? placed?.start ?? 0

  // El resplandor que ya trae un texto o una forma es el mismo que se ve aquí.
  const legacy = title?.glow && !title.fx?.glow ? { glow: { ...FX_START.glow, color: title.glow, strength: 1 } } : {}
  const fx: LayerFx = title ? { ...title.fx, ...legacy } : (clip?.fx ?? {})
  const keys: FxKeys = (title ? title.fxKeys : clip?.fxKeys) ?? {}
  const colors: ColorKeys = title?.colorKeys ?? {}
  const offered = LAYER_FX.filter(([id]) => title || FOR_MEDIA.includes(id))
  const added = offered.filter(([id]) => fx[id] !== undefined)

  // El cursor dentro de la capa, en el tiempo de las claves.
  const long = layer ? length(layer) : 0
  const rate = layer ? speedOf(layer) : 1
  const inside = layer && time >= start - 0.001 && time <= start + long + 0.001
  const here = layer ? Math.round((layer.from + Math.max(0, Math.min(long, time - start)) * rate) * 1000) / 1000 : 0
  const now = fxAt(fx, keys, here) ?? fx
  const shown = title ? titleAt({ ...title, fx }, here) : undefined

  /** Escribe las propiedades y sus claves; `live` es un paso de un arrastre, que ya se agrupa solo. */
  const write = (next: LayerFx, tracks: FxKeys = keys, tints: ColorKeys = colors, live = false) => {
    const done = live ? undefined : beginChange()
    const clean = Object.fromEntries(Object.entries(next).filter(([, v]) => v !== undefined)) as LayerFx
    // Sin la propiedad, sus claves sobran.
    const owned = (param: string) => !/^(glow|shadow)\./.test(param) || clean[ownerOf(param as FxParam)] !== undefined
    const kept = Object.fromEntries(Object.entries(tracks).filter(([param, track]) => track && clean[ownerOf(param as FxParam)] !== undefined)) as FxKeys
    const painted = Object.fromEntries(Object.entries(tints).filter(([param, track]) => track && owned(param))) as ColorKeys
    const some = <T extends object>(o: T) => (Object.keys(o).length ? o : undefined)
    if (title) commands.setTitle(ids, { fx: some(clean), fxKeys: some(kept), colorKeys: some(painted), glow: undefined })
    else commands.setClipFx(ids, some(clean), some(kept))
    done?.()
  }
  const change = <K extends FxId>(id: K, value: LayerFx[K]) => write({ ...fx, [id]: value }, keys, colors, true)

  /** Un número animado se escribe en la clave del cursor; uno quieto, tal cual. */
  const set = (param: FxParam, value: number) => {
    const track = keys[param]
    if (track) write(fx, { ...keys, [param]: setFxKey(track, here, value) }, colors, true)
    else write(writeFx(fx, param, value), keys, colors, true)
  }

  const toggleKey = (param: FxParam) => {
    const track = keys[param]
    const next = track && keyIndex(track, here) >= 0 ? removeFxKey(track, here) : setFxKey(track, here, readFx(now, param)!)
    write(next ? fx : writeFx(fx, param, readFx(now, param)!), { ...keys, [param]: next })
  }

  const diamond = (label: string, animated: boolean, marked: boolean, onClick: () => void) =>
    layer && (
      <button
        className="icon key-toggle"
        data-animated={animated || undefined}
        aria-pressed={marked}
        disabled={!inside}
        onClick={onClick}
        aria-label={`${marked ? 'Quitar' : 'Poner'} clave: ${label}`}
        title={!inside ? 'El cursor está fuera de la capa' : marked ? 'Quitar la clave del cursor' : 'Poner una clave en el cursor'}
      >
        <Diamond size={12} fill={marked ? 'currentColor' : 'none'} />
      </button>
    )

  /** Deslizador de un número animable, con su rombo. */
  const keyed = (param: FxParam, label: string) => {
    const [factor, min, max, unit] = SCALE[param]
    const value = Math.round(readFx(now, param)! * factor)
    const track = keys[param]
    const marked = keyIndex(track, here) >= 0
    return (
      <div className="keyed-row" key={param}>
        {slider(`fx-${param}`, label, `${value}${unit}`, min, max, 1, value, (v) => set(param, v / factor))}
        {diamond(label, Boolean(track), marked, () => toggleKey(param))}
      </div>
    )
  }

  /** Lo que vale ese color quieto: el de la capa, el segundo, el de acento, la luz o la sombra. */
  const colorNow = (param: ColorParam, from: Title): string =>
    param === 'color' ? from.color
      : param === 'color2' ? (from.shape?.color2 ?? '#ffffff')
        : param === 'accent' ? (from.graphic?.colors?.[0] ?? '#ffffff')
          : param === 'glow.color' ? (from.fx?.glow?.color ?? '#ffffff')
            : (from.fx?.shadow?.color ?? '#000000')

  /** Un color con su rombo: animado, lo que se elige queda en la clave del cursor. */
  const tint = (param: ColorParam, label: string) => {
    const track = colors[param]
    const value = colorNow(param, shown!)
    const marked = colorKeyIndex(track, here) >= 0
    const pick = (color: string) => {
      if (track) return write(fx, keys, { ...colors, [param]: setColorKey(track, here, color) }, true)
      if (param === 'glow.color') return change('glow', { ...fx.glow!, color })
      if (param === 'shadow.color') return change('shadow', { ...fx.shadow!, color })
      if (param === 'color') return commands.setTitle(ids, { color })
      if (param === 'color2') return commands.setTitle(ids, { shape: { ...title!.shape!, color2: color } })
      commands.setTitle(ids, { graphic: { ...title!.graphic!, colors: [color, ...title!.graphic!.colors!.slice(1)] } })
    }
    const toggle = () => {
      const next = track && marked ? removeColorKey(track, here) : setColorKey(track, here, value)
      write(fx, keys, { ...colors, [param]: next })
    }
    return (
      <div className="keyed-row" key={param}>
        <label className="row switch">
          <span>{label}</span>
          <input type="color" aria-label={label} value={value} onChange={(e) => pick(e.target.value)} />
        </label>
        {diamond(label, Boolean(track), marked, toggle)}
      </div>
    )
  }

  /** Saltar entre claves y elegir cómo se pasa de una a otra. */
  const timesRow = (times: number[], ease: KeyEase, setEase: (ease: KeyEase) => void) =>
    layer && (
      <>
        <div className="key-times" role="group" aria-label="Claves">
          {times.map((at) => (
            <button key={at} className="chip" aria-pressed={Math.abs(at - here) < 0.02} onClick={() => player.seek(start + (at - layer.from) / rate)} title="Ir a esta clave">
              {seconds((at - layer.from) / rate)}
            </button>
          ))}
        </div>
        <label className="row switch">
          <span>Entre claves</span>
          <select aria-label="Entre claves" value={ease} onChange={(e) => setEase(e.target.value as KeyEase)}>
            {KEY_EASES.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </>
    )

  /** Las animaciones de un clic y las claves que haya. */
  const animation = (id: FxId) => {
    if (!layer) return null
    const main = ANIMATABLE[id][0][0]
    const mine = ANIMATABLE[id].filter(([param]) => keys[param])
    const times = [...new Set(mine.flatMap(([param]) => keys[param]!.keys.map(([at]) => at)))].sort((a, b) => a - b)

    const preset = (chosen: string) => {
      const rest = Object.fromEntries(Object.entries(keys).filter(([param]) => ownerOf(param as FxParam) !== id)) as FxKeys
      if (!chosen) return write(fx, rest)
      // Con el número a cero no se notaría nada: se anima hacia el de partida.
      const own = readFx(fx, main)
      const usual = readFx({ [id]: FX_START[id] } as LayerFx, main)!
      write(fx, { ...rest, [main]: presetTrack(chosen as FxPreset, own || usual, layer.from, long * rate) })
    }

    return (
      <>
        <label className="row switch">
          <span>Animación</span>
          <select aria-label={`Animación de ${LAYER_FX.find(([fxId]) => fxId === id)![1]}`} value={mine.length ? 'own' : ''} onChange={(e) => preset(e.target.value)}>
            <option value="">Quieta</option>
            {mine.length > 0 && (
              <option value="own" disabled>
                Con claves
              </option>
            )}
            {FX_PRESETS.map(([presetId, name]) => (
              <option key={presetId} value={presetId}>
                {name}
              </option>
            ))}
          </select>
        </label>
        {mine.length > 0 &&
          timesRow(times, keys[mine[0][0]]!.ease ?? 'smooth', (ease) =>
            write(fx, { ...keys, ...Object.fromEntries(mine.map(([param]) => [param, { ...(keys[param] as FxTrack), ease }])) }),
          )}
      </>
    )
  }

  const controls = (id: FxId): ReactNode => (
    <>
      {id === 'glow' && tint('glow.color', 'Color de la luz')}
      {id === 'shadow' && tint('shadow.color', 'Color de la sombra')}
      {ANIMATABLE[id].map(([param, name]) => keyed(param, name))}
      {id === 'glow' && slider('fx-glow-strength', 'Intensidad', `${fx.glow!.strength}×`, 1, 4, 1, fx.glow!.strength, (v) => change('glow', { ...fx.glow!, strength: v }))}
      {animation(id)}
      {/* El color de la luz o la sombra, si cambia, trae sus propias claves. */}
      {layer && (id === 'glow' || id === 'shadow') && colors[`${id}.color`] && (
        <>
          <span className="label">Claves del color</span>
          {timesRow(colors[`${id}.color`]!.keys.map(([at]) => at), colors[`${id}.color`]!.ease ?? 'smooth', (ease) =>
            write(fx, keys, { ...colors, [`${id}.color`]: { ...colors[`${id}.color`]!, ease } }),
          )}
        </>
      )}
    </>
  )

  /** Los colores propios de la capa que pueden cambiar con el tiempo. */
  const own: [ColorParam, string][] = !title
    ? []
    : title.graphic
      ? title.graphic.colors?.length ? [['accent', 'Color de acento']] : []
      : [['color', title.shape ? 'Color de la forma' : 'Color del texto'], ...(title.shape?.color2 ? [['color2', 'Segundo color'] as [ColorParam, string]] : [])]
  const changing = own.filter(([param]) => colors[param])
  const idle = layer ? own.filter(([param]) => !colors[param]) : []

  const add = (value: string) => {
    if (value.startsWith('color:')) {
      const param = value.slice(6) as ColorParam
      return write(fx, keys, { ...colors, [param]: setColorKey(undefined, here, colorNow(param, shown!)) })
    }
    write({ ...fx, [value]: FX_START[value as FxId] })
  }

  return (
    <div className="layer-fx">
      <label className="add-fx">
        <Plus size={14} aria-hidden />
        <select value="" aria-label="Añadir propiedad" onChange={(e) => add(e.target.value)}>
          <option value="" disabled>
            Añadir propiedad…
          </option>
          {offered
            .filter(([id]) => fx[id] === undefined)
            .map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          {idle.map(([param, name]) => (
            <option key={param} value={`color:${param}`}>
              Animar: {name.toLowerCase()}
            </option>
          ))}
        </select>
      </label>
      {(added.length > 0 || changing.length > 0) && <h3 className="panel-title">Propiedades añadidas</h3>}
      {changing.map(([param, name]) => (
        <div className="effect" key={param}>
          <div className="effect-head">
            <h4>{name}, animado</h4>
            <button className="icon" onClick={() => write(fx, keys, { ...colors, [param]: undefined })} aria-label={`Quitar la animación de ${name.toLowerCase()}`} title="Quitar">
              <X size={12} />
            </button>
          </div>
          {tint(param, 'Color en el cursor')}
          {colors[param]!.keys.length < 2 && <p className="note">Mueve el cursor y elige otro color para que cambie.</p>}
          {timesRow(colors[param]!.keys.map(([at]) => at), colors[param]!.ease ?? 'smooth', (ease) => write(fx, keys, { ...colors, [param]: { ...colors[param]!, ease } }))}
        </div>
      ))}
      {added.map(([id, name]) => (
        <div className="effect" key={id}>
          <div className="effect-head">
            <h4>{name}</h4>
            <button className="icon" onClick={() => write({ ...fx, [id]: undefined })} aria-label={`Quitar ${name.toLowerCase()}`} title="Quitar">
              <X size={12} />
            </button>
          </div>
          {controls(id)}
        </div>
      ))}
    </div>
  )
}
