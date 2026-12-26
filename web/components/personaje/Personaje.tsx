'use client'

// Copia de ui/src hecha por web/scripts/personaje.mjs: se cambia allí, no aquí.
/**
 * El personaje del agente: un orbe con los colores de la marca flotando por dentro y dos ojos muy expresivos. Quieto,
 * cada pocos segundos hace un gesto; mientras el agente trabaja, bota sin parar, y al terminar lo celebra. En grande,
 * además, sigue el ratón con la mirada, reacciona si se le toca y se duerme si nadie se mueve. Todo son transformaciones
 * de CSS (32-personaje.css). En pequeño y quieto, el color solo se mueve con cada gesto.
 *
 * Va vestido con la mascota que se haya elegido (mascota.ts): otra forma, otro color y atuendos (43-mascotas.css). Las
 * orejas, las alas, la cola y lo de la cabeza cuelgan de muelles: se balancean con lo que hace y notan el ratón (muelles.ts).
 */
import { useEffect, useRef } from 'react'
import './personaje.css'
import './mascotas.css'
import { useMascota } from './mascota'
import { soltarPiezas } from './muelles'
import { CABEZA, CARA, COLORES, ejeDeParte, ESPALDA, FORMAS, mascara, mascaraDeParte, type Gesto, type Mascota } from './mascotas'

/**
 * `piensa`: mira hacia arriba con tres puntos sobre la cabeza. `atento`: está pendiente de algo que se hace (en la isla):
 * mira a los lados sin parar, sin salirse de su sitio.
 */
export type Animo = 'quieto' | 'trabaja' | 'piensa' | 'pregunta' | 'atento'

/** Las caras que no son los dos ojos de siempre: unos van a trazo (`raya`) y otros rellenos. */
const CARAS = {
  contento: { d: 'M26 52q8-15 16 0M58 52q8-15 16 0', raya: true },
  achinado: { d: 'M31 39l12 9.5L31 58M69 39l-12 9.5L69 58', raya: true },
  dormido: { d: 'M26 48q8 8 16 0M58 48q8 8 16 0', raya: true },
  guino: { d: 'M37 40v17M54 51q9-13 18 0', raya: true },
  molesto: { d: 'M29 38l17 9v9q-8 9-17 0ZM71 38l-17 9v9q8 9 17 0Z', raya: false },
  triste: { d: 'M29 47l17-9v19q-8 8-17 0ZM71 47l-17-9v19q8 8 17 0Z', raya: false },
  sorpresa: { d: 'M35.5 36a10 11 0 1 0 .1 0ZM64.5 36a10 11 0 1 0 .1 0Z', raya: false },
  mareado: { d: 'M28 40l15 16M43 40L28 56M57 40l15 16M72 40L57 56', raya: true },
  duda: { d: 'M32 47h10v9q-5 5-10 0ZM58 37h11v20q-5 5-11 0Z', raya: false },
  corazones: { d: 'M35 60C20 49 23 36 30 37q4 0 5 5 1-5 5-5c7-1 10 12-5 23ZM65 60C50 49 53 36 60 37q4 0 5 5 1-5 5-5c7-1 10 12-5 23Z', raya: false },
} as const
type Cara = keyof typeof CARAS

/** Cuánto dura cada gesto (como su animación), cuántas papeletas tiene para salir solo y con qué cara va. */
const GESTOS: Record<string, { ms: number; veces: number; cara?: Cara }> = {
  parpadea: { ms: 260, veces: 6 },
  mira: { ms: 2600, veces: 3 },
  salta: { ms: 2200, veces: 1 },
  contento: { ms: 2000, veces: 2, cara: 'contento' },
  guina: { ms: 1100, veces: 1, cara: 'guino' },
  achina: { ms: 1100, veces: 1, cara: 'achinado' },
  sorpresa: { ms: 1300, veces: 0, cara: 'sorpresa' },
  enamora: { ms: 2200, veces: 0, cara: 'corazones' },
  celebra: { ms: 2200, veces: 0, cara: 'contento' },
  molesto: { ms: 2200, veces: 0, cara: 'molesto' },
  triste: { ms: 2600, veces: 0, cara: 'triste' },
  mareado: { ms: 1900, veces: 0, cara: 'mareado' },
  duerme: { ms: 60_000, veces: 0, cara: 'dormido' },
}
const SORTEO = Object.entries(GESTOS).flatMap(([g, { veces }]) => Array<Gesto>(veces).fill(g as Gesto))
/** Dentro de la isla se aburre: ahí cambia de cara más a menudo y con más caras. */
const EN_LA_ISLA: readonly Gesto[] = ['parpadea', 'parpadea', 'contento', 'guina', 'sorpresa', 'achina', 'enamora', 'molesto']

/** La cara que se le queda entre gesto y gesto. */
const DE_SIEMPRE: Partial<Record<Animo, Cara>> = { pregunta: 'duda' }
/** Sin que nadie se mueva, se duerme (solo donde se puede jugar con él). */
const SUENO = 45_000

const ocupado = (animo: Animo) => animo === 'trabaja' || animo === 'piensa'
const calma = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

function ponerCara(el: HTMLElement, cara: Cara | undefined) {
  const trazo = el.querySelector('.personaje-cara path')
  if (!cara || !trazo) return void delete el.dataset.cara
  trazo.setAttribute('d', CARAS[cara].d)
  el.dataset.cara = CARAS[cara].raya ? 'raya' : 'llena'
}

interface Opciones {
  animo?: Animo
  lado?: number
  /** Donde se puede jugar con él: sigue el puntero con los ojos, reacciona al tocarlo y se duerme. */
  juega?: boolean
  /** El gesto que hace nada más aparecer. */
  entra?: Gesto
  /** Un gesto que se le pide desde fuera; con otro `n`, lo hace aunque sea el mismo. */
  orden?: { gesto: Gesto; n: number }
  /** Con qué va vestido, si no es con lo elegido. */
  mascota?: Mascota
  /** Solo se deja ver, sin gestos (las fichas para elegir). */
  posa?: boolean
}

const Cosa = ({ dibujo, sitio }: { dibujo?: string; sitio: 'detras' | 'encima' | 'delante' }) =>
  // El dibujo sale del catálogo de la aplicación (model/mascotas-cosas.ts), nunca de fuera.
  dibujo ? <svg className="personaje-cosa" data-sitio={sitio} viewBox="-15 -30 130 130" fill="none" dangerouslySetInnerHTML={{ __html: dibujo }} /> : null

/** El color de la mascota, para el CSS. */
function tonos({ forma, color, cara }: Mascota): Record<string, string> {
  const { piel, luces, tinta } = COLORES[color]
  const ojos = CARA[cara ?? '']?.tinta ?? (cara && CARA[cara]?.encima && forma === 'orbe' ? undefined : tinta)
  return {
    '--piel-a': piel[0],
    '--piel-b': piel[1],
    ...Object.fromEntries(luces.map((luz, i) => [`--luz-${i + 1}`, luz])),
    ...(ojos ? { '--holo-ink': ojos } : {}),
    ...(CARA[cara ?? '']?.rodea ? { '--ojeada': '0.3' } : {}),
  }
}

export function Personaje({ animo = 'quieto', lado = 16, juega = false, entra = 'parpadea', orden, mascota, posa = false }: Opciones) {
  const elegida = useMascota()
  const lleva = mascota ?? elegida
  const { silueta, partes, mueve } = FORMAS[lleva.forma]
  const cabeza = CABEZA[lleva.cabeza ?? '']
  const cara = CARA[lleva.cara ?? '']
  const espalda = ESPALDA[lleva.espalda ?? '']
  const caja = useRef<HTMLSpanElement>(null)
  const antes = useRef(animo)
  const pedir = useRef<((gesto: Gesto) => void) | null>(null)

  useEffect(() => {
    const el = caja.current
    const acaba = ocupado(antes.current) && !ocupado(animo)
    antes.current = animo
    if (!el) return
    ponerCara(el, DE_SIEMPRE[animo])
    if (posa || ocupado(animo) || calma()) return
    const sorteo = animo === 'atento' ? EN_LA_ISLA : SORTEO
    let espera = 0
    let movido = Date.now()
    let toques: number[] = []
    const descansar = () => {
      delete el.dataset.gesto
      ponerCara(el, DE_SIEMPRE[animo])
      espera = window.setTimeout(() => hacer(juega && Date.now() - movido > SUENO ? 'duerme' : sorteo[Math.floor(Math.random() * sorteo.length)]), 2200 + Math.random() * 3600)
    }
    const hacer = (gesto: Gesto) => {
      window.clearTimeout(espera)
      if (!document.hidden) {
        // Quitarlo y volverlo a poner: si repite gesto, empieza de nuevo.
        delete el.dataset.gesto
        void el.offsetWidth
        el.dataset.gesto = gesto
        ponerCara(el, GESTOS[gesto].cara ?? DE_SIEMPRE[animo])
      }
      espera = window.setTimeout(descansar, GESTOS[gesto].ms)
    }
    pedir.current = hacer
    if (acaba) hacer('celebra')
    else espera = window.setTimeout(() => hacer(entra), entra === 'parpadea' ? 1400 : 250)

    const mover = () => {
      movido = Date.now()
      if (el.dataset.gesto === 'duerme') hacer('sorpresa')
    }
    // Un toque le sorprende, el segundo le hace gracia, el tercero le encanta… y más seguidos, le molestan.
    const tocar = () => {
      const ya = Date.now()
      toques = [...toques.filter((t) => ya - t < 4000), ya]
      hacer(toques.length > 4 ? 'molesto' : toques.length === 4 ? 'enamora' : toques.length === 1 ? 'sorpresa' : 'contento')
    }
    if (juega) {
      window.addEventListener('pointermove', mover, { passive: true })
      window.addEventListener('keydown', mover)
      el.addEventListener('pointerdown', tocar)
    }
    return () => {
      pedir.current = null
      window.clearTimeout(espera)
      window.removeEventListener('pointermove', mover)
      window.removeEventListener('keydown', mover)
      el.removeEventListener('pointerdown', tocar)
      delete el.dataset.gesto
    }
  }, [animo, entra, juega, posa])

  useEffect(() => {
    if (orden) pedir.current?.(orden.gesto)
  }, [orden])

  useEffect(() => {
    const el = caja.current
    if (!el || !juega || calma()) return
    let cuadro = 0
    const mirar = (e: PointerEvent) => {
      cancelAnimationFrame(cuadro)
      cuadro = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect()
        const dx = e.clientX - (r.left + r.width / 2)
        const dy = e.clientY - (r.top + r.height / 2)
        // Cuanto más lejos, más mira de lado, sin salirse de la cara.
        const lejos = Math.hypot(dx, dy) || 1
        const cuanto = (Math.min(1, lejos / 260) * 9) / lejos
        el.style.setProperty('--mira-x', `${(dx * cuanto).toFixed(2)}%`)
        el.style.setProperty('--mira-y', `${(dy * cuanto).toFixed(2)}%`)
      })
    }
    window.addEventListener('pointermove', mirar, { passive: true })
    return () => {
      cancelAnimationFrame(cuadro)
      window.removeEventListener('pointermove', mirar)
    }
  }, [juega])

  // De grande, o si se juega con él, sus piezas van sueltas.
  const sueltas = !posa && (juega || lado >= 48)
  useEffect(() => {
    if (caja.current && sueltas && !calma()) return soltarPiezas(caja.current, juega)
  }, [sueltas, juega, lleva])

  return (
    <span
      ref={caja}
      className="personaje"
      data-animo={animo}
      data-grande={(lado >= 48 && !posa) || undefined}
      data-forma={silueta ? lleva.forma : undefined}
      data-color={lleva.color === 'marca' ? undefined : lleva.color}
      data-cabeza={cabeza ? '' : undefined}
      style={{ '--lado': `${lado}px`, ...tonos(lleva) } as React.CSSProperties}
      aria-hidden
    >
      {animo === 'piensa' && (
        <span className="personaje-puntos">
          <i />
          <i />
          <i />
        </span>
      )}
      <span className="personaje-cuerpo">
        <Cosa dibujo={espalda?.detras} sitio="detras" />
        {partes?.map((parte, i) => (
          <span
            key={i}
            className="personaje-parte"
            data-mueve={parte.mueve}
            data-sitio-x={((parte.eje[0] - 50) / 100) * 1.25}
            data-sitio-y={((parte.eje[1] - 50) / 100) * 1.25}
            style={{ maskImage: mascaraDeParte(parte, silueta), transformOrigin: ejeDeParte(parte) }}
          />
        ))}
        {/* Por dentro, como un orbe: cuatro luces que flotan y se mezclan, cada una a su ritmo. */}
        <span className="personaje-molde" data-mueve={mueve} style={silueta ? { maskImage: mascara(silueta) } : undefined}>
          <span className="personaje-bola">
            <i />
            <i />
            <i />
            <i />
          </span>
        </span>
        <Cosa dibujo={cara?.encima} sitio="encima" />
        <span className="personaje-mirada">
          <span className="personaje-ojos">
            <i />
            <i />
          </span>
          <svg className="personaje-cara" viewBox="0 0 100 100">
            <path />
          </svg>
        </span>
        <Cosa dibujo={cara?.delante} sitio="delante" />
      </span>
      {cabeza && <svg className="personaje-cosa personaje-cabeza" viewBox="-15 -30 130 130" fill="none" dangerouslySetInnerHTML={{ __html: `<g transform="translate(0 ${14 - (cabeza.suelo ?? 14)})">${cabeza.detras ?? ''}${cabeza.delante ?? ''}</g>` }} />}
    </span>
  )
}
