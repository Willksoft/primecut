/** Arreglos de imagen del video: ruido, parpadeo, lente y 360 grados. Se aplican de una vez sobre una copia. */
import { useState } from 'react'
import { applyClean } from '../cleanTools'
import { NO_CLEAN, NOISES, PLANET_FOV, SPHERE, type CleanFx, type Sphere } from '../model/clean'
import type { Clip } from '../model/timeline'
import { Slider } from './Slider'

function useApply() {
  const [busy, setBusy] = useState(false)
  return {
    busy,
    run: async (fx: CleanFx) => {
      setBusy(true)
      try {
        await applyClean(fx)
      } finally {
        setBusy(false)
      }
    },
  }
}

/** Lo que ya lleva el clip, para cambiar solo una parte. */
const wornBy = (clip: Clip): CleanFx => clip.clean ?? NO_CLEAN

function Row({ id, label, value, min, max, unit, set, disabled }: { id: string; label: string; value: number; min: number; max: number; unit: string; set: (v: number) => void; disabled?: boolean }) {
  return (
    <div className="volume">
      <label htmlFor={id}>
        {label} <span>{`${value}${unit}`}</span>
      </label>
      <Slider id={id} min={min} max={max} step={5} value={value} disabled={disabled} onChange={(e) => set(Number(e.target.value))} />
    </div>
  )
}

/** Ruido, parpadeo y curva del lente. */
export function CleanSection({ clip }: { clip: Clip }) {
  const worn = wornBy(clip)
  const [noise, setNoise] = useState(worn.noise)
  const [flicker, setFlicker] = useState(worn.flicker)
  const [lens, setLens] = useState(worn.lens)
  const { busy, run } = useApply()
  const wears = worn.noise > 0 || worn.flicker || worn.lens !== 0
  const changed = noise !== worn.noise || flicker !== worn.flicker || lens !== worn.lens
  return (
    <div className="section-body">
      <label className="row switch">
        <span>Quitar ruido</span>
        <select value={noise} onChange={(e) => setNoise(Number(e.target.value))}>
          {NOISES.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
          {!NOISES.some(([value]) => value === noise) && <option value={noise}>{noise}</option>}
        </select>
      </label>
      <label className="row switch">
        <span>Quitar parpadeo</span>
        <input type="checkbox" role="switch" checked={flicker} onChange={(e) => setFlicker(e.target.checked)} />
      </label>
      <Row id="clean-lens" label="Curva del lente" min={-100} max={100} unit=" %" value={lens} set={setLens} />
      <button className="secondary" disabled={busy || !changed} onClick={() => void run({ ...worn, noise, flicker, lens })}>
        {busy ? 'Arreglando…' : 'Aplicar'}
      </button>
      {wears && (
        <button className="link" disabled={busy} onClick={() => void run({ ...NO_CLEAN, ...(worn.sphere ? { sphere: worn.sphere } : {}) })}>
          Video original
        </button>
      )}
      <p className="note">La curva del lente endereza lo abombado de una GoPro o un dron (hacia la izquierda, lo contrario).</p>
    </div>
  )
}

type View = 'off' | 'flat' | 'planet'

/** Mirar hacia un lado dentro de un video de 360 grados. */
export function SphereSection({ clip }: { clip: Clip }) {
  const worn = wornBy(clip)
  const [view, setView] = useState<View>(worn.sphere ? (worn.sphere.planet ? 'planet' : 'flat') : 'off')
  const [s, setSphere] = useState<Sphere>(worn.sphere ?? SPHERE)
  const { busy, run } = useApply()
  const set = (change: Partial<Sphere>) => setSphere((now) => ({ ...now, ...change }))
  const pick = (next: View) => {
    setView(next)
    set({ planet: next === 'planet' || undefined, fov: next === 'planet' ? PLANET_FOV : Math.min(140, s.planet ? SPHERE.fov : s.fov) })
  }
  return (
    <div className="section-body">
      <label className="row switch">
        <span>Vista</span>
        <select value={view} onChange={(e) => pick(e.target.value as View)}>
          <option value="off">Sin tocar</option>
          <option value="flat">Cámara normal</option>
          <option value="planet">Planeta pequeño</option>
        </select>
      </label>
      {view !== 'off' && (
        <>
          <Row id="sphere-yaw" label="Girar" min={-180} max={180} unit="°" value={s.yaw} set={(yaw) => set({ yaw })} />
          {view === 'flat' && <Row id="sphere-pitch" label="Arriba y abajo" min={-90} max={90} unit="°" value={s.pitch} set={(pitch) => set({ pitch })} />}
          <Row id="sphere-fov" label="Apertura" min={view === 'planet' ? 100 : 40} max={view === 'planet' ? 320 : 140} unit="°" value={s.fov} set={(fov) => set({ fov })} />
          <label className="row switch">
            <span>Girar mientras dura</span>
            <input type="checkbox" role="switch" checked={s.yawTo !== undefined} onChange={(e) => set({ yawTo: e.target.checked ? s.yaw + 90 : undefined })} />
          </label>
          {s.yawTo !== undefined && <Row id="sphere-to" label="Girar hasta" min={-720} max={720} unit="°" value={s.yawTo} set={(yawTo) => set({ yawTo })} />}
        </>
      )}
      <button className="secondary" disabled={busy || (view === 'off' && !worn.sphere)} onClick={() => void run({ ...worn, sphere: view === 'off' ? undefined : s })}>
        {busy ? 'Arreglando…' : 'Aplicar'}
      </button>
      <p className="note">Para videos grabados con una cámara de 360: elige hacia dónde se mira. Divide el clip para mirar a otro lado.</p>
    </div>
  )
}
