/**
 * La barra lateral de la pantalla «Agente», como en un gestor de agentes: conversación nueva, buscar,
 * lo que está trabajando o espera una decisión, los videos nuevos y la lista de proyectos con las
 * conversaciones de cada uno.
 */
import { useMemo, useState } from 'react'
import { buscar, elegirConversacion, nuevaConversacion, quitarConversacion, useAgente, type Conversacion } from '../agente'
import { Agent, ArrowLeft, ChevronDown, ChevronRight, FolderPlus, Plus, Search, Trash2, User } from '../icons'
import { useStore } from '../store'

/** «hace 5 min», «ayer»… para la lista. */
export function hace(ms: number, ahora = Date.now()): string {
  const s = Math.max(0, Math.round((ahora - ms) / 1000))
  if (s < 60) return 'ahora'
  if (s < 3600) return `${Math.floor(s / 60)} min`
  if (s < 86_400) return `${Math.floor(s / 3600)} h`
  if (s < 2 * 86_400) return 'ayer'
  if (s < 30 * 86_400) return `${Math.floor(s / 86_400)} d`
  return new Date(ms).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })
}

/** Lo que dice el punto de cada conversación. */
export function estadoDe(c: Conversacion, enMarcha: string | null): 'trabajando' | 'decidir' | 'listo' | 'parado' | null {
  if (c.id === enMarcha) return 'trabajando'
  if (c.conflicto || (!c.proyectoId && c.resultado)) return 'decidir'
  const fin = c.turnos.at(-1)?.resumen
  if (!fin) return null
  return fin.estado === 'terminado' ? 'listo' : 'parado'
}

function Fila({ c, activa, enMarcha }: { c: Conversacion; activa: boolean; enMarcha: string | null }) {
  const estado = estadoDe(c, enMarcha)
  return (
    <li className="agente-conv" data-activa={activa || undefined}>
      <button onClick={() => elegirConversacion(c.id)} aria-current={activa || undefined} title={c.titulo}>
        <i className="agente-estado" data-estado={estado ?? undefined} aria-hidden />
        <span>{c.titulo}</span>
        <small>{hace(c.actualizada)}</small>
      </button>
      {estado !== 'trabajando' && (
        <button className="icon agente-quitar" onClick={() => quitarConversacion(c.id)} aria-label={`Quitar «${c.titulo}» de la lista`} title="Quitar de la lista (el proyecto no se borra)">
          <Trash2 size={13} />
        </button>
      )}
    </li>
  )
}

export function AgentSidebar({ onOtros, onVolver }: { onOtros: () => void; onVolver: () => void }) {
  const conversaciones = useAgente((s) => s.conversaciones)
  const activa = useAgente((s) => s.activa)
  const destino = useAgente((s) => s.destino)
  const enMarcha = useAgente((s) => s.enMarcha)
  const busqueda = useAgente((s) => s.busqueda)
  const proyectos = useStore((s) => s.projects)
  const abierto = useStore((s) => s.projectId)
  const activaProyecto = conversaciones.find((c) => c.id === activa)?.proyectoId ?? (activa === null ? destino : null)
  const [abiertos, setAbiertos] = useState<Set<string>>(() => new Set([activaProyecto, abierto].filter((x): x is string => Boolean(x))))

  const q = busqueda.trim().toLowerCase()
  const coincide = (c: Conversacion) => !q || c.titulo.toLowerCase().includes(q) || c.turnos.some((t) => t.encargo.toLowerCase().includes(q))
  const visibles = conversaciones.filter(coincide)
  const porProyecto = useMemo(() => {
    const m = new Map<string, Conversacion[]>()
    for (const c of conversaciones) if (c.proyectoId) m.set(c.proyectoId, [...(m.get(c.proyectoId) ?? []), c])
    return m
  }, [conversaciones])
  const ultima = (id: string) => Math.max(proyectos.find((p) => p.id === id)?.modified ?? 0, ...(porProyecto.get(id) ?? []).map((c) => c.actualizada))
  const lista = [...proyectos]
    .filter((p) => !q || p.name.toLowerCase().includes(q) || (porProyecto.get(p.id) ?? []).some(coincide))
    .sort((a, b) => ultima(b.id) - ultima(a.id))
  const bandeja = visibles.filter((c) => {
    const e = estadoDe(c, enMarcha)
    return e === 'trabajando' || e === 'decidir'
  })
  const nuevos = visibles.filter((c) => !c.proyectoId && !bandeja.includes(c))
  const alternar = (id: string) =>
    setAbiertos((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })

  return (
    <nav className="agente-lado" aria-label="Proyectos y conversaciones">
      <div className="agente-marca">
        <Agent size={18} aria-hidden />
        <strong>Agente</strong>
        <span className="agente-hueco" />
        <button className="icon" onClick={onVolver} aria-label="Volver al editor" title="Volver al editor (Esc)">
          <ArrowLeft size={16} />
        </button>
      </div>
      <div className="agente-acciones">
        <button className="agente-accion" data-activa={(activa === null && destino !== null) || undefined} onClick={() => nuevaConversacion()}>
          <Plus size={15} aria-hidden /> Nueva conversación
        </button>
        <button className="agente-accion" data-activa={(activa === null && destino === null) || undefined} onClick={() => nuevaConversacion(null)}>
          <FolderPlus size={15} aria-hidden /> Proyecto nuevo
        </button>
        <label className="agente-buscar">
          <Search size={14} aria-hidden />
          <input type="search" value={busqueda} onChange={(e) => buscar(e.target.value)} placeholder="Buscar" aria-label="Buscar proyectos y conversaciones" />
        </label>
      </div>

      <div className="agente-secciones">
        {bandeja.length > 0 && (
          <section>
            <h4>Ahora</h4>
            <ul>
              {bandeja.map((c) => (
                <Fila key={c.id} c={c} activa={c.id === activa} enMarcha={enMarcha} />
              ))}
            </ul>
          </section>
        )}
        {nuevos.length > 0 && (
          <section>
            <h4>Videos nuevos</h4>
            <ul>
              {nuevos.map((c) => (
                <Fila key={c.id} c={c} activa={c.id === activa} enMarcha={enMarcha} />
              ))}
            </ul>
          </section>
        )}
        <section>
          <h4>Proyectos</h4>
          {lista.length === 0 && <p className="agente-nada">{q ? 'Nada con ese nombre.' : 'Aún no hay proyectos.'}</p>}
          <ul>
            {lista.map((p) => {
              const suyas = (porProyecto.get(p.id) ?? []).filter(coincide)
              const desplegado = abiertos.has(p.id) || (q !== '' && suyas.length > 0)
              const Flecha = desplegado ? ChevronDown : ChevronRight
              return (
                <li key={p.id} className="agente-proyecto" data-elegido={activaProyecto === p.id || undefined}>
                  <div className="agente-proyecto-fila">
                    <button className="agente-proyecto-nombre" onClick={() => alternar(p.id)} aria-expanded={desplegado} title={p.name}>
                      <Flecha size={13} aria-hidden />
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
      </div>

      <div className="agente-pie">
        <button className="agente-accion" onClick={onOtros}>
          <User size={15} aria-hidden /> Otros programas
        </button>
      </div>
    </nav>
  )
}
