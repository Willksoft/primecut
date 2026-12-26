/**
 * Un proyecto a la vista: sus carpetas y las portadas de sus videos. Pulsar un video lo abre en el editor, como en el inicio, y
 * los tres puntos abren su menú: datos, nombre, duplicar, mover o quitar. Las columnas por estado son la otra vista (Tableros.tsx).
 */
import { useState, type DragEvent } from 'react'
import { useCompartido } from '../compartido'
import { Copy, Ellipsis, Film, Folder, Info, Pencil, Play, Trash2 } from '../icons'
import { cambiarTarjeta, crearCarpeta, guardarEn, moverTarjeta, type Carpeta, type Estado, type Tarjeta } from '../model/tablero'
import { tocar } from '../nube'
import type { ProjectSummary } from '../platform'
import { useStore } from '../store'
import { abrirProyecto, anadirVideo, duplicarVideo, proyectoAqui, quitarVideo } from '../videos'
import { Anadir } from './Anadir'
import { DatosVideo } from './DatosVideo'
import { MenuButton, type MenuItem } from './ModuleHeader'
import { PedirNombre } from './PedirNombre'

const VIDEO = 'application/x-tarjeta'

/** Un video que se arrastra: a una carpeta o, en las columnas, a otro estado. */
export const arrastrar = (tarjeta: string) => (e: DragEvent) => {
  e.dataTransfer.setData(VIDEO, tarjeta)
  e.dataTransfer.effectAllowed = 'move'
}

/** Para soltar un video encima de una carpeta y que entre en ella. */
export function useSoltar(tablero: string, carpeta: string, fija: boolean) {
  const [encima, setEncima] = useState(false)
  return {
    'data-encima': encima,
    onDragOver: (e: DragEvent) => {
      if (fija || !e.dataTransfer.types.includes(VIDEO)) return
      e.preventDefault()
      e.dataTransfer.dropEffect = 'move'
      setEncima(true)
    },
    onDragLeave: () => setEncima(false),
    onDrop: (e: DragEvent) => {
      const video = e.dataTransfer.getData(VIDEO)
      setEncima(false)
      if (fija || !video) return
      e.preventDefault()
      e.stopPropagation()
      tocar(tablero, (doc, quien, en) => guardarEn(doc, video, carpeta, quien, en))
    },
  }
}

function FichaCarpeta({ id, carpeta, fija, onAbrir }: { id: string; carpeta: Carpeta; fija: boolean; onAbrir: () => void }) {
  const soltar = useSoltar(id, carpeta.id, fija)
  return (
    <button className="carpeta-ficha" onClick={onAbrir} title={carpeta.nombre} {...soltar}>
      <Folder size={18} aria-hidden /> <span translate="no">{carpeta.nombre}</span>
      {carpeta.cuantas > 0 && <small>{carpeta.cuantas}</small>}
    </button>
  )
}

function FichaVideo({ id, tarjeta, estado, estados, carpetas, elegida, fija, onDatos }: { id: string; tarjeta: Tarjeta; estado: Estado; estados: Estado[]; carpetas: Carpeta[]; elegida: boolean; fija: boolean; onDatos: () => void }) {
  const proyectos = useStore((s) => s.projects)
  const vinculos = useCompartido((s) => s.vinculos)
  const portada = proyectoAqui(tarjeta.proyecto, proyectos, vinculos)?.thumbnail
  const empezado = Boolean(tarjeta.proyecto)
  const [nombrando, setNombrando] = useState(false)
  const pasar = (carpeta: string) => () => tocar(id, (doc, quien, en) => guardarEn(doc, tarjeta.id, carpeta, quien, en))
  const opciones: MenuItem[] = [
    { id: 'abrir', label: empezado ? 'Abrir en el editor' : 'Empezar a editar', icon: <Play size={15} />, disabled: fija && !empezado, run: () => void abrirProyecto(id, tarjeta) },
    { id: 'datos', label: 'Detalles', icon: <Info size={15} />, run: onDatos },
  ]
  if (!fija) {
    opciones.push(
      { id: 'nombre', label: 'Cambiar nombre', icon: <Pencil size={15} />, run: () => setNombrando(true) },
      { id: 'duplicar', label: 'Duplicar', icon: <Copy size={15} />, run: () => void duplicarVideo(id, tarjeta) },
      { id: 'quitar', label: 'Quitar del proyecto', icon: <Trash2 size={15} />, run: () => void quitarVideo(id, tarjeta) },
      ...carpetas.filter((c) => c.id !== tarjeta.carpeta).map((c): MenuItem => ({ id: c.id, label: c.nombre, group: 'Mover a la carpeta', icon: <Folder size={15} />, run: pasar(c.id) })),
      ...(tarjeta.carpeta ? [{ id: 'fuera', label: 'Fuera de carpetas', group: 'Mover a la carpeta', icon: <Folder size={15} />, run: pasar('') }] : []),
    )
  }
  return (
    <article className="video-ficha" data-id={tarjeta.id} data-elegida={elegida} draggable={!fija} onDragStart={arrastrar(tarjeta.id)}>
      <button className="video-portada" onClick={() => (empezado || !fija ? void abrirProyecto(id, tarjeta) : onDatos())} title={empezado ? 'Abrir en el editor' : 'Empezar a editar'} aria-label={tarjeta.titulo} translate="no">
        {portada ? <img src={portada} alt="" loading="lazy" draggable={false} /> : <Film size={26} aria-hidden />}
      </button>
      <header>
        <strong translate="no" title={tarjeta.titulo}>
          {tarjeta.titulo}
        </strong>
        <MenuButton compact label={`Opciones de ${tarjeta.titulo}`} title="Opciones" icon={<Ellipsis size={16} />} items={opciones} />
      </header>
      {nombrando && <PedirNombre valor={tarjeta.titulo} onListo={(titulo) => tocar(id, (doc, quien, en) => cambiarTarjeta(doc, tarjeta.id, { titulo }, quien, en))} onClose={() => setNombrando(false)} />}
      <div className="video-datos">
        <label className="video-estado">
          <i style={{ background: estado.color }} aria-hidden />
          <select value={estado.id} disabled={fija} aria-label="Estado" onChange={(e) => tocar(id, (doc, quien, en) => moverTarjeta(doc, tarjeta.id, e.target.value, null, quien, en))}>
            {estados.map((e) => (
              <option key={e.id} value={e.id} translate="no">
                {e.nombre}
              </option>
            ))}
          </select>
        </label>
        <DatosVideo tarjeta={tarjeta} />
      </div>
    </article>
  )
}

interface Vista {
  id: string
  estados: Estado[]
  carpetas: Carpeta[]
  /** La que se ve; vacío, el proyecto entero. */
  carpeta: string
  /** Se está buscando: salen los videos de todas las carpetas. */
  filtrando: boolean
  libres: ProjectSummary[]
  elegida: string | null
  fija: boolean
  onCarpeta: (id: string) => void
  onDatos: (tarjeta: string) => void
}

export function Cuadricula({ id, estados, carpetas, carpeta, filtrando, libres, elegida, fija, onCarpeta, onDatos }: Vista) {
  // En el proyecto entero salen sus carpetas y lo que va suelto; lo guardado se ve al entrar en la suya.
  const videos = estados.flatMap((estado) => estado.tarjetas.filter((t) => carpeta || filtrando || !t.carpeta).map((tarjeta) => ({ estado, tarjeta })))
  const enElProyecto = !carpeta && !filtrando
  return (
    <div className="cuadricula">
      {enElProyecto && (carpetas.length > 0 || !fija) && (
        <div className="carpetas-fichas">
          {carpetas.map((c) => (
            <FichaCarpeta key={c.id} id={id} carpeta={c} fija={fija} onAbrir={() => onCarpeta(c.id)} />
          ))}
          {!fija && <Anadir uno className="carpeta-ficha carpeta-nueva" texto="Nueva carpeta" sitio="Nombre de la carpeta" onNuevo={(nombre) => tocar(id, (doc, quien, en) => crearCarpeta(doc, nombre, quien, en).doc)} />}
        </div>
      )}
      <div className="videos-fichas">
        {!fija && !filtrando && (
          <div className="video-anadir">
            <Anadir className="video-nuevo" texto="Añadir video" sitio="Nombre del video" ya={libres} onNuevo={(titulo, p) => anadirVideo(id, estados[0].id, carpeta, titulo, p)} />
          </div>
        )}
        {videos.map(({ estado, tarjeta }) => (
          <FichaVideo key={tarjeta.id} id={id} tarjeta={tarjeta} estado={estado} estados={estados} carpetas={carpetas} elegida={tarjeta.id === elegida} fija={fija} onDatos={() => onDatos(tarjeta.id)} />
        ))}
      </div>
      {filtrando && !videos.length && <p className="cuadricula-nada">Ningún video</p>}
    </div>
  )
}
