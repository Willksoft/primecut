/**
 * Los animadores de un texto: cada uno cambia lo que dice (mover, girar, estirar, teñir…) en las letras, las
 * palabras, las líneas o el bloque entero, y puede ir por un selector, atado a la entrada o a la salida, o
 * repetirse sin parar. Todos sus números se pueden animar con fotogramas clave.
 */
import { ChevronDown, ChevronUp, Copy, Diamond, X } from 'lucide-react'
import { useRef, useSyncExternalStore } from 'react'
import { commands, keyMoment } from '../commands'
import {
  ANIMATOR_CURVES,
  ANIMATOR_EASES,
  ANIMATOR_FIELDS,
  ANIMATOR_ORDERS,
  ANIMATOR_PRESETS,
  ANIMATOR_SHORTCUTS,
  ANIMATOR_UNITS,
  CYCLE_SHAPES,
  SELECTOR_SHAPES,
  type Animator,
  type AnimatorCurve,
  type AnimatorField,
  type AnimatorNumber,
} from '../model/animators'
import { propsFor, propValue, trackOf, type Prop } from '../model/props'
import type { Clip } from '../model/timeline'
import { beginChange, player } from '../store'
import { Slider } from './Slider'

/** Lo que se le propone a un cambio cuando se añade: que se note. */
const FIRST: Partial<Record<AnimatorNumber, number>> = {
  x: 0.5, y: 0.5, scale: 1.5, scaleX: 1.6, scaleY: 0.5, rotate: 30, alpha: 0, blur: 0.4, skew: 15, spacing: 0.3, wipe: 0, rise: 0,
}
/** El tramo cómodo del deslizador de cada número (se puede escribir fuera de él en Propiedades). */
const SOFT: Partial<Record<AnimatorNumber, [number, number]>> = {
  x: [-3, 3], y: [-3, 3], scale: [0, 4], scaleX: [0, 4], scaleY: [0, 4], rotate: [-360, 360], blur: [0, 1.5], skew: [-45, 45], spacing: [-0.5, 3], start: [-0.5, 1.5], end: [-0.5, 1.5],
  offset: [-1, 1], wiggle: [0, 30],
}

type Mode = 'selector' | 'in' | 'out' | 'cycle'
const modeOf = (a: Animator): Mode => (a.when ?? (a.cycle ? 'cycle' : 'selector'))
const MODES: [Mode, string][] = [
  ['selector', 'Mientras pasa el selector'],
  ['in', 'Al entrar el texto'],
  ['out', 'Al salir el texto'],
  ['cycle', 'Sin parar'],
]

const SWITCH_OF: Record<Mode, Partial<Animator>> = {
  selector: { when: undefined, cycle: undefined },
  in: { when: 'in', cycle: undefined, curve: 'ease' },
  out: { when: 'out', cycle: undefined, curve: 'ease' },
  cycle: { when: undefined, cycle: { speed: 1, spread: 0.5 } },
}

export function TextAnimators({ clip, block = false }: { clip: Clip; block?: boolean }) {
  const finish = useRef<(() => void) | null>(null)
  const end = () => {
    finish.current?.()
    finish.current = null
  }
  const time = useSyncExternalStore(
    (changed) => player.subscribe(changed),
    () => player.time,
  )
  const at = keyMoment(clip.id, time)
  const title = clip.title!
  const list = title.animators ?? []
  const props = propsFor(clip)
  const propOf = (i: number, field: AnimatorNumber): Prop | undefined => props.find((p) => p.id === `anim.${i}.${field}`)

  const choose = (label: string, value: string, options: readonly (readonly [string, string])[], apply: (v: string) => void) => (
    <label className="row switch">
      <span>{label}</span>
      <select value={value} onChange={(e) => apply(e.target.value)}>
        {options.map(([id, name]) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
    </label>
  )

  const addPreset = (id: string, mode: 'in' | 'out') => id && commands.addAnimator(clip.id, id, mode)
  const groups = [...new Set(ANIMATOR_PRESETS.map((p) => p.group))]
  const shown = block ? ANIMATOR_PRESETS.filter((p) => p.animator.unit === 'all') : ANIMATOR_PRESETS

  /** Un número del animador: su valor, su deslizador y el rombo para animarlo con fotogramas clave. */
  const row = (i: number, animator: Animator, f: AnimatorField) => {
    const prop = propOf(i, f.field)
    const track = prop && trackOf(clip, prop)
    const stored = animator[f.field as keyof Animator] as number | undefined
    const current = prop ? propValue(clip, prop, at ?? clip.from) : (stored ?? f.rest)
    const [low, high] = SOFT[f.field] ?? [f.min, f.max]
    const shownValue = Math.round(current * f.factor)
    const keyed = Boolean(track)
    const here = Boolean(track && at !== null && track.keys.some(([t]) => Math.abs(t - at) < 0.02))
    const id = `animator-${i}-${f.field}`
    return (
      <div className="volume animator-row" key={f.field}>
        <label htmlFor={id}>
          {f.name} <span>{f.field === 'smooth' && stored === undefined && !keyed ? 'automático' : `${shownValue}${f.unit}`}</span>
        </label>
        <div className="animator-slider">
          <Slider
            id={id}
            min={low * f.factor}
            max={high * f.factor}
            step={f.step ?? 1}
            value={Math.max(low * f.factor, Math.min(high * f.factor, shownValue))}
            disabled={keyed && at === null}
            onChange={(e) => {
              finish.current ??= beginChange()
              const value = Number(e.target.value) / f.factor
              if (prop && keyed) commands.setProp(clip.id, prop, value)
              else commands.setAnimator(clip.id, i, { [f.field]: value })
            }}
            onPointerUp={end}
            onKeyUp={end}
            onBlur={end}
          />
          {prop && (
            <button
              className="icon key"
              aria-pressed={here}
              disabled={at === null}
              onClick={() => commands.togglePropKey(clip.id, prop)}
              aria-label={`${keyed ? (here ? 'Quitar la clave de' : 'Poner una clave en') : 'Animar con fotogramas clave'}: ${f.name.toLowerCase()}`}
              title={keyed ? (here ? 'Quitar la clave de aquí' : 'Poner una clave aquí') : 'Animar con fotogramas clave'}
            >
              <Diamond size={11} fill={here ? 'currentColor' : 'none'} />
            </button>
          )}
          {!keyed && f.group === 'Cambio' && f.field !== 'wiggle' && (
            <button className="icon" onClick={() => commands.setAnimator(clip.id, i, { [f.field]: undefined })} aria-label={`Quitar: ${f.name.toLowerCase()}`} title="Quitar este cambio">
              <X size={11} />
            </button>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="section-body text-animators">
      <h3 className="panel-title">{block ? 'Animadores del bloque' : 'Animadores de letras'}</h3>
      <p className="note">
        {block
          ? 'Cada animador cambia el bloque entero. Elige cuándo actúa y qué cambia; todos los números se pueden animar con fotogramas clave.'
          : 'Cada animador cambia lo que le digas en las letras, las palabras o las líneas, una tras otra. Elige por dónde pasa, cuándo y qué cambia.'}
      </p>
      <div className="fx-actions" role="group" aria-label="Atajos para añadir un animador">
        {ANIMATOR_SHORTCUTS.filter(([id]) => shown.some((p) => p.id === id)).map(([id, label]) => (
          <button key={id} className="secondary" onClick={() => addPreset(id, 'in')}>
            {label}
          </button>
        ))}
        <button className="secondary" onClick={() => commands.addBlankAnimator(clip.id, block ? 'all' : 'char')}>
          Animador vacío
        </button>
      </div>
      <label className="row switch">
        <span>Añadir animador</span>
        <select value="" aria-label="Añadir animador" onChange={(e) => addPreset(e.target.value, 'in')}>
          <option value="">Elegir…</option>
          {groups.map((group) => {
            const own = shown.filter((p) => p.group === group)
            return own.length ? (
              <optgroup key={group} label={group}>
                {own.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </optgroup>
            ) : null
          })}
        </select>
      </label>
      <label className="row switch">
        <span>Añadir para salir</span>
        <select value="" aria-label="Añadir animador para salir" onChange={(e) => addPreset(e.target.value, 'out')}>
          <option value="">Elegir…</option>
          {groups.filter((g) => shown.some((p) => p.group === g && p.sweep)).map((group) => (
            <optgroup key={group} label={group}>
              {shown.filter((p) => p.group === group && p.sweep).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>

      {list.length === 0 && <p className="note">Todavía no hay animadores. Prueba «Letra a letra».</p>}
      {list.map((animator, i) => {
        const mode = modeOf(animator)
        const set = (change: Partial<Animator>) => {
          const done = beginChange()
          commands.setAnimator(clip.id, i, change)
          done()
        }
        const active = ANIMATOR_FIELDS.filter((f) => f.group === 'Cambio' && f.field !== 'wiggle' && (animator[f.field as keyof Animator] !== undefined || propOf(i, f.field) && trackOf(clip, propOf(i, f.field)!)))
        const idle = ANIMATOR_FIELDS.filter((f) => f.group === 'Cambio' && f.field !== 'wiggle' && !active.includes(f))
        const name = animator.name ?? `Animador ${i + 1}`
        return (
          <details key={i} className="animator" open={i === list.length - 1}>
            <summary>
              <span>
                {name} <small>{MODES.find(([m]) => m === mode)![1].toLowerCase()}</small>
              </span>
              <span className="animator-tools">
                <button className="icon" onClick={(e) => (e.preventDefault(), commands.moveAnimator(clip.id, i, -1))} disabled={i === 0} aria-label={`Subir el animador ${i + 1}`} title="Subir en la lista">
                  <ChevronUp size={13} />
                </button>
                <button className="icon" onClick={(e) => (e.preventDefault(), commands.moveAnimator(clip.id, i, 1))} disabled={i === list.length - 1} aria-label={`Bajar el animador ${i + 1}`} title="Bajar en la lista">
                  <ChevronDown size={13} />
                </button>
                <button className="icon" onClick={(e) => (e.preventDefault(), commands.duplicateAnimator(clip.id, i))} aria-label={`Duplicar el animador ${i + 1}`} title="Duplicar">
                  <Copy size={13} />
                </button>
                <button className="icon" onClick={(e) => (e.preventDefault(), commands.removeAnimator(clip.id, i))} aria-label={`Quitar el animador ${i + 1}`} title="Quitar">
                  <X size={13} />
                </button>
              </span>
            </summary>
            {choose('Cuándo actúa', mode, MODES, (v) => set(SWITCH_OF[v as Mode]))}
            {!block && choose('Por', animator.unit, ANIMATOR_UNITS, (v) => set({ unit: v as Animator['unit'] }))}
            {!block && animator.unit !== 'all' && choose('Orden', animator.order ?? 'forward', ANIMATOR_ORDERS, (v) => set({ order: v as Animator['order'] }))}
            {!block && animator.order === 'random' && mode === 'selector' && (
              <label className="row switch">
                <span>Otro reparto al azar</span>
                <input type="number" min={0} max={999} step={1} value={animator.seed ?? 0} onChange={(e) => set({ seed: Number(e.target.value) || undefined })} aria-label="Número del reparto al azar" />
              </label>
            )}
            {mode === 'selector' && (
              <>
                {choose('Selector', animator.shape ?? 'square', SELECTOR_SHAPES, (v) => set({ shape: v as Animator['shape'] }))}
                {choose('Curva del reparto', animator.ease ?? 'linear', ANIMATOR_EASES, (v) => set({ ease: v === 'linear' ? undefined : (v as Animator['ease']) }))}
                {ANIMATOR_FIELDS.filter((f) => f.group === 'Selector').map((f) => row(i, animator, f))}
              </>
            )}
            {(mode === 'in' || mode === 'out') && (
              <>
                {choose('Cómo llega', animator.curve ?? 'ease', ANIMATOR_CURVES, (v) => set({ curve: v as AnimatorCurve, curves: undefined }))}
                {ANIMATOR_FIELDS.filter((f) => f.group === 'Entrada y salida').map((f) => row(i, animator, f))}
                <label className="row switch">
                  <span>De golpe, una tras otra</span>
                  <input type="checkbox" role="switch" checked={Boolean(animator.step)} onChange={(e) => set({ step: e.target.checked || undefined })} />
                </label>
                <label className="row switch">
                  <span>La opacidad llega antes</span>
                  <input type="checkbox" role="switch" checked={Boolean(animator.alphaRate)} onChange={(e) => set({ alphaRate: e.target.checked ? 1.6 : undefined })} />
                </label>
                {!block && (
                  <label className="row switch">
                    <span>Letras al azar mientras llegan</span>
                    <input type="checkbox" role="switch" checked={Boolean(animator.scramble)} onChange={(e) => set({ scramble: e.target.checked || undefined })} />
                  </label>
                )}
              </>
            )}
            {mode === 'cycle' && animator.cycle && (
              <>
                {choose('Forma de la onda', animator.cycle.shape ?? 'sine', CYCLE_SHAPES, (v) => set({ cycle: { ...animator.cycle!, shape: v as NonNullable<Animator['cycle']>['shape'] } }))}
                <div className="volume">
                  <label htmlFor={`cycle-speed-${i}`}>
                    Vueltas por segundo <span>{animator.cycle.speed.toFixed(2)}</span>
                  </label>
                  <Slider
                    id={`cycle-speed-${i}`}
                    min={5}
                    max={800}
                    step={5}
                    value={Math.round(animator.cycle.speed * 100)}
                    onChange={(e) => {
                      finish.current ??= beginChange()
                      commands.setAnimator(clip.id, i, { cycle: { ...animator.cycle!, speed: Number(e.target.value) / 100 } })
                    }}
                    onPointerUp={end}
                    onKeyUp={end}
                    onBlur={end}
                  />
                </div>
                {!block && animator.unit !== 'all' && (
                  <div className="volume">
                    <label htmlFor={`cycle-spread-${i}`}>
                      Retraso entre piezas <span>{(animator.cycle.spread ?? 0).toFixed(2)}</span>
                    </label>
                    <Slider
                      id={`cycle-spread-${i}`}
                      min={-300}
                      max={300}
                      step={5}
                      value={Math.round((animator.cycle.spread ?? 0) * 100)}
                      onChange={(e) => {
                        finish.current ??= beginChange()
                        commands.setAnimator(clip.id, i, { cycle: { ...animator.cycle!, spread: Number(e.target.value) / 100 } })
                      }}
                      onPointerUp={end}
                      onKeyUp={end}
                      onBlur={end}
                    />
                  </div>
                )}
              </>
            )}
            <h4 className="panel-title">Qué cambia</h4>
            {active.length === 0 && <p className="note">Todavía no cambia nada: añade un cambio.</p>}
            {active.map((f) => row(i, animator, f))}
            {idle.length > 0 && (
              <label className="row switch">
                <span>Cambiar también…</span>
                <select
                  value=""
                  aria-label="Añadir un cambio al animador"
                  onChange={(e) => {
                    const field = e.target.value as AnimatorNumber
                    if (field) set({ [field]: FIRST[field] ?? ANIMATOR_FIELDS.find((x) => x.field === field)!.rest })
                  }}
                >
                  <option value="">Elegir…</option>
                  {idle.filter((f) => !(block && f.field === 'spacing')).map((f) => (
                    <option key={f.field} value={f.field}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {!block && (
              <>
                <label className="row switch">
                  <span>Color del relleno donde pasa</span>
                  <span className="color-pick">
                    <input type="color" value={animator.color ?? title.color.slice(0, 7)} onChange={(e) => set({ color: e.target.value })} />
                    {animator.color && (
                      <button className="icon" onClick={() => set({ color: undefined })} aria-label="Quitar el color del relleno" title="Quitar">
                        <X size={11} />
                      </button>
                    )}
                  </span>
                </label>
                <label className="row switch">
                  <span>Color del contorno donde pasa</span>
                  <span className="color-pick">
                    <input type="color" value={animator.outline ?? title.outline ?? '#ffffff'} onChange={(e) => set({ outline: e.target.value })} />
                    {animator.outline && (
                      <button className="icon" onClick={() => set({ outline: undefined })} aria-label="Quitar el color del contorno" title="Quitar">
                        <X size={11} />
                      </button>
                    )}
                  </span>
                </label>
              </>
            )}
            {mode === 'selector' && (
              <>
                <label className="row switch">
                  <span>Moverse a su aire</span>
                  <input type="checkbox" role="switch" checked={Boolean(animator.wiggle)} onChange={(e) => set({ wiggle: e.target.checked ? 6 : undefined })} />
                </label>
                {animator.wiggle ? row(i, animator, ANIMATOR_FIELDS.find((f) => f.field === 'wiggle')!) : null}
              </>
            )}
          </details>
        )
      })}
      {list.some((a) => modeOf(a) === 'selector') && <p className="note">Para animar por dónde pasa el selector, pulsa el rombo junto a «Recorrido del selector».</p>}
    </div>
  )
}
