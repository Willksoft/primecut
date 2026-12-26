/**
 * Los tableros: el trabajo en tarjetas que pasan de un estado a otro, con cliente, contacto, fecha, responsable y
 * comentarios. Cada quien pone sus estados. Funcionan sin cuenta; compartidos, llevan los cambios de todos y quién los hizo.
 */
import { useEffect, useRef, useState, type DragEvent, type KeyboardEvent } from 'react'
import { cerrarTableros, crearTablero, renombrarTablero } from '../espacios'
import { ArrowLeft, ArrowRight, Check, Ellipsis, Film, MessageSquare, Plus, RefreshCw, Search, Trash2, Users, X } from '../icons'
import { locale } from '../i18n/lang'
import { nombreDe } from '../model/nube'
import {
  atrasadas,
  cambiarEstado,
  COLORES,
  crearEstado,
  crearTarjeta,
  cuando,
  estadosDe,
  filtrar,
  moverEstado,
  moverTarjeta,
  PLANTILLAS,
  quitarEstado,
  type Estado,
  type Tarjeta,
} from '../model/tablero'
import { tocar, useNube, verTablero } from '../nube'
import { ask } from '../store'
import { Historial, Retrato } from './Compartir'
import { ListaTableros, useCerrarFuera, usePersonasDe } from './ListaTableros'
import { Detalle, EnSuSitio } from './TarjetaDetalle'

const dia = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' })
/** Hoy en este equipo, como la escribe un campo de fecha. */
export const hoy = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function Ficha({ tarjeta, elegida, fija, onAbrir }: { tarjeta: Tarjeta; elegida: boolean; fija: boolean; onAbrir: () => void }) {
  const plazo = cuando(tarjeta.fecha, hoy())
  return (
    <button
      className="tarjeta"
      data-id={tarjeta.id}
      aria-pressed={elegida}
      draggable={!fija}
      onDragStart={(e) => {
        e.dataTransfer.setData('application/x-tarjeta', tarjeta.id)
        e.dataTransfer.effectAllowed = 'move'
      }}
      onClick={onAbrir}
    >
      <strong>{tarjeta.titulo}</strong>
      {tarjeta.cliente && <span className="tarjeta-cliente">{tarjeta.cliente}</span>}
      {(tarjeta.revision || tarjeta.video) && <span className="tarjeta-revision" data-revision={tarjeta.revision?.es ?? 'espera'}>{tarjeta.revision ? (tarjeta.revision.es === 'aprobada' ? 'Aprobado' : 'Pide cambios') : 'Con el cliente'}</span>}
      {(plazo || tarjeta.persona || tarjeta.comentarios > 0 || tarjeta.proyecto) && (
        <span className="tarjeta-pie">
          {plazo && <time data-plazo={plazo}>{dia.format(new Date(tarjeta.fecha))}</time>}
          {tarjeta.proyecto && <Film size={13} aria-label="Con proyecto" />}
          {tarjeta.comentarios > 0 && (
            <span>
              <MessageSquare size={13} aria-hidden /> {tarjeta.comentarios}
            </span>
          )}
          {tarjeta.persona && <Retrato nombre={tarjeta.persona} size={20} />}
        </span>
      )}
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
    const n = estado.tarjetas.length
    if (n && !(await ask({ title: `¿Quitar «${estado.nombre}»?`, text: 'Sus tarjetas pasan al estado de al lado.', action: 'Quitar' }))) return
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

/** Un botón que se vuelve campo para escribir el nombre de lo nuevo. Enter lo añade y deja seguir escribiendo. */
function Anadir({ texto, sitio, className, onNuevo }: { texto: string; sitio: string; className: string; onNuevo: (nombre: string) => void }) {
  const [escribiendo, setEscribiendo] = useState(false)
  const poner = (campo: HTMLInputElement) => {
    const nombre = campo.value.trim()
    campo.value = ''
    if (nombre) onNuevo(nombre)
  }
  if (!escribiendo)
    return (
      <button className={className} onClick={() => setEscribiendo(true)}>
        <Plus size={14} aria-hidden /> {texto}
      </button>
    )
  return (
    <input
      className={`${className} escribiendo`}
      autoFocus
      placeholder={sitio}
      aria-label={sitio}
      onBlur={(e) => {
        poner(e.currentTarget)
        setEscribiendo(false)
      }}
      onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') poner(e.currentTarget)
        if (e.key === 'Escape') {
          e.preventDefault()
          e.stopPropagation()
          e.currentTarget.value = ''
          setEscribiendo(false)
        }
      }}
    />
  )
}

function Columna({ id, estado, estados, elegida, fija, onAbrir }: { id: string; estado: Estado; estados: Estado[]; elegida: string | null; fija: boolean; onAbrir: (tarjeta: string) => void }) {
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
            <Ficha tarjeta={t} elegida={t.id === elegida} fija={fija} onAbrir={() => onAbrir(t.id)} />
          </div>
        ))}
        {!fija && <Anadir className="tarjeta-nueva" texto="Añadir tarjeta" sitio="Título" onNuevo={(titulo) => tocar(id, (doc, quien, en) => crearTarjeta(doc, estado.id, titulo, quien, en).doc)} />}
      </div>
    </section>
  )
}

function Empezar({ espacio, onHecho }: { espacio?: string; onHecho: () => void }) {
  return (
    <div className="tablero-empezar">
      <h2>Organiza tu trabajo</h2>
      <p>Mueve cada video o cliente de un estado a otro. Los estados los pones tú.</p>
      <div>
        {PLANTILLAS.map((p) => (
          <button key={p.id} className="plantilla-tablero" onClick={() => {
              crearTablero(p.nombre, p.id, espacio)
              onHecho()
            }}
          >
            <strong>{p.nombre}</strong>
            <span>{p.estados.join(' · ')}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

export function Tableros() {
  const { tableros, activo, lugar, cargados, cuenta, sinConexion, disponible } = useNube()
  const [texto, setTexto] = useState('')
  const [solo, setSolo] = useState<'mio' | 'tarde' | null>(null)
  const [elegida, setElegida] = useState<string | null>(null)
  const [cambios, setCambios] = useState(false)
  const [creando, setCreando] = useState(false)
  const tablero = activo ? tableros[activo] : undefined

  // Al abrir la ficha, su panel estrecha el tablero: la tarjeta elegida se queda a la vista.
  useEffect(() => {
    if (elegida) document.querySelector(`.tarjeta[data-id="${elegida}"]`)?.closest('.columna')?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' })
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
  const todas = estados.flatMap((e) => e.tarjetas)
  const tarjeta = todas.find((t) => t.id === elegida)
  const tarde = tablero ? atrasadas(tablero.doc, hoy()) : 0
  const vistos = filtrar(estados, { texto, persona: solo === 'mio' ? cuenta?.nombre : undefined, antesDe: solo === 'tarde' && tarde ? hoy() : undefined })
  // Para elegir responsable: quien puede entrar aquí y quien ya lleva alguna tarjeta.
  const delEquipo = usePersonasDe(tablero?.enlace?.carpeta)
  const personas = [...new Set([cuenta?.nombre ?? '', ...delEquipo.map((p) => p.nombre), ...todas.map((t) => t.persona)])].filter(Boolean)
  const espacio = tablero?.enlace?.espacio
  const fija = Boolean(tablero?.enlace && !tablero.enlace.edita)
  const elegir = (id: string) => {
    verTablero(id)
    setElegida(null)
    setCreando(false)
    setTexto('')
    setSolo(null)
  }
  return (
    <div className="tableros" role="region" aria-label="Tableros">
      <header className="tableros-barra">
        <button className="pill" onClick={cerrarTableros}>
          <ArrowLeft size={15} aria-hidden /> Volver
        </button>
        {tablero && activo && !creando && (
          <>
            <EnSuSitio className="tablero-nombre" valor={nombreDe(tablero.doc)} etiqueta="Nombre del tablero" fijo={fija} onCambio={(nombre) => renombrarTablero(activo, nombre)} />
            <span className="tablero-estado">{fija ? 'Solo para mirar' : !tablero.enlace ? '' : sinConexion ? 'Sin conexión' : tablero.enlace.pendiente ? 'Guardando' : 'Al día'}</span>
            <label className="tablero-buscar">
              <Search size={14} aria-hidden />
              <input type="search" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Buscar" aria-label="Buscar tarjetas" />
            </label>
            {cuenta && (
              <button className="pill" aria-pressed={solo === 'mio'} onClick={() => setSolo(solo === 'mio' ? null : 'mio')}>
                Lo mío
              </button>
            )}
            {tarde > 0 && (
              <button className="pill tablero-tarde" aria-pressed={solo === 'tarde'} onClick={() => setSolo(solo === 'tarde' ? null : 'tarde')}>
                {tarde === 1 ? '1 atrasada' : `${tarde} atrasadas`}
              </button>
            )}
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
      <ListaTableros creando={creando} onElegir={elegir} onNuevo={setCreando} />
      <div className="tablero" aria-busy={!cargados}>
        {!cargados ? null : !tablero || !activo || creando ? (
          <Empezar espacio={lugar || undefined} onHecho={() => setCreando(false)} />
        ) : (
          <div className="columnas">
            {vistos.map((e) => (
              <Columna key={e.id} id={activo} estado={e} estados={vistos} elegida={elegida} fija={fija} onAbrir={setElegida} />
            ))}
            {!fija && <Anadir className="columna-nueva" texto="Añadir estado" sitio="Nombre del estado" onNuevo={(nombre) => tocar(activo, (doc, quien, en) => crearEstado(doc, nombre, quien, en))} />}
          </div>
        )}
      </div>
      {tablero && activo && !creando && tarjeta ? (
        <Detalle key={tarjeta.id} id={activo} doc={tablero.doc} estados={estados} tarjeta={tarjeta} personas={personas} fija={fija} onCerrar={() => setElegida(null)} />
      ) : (
        tablero &&
        !creando &&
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
