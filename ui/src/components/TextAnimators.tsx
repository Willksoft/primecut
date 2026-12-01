/** Los animadores de un texto: qué cambia, por dónde pasa y a qué ritmo. */
import { X } from 'lucide-react'
import { useRef } from 'react'
import { commands } from '../commands'
import { ANIMATOR_ORDERS, ANIMATOR_PRESETS, ANIMATOR_UNITS, SELECTOR_SHAPES, type Animator, type AnimatorNumber } from '../model/animators'
import type { Clip } from '../model/timeline'
import { beginChange } from '../store'
import { Slider } from './Slider'

const ROWS: [field: AnimatorNumber, name: string, min: number, max: number, start: number, factor: number, unit: string][] = [
  ['x', 'Desplazar X', -300, 300, 0, 100, ' %'],
  ['y', 'Desplazar Y', -300, 300, 0, 100, ' %'],
  ['scale', 'Tamaño', 0, 400, 1, 100, ' %'],
  ['rotate', 'Giro', -180, 180, 0, 1, '°'],
  ['alpha', 'Opacidad', 0, 100, 1, 100, ' %'],
  ['blur', 'Desenfoque', 0, 150, 0, 100, ' %'],
  ['skew', 'Inclinación', -45, 45, 0, 1, '°'],
  ['start', 'Principio del tramo', -50, 150, 0, 100, ' %'],
  ['end', 'Final del tramo', -50, 150, 1, 100, ' %'],
  ['offset', 'Recorrido', -100, 100, 0, 100, ' %'],
]

export function TextAnimators({ clip }: { clip: Clip }) {
  const finish = useRef<(() => void) | null>(null)
  const end = () => {
    finish.current?.()
    finish.current = null
  }
  const title = clip.title!
  const list = title.animators ?? []

  const choose = (label: string, value: string, options: [string, string][], apply: (v: string) => void) => (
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

  return (
    <div className="section-body text-animators">
      <h3 className="panel-title">Animadores de letras</h3>
      <label className="row switch">
        <span>Añadir</span>
        <select value="" onChange={(e) => e.target.value && commands.addAnimator(clip.id, e.target.value)}>
          <option value="">Elegir…</option>
          {[...new Set(ANIMATOR_PRESETS.map((p) => p.group))].map((group) => (
            <optgroup key={group} label={group}>
              {ANIMATOR_PRESETS.filter((p) => p.group === group).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
      {list.map((animator, i) => {
        const set = (change: Partial<Animator>) => {
          const done = beginChange()
          commands.setAnimator(clip.id, i, change)
          done()
        }
        return (
          <details key={i} className="animator" open={i === list.length - 1}>
            <summary>
              Animador {i + 1}
              <button className="icon" onClick={() => commands.removeAnimator(clip.id, i)} aria-label={`Quitar el animador ${i + 1}`} title="Quitar">
                <X size={13} />
              </button>
            </summary>
            {choose('Por', animator.unit, ANIMATOR_UNITS, (v) => set({ unit: v as Animator['unit'] }))}
            {choose('Orden', animator.order ?? 'forward', ANIMATOR_ORDERS, (v) => set({ order: v as Animator['order'] }))}
            {choose('Selector', animator.shape ?? 'square', SELECTOR_SHAPES, (v) => set({ shape: v as Animator['shape'] }))}
            {ROWS.map(([field, name, min, max, start, factor, unit]) => {
              const value = Math.round((animator[field] ?? start) * factor)
              const keyed = Boolean(title.propKeys?.[`anim.${i}.${field}`])
              return (
                <div className="volume" key={field}>
                  <label htmlFor={`animator-${i}-${field}`}>
                    {name} <span>{keyed ? 'animado' : `${value}${unit}`}</span>
                  </label>
                  <Slider
                    id={`animator-${i}-${field}`}
                    min={min}
                    max={max}
                    step={1}
                    value={value}
                    disabled={keyed}
                    onChange={(e) => {
                      finish.current ??= beginChange()
                      commands.setAnimator(clip.id, i, { [field]: Number(e.target.value) / factor })
                    }}
                    onPointerUp={end}
                    onKeyUp={end}
                    onBlur={end}
                  />
                </div>
              )
            })}
            <label className="row switch">
              <span>Color donde pasa</span>
              <input type="color" value={animator.color ?? title.color.slice(0, 7)} onChange={(e) => set({ color: e.target.value })} />
            </label>
            <label className="row switch">
              <span>Moverse a su aire</span>
              <input type="checkbox" checked={Boolean(animator.wiggle)} onChange={(e) => set({ wiggle: e.target.checked ? 6 : undefined })} />
            </label>
          </details>
        )
      })}
      {list.length > 0 && <p className="note">Para animar el recorrido a tu ritmo: «Propiedades» → «Animadores».</p>}
    </div>
  )
}
