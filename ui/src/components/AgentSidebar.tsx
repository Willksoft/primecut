/**
 * La barra lateral de la pantalla «Agente», como la de un gestor de agentes: arriba, conversación
 * nueva, proyecto nuevo y los programas de fuera; luego los proyectos con sus conversaciones y las
 * conversaciones sueltas (los videos nuevos que aún no se abrieron); abajo, los ajustes del modelo.
 */
import { useMemo, useState, type ReactNode } from 'react'
import { elegirConversacion, nuevaConversacion, quitarConversacion, useAgente, verAjustes, type Conversacion } from '../agente'
import { Folder, FolderOpen, FolderPlus, Plus, Puzzle, Settings, SlidersHorizontal, Trash2 } from '../icons'
import { useStore } from '../store'
import { locale } from '../i18n/lang'

/** «hace 5 min», «ayer»… para la lista. */
export function hace(ms: number, ahora = Date.now()): string {
  const s = Math.max(0, Math.round((ahora - ms) / 1000))
  if (s < 60) return 'ahora'
  if (s < 3600) return `${Math.floor(s / 60)} min`
  if (s < 86_400) return `${Math.floor(s / 3600)} h`
  if (s < 2 * 86_400) return 'ayer'
  if (s < 30 * 86_400) return `${Math.floor(s / 86_400)} d`
  return new Date(ms).toLocaleDateString(locale, { day: 'numeric', month: 'short' })
}

/** Lo que dice el punto de cada conversación. */
export function estadoDe(c: Conversacion, enMarcha: string | null): 'trabajando' | 'pregunta' | 'decidir' | 'listo' | 'parado' | null {
  if (c.id === enMarcha) return 'trabajando'
  const fin = c.turnos.at(-1)?.resumen
  if (fin?.estado === 'pregunta') return 'pregunta'
  if (c.conflicto || (!c.proyectoId && c.resultado)) return 'decidir'
  if (!fin) return null
  return fin.estado === 'terminado' ? 'listo' : 'parado'
}

const ESTADOS = { trabajando: 'trabajando', pregunta: 'te pregunta algo', decidir: 'espera que decidas', listo: 'terminado', parado: 'parado' } as const

function Fila({ c, activa, enMarcha }: { c: Conversacion; activa: boolean; enMarcha: string | null }) {
  const estado = estadoDe(c, enMarcha)
  return (
    <li className="agente-conv" data-activa={activa || undefined}>
      <button onClick={() => elegirConversacion(c.id)} aria-current={activa || undefined} title={estado ? `${c.titulo} (${ESTADOS[estado]})` : c.titulo}>
        <span>{c.titulo}</span>
        {/* Sin puntos: lo que trabaja lo dice con la palabra en degradado y lo que espera una decisión, en ámbar. */}
        {estado === 'trabajando' ? (
          <small className="agente-vivo">trabajando</small>
        ) : estado === 'decidir' || estado === 'pregunta' ? (
          <small className="agente-conv-espera">{estado === 'pregunta' ? 'pregunta' : 'decide'}</small>
        ) : (
          <small>{hace(c.actualizada)}</small>
        )}
      </button>
      {estado !== 'trabajando' && (
        <button className="icon agente-quitar" onClick={() => quitarConversacion(c.id)} aria-label={`Quitar «${c.titulo}» de la lista`} title="Quitar de la lista (el proyecto no se borra)">
          <Trash2 size={13} />
        </button>
      )}
    </li>
  )
}

/** El título de un apartado, con su botón a la derecha. */
function Apartado({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="agente-apartado">
      <h4>{titulo}</h4>
      {children}
    </div>
  )
}

export function AgentSidebar({ onOtros }: { onOtros: () => void }) {
  const conversaciones = useAgente((s) => s.conversaciones)
  const activa = useAgente((s) => s.activa)
  const destino = useAgente((s) => s.destino)
  const enMarcha = useAgente((s) => s.enMarcha)
  const busqueda = useAgente((s) => s.busqueda)
  const ajustando = useAgente((s) => s.ajustando)
  const proyectos = useStore((s) => s.projects)
  const abierto = useStore((s) => s.projectId)
  const activaProyecto = conversaciones.find((c) => c.id === activa)?.proyectoId ?? (activa === null ? destino : null)
  const [abiertos, setAbiertos] = useState<Set<string>>(() => new Set([activaProyecto, abierto].filter((x): x is string => Boolean(x))))
  const [soloConConversaciones, setSoloConConversaciones] = useState(false)

  const q = busqueda.trim().toLowerCase()
  const coincide = (c: Conversacion) => !q || c.titulo.toLowerCase().includes(q) || c.turnos.some((t) => t.encargo.toLowerCase().includes(q))
  const porProyecto = useMemo(() => {
    const m = new Map<string, Conversacion[]>()
    for (const c of conversaciones) if (c.proyectoId) m.set(c.proyectoId, [...(m.get(c.proyectoId) ?? []), c])
    return m
  }, [conversaciones])
  const ultima = (id: string) => Math.max(proyectos.find((p) => p.id === id)?.modified ?? 0, ...(porProyecto.get(id) ?? []).map((c) => c.actualizada))
  const lista = [...proyectos]
    .filter((p) => !soloConConversaciones || porProyecto.has(p.id) || p.id === abierto)
    .filter((p) => !q || p.name.toLowerCase().includes(q) || (porProyecto.get(p.id) ?? []).some(coincide))
    .sort((a, b) => ultima(b.id) - ultima(a.id))
  const sueltas = conversaciones.filter((c) => !c.proyectoId && coincide(c))
  const alternar = (id: string) =>
    setAbiertos((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })

  return (
    <nav className="agente-lado" id="agente-lado" aria-label="Proyectos y conversaciones">
      <div className="agente-acciones">
        <button className="agente-accion agente-nueva borde-holo" onClick={() => nuevaConversacion()} title="Sobre el proyecto abierto o, si está vacío, un video nuevo">
          <Plus size={16} aria-hidden /> Nueva conversación
        </button>
        <button className="agente-accion" onClick={() => nuevaConversacion(null)} title="Un video nuevo desde cero">
          <FolderPlus size={16} aria-hidden /> Proyecto nuevo
        </button>
        <button className="agente-accion" onClick={onOtros} title="Conecta Claude Code, Codex, Cursor y otros programas por MCP">
          <Puzzle size={16} aria-hidden /> Otros programas
        </button>
      </div>

      <div className="agente-secciones">
        <section>
          <Apartado titulo="Proyectos">
            <button
              className="icon"
              onClick={() => setSoloConConversaciones((s) => !s)}
              aria-pressed={soloConConversaciones}
              aria-label="Solo los que tienen conversaciones"
              title={soloConConversaciones ? 'Enseñar todos los proyectos' : 'Solo los que tienen conversaciones'}
            >
              <SlidersHorizontal size={14} />
            </button>
          </Apartado>
          {lista.length === 0 && <p className="agente-nada">{q ? 'Nada con ese nombre.' : 'Aún no hay proyectos.'}</p>}
          <ul>
            {lista.map((p) => {
              const suyas = (porProyecto.get(p.id) ?? []).filter(coincide)
              // Lo que trabaja o espera una decisión no queda escondido dentro de un proyecto plegado.
              const urge = suyas.some((c) => {
                const e = estadoDe(c, enMarcha)
                return e === 'trabajando' || e === 'decidir' || e === 'pregunta'
              })
              const desplegado = abiertos.has(p.id) || (q !== '' && suyas.length > 0) || urge
              const Carpeta = desplegado ? FolderOpen : Folder
              return (
                <li key={p.id} className="agente-proyecto" data-elegido={activaProyecto === p.id || undefined}>
                  <div className="agente-proyecto-fila">
                    <button className="agente-proyecto-nombre" onClick={() => alternar(p.id)} aria-expanded={desplegado} title={p.name}>
                      <Carpeta size={16} aria-hidden />
                      <span>{p.name}</span>
                      {p.id === abierto && <small>abierto</small>}
                    </button>
                    <button className="icon" onClick={() => nuevaConversacion(p.id)} aria-label={`Conversación nueva en «${p.name}»`} title="Conversación nueva en este proyecto">
                      <Plus size={14} />
                    </button>
                  </div>
                  {desplegado && (
                    <ul className="agente-convs">
                      {suyas.length === 0 && <li className="agente-nada">Sin conversaciones</li>}
                      {suyas.map((c) => (
                        <Fila key={c.id} c={c} activa={c.id === activa} enMarcha={enMarcha} />
                      ))}
                    </ul>
                  )}
                </li>
              )
            })}
          </ul>
        </section>

        <section>
          <Apartado titulo="Conversaciones">
            <button className="icon" onClick={() => nuevaConversacion(null)} aria-label="Conversación nueva para un video nuevo" title="Un video nuevo, sin proyecto">
              <Plus size={14} />
            </button>
          </Apartado>
          {sueltas.length === 0 ? (
            <p className="agente-nada">{q ? 'Ninguna con esas palabras.' : 'Los videos nuevos salen aquí hasta que los abras.'}</p>
          ) : (
            <ul>
              {sueltas.map((c) => (
                <Fila key={c.id} c={c} activa={c.id === activa} enMarcha={enMarcha} />
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="agente-pie">
        <button className="agente-accion" data-activa={ajustando || undefined} onClick={() => verAjustes()} aria-expanded={ajustando}>
          <Settings size={16} aria-hidden /> Ajustes
        </button>
      </div>
    </nav>
  )
}
