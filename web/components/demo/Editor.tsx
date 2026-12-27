'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useInView, useReducedMotion } from 'motion/react'
import { ChevronLeft, ChevronRight, Pause, Play } from '@/components/glifos'
import type { Idioma } from '@/lib/i18n'
import { portada } from '@/lib/textos/portada'
import { activa, codigo, corto, FPS, plantillas, poster, seguida, segundos, video, type Pieza, type Plantilla } from '@/lib/demo'
import { Pistas, PX_S } from './Pistas'
import { Inspector } from './Inspector'
import './editor.css'

/** Cuánto se respeta que quien mira haya movido el timeline antes de volver a seguir al cabezal (ms). */
const RESPETO = 4000

/**
 * El editor de Prime Cut Pro con las plantillas de voz: se elige una arriba, el visor reproduce lo que pintó la
 * aplicación y el timeline tiene sus piezas. Se arrastra el cabezal, se pulsa una pieza y el panel enseña sus ajustes.
 */
export function Editor({ lang }: { lang: Idioma }) {
  const x = portada[lang].demo
  const [id, setId] = useState(plantillas[0].id)
  const plantilla = plantillas.find((p) => p.id === id) ?? plantillas[0]
  return (
    <div className="editor">
      <div className="editor__barra">
        <div className="editor__plantillas" role="group" aria-label={x.plantilla}>
          {plantillas.map((p) => (
            <button key={p.id} type="button" aria-pressed={p.id === id} onClick={() => setId(p.id)}>
              {p.nombre}
            </button>
          ))}
        </div>
        <span className="editor__datos">
          {x.datos(plantilla.piezas.length, segundos(Math.round(plantilla.fin), lang))}
        </span>
        <span className="insignia insignia--verde">
          <span className="insignia__punto" aria-hidden="true" /> {x.guardado}
        </span>
      </div>
      <Proyecto key={plantilla.id} lang={lang} plantilla={plantilla} />
    </div>
  )
}

function Proyecto({ lang, plantilla }: { lang: Idioma; plantilla: Plantilla }) {
  const x = portada[lang].demo
  const { fin, piezas } = plantilla
  const caja = useRef<HTMLDivElement>(null)
  const pelicula = useRef<HTMLVideoElement>(null)
  const lista = useRef<HTMLDivElement>(null)
  const tiempo = useRef<HTMLElement>(null)
  const botones = useRef(new Map<number, HTMLButtonElement>())
  const tocado = useRef(0)
  const quieto = useReducedMotion()
  const cerca = useInView(caja, { once: true, margin: '400px 0px' })
  const [suena, setSuena] = useState(false)
  const [pausado, setPausado] = useState(false)
  const [elegida, setElegida] = useState<number | null>(null)
  const [instante, setInstante] = useState(0)

  /** Lleva el timeline a un segundo, si quien mira no lo acaba de mover. */
  const verSegundo = useCallback((t: number, siempre = false) => {
    const l = lista.current
    if (!l || (!siempre && Date.now() - tocado.current < RESPETO)) return
    const x = t * PX_S
    const lateral = 92
    const dentro = x > l.scrollLeft + 40 && x < l.scrollLeft + l.clientWidth - lateral - 80
    if (siempre || !dentro) l.scrollTo({ left: Math.max(0, x - 60), behavior: 'smooth' })
  }, [])

  // Un solo bucle pinta cabezal, código de tiempo y piezas vivas; React solo vuelve a pintar el panel.
  useEffect(() => {
    let id = 0
    let vivas = new Set<number>()
    let ultima = -1
    const paso = () => {
      const v = pelicula.current
      const t = v ? v.currentTime : 0
      if (t !== ultima) {
        ultima = t
        caja.current?.style.setProperty('--pos', String(t))
        if (tiempo.current) tiempo.current.textContent = codigo(t)
        const ahora = new Set(piezas.filter((p) => activa(p, t)).map((p) => p.id))
        for (const p of vivas) if (!ahora.has(p)) botones.current.get(p)?.removeAttribute('data-viva')
        for (const p of ahora) if (!vivas.has(p)) botones.current.get(p)?.setAttribute('data-viva', '')
        vivas = ahora
        setInstante(t)
        if (v && !v.paused) verSegundo(t)
      }
      id = requestAnimationFrame(paso)
    }
    id = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(id)
  }, [piezas, verSegundo])

  // Corre solo mientras se ve, salvo que quien mira lo haya parado.
  useEffect(() => {
    const v = pelicula.current
    const c = caja.current
    if (!v || !c || quieto || !cerca) return
    const ojo = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !pausado) {
          v.play().catch((error: unknown) => {
            if (error instanceof DOMException && error.name === 'AbortError') return
            console.warn(x.noArranco, error)
          })
        } else v.pause()
      },
      { threshold: 0.35 },
    )
    ojo.observe(c)
    return () => ojo.disconnect()
  }, [quieto, cerca, pausado, x.noArranco])

  const ir = (t: number) => {
    const v = pelicula.current
    if (v) v.currentTime = Math.min(fin - 1 / FPS, Math.max(0, t))
  }
  const alternar = () => {
    const v = pelicula.current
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
    pelicula.current?.pause()
  }, [])
  const elegir = useCallback(
    (p: Pieza) => {
      if (elegida === p.id) return setElegida(null)
      parar()
      setElegida(p.id)
      const v = pelicula.current
      // A media pieza, donde ya se ve lo que hace.
      if (v) v.currentTime = p.i + Math.min(p.d * 0.6, p.d - 0.1)
      verSegundo(p.i, true)
    },
    [elegida, parar, verSegundo],
  )

  const mostrada = piezas.find((p) => p.id === elegida) ?? seguida(plantilla, instante)
  const ancho = fin * PX_S

  return (
    <div ref={caja} className="editor__proyecto">
      <div className="editor__cuerpo">
        <div className="editor__visor">
          <div className="editor__escenario">
            <video
              ref={pelicula}
              src={cerca ? video(plantilla) : undefined}
              poster={cerca ? poster(plantilla) : undefined}
              muted
              loop
              playsInline
              preload="auto"
              data-elegida={elegida !== null && mostrada && activa(mostrada, instante) ? '' : undefined}
              onPlay={() => setSuena(true)}
              onPause={() => setSuena(false)}
              aria-label={x.visor(plantilla.nombre, plantilla.nota)}
            />
          </div>
          <div className="editor__transporte">
            <button type="button" className="editor__paso" onClick={() => (parar(), ir(instante - 1 / FPS))} aria-label={x.cuadroAnterior}>
              <ChevronLeft />
            </button>
            <button type="button" className="editor__play" onClick={alternar} aria-label={suena ? x.pausar : x.reproducir}>
              {suena ? <Pause /> : <Play />}
            </button>
            <button type="button" className="editor__paso" onClick={() => (parar(), ir(instante + 1 / FPS))} aria-label={x.cuadroSiguiente}>
              <ChevronRight />
            </button>
            <span className="editor__tiempo">
              <strong ref={tiempo}>{codigo(0)}</strong> / {codigo(fin)}
            </span>
          </div>
        </div>

        <Inspector lang={lang} pieza={mostrada} fija={elegida !== null} instante={instante} soltar={() => setElegida(null)} />
      </div>

      <div
        className="editor__timeline"
        ref={lista}
        onWheel={() => (tocado.current = Date.now())}
        onTouchStart={() => (tocado.current = Date.now())}
        onPointerDown={() => (tocado.current = Date.now())}
      >
        <div className="editor__lamina" style={{ ['--ancho' as string]: `${ancho}px`, ['--px' as string]: `${PX_S}px` }}>
          <div className="editor__regla">
            {Array.from({ length: Math.floor(fin) + 1 }, (_, s) => (
              <span key={s} className={s % 2 ? 'editor__marca' : undefined} style={{ left: s * PX_S }}>
                {s % 2 ? null : corto(s)}
              </span>
            ))}
            <input
              className="editor__rango"
              type="range"
              min={0}
              max={fin}
              step={1 / FPS}
              value={instante}
              onPointerDown={parar}
              onKeyDown={parar}
              onChange={(e) => ir(Number(e.target.value))}
              aria-label={x.cabezal}
              aria-valuetext={codigo(instante)}
            />
          </div>
          <Pistas lang={lang} plantilla={plantilla} elegida={elegida} elegir={elegir} botones={botones} />
          <span className="editor__cabezal" aria-hidden="true" />
        </div>
      </div>
      <p className="editor__ayuda">{x.ayuda}</p>
    </div>
  )
}
