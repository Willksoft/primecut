/**
 * La barra de la izquierda en los tableros. Arriba se elige el espacio en que se está (el propio o uno de equipo) y debajo
 * salen siempre los mismos tres grupos: sus tableros, sus proyectos y su equipo. En un espacio se invita una vez y se ve todo.
 */
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { unirmeAlProyecto, useCompartido } from '../compartido'
import { abrirCerrados, cerrarTableros, espaciosDe, quitarTablero } from '../espacios'
import { locale } from '../i18n/lang'
import { Check, ChevronDown, Download, Folder, LayoutGrid, Mail, Plus, Trash2, User, Users } from '../icons'
import { cosasDe, type Cosa } from '../model/espacio'
import { codigoDe, nombreDe } from '../model/nube'
import { abrirInvitacion, avisar, elegirLugar, useNube, type Tablero } from '../nube'
import { nubeApi, type PersonaConPapel } from '../nubeApi'
import { leaveProject } from '../projectFiles'
import { ask, openStored, useStore } from '../store'
import { Retrato } from './Compartir'

/** Los proyectos propios que se ven aquí; los demás están en el inicio. */
const RECIENTES = 6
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

async function abrirMio(id: string): Promise<void> {
  if (!(await leaveProject())) return
  cerrarTableros()
  await openStored(id)
}

async function borrar({ doc, enlace }: Tablero): Promise<void> {
  const si = await ask({
    title: `¿Borrar «${nombreDe(doc)}»?`,
    text: enlace?.espacio ? 'Se quita para todo el espacio. El archivo sigue en Google Drive.' : enlace ? 'Se quita de este equipo. Los demás lo siguen teniendo en Google Drive.' : 'Va a la papelera de Windows.',
    action: 'Borrar',
    danger: true,
  })
  if (si) await quitarTablero(doc.id)
}

function Uno({ tablero, activo, onElegir }: { tablero: Tablero; activo: boolean; onElegir: (id: string) => void }) {
  const { doc, enlace } = tablero
  const nombre = nombreDe(doc)
  return (
    <div className="tableros-uno" data-activo={activo}>
      <button onClick={() => onElegir(doc.id)} aria-current={activo || undefined} title={nombre}>
        <LayoutGrid size={16} aria-hidden /> <span translate="no">{nombre}</span>
        {enlace && !enlace.espacio && <Users size={13} aria-label="Compartido" />}
      </button>
      {!(enlace?.espacio && !enlace.edita) && (
        <button className="icon" onClick={() => void borrar(tablero)} aria-label={`Borrar ${nombre}`} title="Borrar">
          <Trash2 size={13} />
        </button>
      )}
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

function ProyectosMios() {
  const proyectos = useStore((s) => s.projects)
  const vinculos = useCompartido((s) => s.vinculos)
  const mios = proyectos.filter((p) => !vinculos[p.id]?.enlace.espacio).sort((a, b) => b.modified - a.modified)
  return (
    <Grupo nombre="Proyectos">
      {mios.slice(0, RECIENTES).map((p) => (
        <div key={p.id} className="tableros-uno">
          <button onClick={() => void abrirMio(p.id)} title={p.name}>
            <Folder size={16} aria-hidden /> <span translate="no">{p.name}</span>
          </button>
        </div>
      ))}
      {mios.length > RECIENTES && (
        <button className="tableros-mas" onClick={cerrarTableros} title="Ver todos los proyectos">
          <ChevronDown size={16} aria-hidden /> <span>Ver todos</span>
        </button>
      )}
      {!mios.length && <p>Aún no tienes proyectos.</p>}
    </Grupo>
  )
}

function DelEquipo({ espacio }: { espacio: Tablero }) {
  const { doc, enlace } = espacio
  const personas = usePersonasDe(enlace?.carpeta)
  const proyectos = cosasDe(doc).filter((c) => c.clase === 'proyecto')
  const verEquipo = () => useNube.setState({ dialogo: { clase: 'espacio', id: doc.id } })
  return (
    <>
      <Grupo nombre="Proyectos">
        {proyectos.map((c) => (
          <div key={c.id} className="tableros-uno">
            <button data-sin-ia onClick={() => void abrirDelEquipo(c, doc.id)} title={c.nombre}>
              <Folder size={16} aria-hidden /> <span translate="no">{c.nombre}</span>
            </button>
          </div>
        ))}
        {enlace?.edita ? (
          <button className="tableros-mas" data-sin-ia onClick={() => useNube.setState({ dialogo: { clase: 'meter', id: doc.id } })} title="Añadir proyecto">
            <Plus size={16} aria-hidden /> <span>Añadir proyecto</span>
          </button>
        ) : (
          !proyectos.length && <p>Aún no hay proyectos.</p>
        )}
      </Grupo>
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

/** `creando`: si se está eligiendo con qué empieza un tablero nuevo. */
export function ListaTableros({ creando, onElegir, onNuevo }: { creando: boolean; onElegir: (id: string) => void; onNuevo: (creando: boolean) => void }) {
  const { tableros, activo, lugar, cuenta, disponible, cerrados } = useNube()
  const espacios = espaciosDe(tableros)
  const equipo = espacios.find((e) => e.doc.id === lugar)
  // El que está a la vista sale siempre: recién creado en un espacio aún está subiendo.
  const suyos = Object.values(tableros)
    .filter((t) => t.doc.clase === 'tablero' && ((t.enlace?.espacio ?? '') === lugar || t.doc.id === activo))
    .sort((a, b) => nombreDe(a.doc).localeCompare(nombreDe(b.doc), locale))
  const faltan = cerrados[lugar]?.length ?? 0

  return (
    <nav className="tableros-lista" aria-label="Espacio de trabajo">
      <Selector
        espacios={espacios}
        lugar={lugar}
        onLugar={(id) => {
          onNuevo(false)
          elegirLugar(id)
        }}
      />
      <div className="tableros-cuerpo">
        <Grupo nombre="Tableros">
          {suyos.map((t) => (
            <Uno key={t.doc.id} tablero={t} activo={t.doc.id === activo && !creando} onElegir={onElegir} />
          ))}
          {faltan > 0 && (
            <button className="tableros-mas tableros-faltan" data-sin-ia onClick={() => void abrirCerrados(lugar)} title="Google pide confirmar una vez los archivos de otras personas">
              <Download size={16} aria-hidden /> <span>{faltan === 1 ? 'Abrir 1 tablero nuevo' : `Abrir ${faltan} tableros nuevos`}</span>
            </button>
          )}
          {(!equipo || equipo.enlace?.edita) && (
            <button className="tableros-mas" onClick={() => onNuevo(true)} aria-pressed={creando} title="Nuevo tablero">
              <Plus size={16} aria-hidden /> <span>Nuevo tablero</span>
            </button>
          )}
        </Grupo>
        {equipo ? <DelEquipo key={lugar} espacio={equipo} /> : <ProyectosMios />}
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
