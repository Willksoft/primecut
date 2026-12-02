/** Lo que se cambia de una cámara en el inspector: encendida, tipo, lente y cada propiedad con su clave. */
import { Diamond } from 'lucide-react'
import { useRef, useSyncExternalStore } from 'react'
import { applyCameraPreset, commands, keyMoment, setCameraOn } from '../commands'
import { cameraPreset } from '../model/camera-presets'
import { cameraRuns, controlling, nodesOf } from '../model/cameras'
import { keyIndex } from '../model/fxanim'
import { propsFor, propValue, trackOf } from '../model/props'
import { fieldOfView, LENSES } from '../model/solid3d'
import type { Clip } from '../model/timeline'
import { beginChange, player, useStore } from '../store'
import { softRange } from './Properties'
import { Slider } from './Slider'

const round = (v: number) => Math.round(v * 100) / 100

export function CameraControls({ clip }: { clip: Clip }) {
  const time = useSyncExternalStore(
    (changed) => player.subscribe(changed),
    () => player.time,
  )
  const items = useStore((s) => s.items)
  const finish = useRef<(() => void) | null>(null)
  const begin = () => (finish.current ??= beginChange())
  const end = () => {
    finish.current?.()
    finish.current = null
  }

  const item = items.find((i) => i.id === clip.id)
  const on = !item?.hidden
  const runs = cameraRuns(items)
  // Quién manda en el cursor: sirve para decir por qué una cámara encendida no se nota.
  const ruling = controlling(items, time)
  const state = !on ? 'Apagada: no cuenta.' : runs.has(clip.id) ? (ruling?.id === clip.id ? 'Es la que manda ahora.' : 'Manda en parte del tiempo.') : `Tapada: manda «${ruling?.name ?? 'otra cámara'}», que está en una pista más alta.`
  const at = keyMoment(clip.id, time)
  const lensProp = propsFor(clip).find((p) => p.id === 'lens')!
  const lens = propValue(clip, lensProp, at ?? clip.from)

  return (
    <div className="camera-controls">
      <label className="row switch">
        <span>Cámara activa</span>
        <input type="checkbox" role="switch" checked={on} onChange={() => setCameraOn(new Set([clip.id]), !on)} />
      </label>
      <p className="note">{state}</p>

      <span className="label">Tipo</span>
      <div className="segmented" role="group" aria-label="Tipo de cámara">
        {(['un-nodo', 'dos-nodos'] as const).map((id) => (
          <button key={id} aria-pressed={nodesOf(clip) === (id === 'dos-nodos' ? 2 : 1)} title={cameraPreset(id)!.hint} onClick={() => applyCameraPreset(cameraPreset(id)!, new Set([clip.id]))}>
            {id === 'un-nodo' ? 'Un nodo' : 'Dos nodos'}
          </button>
        ))}
      </div>

      <span className="label">
        Lente: {Math.round(lens)} mm · ve {Math.round(fieldOfView(lens))}° a lo alto
      </span>
      <div className="camera-lenses" role="group" aria-label="Lentes">
        {LENSES.map(({ mm, name }) => (
          <button key={mm} className="chip" aria-pressed={Math.round(lens) === mm} title={`${name} ${mm} mm`} onClick={() => applyCameraPreset(cameraPreset(`${mm}mm`)!, new Set([clip.id]))}>
            {mm}
          </button>
        ))}
      </div>

      {propsFor(clip).map((prop) => {
        const track = trackOf(clip, prop)
        const value = propValue(clip, prop, at ?? clip.from)
        const shown = round(value * prop.factor)
        const [low, high] = softRange(prop)
        const here = track && at !== null ? keyIndex(track, at) : -1
        const frozen = Boolean(track) && at === null
        const set = (next: number) => {
          if (!Number.isFinite(next)) return
          begin()
          commands.setProp(clip.id, prop, next / prop.factor)
        }
        return (
          <div className="row camera-prop" key={prop.id}>
            <label htmlFor={`cam-${prop.id}`}>{prop.name}</label>
            <Slider
              id={`cam-${prop.id}`}
              min={low * prop.factor}
              max={high * prop.factor}
              step={Math.max(0.01, ((high - low) * prop.factor) / 400)}
              value={Math.max(low * prop.factor, Math.min(high * prop.factor, shown))}
              disabled={frozen}
              onChange={(e) => set(Number(e.target.value))}
              onPointerUp={end}
              onKeyUp={end}
              onBlur={end}
            />
            <input
              type="number"
              className="prop-number"
              aria-label={`${prop.name}, número`}
              value={shown}
              disabled={frozen}
              onChange={(e) => set(Number(e.target.value))}
              onBlur={end}
            />
            <button
              className="icon"
              aria-pressed={here >= 0}
              disabled={at === null}
              title={here >= 0 ? 'Quitar la clave de aquí' : track ? 'Poner una clave aquí' : 'Animar: cada cambio en el tiempo queda como una clave'}
              aria-label={`${here >= 0 ? 'Quitar la clave de' : track ? 'Poner una clave en' : 'Animar'} ${prop.name}`}
              onClick={() => commands.togglePropKey(clip.id, prop)}
            >
              <Diamond size={13} fill={here >= 0 ? 'currentColor' : track ? 'currentColor' : 'none'} opacity={here >= 0 ? 1 : track ? 0.45 : 1} />
            </button>
          </div>
        )
      })}
      <p className="note">El rombo anima la propiedad: ponlo, muévete en el tiempo y cambia el valor. Las curvas de cada una están abajo, en «Propiedades».</p>
    </div>
  )
}
