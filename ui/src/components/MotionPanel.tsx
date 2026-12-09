import { Play } from '../icons'
import { useEffect, useState } from 'react'
import { commands } from '../commands'
import { move } from '../media/gl'
import { sample, SIDE } from '../media/sample'
import {
  COMBOS,
  DEFAULT_MOVE,
  easeOf,
  EASES,
  ENTRANCES,
  hasMotion,
  motionParams,
  moveName,
  type Move,
  type MoveKind,
  type Slot,
} from '../model/motion'
import { ADJUSTMENT } from '../model/fx'
import { amountOfGrid, GRIDS, gridOfAmount } from '../model/gridwipe'
import { PIXEL_TINT } from '../model/pixelwipe'
import { length, type Clip } from '../model/timeline'
import { beginChange, player, useStore } from '../store'
import { Dropdown, Dropdowns } from './Dropdown'
import { Slider } from './Slider'
import { Tile } from './Tile'

/** En una capa de efectos solo tiene sentido lo que abre, cierra o mueve la imagen entera. */
const FOR_LAYERS = ['Barrido de píxeles', 'Cine', 'Aparecer', 'Zoom', 'Efecto', 'Ken Burns', 'Ritmo']

const SLOTS: [Slot, string][] = [
  ['in', 'Entrada'],
  ['out', 'Salida'],
  ['combo', 'Mientras dura'],
]

/** La foto de muestra con esa animación, `t` segundos después de empezar a mirarla. */
export function paintMove(g: CanvasRenderingContext2D, slot: Slot, choice: Move, t: number): void {
  // La entrada y la salida se enseñan una y otra vez con un respiro; el combo, sin parar.
  const clip = slot === 'combo' ? 3 : 2
  const time = slot === 'in' ? Math.min(clip, t % 1.8) : slot === 'out' ? 0.6 + Math.min(1.4, t % 1.8) : t % clip
  const motion = { [slot]: { ...choice, duration: slot === 'combo' ? Math.min(choice.duration, 1.5) : 1 } }
  g.fillStyle = '#000'
  g.fillRect(0, 0, SIDE, SIDE)
  g.drawImage(move(sample(0), SIDE, SIDE, motionParams(motion, time, clip)), 0, 0)
}

/** El dibujo del comportamiento: cómo avanza con el tiempo. */
function EaseIcon({ id }: { id: string }) {
  const at = easeOf(id)
  const path = Array.from({ length: 25 }, (_, i) => `${i ? 'L' : 'M'}${3 + i * 1.42},${(22 - at(i / 24) * 16).toFixed(1)}`).join('')
  return (
    <svg viewBox="0 0 40 26" aria-hidden>
      <path d={path} />
    </svg>
  )
}

/** Dónde está el cursor dentro del clip, en segundos. */
function usePosition(start: number): number {
  const [time, setTime] = useState(player.time)
  useEffect(() => player.subscribe(() => setTime(player.time)), [])
  return time - start
}

let stopping = 0

/** Reproduce el trozo donde se ve la animación y se para. */
function play(start: number, total: number, slot: Slot, choice: Move): void {
  const span = Math.min(choice.duration, total)
  const [from, seconds] =
    slot === 'in' ? [start, span + 0.5] : slot === 'out' ? [start + total - span - 0.5, span + 0.5] : [start, Math.min(total, Math.max(3, span))]
  window.clearTimeout(stopping)
  player.seek(Math.max(0, from))
  void player.play().then(() => {
    stopping = window.setTimeout(() => player.pause(), seconds * 1000)
  })
}

/**
 * Animaciones sin keyframes: se elige qué hace el clip y con deslizadores cuánto,
 * cuánto tarda y cómo se comporta.
 */
export function MotionPanel({ clip, ids, start }: { clip: Clip; ids: Set<number>; start: number }) {
  // Se abre en lo que el clip ya tiene puesto.
  const [slot, setSlot] = useState<Slot>(() => SLOTS.find(([id]) => clip.motion?.[id])?.[0] ?? 'in')
  const [group, setGroup] = useState('')
  const chosen = clip.motion?.[slot]
  const total = length(clip)
  const position = usePosition(start)
  const layer = clip.mediaId === ADJUSTMENT
  const all: MoveKind[] = slot === 'combo' ? COMBOS : ENTRANCES
  const kinds = layer
    ? all.filter((k) => FOR_LAYERS.includes(k.group)).sort((a, b) => Number(b.group === 'Cine') - Number(a.group === 'Cine'))
    : all
  // Las marcas puestas dentro del clip, en segundos desde que empieza.
  const markers = useStore((s) => s.markers)
  const beats = markers.map((m) => Math.round((m.at - start) * 1000) / 1000).filter((t) => t >= 0 && t < total).sort((a, b) => a - b)
  const groups = [...new Set(kinds.map((k) => k.group))]
  const shown = kinds.filter((k) => !group || k.group === group)
  const draft = (id: string): Move => ({ ...DEFAULT_MOVE[slot], ...chosen, id })

  const pick = (id: string | null) => {
    const next = id ? draft(id) : undefined
    commands.setMotion(ids, slot, next)
    if (next) play(start, total, slot, next)
  }
  const adjust = (change: Partial<Move>) => commands.adjustMotion(ids, slot, change)

  let finish: (() => void) | null = null
  const slider = (id: string, label: string, shownValue: string, min: number, max: number, step: number, value: number, apply: (v: number) => void) => (
    <div className="row">
      <label htmlFor={id}>{label}</label>
      <Slider
        id={id}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => {
          finish ??= beginChange()
          apply(Number(e.target.value))
        }}
        onPointerUp={() => (finish?.(), (finish = null))}
        onKeyUp={() => (finish?.(), (finish = null))}
      />
      <output htmlFor={id}>{shownValue}</output>
    </div>
  )

  return (
    <div className="motion">
      {layer && (
        <p className="note">
          Los efectos de la capa ya se mueven solos. Esto es aparte: mueve toda la imagen que hay debajo, por ejemplo{' '}
          <b>Franja</b> para abrirla o cerrarla.
        </p>
      )}
      <div className="segmented" role="group" aria-label="Cuándo se anima">
        {SLOTS.map(([id, name]) => (
          <button key={id} aria-pressed={slot === id} data-set={clip.motion?.[id] ? true : undefined} onClick={() => (setSlot(id), setGroup(''))}>
            {name}
          </button>
        ))}
      </div>

      {chosen ? (
        <div className="motion-controls">
          <div className="motion-head">
            <h3>{moveName(slot, chosen.id)}</h3>
            <button className="secondary" onClick={() => play(start, total, slot, chosen)}>
              <Play size={13} /> Probar
            </button>
            <button className="secondary" onClick={() => pick(null)}>
              Quitar
            </button>
          </div>
          {chosen.id.startsWith('gw-') ? (
            <>
              <div className="row">
                <span className="label">Cuadrícula</span>
                <div className="segmented" role="radiogroup" aria-label="Cuadrícula">
                  {GRIDS.map((g) => (
                    <button key={g.id} role="radio" aria-checked={gridOfAmount(chosen.amount).id === g.id} aria-pressed={gridOfAmount(chosen.amount).id === g.id} onClick={() => adjust({ amount: amountOfGrid(g.id) })}>
                      {`${g.cols}×${g.rows}`}
                    </button>
                  ))}
                </div>
              </div>
              {slider('motion-gap', 'Espaciado', `${Math.round((chosen.ragged ?? 0) * 100)} %`, 0, 100, 1, Math.round((chosen.ragged ?? 0) * 100), (v) => adjust({ ragged: v / 100 }))}
              {slider('motion-corner', 'Esquinas', `${Math.round((chosen.soft ?? 0) * 100)} %`, 0, 100, 1, Math.round((chosen.soft ?? 0) * 100), (v) => adjust({ soft: v / 100 }))}
            </>
          ) : (
            slider('motion-amount', 'Intensidad', `${Math.round(chosen.amount * 100)} %`, 5, 100, 1, Math.round(chosen.amount * 100), (v) => adjust({ amount: v / 100 }))
          )}
          {slider(
            'motion-duration',
            slot === 'combo' ? 'Cada vuelta' : 'Duración',
            `${chosen.duration.toFixed(1)} s`,
            0.1,
            // Una franja o un fundido pueden durar tanto como el clip.
            slot === 'combo' ? 10 : Math.max(5, Math.ceil(total * 10) / 10),
            0.1,
            chosen.duration,
            (v) => adjust({ duration: v }),
          )}
          {all.find((k) => k.id === chosen.id)?.colored && (
            <div className="row">
              <label htmlFor="motion-color">Color</label>
              <input
                id="motion-color"
                type="color"
                value={chosen.color ?? PIXEL_TINT}
                onChange={(e) => {
                  finish ??= beginChange()
                  adjust({ color: e.target.value })
                }}
                onBlur={() => (finish?.(), (finish = null))}
              />
            </div>
          )}
          <details className="more">
            <summary>Más ajustes</summary>
          <span className="label">Comportamiento</span>
          <div className="eases" role="group" aria-label="Comportamiento">
            {EASES.map((e) => (
              <button
                key={e.id}
                aria-pressed={chosen.ease === e.id}
                onClick={() => {
                  commands.setMotion(ids, slot, { ...chosen, ease: e.id })
                  play(start, total, slot, { ...chosen, ease: e.id })
                }}
              >
                <EaseIcon id={e.id} />
                {e.name}
              </button>
            ))}
          </div>
          {slider(
            'motion-position',
            'Posición',
            `${Math.max(0, Math.min(total, position)).toFixed(2)} s`,
            0,
            Math.round(total * 100) / 100,
            0.01,
            Math.max(0, Math.min(total, Math.round(position * 100) / 100)),
            (v) => player.seek(start + Math.min(v, total - 0.001)),
          )}
          {slot !== 'combo' && (
            <>
              <span className="label">Al ritmo del sonido</span>
              {chosen.beats?.length ? (
                <p className="note">
                  Avanza en {chosen.beats.length} {chosen.beats.length === 1 ? 'golpe' : 'golpes'} y no cuentan la duración ni el
                  comportamiento.
                </p>
              ) : (
                <p className="note">Pon una marca (Ctrl+M) en cada golpe del sonido, dentro de este clip.</p>
              )}
              <div className="motion-buttons">
                <button
                  className="secondary"
                  disabled={!beats.length}
                  onClick={() => {
                    commands.setMotion(ids, slot, { ...chosen, beats })
                    play(start, total, slot, { ...chosen, duration: total })
                  }}
                >
                  Golpes en las marcas ({beats.length})
                </button>
                {chosen.beats?.length ? (
                  <button className="secondary" onClick={() => commands.setMotion(ids, slot, { ...chosen, beats: undefined })}>
                    Quitar golpes
                  </button>
                ) : null}
              </div>
            </>
          )}
          </details>
        </div>
      ) : (
        <p className="note">Elige una animación; después podrás ajustar cuánto, cuánto tarda y cómo se mueve.</p>
      )}

      {hasMotion(clip.motion) && (
        <p className="note">El desenfoque de movimiento de la capa está en «Desenfoque de movimiento», arriba.</p>
      )}

      <Dropdowns>
        <Dropdown label="Tipo" value={group} onPick={setGroup} options={[{ id: '', label: 'Todas' }, ...groups.map((g) => ({ id: g, label: g }))]} />
      </Dropdowns>
      <div className="fx-grid">
        {shown.map((kind) => (
          <Tile
            key={`${slot}-${kind.id}`}
            name={kind.name}
            loop
            pressed={chosen?.id === kind.id}
            onClick={() => pick(kind.id)}
            paint={(g, time) => paintMove(g, slot, { ...DEFAULT_MOVE[slot], id: kind.id, amount: 0.6 }, time)}
          />
        ))}
      </div>
    </div>
  )
}
