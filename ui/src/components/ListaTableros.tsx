/**
 * La barra de la izquierda de los espacios. Arriba se elige en cuál se está (el propio o uno de equipo) y debajo salen sus
 * proyectos, el abierto con sus carpetas, y las personas si es de equipo. Un video se pasa a una carpeta arrastrándolo a ella.
 */
import { Fragment, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { unirmeAlProyecto } from '../compartido'
import { abrirCerrados, cerrarTableros, espaciosDe, quitarTablero, renombrarTablero } from '../espacios'
import { locale } from '../i18n/lang'
import { Check, ChevronDown, ChevronRight, Download, Ellipsis, FileText, Film, Folder, Mail, Pencil, Plus, Trash2, User, Users } from '../icons'
import { cosasDe, type Cosa } from '../model/espacio'
import { crearCarpeta, estadosDe, quitarCarpeta, renombrarCarpeta, type Carpeta } from '../model/tablero'
import { codigoDe, nombreDe } from '../model/nube'
import { abrirInvitacion, avisar, elegirLugar, tocar, useNube, type Tablero } from '../nube'
import { nubeApi, type PersonaConPapel } from '../nubeApi'
import { ask } from '../store'
import { Anadir } from './Anadir'
import { Retrato } from './Compartir'
import { useSoltar } from './Cuadricula'
import { MenuButton, type MenuItem } from './ModuleHeader'
import { PedirNombre } from './PedirNombre'

const PERSONAS = 5

/** Cierra un menú al pulsar fuera de él. */
export function useCerrarFuera(caja: RefObject<HTMLElement | null>, abierto: boolean, cerrar: () => void): void {
  const hacer = useRef(cerrar)
  hacer.current = cerrar
  useEffect(() => {
    if (!abierto) return
    const fuera = (e: PointerEvent) => {
      if (!caja.current?.contains(e.target as Node)) hacer.current()
    }
    document.addEventListener('pointerdown', fuera, true)
    return () => document.removeEventListener('pointerdown', fuera, true)
  }, [abierto, caja])
}

/** Quién puede entrar en una carpeta compartida. Se vuelve a mirar al cerrar un diálogo: ahí se invita. */
export function usePersonasDe(carpeta: string | undefined): PersonaConPapel[] {
  const conCuenta = useNube((s) => Boolean(s.cuenta))
  const sinDialogo = useNube((s) => s.dialogo === null)
  const [personas, setPersonas] = useState<{ carpeta: string; lista: PersonaConPapel[] } | null>(null)
  useEffect(() => {
    if (!carpeta || !conCuenta || !sinDialogo) return
    let vigente = true
    nubeApi.personas(carpeta).then(
      (lista) => vigente && setPersonas({ carpeta, lista }),
      // Quien solo mira no puede ver la lista: no es un fallo.
      () => undefined,
    )
    return () => {
      vigente = false
    }
  }, [carpeta, conCuenta, sinDialogo])
  return personas && personas.carpeta === carpeta ? personas.lista : []
}

async function abrirDelEquipo(cosa: Cosa, espacio: string): Promise<void> {
  try {
    const { doc, enlace } = await abrirInvitacion(codigoDe(cosa.carpeta, cosa.archivo))
    await unirmeAlProyecto(doc, { ...enlace, espacio })
    cerrarTableros()
  } catch (e) {
    avisar(e)
  }
}

async function borrar({ doc, enlace }: Tablero): Promise<void> {
  const si = await ask({
    title: `¿Borrar «${nombreDe(doc)}»?`,
    text: enlace?.espacio ? 'Se quita para todo el espacio. Los videos no se borran.' : enlace ? 'Se quita de este equipo; los demás lo siguen viendo. Los videos no se borran.' : 'Los videos no se borran: siguen en el inicio.',
    action: 'Borrar',
    danger: true,
  })
  if (si) await quitarTablero(doc.id)
}

/** `abierto`: el que se está viendo, con sus carpetas debajo. `activo`: se ve entero, no una carpeta suya. */
function Uno({ tablero, abierto, activo, onElegir }: { tablero: Tablero; abierto: boolean; activo: boolean; onElegir: (id: string) => void }) {
  const { doc, enlace } = tablero
  const nombre = nombreDe(doc)
  const Flecha = abierto ? ChevronDown : ChevronRight
  const [nombrando, setNombrando] = useState(false)
  const opciones: MenuItem[] = []
  if (!enlace || enlace.edita) opciones.push({ id: 'nombre', label: 'Cambiar nombre', icon: <Pencil size={15} />, run: () => setNombrando(true) })
  if (!enlace?.espacio || enlace.edita) opciones.push({ id: 'borrar', label: 'Borrar', icon: <Trash2 size={15} />, run: () => void borrar(tablero) })
  return (
    <div className="tableros-uno" data-activo={activo}>
      <button onClick={() => onElegir(doc.id)} aria-current={activo || undefined} aria-expanded={abierto} title={nombre}>
        <Flecha className="tableros-flecha" size={13} aria-hidden />
        <FileText size={16} aria-hidden /> <span translate="no">{nombre}</span>
        {enlace && !enlace.espacio && <Users size={13} aria-label="Compartido" />}
      </button>
      {opciones.length > 0 && <MenuButton compact label={`Opciones de ${nombre}`} title="Opciones" icon={<Ellipsis size={15} />} items={opciones} />}
      {nombrando && <PedirNombre valor={nombre} onListo={(nuevo) => renombrarTablero(doc.id, nuevo)} onClose={() => setNombrando(false)} />}
    </div>
  )
}

function UnaCarpeta({ id, carpeta, activa, fija, onElegir }: { id: string; carpeta: Carpeta; activa: boolean; fija: boolean; onElegir: () => void }) {
  const soltar = useSoltar(id, carpeta.id, fija)
  const [nombrando, setNombrando] = useState(false)
  const quitar = async () => {
    if (carpeta.cuantas && !(await ask({ title: `¿Quitar «${carpeta.nombre}»?`, text: 'Sus videos se quedan en el proyecto.', action: 'Quitar' }))) return
    tocar(id, (doc, quien, en) => quitarCarpeta(doc, carpeta.id, quien, en))
  }
  return (
    <div className="tableros-uno tableros-carpeta" data-elegida={activa} {...soltar}>
      <button onClick={onElegir} aria-current={activa || undefined} title={carpeta.nombre}>
        <Folder size={15} aria-hidden /> <span translate="no">{carpeta.nombre}</span>
        {carpeta.cuantas > 0 && <small>{carpeta.cuantas}</small>}
      </button>
      {!fija && (
        <MenuButton
          compact
          label={`Opciones de ${carpeta.nombre}`}
          title="Opciones"
          icon={<Ellipsis size={15} />}
          items={[
            { id: 'nombre', label: 'Cambiar nombre', icon: <Pencil size={15} />, run: () => setNombrando(true) },
            { id: 'quitar', label: 'Quitar', icon: <Trash2 size={15} />, run: () => void quitar() },
          ]}
        />
      )}
      {nombrando && <PedirNombre valor={carpeta.nombre} onListo={(nombre) => tocar(id, (doc, quien, en) => renombrarCarpeta(doc, carpeta.id, nombre, quien, en))} onClose={() => setNombrando(false)} />}
    </div>
  )
}

function Grupo({ nombre, children }: { nombre: string; children: ReactNode }) {
  return (
    <section className="tableros-grupo" aria-label={nombre}>
      <h3>{nombre}</h3>
      {children}
    </section>
  )
}

/** La ficha de un espacio: la inicial del equipo o, en el propio, una persona. */
function Sello({ nombre }: { nombre?: string }) {
  return (
    <i className="espacio-sello" data-equipo={Boolean(nombre)} aria-hidden>
      {nombre ? nombre.trim().charAt(0).toUpperCase() : <User size={16} />}
    </i>
  )
}

/** En qué espacio se está; al pulsarlo salen los demás y crear uno de equipo. */
function Selector({ espacios, lugar, onLugar }: { espacios: Tablero[]; lugar: string; onLugar: (espacio: string) => void }) {
  const disponible = useNube((s) => s.disponible)
  const [abierto, setAbierto] = useState(false)
  const caja = useRef<HTMLDivElement>(null)
  useCerrarFuera(caja, abierto, () => setAbierto(false))
  const equipo = espacios.find((e) => e.doc.id === lugar)
  const nombre = equipo && nombreDe(equipo.doc)
  const elegir = (id: string) => () => {
    setAbierto(false)
    onLugar(id)
  }
  const cual = (nombre?: string) => (
    <>
      <Sello nombre={nombre} />
      <span>
        {nombre ? <strong translate="no">{nombre}</strong> : <strong>Mi espacio</strong>}
        <small>{nombre ? 'Equipo' : 'Solo tú'}</small>
      </span>
    </>
  )
  return (
    <div
      className="espacio"
      ref={caja}
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || !abierto) return
        e.preventDefault()
        e.stopPropagation()
        setAbierto(false)
      }}
    >
      <button className="espacio-actual" onClick={() => setAbierto(!abierto)} aria-expanded={abierto} title="Cambiar de espacio">
        {cual(nombre)}
        <ChevronDown size={15} aria-hidden />
      </button>
      {abierto && (
        <div className="espacio-menu glass" role="group" aria-label="Cambiar de espacio">
          <button onClick={elegir('')} aria-current={!equipo || undefined}>
            {cual()}
            {!equipo && <Check size={15} aria-hidden />}
          </button>
          {espacios.map((e) => (
            <button key={e.doc.id} onClick={elegir(e.doc.id)} aria-current={e === equipo || undefined}>
              {cual(nombreDe(e.doc))}
              {e === equipo && <Check size={15} aria-hidden />}
            </button>
          ))}
          {disponible && (
            <button
              className="espacio-nuevo"
              data-sin-ia
              onClick={() => {
                setAbierto(false)
                useNube.setState({ dialogo: 'espacio' })
              }}
            >
              <Plus size={16} aria-hidden /> <span>Crear espacio de equipo</span>
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function DelEquipo({ espacio }: { espacio: Tablero }) {
  const { doc, enlace } = espacio
  const personas = usePersonasDe(enlace?.carpeta)
  const tableros = useNube((s) => s.tableros)
  const faltan = useNube((s) => s.cerrados[doc.id]?.length ?? 0)
  // Los videos del equipo se abren desde su proyecto; el que no está en ninguno (se borró el suyo) no se pierde de vista.
  const puestos = new Set(
    Object.values(tableros)
      .filter((t) => t.enlace?.espacio === doc.id)
      .flatMap((t) => estadosDe(t.doc).flatMap((e) => e.tarjetas.map((x) => x.proyecto?.codigo))),
  )
  const sueltos = faltan ? [] : cosasDe(doc).filter((c) => c.clase === 'proyecto' && !puestos.has(codigoDe(c.carpeta, c.archivo)))
  const verEquipo = () => useNube.setState({ dialogo: { clase: 'espacio', id: doc.id } })
  return (
    <>
      {sueltos.length > 0 && (
        <Grupo nombre="Sin proyecto">
          {sueltos.map((c) => (
            <div key={c.id} className="tableros-uno">
              <button data-sin-ia onClick={() => void abrirDelEquipo(c, doc.id)} title={c.nombre}>
                <Film size={16} aria-hidden /> <span translate="no">{c.nombre}</span>
              </button>
            </div>
          ))}
        </Grupo>
      )}
      <Grupo nombre="Equipo">
        {personas.slice(0, PERSONAS).map((p) => (
          <div key={p.id} className="tableros-uno">
            <button data-sin-ia onClick={verEquipo} title={p.correo}>
              <Retrato nombre={p.nombre} foto={p.foto} size={18} /> <span translate="no">{p.nombre}</span>
            </button>
          </div>
        ))}
        <button className="tableros-mas" data-sin-ia onClick={verEquipo} title={enlace?.comparte ? 'Invitar' : 'Ver equipo'}>
          {enlace?.comparte ? <Plus size={16} aria-hidden /> : <Users size={16} aria-hidden />} <span>{enlace?.comparte ? 'Invitar' : 'Ver equipo'}</span>
        </button>
      </Grupo>
    </>
  )
}

interface Lista {
  /** Las del proyecto abierto y cuál se ve (vacío: el proyecto entero). */
  carpetas: Carpeta[]
  carpeta: string
  onCarpeta: (id: string) => void
  onElegir: (id: string) => void
  onNuevo: (nombre: string) => void
}

export function ListaTableros({ carpetas, carpeta, onCarpeta, onElegir, onNuevo }: Lista) {
  const { tableros, activo, lugar, cuenta, disponible, cerrados } = useNube()
  const espacios = espaciosDe(tableros)
  const equipo = espacios.find((e) => e.doc.id === lugar)
  // El que está a la vista sale siempre: recién creado en un espacio aún está subiendo.
  const suyos = Object.values(tableros)
    .filter((t) => t.doc.clase === 'tablero' && ((t.enlace?.espacio ?? '') === lugar || t.doc.id === activo))
    .sort((a, b) => nombreDe(a.doc).localeCompare(nombreDe(b.doc), locale))
  const faltan = cerrados[lugar]?.length ?? 0

  return (
    <nav className="tableros-lista" aria-label="Espacio">
      <Selector
        espacios={espacios}
        lugar={lugar}
        onLugar={elegirLugar}
      />
      <div className="tableros-cuerpo">
        <Grupo nombre="Proyectos">
          {suyos.map((t) => {
            const { id } = t.doc
            const abierto = id === activo
            const fija = Boolean(t.enlace && !t.enlace.edita)
            return (
              <Fragment key={id}>
                <Uno tablero={t} abierto={abierto} activo={abierto && !carpeta} onElegir={onElegir} />
                {abierto && carpetas.map((c) => <UnaCarpeta key={c.id} id={id} carpeta={c} activa={c.id === carpeta} fija={fija} onElegir={() => onCarpeta(c.id)} />)}
                {abierto && !fija && (
                  <Anadir uno className="tableros-mas tableros-carpeta" texto="Nueva carpeta" sitio="Nombre de la carpeta" onNuevo={(nombre) => tocar(id, (doc, quien, en) => crearCarpeta(doc, nombre, quien, en).doc)} />
                )}
              </Fragment>
            )
          })}
          {faltan > 0 && (
            <button className="tableros-mas tableros-faltan" data-sin-ia onClick={() => void abrirCerrados(lugar)} title="Google pide confirmar una vez los archivos de otras personas">
              <Download size={16} aria-hidden /> <span>{faltan === 1 ? 'Abrir 1 proyecto nuevo' : `Abrir ${faltan} proyectos nuevos`}</span>
            </button>
          )}
          {(!equipo || equipo.enlace?.edita) && (
            <Anadir uno className="tableros-mas" texto="Nuevo proyecto" sitio="Nombre del proyecto" onNuevo={onNuevo} />
          )}
        </Grupo>
        {equipo && <DelEquipo key={lugar} espacio={equipo} />}
        {!equipo && disponible && !espacios.length && (
          <Grupo nombre="Equipo">
            <button className="tableros-mas" data-sin-ia onClick={() => useNube.setState({ dialogo: 'espacio' })} title="Crear espacio de equipo">
              <Plus size={16} aria-hidden /> <span>Crear espacio de equipo</span>
            </button>
          </Grupo>
        )}
      </div>
      {disponible && (
        <div className="tableros-cuenta" data-sin-ia>
          <button onClick={() => useNube.setState({ dialogo: 'unirme' })} title="Tengo una invitación">
            <Mail size={16} aria-hidden /> <span>Tengo una invitación</span>
          </button>
          <button onClick={() => useNube.setState({ dialogo: 'cuenta' })} title="Tu cuenta">
            {cuenta ? <Retrato nombre={cuenta.nombre} foto={cuenta.foto} size={20} /> : <User size={16} aria-hidden />}
            {cuenta ? <span translate="no">{cuenta.nombre}</span> : <span>Entrar con Google</span>}
          </button>
        </div>
      )}
    </nav>
  )
}
