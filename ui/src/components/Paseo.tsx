/**
 * Cuando algo tarda (una exportación, por ejemplo), el personaje se aburre en la isla y sale a curiosear: brinca por la
 * interfaz, mira un par de botones, se acerca al ratón y, al pisar el último botón (o si se le da un clic), sale disparado,
 * rebota por toda la ventana y vuelve a caer en la isla, mareado. No pulsa nada, y no sale si se está escribiendo o falta
 * poco.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { carasEnLaIsla } from '../islandSpace'
import { remainingSeconds } from '../model/island'
import { brinco, rebotes, type Punto } from '../model/paseo'
import { calma, destino, golpeEnLaIsla } from '../saltoIsla'
import { get } from '../store'
import type { Gesto } from '../model/mascotas.ts'
import { Personaje } from './Personaje'

/** Lo que mide paseando. */
const LADO = 64
/** Segundos en la isla antes del primer paseo y, después, entre uno y otro. */
const PRIMERO = 8
const DESPUES = 50
/** Si falta menos que esto, ya no sale. */
const CORTO = 14
/** Lo que corre rebotando, en píxeles por segundo. */
const PRISA = 2100

const raiz = () => document.documentElement
const enLaIsla = () => document.querySelector('.isla-zona[data-visible="si"] .isla-anillo-caja[data-cara]') !== null

function buenMomento(): boolean {
  if (document.hidden || calma() || raiz().dataset.salto) return false
  if (document.activeElement?.matches('input, textarea, select, [contenteditable="true"]')) return false
  const { progress, progressSince } = get()
  const falta = remainingSeconds(progress, progressSince, Date.now())
  return falta === null || falta > CORTO
}

/** Hasta tres botones o clips a la vista y lejos unos de otros: lo que va a curiosear. */
function curiosidades(): HTMLElement[] {
  const todos = [...document.querySelectorAll<HTMLElement>('button, [role="slider"], .clip')].map((el) => ({ el, orden: Math.random() })).sort((a, b) => a.orden - b.orden)
  const elegidos: { el: HTMLElement; x: number; y: number }[] = []
  for (const { el } of todos) {
    const r = el.getBoundingClientRect()
    if (r.width < 22 || r.height < 18 || r.width > innerWidth / 2) continue
    if (r.top < 100 || r.bottom > innerHeight - 6 || r.left < 40 || r.right > innerWidth - 40) continue
    const x = r.left + r.width / 2
    const y = r.top + r.height / 2
    if (elegidos.some((otro) => Math.hypot(otro.x - x, otro.y - y) < 260)) continue
    // Lo que tapa un diálogo o un menú no se ve.
    if (!el.contains(document.elementFromPoint(x, y))) continue
    elegidos.push({ el, x, y })
    if (elegidos.length === 3) break
  }
  return elegidos.map(({ el }) => el)
}

/** Posado en su borde de arriba. */
function encimaDe(el: HTMLElement): Punto {
  const r = el.getBoundingClientRect()
  return { x: r.left + r.width / 2, y: r.top - LADO * 0.36 }
}

/** Al lado del ratón, del lado en que hay sitio: nunca encima. */
function juntoAl(raton: Punto): Punto {
  const lado = raton.x > innerWidth / 2 ? -1 : 1
  return { x: raton.x + lado * 74, y: Math.min(innerHeight - LADO, Math.max(LADO + 40, raton.y - 6)) }
}

export function Paseo() {
  const [paseo, setPaseo] = useState(0)
  const [orden, setOrden] = useState<{ gesto: Gesto; n: number }>()
  const capa = useRef<HTMLDivElement>(null)
  /** Dónde está el ratón y cuándo se movió por última vez. */
  const raton = useRef<Punto & { cuando: number }>({ x: 0, y: 0, cuando: -Infinity })

  useEffect(() => {
    const mover = (e: PointerEvent) => {
      raton.current = { x: e.clientX, y: e.clientY, cuando: performance.now() }
    }
    window.addEventListener('pointermove', mover, { passive: true })
    return () => window.removeEventListener('pointermove', mover)
  }, [])

  useEffect(() => {
    let dentro = 0
    let toca = PRIMERO
    const reloj = setInterval(() => {
      if (!enLaIsla()) {
        dentro = 0
        toca = PRIMERO
        return
      }
      dentro++
      if (dentro < toca || !buenMomento()) return
      toca = dentro + DESPUES + Math.random() * 30
      setPaseo((n) => n + 1)
    }, 1000)
    return () => clearInterval(reloj)
  }, [])

  useLayoutEffect(() => {
    const cuerpo = capa.current?.querySelector<HTMLElement>('.paseo-cuerpo')
    const giro = capa.current?.querySelector<HTMLElement>('.paseo-giro')
    const onda = capa.current?.querySelector<HTMLElement>('.paseo-onda')
    const casa = destino()
    if (!paseo || !cuerpo || !giro || !onda || !casa) return
    let sigue = true
    let n = 0
    raiz().dataset.salto = 'si'
    capa.current?.showPopover?.()

    const mover = (cuadros: Keyframe[], duration: number, easing = 'linear') => cuerpo.animate(cuadros, { duration, easing, fill: 'forwards' }).finished
    // Un clic encima lo empuja: deja lo que esté haciendo y sale disparado hacia el lado contrario.
    let empujon: Punto | null = null
    let despertar: VoidFunction | null = null
    const empujar = (e: PointerEvent) => {
      e.preventDefault()
      empujon = { x: e.clientX, y: e.clientY }
      despertar?.()
    }
    cuerpo.addEventListener('pointerdown', empujar)
    /** Espera ese rato, o hasta que lo empujen. */
    const esperar = (ms: number) =>
      new Promise<void>((listo) => {
        const reloj = setTimeout(listo, ms)
        despertar = () => {
          clearTimeout(reloj)
          listo()
        }
        if (empujon) despertar()
      })
    const gesto = (g: Gesto) => {
      if (sigue) setOrden({ gesto: g, n: ++n })
    }
    const mirar = (x: number, y: number) => {
      cuerpo.style.setProperty('--mira-x', `${x}%`)
      cuerpo.style.setProperty('--mira-y', `${y}%`)
    }
    const en = (p: Punto, forma = '') => `translate(${p.x}px, ${p.y}px) ${forma}`

    /** Se agacha, brinca y cae aplastándose un poco. Puede crecer o encoger por el camino. */
    const brincar = async (de: Punto, a: Punto, k0 = 1, k1 = 1) => {
      mirar(Math.sign(a.x - de.x) * 9, a.y < de.y ? -8 : 4)
      if (k0 === 1) await mover([{ transform: en(de) }, { transform: en({ x: de.x, y: de.y + 7 }, 'scale(1.16, 0.8)') }], 130, 'ease-out')
      const largo = Math.hypot(a.x - de.x, a.y - de.y)
      await mover(
        brinco(de, a).map(({ x, y, t, prisa }) => {
          const k = k0 + (k1 - k0) * Math.min(1, t * 1.6)
          return { transform: en({ x, y }, `rotate(${Math.sign(a.x - de.x) * prisa * 14}deg) scale(${k * (1 - prisa * 0.08)}, ${k * (1 + prisa * 0.12)})`) }
        }),
        420 + Math.min(420, largo * 0.42),
      )
      if (k1 !== 1) return
      await mover(
        [
          { transform: en(a) },
          { transform: en({ x: a.x, y: a.y + 8 }, 'scale(1.2, 0.76)'), offset: 0.3 },
          { transform: en({ x: a.x, y: a.y - 3 }, 'scale(0.95, 1.07)'), offset: 0.66 },
          { transform: en(a) },
        ],
        280,
        'ease-out',
      )
    }

    /** Lo que pisa se hunde un poco. */
    const pisar = (el: HTMLElement, hondo: number) =>
      el.animate([{ transform: 'none' }, { transform: `translateY(${hondo}px) scale(${1 - hondo * 0.02})`, offset: 0.35 }, { transform: 'none' }], { duration: 340, easing: 'ease-out', composite: 'add' })

    /** Rebota por la ventana, girando. Si le dan otro clic por el camino, vuelta a empezar. */
    const rebotar = async (desde: Punto, angulo: number, lado: number) => {
      let aqui = desde
      let hacia = angulo
      const vueltas = giro.animate([{ transform: 'none' }, { transform: `rotate(${lado * 360}deg)` }], { duration: 620, iterations: Infinity })
      for (let tanda = 0; tanda < 4; tanda++) {
        empujon = null
        for (const [i, golpe] of rebotes(aqui, hacia, tanda ? 4 : 6, { ancho: innerWidth, alto: innerHeight }, LADO / 2).entries()) {
          const rumbo = (Math.atan2(golpe.y - aqui.y, golpe.x - aqui.x) * 180) / Math.PI
          const estira = `rotate(${rumbo}deg) scale(1.24, 0.82) rotate(${-rumbo}deg)`
          await mover([{ transform: en(aqui, estira) }, { transform: en(golpe, estira) }], Math.max(110, (golpe.largo / PRISA) * 1000))
          if (!sigue) return
          if (i === 0) gesto('achina')
          if (i === 3) gesto('mareado')
          onda.style.translate = `${golpe.x}px ${golpe.y}px`
          onda.animate([{ opacity: 0.9, transform: 'scale(0.4)' }, { opacity: 0, transform: 'scale(2.1)' }], { duration: 420, easing: 'ease-out' })
          await mover([{ transform: en(golpe) }, { transform: en(golpe, golpe.pared === 'x' ? 'scale(0.62, 1.26)' : 'scale(1.26, 0.62)') }, { transform: en(golpe) }], 110, 'ease-out')
          aqui = golpe
          if (empujon) break
        }
        if (!empujon) break
        gesto('molesto')
        hacia = Math.random() * Math.PI * 2
      }
      vueltas.cancel()
    }
    /** Lo empujaron estando ahí: se aparta del clic, molesto. */
    const salirVolando = async (desde: Punto, clic: Punto) => {
      gesto('molesto')
      mirar(0, 0)
      await mover([{ transform: en(desde, 'scale(1.3, 0.62)') }, { transform: en(desde, 'scale(0.9, 1.12)') }], 160, 'ease-out')
      const lado = desde.x < clic.x ? -1 : 1
      await rebotar(desde, Math.atan2(desde.y - clic.y || -1, desde.x - clic.x || lado), lado)
    }

    const recorrido = async () => {
      let aqui: Punto = { x: casa.x, y: casa.y }
      const sitios = curiosidades()
      const ultimo = sitios.pop()
      golpeEnLaIsla(casa.isla)
      let k = casa.lado / LADO

      const caras: Gesto[] = ['mira', 'contento']
      for (const [i, el] of sitios.entries()) {
        const a = encimaDe(el)
        await brincar(aqui, a, k)
        k = 1
        aqui = a
        pisar(el, 2)
        // Mira hacia abajo, a lo que ha pisado, y lo piensa.
        mirar(0, 11)
        await esperar(380)
        gesto(caras[i % caras.length])
        await esperar(1500)
        if (!sigue || !enLaIsla()) return
        if (empujon) return salirVolando(aqui, empujon)
      }

      // Si se está moviendo el ratón, va a ver qué es eso.
      if (performance.now() - raton.current.cuando < 4000 && raton.current.y > 90) {
        const a = juntoAl(raton.current)
        await brincar(aqui, a, k)
        k = 1
        aqui = a
        mirar(Math.sign(raton.current.x - a.x) * 11, 0)
        await esperar(300)
        gesto('contento')
        await esperar(1900)
        if (!sigue || !enLaIsla()) return
        if (empujon) return salirVolando(aqui, empujon)
      }

      const centro = { x: innerWidth / 2, y: innerHeight * 0.6 }
      const a = ultimo ? encimaDe(ultimo) : centro
      await brincar(aqui, a, k)
      aqui = a
      mirar(0, 11)
      await esperar(420)
      if (!sigue) return
      if (empujon) return salirVolando(aqui, empujon)
      // El accidente: pisa fuerte, el botón hace de muelle y sale disparado.
      await mover([{ transform: en(aqui) }, { transform: en({ x: aqui.x, y: aqui.y - 34 }, 'scale(0.94, 1.08)'), offset: 0.5 }, { transform: en({ x: aqui.x, y: aqui.y + 14 }, 'scale(1.34, 0.6)') }], 360, 'ease-in-out')
      if (ultimo) pisar(ultimo, 6)
      mirar(0, 0)
      gesto('sorpresa')
      const lado = aqui.x < innerWidth / 2 ? 1 : -1
      const angulo = -Math.PI / 2 + lado * (0.55 + Math.random() * 0.35)
      await rebotar(aqui, angulo, lado)
    }

    /** Desde donde esté, de un tirón, a la isla. */
    const volver = async () => {
      if (!sigue) return
      const fin = destino()
      const donde = new DOMMatrix(getComputedStyle(cuerpo).transform)
      const de = { x: donde.e, y: donde.f }
      if (!fin) return void (await cuerpo.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }).finished)
      const k = fin.lado / LADO
      await mover([{ transform: en(de, 'scale(1.1, 0.9)'), easing: 'cubic-bezier(0.45, 0, 0.9, 0.6)' }, { transform: en(fin, `scale(${k * 0.9}, ${k * 1.25})`) }], 430)
      if (!sigue) return
      golpeEnLaIsla(fin.isla)
      if (enLaIsla()) carasEnLaIsla(['mareado', 'molesto', 'achina', 'enamora', 'guina', 'contento'])
    }

    const acabar = () => {
      if (!sigue) return
      delete raiz().dataset.salto
      setOrden(undefined)
      setPaseo(0)
    }
    recorrido().then(volver).then(acabar, acabar)
    return () => {
      sigue = false
      cuerpo.removeEventListener('pointerdown', empujar)
      delete raiz().dataset.salto
    }
  }, [paseo])

  if (!paseo) return null
  return (
    <div ref={capa} className="salto-isla paseo" popover="manual" aria-hidden>
      <i className="paseo-onda" />
      <div className="paseo-cuerpo">
        <div className="paseo-giro">
          <Personaje lado={LADO} orden={orden} />
        </div>
      </div>
    </div>
  )
}
