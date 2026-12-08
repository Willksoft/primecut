/**
 * El timeline de la pantalla «Agente»: el proyecto que va montando, dibujado igual que el timeline del editor
 * (timelineDraw.ts), con las mismas pistas, clips, miniaturas, ondas y nombres, y todo el video a lo ancho. Es para
 * mirar: no se arrastra ni se elige nada; lo que hace el agente se toca en el editor.
 */
import { useEffect, useMemo, useRef } from 'react'
import { onThumbnail } from '../media/shared'
import { esSonido } from '../model/agente'
import { atResolution, canvasSize } from '../model/compose'
import { isBase, isGap } from '../model/gaps'
import { useStore } from '../store'
import { useTheme } from '../theme'
import { fittedView } from '../timelineView'
import { drawTimeline, fitCanvas, layout, type TimelineScene } from './timelineDraw'
import { TrackButtons } from './TrackButtons'
import { useMontajeDelAgente } from './useMontajeDelAgente'

const nombreDe = (ruta: string) => ruta.split(/[\\/]/).pop() ?? ruta

/** Sin proyecto que enseñar: el timeline vacío del editor. */
const VACIO: TimelineScene = {
  clips: [],
  items: [],
  rows: layout([]),
  tracks: {},
  markers: [],
  selection: new Set(),
  markIn: null,
  markOut: null,
  frame: { width: 1920, height: 1080 },
  media: () => undefined,
}

export function AgentTimeline() {
  const media = useStore((s) => s.media)
  const dark = useTheme((s) => s.dark)
  const hecho = useMontajeDelAgente()
  const proyecto = useMemo(() => {
    if (!hecho) return null
    const escena: TimelineScene = {
      clips: hecho.clips,
      items: hecho.items,
      rows: layout(hecho.items),
      tracks: hecho.tracks,
      markers: hecho.markers,
      selection: new Set(),
      markIn: null,
      markOut: null,
      frame: atResolution(canvasSize(hecho.format, undefined), hecho.resolution),
      media: (id) => media[id],
      nameOf: (id) => (media[id] ? undefined : nombreDe(id)),
      audioOnly: esSonido,
    }
    return { escena, total: hecho.total }
  }, [hecho, media])
  const escena = proyecto?.escena ?? VACIO
  const capas = escena.items.length + escena.clips.filter((c) => !isBase(c) && !isGap(c)).length
  const lienzo = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = lienzo.current
    const g = canvas?.getContext('2d')
    if (!canvas || !g) return
    let cuadro = 0
    const dibujar = () => {
      const { width, height } = fitCanvas(canvas, g)
      drawTimeline(g, height, escena, fittedView(width, proyecto?.total ?? 10), dark)
    }
    const pedir = () => {
      cancelAnimationFrame(cuadro)
      cuadro = requestAnimationFrame(dibujar)
    }
    pedir()
    const observador = new ResizeObserver(pedir)
    observador.observe(canvas)
    const sinMiniaturas = onThumbnail(pedir)
    // Con la letra de la interfaz ya cargada, los nombres salen con ella.
    document.fonts.ready.then(pedir).catch((error: unknown) => console.warn('El timeline del agente sigue con la letra del sistema', error))
    return () => {
      cancelAnimationFrame(cuadro)
      observador.disconnect()
      sinMiniaturas()
    }
  }, [escena, proyecto, dark])

  return (
    <section className="agente-tarjeta agente-tl" aria-label="El proyecto del agente" data-capas={capas}>
      <div className="agente-timeline">
        <canvas ref={lienzo} style={{ height: escena.rows.height }} aria-label={`Timeline del proyecto del agente, solo para mirar: ${capas} capas`} />
        <TrackButtons items={escena.items} tracks={escena.tracks} soloVer />
      </div>
    </section>
  )
}
