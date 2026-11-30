import { useRef } from 'react'
import { commands } from '../commands'
import { FLAT, MASK, REACH, SHAPES, type Mask, type MaskShape } from '../model/mask'
import type { Clip } from '../model/timeline'
import { beginChange, useStore } from '../store'
import { Slider } from './Slider'

/** Un cambio de arrastre cuenta como un solo paso de deshacer. */
function useDrag() {
  const finish = useRef<(() => void) | null>(null)
  return {
    begin: () => {
      finish.current ??= beginChange()
    },
    end: () => {
      finish.current?.()
      finish.current = null
    },
  }
}

function Row({ id, label, value, min, max, unit, set }: { id: string; label: string; value: number; min: number; max: number; unit: string; set: (v: number) => void }) {
  const drag = useDrag()
  return (
    <div className="volume">
      <label htmlFor={id}>
        {label} <span>{`${value}${unit}`}</span>
      </label>
      <Slider
        id={id}
        min={min}
        max={max}
        step={1}
        value={value}
        onChange={(e) => {
          drag.begin()
          set(Number(e.target.value))
        }}
        onPointerUp={drag.end}
        onKeyUp={drag.end}
        onBlur={drag.end}
      />
    </div>
  )
}

/** Deja ver solo la parte de la imagen que cae dentro de una forma. */
export function MaskSection({ clip }: { clip: Clip }) {
  const mask = clip.mask
  const set = (change: Partial<Mask>) => commands.setMask(clip.id, change)
  const percent = (v: number) => Math.round(v * 100)
  const row = (name: 'x' | 'y' | 'width' | 'height', label: string, min: number, max: number) => (
    <Row id={`mask-${name}`} label={label} min={min} max={max} unit=" %" value={percent(mask![name])} set={(v) => set({ [name]: v / 100 })} />
  )
  return (
    <div className="section-body">
      <div className="mask-shapes" role="group" aria-label="Forma de la máscara">
        <button aria-pressed={!mask} onClick={() => commands.clearMask(clip.id)}>
          Ninguna
        </button>
        {SHAPES.map((s) => (
          <button key={s.id} aria-pressed={mask?.shape === s.id} onClick={() => commands.pickMask(clip.id, s.id as MaskShape)}>
            {s.label}
          </button>
        ))}
      </div>
      {mask && (
        <>
          {row('x', 'Posición horizontal', -50, 150)}
          {row('y', 'Posición vertical', -50, 150)}
          {mask.shape !== 'half' && mask.shape !== 'band' && row('width', 'Ancho', 2, 200)}
          {mask.shape !== 'half' && row('height', 'Alto', 2, 200)}
          <Row id="mask-turn" label="Giro" min={-180} max={180} unit="°" value={Math.round(mask.turn)} set={(turn) => set({ turn })} />
          <Row id="mask-feather" label="Difuminado" min={0} max={100} unit=" %" value={Math.round(mask.feather)} set={(feather) => set({ feather })} />
          {mask.shape === 'rect' && (
            <Row id="mask-round" label="Redondeo" min={0} max={100} unit=" %" value={Math.round(mask.round)} set={(round) => set({ round })} />
          )}
          <label className="row switch">
            <span>Invertir</span>
            <input type="checkbox" checked={Boolean(mask.invert)} onChange={(e) => set({ invert: e.target.checked || undefined })} />
          </label>
          <button className="link" onClick={() => set({ ...MASK, shape: mask.shape })}>
            Volver a los valores de siempre
          </button>
        </>
      )}
    </div>
  )
}

const CORNERS = ['Arriba izquierda', 'Arriba derecha', 'Abajo derecha', 'Abajo izquierda']

/** Mover cada esquina por separado, para pegar la imagen sobre una pantalla o un cartel. */
export function CornersSection({ clip }: { clip: Clip }) {
  const corners = clip.corners ?? FLAT
  const dragging = useStore((s) => s.cornerEdit === clip.id)
  const reach = Math.round(REACH * 100)
  return (
    <div className="section-body">
      <button className="secondary" aria-pressed={dragging} onClick={() => useStore.setState({ cornerEdit: dragging ? null : clip.id })}>
        {dragging ? 'Terminar de arrastrar' : 'Arrastrar sobre el video'}
      </button>
      {CORNERS.map((label, corner) =>
        ['horizontal', 'vertical'].map((axis, i) => (
          <Row
            key={`${corner}-${i}`}
            id={`corner-${corner}-${i}`}
            label={`${label}, ${axis}`}
            min={-reach}
            max={reach}
            unit=" %"
            value={Math.round(corners[corner * 2 + i] * 100)}
            set={(v) => commands.setCorners(clip.id, corners.map((c, k) => (k === corner * 2 + i ? v / 100 : c)))}
          />
        )),
      )}
      <button className="secondary" disabled={!clip.corners} onClick={() => commands.setCorners(clip.id, FLAT)}>
        Dejarla recta
      </button>
    </div>
  )
}
