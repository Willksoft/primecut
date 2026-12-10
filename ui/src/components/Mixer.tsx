/** El mezclador: una fila por pista con medidor, silenciar, solo, volumen, balance, graves y agudos, y el volumen de todo el proyecto. Cuelga de un botón de la barra del timeline. */
import { RotateCcw, SlidersHorizontal, Volume2, VolumeX } from '../icons'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { namedTrack, speakerOf, SPEAKERS, type Item, type Tracks } from '../model/connected'
import { mixTrack, player, resetMixer, setMaster, toggleTrack, useStore } from '../store'
import { Slider } from './Slider'

/** Las pistas que enseña el mezclador, de arriba abajo: la principal, las que tienen algo y las que ya tienen ajustes. */
export function mixerLanes(items: Item[], tracks: Tracks): number[] {
  const lanes = new Set<number>([0, ...items.map((i) => i.lane), ...Object.keys(tracks).map(Number)])
  return [...lanes].sort((a, b) => b - a)
}

const balanceText = (pan: number) => (pan === 0 ? 'Centro' : `${pan < 0 ? 'Izq.' : 'Der.'} ${Math.abs(Math.round(pan * 100))} %`)
const toneText = (db: number) => `${db > 0 ? '+' : ''}${db} dB`

/** Medidor de una pista: su ancho lo mueve el bucle del mezclador (ver Mixer) sin repintar el panel. */
const Meter = ({ lane }: { lane: number | 'master' }) => (
  <span className="mixer-meter" aria-hidden>
    <i data-meter={lane} />
  </span>
)

function Row({ lane, tracks }: { lane: number; tracks: Tracks }) {
  const name = namedTrack(tracks, lane)
  const { muted, solo, volume = 1, pan = 0, bass = 0, treble = 0, speaker } = tracks[lane] ?? {}
  return (
    <div className="mixer-row" role="group" aria-label={name}>
      <span className="mixer-name" title={name}>
        {name}
      </span>
      <Meter lane={lane} />
      <button
        className="mixer-flag"
        aria-pressed={Boolean(muted)}
        aria-label={`Silenciar ${name}`}
        title={muted ? `Activar el sonido de ${name}` : `Silenciar ${name}`}
        onClick={() => toggleTrack(lane, 'muted')}
      >
        {muted ? <VolumeX size={13} /> : <Volume2 size={13} />}
      </button>
      <button
        className="mixer-flag"
        aria-pressed={Boolean(solo)}
        aria-label={`Solo de ${name}`}
        title={solo ? `Quitar el solo de ${name}` : `Oír solo ${name}`}
        onClick={() => toggleTrack(lane, 'solo')}
      >
        S
      </button>
      <Slider
        min={0}
        max={200}
        step={1}
        value={Math.round(volume * 100)}
        aria-label={`Volumen de ${name}`}
        aria-valuetext={`${Math.round(volume * 100)} %`}
        onChange={(e) => mixTrack(lane, { volume: Number(e.target.value) / 100 })}
        onDoubleClick={() => mixTrack(lane, { volume: 1 })}
      />
      <output className="mixer-value">{Math.round(volume * 100)} %</output>
      <Slider
        min={-100}
        max={100}
        step={1}
        value={Math.round(pan * 100)}
        aria-label={`Balance de ${name}`}
        aria-valuetext={balanceText(pan)}
        onChange={(e) => mixTrack(lane, { pan: Number(e.target.value) / 100 })}
        onDoubleClick={() => mixTrack(lane, { pan: 0 })}
      />
      <output className="mixer-value">{balanceText(pan)}</output>
      <Slider
        min={-12}
        max={12}
        step={0.5}
        value={bass}
        aria-label={`Graves de ${name}`}
        aria-valuetext={toneText(bass)}
        onChange={(e) => mixTrack(lane, { bass: Number(e.target.value) })}
        onDoubleClick={() => mixTrack(lane, { bass: 0 })}
      />
      <output className="mixer-value">{toneText(bass)}</output>
      <Slider
        min={-12}
        max={12}
        step={0.5}
        value={treble}
        aria-label={`Agudos de ${name}`}
        aria-valuetext={toneText(treble)}
        onChange={(e) => mixTrack(lane, { treble: Number(e.target.value) })}
        onDoubleClick={() => mixTrack(lane, { treble: 0 })}
      />
      <output className="mixer-value">{toneText(treble)}</output>
      <select value={speaker ?? 'front'} aria-label={`Altavoz de ${name}`} title="Por dónde suena al exportar en 5.1" onChange={(e) => mixTrack(lane, { speaker: speakerOf(e.target.value) ?? 'front' })}>
        {SPEAKERS.map(([id, label]) => (
          <option key={id} value={id}>
            {label}
          </option>
        ))}
      </select>
    </div>
  )
}

/** El volumen de todo el proyecto: con más de 100 % un limitador frena los picos, y al exportar sale igual. */
function Master() {
  const master = useStore((s) => s.master)
  return (
    <div className="mixer-row mixer-master" role="group" aria-label="Maestro">
      <span className="mixer-name" title="Volumen de todo el proyecto">
        Maestro
      </span>
      <Meter lane="master" />
      <span />
      <span />
      <Slider
        min={0}
        max={200}
        step={1}
        value={Math.round(master * 100)}
        aria-label="Volumen del maestro"
        aria-valuetext={`${Math.round(master * 100)} %`}
        onChange={(e) => setMaster(Number(e.target.value) / 100)}
        onDoubleClick={() => setMaster(1)}
      />
      <output className="mixer-value">{Math.round(master * 100)} %</output>
    </div>
  )
}

export function Mixer({ disabled }: { disabled: boolean }) {
  // Dónde cuelga el panel (encima del botón). La barra recorta lo que se sale, así que el panel va en el <body>.
  const [place, setPlace] = useState<{ left: number; bottom: number } | null>(null)
  const open = place !== null
  const box = useRef<HTMLSpanElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const items = useStore((s) => s.items)
  const tracks = useStore((s) => s.tracks)
  const master = useStore((s) => s.master)
  const setOpen = (on: boolean) => {
    if (!on) return setPlace(null)
    const at = box.current!.getBoundingClientRect()
    setPlace({ left: Math.max(8, Math.min(at.left, window.innerWidth - 940)), bottom: window.innerHeight - at.top + 6 })
  }

  // Un clic fuera o Escape lo cierra.
  useEffect(() => {
    if (!open) return
    const out = (e: PointerEvent) => {
      const target = e.target as Node
      if (!box.current!.contains(target) && !panel.current?.contains(target)) setPlace(null)
    }
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setPlace(null)
    window.addEventListener('pointerdown', out)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('pointerdown', out)
      window.removeEventListener('keydown', key)
    }
  }, [open])

  // Los medidores se mueven a mano, sin repintar el panel, mientras está abierto.
  useEffect(() => {
    if (!open) return
    const data = new Float32Array(1024)
    let frame = 0
    const tick = () => {
      frame = requestAnimationFrame(tick)
      const levels = player.laneLevels()
      const meter = player.meter
      let whole = 0
      if (meter) {
        meter.getFloatTimeDomainData(data)
        for (const value of data) whole = Math.max(whole, Math.abs(value))
      }
      for (const bar of panel.current?.querySelectorAll<HTMLElement>('[data-meter]') ?? []) {
        const key = bar.dataset.meter!
        const level = key === 'master' ? whole : (levels.get(Number(key)) ?? 0)
        bar.style.transform = `scaleX(${Math.min(1, level)})`
        bar.dataset.hot = level > 0.97 ? 'true' : 'false'
      }
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [open])

  const lanes = mixerLanes(items, tracks)
  const touched = master !== 1 || Object.values(tracks).some((t) => t.solo || t.volume !== undefined || t.pan !== undefined || t.bass || t.treble || t.speaker)
  return (
    <span className="mixer" ref={box}>
      <button
        className="tool"
        disabled={disabled}
        data-tip="Mezclador: volumen, balance, graves, agudos y solo de cada pista"
        aria-label="Mezclador de audio"
        aria-expanded={open}
        aria-pressed={touched}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setOpen(!open)}
      >
        <SlidersHorizontal size={15} />
      </button>
      {place &&
        createPortal(
          <div className="mixer-panel" role="dialog" aria-label="Mezclador de audio" ref={panel} style={place}>
            <header>
              <strong>Mezclador</strong>
              <small>Doble clic en un deslizador lo devuelve a su sitio.</small>
              <button className="mixer-flag mixer-reset" title="Quitar todos los ajustes del mezclador" aria-label="Restablecer el mezclador" disabled={!touched} onClick={resetMixer}>
                <RotateCcw size={13} />
              </button>
            </header>
            <div className="mixer-head" aria-hidden>
              <span />
              <span />
              <span />
              <span />
              <span>Volumen</span>
              <span />
              <span>Balance</span>
              <span />
              <span>Graves</span>
              <span />
              <span>Agudos</span>
              <span />
              <span>5.1</span>
            </div>
            {lanes.map((lane) => (
              <Row key={lane} lane={lane} tracks={tracks} />
            ))}
            <Master />
          </div>,
          document.body,
        )}
    </span>
  )
}
