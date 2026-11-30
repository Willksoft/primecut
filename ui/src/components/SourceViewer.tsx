import { Pause, Play, X } from 'lucide-react'
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Player } from '../media/player'
import { geometry } from '../model/compose'
import { useFarewell } from '../farewell'
import { appendMedia, connectMedia, player as timeline, setMarks, useStore } from '../store'
import { clock } from './format'
import { Slider } from './Slider'

const precise = (seconds: number) => `${clock(Math.floor(seconds))}.${Math.floor((seconds % 1) * 10)}`

/** Revisa un archivo de la biblioteca y marca el trozo que interesa antes de añadirlo. */
export function SourceViewer({ id }: { id: string }) {
  const media = useStore((s) => s.media[id])
  const dialog = useRef<HTMLDialogElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const player = useRef<Player | null>(null)
  const [time, setTime] = useState(0)
  const [playing, setPlaying] = useState(false)

  const asset = media?.asset
  const total = asset?.media.duration ?? 0
  const [from, to] = media?.marks ?? [0, total]
  const close = () => useStore.setState({ dialog: null })

  useFarewell(dialog)
  useEffect(() => {
    if (!asset) return
    dialog.current!.showModal()
    timeline.pause()
    const own = new Player(() => asset)
    player.current = own
    const size = { width: asset.media.width || 1280, height: asset.media.height || 720 }
    const whole = { mediaId: id, from: 0, to: total, at: 0 }
    own.attach(canvas.current)
    own.setTimeline({
      picture: [{ ...whole, volume: 1 }],
      tracks: asset.media.videoConfig ? [[{ ...whole, clipId: 0, geometry: geometry(size, size), plain: true }]] : [],
      sound: [{ ...whole, volume: 1 }],
      canvas: size,
      duration: total,
    })
    const unsubscribe = own.subscribe(() => {
      setTime(own.time)
      setPlaying(own.playing)
    })
    own.seek(media.marks?.[0] ?? 0)
    return () => {
      unsubscribe()
      own.dispose()
      player.current = null
    }
    // Solo al abrir: las marcas no deben reiniciar la reproducción.
  }, [id, asset])

  if (!asset) return null

  const mark = (edge: 0 | 1) => {
    const at = player.current!.time
    const next: [number, number] = edge === 0 ? [at, to > at + 0.1 ? to : total] : [from < at - 0.1 ? from : 0, at]
    if (next[1] - next[0] > 0.05) setMarks(id, next)
  }

  const keys = (e: KeyboardEvent) => {
    const own = player.current
    if (!own) return
    const key = e.key.toLowerCase()
    if (key === ' ') own.toggle()
    else if (key === 'i') mark(0)
    else if (key === 'o') mark(1)
    else if (key === 'arrowleft') own.step(e.shiftKey ? -10 : -1)
    else if (key === 'arrowright') own.step(e.shiftKey ? 10 : 1)
    else return
    e.preventDefault()
  }

  const add = (connected: boolean) => {
    close()
    if (connected) connectMedia(id)
    else appendMedia(id)
  }

  return (
    <dialog ref={dialog} className="sheet glass wide source" aria-label={`Revisar ${media.info.name}`} onClose={close} onKeyDown={keys}>
      <div className="sheet-title">
        <h2>{media.info.name}</h2>
        <button type="button" className="icon" onClick={close} aria-label="Cerrar">
          <X size={15} />
        </button>
      </div>
      <canvas ref={canvas} className="source-view" hidden={!asset.media.videoConfig} />
      <div className="source-bar">
        <button type="button" className="icon" onClick={() => player.current?.toggle()} aria-label="Reproducir o pausar">
          {playing ? <Pause size={16} /> : <Play size={16} />}
        </button>
        <div className="source-range">
          <i style={{ left: `${(from / total) * 100}%`, width: `${((to - from) / total) * 100}%` }} />
          <Slider id="source-time" min={0} max={total} step={0.01} value={time} onChange={(e) => player.current?.seek(Number(e.target.value))} />
        </div>
        <span>{precise(time)}</span>
      </div>
      <footer>
        <div className="sheet-aside">
          Elegido: {precise(from)} – {precise(to)} ({precise(to - from)})
        </div>
        <button type="button" className="secondary" onClick={() => mark(0)} title="Tecla I">
          Entrada (I)
        </button>
        <button type="button" className="secondary" onClick={() => mark(1)} title="Tecla O">
          Salida (O)
        </button>
        <button type="button" className="secondary" onClick={() => setMarks(id, undefined)} disabled={!media.marks}>
          Todo
        </button>
        <button type="button" className="secondary" onClick={() => add(true)}>
          Conectar en el cursor
        </button>
        <button type="button" className="primary" onClick={() => add(false)}>
          Añadir al final
        </button>
      </footer>
    </dialog>
  )
}
