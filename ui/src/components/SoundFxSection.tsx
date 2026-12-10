import { useState } from 'react'
import { EQ_PRESETS, FLAT_SOUND, isFlat, VOICES, type SoundFx, type Voice } from '../model/voice'
import type { Clip } from '../model/timeline'
import { applySound, removeSound } from '../store'
import { Slider } from './Slider'

const BANDS = [
  ['bass', 'Graves'],
  ['mid', 'Medios'],
  ['treble', 'Agudos'],
] as const

/** Voz, ecualizador y compresor del clip: se eligen y luego se aplican de una vez. */
export function SoundFxSection({ clip }: { clip: Clip }) {
  const applied = clip.sound ?? FLAT_SOUND
  const [draft, setDraft] = useState<SoundFx>(applied)
  const [busy, setBusy] = useState(false)
  const set = (change: Partial<SoundFx>) => setDraft((d) => ({ ...d, ...change }))
  const changed = (Object.keys(FLAT_SOUND) as (keyof SoundFx)[]).some((k) => draft[k] !== applied[k])
  const apply = async () => {
    setBusy(true)
    try {
      await applySound(draft)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="section-body">
      <label className="row switch">
        <span>Voz</span>
        <select value={draft.voice} onChange={(e) => set({ voice: e.target.value as Voice })} aria-label="Cambiar la voz">
          {VOICES.map((v) => (
            <option key={v.id} value={v.id}>
              {v.label}
            </option>
          ))}
        </select>
      </label>
      <label className="row switch">
        <span>Ajuste rápido</span>
        <select
          value=""
          aria-label="Ajuste rápido de ecualizador y compresor"
          onChange={(e) => set(EQ_PRESETS.find((p) => p.label === e.target.value)!.values)}
        >
          <option value="" disabled>
            Elegir…
          </option>
          {EQ_PRESETS.map((p) => (
            <option key={p.label}>{p.label}</option>
          ))}
        </select>
      </label>
      {BANDS.map(([name, label]) => (
        <div className="volume" key={name}>
          <label htmlFor={`eq-${name}`}>
            {label} <span>{`${draft[name] > 0 ? '+' : ''}${draft[name]} dB`}</span>
          </label>
          <Slider id={`eq-${name}`} min={-12} max={12} step={1} value={draft[name]} onChange={(e) => set({ [name]: Number(e.target.value) })} />
        </div>
      ))}
      <div className="volume">
        <label htmlFor="eq-compress">
          Compresor <span>{`${draft.compress} %`}</span>
        </label>
        <Slider id="eq-compress" min={0} max={100} step={5} value={draft.compress} onChange={(e) => set({ compress: Number(e.target.value) })} />
      </div>
      <div className="volume">
        <label htmlFor="eq-deess" title="Baja las eses y los chasquidos agudos de una voz">
          Quitar siseos <span>{`${draft.deess} %`}</span>
        </label>
        <Slider id="eq-deess" min={0} max={100} step={5} value={draft.deess} onChange={(e) => set({ deess: Number(e.target.value) })} />
      </div>
      <div className="volume">
        <label htmlFor="eq-gate" title="Calla lo que suena muy bajo, como el soplido entre frases">
          Compuerta de ruido <span>{`${draft.gate} %`}</span>
        </label>
        <Slider id="eq-gate" min={0} max={100} step={5} value={draft.gate} onChange={(e) => set({ gate: Number(e.target.value) })} />
      </div>
      <div className="volume">
        <label htmlFor="eq-lowcut" title="Quita los graves más bajos: viento, golpes de mesa, el aire acondicionado">
          Cortar retumbo <span>{`${draft.lowcut} %`}</span>
        </label>
        <Slider id="eq-lowcut" min={0} max={100} step={5} value={draft.lowcut} onChange={(e) => set({ lowcut: Number(e.target.value) })} />
      </div>
      <div className="volume">
        <label htmlFor="eq-loud" title="Sube el volumen hasta 12 dB y un limitador frena los picos para que no sature">
          Más volumen sin saturar <span>{`${draft.loud} %`}</span>
        </label>
        <Slider id="eq-loud" min={0} max={100} step={5} value={draft.loud} onChange={(e) => set({ loud: Number(e.target.value) })} />
      </div>
      <button className="secondary" disabled={busy || !changed} onClick={() => void apply()}>
        {busy ? 'Aplicando…' : 'Aplicar'}
      </button>
      {clip.sound && (
        <button
          className="link"
          onClick={() => {
            void removeSound()
            setDraft(FLAT_SOUND)
          }}
        >
          Sonido original
        </button>
      )}
      {!clip.sound && !isFlat(draft) && <p className="note">Pulsa Aplicar para oírlo. Se crea una copia; el original no se toca.</p>}
    </div>
  )
}
