'use client'

import { useEffect, useRef } from 'react'
import { animate, useInView, useReducedMotion } from 'motion/react'
import { cifras } from '@/lib/contenido'

function Numero({ valor, sufijo }: { valor: number; sufijo: string }) {
  const ref = useRef<HTMLElement>(null)
  const visto = useInView(ref, { once: true, margin: '0px 0px -15% 0px' })
  const quieto = useReducedMotion()

  useEffect(() => {
    const el = ref.current
    if (!el || !visto || quieto) return
    const control = animate(0, valor, {
      duration: 1.4,
      ease: [0.2, 0.7, 0.2, 1],
      onUpdate: (v) => {
        el.textContent = `${Math.round(v).toLocaleString('es')}${sufijo}`
      },
    })
    return () => control.stop()
  }, [visto, quieto, valor, sufijo])

  // El número real ya está en el HTML: lo ven los buscadores y quien no tenga JavaScript.
  return (
    <strong ref={ref}>
      {valor.toLocaleString('es')}
      {sufijo}
    </strong>
  )
}

export function Cifras() {
  return (
    <div className="cifras">
      {cifras.map((c) => (
        <div className="cifra" key={c.texto}>
          <Numero valor={c.valor} sufijo={c.sufijo} />
          <span>{c.texto}</span>
        </div>
      ))}
    </div>
  )
}
