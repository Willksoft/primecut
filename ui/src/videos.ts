/**
 * Los videos de los espacios. Un espacio (quién lo ve) tiene proyectos (un cliente, una campaña), un proyecto tiene carpetas
 * y en ellas van los videos: los mismos .primecut del inicio. En el código y en Drive el proyecto es un «tablero» y cada video
 * suyo, una «tarjeta»: guarda en qué estado va, para quién es y lo que se comenta.
 */
import { compartirProyecto, unirmeAlProyecto, useCompartido } from './compartido'
import { cerrarTableros } from './espacios'
import { codigoDe } from './model/nube'
import { cambiarTarjeta, crearTarjeta, type Tarjeta } from './model/tablero'
import { abrirInvitacion, avisar, tocar, useNube } from './nube'
import type { Vinculo } from './nubeApi'
import type { ProjectSummary } from './platform'
import { createProject, leaveProject } from './projectFiles'
import { ask, notify, openStored, refreshProjects, useStore } from './store'

/** Su .primecut en este equipo: con su id o, si lo compartió otra persona, con la misma carpeta de Drive. */
export function proyectoAqui(proyecto: Tarjeta['proyecto'], proyectos: ProjectSummary[], vinculos: Record<string, Vinculo>): ProjectSummary | undefined {
  if (!proyecto) return undefined
  const codigo = (id: string) => vinculos[id] && codigoDe(vinculos[id].enlace.carpeta, vinculos[id].enlace.archivo)
  return proyectos.find((p) => p.id === proyecto.id) ?? (proyecto.codigo ? proyectos.find((p) => codigo(p.id) === proyecto.codigo) : undefined)
}

/** Un video nuevo en un proyecto; con `p`, uno que ya existe en este equipo. */
export function anadirVideo(tablero: string, estado: string, carpeta: string, titulo: string, p?: ProjectSummary): void {
  const v = p && useCompartido.getState().vinculos[p.id]
  tocar(tablero, (doc, quien, en) => {
    const nueva = crearTarjeta(doc, estado, titulo, quien, en, carpeta)
    if (!p) return nueva.doc
    return cambiarTarjeta(nueva.doc, nueva.id, { proyecto: { id: p.id, nombre: p.name, ...(v ? { codigo: codigoDe(v.enlace.carpeta, v.enlace.archivo) } : {}) } }, quien, en)
  })
}

/** Lo abre en el editor. Si aún no se ha empezado, lo crea con su nombre; si es de otra persona del equipo, lo trae. */
export async function abrirProyecto(tablero: string, { id, titulo, proyecto }: Tarjeta): Promise<void> {
  try {
    const enlace = useNube.getState().tableros[tablero]?.enlace
    const aqui = proyectoAqui(proyecto, useStore.getState().projects, useCompartido.getState().vinculos)
    if (aqui) {
      if (!(await leaveProject())) return
      cerrarTableros()
      return await openStored(aqui.id)
    }
    if (proyecto?.codigo) {
      const { doc, enlace: suyo } = await abrirInvitacion(proyecto.codigo)
      await unirmeAlProyecto(doc, enlace?.espacio ? { ...suyo, espacio: enlace.espacio } : suyo)
      return cerrarTableros()
    }
    if (proyecto && enlace) return notify('Ese video está en el equipo de otra persona. Pide que lo comparta contigo.', { key: 'nube' })
    if (!(await createProject(titulo))) return
    const { projectId } = useStore.getState()
    if (projectId) tocar(tablero, (doc, quien, en) => cambiarTarjeta(doc, id, { proyecto: { id: projectId, nombre: titulo } }, quien, en))
    cerrarTableros()
    await refreshProjects()
  } catch (e) {
    avisar(e)
  }
}

/** Sube un video de este equipo al proyecto compartido: los demás lo abren desde él. */
export async function subirProyecto(tablero: string, { id, name }: ProjectSummary): Promise<void> {
  const si = await ask({ title: `¿Compartir «${name}»?`, text: 'El video y sus archivos se suben a Google Drive y los ve quien entra en el proyecto.', action: 'Compartir' })
  if (!si || !(await leaveProject())) return
  cerrarTableros()
  await openStored(id)
  useNube.setState({ dialogo: { clase: 'proyecto', id } })
  await compartirProyecto(tablero).catch(avisar)
}
