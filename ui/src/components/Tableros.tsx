/**
 * Los espacios. Un espacio (quién lo ve) tiene proyectos, un proyecto tiene carpetas y en ellas van los videos, que pasan de
 * un estado a otro. Funcionan sin cuenta; compartidos, llevan los cambios de todos y quién los hizo.
 */
import { useEffect, useRef, useState, type DragEvent } from 'react'
import { useCompartido } from '../compartido'
import { cerrarTableros, crearTablero, renombrarTablero } from '../espacios'
import { ArrowLeft, ArrowRight, Briefcase, Check, ChevronRight, Columns3, Ellipsis, FileText, Film, Folder, Grid2x2, RefreshCw, Search, Trash2, Users, X } from '../icons'
import { nombreDe } from '../model/nube'
import {
  atrasadas,
  cambiarEstado,
  carpetasDe,
  COLORES,
  crearEstado,
  estadosDe,
  filtrar,
  moverEstado,
  moverTarjeta,
  quitarEstado,
  renombrarCarpeta,
  type Estado,
  type Tarjeta,
} from '../model/tablero'
import { tocar, useNube, verTablero } from '../nube'
import type { ProjectSummary } from '../platform'
import { ask, useStore } from '../store'
import { anadirVideo, proyectoAqui } from '../videos'
import { Anadir } from './Anadir'
import { Historial } from './Compartir'
import { arrastrar, Cuadricula } from './Cuadricula'
import { DatosVideo, hoy } from './DatosVideo'
import { ListaTableros, useCerrarFuera, usePersonasDe } from './ListaTableros'
import { Detalle, EnSuSitio } from './TarjetaDetalle'

/** `carpeta`: el nombre de la suya, si se están viendo todas. */
function Ficha({ tarjeta, carpeta, elegida, fija, onAbrir }: { tarjeta: Tarjeta; carpeta?: string; elegida: boolean; fija: boolean; onAbrir: () => void }) {
  const proyectos = useStore((s) => s.projects)
  const vinculos = useCompartido((s) => s.vinculos)
  const portada = proyectoAqui(tarjeta.proyecto, proyectos, vinculos)?.thumbnail
  return (
    <button
      className="tarjeta"
      data-id={tarjeta.id}
      aria-pressed={elegida}
      draggable={!fija}
      onDragStart={arrastrar(tarjeta.id)}
      onClick={onAbrir}
    >
      {portada && <img src={portada} alt="" loading="lazy" draggable={false} />}
      <strong>{tarjeta.titulo}</strong>
      {tarjeta.cliente && <span className="tarjeta-cliente">{tarjeta.cliente}</span>}
      {carpeta && (
        <span className="tarjeta-carpeta">
          <Folder size={12} aria-hidden /> <span translate="no">{carpeta}</span>
        </span>
      )}
      <DatosVideo tarjeta={tarjeta} />
    </button>
  )
}

function MenuEstado({ id, estado, primero, ultimo, unico }: { id: string; estado: Estado; primero: boolean; ultimo: boolean; unico: boolean }) {
  const [abierto, setAbierto] = useState(false)
  const caja = useRef<HTMLDivElement>(null)
  useCerrarFuera(caja, abierto, () => setAbierto(false))
  const hacer = (algo: () => void) => () => {
    setAbierto(false)
    algo()
  }
  const quitar = async () => {
    // Las de todas las carpetas, no solo las que se ven.
    const doc = useNube.getState().tableros[id]?.doc
    const n = doc && estadosDe(doc).find((e) => e.id === estado.id)?.tarjetas.length
    if (n && !(await ask({ title: `¿Quitar «${estado.nombre}»?`, text: 'Sus videos pasan al estado de al lado.', action: 'Quitar' }))) return
    tocar(id, (doc, quien, en) => quitarEstado(doc, estado.id, quien, en))
  }
  return (
    <div
      className="estado-menu"
      ref={caja}
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || !abierto) return
        e.preventDefault()
        e.stopPropagation()
        setAbierto(false)
      }}
    >
      <button className="icon" onClick={() => setAbierto(!abierto)} aria-label={`Opciones de ${estado.nombre}`} aria-expanded={abierto} title="Opciones">
        <Ellipsis size={15} />
      </button>
      {abierto && (
        <div className="estado-opciones glass" role="group" aria-label={`Opciones de ${estado.nombre}`}>
          <div className="estado-colores">
            {COLORES.map((color) => (
              <button key={color} style={{ background: color }} aria-pressed={color === estado.color} onClick={hacer(() => tocar(id, (doc, quien, en) => cambiarEstado(doc, estado.id, { color }, quien, en)))} aria-label="Color">
                {color === estado.color && <Check size={12} aria-hidden />}
              </button>
            ))}
          </div>
          <button disabled={primero} onClick={hacer(() => tocar(id, (doc, quien, en) => moverEstado(doc, estado.id, -1, quien, en)))}>
            <ArrowLeft size={14} aria-hidden /> Mover antes
          </button>
          <button disabled={ultimo} onClick={hacer(() => tocar(id, (doc, quien, en) => moverEstado(doc, estado.id, 1, quien, en)))}>
            <ArrowRight size={14} aria-hidden /> Mover después
          </button>
          <button disabled={unico} onClick={hacer(() => void quitar())}>
            <Trash2 size={14} aria-hidden /> Quitar estado
          </button>
        </div>
      )}
    </div>
  )
}

/** Los .primecut de este equipo que aún no están en el proyecto, los últimos primero. */
function useLibres(estados: Estado[]): ProjectSummary[] {
  const proyectos = useStore((s) => s.projects)
  const vinculos = useCompartido((s) => s.vinculos)
  const puestos = new Set(estados.flatMap((e) => e.tarjetas.map((t) => proyectoAqui(t.proyecto, proyectos, vinculos)?.id)))
  return proyectos.filter((p) => !puestos.has(p.id)).sort((a, b) => b.modified - a.modified)
}

function Columna({ id, estado, estados, carpeta, carpetas, libres, elegida, fija, onAbrir }: { id: string; estado: Estado; estados: Estado[]; carpeta: string; carpetas: Map<string, string>; libres: ProjectSummary[]; elegida: string | null; fija: boolean; onAbrir: (tarjeta: string) => void }) {
  const [encima, setEncima] = useState<string | null | false>(false)
  const n = estados.indexOf(estado)
  const esTarjeta = (e: DragEvent) => !fija && e.dataTransfer.types.includes('application/x-tarjeta')
  /** La tarjeta delante de la que caería: la primera cuyo medio queda por debajo del ratón. */
  const delante = (e: DragEvent) => {
    const fichas = [...e.currentTarget.querySelectorAll<HTMLElement>('.tarjeta')]
    return fichas.find((f) => e.clientY < f.getBoundingClientRect().top + f.offsetHeight / 2)?.dataset.id ?? null
  }
  return (
    <section
      className="columna"
      aria-label={estado.nombre}
      data-encima={encima !== false}
      onDragOver={(e) => {
        if (!esTarjeta(e)) return
        e.preventDefault()
        e.dataTransfer.dropEffect = 'move'
        setEncima(delante(e))
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setEncima(false)
      }}
      onDrop={(e) => {
        if (!esTarjeta(e)) return
        e.preventDefault()
        e.stopPropagation()
        const tarjeta = e.dataTransfer.getData('application/x-tarjeta')
        const sitio = delante(e)
        setEncima(false)
        tocar(id, (doc, quien, en) => moverTarjeta(doc, tarjeta, estado.id, sitio, quien, en))
      }}
    >
      <header>
        <i style={{ background: estado.color }} aria-hidden />
        <EnSuSitio valor={estado.nombre} etiqueta="Nombre del estado" fijo={fija} onCambio={(nombre) => tocar(id, (doc, quien, en) => cambiarEstado(doc, estado.id, { nombre }, quien, en))} />
        <span>{estado.tarjetas.length}</span>
        {!fija && <MenuEstado id={id} estado={estado} primero={n === 0} ultimo={n === estados.length - 1} unico={estados.length === 1} />}
      </header>
      <div className="columna-tarjetas">
        {estado.tarjetas.map((t) => (
          <div key={t.id} className="tarjeta-sitio" data-delante={encima === t.id}>
            <Ficha tarjeta={t} carpeta={carpeta ? undefined : carpetas.get(t.carpeta)} elegida={t.id === elegida} fija={fija} onAbrir={() => onAbrir(t.id)} />
          </div>
        ))}
        {!fija && <Anadir className="tarjeta-nueva" texto="Añadir video" sitio="Nombre del video" ya={libres} onNuevo={(titulo, p) => anadirVideo(id, estado.id, carpeta, titulo, p)} />}
      </div>
    </section>
  )
}

/** Qué va dentro de qué. */
const NIVELES = [
  [Briefcase, 'Espacio', 'Tuyo o de tu equipo'],
  [FileText, 'Proyecto', 'Un cliente o una campaña'],
  [Folder, 'Carpeta', 'Reels, anuncios…'],
  [Film, 'Video', 'Lo que abres en el editor'],
] as const

function Empezar({ onNuevo }: { onNuevo: (nombre: string) => void }) {
  const [nombre, setNombre] = useState('')
  return (
    <form
      className="tablero-empezar"
      onSubmit={(e) => {
        e.preventDefault()
        onNuevo(nombre.trim())
      }}
    >
      <ol className="niveles" aria-label="Cómo se ordena">
        {NIVELES.map(([Icono, nivel, que], i) => (
          <li key={nivel}>
            {i > 0 && <ChevronRight size={16} aria-hidden />}
            <Icono size={20} aria-hidden />
            <span>
              <strong>{nivel}</strong>
              <small>{que}</small>
            </span>
          </li>
        ))}
      </ol>
      <h2>Tu primer proyecto</h2>
      <input className="proyecto-nombre" autoFocus maxLength={60} value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Nombre del proyecto" aria-label="Nombre del proyecto" />
      <button className="primary" disabled={!nombre.trim()}>
        Crear
      </button>
    </form>
  )
}

const VISTA = 'primecut.espacios.vista'
const VISTAS = [
  ['portadas', Grid2x2, 'Portadas'],
  ['columnas', Columns3, 'Columnas por estado'],
] as const

export function Tableros() {
  const { tableros, activo, lugar, cargados, cuenta, sinConexion, disponible } = useNube()
  const [texto, setTexto] = useState('')
  const [solo, setSolo] = useState<'mio' | 'tarde' | null>(null)
  const [elegida, setElegida] = useState<string | null>(null)
  const [cambios, setCambios] = useState(false)
  const [vista, setVista] = useState(() => localStorage.getItem(VISTA) ?? 'portadas')
  const [elegidaCarpeta, setCarpeta] = useState('')
  const tablero = activo ? tableros[activo] : undefined

  // Al abrir sus datos, el panel estrecha lo demás: el video elegido se queda a la vista.
  useEffect(() => {
    const ficha = elegida ? document.querySelector(`.tablero [data-id="${elegida}"]`) : null
    ;(ficha?.closest('.columna') ?? ficha)?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' })
  }, [elegida])

  useEffect(() => {
    const tecla = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented || document.querySelector('dialog[open]')) return
      if ((e.target as HTMLElement | null)?.closest?.('input, textarea, select')) return
      if (elegida) setElegida(null)
      else cerrarTableros()
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [elegida])

  const estados = tablero ? estadosDe(tablero.doc) : []
  const libres = useLibres(estados)
  const todas = estados.flatMap((e) => e.tarjetas)
  const tarjeta = todas.find((t) => t.id === elegida)
  const tarde = tablero ? atrasadas(tablero.doc, hoy()) : 0
  const carpetas = tablero ? carpetasDe(tablero.doc) : []
  const carpeta = carpetas.find((c) => c.id === elegidaCarpeta)
  const vistos = filtrar(estados, { texto, carpeta: carpeta?.id, persona: solo === 'mio' ? cuenta?.nombre : undefined, antesDe: solo === 'tarde' && tarde ? hoy() : undefined })
  // Para elegir responsable: quien puede entrar aquí y quien ya lleva alguna tarjeta.
  const delEquipo = usePersonasDe(tablero?.enlace?.carpeta)
  const personas = [...new Set([cuenta?.nombre ?? '', ...delEquipo.map((p) => p.nombre), ...todas.map((t) => t.persona)])].filter(Boolean)
  const espacio = tablero?.enlace?.espacio
  const equipo = tableros[espacio ?? lugar]
  const fija = Boolean(tablero?.enlace && !tablero.enlace.edita)
  const elegir = (id: string) => {
    verTablero(id)
    setElegida(null)
    setCarpeta('')
    setTexto('')
    setSolo(null)
  }
  const nuevo = (nombre: string) => {
    crearTablero(nombre, 'videos', lugar || undefined)
    setElegida(null)
    setCarpeta('')
  }
  return (
    <div className="tableros" role="region" aria-label="Espacios">
      <header className="tableros-barra">
        <button className="pill" onClick={cerrarTableros}>
          <ArrowLeft size={15} aria-hidden /> Volver
        </button>
        {tablero && activo && (
          <>
            <span className="tablero-ruta">
              {equipo ? <span translate="no">{nombreDe(equipo.doc)}</span> : <span>Mi espacio</span>}
              <ChevronRight size={14} aria-hidden />
            </span>
            {carpeta ? (
              <>
                <span className="tablero-ruta tablero-ruta-proyecto">
                  <button onClick={() => setCarpeta('')} title="Ver todo el proyecto" translate="no">
                    {nombreDe(tablero.doc)}
                  </button>
                  <ChevronRight size={14} aria-hidden />
                </span>
                <EnSuSitio key={carpeta.id} className="tablero-nombre" valor={carpeta.nombre} etiqueta="Nombre de la carpeta" fijo={fija} onCambio={(nombre) => tocar(activo, (doc, quien, en) => renombrarCarpeta(doc, carpeta.id, nombre, quien, en))} />
              </>
            ) : (
              <EnSuSitio className="tablero-nombre" valor={nombreDe(tablero.doc)} etiqueta="Nombre del proyecto" fijo={fija} onCambio={(nombre) => renombrarTablero(activo, nombre)} />
            )}
            <span className="tablero-estado">{fija ? 'Solo para mirar' : !tablero.enlace ? '' : sinConexion ? 'Sin conexión' : tablero.enlace.pendiente ? 'Guardando' : 'Al día'}</span>
            <label className="tablero-buscar">
              <Search size={14} aria-hidden />
              <input type="search" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Buscar" aria-label="Buscar videos" />
            </label>
            {cuenta && (
              <button className="pill" aria-pressed={solo === 'mio'} onClick={() => setSolo(solo === 'mio' ? null : 'mio')}>
                Lo mío
              </button>
            )}
            {tarde > 0 && (
              <button className="pill tablero-tarde" aria-pressed={solo === 'tarde'} onClick={() => setSolo(solo === 'tarde' ? null : 'tarde')}>
                {tarde === 1 ? '1 atrasado' : `${tarde} atrasados`}
              </button>
            )}
            <div className="tablero-vistas" role="group" aria-label="Cómo se ven">
              {VISTAS.map(([cual, Icono, nombre]) => (
                <button
                  key={cual}
                  aria-pressed={vista === cual}
                  aria-label={nombre}
                  title={nombre}
                  onClick={() => {
                    localStorage.setItem(VISTA, cual)
                    setVista(cual)
                  }}
                >
                  <Icono size={15} />
                </button>
              ))}
            </div>
            <button className="pill" aria-pressed={cambios} onClick={() => setCambios(!cambios)}>
              <RefreshCw size={15} aria-hidden /> Cambios
            </button>
            {(disponible || tablero.enlace) && (
              <button className="pill" data-sin-ia onClick={() => useNube.setState({ dialogo: espacio ? { clase: 'espacio', id: espacio } : { clase: 'tablero', id: activo } })}>
                <Users size={15} aria-hidden /> Compartir
              </button>
            )}
          </>
        )}
      </header>
      <ListaTableros
        carpetas={carpetas}
        carpeta={carpeta?.id ?? ''}
        onCarpeta={setCarpeta}
        onElegir={elegir}
        onNuevo={nuevo}
      />
      <div className="tablero" aria-busy={!cargados}>
        {!cargados ? null : !tablero || !activo ? (
          <Empezar onNuevo={nuevo} />
        ) : vista !== 'columnas' ? (
          <Cuadricula
            id={activo}
            estados={vistos}
            carpetas={carpetas}
            carpeta={carpeta?.id ?? ''}
            filtrando={Boolean(texto.trim() || solo)}
            libres={libres}
            elegida={elegida}
            fija={fija}
            onCarpeta={setCarpeta}
            onDatos={(video) => setElegida(video === elegida ? null : video)}
          />
        ) : (
          <div className="columnas">
            {vistos.map((e) => (
              <Columna key={e.id} id={activo} estado={e} estados={vistos} carpeta={carpeta?.id ?? ''} carpetas={new Map(carpetas.map((c) => [c.id, c.nombre]))} libres={libres} elegida={elegida} fija={fija} onAbrir={setElegida} />
            ))}
            {!fija && <Anadir className="columna-nueva" texto="Añadir estado" sitio="Nombre del estado" onNuevo={(nombre) => tocar(activo, (doc, quien, en) => crearEstado(doc, nombre, quien, en))} />}
          </div>
        )}
      </div>
      {tablero && activo && tarjeta ? (
        <Detalle key={tarjeta.id} id={activo} doc={tablero.doc} estados={estados} carpetas={carpetas} tarjeta={tarjeta} personas={personas} fija={fija} onCerrar={() => setElegida(null)} />
      ) : (
        tablero &&
        cambios && (
          <aside className="tablero-lado" aria-label="Cambios">
            <header>
              <h2>Cambios</h2>
              <button className="icon" onClick={() => setCambios(false)} aria-label="Cerrar" title="Cerrar">
                <X size={15} />
              </button>
            </header>
            <div className="tablero-lado-cuerpo">
              <Historial cambios={tablero.doc.historial} />
            </div>
          </aside>
        )
      )}
    </div>
  )
}
