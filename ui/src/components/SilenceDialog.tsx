import { useState } from 'react'
import { findSilences, removeRanges, total, type SilenceOptions } from '../model/silence.ts'
import { commit, notify, snap, useStore } from '../store'
import { timecode } from './format'
import { Sheet } from './Sheet'
import { Slider } from './Slider'

export function SilenceDialog() {
  const clips = useStore((s) => s.clips)
  const media = useStore((s) => s.media)
  const selection = useStore((s) => s.selection)
  const [options, setOptions] = useState<SilenceOptions>({ threshold: -35, minDuration: 0.6, padding: 0.15 })

  const mainSelected = selection.filter((id) => clips.some((c) => c.id === id))
  const found = findSilences(
    clips,
    (id) => (media[id]?.peaks ? { peaks: media[id].peaks, offset: media[id].info.videoStart } : undefined),
    options,
    mainSelected.length ? new Set(mainSelected) : undefined,
  )
  const waiting = clips.some((c) => media[c.mediaId]?.info.hasAudio && !media[c.mediaId]?.peaks)

  const field = (key: keyof SilenceOptions, label: string, min: number, max: number, step: number, unit: string) => (
    <>
      <label htmlFor={key}>{label}</label>
      <div className="value">
        <Slider
          id={key}
          min={min}
          max={max}
          step={step}
          value={options[key]}
          onChange={(e) => setOptions({ ...options, [key]: Number(e.target.value) })}
        />
        <span>
          {options[key]} {unit}
        </span>
      </div>
    </>
  )

  return (
    <Sheet
      title="Quitar silencios"
      action="Quitar"
      disabled={!found.length}
      onSubmit={() => {
        const next = removeRanges(clips, found, snap)
        const done = commit(next, { selection: [], time: 0 })
        useStore.setState({ dialog: null })
        if (done) notify(`${found.length} silencios quitados (${timecode(total(found))}). Ctrl+Z lo deshace.`)
      }}
    >
      <div className="fields">
        {field('threshold', 'Nivel', -60, -15, 1, 'dB')}
        {field('minDuration', 'Duración mínima', 0.2, 3, 0.1, 's')}
        {field('padding', 'Margen', 0, 0.5, 0.05, 's')}
      </div>
      <p className="summary">
        {waiting
          ? 'Todavía se está calculando la forma de onda de algún video…'
          : found.length
            ? `${found.length} silencios · se quitarán ${timecode(total(found))}${mainSelected.length ? ' (solo en la selección)' : ''}.`
            : 'No hay silencios con estos ajustes. Prueba a subir el nivel o bajar la duración mínima.'}
      </p>
    </Sheet>
  )
}
