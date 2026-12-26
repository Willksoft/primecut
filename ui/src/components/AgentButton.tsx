/** El botón «Agente» de la cabecera. Está aparte de su pantalla, que solo se carga al abrirla. */
import { useAgente, type Conversacion } from '../agente'
import { Agent, Bot, Pencil } from '../icons'
import { usePersonajeFuera } from '../islandSpace'
import { useMascotaActiva } from '../mascota.ts'
import { useStore } from '../store'
import { MenuButton } from './ModuleHeader'
import { Personaje } from './Personaje'

/** Lo que dice el punto de cada conversación. */
export function estadoDe(c: Conversacion, enMarcha: string | null): 'trabajando' | 'pregunta' | 'decidir' | 'listo' | 'parado' | null {
  if (c.id === enMarcha) return 'trabajando'
  const fin = c.turnos.at(-1)?.resumen
  if (fin?.estado === 'pregunta') return 'pregunta'
  if (c.conflicto || (!c.proyectoId && c.resultado)) return 'decidir'
  if (!fin) return null
  return fin.estado === 'terminado' ? 'listo' : 'parado'
}

/**
 * El botón de arriba: deja elegir entre personalizar al personaje y abrir su pantalla. El personaje bota si está
 * trabajando y un punto avisa si tiene algo que enseñar. Si se ha ido a la isla, queda solo el texto. Con la mascota
 * apagada, lleva su icono y el punto late mientras trabaja.
 */
export function AgentButton({ onOpen }: { onOpen: () => void }) {
  const trabajando = useAgente((s) => s.enMarcha !== null)
  const pendiente = useAgente((s) =>
    s.conversaciones.some((c) => {
      const e = estadoDe(c, s.enMarcha)
      return e === 'decidir' || e === 'pregunta'
    }),
  )
  const activa = useMascotaActiva()
  const fuera = usePersonajeFuera() && activa
  return (
    <MenuButton
      look="agente-boton borde-holo"
      sinIa
      label="Agente"
      title="Pide un video al agente o cambia su aspecto"
      icon={
        <span className="agente-boton-cara" data-fuera={fuera || undefined}>
          {!activa ? <Agent size={16} aria-hidden /> : !fuera && <Personaje lado={17} animo={trabajando ? 'trabaja' : pendiente ? 'pregunta' : 'quieto'} />}
        </span>
      }
      extra={(trabajando ? !activa : pendiente) && <span className="agente-punto" data-estado={trabajando ? 'trabajando' : 'listo'} aria-hidden />}
      items={[
        { id: 'personalizar', label: 'Personalizar agente', icon: <Pencil size={16} />, run: () => useStore.setState({ dialog: 'mascota' }) },
        { id: 'abrir', label: 'Abrir harness', icon: <Bot size={16} />, run: onOpen },
      ]}
    />
  )
}
