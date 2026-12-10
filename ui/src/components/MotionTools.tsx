/** Lo que se calcula mirando el video: estabilizar, seguir algo y reencuadrar. */
import { Blend, Crosshair, Grid2x2, Smartphone } from '../icons'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { ADJUSTMENT } from '../model/fx'
import type { Clip } from '../model/timeline'
import { applySteady, changeClips, followTracked, player, reframeVertical, startFollow, useStore } from '../store'
import { boxToMask, canFollowMask, coverZone, followMask, followSurface } from '../trackTools'
import { Slider } from './Slider'

const STRENGTHS = [
  [0, 'No'],
  [10, 'Suave'],
  [30, 'Normal'],
  [60, 'Fuerte'],
] as const

/** Quita el temblor y endereza lo que el sensor inclina. Se hace una copia del video. */
export function SteadySection({ clip }: { clip: Clip }) {
  const done = clip.steady
  const [smoothing, setSmoothing] = useState(done?.smoothing ?? 30)
  const [shutter, setShutter] = useState(done?.shutter ?? 0)
  const [busy, setBusy] = useState(false)
  const run = async (s: number, r: number) => {
    setBusy(true)
    try {
      await applySteady(s, r)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="section-body">
      <label className="row switch">
        <span>Estabilizar</span>
        <select value={smoothing} onChange={(e) => setSmoothing(Number(e.target.value))} aria-label="Fuerza de la estabilización">
          {STRENGTHS.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <div className="volume">
        <label htmlFor="shutter">
          Corregir obturador <span>{`${shutter} %`}</span>
        </label>
        <Slider id="shutter" min={0} max={100} step={5} value={shutter} onChange={(e) => setShutter(Number(e.target.value))} />
      </div>
      <button className="secondary" disabled={busy || (!done && !smoothing && !shutter)} onClick={() => void run(smoothing, shutter)}>
        {busy ? 'Analizando…' : 'Aplicar'}
      </button>
      {done && (
        <button className="link" disabled={busy} onClick={() => void run(0, 0)}>
          Video original
        </button>
      )}
      <p className="note">
        Estabilizar acerca un poco la imagen para no enseñar bordes. El obturador corrige lo que se ve inclinado al mover la cámara de lado
        (frecuente con el celular). Tarda según lo que dure el video.
      </p>
    </div>
  )
}

/** Un texto, sticker o imagen que va pegado a algo que se mueve en el video de abajo. */
export function FollowSection({ clip }: { clip: Clip }) {
  const marking = useStore((s) => s.trackBox?.id === clip.id)
  const [busy, setBusy] = useState(false)
  const run = async () => {
    setBusy(true)
    try {
      await followTracked()
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="section-body">
      <h3 className="panel-title">Seguimiento de movimiento</h3>
      {marking ? (
        <>
          <p className="note">Mueve el recuadro sobre lo que quieres seguir y ajústalo desde su esquina.</p>
          <button className="primary" disabled={busy} onClick={() => void run()}>
            {busy ? 'Siguiendo…' : 'Seguir desde aquí'}
          </button>
          <button className="link" disabled={busy} onClick={() => useStore.setState({ trackBox: null })}>
            Cancelar
          </button>
        </>
      ) : (
        <>
          <p className="note">Pon el cursor donde empieza, y esto se moverá junto con lo que elijas del video.</p>
          <button className="secondary" onClick={() => startFollow(clip.id)}>
            <Crosshair size={13} /> Seguir algo del video
          </button>
        </>
      )}
    </div>
  )
}

/** Tapa una cara, una matrícula o lo que se marque, y lo sigue. */
export function CoverSection() {
  return (
    <div className="section-body">
      <p className="note">Tapa una cara, una matrícula o lo que marques desde el cursor, y lo sigue mientras se mueve.</p>
      <div className="fx-actions">
        <button className="secondary" onClick={() => coverZone('blur')}>
          <Blend size={13} /> Desenfocar
        </button>
        <button className="secondary" onClick={() => coverZone('pixelate')}>
          <Grid2x2 size={13} /> Pixelar
        </button>
      </div>
    </div>
  )
}

/** Que la máscara vaya con lo que tiene dentro; en una zona tapada, además, el recuadro para colocarla. */
export function MaskFollow({ clip }: { clip: Clip }) {
  const marking = useStore((s) => s.trackBox?.id === clip.id)
  const [busy, setBusy] = useState(false)
  if (!canFollowMask(clip)) return null
  const run = async () => {
    setBusy(true)
    try {
      await followMask(clip.id)
    } finally {
      setBusy(false)
    }
  }
  const mask = clip.mask!
  const place = () => {
    player.pause()
    useStore.setState({ trackBox: marking ? null : { id: clip.id, x: mask.x, y: mask.y, width: mask.width, height: mask.height } })
  }
  return (
    <>
      <div className="fx-actions">
        {clip.mediaId === ADJUSTMENT && (
          <button className="secondary" aria-pressed={marking} disabled={busy} onClick={place}>
            {marking ? 'Listo' : 'Colocar'}
          </button>
        )}
        <button className={clip.mediaId === ADJUSTMENT ? 'primary' : 'secondary'} disabled={busy} onClick={() => void run()}>
          <Crosshair size={13} /> {busy ? 'Siguiendo…' : 'Seguir'}
        </button>
      </div>
      {clip.maskKeys && (
        <button className="link" disabled={busy} onClick={() => changeClips(new Set([clip.id]), (c) => ({ ...c, maskKeys: undefined }))}>
          Dejarla quieta
        </button>
      )}
      <p className="note">Desde el cursor, la máscara va con lo que tiene dentro.</p>
    </>
  )
}

/** La imagen se queda pegada a una pantalla o un cartel aunque se mueva la cámara. */
export function SurfaceFollow({ clip }: { clip: Clip }) {
  const [busy, setBusy] = useState(false)
  const run = async () => {
    setBusy(true)
    try {
      await followSurface(clip.id)
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <button className="secondary" disabled={busy} onClick={() => void run()}>
        <Crosshair size={13} /> {busy ? 'Siguiendo…' : 'Seguir la superficie'}
      </button>
      <p className="note">Coloca las cuatro esquinas sobre la pantalla o el cartel, con el cursor donde empieza, y se queda pegada.</p>
    </>
  )
}

export function ReframeSection() {
  const [busy, setBusy] = useState(false)
  const run = async () => {
    setBusy(true)
    try {
      await reframeVertical()
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="section-body">
      <p className="note">
        Pasa el proyecto a vertical y mueve el encuadre de cada video para que lo importante quede dentro. Después puedes retocar las claves.
      </p>
      <button className="secondary" disabled={busy} onClick={() => void run()}>
        <Smartphone size={13} /> {busy ? 'Analizando…' : 'Reencuadrar a 9:16'}
      </button>
    </div>
  )
}

/** El recuadro que se pone sobre el video para decir qué seguir. */
export function TrackBox() {
  const box = useStore((s) => (s.trackBox && s.selection.includes(s.trackBox.id) ? s.trackBox : null))
  const [, redraw] = useState(0)
  const root = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; y: number; size: boolean } | null>(null)

  useEffect(() => {
    if (!box) return
    const update = () => redraw((n) => n + 1)
    update()
    const stop = player.subscribe(update)
    window.addEventListener('resize', update)
    return () => {
      stop()
      window.removeEventListener('resize', update)
    }
  }, [box])

  if (!box) return null
  const stage = root.current?.parentElement
  const canvas = stage?.querySelector('canvas')
  let style = { left: 0, top: 0, width: 0, height: 0 }
  if (stage && canvas) {
    const outer = stage.getBoundingClientRect()
    const inner = canvas.getBoundingClientRect()
    style = {
      left: inner.left - outer.left + (box.x - box.width / 2) * inner.width,
      top: inner.top - outer.top + (box.y - box.height / 2) * inner.height,
      width: box.width * inner.width,
      height: box.height * inner.height,
    }
  }
  const events = (size: boolean) => ({
    onPointerDown(e: PointerEvent<HTMLElement>) {
      e.preventDefault()
      e.stopPropagation()
      e.currentTarget.setPointerCapture(e.pointerId)
      drag.current = { x: e.clientX, y: e.clientY, size }
    },
    onPointerMove(e: PointerEvent<HTMLElement>) {
      const current = drag.current
      const inner = canvas?.getBoundingClientRect()
      const now = useStore.getState().trackBox
      if (!current || !inner || !now) return
      e.stopPropagation()
      const dx = (e.clientX - current.x) / inner.width
      const dy = (e.clientY - current.y) / inner.height
      const clamp = (v: number, least: number, most: number) => Math.max(least, Math.min(most, v))
      useStore.setState({
        trackBox: current.size
          ? { ...now, width: clamp(now.width + dx * 2, 0.03, 0.5), height: clamp(now.height + dy * 2, 0.03, 0.5) }
          : { ...now, x: clamp(now.x + dx, 0, 1), y: clamp(now.y + dy, 0, 1) },
      })
      current.x = e.clientX
      current.y = e.clientY
    },
    onPointerUp(e: PointerEvent<HTMLElement>) {
      e.stopPropagation()
      if (!drag.current) return
      drag.current = null
      boxToMask()
    },
  })

  return (
    <div ref={root} className="track-box">
      <div style={style} aria-label="Lo que se va a seguir" {...events(false)}>
        <button aria-label="Cambiar el tamaño del recuadro" title="Cambiar el tamaño" {...events(true)} />
      </div>
    </div>
  )
}
