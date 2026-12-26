/** El botón «Agente» de la cabecera. Está aparte de su pantalla, que solo se carga al abrirla. */
import { useAgente, type Conversacion } from '../agente'
import { Agent } from '../icons'
import { Rebote } from './Rebote'

/** Lo que dice el punto de cada conversación. */
export function estadoDe(c: Conversacion, enMarcha: string | null): 'trabajando' | 'pregunta' | 'decidir' | 'listo' | 'parado' | null {
  if (c.id === enMarcha) return 'trabajando'
  const fin = c.turnos.at(-1)?.resumen
  if (fin?.estado === 'pregunta') return 'pregunta'
  if (c.conflicto || (!c.proyectoId && c.resultado)) return 'decidir'
  if (!fin) return null
  return fin.estado === 'terminado' ? 'listo' : 'parado'
}

/** El botón de arriba: abre la pantalla; el punto dice si está trabajando o tiene algo que enseñar. */
export function AgentButton({ onOpen }: { onOpen: () => void }) {
  const trabajando = useAgente((s) => s.enMarcha !== null)
  const pendiente = useAgente((s) =>
    s.conversaciones.some((c) => {
      const e = estadoDe(c, s.enMarcha)
      return e === 'decidir' || e === 'pregunta'
    }),
  )
  return (
    <button className="agente-boton borde-holo" data-sin-ia onClick={onOpen} title="Pide un video o un cambio al agente">
      <Agent size={15} aria-hidden /> Agente {trabajando ? <Rebote /> : pendiente && <span className="agente-punto" data-estado="listo" aria-hidden />}
    </button>
  )
}
