/**
 * Compartir una carpeta o el proyecto abierto por Google Drive: entrar (en el navegador de la persona), invitar, cambiar qué
 * puede hacer cada quien y, en un proyecto, el turno y quién cambió qué. Todo es `data-sin-ia`: a quién se le da acceso
 * lo decide la persona, no una IA que maneje la aplicación.
 */
import { useEffect, useState, type ReactNode } from 'react'
import { compartirProyecto, darTurno, dejarDeCompartir, historialDe, pedir, sincronizarAhora, situacion, unirmeAlProyecto, useCompartido } from '../compartido'
import { Briefcase, Copy, FolderOpen, Lock, Pencil, RefreshCw, User, Users, X } from '../icons'
import { locale, tr } from '../i18n/lang'
import { nombreDe, type Cambio } from '../model/nube'
import { contar } from '../model/tablero'
import { abrirTableros, compartirTablero, crearEspacio, espaciosDe, salirDelEspacio, traerEspacio } from '../espacios'
import { abrirInvitacion, cancelarEntrada, entrar, invitacion, mensaje, ponerTableroCompartido, salirDeLaCuenta, useNube, type Tablero } from '../nube'
import { nubeApi, type Enlace, type Papel, type PersonaConPapel } from '../nubeApi'
import { tarjetaDe } from '../cliente'
import { ask, notify, useStore } from '../store'
import { ParaCliente } from './ParaCliente'
import { Sheet } from './Sheet'

const cerrar = () => useNube.setState({ dialogo: null })

export function Retrato({ nombre, foto, size = 26 }: { nombre: string; foto?: string | null; size?: number }) {
  const [rota, setRota] = useState(false)
  const inicial = nombre.trim().charAt(0).toUpperCase() || '·'
  return (
    <span className="retrato" style={{ width: size, height: size, fontSize: size * 0.44 }} aria-hidden>
      {foto && !rota ? <img src={foto} alt="" referrerPolicy="no-referrer" onError={() => setRota(true)} /> : inicial}
    </span>
  )
}

const fecha = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

/** Quién hizo qué, lo último arriba. */
export function Historial({ cambios }: { cambios: Cambio[] }) {
  if (!cambios.length) return <p className="note">Aún no hay cambios.</p>
  return (
    <ul className="historial">
      {cambios.map((c) => (
        <li key={c.id}>
          <Retrato nombre={c.nombre} size={24} />
          <div>
            <p>
              <strong>{c.nombre}</strong> <span>{contar(c)}</span>
            </p>
            <time>{fecha.format(c.en)}</time>
          </div>
        </li>
      ))}
    </ul>
  )
}

/** Entrar con Google. Se abre el navegador de siempre; aquí solo se espera. */
export function Entrar({ children }: { children?: ReactNode }) {
  const { esperando, disponible } = useNube()
  if (!disponible) return <p className="note">Esta copia no trae el acceso a Google. Descarga Prime Cut Pro desde primecutpro.app.</p>
  return (
    <div className="nube-entrar" data-sin-ia>
      {children}
      {esperando ? (
        <div className="nube-espera" role="status">
          <span>Termina en tu navegador</span>
          <button type="button" className="secondary" onClick={cancelarEntrada}>
            Cancelar
          </button>
        </div>
      ) : (
        <button type="button" className="primary" onClick={() => void entrar()}>
          Entrar con Google
        </button>
      )}
      <p className="note">Prime Cut Pro solo ve los archivos que crea y los que tú elijas.</p>
    </div>
  )
}

const PAPELES: [Papel, string][] = [
  ['edita', 'Puede editar'],
  ['mira', 'Solo mira'],
]

function Personas({ enlace, titulo }: { enlace: Enlace; titulo: string }) {
  const [personas, setPersonas] = useState<PersonaConPapel[] | null>(null)
  const [correo, setCorreo] = useState('')
  const [papel, setPapel] = useState<Papel>('edita')
  const [ocupado, setOcupado] = useState(false)
  const cuenta = useNube((s) => s.cuenta)

  useEffect(() => {
    let vigente = true
    nubeApi.personas(enlace.carpeta).then(
      (p) => vigente && setPersonas(p),
      // Quien solo mira no puede ver la lista entera: no es un fallo.
      () => vigente && setPersonas([]),
    )
    return () => {
      vigente = false
    }
  }, [enlace.carpeta])

  const hacer = async (algo: () => Promise<PersonaConPapel[]>) => {
    setOcupado(true)
    try {
      setPersonas(await algo())
      return true
    } catch (e) {
      notify(mensaje(e), { kind: 'error', key: 'nube' })
      return false
    } finally {
      setOcupado(false)
    }
  }
  const invitar = async () => {
    if (!(await hacer(() => nubeApi.invitar(enlace.carpeta, correo.trim(), papel, invitacion(titulo, enlace))))) return
    notify('Invitación enviada.', { kind: 'success', key: 'nube' })
    setCorreo('')
  }

  return (
    <>
      {enlace.comparte && (
        <div className="nube-invitar">
          <input
            type="email"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return
              e.preventDefault()
              if (correo.includes('@') && !ocupado) void invitar()
            }}
            placeholder="Correo de Google"
            aria-label="Correo de Google"
          />
          <select value={papel} onChange={(e) => setPapel(e.target.value as Papel)} aria-label="Qué puede hacer">
            {PAPELES.map(([id, nombre]) => (
              <option key={id} value={id}>
                {nombre}
              </option>
            ))}
          </select>
          <button type="button" className="secondary" disabled={!correo.includes('@') || ocupado} onClick={() => void invitar()}>
            Invitar
          </button>
        </div>
      )}
      <ul className="nube-personas" aria-busy={personas === null}>
        {(personas ?? []).map((p) => (
          <li key={p.id}>
            <Retrato nombre={p.nombre} foto={p.foto} />
            <div>
              <strong>{p.nombre}</strong>
              <span>{p.correo}</span>
            </div>
            {p.papel === 'dueño' || !enlace.comparte || p.correo === cuenta?.correo ? (
              <em>{p.papel === 'dueño' ? 'Dueño' : p.papel === 'edita' ? 'Puede editar' : 'Solo mira'}</em>
            ) : (
              <>
                <select value={p.papel} disabled={ocupado} onChange={(e) => void hacer(() => nubeApi.papel(enlace.carpeta, p.id, e.target.value as Papel))} aria-label={`Qué puede hacer ${p.nombre}`}>
                  {PAPELES.map(([id, nombre]) => (
                    <option key={id} value={id}>
                      {nombre}
                    </option>
                  ))}
                </select>
                <button type="button" className="icon" disabled={ocupado} onClick={() => void hacer(() => nubeApi.quitar(enlace.carpeta, p.id))} aria-label={`Quitar a ${p.nombre}`} title="Quitar">
                  <X size={14} />
                </button>
              </>
            )}
          </li>
        ))}
      </ul>
      <div className="nube-acciones">
        <button
          type="button"
          className="secondary"
          onClick={() => void navigator.clipboard.writeText(invitacion(titulo, enlace)).then(() => notify('Invitación copiada.', { kind: 'success', key: 'nube' }))}
        >
          <Copy size={14} aria-hidden /> Copiar invitación
        </button>
        <button type="button" className="secondary" onClick={() => void nubeApi.ver(enlace.carpeta)}>
          <FolderOpen size={14} aria-hidden /> Ver en Drive
        </button>
      </div>
    </>
  )
}

/** Dónde va lo que se comparte: un proyecto, en un espacio; un video, en un proyecto compartido. Sin ninguno no se pregunta. */
function Donde({ video, valor, onCambio }: { video?: boolean; valor: string; onCambio: (donde: string) => void }) {
  const tableros = useNube((s) => s.tableros)
  const espacios = espaciosDe(tableros).filter((e) => e.enlace?.edita)
  const proyectos = video ? Object.values(tableros).filter((t) => t.doc.clase === 'tablero' && t.enlace?.edita) : []
  const ruta = ({ doc, enlace }: Tablero) => (enlace?.espacio && tableros[enlace.espacio] ? `${nombreDe(tableros[enlace.espacio].doc)} › ${nombreDe(doc)}` : nombreDe(doc))
  const sitios = [...proyectos, ...espacios.filter((e) => !proyectos.some((c) => c.enlace?.espacio === e.doc.id))]
    .map((t) => ({ id: t.doc.id, nombre: ruta(t) }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, locale))
  if (!sitios.length) return null
  return (
    <label className="field">
      <span>Dónde</span>
      <select value={valor} onChange={(e) => onCambio(e.target.value)}>
        <option value="">Solo con quien invites</option>
        {sitios.map((s) => (
          <option key={s.id} value={s.id} translate="no">
            {s.nombre}
          </option>
        ))}
      </select>
    </label>
  )
}

function CrearEspacio() {
  const cuenta = useNube((s) => s.cuenta)
  const [nombre, setNombre] = useState('')
  const [creando, setCreando] = useState(false)
  const crear = async () => {
    if (!cuenta) return cerrar()
    setCreando(true)
    try {
      const id = await crearEspacio(nombre.trim())
      if (id) useNube.setState({ dialogo: { clase: 'espacio', id } })
    } catch (e) {
      notify(mensaje(e), { kind: 'error', key: 'nube' })
      setCreando(false)
    }
  }
  return (
    <Sheet title="Espacio de equipo" action={!cuenta ? 'Listo' : creando ? 'Creando' : 'Crear'} disabled={Boolean(cuenta) && (creando || !nombre.trim())} only={!cuenta} onSubmit={() => void crear()} onClose={cerrar}>
      {!cuenta ? (
        <Entrar>
          <p>Invitas una vez y tu equipo ve todos sus proyectos.</p>
        </Entrar>
      ) : (
        <>
          <label className="field">
            <span>Nombre</span>
            <input value={nombre} autoFocus maxLength={60} onChange={(e) => setNombre(e.target.value)} placeholder="Mi estudio" />
          </label>
          <p className="note">Invitas una vez y tu equipo ve todos sus proyectos.</p>
        </>
      )}
    </Sheet>
  )
}

function CompartirEspacio({ id }: { id: string }) {
  const espacio = useNube((s) => s.tableros[id])
  if (!espacio?.enlace) return null
  const nombre = nombreDe(espacio.doc)
  const salir = async () => {
    const si = await ask({ title: `¿Quitar «${nombre}» de este equipo?`, text: 'Sus proyectos dejan de verse aquí. En Google Drive no cambia nada.', action: 'Quitar' })
    if (!si) return
    cerrar()
    await salirDelEspacio(id)
  }
  return (
    <Sheet
      title={nombre}
      action="Listo"
      only
      onSubmit={cerrar}
      onClose={cerrar}
      aside={
        <button type="button" className="link" onClick={() => void salir()}>
          Quitar de este equipo
        </button>
      }
    >
      <Personas enlace={espacio.enlace} titulo={nombre} />
    </Sheet>
  )
}

function CompartirTablero({ id }: { id: string }) {
  const tablero = useNube((s) => s.tableros[id])
  const cuenta = useNube((s) => s.cuenta)
  const [creando, setCreando] = useState(false)
  const [donde, setDonde] = useState('')
  if (!tablero) return null
  const nombre = nombreDe(tablero.doc)
  const crear = async () => {
    if (tablero.enlace || !cuenta) return cerrar()
    setCreando(true)
    try {
      await compartirTablero(id, donde || undefined)
      if (donde) useNube.setState({ dialogo: { clase: 'espacio', id: donde } })
    } catch (e) {
      notify(mensaje(e), { kind: 'error', key: 'nube' })
    } finally {
      setCreando(false)
    }
  }
  return (
    <Sheet title={`Compartir «${nombre}»`} action={tablero.enlace || !cuenta ? 'Listo' : creando ? 'Creando' : 'Compartir'} disabled={creando} only={Boolean(tablero.enlace) || !cuenta} onSubmit={() => void crear()} onClose={cerrar}>
      {!cuenta ? (
        <Entrar>
          <p>El proyecto se guarda en tu Google Drive y tú decides quién lo ve.</p>
        </Entrar>
      ) : tablero.enlace ? (
        <Personas enlace={tablero.enlace} titulo={nombre} />
      ) : (
        <>
          <p>Se guarda en Google Drive. Después invitas a quien quieras, para editar o solo para mirar.</p>
          <Donde valor={donde} onCambio={setDonde} />
        </>
      )}
    </Sheet>
  )
}

function CompartirProyecto({ id }: { id: string }) {
  const vinculo = useCompartido((s) => s.vinculos[id])
  const { subiendo, problema } = useCompartido()
  const progreso = useNube((s) => s.progreso)
  const cuenta = useNube((s) => s.cuenta)
  const nombre = useStore((s) => s.project) ?? 'Video'
  const [parte, setParte] = useState<'personas' | 'cambios'>('personas')
  const [creando, setCreando] = useState(false)
  // Si ya está en una carpeta compartida, se queda en ella.
  const [donde, setDonde] = useState(() => {
    const suya = tarjetaDe(id)?.tablero
    return suya && useNube.getState().tableros[suya]?.enlace?.edita ? suya : ''
  })
  const crear = async () => {
    if (vinculo || !cuenta) return cerrar()
    setCreando(true)
    try {
      await compartirProyecto(donde || undefined)
    } catch (e) {
      notify(mensaje(e), { kind: 'error', key: 'nube' })
    } finally {
      setCreando(false)
    }
  }
  const { mio, turno } = situacion(vinculo)
  const estado = problema ?? (subiendo ? (progreso === null ? 'Subiendo' : `Subiendo ${Math.round(progreso * 100)} %`) : vinculo?.pendiente ? 'Cambios por subir' : 'Al día')
  const dejar = async () => {
    const si = await ask({ title: `¿Dejar de compartir «${nombre}»?`, text: 'El video se queda en este equipo. La carpeta sigue en Google Drive.', action: 'Dejar de compartir' })
    if (si) await dejarDeCompartir(id)
  }
  return (
    <Sheet
      title={`Compartir «${nombre}»`}
      action={vinculo || !cuenta ? 'Listo' : creando ? 'Creando' : 'Compartir'}
      disabled={creando}
      only={Boolean(vinculo) || !cuenta}
      onSubmit={() => void crear()}
      onClose={cerrar}
      aside={
        vinculo && (
          <button type="button" className="link" onClick={() => void dejar()}>
            Dejar de compartir
          </button>
        )
      }
    >
      {!cuenta ? (
        <Entrar>
          <p>El video y sus archivos se guardan en tu Google Drive y tú decides quién entra.</p>
        </Entrar>
      ) : !vinculo ? (
        <>
          <p>El video y sus archivos se suben a Google Drive. Edita una persona a la vez y a las demás se les pone al día solo.</p>
          <Donde video valor={donde} onCambio={setDonde} />
          <ParaCliente destino={{ proyecto: id, nombre }} />
        </>
      ) : (
        <>
          <div className="nube-turno" data-mio={mio}>
            {mio ? <Pencil size={15} aria-hidden /> : <Lock size={15} aria-hidden />}
            <div>
              <strong>{mio ? 'Editas tú' : turno ? `Edita ${turno}` : 'Nadie está editando'}</strong>
              <span>{estado}</span>
            </div>
            {mio ? (
              <button type="button" className="secondary" onClick={() => void darTurno()}>
                Dar el turno
              </button>
            ) : (
              vinculo.enlace.edita && (
                <button type="button" className="secondary" onClick={() => void pedir()}>
                  {turno ? 'Pedir turno' : 'Editar yo'}
                </button>
              )
            )}
            <button type="button" className="icon" disabled={subiendo} onClick={() => void sincronizarAhora()} aria-label="Sincronizar ahora" title="Sincronizar ahora">
              <RefreshCw size={15} />
            </button>
          </div>
          <div className="nube-partes" role="tablist" aria-label="Compartir">
            <button type="button" role="tab" aria-selected={parte === 'personas'} onClick={() => setParte('personas')}>
              Personas
            </button>
            <button type="button" role="tab" aria-selected={parte === 'cambios'} onClick={() => setParte('cambios')}>
              Cambios
            </button>
          </div>
          {parte === 'personas' ? <Personas enlace={vinculo.enlace} titulo={nombre} /> : <Historial cambios={historialDe(vinculo)} />}
          <ParaCliente destino={{ proyecto: id, nombre }} />
        </>
      )}
    </Sheet>
  )
}

function Unirme() {
  const cuenta = useNube((s) => s.cuenta)
  const esperando = useNube((s) => s.esperando)
  const [texto, setTexto] = useState('')
  const [abriendo, setAbriendo] = useState(false)
  const unirme = async () => {
    setAbriendo(true)
    try {
      const { doc, enlace } = await abrirInvitacion(texto)
      if (doc.clase !== 'proyecto') {
        ponerTableroCompartido(doc, enlace)
        if (doc.clase === 'espacio') await traerEspacio(doc.id, true)
      } else {
        await unirmeAlProyecto(doc, enlace)
        useNube.setState({ dialogo: null, abierta: false })
      }
    } catch (e) {
      notify(mensaje(e), { kind: 'error', key: 'nube' })
    } finally {
      setAbriendo(false)
    }
  }
  return (
    <Sheet title="Tengo una invitación" action={!cuenta ? 'Listo' : abriendo ? 'Abriendo' : 'Abrir'} disabled={Boolean(cuenta) && (abriendo || !texto.trim())} only={!cuenta} onSubmit={() => (cuenta ? void unirme() : cerrar())} onClose={cerrar}>
      {!cuenta ? (
        <Entrar>
          <p>Entra con el correo al que te invitaron.</p>
        </Entrar>
      ) : (
        <>
          <label className="field">
            <span>Mensaje o código de la invitación</span>
            <textarea rows={4} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="primecut:…" />
          </label>
          <p className="note">{esperando ? 'Elige los archivos en tu navegador y vuelve aquí.' : 'La primera vez, Google te pide elegir los archivos compartidos.'}</p>
        </>
      )}
    </Sheet>
  )
}

function Cuenta() {
  const cuenta = useNube((s) => s.cuenta)
  return (
    <Sheet
      title="Tu cuenta"
      action="Listo"
      only
      onSubmit={cerrar}
      onClose={cerrar}
      aside={
        cuenta && (
          <button type="button" className="link" onClick={() => void salirDeLaCuenta()}>
            Salir de la cuenta
          </button>
        )
      }
    >
      {cuenta ? (
        <div className="nube-cuenta">
          <Retrato nombre={cuenta.nombre} foto={cuenta.foto} size={44} />
          <div>
            <strong>{cuenta.nombre}</strong>
            <span>{cuenta.correo}</span>
          </div>
        </div>
      ) : (
        <Entrar>
          <p>Para compartir proyectos y videos por tu Google Drive.</p>
        </Entrar>
      )}
    </Sheet>
  )
}

/** El diálogo que toque; va una sola vez, por encima de todo. */
export function DialogosNube() {
  const dialogo = useNube((s) => s.dialogo)
  if (!dialogo) return null
  return (
    <div data-sin-ia>
      {dialogo === 'unirme' ? (
        <Unirme />
      ) : dialogo === 'cuenta' ? (
        <Cuenta />
      ) : dialogo === 'espacio' ? (
        <CrearEspacio />
      ) : dialogo.clase === 'espacio' ? (
        <CompartirEspacio key={dialogo.id} id={dialogo.id} />
      ) : dialogo.clase === 'tablero' ? (
        <CompartirTablero id={dialogo.id} />
      ) : (
        <CompartirProyecto id={dialogo.id} />
      )}
    </div>
  )
}

/**
 * Lo del equipo, junto a los botones de archivo: los espacios, compartir el video (y quién lo edita) y, si ya se comparte,
 * ponerlo al día. `tip` pone el nombre de cada botón como lo enseñe esa barra.
 */
export function BotonesEquipo({ tip }: { tip: (texto: string) => object }) {
  const id = useStore((s) => s.projectId)
  const vinculo = useCompartido((s) => (id ? s.vinculos[id] : undefined))
  const { subiendo, problema } = useCompartido()
  const progreso = useNube((s) => s.progreso)
  const { mio, turno } = situacion(vinculo)
  const compartir = !vinculo ? 'Compartir el video' : mio ? 'Compartido: editas tú' : turno ? `Compartido: edita ${turno}` : 'Compartido'
  const estado = problema ?? (subiendo ? (progreso === null ? 'Subiendo' : `Subiendo ${Math.round(progreso * 100)} %`) : vinculo?.pendiente ? 'Cambios por subir' : 'Al día')
  return (
    <>
      <button className="icon" onClick={() => void abrirTableros()} {...tip('Espacios')} aria-label="Espacios">
        <Briefcase size={17} aria-hidden />
      </button>
      {id && (
        <button className="icon nube-boton" data-sin-ia onClick={() => useNube.setState({ dialogo: { clase: 'proyecto', id } })} {...tip(compartir)} aria-label={compartir}>
          <Users size={17} aria-hidden />
          {vinculo && <i data-mio={mio} aria-hidden />}
        </button>
      )}
      {vinculo && (
        <button className="icon nube-boton nube-al-dia" data-sin-ia data-subiendo={subiendo} disabled={subiendo} onClick={() => void sincronizarAhora()} {...tip(`Sincronizar · ${tr(estado)}`)} aria-label="Sincronizar ahora">
          <RefreshCw size={17} aria-hidden />
          {(problema || vinculo.pendiente) && !subiendo && <i aria-hidden />}
        </button>
      )}
    </>
  )
}

/** Encima del editor cuando edita otra persona: se ve todo, pero no se cambia. */
export function FranjaCompartido() {
  const id = useCompartido((s) => s.id)
  const vinculo = useCompartido((s) => (s.id ? s.vinculos[s.id] : undefined))
  useCompartido((s) => s.visto)
  if (!id || !vinculo) return null
  const { puede, turno } = situacion(vinculo)
  if (puede) return null
  return (
    <div className="nube-franja" role="status">
      <User size={15} aria-hidden />
      <span>{turno ? `Edita ${turno}. Los cambios te llegan solos.` : 'Solo para mirar. Los cambios te llegan solos.'}</span>
      {vinculo.enlace.edita && (
        <button className="secondary" data-sin-ia onClick={() => void pedir()}>
          Pedir turno
        </button>
      )}
    </div>
  )
}
