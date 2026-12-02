import { ChevronLeft, ChevronRight, Diamond, X } from 'lucide-react'
import { useRef, useSyncExternalStore } from 'react'
import { commands, keyMoment } from '../commands'
import { KEY_EASES, keyNear, poseAt, STILL, type KeyEase, type Pose } from '../model/keyframes'
import { PATH_SHAPES } from '../model/paths'
import type { Clip } from '../model/timeline'
import { beginChange, player } from '../store'
import { KeyCurve } from './KeyCurve'
import { Slider } from './Slider'

const ROWS: [name: keyof Pose, label: string, min: number, max: number, factor: number, unit: string][] = [
  ['x', 'Posición X', -150, 150, 100, ' %'],
  ['y', 'Posición Y', -150, 150, 100, ' %'],
  ['zoom', 'Escala', 5, 500, 100, ' %'],
  ['rotate', 'Rotación', -360, 360, 1, '°'],
  ['opacity', 'Opacidad', 0, 100, 100, ' %'],
]

/** Fotogramas clave del clip elegido: lo que se cambia aquí queda marcado en el cursor. */
export function Keyframes({ clip }: { clip: Clip }) {
  const time = useSyncExternalStore(
    (changed) => player.subscribe(changed),
    () => player.time,
  )
  const finish = useRef<(() => void) | null>(null)
  const end = () => {
    finish.current?.()
    finish.current = null
  }
  const keys = clip.keys ?? []
  const at = keyMoment(clip.id, time)
  const here = at === null ? -1 : keyNear(keys, at)
  const pose = at === null ? STILL : keys.length ? poseAt(keys, at, clip.keyEase) : STILL
  // El tramo en el que está el cursor: desde su clave hasta la siguiente.
  const stretch = at === null || keys.length < 2 ? -1 : Math.min(keys.length - 2, Math.max(0, keys.findLastIndex((k) => k.at <= at + 0.02)))

  return (
    <div className="section-body keyframes">
      <h3 className="panel-title">Fotogramas clave</h3>
      {!keys.length ? (
        <>
          <p className="note">Pon el cursor donde empieza el movimiento y marca la primera clave. Luego muévete y cambia lo que quieras.</p>
          <button className="primary" disabled={at === null} title={at === null ? 'Pon el cursor dentro del clip' : undefined} onClick={() => commands.toggleKey(clip.id)}>
            <Diamond size={13} /> Añadir fotograma clave
          </button>
        </>
      ) : (
        <>
          <div className="fx-actions">
            <button className="icon" onClick={() => commands.jumpKey(clip.id, -1)} aria-label="Clave anterior" title="Clave anterior">
              <ChevronLeft size={15} />
            </button>
            <button className="secondary" aria-pressed={here >= 0} disabled={at === null} onClick={() => commands.toggleKey(clip.id)}>
              <Diamond size={13} fill={here >= 0 ? 'currentColor' : 'none'} /> {here >= 0 ? 'Quitar la clave' : 'Marcar aquí'}
            </button>
            <button className="icon" onClick={() => commands.jumpKey(clip.id, 1)} aria-label="Clave siguiente" title="Clave siguiente">
              <ChevronRight size={15} />
            </button>
          </div>
          <p className="note">
            {keys.length} {keys.length === 1 ? 'clave' : 'claves'}
            {at === null ? ' · el cursor está fuera del clip' : here >= 0 ? ' · estás sobre una' : ''}. También se mueve arrastrando en el visor.
          </p>
          {ROWS.map(([name, label, min, max, factor, unit]) => {
            const value = Math.round(pose[name] * factor)
            return (
              <div className="volume" key={name}>
                <label htmlFor={`key-${name}`}>
                  {label}{' '}
                  <span>
                    {value}
                    {unit}
                  </span>
                </label>
                <Slider
                  id={`key-${name}`}
                  min={min}
                  max={max}
                  step={1}
                  value={value}
                  disabled={at === null}
                  onChange={(e) => {
                    finish.current ??= beginChange()
                    commands.setKeyValue(clip.id, { [name]: Number(e.target.value) / factor })
                  }}
                  onPointerUp={end}
                  onKeyUp={end}
                  onBlur={end}
                />
              </div>
            )
          })}
          <label className="row switch">
            <span>Entre claves</span>
            <select value={clip.keyEase ?? 'smooth'} onChange={(e) => commands.setKeyEase(clip.id, e.target.value as KeyEase)}>
              {KEY_EASES.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          {stretch >= 0 && (
            <>
              <span className="label">
                Curva entre la clave {stretch + 1} y la {stretch + 2}
              </span>
              <KeyCurve
                curve={keys[stretch].curve}
                ease={clip.keyEase ?? 'smooth'}
                onStart={() => (finish.current ??= beginChange())}
                onChange={(curve) => commands.setKeyCurve(clip.id, stretch, curve, true)}
                onEnd={end}
                onPick={(curve) => commands.setKeyCurve(clip.id, stretch, curve)}
              />
            </>
          )}
          {stretch >= 0 && (
            <>
              <span className="label">
                Recorrido entre la clave {stretch + 1} y la {stretch + 2}
              </span>
              <div className="prop-chips key-path" role="group" aria-label="Forma del recorrido">
                {PATH_SHAPES.map(([id, name]) => (
                  <button key={id} className="chip" aria-pressed={id === 'straight' && !keys[stretch].path} onClick={() => commands.shapeKeyPath(clip.id, stretch, id)}>
                    {name}
                  </button>
                ))}
                {keys.length > 2 && (
                  <button className="chip" onClick={() => commands.shapeKeyPath(clip.id, stretch, 'smooth')}>
                    Suavizar todo
                  </button>
                )}
              </div>
              <p className="note">Si la capa se mueve, el recorrido se ve en el visor: arrastra sus dos tiradores.</p>
              <label className="row switch">
                <span>Girar hacia donde va</span>
                <input type="checkbox" checked={Boolean(clip.orient)} onChange={(e) => commands.setOrient(clip.id, e.target.checked)} />
              </label>
              <label className="row switch">
                <span>Desenfoque de movimiento</span>
                <input type="checkbox" checked={Boolean(clip.motionBlur)} onChange={(e) => commands.setKeyBlur(clip.id, e.target.checked)} />
              </label>
            </>
          )}
          <button className="secondary" onClick={() => commands.clearKeys(clip.id)}>
            <X size={13} /> Quitar todas las claves
          </button>
        </>
      )}
    </div>
  )
}
