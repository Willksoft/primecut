/** Lo que comparten el salto del personaje a la isla (SaltoALaIsla.tsx) y sus paseos (Paseo.tsx). */

/** Quien prefiere menos movimiento no ve ni saltos ni paseos. */
export const calma = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Dónde cae: el hueco del personaje en la isla que se ve o, si enseña otra cosa, su centro. La isla puede estar aún
 * creciendo o moviéndose: vale donde va a quedar (lo que dice su estilo), no donde está en este instante.
 */
export function destino(): { isla: HTMLElement; x: number; y: number; lado: number } | null {
  const isla = document.querySelector<HTMLElement>('.isla-zona[data-visible="si"] .isla')
  const contenido = isla?.querySelector<HTMLElement>('.isla-contenido')
  if (!isla || !contenido) return null
  const zona = isla.parentElement!.getBoundingClientRect()
  const centro = zona.left + Number(/(-?[\d.]+)px/.exec(isla.style.translate)?.[1] ?? 0)
  const y = zona.top + zona.height / 2
  const hueco = isla.querySelector<HTMLElement>('.personaje')
  if (!hueco) return { isla, x: centro, y, lado: 20 }
  const dentro = contenido.getBoundingClientRect()
  const escala = dentro.width / contenido.offsetWidth || 1
  const r = hueco.getBoundingClientRect()
  const ancho = parseFloat(isla.style.width) || contenido.offsetWidth
  return { isla, x: centro - ancho / 2 + (r.left + r.width / 2 - dentro.left) / escala, y, lado: hueco.offsetWidth }
}

/** ¡Pum!: la isla encaja el golpe y suelta una onda. */
export function golpeEnLaIsla(isla: HTMLElement): void {
  isla.animate(
    [
      { transform: 'none', easing: 'ease-out' },
      { transform: 'translateY(-7px) scale(1.07, 0.86)', offset: 0.18, easing: 'ease-in-out' },
      { transform: 'translateY(3px) scale(0.98, 1.07)', offset: 0.46, easing: 'ease-in-out' },
      { transform: 'translateY(-1px) scale(1.01, 0.98)', offset: 0.72, easing: 'ease-in-out' },
      { transform: 'none' },
    ],
    { duration: 560 },
  )
  isla.animate([{ outline: '2px solid rgb(159 216 255 / 0.85)', outlineOffset: '0px' }, { outline: '2px solid rgb(255 194 234 / 0)', outlineOffset: '20px' }], { duration: 520, easing: 'ease-out' })
}
