import { useEffect, useRef, useState } from 'react'
import { DESCARGAR, SOLO_EN_LA_APP } from '../demo'
import { recordingFormat, recordProject, saveRecording } from '../demoRecord'
import { player, useStore } from '../store'
import { Sheet } from './Sheet'

/** Exportar en la demo web: graba el visor en tiempo real y lo baja. Lo de calidad completa, en la aplicación. */
export function DemoExport() {
  const [progress, setProgress] = useState<number | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const cancel = useRef<AbortController | null>(null)
  const format = recordingFormat()
  const seconds = Math.round(player.duration)

  // Al cerrar a mitad, se para la grabación.
  useEffect(() => () => cancel.current?.abort(), [])

  const start = async () => {
    const abort = new AbortController()
    cancel.current = abort
    setProblem(null)
    setDone(false)
    setProgress(0)
    try {
      const { blob, extension } = await recordProject(setProgress, abort.signal)
      saveRecording(blob, useStore.getState().project ?? 'Prime Cut Pro', extension)
      setDone(true)
    } catch (e) {
      if (!abort.signal.aborted) setProblem(e instanceof Error ? e.message : String(e))
    } finally {
      cancel.current = null
      setProgress(null)
    }
  }

  const recording = progress !== null
  return (
    <Sheet
      title="Exportar en la demo"
      action={recording ? `Grabando… ${Math.round((progress ?? 0) * 100)} %` : done ? 'Grabar otra vez' : 'Grabar el video'}
      disabled={recording || !format || seconds <= 0}
      onSubmit={() => void start()}
      aside={
        <a className="link" href={DESCARGAR} target="_blank" rel="noreferrer">
          Descargar la aplicación
        </a>
      }
    >
      <div className="fields demo-export">
        <p>
          En la demo el video se graba mientras se reproduce: tarda lo que dura ({seconds} s), sale a la medida del visor y en{' '}
          {format?.extension === 'mp4' ? 'MP4' : 'WebM'}. Deja esta pestaña a la vista hasta que termine.
        </p>
        {recording && <progress max={1} value={progress ?? 0} aria-label="Grabando el video" />}
        {done && <p className="note">Listo: el video está en tus descargas.</p>}
        {problem && (
          <p className="note" role="alert">
            {problem}
          </p>
        )}
        {!format && <p className="note">Este navegador no puede grabar video. Prueba con Chrome, Edge o Safari al día.</p>}
        <p className="note">
          Para exportar en 1080p o 4K, mucho más rápido y sin pérdidas, usa la aplicación para Windows: es gratis y además trae {SOLO_EN_LA_APP}.
        </p>
      </div>
    </Sheet>
  )
}
