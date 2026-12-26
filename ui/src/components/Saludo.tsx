/**
 * Al volver a un video, la mascota sale de su botón, saluda y se le puede contestar; luego vuelve a su sitio. Una vez por
 * sesión, solo si está activa y sin estorbar: no bloquea nada y, si la persona se pone a trabajar, se va.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { abrirAgente, useAgente } from '../agente'
import { tr } from '../i18n/lang'
import { sacarDelBoton } from '../islandSpace'
import { apuntarVisita, diasSinVerla, mascotaActiva, nombreDeLaMascota } from '../mascota.ts'
import { brinco, type Punto } from '../model/paseo'
import { saludar, type Respuesta, type Saludo as Dicho } from '../model/saludos'
import { calma } from '../saltoIsla'
import { get, useStore } from '../store'
import type { Gesto } from '../model/mascotas.ts'
import { Personaje } from './Personaje'

const LADO = 52
/** Lo que espera una respuesta y lo que se queda después de contestar, en milisegundos. */
const ESPERA = 9000
const DESPEDIDA = 2300

/** En las pruebas y las tareas de un agente nadie va a contestarle. */
const sinNadie = /[?&](selftest|cuadros|tarea)/.test(location.search)
let saludado = sinNadie

const casa = () => document.querySelector<HTMLElement>('header .agente-boton')?.getBoundingClientRect()

function buenMomento(): boolean {
  const { screen, projectId, dialog, progress } = get()
  if (screen !== 'editor' || !projectId || dialog || progress !== null || useAgente.getState().abierta) return false
  if (document.hidden || document.querySelector('dialog[open]')) return false
  return !document.activeElement?.matches('input, textarea, select, [contenteditable="true"]') && Boolean(casa()?.width)
}

export function Saludo() {
  const projectId = useStore((s) => (s.screen === 'editor' ? s.projectId : null))
  const [dicho, setDicho] = useState<Dicho | null>(null)

  // Al entrar en un video: espera a que se vea entero y a que sea buen momento; si no llega, lo deja para otro día.
  useEffect(() => {
    if (!projectId || saludado || !mascotaActiva()) return
    let veces = 0
    const reloj = setInterval(() => {
      if (saludado || ++veces > 12) return clearInterval(reloj)
      if (!buenMomento()) return
      clearInterval(reloj)
      saludado = true
      const video = get().projects.find((p) => p.id === projectId)?.name
      setDicho(saludar({ hora: new Date().getHours(), dias: diasSinVerla(), nombre: nombreDeLaMascota(tr), video, t: tr }))
      apuntarVisita()
    }, 900)
    return () => clearInterval(reloj)
  }, [projectId])

  // Si sale del video a medio saludo, se acaba: en el inicio ya hay otra y solo puede verse una.
  useEffect(() => {
    if (!projectId) setDicho(null)
  }, [projectId])

  return dicho && projectId && <Globo dicho={dicho} onFin={() => setDicho(null)} />
}

function Globo({ dicho, onFin }: { dicho: Dicho; onFin: () => void }) {
  const capa = useRef<HTMLDivElement>(null)
  const irse = useRef<(ms: number) => void>(() => undefined)
  const [habla, setHabla] = useState(false)
  const [contesta, setContesta] = useState<string | null>(null)
  const [orden, setOrden] = useState<{ gesto: Gesto; n: number }>({ gesto: 'contento', n: 0 })
  const fin = useRef(onFin)
  fin.current = onFin

  useLayoutEffect(() => {
    const el = capa.current
    const cuerpo = el?.querySelector<HTMLElement>('.saludo-cuerpo')
    const boton = casa()
    if (!el || !cuerpo || !boton) return void fin.current()
    const volver = sacarDelBoton()
    el.showPopover?.()
    const quieta = calma()
    const sitio = { x: Math.min(innerWidth - LADO, boton.left + boton.width / 2), y: boton.bottom + LADO * 1.16 }
    const dentro = { x: boton.left + 20, y: boton.top + boton.height / 2 }
    const chica = 17 / LADO
    el.style.setProperty('--x', `${sitio.x}px`)
    el.style.setProperty('--y', `${sitio.y}px`)
    // Desde su sitio, contando lo que falta para llegar.
    const saltar = (de: Punto, a: Punto, k0: number, k1: number, duration: number) =>
      cuerpo.animate(
        quieta
          ? [{ opacity: k0 === 1 ? 1 : 0 }, { opacity: k1 === 1 ? 1 : 0 }]
          : brinco(de, a).map(({ x, y, t }) => ({ transform: `translate(${x - sitio.x}px, ${y - sitio.y}px) scale(${k0 + (k1 - k0) * t})` })),
        { duration: quieta ? 200 : duration, fill: 'both' },
      ).finished
    let vivo = true
    let reloj = 0
    const partes = [...el.querySelectorAll<HTMLElement>('.saludo-cuerpo, .saludo-globo')]
    const marchar = async (ya = false) => {
      if (!vivo) return
      // Con el ratón encima, espera: se le está leyendo o jugando con ella.
      if (!ya && partes.some((parte) => parte.matches(':hover'))) return void (reloj = window.setTimeout(marchar, 900))
      vivo = false
      setHabla(false)
      await saltar(sitio, dentro, 1, chica, 460).catch(() => undefined)
      fin.current()
    }
    irse.current = (ms) => {
      clearTimeout(reloj)
      reloj = window.setTimeout(marchar, ms)
    }
    void saltar(dentro, sitio, chica, 1, 620).then(
      () => {
        if (!vivo) return
        setHabla(true)
        setOrden({ gesto: 'contento', n: 1 })
        irse.current(ESPERA)
      },
      () => undefined,
    )
    const fuera = (e: Event) => {
      if (e.target instanceof Node && el.contains(e.target)) return
      clearTimeout(reloj)
      void marchar(true)
    }
    window.addEventListener('pointerdown', fuera, true)
    window.addEventListener('keydown', fuera, true)
    return () => {
      vivo = false
      clearTimeout(reloj)
      window.removeEventListener('pointerdown', fuera, true)
      window.removeEventListener('keydown', fuera, true)
      volver()
    }
  }, [])

  const responder = (r: Respuesta) => {
    if (r.abre) {
      fin.current()
      abrirAgente()
      return
    }
    setContesta(r.dice ?? '')
    setOrden((o) => ({ gesto: r.gesto, n: o.n + 1 }))
    irse.current(DESPEDIDA)
  }

  return (
    <div ref={capa} className="saludo" popover="manual">
      <div className="saludo-cuerpo">
        <Personaje lado={LADO} juega orden={orden} />
      </div>
      <div className="saludo-globo" data-habla={habla || undefined} role="status" translate="no" inert={!habla}>
        {contesta === null ? (
          <>
            <strong>{dicho.hola}</strong>
            <span>{tr(dicho.pregunta)}</span>
            <div className="saludo-respuestas">
              {dicho.respuestas.map((r) => (
                <button key={r.texto} className="chip" onClick={() => responder(r)}>
                  {r.texto}
                </button>
              ))}
            </div>
          </>
        ) : (
          <strong>{contesta}</strong>
        )}
      </div>
    </div>
  )
}
