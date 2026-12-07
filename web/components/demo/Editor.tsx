'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import { ChevronLeft, ChevronRight, Pause, Play } from '@/components/glifos'
import { activa, capas, CLAVES, codigo, corto, DURACION, FPS, PISTAS, plantilla, pose, type Capa } from '@/lib/demo'
import { Pistas } from './Pistas'
import { Inspector } from './Inspector'
import './editor.css'

const FILA = 30

/** La capa que enseña el panel cuando nadie ha elegido una: el texto que se ve, o la que más se mueve. */
function seguida(t: number): Capa | undefined {
  const vivas = capas.filter((c) => activa(c, t))
  return vivas.find((c) => c.t) ?? vivas.sort((a, b) => b.k.length - a.k.length)[0]
}

/**
 * El editor de Prime Cut Pro con una plantilla de verdad: el visor reproduce lo que pintó la aplicación y el timeline
 * tiene sus 150 capas con sus fotogramas clave. Se arrastra el cabezal, se elige una capa y el panel enseña sus ajustes.
 */
export function Editor() {
  const caja = useRef<HTMLDivElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const lista = useRef<HTMLDivElement>(null)
  const tiempo = useRef<HTMLElement>(null)
  const botones = useRef(new Map<number, HTMLButtonElement>())
  const tocado = useRef(0)
  const quieto = useReducedMotion()
  const [suena, setSuena] = useState(false)
  const [pausado, setPausado] = useState(false)
  const [elegida, setElegida] = useState<number | null>(null)
  const [seguidaId, setSeguidaId] = useState<number | undefined>(() => seguida(0)?.id)
  const [instante, setInstante] = useState(0)

  /** Lleva la lista a la altura de una pista, si quien mira no la acaba de mover. */
  const verPista = useCallback((pista: number, siempre = false) => {
    const l = lista.current
    if (!l || (!siempre && Date.now() - tocado.current < 4000)) return
    const fila = (PISTAS - pista) * FILA
    const destino = Math.max(0, fila - l.clientHeight / 2 + FILA)
    if (siempre || Math.abs(destino - l.scrollTop) > FILA * 3) l.scrollTo({ top: destino, behavior: 'smooth' })
  }, [])

  // Un solo bucle pinta cabezal, código de tiempo y capas vivas; React solo cambia cuando cambia la capa del panel.
  useEffect(() => {
    let id = 0
    let vivas = new Set<number>()
    let ultima = -1
    const paso = () => {
      const v = video.current
      const t = v ? v.currentTime : 0
      if (t !== ultima) {
        ultima = t
        caja.current?.style.setProperty('--pos', String(t / DURACION))
        if (tiempo.current) tiempo.current.textContent = codigo(t)
        const ahora = new Set(capas.filter((c) => activa(c, t)).map((c) => c.id))
        for (const c of vivas) if (!ahora.has(c)) botones.current.get(c)?.removeAttribute('data-viva')
        for (const c of ahora) if (!vivas.has(c)) botones.current.get(c)?.setAttribute('data-viva', '')
        vivas = ahora
        const s = seguida(t)
        setSeguidaId(s?.id)
        setInstante(t)
        if (v && !v.paused && s) verPista(s.p)
      }
      id = requestAnimationFrame(paso)
    }
    id = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(id)
  }, [verPista])

  // Corre solo mientras se ve, salvo que quien mira lo haya parado.
  useEffect(() => {
    const v = video.current
    const c = caja.current
    if (!v || !c || quieto) return
    const ojo = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !pausado) {
        v.play().catch((error: unknown) => {
          if (error instanceof DOMException && error.name === 'AbortError') return
          console.warn('La demo no arrancó sola', error)
        })
      } else v.pause()
    }, { threshold: 0.35 })
    ojo.observe(c)
    return () => ojo.disconnect()
  }, [quieto, pausado])

  const ir = (t: number) => {
    const v = video.current
    if (v) v.currentTime = Math.min(DURACION - 1 / FPS, Math.max(0, t))
  }
  const alternar = () => {
    const v = video.current
    if (!v) return
    if (v.paused) {
      setPausado(false)
      setElegida(null)
      v.play().catch((error: unknown) => console.warn('No se pudo reproducir', error))
    } else {
      setPausado(true)
      v.pause()
    }
  }
  const parar = useCallback(() => {
    setPausado(true)
    video.current?.pause()
  }, [])
  const elegir = useCallback(
    (c: Capa) => {
      if (elegida === c.id) return setElegida(null)
      parar()
      setElegida(c.id)
      const v = video.current
      if (v) v.currentTime = c.i + Math.min(c.d / 2, 0.5)
      verPista(c.p, true)
    },
    [elegida, parar, verPista],
  )

  const mostrada = capas.find((c) => c.id === (elegida ?? seguidaId))
  const marco = mostrada && elegida !== null && activa(mostrada, instante) ? pose(mostrada, instante) : null

  return (
    <div className="editor" ref={caja}>
      <div className="editor__barra">
        <strong>{plantilla}</strong>
        <span>
          {capas.length} capas · {CLAVES} fotogramas clave
        </span>
        <span className="insignia insignia--verde">
          <span className="insignia__punto" aria-hidden="true" /> Guardado
        </span>
      </div>

      <div className="editor__cuerpo">
        <div className="editor__visor">
          <div className="editor__lienzo">
            <video
              ref={video}
              src="/media/demo/plantilla.mp4"
              poster="/media/demo/plantilla.jpg"
              muted
              loop
              playsInline
              preload="auto"
              onPlay={() => setSuena(true)}
              onPause={() => setSuena(false)}
              aria-label={`Visor: la plantilla «${plantilla}» de Prime Cut Pro`}
            />
            {mostrada && marco && (
              <span
                className="editor__marco"
                style={{
                  left: `${marco.x * 100}%`,
                  top: `${marco.y * 100}%`,
                  // El tamaño de la capa va en fracción del alto del cuadro.
                  ['--lado' as string]: `${Math.max(4, mostrada.s * marco.escala * 100 * 1.15)}cqh`,
                }}
                aria-hidden="true"
              />
            )}
          </div>
          <div className="editor__transporte">
            <button type="button" className="editor__paso" onClick={() => (parar(), ir(instante - 1 / FPS))} aria-label="Cuadro anterior">
              <ChevronLeft />
            </button>
            <button type="button" className="editor__play" onClick={alternar} aria-label={suena ? 'Pausar' : 'Reproducir'}>
              {suena ? <Pause /> : <Play />}
            </button>
            <button type="button" className="editor__paso" onClick={() => (parar(), ir(instante + 1 / FPS))} aria-label="Cuadro siguiente">
              <ChevronRight />
            </button>
            <span className="editor__tiempo">
              <strong ref={tiempo}>{codigo(0)}</strong> / {codigo(DURACION)}
            </span>
          </div>
        </div>

        <Inspector capa={mostrada} fija={elegida !== null} instante={instante} soltar={() => setElegida(null)} />
      </div>

      <div
        className="editor__timeline"
        ref={lista}
        onWheel={() => (tocado.current = Date.now())}
        onTouchStart={() => (tocado.current = Date.now())}
        style={{ ['--fila' as string]: `${FILA}px` }}
      >
        <div className="editor__lamina">
          <div className="editor__regla">
            {Array.from({ length: DURACION + 1 }, (_, s) => (
              <span key={s} style={{ left: `${(s / DURACION) * 100}%` }}>
                {corto(s)}
              </span>
            ))}
            <input
              className="editor__rango"
              type="range"
              min={0}
              max={DURACION}
              step={1 / FPS}
              value={instante}
              onPointerDown={parar}
              onKeyDown={parar}
              onChange={(e) => ir(Number(e.target.value))}
              aria-label="Cabezal"
              aria-valuetext={codigo(instante)}
            />
          </div>
          <Pistas elegida={elegida} elegir={elegir} botones={botones} />
          <span className="editor__cabezal" aria-hidden="true" />
        </div>
      </div>
      <p className="editor__ayuda">Arrastra el cabezal o pulsa una capa para ver sus ajustes. Los rombos son sus fotogramas clave.</p>
    </div>
  )
}
