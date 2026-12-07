/**
 * Reproducir solo el texto elegido, una vez o en bucle. No hay otra muestra en el panel: se ve en el visor.
 */
import { Pause, Play, Repeat } from '../icons'
import { useEffect, useState } from 'react'
import { length, type Clip } from '../model/timeline'
import { player } from '../store'
import { showPart, toggleTextLoop, useTextLoop } from '../textPlayback'

export function TextPlayer({ clip, at }: { clip: Clip; at: number }) {
  const [now, setNow] = useState({ time: player.time, playing: player.playing })
  useEffect(() => player.subscribe(() => setNow({ time: player.time, playing: player.playing })), [])
  const loop = useTextLoop((s) => s.on)
  const total = length(clip)
  const inside = Math.max(0, Math.min(total, now.time - at))
  const label = now.playing ? 'Pausar' : 'Reproducir este texto'

  return (
    <div className="studio-transport">
      <button className="studio-play" onClick={() => (player.playing ? player.pause() : showPart(clip, at, 'all'))} aria-label={label} title={label}>
        {now.playing ? <Pause size={14} aria-hidden /> : <Play size={14} aria-hidden />}
      </button>
      <button className="studio-loop" aria-pressed={loop} onClick={() => toggleTextLoop(clip, at)} aria-label="Repetir en bucle" title={loop ? 'Quitar el bucle' : 'Repetir en bucle este texto y su animación'}>
        <Repeat size={15} aria-hidden />
      </button>
      <input
        type="range"
        className="slider"
        min={0}
        max={total}
        step={0.01}
        value={inside}
        aria-label="Momento del texto"
        title="Recorrer este texto en el visor"
        style={{ '--filled': `${(inside / total) * 100}%` } as React.CSSProperties}
        onChange={(e) => {
          player.pause()
          // El último instante ya no enseña el texto.
          player.seek(at + Math.min(total - 0.001, Number(e.target.value)))
        }}
      />
      <output title={`De ${total.toFixed(1)} s`}>{inside.toFixed(1)} s</output>
    </div>
  )
}
