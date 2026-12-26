/**
 * Al empezar una exportación el personaje sale del botón «Agente» (donde se queda solo el texto), se planta en grande en
 * medio de la ventana, coge velocidad girando sobre sí mismo y se mete en la isla de un tirón: allí sigue, dentro del
 * anillo de avance (IslandPieces.tsx). No tapa ni bloquea nada: se puede seguir trabajando mientras salta. Lo pide
 * `saltarALaIsla()` (islandSpace.ts).
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useSaltoALaIsla } from '../islandSpace'
import { mascotaActiva } from '../mascota.ts'
import { brinco } from '../model/paseo'
import { calma, destino, golpeEnLaIsla } from '../saltoIsla'
import type { Gesto } from '../model/mascotas.ts'
import { Personaje } from './Personaje'

/** Lo que mide en grande. */
const LADO = 150

const raiz = () => document.documentElement

/** De dónde sale: de su sitio en el botón «Agente», si está a la vista. */
function salida(): { x: number; y: number; lado: number } | null {
  const hueco = document.querySelector<HTMLElement>('.agente-boton-cara')
  const boton = hueco?.closest('button')?.getBoundingClientRect()
  if (!hueco || !boton || boton.width === 0) return null
  return { x: hueco.getBoundingClientRect().left + 8, y: boton.top + boton.height / 2, lado: 17 }
}

export function SaltoALaIsla() {
  const vez = useSaltoALaIsla()
  const [salto, setSalto] = useState(0)
  const [orden, setOrden] = useState<{ gesto: Gesto; n: number }>()
  const capa = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (vez && !document.hidden && !calma() && mascotaActiva()) setSalto(vez)
  }, [vez])

  useLayoutEffect(() => {
    const el = capa.current?.querySelector<HTMLElement>('.salto-isla-cuerpo')
    const giro = capa.current?.querySelector<HTMLElement>('.salto-isla-giro')
    const estela = capa.current?.querySelector<HTMLElement>('.salto-isla-estela')
    if (!salto || !el || !giro || !estela) return
    let sigue = true
    // Mientras viene de camino, su sitio en la isla está vacío.
    raiz().dataset.salto = 'si'
    capa.current?.showPopover?.()
    const mover = (cuadros: Keyframe[], opciones: KeyframeAnimationOptions) => el.animate(cuadros, { fill: 'forwards', ...opciones }).finished
    const caja = el.parentElement!.getBoundingClientRect()
    const medio = { x: caja.left + caja.width / 2, y: caja.top + caja.height / 2 }

    const recorrido = async () => {
      const casa = salida()
      if (casa) {
        // Sale del botón de un brinco, creciendo por el camino.
        const k0 = casa.lado / LADO
        await mover(
          brinco({ x: casa.x - medio.x, y: casa.y - medio.y }, { x: 0, y: 0 }).map(({ x, y, t, prisa }) => {
            const k = k0 + (1 - k0) * t ** 1.4
            return { transform: `translate(${x}px, ${y}px) rotate(${prisa * (casa.x > medio.x ? -16 : 16)}deg) scale(${k * (1 - prisa * 0.06)}, ${k * (1 + prisa * 0.1)})` }
          }),
          { duration: 680, easing: 'cubic-bezier(0.3, 0.1, 0.6, 1)' },
        )
      } else {
        await mover([{ transform: 'scale(0)', easing: 'cubic-bezier(0.2, 0.8, 0.4, 1)' }, { transform: 'scale(1.1, 1.16)' }], { duration: 300 })
      }
      if (!sigue) return
      // Cae, se aplasta y se recompone.
      await mover(
        [
          { transform: 'none', easing: 'ease-out' },
          { transform: 'translateY(18px) scale(1.24, 0.72)', offset: 0.26, easing: 'ease-in-out' },
          { transform: 'translateY(-8px) scale(0.93, 1.1)', offset: 0.62, easing: 'ease-in-out' },
          { transform: 'none' },
        ],
        { duration: 460 },
      )
      const hacia = destino()
      if (!sigue || !hacia) return
      const x = hacia.x - medio.x
      const y = hacia.y - medio.y
      const largo = Math.hypot(x, y) || 1
      const ux = x / largo
      const uy = y / largo
      const rumbo = (Math.atan2(uy, ux) * 180) / Math.PI
      // Ve la isla, echa el cuerpo atrás y coge velocidad: gira cada vez más deprisa y tiembla de las ganas.
      el.style.setProperty('--mira-x', `${ux * 11}%`)
      el.style.setProperty('--mira-y', `${uy * 13}%`)
      await mover([{ transform: 'none' }, { transform: `translate(${-ux * 34}px, ${-uy * 34 + 8}px) scale(1.12, 0.86)` }], { duration: 380, easing: 'cubic-bezier(0.3, 0, 0.2, 1)' })
      if (!sigue) return
      setOrden({ gesto: 'achina', n: 1 })
      const lado = ux < 0 ? -1 : 1
      giro.animate([{ transform: 'none' }, { transform: `rotate(${lado * 1440}deg)` }], { duration: 1000, easing: 'cubic-bezier(0.6, 0, 0.9, 0.5)', fill: 'forwards' })
      const temblor = Array.from({ length: 21 }, (_, n) => {
        const t = n / 20
        const atras = 34 + 42 * t
        const tiembla = n === 20 ? 0 : (n % 2 ? 1 : -1) * 5 * t
        return { transform: `translate(${-ux * atras - uy * tiembla}px, ${-uy * atras + 8 + ux * tiembla}px) scale(${1.12 - 0.02 * t}, ${0.86 + 0.02 * t})` }
      })
      await mover(temblor, { duration: 1000 })
      const fin = destino()
      if (!sigue || !fin) return void (await mover([{ opacity: 1 }, { opacity: 0 }], { duration: 200 }))
      const fx = fin.x - medio.x
      const fy = fin.y - medio.y
      const k = fin.lado / LADO
      // Sale disparado, con una estela detrás.
      giro.animate([{ transform: 'none' }, { transform: `rotate(${lado * 720}deg)` }], { duration: 360 })
      estela.style.rotate = `${rumbo + 90}deg`
      estela.style.height = `${largo + 60}px`
      estela.animate(
        [
          { opacity: 0, transform: 'scale(1, 0)' },
          { opacity: 0.75, transform: 'scale(0.8, 0.46)', offset: 0.364 },
          { opacity: 0.6, transform: 'scale(0.55, 0.9)', offset: 0.607 },
          { opacity: 0, transform: 'scale(0.1, 0.9)' },
        ],
        { duration: 560 },
      )
      const estira = (a: number, b: number) => `rotate(${rumbo}deg) scale(${a}, ${b}) rotate(${-rumbo}deg)`
      await mover(
        [
          { transform: `translate(${-ux * 76}px, ${-uy * 76 + 8}px) ${estira(0.8, 1.16)}`, easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)' },
          { transform: `translate(${fx * 0.55}px, ${fy * 0.55}px) ${estira(0.85, 0.5)}`, offset: 0.6 },
          { transform: `translate(${fx}px, ${fy}px) ${estira(k * 1.3, k * 0.9)}` },
        ],
        { duration: 340 },
      )
      if (sigue) golpeEnLaIsla(fin.isla)
    }

    const acabar = () => {
      if (!sigue) return
      delete raiz().dataset.salto
      setOrden(undefined)
      setSalto(0)
    }
    recorrido().then(acabar, acabar)
    return () => {
      sigue = false
      delete raiz().dataset.salto
    }
  }, [salto])

  if (!salto) return null
  return (
    <div ref={capa} className="salto-isla" popover="manual" aria-hidden>
      <i className="salto-isla-estela" />
      <div className="salto-isla-cuerpo">
        <div className="salto-isla-giro">
          <Personaje lado={LADO} orden={orden} />
        </div>
      </div>
    </div>
  )
}
