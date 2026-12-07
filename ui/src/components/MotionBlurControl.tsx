import { RotateCcw } from '../icons'
import { commands } from '../commands'
import { layerBlur, MOST_LAYER_BLUR, ownBlur } from '../model/blur'
import type { Clip } from '../model/timeline'
import { beginChange } from '../store'
import { Slider } from './Slider'

/**
 * El único control de desenfoque de movimiento de una capa. Vale para lo que muevan
 * sus fotogramas clave, sus animaciones y el dibujo de una pieza.
 */
export function MotionBlurControl({ clip, ids }: { clip: Clip; ids: Set<number> }) {
  const amount = layerBlur(clip)
  let finish: (() => void) | null = null
  const end = () => {
    finish?.()
    finish = null
  }
  return (
    <div className="section-body motion-blur">
      <h3 className="panel-title">Desenfoque de movimiento</h3>
      <div className="row">
        <label htmlFor="motion-blur-layer">Estela</label>
        <Slider
          id="motion-blur-layer"
          min={0}
          max={Math.round(MOST_LAYER_BLUR * 100)}
          step={25}
          value={Math.round(amount * 100)}
          onChange={(e) => {
            finish ??= beginChange()
            commands.setEstela(ids, Number(e.target.value) / 100)
          }}
          onPointerUp={end}
          onKeyUp={end}
          onBlur={end}
        />
        <output htmlFor="motion-blur-layer">{Math.round(amount * 100)} %</output>
      </div>
      <p className="note">
        {amount > 0 ? 'Cuanto más alto, más larga la estela de todo lo que se mueve en esta capa; la exportación tarda más.' : 'Sin estela: lo que se mueve se ve nítido.'}
      </p>
      {ownBlur(clip) !== undefined && (
        <button className="secondary" onClick={() => commands.setEstela(ids, undefined)}>
          <RotateCcw size={13} /> Como venía
        </button>
      )}
    </div>
  )
}
