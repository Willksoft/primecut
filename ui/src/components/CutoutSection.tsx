import { useEffect, useRef, useState } from 'react'
import { commands } from '../commands'
import { CUTOUT_EDGE, validFor } from '../model/cutout'
import { hosted, platform } from '../platform'
import type { Clip } from '../model/timeline'
import { applyCutout, beginChange, cancelCutout, useStore } from '../store'
import { Slider } from './Slider'
import { ResetButton } from './ResetButton'

const ROWS: [keyof typeof CUTOUT_EDGE, string, number, number][] = [
  ['grow', 'Contraer / expandir', -100, 100],
  ['soft', 'Suavizar', 0, 100],
  ['feather', 'Plumado', 0, 100],
  ['halo', 'Quitar halo de color', 0, 100],
]

/** Cuánto detalle ve el modelo: más es más fino y más lento. */
const DETAILS: [number, string][] = [
  [256, 'Rápido'],
  [352, 'Normal'],
  [512, 'Fino (el doble de lento)'],
]

/** Si el modelo de recorte viene con la aplicación (se pregunta una vez). */
let modelAnswer: Promise<boolean> | null = null
const modelReady = () => (modelAnswer ??= platform.cutoutModel().then((m) => m.ready, () => false))

/** Quitar el fondo de una persona: se analiza una vez y el clip se ve recortado; el borde se ajusta al instante. */
export function CutoutSection({ clip }: { clip: Clip }) {
  const working = useStore((s) => s.cutting[clip.mediaId])
  const opened = useStore((s) => Boolean(s.media[clip.mediaId]?.asset))
  const [ready, setReady] = useState<boolean | null>(null)
  const [detail, setDetail] = useState(352)
  const finish = useRef<(() => void) | null>(null)
  useEffect(() => {
    let alive = true
    void modelReady().then((ok) => alive && setReady(ok))
    return () => {
      alive = false
    }
  }, [])
  const end = () => {
    finish.current?.()
    finish.current = null
  }
  const cutout = clip.cutout
  const stale = Boolean(cutout) && !validFor(cutout, clip.mediaId)
  const busy = working !== undefined

  // Por qué no se puede, dicho claro.
  const reason = !hosted
    ? 'Solo funciona en la aplicación de escritorio.'
    : ready === false
      ? 'Falta el modelo de recorte (carpeta «models» de la aplicación). Vuelve a instalar Prime Cut Pro.'
      : !opened
        ? 'Espera a que el video termine de abrirse.'
        : ''

  if (busy)
    return (
      <div className="section-body">
        <p className="note">Quitando el fondo… {Math.round((working ?? 0) * 100)} %. Puedes seguir editando.</p>
        <progress max={1} value={working ?? 0} aria-label="Avance del análisis" />
        <button className="secondary" onClick={cancelCutout}>
          Cancelar
        </button>
      </div>
    )

  if (!cutout || stale)
    return (
      <div className="section-body">
        {stale && <p className="note">El video de este clip cambió desde que se quitó el fondo. Hay que analizarlo otra vez.</p>}
        <label className="row switch">
          <span>Detalle</span>
          <select value={detail} onChange={(e) => setDetail(Number(e.target.value))}>
            {DETAILS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button className="secondary" disabled={Boolean(reason)} title={reason || undefined} onClick={() => void applyCutout(clip.id, detail)}>
          {stale ? 'Analizar otra vez' : 'Quitar fondo'}
        </button>
        <p className="note">
          {reason || 'Separa a la persona del fondo, con el pelo y las manos suaves. Se analiza una vez (unos minutos en un video de 40 s) y se puede seguir editando. Sin internet.'}
        </p>
      </div>
    )

  return (
    <div className="section-body">
      <label className="row switch">
        <span>Fondo quitado</span>
        <input type="checkbox" role="switch" checked={cutout.on} onChange={() => commands.toggleCutout(clip.id)} />
      </label>
      {ROWS.map(([name, label, min, max]) => (
        <div className="volume" key={name}>
          <label htmlFor={`cutout-${name}`}>
            {label} <span>{cutout[name]}{name === 'grow' ? '' : ' %'}</span>
          </label>
          <Slider
            id={`cutout-${name}`}
            min={min}
            max={max}
            step={1}
            value={cutout[name]}
            disabled={!cutout.on}
            onChange={(e) => {
              finish.current ??= beginChange()
              commands.setCutout(clip.id, { [name]: Number(e.target.value) })
            }}
            onPointerUp={end}
            onKeyUp={end}
            onBlur={end}
          />
        </div>
      ))}
      {!cutout.on && <p className="note">Con el fondo puesto, el ajuste del borde no se ve. El análisis se conserva por si lo quieres «detrás de la persona».</p>}
      <ResetButton label="Restablecer el borde" onClick={() => commands.setCutout(clip.id, CUTOUT_EDGE)} />
      <button className="link" onClick={() => commands.dropCutout(clip.id)}>
        Descartar el análisis
      </button>
      <p className="note">Para que un texto, una forma o una pieza pase por detrás de ella, elige esa capa y en «Más → Información» pon «Detrás de».</p>
    </div>
  )
}
