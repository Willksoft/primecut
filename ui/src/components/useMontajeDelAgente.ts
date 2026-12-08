/**
 * El proyecto que va montando el agente, listo para enseñar: lo usan el timeline (AgentTimeline) y el
 * reproductor (AgentVisor) del panel derecho. Los archivos que ya están abiertos en el editor se
 * reconocen por la ruta, así se ven sus imágenes, sus ondas y su video.
 */
import { useMemo } from 'react'
import { useVista } from '../agente'
import { montaje } from '../model/agente'
import { projectData, useStore } from '../store'

export type Montaje = NonNullable<ReturnType<typeof montaje>>

export function useMontajeDelAgente(): Montaje | null {
  const { datos: suyos, proyectoId, conversacion } = useVista()
  const abierto = useStore((s) => s.projectId)
  const items = useStore((s) => s.items)
  const media = useStore((s) => s.media)
  const order = useStore((s) => s.order)
  // Antes de que entregue nada, el proyecto sobre el que va a trabajar, si es el abierto.
  const datos = useMemo(() => {
    void items // se vuelve a leer cuando cambia el proyecto abierto
    return suyos ?? (proyectoId && proyectoId === abierto && !conversacion?.turnos.length ? projectData() : null)
  }, [suyos, proyectoId, abierto, conversacion, items])
  return useMemo(() => {
    const porRuta = new Map(order.flatMap((id) => (media[id]?.info.path ? [[media[id].info.path.toLowerCase(), id] as const] : [])))
    return datos ? montaje(datos, (ruta) => porRuta.get(ruta.toLowerCase()) ?? ruta) : null
  }, [datos, media, order])
}
