import { useState, type MouseEvent } from 'react'
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  ArrangeColumn,
  ArrangeRow,
  DistributeHorizontal,
  DistributeVertical,
  LayoutGrid,
} from '../icons'
import { alignSelection, arrangeSelection, distributeSelection, unitCount, useAnimationDialog, visualLayers } from '../animationTools'
import type { Alinear, Eje, Forma } from '../model/organizar'
import { useStore } from '../store'
import { Section } from './InspectorParts'

const ALIGNMENTS: [Alinear, string, typeof LayoutGrid][] = [
  ['izquierda', 'Alinear a la izquierda', AlignStartVertical],
  ['centro', 'Centrar en horizontal', AlignCenterVertical],
  ['derecha', 'Alinear a la derecha', AlignEndVertical],
  ['arriba', 'Alinear arriba', AlignStartHorizontal],
  ['medio', 'Centrar en vertical', AlignCenterHorizontal],
  ['abajo', 'Alinear abajo', AlignEndHorizontal],
]

const SPREADS: [Eje, string, string, typeof LayoutGrid][] = [
  ['horizontal', 'Horizontal', 'Repartir en horizontal', DistributeHorizontal],
  ['vertical', 'Vertical', 'Repartir en vertical', DistributeVertical],
]

const SHAPES: [Forma, string, string, typeof LayoutGrid][] = [
  ['fila', 'Fila', 'Ponerlas en fila, una al lado de otra', ArrangeRow],
  ['columna', 'Columna', 'Ponerlas en columna, una debajo de otra', ArrangeColumn],
  ['cuadricula', 'Cuadrícula', 'Ordenarlas en cuadrícula', LayoutGrid],
]

/** Con varias capas elegidas: alinearlas, repartirlas, ordenarlas y animarlas juntas. */
export function OrganizeActions() {
  const count = useStore(() => visualLayers().length)
  const units = useStore(() => unitCount())
  const [toFrame, setToFrame] = useState(false)
  if (count < 2) return null
  // Con Alt se hace al revés de lo marcado, sin cambiarlo.
  const frame = (e: MouseEvent) => e.altKey !== toFrame
  return (
    <Section id="arrange" title="Alinear y repartir" icon={AlignStartVertical} initially keywords="organizar alinear centrar repartir distribuir ordenar fila columna cuadrícula escalonar animar estados capas" extra={<span className="note">{count} capas</span>}>
      <div className="segmented" role="group" aria-label="Alinear respecto a">
        <button aria-pressed={!toFrame} onClick={() => setToFrame(false)} title="Unas capas con otras">
          Entre sí
        </button>
        <button aria-pressed={toFrame} onClick={() => setToFrame(true)} title="Con los bordes y el centro del video">
          Con el cuadro
        </button>
      </div>
      <div className="arrange-grid six" role="group" aria-label="Alinear">
        {ALIGNMENTS.map(([how, name, Icon]) => (
          <button key={how} className="secondary" title={name} aria-label={name} onClick={(e) => alignSelection(how, frame(e))}>
            <Icon size={16} />
          </button>
        ))}
      </div>
      <span className="label">Repartir con huecos iguales</span>
      <div className="arrange-grid two" role="group" aria-label="Repartir">
        {SPREADS.map(([axis, name, help, Icon]) => (
          <button
            key={axis}
            className="secondary"
            title={units < 3 && !toFrame ? `${help}: hacen falta tres, o «Con el cuadro»` : help}
            aria-label={help}
            disabled={units < 3 && !toFrame}
            onClick={(e) => distributeSelection(axis, frame(e))}
          >
            <Icon size={15} /> {name}
          </button>
        ))}
      </div>
      <span className="label">Ordenar</span>
      <div className="arrange-grid three" role="group" aria-label="Ordenar">
        {SHAPES.map(([shape, name, help, Icon]) => (
          <button key={shape} className="secondary" title={help} onClick={(e) => arrangeSelection(shape, frame(e))}>
            <Icon size={15} /> {name}
          </button>
        ))}
      </div>
      <span className="label">En el tiempo</span>
      <div className="arrange-grid three" role="group" aria-label="En el tiempo">
        <button className="secondary" title="Que entren una detrás de otra" onClick={() => useAnimationDialog.getState().open('organizar')}>
          Escalonar…
        </button>
        <button className="secondary" title="Animar esto: aparecer, destacar o salir" onClick={() => useAnimationDialog.getState().open('intencion')}>
          Animar…
        </button>
        <button className="secondary" title="Transición entre dos estados" onClick={() => useAnimationDialog.getState().open('estados')}>
          Estados…
        </button>
      </div>
    </Section>
  )
}
