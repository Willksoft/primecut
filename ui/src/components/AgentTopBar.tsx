/**
 * La barra de arriba de la pantalla «Agente», como la de un gestor de agentes: el logo, la barra
 * lateral, atrás y adelante entre conversaciones y buscar; a la derecha, la conversación que está
 * trabajando (si hay una), el menú y volver al editor.
 */
import { useEffect, useRef, useState } from 'react'
import { buscar, cerrarAgente, elegirConversacion, irA, puedeIr, useAgente, verAjustes } from '../agente'
import { ArrowLeft, ArrowRight, Ellipsis, LayoutPanelLeft, Search, X } from '../icons'
import { reloj } from '../model/agente'
import { Logo } from './Logo'
import { Rebote } from './Rebote'

/** La hora, cada segundo mientras `activo` (para los relojes de lo que está trabajando). */
export function useAhora(activo: boolean): number {
  const [ahora, setAhora] = useState(() => Date.now())
  useEffect(() => {
    if (!activo) return
    const id = window.setInterval(() => setAhora(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [activo])
  return ahora
}

/** El menú «⋮»: se cierra al elegir, al pulsar fuera o con Esc. */
function Menu({ onOtros }: { onOtros: () => void }) {
  const [abierto, setAbierto] = useState(false)
  const caja = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!abierto) return
    const fuera = (e: PointerEvent) => {
      if (!caja.current?.contains(e.target as Node)) setAbierto(false)
    }
    document.addEventListener('pointerdown', fuera, true)
    return () => document.removeEventListener('pointerdown', fuera, true)
  }, [abierto])
  const elegir = (hacer: () => void) => () => {
    setAbierto(false)
    hacer()
  }
  return (
    <div
      className="agente-mas"
      ref={caja}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && abierto) {
          e.preventDefault()
          setAbierto(false)
        }
      }}
    >
      <button className="icon" onClick={() => setAbierto((a) => !a)} aria-label="Más" aria-expanded={abierto} aria-haspopup="menu" title="Más">
        <Ellipsis size={16} />
      </button>
      {abierto && (
        <div className="agente-menu agente-menu-abajo" role="menu">
          <button role="menuitem" onClick={elegir(() => verAjustes(true))}>
            Modelo y clave
          </button>
          <button role="menuitem" onClick={elegir(onOtros)}>
            Otros programas
          </button>
        </div>
      )}
    </div>
  )
}

export function AgentTopBar({ lado, onLado, onOtros }: { lado: boolean; onLado: () => void; onOtros: () => void }) {
  const atras = useAgente((s) => puedeIr(s, 'atras'))
  const adelante = useAgente((s) => puedeIr(s, 'adelante'))
  const busqueda = useAgente((s) => s.busqueda)
  const enMarcha = useAgente((s) => s.enMarcha)
  const inicio = useAgente((s) => s.conversaciones.find((c) => c.id === s.enMarcha)?.turnos.at(-1)?.inicio ?? null)
  const [buscando, setBuscando] = useState(false)
  const ahora = useAhora(enMarcha !== null)
  const verBusqueda = buscando || busqueda !== ''
  const cerrarBusqueda = () => {
    buscar('')
    setBuscando(false)
  }

  return (
    <header className="agente-arriba">
      <div className="agente-arriba-inicio">
        <span className="agente-logo" title="Prime Cut Pro">
          <Logo size={22} />
        </span>
        <button className="icon" onClick={onLado} aria-expanded={lado} aria-controls="agente-lado" aria-label="Barra lateral" title={lado ? 'Ocultar la barra lateral' : 'Enseñar la barra lateral'}>
          <LayoutPanelLeft size={16} />
        </button>
        <button className="icon" onClick={() => irA('atras')} disabled={!atras} aria-label="Conversación anterior" title="Atrás">
          <ArrowLeft size={16} />
        </button>
        <button className="icon" onClick={() => irA('adelante')} disabled={!adelante} aria-label="Conversación siguiente" title="Adelante">
          <ArrowRight size={16} />
        </button>
        {verBusqueda ? (
          <label className="agente-busca">
            <Search size={14} aria-hidden />
            <input
              type="search"
              autoFocus
              value={busqueda}
              onChange={(e) => buscar(e.target.value)}
              onBlur={() => busqueda === '' && setBuscando(false)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.preventDefault()
                  cerrarBusqueda()
                }
              }}
              placeholder="Buscar proyectos y conversaciones"
              aria-label="Buscar proyectos y conversaciones"
            />
            {busqueda !== '' && (
              <button className="icon" onClick={cerrarBusqueda} aria-label="Borrar la búsqueda">
                <X size={12} />
              </button>
            )}
          </label>
        ) : (
          <button className="icon" onClick={() => setBuscando(true)} aria-label="Buscar" title="Buscar proyectos y conversaciones">
            <Search size={16} />
          </button>
        )}
      </div>
      <div className="agente-arriba-fin">
        {enMarcha && (
          <button className="agente-pastilla borde-holo" onClick={() => elegirConversacion(enMarcha)} title="Ir a la conversación que está trabajando">
            <span className="agente-vivo">Trabajando</span>
            <Rebote />
            <span className="agente-pastilla-reloj">{reloj(ahora - (inicio ?? ahora))}</span>
          </button>
        )}
        <Menu onOtros={onOtros} />
        <button className="agente-ir-editor" onClick={cerrarAgente} title="Volver al editor (Esc)">
          Volver al editor
        </button>
      </div>
    </header>
  )
}
