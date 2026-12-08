/**
 * El visor del panel derecho de la pantalla «Agente»: reproduce el proyecto que va montando el agente con
 * su propio reproductor (como SourceViewer), sin tocar el del editor. Se pinta igual que en el editor: lo
 * que se ve, los compuestos abiertos, la composición y el sonido mezclado. Los videos que aún no están
 * abiertos en el editor no tienen de dónde leerse y no salen hasta abrir el proyecto.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { Pause, Play } from '../icons'
import { loadFontsIn } from '../media/webfonts'
import { Player } from '../media/player'
import { flatten } from '../model/compound'
import { atResolution, canvasSize, compose } from '../model/compose'
import { pictureTrack, soundTracks } from '../model/connected'
import { isGap } from '../model/gaps'
import { shown } from '../model/shown'
import { duration } from '../model/timeline'
import { TITLE } from '../model/title'
import { ADJUSTMENT } from '../model/fx'
import { player as delEditor, notify, sizeOf, useStore } from '../store'
import { clock } from './format'
import { Slider } from './Slider'
import type { Montaje } from './useMontajeDelAgente'

const preciso = (s: number) => `${clock(Math.floor(s))}.${Math.floor((s % 1) * 10)}`

interface Props {
  hecho: Montaje | null
  etiqueta: string
  /** Lo que dice el hueco cuando aún no hay nada que reproducir. */
  vacio: string
  /** Una imagen de las que miró el agente, elegida en la bitácora: se enseña encima del video. */
  imagen: string | null
  onSoltarImagen: () => void
}

export function AgentVisor({ hecho, etiqueta, vacio, imagen, onSoltarImagen }: Props) {
  const media = useStore((s) => s.media)
  const lienzo = useRef<HTMLCanvasElement>(null)
  const propio = useRef<Player | null>(null)
  const [tiempo, setTiempo] = useState(0)
  const [sonando, setSonando] = useState(false)

  // Un reproductor para toda la vida del visor; lee los archivos que tiene abiertos el editor.
  useEffect(() => {
    const p = new Player((id) => useStore.getState().media[id]?.asset)
    propio.current = p
    p.attach(lienzo.current)
    const quitar = p.subscribe(() => {
      setTiempo(p.time)
      setSonando(p.playing)
    })
    return () => {
      quitar()
      p.dispose()
      propio.current = null
    }
  }, [])

  const escena = useMemo(() => {
    if (!hecho) return null
    const canvas = atResolution(canvasSize(hecho.format, undefined), hecho.resolution)
    const visibles = shown(hecho.clips, hecho.items, hecho.tracks)
    const abiertos = flatten(visibles.clips, visibles.items, hecho.tracks, canvas)
    const { tracks, windows, partners } = compose(abiertos.clips, abiertos.items, canvas, sizeOf(media, canvas), null, hecho.blur)
    const { main, extra } = soundTracks(abiertos.clips, abiertos.items, {
      tracks: abiertos.tracks,
      waveform: (id) => {
        const peaks = media[id]?.peaks
        return peaks && { peaks, offset: media[id].info.videoStart }
      },
    })
    // Lo que sale de un archivo que el editor no tiene abierto: se avisa en vez de dejar un hueco sin explicar.
    const usa = [...hecho.clips, ...hecho.items].filter((c) => !isGap(c) && c.mediaId !== TITLE && c.mediaId !== ADJUSTMENT)
    const faltan = usa.filter((c) => !media[c.mediaId]).length
    return {
      faltan,
      escena: { picture: pictureTrack(abiertos.clips, abiertos.items), tracks, windows, partners, sound: [...main, ...extra], canvas, duration: Math.max(duration(hecho.clips), hecho.total) },
    }
  }, [hecho, media])

  useEffect(() => {
    const p = propio.current
    if (!p || !escena || !hecho) return
    p.setTimeline(escena.escena)
    // Las letras del catálogo que usa se traen antes de pintar los textos.
    void loadFontsIn([hecho.clips.map((c) => [c.title, c.mask, c.inner]), hecho.items.map((i) => [i.title, i.mask, i.inner])])
      .then(() => p.refresh())
      .catch((e: Error) => notify(e.message, { kind: 'error', key: 'font' }))
  }, [escena, hecho])

  const total = escena?.escena.duration ?? 0
  // Al elegir una imagen, el video se queda quieto debajo.
  useEffect(() => {
    if (imagen) propio.current?.pause()
  }, [imagen])

  const alternar = () => {
    // Que no suenen dos a la vez: el del editor se para al darle aquí.
    delEditor.pause()
    propio.current?.toggle()
  }

  return (
    <section className="agente-tarjeta agente-visor" aria-label={etiqueta} data-con-video={Boolean(escena) || undefined}>
      <span className="agente-etiqueta">{imagen ? 'Lo que miró' : etiqueta}</span>
      {imagen && escena && (
        <button className="agente-visor-volver" onClick={onSoltarImagen}>
          <Play size={12} aria-hidden /> Ver el video
        </button>
      )}
      <div className="agente-visor-pantalla" hidden={!escena && !imagen}>
        <canvas ref={lienzo} hidden={!escena || Boolean(imagen)} aria-label="Vista del proyecto del agente" />
        {imagen && <img src={imagen} alt="Lo que miró el agente" />}
      </div>
      {!escena && !imagen && <div className="agente-hoja">{vacio}</div>}
      {escena && !imagen && (
        <div className="agente-visor-barra">
          <button className="icon" onClick={alternar} aria-label={sonando ? 'Pausar' : 'Reproducir'} title={sonando ? 'Pausar (espacio)' : 'Reproducir (espacio)'}>
            {sonando ? <Pause size={16} /> : <Play size={16} />}
          </button>
          <Slider id="agente-visor-tiempo" min={0} max={total || 1} step={0.01} value={Math.min(tiempo, total)} onChange={(e) => propio.current?.seek(Number(e.target.value))} />
          <span className="agente-visor-reloj">
            {preciso(tiempo)} / {preciso(total)}
          </span>
        </div>
      )}
      {escena && !imagen && escena.faltan > 0 && <p className="agente-visor-nota">{escena.faltan === 1 ? 'Un archivo' : `${escena.faltan} archivos`} se ve al abrirlo en el editor</p>}
    </section>
  )
}
