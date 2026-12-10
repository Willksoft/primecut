import { Pipette } from '../icons'
import { useRef } from 'react'
import { commands } from '../commands'
import { CHROMA, type Chroma } from '../model/chroma'
import type { Clip } from '../model/timeline'
import { beginChange } from '../store'
import { Slider } from './Slider'
import { ResetButton } from './ResetButton'

const ROWS: [keyof Omit<Chroma, 'color'>, string][] = [
  ['tolerance', 'Tolerancia'],
  ['smooth', 'Suavizado del borde'],
  ['spill', 'Quitar reflejo'],
]

/** Pantalla verde o azul: se quita el fondo y se ve lo que haya debajo. */
export function ChromaSection({ clip }: { clip: Clip }) {
  const finish = useRef<(() => void) | null>(null)
  const end = () => {
    finish.current?.()
    finish.current = null
  }
  const chroma = clip.chroma
  return (
    <div className="section-body">
      <label className="row switch">
        <span>Quitar el color</span>
        <input type="checkbox" role="switch" checked={Boolean(chroma)} onChange={() => void commands.toggleChroma(clip.id)} />
      </label>
      {chroma ? (
        <>
          <label className="row switch">
            <span>Color</span>
            <input type="color" value={chroma.color} onChange={(e) => commands.setChroma(clip.id, { color: e.target.value })} />
          </label>
          <button className="secondary" onClick={() => void commands.pickChroma(clip.id)}>
            <Pipette size={13} /> Detectar del fondo
          </button>
          {ROWS.map(([name, label]) => (
            <div className="volume" key={name}>
              <label htmlFor={`chroma-${name}`}>
                {label} <span>{chroma[name]} %</span>
              </label>
              <Slider
                id={`chroma-${name}`}
                min={0}
                max={100}
                step={1}
                value={chroma[name]}
                onChange={(e) => {
                  finish.current ??= beginChange()
                  commands.setChroma(clip.id, { [name]: Number(e.target.value) })
                }}
                onPointerUp={end}
                onKeyUp={end}
                onBlur={end}
              />
            </div>
          ))}
        </>
      ) : (
        <p className="note">Para videos grabados sobre fondo verde o azul. Pon debajo (en la principal) lo que quieras ver detrás.</p>
      )}
      <ResetButton label="Restablecer el croma" hidden={!chroma} onClick={() => commands.setChroma(clip.id, CHROMA)} />
    </div>
  )
}
