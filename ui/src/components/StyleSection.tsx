import { useRef } from 'react'
import { commands } from '../commands'
import { STYLE_START, type LayerStyle, type StylePart } from '../model/layerstyle'
import type { Clip } from '../model/timeline'
import { beginChange } from '../store'
import { Slider } from './Slider'

/** Cada parte: su nombre y sus deslizadores (campo, nombre, mínimo, máximo, cuánto vale uno). */
const PARTS: { part: StylePart; name: string; rows: [string, string, number, number, number, string][] }[] = [
  {
    part: 'shadow',
    name: 'Sombra',
    rows: [
      ['strength', 'Fuerza', 0, 100, 100, ' %'],
      ['blur', 'Suavidad', 0, 200, 1000, ''],
      ['x', 'A los lados', -300, 300, 1000, ''],
      ['y', 'Hacia abajo', -300, 300, 1000, ''],
    ],
  },
  {
    part: 'glow',
    name: 'Resplandor',
    rows: [
      ['strength', 'Fuerza', 0, 300, 100, ' %'],
      ['size', 'Tamaño', 0, 250, 1000, ''],
    ],
  },
  { part: 'stroke', name: 'Contorno', rows: [['size', 'Grosor', 0, 60, 1000, '']] },
]

/** Sombra, resplandor y contorno de un video o una foto: siguen su silueta. */
export function StyleSection({ clip, ids }: { clip: Clip; ids: Set<number> }) {
  const finish = useRef<(() => void) | null>(null)
  const end = () => {
    finish.current?.()
    finish.current = null
  }
  const once = (run: () => void) => {
    const done = beginChange()
    run()
    done()
  }
  return (
    <div className="section-body">
      {PARTS.map(({ part, name, rows }) => {
        const value = clip.layerStyle?.[part] as Record<string, string | number> | undefined
        const set = (change: Record<string, string | number>) => commands.setLayerStyle(ids, part, change as Partial<Required<LayerStyle>[typeof part]>)
        return (
          <div key={part}>
            <label className="row switch">
              <span>{name}</span>
              <input type="checkbox" role="switch" checked={Boolean(value)} onChange={() => once(() => commands.setLayerStyle(ids, part, value ? null : STYLE_START[part]))} />
            </label>
            {value && (
              <>
                <label className="row switch">
                  <span>Color</span>
                  <input type="color" value={String(value.color)} onChange={(e) => once(() => set({ color: e.target.value }))} />
                </label>
                {rows.map(([field, label, min, max, unit, suffix]) => {
                  const shown = Math.round(Number(value[field]) * unit)
                  return (
                    <div className="row" key={field}>
                      <label htmlFor={`style-${part}-${field}`}>{label}</label>
                      <Slider
                        id={`style-${part}-${field}`}
                        min={min}
                        max={max}
                        step={1}
                        value={shown}
                        onChange={(e) => {
                          finish.current ??= beginChange()
                          set({ [field]: Number(e.target.value) / unit })
                        }}
                        onPointerUp={end}
                        onKeyUp={end}
                        onBlur={end}
                      />
                      <output>{`${shown}${suffix}`}</output>
                    </div>
                  )
                })}
              </>
            )}
          </div>
        )
      })}
      <p className="note">Siguen la silueta: la persona sin fondo, un PNG o lo que deja ver la máscara.</p>
    </div>
  )
}
