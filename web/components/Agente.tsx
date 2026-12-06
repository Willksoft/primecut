'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowUp, AudioLines, Clapperboard, Eye, FileText, Layers } from 'lucide-react'
import { useInView, useReducedMotion } from 'motion/react'

const PETICION = 'Haz un anuncio corto para mi producto'

const TAREAS = [
  { nombre: 'Guion al ritmo de la música', icono: FileText },
  { nombre: '12 capas animadas con nombre', icono: Layers },
  { nombre: 'Música y efectos de sonido', icono: AudioLines },
  { nombre: 'Miró los cuadros y lo revisó', icono: Eye },
  { nombre: 'Listo para abrir en el editor', icono: Clapperboard },
]

type Estado = 'espera' | 'curso' | 'hecho'

/** Panel de actividad: la petición se escribe y el agente va marcando tareas. Se repite mientras se ve. */
export function Agente() {
  const caja = useRef<HTMLDivElement>(null)
  const visto = useInView(caja, { amount: 0.5 })
  const quieto = useReducedMotion()
  const [texto, setTexto] = useState(PETICION)
  const [escribiendo, setEscribiendo] = useState(false)
  const [estados, setEstados] = useState<Estado[]>(TAREAS.map(() => 'hecho'))
  const [avance, setAvance] = useState(100)

  useEffect(() => {
    if (!visto || quieto) return
    let vivo = true
    const esperas: ReturnType<typeof setTimeout>[] = []
    const luego = (ms: number) => new Promise<void>((ok) => esperas.push(setTimeout(ok, ms)))

    const ciclo = async () => {
      while (vivo) {
        setEstados(TAREAS.map(() => 'espera'))
        setAvance(0)
        setTexto('')
        setEscribiendo(true)
        for (let i = 1; i <= PETICION.length && vivo; i++) {
          setTexto(PETICION.slice(0, i))
          await luego(38 + Math.random() * 45)
        }
        setEscribiendo(false)
        await luego(500)
        for (let t = 0; t < TAREAS.length && vivo; t++) {
          setEstados((e) => e.map((v, i) => (i === t ? 'curso' : v)))
          for (let a = 0; a <= 100 && vivo; a += 25) {
            setAvance(a)
            await luego(160)
          }
          setEstados((e) => e.map((v, i) => (i === t ? 'hecho' : v)))
        }
        await luego(3200)
      }
    }
    ciclo()
    return () => {
      vivo = false
      esperas.forEach(clearTimeout)
    }
  }, [visto, quieto])

  return (
    <div className="actividad" ref={caja}>
      <div className="actividad__cabeza">
        Actividad del agente
        <span className="insignia insignia--verde">
          <span className="insignia__punto" /> Conectado
        </span>
      </div>
      <div className="peticion" aria-label={`Petición: ${PETICION}`}>
        <span className="peticion__texto" data-escribiendo={escribiendo} aria-hidden="true">
          {texto}
        </span>
        <span className="peticion__enviar" aria-hidden="true">
          <ArrowUp />
        </span>
      </div>
      <ul className="tareas">
        {TAREAS.map((t, i) => {
          const Icono = t.icono
          const estado = estados[i]
          return (
            <li className="tarea" key={t.nombre} data-estado={estado}>
              <Icono aria-hidden="true" />
              <span className="tarea__nombre">{t.nombre}</span>
              {estado === 'curso' && (
                <span className="tarea__barra" aria-hidden="true">
                  <i style={{ '--avance': `${avance}%` } as React.CSSProperties} />
                </span>
              )}
              {estado === 'hecho' && <span className="insignia insignia--verde">Hecho</span>}
              {estado === 'curso' && <span className="insignia insignia--holo">En curso</span>}
              {estado === 'espera' && <span className="insignia insignia--gris">En cola</span>}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
