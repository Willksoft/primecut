import { ChevronLeft, ChevronRight, Diamond, X } from '../icons'
import { useRef, useState, useSyncExternalStore } from 'react'
import { commands, keyMoment } from '../commands'
import { keyIndex } from '../model/fxanim'
import { propsFor, propValue, trackOf, type Prop } from '../model/props'
import { EXPRESSION_FUNCTIONS, EXPRESSION_LIMIT } from '../model/expressions'
import type { Clip } from '../model/timeline'
import { beginChange, player } from '../store'
import { KeyCurve } from './KeyCurve'
import { Slider } from './Slider'

/** El tramo cómodo del deslizador; el número admite todo lo que permite la propiedad. */
const SOFT: Partial<Record<Prop['id'], [number, number]>> = {
  x: [-1, 1], y: [-1, 1], z: [-2.5, 6], lens: [10, 200], goalX: [-1, 1], goalY: [-1, 1], goalZ: [-2.5, 6], focus: [0.3, 12], rotX: [-90, 90], rotY: [-90, 90], zoom: [0, 4], scaleX: [0, 3], scaleY: [0, 3], rotate: [-360, 360], skew: [-45, 45],
  'shape.width': [0, 2], 'shape.height': [0, 1.2], 'shape.turn': [-360, 360], 'shape.angle': [0, 360], 'shape.photoZoom': [1, 3],
  'shape.stroke': [0, 0.06], 'shape.trimOffset': [-1, 1], 'shape.repeatCount': [1, 24], 'shape.repeatX': [-0.5, 0.5],
  'shape.repeatY': [-0.5, 0.5], 'shape.repeatRotate': [-90, 90], 'shape.repeatScale': [0.5, 1.5], size: [0.01, 0.3],
  spacing: [-0.1, 0.6], leading: [0.8, 2.5], 'shape.twist': [-360, 360], 'shape.zigzag': [0, 0.08], 'shape.zigzagRidges': [2, 80],
  'shape.wiggle': [0, 0.06], 'shape.wiggleDetail': [3, 60], 'shape.roundAll': [0, 0.1], 'mask.x': [0, 1], 'mask.y': [0, 1],
  'mask.width': [0, 1.5], 'mask.height': [0, 1.5], 'mask.turn': [-180, 180],
}

/** El tramo del deslizador de esa propiedad. */
export const softRange = (prop: Prop): [number, number] => SOFT[prop.id] ?? [prop.min, prop.max]

const GROUPS: Prop['group'][] = ['Colocación', '3D', 'Cámara', 'Forma', 'Trazo', 'Deformar', 'Repetidor', 'Texto', 'Animadores', 'Máscara', 'Efectos']

/**
 * La expresión de la propiedad, como en After Effects: se escribe y se aplica al salir del campo o con Intro.
 * Con ella la propiedad se calcula en cada cuadro sobre lo que dan sus claves (`value`).
 */
function ExpressionField({ value, name, onSet }: { value: string; name: string; onSet: (expr: string) => void }) {
  const [text, setText] = useState(value)
  const [open, setOpen] = useState(Boolean(value))
  const apply = () => {
    if (text.trim() !== value) onSet(text)
  }
  if (!open)
    return (
      <button className="link" title="Una fórmula que se calcula en cada cuadro: wiggle(2, 0.05), loopOut(), value + time * 90…" onClick={() => setOpen(true)}>
        Añadir expresión
      </button>
    )
  return (
    <label className="row expression" title={EXPRESSION_FUNCTIONS.map(([fn, help]) => `${fn}: ${help}`).join('\n')}>
      <span>Expresión</span>
      <input
        type="text"
        spellCheck={false}
        aria-label={`Expresión de ${name}`}
        placeholder="wiggle(2, 0.05)"
        value={text}
        maxLength={EXPRESSION_LIMIT}
        onChange={(e) => setText(e.target.value)}
        onBlur={apply}
        onKeyDown={(e) => {
          if (e.key === 'Enter') apply()
          if (e.key === 'Escape') setText(value)
        }}
      />
    </label>
  )
}

/** Cualquier propiedad de la capa, cada una con sus claves y su curva. */
export function Properties({ clip }: { clip: Clip }) {
  const time = useSyncExternalStore(
    (changed) => player.subscribe(changed),
    () => player.time,
  )
  const [chosen, setChosen] = useState<Prop['id'] | ''>('')
  const finish = useRef<(() => void) | null>(null)
  const begin = () => (finish.current ??= beginChange())
  const end = () => {
    finish.current?.()
    finish.current = null
  }
  const available = propsFor(clip)
  const animated = available.filter((p) => trackOf(clip, p))
  const prop = available.find((p) => p.id === chosen) ?? animated[0]
  const at = keyMoment(clip.id, time)
  const track = prop && trackOf(clip, prop)
  const value = prop ? propValue(clip, prop, at ?? clip.from) : 0
  const shown = prop ? Math.round(value * prop.factor * 100) / 100 : 0
  const [low, high] = prop ? (SOFT[prop.id] ?? [prop.min, prop.max]) : [0, 1]
  const here = track && at !== null ? keyIndex(track, at) : -1
  // El tramo en el que está el cursor: desde su clave hasta la siguiente.
  const stretch = !track || at === null || track.keys.length < 2 ? -1 : Math.min(track.keys.length - 2, Math.max(0, track.keys.findLastIndex(([t]) => t <= at + 0.02)))

  const set = (next: number) => {
    if (!prop || !Number.isFinite(next)) return
    begin()
    commands.setProp(clip.id, prop, next / prop.factor)
  }

  return (
    <div className="section-body keyframes properties">
      <h3 className="panel-title">Propiedades, cada una con su curva</h3>
      <label className="row switch">
        <span>Propiedad</span>
        <select value={prop?.id ?? ''} onChange={(e) => setChosen(e.target.value as Prop['id'])}>
          {!prop && <option value="">Elegir…</option>}
          {GROUPS.map((group) => {
            const own = available.filter((p) => p.group === group)
            return own.length ? (
              <optgroup key={group} label={group}>
                {own.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                    {trackOf(clip, p) ? ' ◆' : ''}
                  </option>
                ))}
              </optgroup>
            ) : null
          })}
        </select>
      </label>
      {animated.length > 0 && (
        <div className="prop-chips" role="group" aria-label="Propiedades animadas">
          {animated.map((p) => (
            <button key={p.id} className="chip" aria-pressed={p.id === prop?.id} onClick={() => setChosen(p.id)}>
              {p.name}
            </button>
          ))}
        </div>
      )}
      {prop && (
        <>
          <div className="volume">
            <label htmlFor="prop-value">
              {prop.name}
              <input
                type="number"
                className="prop-number"
                aria-label={`${prop.name}, número`}
                value={shown}
                disabled={Boolean(track) && at === null}
                onChange={(e) => set(Number(e.target.value))}
                onBlur={end}
              />
              <span>{prop.unit.trim()}</span>
            </label>
            <Slider
              id="prop-value"
              min={low * prop.factor}
              max={high * prop.factor}
              step={Math.max(0.01, ((high - low) * prop.factor) / 400)}
              value={shown}
              disabled={Boolean(track) && at === null}
              onChange={(e) => set(Number(e.target.value))}
              onPointerUp={end}
              onKeyUp={end}
              onBlur={end}
            />
          </div>
          <div className="fx-actions">
            <button className="icon" onClick={() => commands.jumpPropKey(clip.id, prop, -1)} disabled={!track} aria-label="Clave anterior de la propiedad" title="Clave anterior">
              <ChevronLeft size={15} />
            </button>
            <button className="secondary" aria-pressed={here >= 0} disabled={at === null} onClick={() => commands.togglePropKey(clip.id, prop)}>
              <Diamond size={13} fill={here >= 0 ? 'currentColor' : 'none'} /> {here >= 0 ? 'Quitar esta clave' : track ? 'Clave aquí' : 'Animar'}
            </button>
            <button className="icon" onClick={() => commands.jumpPropKey(clip.id, prop, 1)} disabled={!track} aria-label="Clave siguiente de la propiedad" title="Clave siguiente">
              <ChevronRight size={15} />
            </button>
          </div>
          {stretch >= 0 && (
            <>
              <span className="label">
                Su curva entre la clave {stretch + 1} y la {stretch + 2}
              </span>
              <KeyCurve
                curve={track!.keys[stretch][2]}
                ease={track!.ease ?? 'smooth'}
                onStart={begin}
                onChange={(curve) => commands.setPropCurve(clip.id, prop, stretch, curve, true)}
                onEnd={end}
                onPick={(curve) => commands.setPropCurve(clip.id, prop, stretch, curve)}
              />
            </>
          )}
          <ExpressionField key={`${clip.id}:${prop.id}`} value={track?.expr ?? ''} name={prop.name} onSet={(expr) => commands.setPropExpression(clip.id, prop, expr)} />
          {track && (
            <button className="link" onClick={() => commands.clearProp(clip.id, prop)}>
              <X size={13} /> Dejar de animar «{prop.name}»
            </button>
          )}
          {!track && <p className="note">Pulsa «Animar», muévete en el tiempo y cambia el valor: cada cambio queda como una clave.</p>}
        </>
      )}
    </div>
  )
}
