import { useRef, useState } from 'react'
import { Circle, Heart, MaskBand, MaskFree, MaskHalf, MaskNone, MaskRect, Star, Type, type Icon } from '../icons'
import { commands } from '../commands'
import { FLAT, MASK, MAX_MORE, maskAt, MODES, REACH, SHAPES, type Mask, type MaskMode, type MaskShape } from '../model/mask'
import type { Clip } from '../model/timeline'
import { beginChange, useStore } from '../store'
import { FontPicker } from './FontPicker'
import { MaskFollow, SurfaceFollow } from './MotionTools'
import { Slider } from './Slider'
import { ResetButton } from './ResetButton'

/** El dibujo de cada forma, para reconocerla sin leer. */
const SHAPE_ICONS: Record<MaskShape, Icon> = { ellipse: Circle, rect: MaskRect, half: MaskHalf, band: MaskBand, star: Star, heart: Heart, text: Type, free: MaskFree }

function ShapeName({ shape, name }: { shape?: MaskShape; name: string }) {
  const Drawing = shape ? SHAPE_ICONS[shape] : MaskNone
  return (
    <>
      <Drawing size={19} aria-hidden />
      <span>{name}</span>
    </>
  )
}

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

/** Deja ver solo la parte de la imagen que cae dentro de una forma (o de varias). */
export function MaskSection({ clip }: { clip: Clip }) {
  const [chosen, setChosen] = useState(0)
  const count = clip.mask ? 1 + (clip.mask.more?.length ?? 0) : 0
  const index = Math.min(chosen, Math.max(0, count - 1))
  const mask = maskAt(clip.mask, index)
  const drawing = useStore((s) => s.maskEdit?.id === clip.id && s.maskEdit.index === index)
  const set = (change: Partial<Mask> & { mode?: MaskMode }) => commands.setMask(clip.id, change, index)
  const percent = (v: number) => Math.round(v * 100)
  const row = (name: 'x' | 'y' | 'width' | 'height', label: string, min: number, max: number) => (
    <Row id={`mask-${name}`} label={label} min={min} max={max} unit=" %" value={percent(mask![name])} set={(v) => set({ [name]: v / 100 })} />
  )
  return (
    <div className="section-body">
      {count > 1 && (
        <div className="mask-shapes" role="group" aria-label="Máscara que se ajusta">
          {Array.from({ length: count }, (_, i) => (
            <button key={i} aria-pressed={i === index} onClick={() => setChosen(i)}>
              <ShapeName shape={maskAt(clip.mask, i)?.shape} name={`Máscara ${i + 1}`} />
            </button>
          ))}
        </div>
      )}
      {index > 0 && mask && (
        <label className="row switch">
          <span>Con las de antes</span>
          <select value={clip.mask!.more![index - 1].mode} onChange={(e) => set({ mode: e.target.value as MaskMode })}>
            {MODES.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="mask-shapes" role="group" aria-label="Forma de la máscara">
        <button aria-pressed={!mask} onClick={() => commands.clearMask(clip.id)}>
          <ShapeName name="Ninguna" />
        </button>
        {SHAPES.map((s) => (
          <button key={s.id} aria-pressed={mask?.shape === s.id} onClick={() => commands.pickMask(clip.id, s.id, index)}>
            <ShapeName shape={s.id} name={s.label} />
          </button>
        ))}
      </div>
      {mask && (
        <>
          <MaskFollow clip={clip} />
          {mask.shape === 'text' && (
            <>
              <label className="field">
                <span>Texto de la máscara</span>
                <textarea rows={2} value={mask.text ?? ''} onChange={(e) => set({ text: e.target.value })} />
              </label>
              <div className="row switch">
                <span>Letra</span>
                <FontPicker value={mask.font} onPick={(font) => set({ font })} />
              </div>
            </>
          )}
          {mask.shape === 'free' && (
            <>
              <button className="secondary" aria-pressed={drawing} onClick={() => useStore.setState({ maskEdit: drawing ? null : { id: clip.id, index } })}>
                {drawing ? 'Terminar de dibujar' : 'Dibujar sobre el video'}
              </button>
              <p className="note">Arrastra los puntos. Clic en un hueco para añadir otro y doble clic en un punto para quitarlo ({mask.points?.length ?? 0} puntos).</p>
              <label className="row switch">
                <span>Contorno suave</span>
                <input type="checkbox" role="switch" checked={Boolean(mask.smooth)} onChange={(e) => set({ smooth: e.target.checked || undefined })} />
              </label>
            </>
          )}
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
            <input type="checkbox" role="switch" checked={Boolean(mask.invert)} onChange={(e) => set({ invert: e.target.checked || undefined })} />
          </label>
          <ResetButton label="Restablecer la máscara" onClick={() => set({ ...MASK, shape: mask.shape })} />
          <div className="fx-actions">
            <button
              className="secondary"
              disabled={count > MAX_MORE}
              onClick={() => {
                commands.addMask(clip.id)
                setChosen(count)
              }}
            >
              Añadir otra máscara
            </button>
            {count > 1 && (
              <button
                className="secondary"
                onClick={() => {
                  commands.removeMask(clip.id, index)
                  setChosen(Math.max(0, index - 1))
                }}
              >
                Quitar esta
              </button>
            )}
          </div>
          {count > 1 && clip.maskKeys && <p className="note">Los fotogramas clave mueven solo la máscara 1.</p>}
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
  // Pegarla a algo del video necesita un video debajo: solo en las pistas de arriba.
  const over = useStore((s) => s.items.some((i) => i.id === clip.id && i.lane > 0))
  const reach = Math.round(REACH * 100)
  return (
    <div className="section-body">
      <button className="secondary" aria-pressed={dragging} onClick={() => useStore.setState({ cornerEdit: dragging ? null : clip.id })}>
        {dragging ? 'Terminar de arrastrar' : 'Marcar en el video'}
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
      <button className="secondary" disabled={!clip.corners && !clip.cornerKeys} onClick={() => commands.setCorners(clip.id, FLAT)}>
        Dejarla recta
      </button>
      {over && <SurfaceFollow clip={clip} />}
    </div>
  )
}
