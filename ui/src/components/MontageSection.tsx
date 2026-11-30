import { useState } from 'react'
import { commands } from '../commands'
import type { SplitLayout } from '../model/compose'

const LAYOUTS: [SplitLayout, string][] = [
  ['columns', 'Columnas'],
  ['rows', 'Filas'],
  ['grid', 'Cuadrícula'],
]

/** Lo que se hace con varios clips a la vez: pantalla dividida y cortes al ritmo. */
export function MontageSection({ ids }: { ids: Set<number> }) {
  const [oneByOne, setOneByOne] = useState(true)
  const [seconds, setSeconds] = useState('0.13')

  return (
    <div className="section-body montage">
      <h3 className="panel-title">Pantalla dividida</h3>
      <div className="segmented" role="group" aria-label="Pantalla dividida">
        {LAYOUTS.map(([layout, name]) => (
          <button key={layout} onClick={() => commands.splitScreen(ids, layout, oneByOne ? 0.17 : 0)}>
            {name}
          </button>
        ))}
      </div>
      <label className="row switch">
        <span>Entran de uno en uno</span>
        <input type="checkbox" checked={oneByOne} onChange={(e) => setOneByOne(e.target.checked)} />
      </label>
      <h3 className="panel-title">Cortes al ritmo</h3>
      <label className="row">
        <span>Cada uno dura (s)</span>
        <input type="number" min={0.04} max={60} step={0.01} value={seconds} onChange={(e) => setSeconds(e.target.value)} />
      </label>
      <button className="toggle" onClick={() => commands.sameLength(ids, Number(seconds))}>
        Igualar duración
      </button>
    </div>
  )
}
