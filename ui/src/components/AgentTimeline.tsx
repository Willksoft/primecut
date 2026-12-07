/**
 * El timeline de la pantalla «Agente»: el proyecto que va montando, dibujado igual que el timeline del editor
 * (timelineDraw.ts), con las mismas pistas, clips, miniaturas, ondas y nombres, y todo el video a lo ancho. Es para
 * mirar: no se arrastra ni se elige nada; lo que hace el agente se toca en el editor.
 */
import { useEffect, useMemo, useRef } from 'react'
import { useVista } from '../agente'
import { onThumbnail } from '../media/shared'
import { esSonido, montaje } from '../model/agente'
import { atResolution, canvasSize } from '../model/compose'
import { isBase, isGap } from '../model/gaps'
import { projectData, useStore } from '../store'
import { useTheme } from '../theme'
import { fittedView } from '../timelineView'
import { drawTimeline, fitCanvas, layout, type TimelineScene } from './timelineDraw'
import { TrackButtons } from './TrackButtons'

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
  const { datos: suyos, proyectoId, conversacion } = useVista()
  const abierto = useStore((s) => s.projectId)
  const items = useStore((s) => s.items)
  const media = useStore((s) => s.media)
  const order = useStore((s) => s.order)
  const dark = useTheme((s) => s.dark)
  // Antes de que entregue nada, el proyecto sobre el que va a trabajar, si es el abierto.
  const datos = useMemo(() => {
    void items // se vuelve a leer cuando cambia el proyecto abierto
    return suyos ?? (proyectoId && proyectoId === abierto && !conversacion?.turnos.length ? projectData() : null)
  }, [suyos, proyectoId, abierto, conversacion, items])
  const proyecto = useMemo(() => {
    // Los archivos que ya están abiertos se reconocen por la ruta: así se ven sus imágenes y sus ondas.
    const porRuta = new Map(order.flatMap((id) => (media[id]?.info.path ? [[media[id].info.path.toLowerCase(), id] as const] : [])))
    const hecho = datos ? montaje(datos, (ruta) => porRuta.get(ruta.toLowerCase()) ?? ruta) : null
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
  }, [datos, media, order])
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
