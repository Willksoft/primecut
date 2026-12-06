'use client'

import Image from 'next/image'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { useInView, useReducedMotion } from 'motion/react'
import { tramos } from '@/lib/contenido'
import { capturas } from '@/lib/capturas'

const DURACION = 20 // segundos que dura la demo entera
const PISTAS = [
  { id: 'texto', nombre: 'Texto' },
  { id: 'grafico', nombre: 'Gráficos' },
  { id: 'video', nombre: 'Video' },
] as const

const reloj = (pos: number) => {
  const s = (pos / 100) * DURACION
  const seg = Math.floor(s)
  const cuadro = Math.floor((s - seg) * 30)
  return `00:00:${String(seg).padStart(2, '0')}:${String(cuadro).padStart(2, '0')}`
}

/**
 * Un timeline de juguete con escenas reales del visor: se arrastra el cabezal (o se usan las flechas) y el visor
 * cambia de escena. Con el botón, se reproduce solo.
 */
export function DemoTimeline() {
  const [pos, setPos] = useState(0)
  const [reproduciendo, setReproduciendo] = useState(false)
  const caja = useRef<HTMLDivElement>(null)
  const visto = useInView(caja, { once: true, amount: 0.5 })
  const quieto = useReducedMotion()
  const ultimo = useRef<number | null>(null)

  const activo = tramos.findIndex((t) => pos >= t.desde && pos < t.hasta)
  const indice = activo === -1 ? tramos.length - 1 : activo

  // Arranca sola la primera vez que se ve, salvo con movimiento reducido (se ajusta al pintar, sin efecto).
  const [arrancada, setArrancada] = useState(false)
  if (visto && !quieto && !arrancada) {
    setArrancada(true)
    setReproduciendo(true)
  }

  useEffect(() => {
    if (!reproduciendo) return
    let id = 0
    const paso = (t: number) => {
      if (ultimo.current !== null) {
        const dt = (t - ultimo.current) / 1000
        setPos((p) => (p + (dt / DURACION) * 100) % 100)
      }
      ultimo.current = t
      id = requestAnimationFrame(paso)
    }
    id = requestAnimationFrame(paso)
    return () => {
      cancelAnimationFrame(id)
      ultimo.current = null
    }
  }, [reproduciendo])

  const mover = useCallback((valor: number) => {
    setReproduciendo(false)
    setPos(Math.min(99.9, Math.max(0, valor)))
  }, [])

  return (
    <div className="demo" ref={caja}>
      <div className="demo__cabeza">
        <strong>Promo de Prime Cut Pro</strong>
        <span className="insignia insignia--verde">
          <span className="insignia__punto" /> Guardado
        </span>
      </div>

      <div className="demo__visor">
        {tramos.map((t, i) => (
          <Image
            key={t.captura}
            src={capturas[t.captura]}
            alt={i === indice ? `Visor: ${t.nombre}` : ''}
            aria-hidden={i !== indice}
            sizes="(min-width: 1240px) 1160px, 92vw"
            placeholder="blur"
            style={{ opacity: i === indice ? 1 : 0 }}
          />
        ))}
        <span className="demo__rotulo insignia insignia--oscura">{tramos[indice].nombre}</span>
      </div>

      <div className="demo__controles">
        <button
          className="demo__play"
          onClick={() => setReproduciendo((r) => !r)}
          aria-label={reproduciendo ? 'Pausar la demo' : 'Reproducir la demo'}
        >
          {reproduciendo ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
        </button>
        <span className="demo__tiempo">
          <strong>{reloj(pos)}</strong> / 00:00:{String(DURACION).padStart(2, '0')}:00
        </span>
      </div>

      <div className="demo__pistas">
        {PISTAS.map((pista) => (
          <div className="pista" key={pista.id}>
            <span className="pista__nombre">{pista.nombre}</span>
            <div className="pista__carril">
              {tramos
                .filter((t) => t.pista === pista.id)
                .map((t) => {
                  const i = tramos.indexOf(t)
                  return (
                    <button
                      key={t.captura}
                      type="button"
                      tabIndex={-1}
                      className={`clip clip--${t.pista}`}
                      data-activo={i === indice}
                      style={{ left: `${t.desde}%`, width: `calc(${t.hasta - t.desde}% - 3px)` }}
                      onClick={() => mover(t.desde + 0.5)}
                    >
                      {t.nombre}
                    </button>
                  )
                })}
            </div>
          </div>
        ))}
        <div className="cabezal" style={{ '--pos': pos / 100 } as React.CSSProperties} aria-hidden="true" />
        <input
          className="demo__rango"
          type="range"
          min={0}
          max={100}
          step={0.1}
          value={pos}
          onChange={(e) => mover(Number(e.target.value))}
          aria-label="Cabezal de reproducción"
          aria-valuetext={`${reloj(pos)}, ${tramos[indice].nombre}`}
        />
      </div>
      <p className="demo__ayuda">Arrastra el cabezal o pulsa un clip. Con el teclado, las flechas lo mueven.</p>
    </div>
  )
}
